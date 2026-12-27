import { atlasRpc } from "./rpc.js";
import { capabilitiesSchema, reportSchema, snapshotUpdatedSchema, sourceSchema, summarySchema } from "./report.js";
export * from "./report.js";
export * from "./acp.js";
export * from "./summary.js";
export { categoryTotals, cellSymbol, windowMap } from "./map.js";
export { atlasRpc };
function route({ directory, signal }) {
    if (!directory)
        throw new Error("Atlas requires the session directory");
    return { location: { directory }, signal };
}
function checked(schema, value, sessionID) {
    const result = schema.safeParse(value);
    // Never include captured text or a raw validation error in diagnostics.
    if (!result.success || (sessionID !== undefined && (!("sessionID" in result.data) || result.data.sessionID !== sessionID))) {
        throw new Error("Invalid Atlas response");
    }
    return result.data;
}
export function createAtlasClient(client) {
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
                if (event.location.directory !== location.directory || signal?.aborted)
                    return;
                const result = snapshotUpdatedSchema.safeParse(event.data);
                if (result.success && result.data.sessionID === sessionID)
                    handler(result.data);
            }, { signal });
        },
    };
}
