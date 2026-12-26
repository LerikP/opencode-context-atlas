import { z } from "zod";

import { categoryKeys } from "./map.ts";
export { categories, categoryKeys, type Category } from "./map.ts";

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
export type Entry = z.infer<typeof entrySchema>;

export const snapshotSchema = z.object({
  capturedAt: size,
  model: z.string(),
  entries: z.array(entrySchema),
  total: size,
  notes: z.array(z.string()),
});
export type Snapshot = z.infer<typeof snapshotSchema>;

export const reportSchema = z.object({
  sessionID: z.string(),
  snapshot: snapshotSchema.nullable(),
  limit: size.nullable(),
});
export type Report = z.infer<typeof reportSchema>;

export const capabilitiesSchema = z.object({
  apiVersion: z.literal(1),
  methods: z.array(z.string()),
  events: z.array(z.string()),
});
export type Capabilities = z.infer<typeof capabilitiesSchema>;

export const snapshotUpdatedSchema = z.object({ sessionID: z.string(), capturedAt: size });
export type SnapshotUpdated = z.infer<typeof snapshotUpdatedSchema>;

export const sourceSchema = snapshotUpdatedSchema.extend({ entry: entrySchema.nullable() });
export type Source = z.infer<typeof sourceSchema>;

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
export type Summary = z.infer<typeof summarySchema>;
