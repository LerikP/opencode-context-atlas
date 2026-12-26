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
