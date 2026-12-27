import { Plugin } from "@opencode/plugin";
import { getEncoding } from "js-tiktoken";
import { publishCapture } from "./acp/publish.ts";
import { analyze } from "./analyze.ts";
import { atlasRpc } from "./rpc.ts";
import { readUsage, summarize } from "./server-summary.ts";
import type { Snapshot } from "./report.ts";

export default Plugin.define({
  id: "context-atlas.server",
  async setup(context) {
    const cache = new Map<string, Snapshot>();
    let lastCapture = 0;
    function lookup(sessionID: string) {
      const snapshot = cache.get(sessionID) ?? null;
      if (snapshot) {
        cache.delete(sessionID);
        cache.set(sessionID, snapshot);
      }
      return snapshot;
    }

    async function readReport(sessionID: string, signal?: AbortSignal) {
      const models = await context.model.list({}, { signal }).then((result) => result.data, () => []);
      const snapshot = lookup(sessionID);
      const model = models.find((model) => `${model.providerID}/${model.id}` === snapshot?.model);
      return { report: { sessionID, snapshot, limit: model?.limit.context ?? null }, models };
    }

    const rpc = await context.rpc.register(atlasRpc, {
      async capabilities() {
        return { apiVersion: 1 as const, methods: Object.keys(atlasRpc.methods), events: Object.keys(atlasRpc.events) };
      },
      async report({ sessionID }, call) {
        return (await readReport(sessionID, call?.signal)).report;
      },
      async summary({ sessionID, includeSources }, call) {
        const { report, models } = await readReport(sessionID, call.signal);
        const usage = await readUsage(context, sessionID, models, call.signal).catch(() => null);
        return summarize(report, usage, includeSources);
      },
      async source({ sessionID, capturedAt, id }) {
        const snapshot = lookup(sessionID);
        const entry = snapshot?.capturedAt === capturedAt ? snapshot.entries.find((item) => item.id === id) : null;
        return { sessionID, capturedAt, entry: entry ?? null };
      },
    });

    let encoder: ReturnType<typeof getEncoding> | undefined;
    const capture = await context.session.hook("context", async (event) => {
      try {
        const servers = await context.mcp.list().catch(() => ({ data: [] }));
        encoder ??= getEncoding("o200k_base");
        const snapshot = analyze(event, {
          model: `${event.model.providerID}/${event.model.id}`,
          capturedAt: Math.max(Date.now(), lastCapture + 1),
          mcpNames: servers.data.map((server) => server.name),
          count: (text) => encoder!.encode(text, [], []).length,
        });
        lastCapture = snapshot.capturedAt;
        cache.delete(event.sessionID);
        cache.set(event.sessionID, snapshot);
        publishCapture(event.sessionID, snapshot);
        while (cache.size > 8) cache.delete(cache.keys().next().value!);
      } catch {
        // Introspection must not prevent a model call. Do not retain a stale
        // report, and never log the request or exception (it may contain text).
        cache.delete(event.sessionID);
        return;
      }
      // Publication failures must not invalidate a good snapshot or delay the model.
      const update = { sessionID: event.sessionID, capturedAt: lastCapture };
      void Promise.resolve().then(() => rpc.events.emit("snapshot.updated", update)).catch(() => {});
    });
    return async () => {
      cache.clear();
      await Promise.all([capture.dispose(), rpc.dispose()]);
    };
  },
});
