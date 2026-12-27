import type { RpcApi } from "@opencode/client";
import type { z } from "zod";
import { atlasRpc } from "./rpc.ts";
import { capabilitiesSchema, reportSchema, snapshotUpdatedSchema, sourceSchema, summarySchema,
  type Capabilities, type Report, type SnapshotUpdated, type Source, type Summary } from "./report.ts";

export * from "./report.ts";
export * from "./acp.ts";
export * from "./summary.ts";
export { categoryTotals, cellSymbol, windowMap, type Cell, type SymbolMode } from "./map.ts";
export { atlasRpc };

export interface AtlasLocation {
  directory: string;
  signal?: AbortSignal;
}

export interface AtlasSession extends AtlasLocation {
  sessionID: string;
}

export interface AtlasClient {
  capabilities(target: AtlasLocation): Promise<Capabilities>;
  summary(target: AtlasSession & { includeSources?: boolean }): Promise<Summary>;
  /** Full legacy report, including every bounded text preview. */
  report(target: AtlasSession): Promise<Report>;
  source(target: AtlasSession & { capturedAt: number; id: string }): Promise<Source>;
  onSnapshot(target: AtlasSession, handler: (update: SnapshotUpdated) => void): () => void;
}

function route({ directory, signal }: AtlasLocation) {
  if (!directory) throw new Error("Atlas requires the session directory");
  return { location: { directory }, signal };
}

function checked<T extends object>(schema: z.ZodType<T>, value: unknown, sessionID?: string): T {
  const result = schema.safeParse(value);
  // Never include captured text or a raw validation error in diagnostics.
  if (!result.success || (sessionID !== undefined && (!("sessionID" in result.data) || result.data.sessionID !== sessionID))) {
    throw new Error("Invalid Atlas response");
  }
  return result.data;
}

export function createAtlasClient(client: { rpc: RpcApi }): AtlasClient {
  const rpc = client.rpc(atlasRpc);
  return {
    async capabilities(target) {
      return checked(capabilitiesSchema, await rpc.capabilities({}, route(target)));
    },
    async summary(target) {
      const input = atlasRpc.methods.summary.input.parse(target);
      return checked(summarySchema, await rpc.summary(input, route(target)), input.sessionID);
    },
    async report(target) {
      const input = atlasRpc.methods.report.input.parse(target);
      return checked(reportSchema, await rpc.report(input, route(target)), input.sessionID);
    },
    async source(target) {
      const input = atlasRpc.methods.source.input.parse(target);
      const result = checked(sourceSchema, await rpc.source(input, route(target)), input.sessionID);
      if (result.capturedAt !== input.capturedAt || (result.entry && result.entry.id !== input.id)) {
        throw new Error("Unexpected Atlas source");
      }
      return result;
    },
    onSnapshot(target, handler) {
      const { sessionID } = atlasRpc.methods.report.input.parse(target);
      const { location, signal } = route(target);
      return rpc.events.on("snapshot.updated", (event) => {
        if (event.location.directory !== location.directory || signal?.aborted) return;
        const result = snapshotUpdatedSchema.safeParse(event.data);
        if (result.success && result.data.sessionID === sessionID) handler(result.data);
      }, { signal });
    },
  };
}
