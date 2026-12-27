/** Exercise the packaged launcher and the server plugin via the ACP v1 SDK. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { Readable, Writable } from "node:stream";
import { ClientSideConnection, ndJsonStream, type SessionNotification } from "@agentclientprotocol/sdk";
import { atlasAcpKey, readAcpSummary } from "opencode-context-atlas/client";

const demo = spawn(process.execPath, ["--import", "tsx", "dev/runtime.ts", "--atlas-acp"],
  { stdio: ["pipe", "pipe", "inherit"] });
const timeout = setTimeout(() => demo.kill(), 60000);
const updates: SessionNotification[] = [];
const client = new ClientSideConnection(() => ({
  async sessionUpdate(update) { updates.push(update); },
  async requestPermission() { return { outcome: { outcome: "cancelled" } }; },
}), ndJsonStream(Writable.toWeb(demo.stdin), Readable.toWeb(demo.stdout) as ReadableStream<Uint8Array>));
try {
  const init = await client.initialize({ protocolVersion: 1, clientCapabilities: {} });
  assert.ok(init.agentCapabilities?._meta?.[atlasAcpKey]);
  const cwd = resolve(".dev/runtime/workspace");
  const { sessionId } = await client.newSession({ cwd, mcpServers: [] });
  const prompt = (text: string) => client.prompt({ sessionId, prompt: [{ type: "text", text }] });
  assert.equal((await readAcpSummary(client, sessionId)).snapshot, null);
  const marker = "fixture-input-private";
  assert.equal((await prompt(marker)).stopReason, "end_turn");
  assert.ok(updates.some(({ update }) => update.sessionUpdate === "available_commands_update" &&
    update.availableCommands.some((cmd) => cmd.name === "atlas")));
  const summary = await readAcpSummary(client, sessionId);
  assert.ok(summary.snapshot?.categories.length, "No ACP capture");
  assert.equal(summary.usage?.size, 64000);
  assert.equal(JSON.stringify(summary).includes(marker), false);
  assert.ok(updates.some(({ update }) => update.sessionUpdate === "usage_update" && update._meta?.[atlasAcpKey]));
  updates.length = 0;
  assert.equal((await prompt("/atlas")).stopReason, "end_turn");
  const message = updates[0]?.update;
  assert.ok(message?.sessionUpdate === "agent_message_chunk" && message.content.type === "text");
  assert.match(message.content.text, /Tool definitions/);
  assert.deepEqual(await readAcpSummary(client, sessionId), summary);
  const other = await client.newSession({ cwd, mcpServers: [] });
  assert.equal((await readAcpSummary(client, other.sessionId)).snapshot, null);
  console.log(message.content.text);
  console.log("ACP verified: normal prompt, usage metadata, /atlas, typed summary and session isolation.");
} finally {
  clearTimeout(timeout);
  demo.stdin.end();
  demo.kill();
}
