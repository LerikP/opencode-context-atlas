import { z } from "zod";
import { categoryKeys } from "./map.js";
export { categories, categoryKeys } from "./map.js";
const size = z.number().finite().nonnegative();
export const entrySchema = z.object({
    id: z.string(),
    category: z.enum(categoryKeys),
    name: z.string(),
    tokens: size,
    bytes: size,
    preview: z.string(),
    truncated: z.boolean(),
});
export const snapshotSchema = z.object({
    capturedAt: size,
    model: z.string(),
    entries: z.array(entrySchema),
    total: size,
    notes: z.array(z.string()),
});
export const reportSchema = z.object({
    sessionID: z.string(),
    snapshot: snapshotSchema.nullable(),
    limit: size.nullable(),
});
export const capabilitiesSchema = z.object({
    apiVersion: z.literal(1),
    methods: z.array(z.string()),
    events: z.array(z.string()),
});
export const snapshotUpdatedSchema = z.object({ sessionID: z.string(), capturedAt: size });
export const sourceSchema = snapshotUpdatedSchema.extend({ entry: entrySchema.nullable() });
export const summarySchema = z.object({
    sessionID: z.string(),
    usage: z.object({
        reported: z.boolean(),
        total: size,
        model: z.string(),
        limit: size.nullable(),
        percentage: size.nullable(),
        difference: z.number().nullable(),
        modelMismatch: z.boolean(),
    }).nullable(),
    snapshot: snapshotSchema.pick({ capturedAt: true, model: true, total: true }).extend({
        limit: size.nullable(),
        categories: z.array(z.object({ category: z.enum(categoryKeys), tokens: size })),
        sources: z.array(entrySchema.omit({ preview: true })).optional(),
    }).nullable(),
});
