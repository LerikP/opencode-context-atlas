import assert from "node:assert/strict";
import { test } from "node:test";
import { OpenCode, type RpcApi } from "@opencode/client";
import type { Plugin } from "@opencode/plugin";
import type { SessionContext } from "@opencode/plugin/promise/session";
import { createAtlasClient, windowMap, type SnapshotUpdated } from "opencode-context-atlas/client";
import server from "../src/index.ts";

const directory = "/project with spaces";
const target = { directory, sessionID: "one" };
const model = { providerID: "test", id: "model" };
const assistant = { id: "a", type: "assistant", model,
  tokens: { input: 10, output: 4, reasoning: 3, cache: { read: 2, write: 1 } } };

test("the shipped client routes OpenCode RPCs to a location and reads the registered server", async (t) => {
  let capture!: (request: SessionContext) => Promise<void>;
  let handlers!: Record<string, (input: unknown, call: { signal: AbortSignal }) => Promise<unknown>>;
  let messages: unknown[] = [];
  let revert: { messageID: string } | undefined;
  let sessionDirectory = directory;
  const events: unknown[] = [];
  const registration = { dispose: async () => {}, events: {
    async emit(name: string, data: SnapshotUpdated) {
      events.push({ name, data });
      throw new Error("observer disconnected");
    },
  } };
  const host = {
    location: { directory },
    session: {
      hook: async (_: string, callback: typeof capture) => { capture = callback; return registration; },
      get: async () => ({ location: { directory: sessionDirectory }, revert }),
      context: async () => messages,
    },
    mcp: { list: async () => ({ data: [] }) },
    model: { list: async () => ({ data: [{ ...model, limit: { context: 100 } }] }) },
    provider: { list: async () => ({ data: [{ id: "test" }] }) },
    rpc: { register: async (_: unknown, methods: typeof handlers) => { handlers = methods; return registration; } },
  } as unknown as Plugin.Context;
  const cleanup = await server.setup(host);
  if (cleanup) t.after(cleanup);
  const client = OpenCode.make({
    baseUrl: "http://fixture.invalid",
    fetch: async (url, init) => {
      const request = new Request(url, init);
      const endpoint = new URL(request.url);
      assert.equal(endpoint.searchParams.get("location[directory]"), directory);
      assert.match(endpoint.pathname, /^\/api\/rpc\/context-atlas\//);
      const { input } = await request.json();
      assert.ok(!("directory" in input));
      const output = await handlers[endpoint.pathname.split("/").at(-1)!](input, { signal: request.signal });
      return Response.json({ output });
    },
  });
  const atlas = createAtlasClient(client);
  const capabilities = await atlas.capabilities(target);
  assert.equal(capabilities.apiVersion, 1);
  assert.deepEqual(capabilities.methods.sort(), ["capabilities", "report", "source", "summary"]);
  assert.deepEqual(capabilities.events, ["snapshot.updated"]);
  assert.deepEqual(await atlas.summary(target), { sessionID: "one", snapshot: null, usage: null });

  const request = { sessionID: "one", model, system: [{ type: "text", text: "private preview" }],
    messages: [], tools: {}, options: {} } as unknown as SessionContext;
  await capture(request);
  const { snapshot, usage } = await atlas.summary(target);
  assert.ok(snapshot && usage);
  assert.deepEqual(events, [{ name: "snapshot.updated", data: { sessionID: "one", capturedAt: snapshot.capturedAt } }]);
  assert.equal(usage.reported, false);
  assert.equal(usage.total, snapshot.total);
  assert.ok(!("sources" in snapshot));
  assert.equal(snapshot.categories.reduce((sum, item) => sum + item.tokens, 0), snapshot.total);
  const details = await atlas.summary({ ...target, includeSources: true });
  assert.doesNotMatch(JSON.stringify(details), /private preview|"preview"/);
  const id = details.snapshot!.sources![0].id;
  const source = { ...target, capturedAt: snapshot.capturedAt, id };
  const report = await atlas.report(target);
  assert.equal(report.snapshot?.entries[0].preview, "private preview");
  assert.deepEqual(windowMap(snapshot, snapshot.limit, 100), windowMap(report.snapshot, report.limit, 100));
  assert.deepEqual((await atlas.source(source)).entry, report.snapshot?.entries[0]);
  assert.equal((await atlas.source({ ...source, sessionID: "two" })).entry, null);
  await capture(request);
  assert.equal((await atlas.source(source)).entry, null);

  messages = [assistant, { type: "compaction", status: "completed" }, { ...assistant, id: "b" },
    { type: "user", id: "undo" }, { ...assistant, id: "c", model: { ...model, id: "unknown" } }];
  const switched = (await atlas.summary(target)).usage!;
  assert.equal(switched.modelMismatch, true);
  assert.equal(switched.difference, null);
  assert.equal(switched.percentage, null);
  revert = { messageID: "undo" };
  assert.deepEqual((await atlas.summary(target)).usage, {
    reported: true, model: "test/model", total: 20, limit: 100, percentage: 20,
    difference: 20 - snapshot.total, modelMismatch: false,
  });
  const uncaptured = await atlas.summary({ ...target, sessionID: "two" });
  assert.equal(uncaptured.snapshot, null);
  assert.equal(uncaptured.usage?.total, 20);
  revert = { messageID: "b" };
  assert.equal((await atlas.summary(target)).usage?.reported, false);
  revert = { messageID: "missing" };
  assert.equal((await atlas.summary(target)).usage?.reported, false);
  revert = undefined;
  sessionDirectory = "/other";
  assert.equal((await atlas.summary(target)).usage?.reported, false);
});

test("client rejects mismatched replies and filters events by session and location", async () => {
  let publish!: (event: unknown) => void;
  let stopped = false;
  const rpc = (() => ({
    events: { on: (name: string, handler: typeof publish) => {
      assert.equal(name, "snapshot.updated");
      publish = handler;
      return () => { stopped = true; };
    } },
    report: async () => ({ sessionID: "two", snapshot: null, limit: null }),
    summary: async () => ({ sessionID: "one", usage: "private text", snapshot: null }),
    source: async () => ({ sessionID: "one", capturedAt: 12, entry: null }),
  })) as unknown as RpcApi;
  const atlas = createAtlasClient({ rpc });
  await assert.rejects(atlas.report(target), /Invalid Atlas response/);
  await assert.rejects(atlas.summary(target), { message: "Invalid Atlas response" });
  await assert.rejects(atlas.source({ ...target, id: "s", capturedAt: 11 }), /Unexpected Atlas source/);
  await assert.rejects(atlas.summary({ ...target, directory: "" }), /directory/);
  const updates: SnapshotUpdated[] = [];
  const controller = new AbortController();
  const off = atlas.onSnapshot({ ...target, signal: controller.signal }, (event) => updates.push(event));
  const data = { sessionID: "one", capturedAt: 10 };
  publish({ location: { directory: "/other" }, data });
  publish({ location: { directory }, data: { ...data, sessionID: "two" } });
  publish({ location: { directory }, data: {} });
  publish({ location: { directory }, data });
  controller.abort();
  publish({ location: { directory }, data });
  off();
  assert.ok(stopped);
  assert.deepEqual(updates, [data]);
});
