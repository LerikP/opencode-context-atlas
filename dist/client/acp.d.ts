import { z } from "zod";
export declare const atlasAcpMethod = "_context-atlas/summary";
export declare const atlasAcpKey = "context-atlas";
export declare const acpCaptureSchema: z.ZodObject<{
    capturedAt: z.ZodNumber;
    total: z.ZodNumber;
    categories: z.ZodArray<z.ZodObject<{
        category: z.ZodEnum<{
            system: "system";
            rules: "rules";
            skills: "skills";
            loaded: "loaded";
            tools: "tools";
            mcp: "mcp";
            messages: "messages";
            results: "results";
            reasoning: "reasoning";
            other: "other";
        }>;
        tokens: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const acpUsageSchema: z.ZodObject<{
    used: z.ZodNumber;
    size: z.ZodNumber;
}, z.core.$strip>;
export declare const acpSummarySchema: z.ZodObject<{
    sessionId: z.ZodString;
    snapshot: z.ZodNullable<z.ZodObject<{
        capturedAt: z.ZodNumber;
        total: z.ZodNumber;
        categories: z.ZodArray<z.ZodObject<{
            category: z.ZodEnum<{
                system: "system";
                rules: "rules";
                skills: "skills";
                loaded: "loaded";
                tools: "tools";
                mcp: "mcp";
                messages: "messages";
                results: "results";
                reasoning: "reasoning";
                other: "other";
            }>;
            tokens: z.ZodNumber;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    usage: z.ZodNullable<z.ZodObject<{
        used: z.ZodNumber;
        size: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AcpSummary = z.infer<typeof acpSummarySchema>;
/** Compatible with the ACP TypeScript SDK's ClientSideConnection. */
export declare function readAcpSummary(connection: {
    extMethod(method: string, params: Record<string, unknown>): Promise<unknown>;
}, sessionId: string): Promise<AcpSummary>;
