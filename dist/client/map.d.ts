import type { Snapshot, Summary } from "./report.ts";
export declare const categoryKeys: readonly ["system", "rules", "skills", "loaded", "tools", "mcp", "messages", "results", "reasoning", "other"];
export type Category = (typeof categoryKeys)[number];
export declare const categories: Record<Category, {
    label: string;
    color: string;
    glyph: string;
}>;
export type Cell = Category | "free" | "unknown";
export type SymbolMode = "blocks" | "unicode" | "nerd-font";
export declare function cellSymbol(cell: Cell, mode?: unknown, surface?: "map" | "sidebar"): string;
export declare function categoryTotals(snapshot: Snapshot): {
    category: "system" | "rules" | "skills" | "loaded" | "tools" | "mcp" | "messages" | "results" | "reasoning" | "other";
    tokens: number;
}[];
export declare function windowMap(snapshot: Snapshot | Summary["snapshot"], limit: number | null, cells: number): Cell[];
