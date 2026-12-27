import assert from "node:assert/strict";
import { test } from "node:test";
import { atlasAcpMethod, readAcpSummary } from "opencode-context-atlas/client";
import { createBridge } from "../src/acp/bridge.ts";

const snapshot = { capturedAt: 123, total: 1300,
  categories: [{ category: "rules", tokens: 100 }, { category: "tools", tokens: 1200 }] };
const text = (value: string) => ({ type: "text", text: value });

function harness() {
  const agent: string[] = [];
  const client: string[] = [];
  const bridge = createBridge((line) => client.push(line), (line) => agent.push(line));
  const request = (method: string, params = {}, id: string | number = 1) =>
    bridge.client(JSON.stringify({ jsonrpc: "2.0", id, method, params }));
  const reply = (result: unknown) => bridge.agent(JSON.stringify({ jsonrpc: "2.0", id: 1, result }));
  const update = (update: object) => bridge.agent(JSON.stringify({ jsonrpc: "2.0",
    method: "session/update", params: { sessionId: "a", update } }));
  const open = (sessionId: string) => { request("session/new"); reply({ sessionId }); };
  const last = () => JSON.parse(client.at(-1)!);
  const summary = (sessionId = "a") => { request(atlasAcpMethod, { sessionId }); return last(); };
  const capture = (data = {}, sessionId = "a") => bridge.capture(JSON.stringify({ ...snapshot, sessionId, ...data }));
  const prompt = (...prompt: unknown[]) => request("session/prompt", { sessionId: "a", prompt }, "prompt");
  open("a");
  return { agent, client, bridge, request, reply, update, open, last, summary, capture, prompt };
}

test("ACP preserves independent request IDs, capabilities, other commands and ordinary wire data", () => {
  const h = harness();
  h.request("initialize");
  const permission = '{"jsonrpc":"2.0","id":1,"method":"session/request_permission","params":{}}';
  h.bridge.agent(permission);
  assert.equal(h.client.at(-1), permission);
  h.bridge.client('{"id":1,"result":{}}');
  h.reply({ agentCapabilities: { loadSession: true, _meta: { native: true } } });
  assert.deepEqual(h.last().result.agentCapabilities, { loadSession: true, _meta: {
    native: true, "context-atlas": { version: 1, method: "_context-atlas/summary" },
  } });
  h.update({ sessionUpdate: "available_commands_update", availableCommands: [{ name: "help" }] });
  assert.deepEqual(h.last().params.update.availableCommands.map((row: { name: string }) => row.name), ["help", "atlas"]);
  const unknown = '{"id":"1","method":"_other/thing", "params":{"big":9007199254740993}}';
  h.bridge.client(unknown);
  assert.equal(h.agent.at(-1), unknown);
  h.prompt(text("/atlas extra"));
  h.prompt(text("/atlas"), { type: "image", data: "" });
  h.update({ sessionUpdate: "available_commands_update", availableCommands: [{ name: "atlas", description: "native" }] });
  assert.equal(h.last().params.update.availableCommands.length, 1);
  h.prompt(text("/atlas"));
  assert.equal(h.agent.slice(-3).filter((line) => line.includes("session/prompt")).length, 3);
});

test("ACP reports only aggregates, keeps provider usage, and handles /atlas locally", () => {
  const h = harness();
  h.capture({ sources: [{ preview: "private" }], categories: snapshot.categories.map((row) => ({ ...row, name: "private" })) });
  h.update({ sessionUpdate: "usage_update", used: 4000, size: 64000, cost: { amount: 1, currency: "USD" }, _meta: { keep: true } });
  const result = { sessionId: "a", snapshot, usage: { used: 4000, size: 64000 } };
  assert.deepEqual(h.last().params.update, { sessionUpdate: "usage_update", used: 4000, size: 64000,
    cost: { amount: 1, currency: "USD" }, _meta: { keep: true, "context-atlas": result } });
  const before = h.agent.length;
  assert.deepEqual(h.summary().result, result);
  h.prompt(text("/atlas"));
  assert.equal(h.agent.length, before);
  const message = JSON.parse(h.client.at(-2)!).params.update.content.text;
  assert.match(message, /4,000 \/ 64,000/);
  assert.match(message, /Tool definitions: ~1,200[\s\S]*Rules & memory: ~100/);
  assert.deepEqual(h.last(), { jsonrpc: "2.0", id: "prompt", result: { stopReason: "end_turn" } });
  assert.ok(!h.client.join("").includes("private"));
  h.prompt(text("new request"));
  assert.deepEqual(h.summary().result, { sessionId: "a", snapshot: null, usage: null });
});

test("ACP rejects bad captures and isolates sessions, resume, close and eviction", () => {
  const h = harness();
  h.bridge.capture("bad");
  h.capture({ total: 0 });
  h.capture({ total: 200, categories: [snapshot.categories[0], snapshot.categories[0]] });
  h.capture({ total: 1, categories: [{ category: "unknown", tokens: 1 }] });
  h.capture({}, "b");
  assert.equal(h.summary().result.snapshot, null);
  assert.equal(h.summary("b").error.code, -32602);
  h.request("session/resume", { sessionId: "b" });
  h.reply({});
  assert.equal(h.summary("b").result.snapshot, null);
  h.capture();
  h.capture({ capturedAt: 122 });
  assert.deepEqual(h.summary().result.snapshot, snapshot);
  for (let i = 0; i < 8; i++) {
    h.open(String(i));
    h.capture({}, String(i));
  }
  assert.equal(h.summary().result.snapshot, null);
  h.request("session/close", { sessionId: "7" });
  h.reply(null);
  h.capture({}, "7");
  assert.equal(h.summary("7").error.code, -32602);
});

test("the published ACP helper checks the session and strips unrecognized fields", async () => {
  const connection = { async extMethod(method: string, params: Record<string, unknown>) {
    assert.equal(method, "_context-atlas/summary");
    return { sessionId: "a", usage: null, snapshot: { ...snapshot, sources: ["private"] }, params };
  } };
  assert.deepEqual(await readAcpSummary(connection, "a"), { sessionId: "a", usage: null, snapshot });
  await assert.rejects(readAcpSummary(connection, "b"), /Invalid Atlas ACP response/);
});
