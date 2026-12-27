import { z } from "zod";
import { categoryKeys } from "./map.js";
export const atlasAcpMethod = "_context-atlas/summary";
export const atlasAcpKey = "context-atlas";
const count = z.number().int().nonnegative();
export const acpCaptureSchema = z.object({
    capturedAt: count,
    total: count,
    categories: z.array(z.object({ category: z.enum(categoryKeys), tokens: count })).max(categoryKeys.length),
}).refine(({ categories, total }) => new Set(categories.map((row) => row.category)).size === categories.length &&
    categories.reduce((sum, row) => sum + row.tokens, 0) === total);
export const acpUsageSchema = z.object({ used: count, size: count });
export const acpSummarySchema = z.object({
    sessionId: z.string().min(1),
    snapshot: acpCaptureSchema.nullable(),
    usage: acpUsageSchema.nullable(),
});
/** Compatible with the ACP TypeScript SDK's ClientSideConnection. */
export async function readAcpSummary(connection, sessionId) {
    const result = acpSummarySchema.safeParse(await connection.extMethod(atlasAcpMethod, { sessionId }));
    if (!result.success || result.data.sessionId !== sessionId)
        throw new Error("Invalid Atlas ACP response");
    return result.data;
}
