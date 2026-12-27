import type { RpcApi } from "@opencode/client";
import { atlasRpc } from "./rpc.ts";
import { type Capabilities, type Report, type SnapshotUpdated, type Source, type Summary } from "./report.ts";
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
    summary(target: AtlasSession & {
        includeSources?: boolean;
    }): Promise<Summary>;
    /** Full legacy report, including every bounded text preview. */
    report(target: AtlasSession): Promise<Report>;
    source(target: AtlasSession & {
        capturedAt: number;
        id: string;
    }): Promise<Source>;
    onSnapshot(target: AtlasSession, handler: (update: SnapshotUpdated) => void): () => void;
}
export declare function createAtlasClient(client: {
    rpc: RpcApi;
}): AtlasClient;
