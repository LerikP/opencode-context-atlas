import type { Snapshot, Summary } from "./report.ts";

export const categoryKeys = [
  "system", "rules", "skills", "loaded", "tools", "mcp", "messages", "results", "reasoning", "other",
] as const;
export type Category = (typeof categoryKeys)[number];

export const categories: Record<Category, { label: string; color: string; glyph: string }> = {
  system: { label: "System prompt", color: "#b49aff", glyph: "◆" },
  rules: { label: "Rules & memory", color: "#7aa2f7", glyph: "≡" },
  skills: { label: "Skill catalogue", color: "#e3a2e8", glyph: "◇" },
  loaded: { label: "Loaded skills", color: "#bb78c9", glyph: "◈" },
  tools: { label: "Tool definitions", color: "#e5b567", glyph: "⌘" },
  mcp: { label: "MCP servers", color: "#ef9273", glyph: "⇄" },
  messages: { label: "Messages", color: "#8fbc8f", glyph: "●" },
  results: { label: "Tool results", color: "#6fc3c0", glyph: "▤" },
  reasoning: { label: "Reasoning", color: "#cf8e9d", glyph: "∴" },
  other: { label: "Other", color: "#a9a9b8", glyph: "+" },
};

export type Cell = Category | "free" | "unknown";
export type SymbolMode = "blocks" | "unicode" | "nerd-font";

// Font Awesome codepoints in Nerd Fonts Mono. Terminal font coverage is not
// exposed by OpenTUI; users without glyph coverage can select Unicode or blocks.
const nerdSymbols: Record<Category, string> = {
  system: "\uf2db", // microchip
  rules: "\uf0f6", // file-text
  skills: "\uf02d", // book
  loaded: "\uf02e", // bookmark
  tools: "\uf0ad", // wrench
  mcp: "\uf1e6", // plug
  messages: "\uf075", // comment
  results: "\uf1c9", // file-code
  reasoning: "\uf0eb", // lightbulb
  other: "\uf141", // ellipsis
};

export function cellSymbol(cell: Cell, mode: unknown = "nerd-font", surface: "map" | "sidebar" = "map"): string {
  if (cell === "unknown") return "·";
  if (cell === "free") return surface === "sidebar" ? "░" : "▫";
  if (mode === "unicode") return categories[cell].glyph;
  if (mode === "nerd-font") return nerdSymbols[cell];
  return surface === "sidebar" ? "━" : "▪";
}

export function categoryTotals(snapshot: Snapshot) {
  const totals = new Map<Category, number>();
  for (const { category, tokens } of snapshot.entries) totals.set(category, (totals.get(category) ?? 0) + tokens);
  return categoryKeys.map((category) => ({ category, tokens: totals.get(category) ?? 0 }));
}

export function windowMap(snapshot: Snapshot | Summary["snapshot"], limit: number | null, cells: number): Cell[] {
  const count = Math.max(0, Math.min(1000, Math.floor(cells)));
  if (!snapshot || !limit || limit <= 0) return Array<Cell>(count).fill("unknown");
  const groups = "categories" in snapshot ? snapshot.categories : categoryTotals(snapshot);
  const total = groups.reduce((sum, entry) => sum + entry.tokens, 0);
  const denominator = Math.max(limit, total);
  const weights = groups.map(({ category, tokens }) => ({ key: category as Cell, weight: tokens }));
  weights.push({ key: "free", weight: Math.max(0, limit - total) });
  const allocation = weights.map(({ key, weight }) => {
    const exact = weight / denominator * count;
    return { key, count: Math.floor(exact), remainder: exact % 1 };
  });
  let spare = count - allocation.reduce((sum, item) => sum + item.count, 0);
  for (const item of [...allocation].sort((left, right) => right.remainder - left.remainder)) {
    if (spare-- <= 0) break;
    item.count++;
  }
  return allocation.flatMap((item) => Array<Cell>(item.count).fill(item.key));
}
