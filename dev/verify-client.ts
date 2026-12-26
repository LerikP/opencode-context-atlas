/** Exercise the shipped ESM entry against dev/runtime.ts and its loopback model. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";
import { OpenCode } from "@opencode/client";
import { createAtlasClient, type SnapshotUpdated } from "opencode-context-atlas/client";

const signal = AbortSignal.timeout(60000);
const demo = spawn(process.execPath, ["--import", "tsx", "dev/runtime.ts", "serve", "--hostname", "127.0.0.1", "--port", "0"],
  { stdio: ["ignore", "pipe", "inherit"] });
signal.addEventListener("abort", () => demo.kill());

async function connect() {
  let baseUrl: string | undefined;
  let password: string | undefined;
  for await (const line of createInterface({ input: demo.stdout })) {
    baseUrl ??= line.match(/^server listening on (http:\/\/127\.0\.0\.1:\d+)$/)?.[1];
    password ??= line.match(/^server password (\S+)$/)?.[1];
    if (baseUrl && password) {
      const authorization = "Basic " + Buffer.from("opencode:" + password).toString("base64");
      return OpenCode.make({ baseUrl, headers: { authorization } });
    }
  }
  throw new Error("OpenCode did not start a loopback server");
}

try {
  const client = await connect();
  const directory = resolve(".dev/runtime/workspace");
  const location = { directory };
  const atlas = createAtlasClient(client);
  const { id: sessionID } = await client.session.create({ location, model: { id: "atlas-demo", providerID: "atlas" } }, { signal });
  const target = { directory, sessionID, signal };
  // Location creation can finish before the plugin has registered its RPC.
  while (true) {
    const plugins = await client.plugin.list({ location }, { signal });
    const plugin = plugins.data.find((item) => item.id === "context-atlas.server");
    if (plugin?.state.status === "active") break;
    if (plugin?.state.status === "failed") throw new Error("Atlas failed to load");
    await delay(200, undefined, { signal });
  }
  assert.equal((await atlas.capabilities(target)).apiVersion, 1);
  const updates: SnapshotUpdated[] = [];
  const stop = atlas.onSnapshot(target, (update) => updates.push(update));
  try {
    assert.equal((await atlas.summary(target)).snapshot, null);
    await client.session.prompt({ sessionID, text: "Atlas client fixture" }, { signal });
    await client.session.wait({ sessionID }, { signal });
    const { snapshot, usage } = await atlas.summary({ ...target, includeSources: true });
    assert.ok(snapshot && snapshot.sources?.length);
    assert.ok(usage?.reported);
    assert.equal(usage.total, 14024);
    assert.equal(usage.limit, 64000);
    assert.equal(updates.at(-1)?.capturedAt, snapshot.capturedAt);
    const { entry } = await atlas.source({ ...target, capturedAt: snapshot.capturedAt, id: snapshot.sources[0].id });
    assert.ok(entry && entry.preview === (await atlas.report(target)).snapshot?.entries[0].preview);
    console.log(`Verified Atlas RPC and events: ${usage.total}/${usage.limit} tokens, ${snapshot.sources.length} sources.`);
  } finally {
    stop();
  }
} finally {
  demo.kill();
}
