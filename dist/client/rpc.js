import { z } from "zod";
import { capabilitiesSchema, reportSchema, snapshotUpdatedSchema, sourceSchema, summarySchema } from "./report.js";
const session = z.object({ sessionID: z.string().min(1) });
// A portable definition also works with the promise client outside a plugin host.
export const atlasRpc = {
    id: "context-atlas",
    methods: {
        report: { input: session, output: reportSchema },
        capabilities: { input: z.object({}), output: capabilitiesSchema },
        summary: { input: session.extend({ includeSources: z.boolean().optional() }), output: summarySchema },
        source: {
            input: session.extend({ capturedAt: z.number().int().nonnegative(), id: z.string().min(1) }),
            output: sourceSchema,
        },
    },
    events: { "snapshot.updated": { schema: snapshotUpdatedSchema } },
};
