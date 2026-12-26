import { z } from "zod";
export declare const atlasRpc: {
    readonly id: "context-atlas";
    readonly methods: {
        readonly report: {
            readonly input: z.ZodObject<{
                sessionID: z.ZodString;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                sessionID: z.ZodString;
                snapshot: z.ZodNullable<z.ZodObject<{
                    capturedAt: z.ZodNumber;
                    model: z.ZodString;
                    entries: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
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
                        name: z.ZodString;
                        tokens: z.ZodNumber;
                        bytes: z.ZodNumber;
                        preview: z.ZodString;
                        truncated: z.ZodBoolean;
                    }, z.core.$strip>>;
                    total: z.ZodNumber;
                    notes: z.ZodArray<z.ZodString>;
                }, z.core.$strip>>;
                limit: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
        };
        readonly capabilities: {
            readonly input: z.ZodObject<{}, z.core.$strip>;
            readonly output: z.ZodObject<{
                apiVersion: z.ZodLiteral<1>;
                methods: z.ZodArray<z.ZodString>;
                events: z.ZodArray<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly summary: {
            readonly input: z.ZodObject<{
                sessionID: z.ZodString;
                includeSources: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                sessionID: z.ZodString;
                usage: z.ZodNullable<z.ZodObject<{
                    reported: z.ZodBoolean;
                    total: z.ZodNumber;
                    model: z.ZodString;
                    limit: z.ZodNullable<z.ZodNumber>;
                    percentage: z.ZodNullable<z.ZodNumber>;
                    difference: z.ZodNullable<z.ZodNumber>;
                    modelMismatch: z.ZodBoolean;
                }, z.core.$strip>>;
                snapshot: z.ZodNullable<z.ZodObject<{
                    capturedAt: z.ZodNumber;
                    total: z.ZodNumber;
                    model: z.ZodString;
                    limit: z.ZodNullable<z.ZodNumber>;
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
                    sources: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        tokens: z.ZodNumber;
                        bytes: z.ZodNumber;
                        id: z.ZodString;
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
                        name: z.ZodString;
                        truncated: z.ZodBoolean;
                    }, z.core.$strip>>>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
        readonly source: {
            readonly input: z.ZodObject<{
                sessionID: z.ZodString;
                capturedAt: z.ZodNumber;
                id: z.ZodString;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                sessionID: z.ZodString;
                capturedAt: z.ZodNumber;
                entry: z.ZodNullable<z.ZodObject<{
                    id: z.ZodString;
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
                    name: z.ZodString;
                    tokens: z.ZodNumber;
                    bytes: z.ZodNumber;
                    preview: z.ZodString;
                    truncated: z.ZodBoolean;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly events: {
        readonly "snapshot.updated": {
            readonly schema: z.ZodObject<{
                sessionID: z.ZodString;
                capturedAt: z.ZodNumber;
            }, z.core.$strip>;
        };
    };
};
