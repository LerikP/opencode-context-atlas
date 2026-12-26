"use strict";

// src/map.ts
var categoryKeys = [
  "system",
  "rules",
  "skills",
  "loaded",
  "tools",
  "mcp",
  "messages",
  "results",
  "reasoning",
  "other"
];
var categories = {
  system: { label: "System prompt", color: "#b49aff", glyph: "\u25C6" },
  rules: { label: "Rules & memory", color: "#7aa2f7", glyph: "\u2261" },
  skills: { label: "Skill catalogue", color: "#e3a2e8", glyph: "\u25C7" },
  loaded: { label: "Loaded skills", color: "#bb78c9", glyph: "\u25C8" },
  tools: { label: "Tool definitions", color: "#e5b567", glyph: "\u2318" },
  mcp: { label: "MCP servers", color: "#ef9273", glyph: "\u21C4" },
  messages: { label: "Messages", color: "#8fbc8f", glyph: "\u25CF" },
  results: { label: "Tool results", color: "#6fc3c0", glyph: "\u25A4" },
  reasoning: { label: "Reasoning", color: "#cf8e9d", glyph: "\u2234" },
  other: { label: "Other", color: "#a9a9b8", glyph: "+" }
};
var nerdSymbols = {
  system: "\uF2DB",
  // microchip
  rules: "\uF0F6",
  // file-text
  skills: "\uF02D",
  // book
  loaded: "\uF02E",
  // bookmark
  tools: "\uF0AD",
  // wrench
  mcp: "\uF1E6",
  // plug
  messages: "\uF075",
  // comment
  results: "\uF1C9",
  // file-code
  reasoning: "\uF0EB",
  // lightbulb
  other: "\uF141"
  // ellipsis
};
function cellSymbol(cell, mode = "nerd-font", surface = "map") {
  if (cell === "unknown") return "\xB7";
  if (cell === "free") return surface === "sidebar" ? "\u2591" : "\u25AB";
  if (mode === "unicode") return categories[cell].glyph;
  if (mode === "nerd-font") return nerdSymbols[cell];
  return surface === "sidebar" ? "\u2501" : "\u25AA";
}
function categoryTotals(snapshot) {
  const totals = /* @__PURE__ */ new Map();
  for (const { category, tokens } of snapshot.entries) totals.set(category, (totals.get(category) ?? 0) + tokens);
  return categoryKeys.map((category) => ({ category, tokens: totals.get(category) ?? 0 }));
}
function windowMap(snapshot, limit, cells) {
  const count = Math.max(0, Math.min(1e3, Math.floor(cells)));
  if (!snapshot || !limit || limit <= 0) return Array(count).fill("unknown");
  const groups = "categories" in snapshot ? snapshot.categories : categoryTotals(snapshot);
  const total = groups.reduce((sum, entry) => sum + entry.tokens, 0);
  const denominator = Math.max(limit, total);
  const weights = groups.map(({ category, tokens }) => ({ key: category, weight: tokens }));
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
  return allocation.flatMap((item) => Array(item.count).fill(item.key));
}

// src/summary.ts
function usageSummary(report, reported) {
  const snapshot = report?.snapshot;
  const value = reported ?? (snapshot ? { total: snapshot.total, model: snapshot.model, limit: report?.limit ?? null } : null);
  if (!value) return null;
  const modelMismatch = !!reported && !!snapshot && reported.model !== snapshot.model;
  return {
    ...value,
    reported: !!reported,
    percentage: value.limit ? Math.round(value.total / value.limit * 100) : null,
    difference: reported && snapshot && !modelMismatch ? reported.total - snapshot.total : null,
    modelMismatch
  };
}

// src/rune.cjs
var plugin = require("@opencode/plugin");
var ui = require("@opencode/ui");
var modes = ["blocks", "unicode", "nerd-font"];
var modeNames = { blocks: "Blocks", unicode: "Unicode", "nerd-font": "Nerd Font" };
var muted = (text) => ui.text(text, { size: 12, color: "text-weak", wrap: true });
var number = (value) => Number.isFinite(value) && value >= 0;
function validReport(report, id) {
  if (!report || report.sessionID !== id || !(report.limit === null || number(report.limit))) return false;
  const s = report.snapshot;
  return s === null || !!s && typeof s.model === "string" && number(s.total) && number(s.capturedAt) && Array.isArray(s.notes) && s.notes.every((note) => typeof note === "string") && Array.isArray(s.entries) && s.entries.every((e) => e && categoryKeys.includes(e.category) && typeof e.name === "string" && typeof e.id === "string" && number(e.tokens) && number(e.bytes) && typeof e.preview === "string" && typeof e.truncated === "boolean");
}
module.exports = plugin.defineWindow((ctx) => {
  const Layout = ctx.GetService("Layout");
  const Sessions = ctx.GetService("Sessions");
  const Server = ctx.GetService("Server");
  const Models = ctx.GetService("Models");
  const Store = ctx.GetService("Store");
  const I18n = ctx.GetService("I18n");
  const symbols = Store.Value("symbols", "nerd-font");
  const header = Store.Value("header", false);
  const changed = ctx.CreateSignal();
  const format = (n) => I18n.Number(n);
  const open = () => Layout.OpenPanel("atlas");
  let current = null;
  function load(state) {
    const request = ++state.request;
    state.status = "loading";
    task.spawn(async () => {
      let output = null;
      try {
        const response = await Server.RpcAsync(
          "context-atlas",
          "report",
          { sessionID: state.id },
          { server: state.server, directory: state.directory }
        );
        if (response.ok && validReport(response.json?.output, state.id)) output = response.json.output;
      } catch {
      }
      if (current !== state || state.request !== request) return;
      state.report = output;
      state.status = output ? "ready" : "error";
      if (!output?.snapshot) state.category = null;
      if (!output?.snapshot?.entries.some((e) => e.category === state.category && e.id === state.entry)) {
        state.entry = null;
      }
      changed.Fire();
    });
  }
  function read(props) {
    const session = Sessions.Routed();
    if (!session || session.id !== props.sessionId) return null;
    const { id, serverId: server, directory, usageMessageId, busy, usage: u, usageProviderId, usageModelId } = session;
    if (!current || current.id !== id || current.server !== server || current.directory !== directory) {
      current = { id, server, directory, category: null, entry: null, report: null, request: 0 };
    }
    if (!current.request || current.usageMessageId !== usageMessageId || current.busy && !busy) {
      current.usageMessageId = usageMessageId;
      load(current);
    }
    current.busy = busy;
    const observed = u && usageProviderId && usageModelId ? {
      total: u.input + u.output + u.reasoning + u.cacheRead + u.cacheWrite,
      limit: Models.Get(usageProviderId, usageModelId).contextLimit || null,
      model: `${usageProviderId}/${usageModelId}`
    } : null;
    return { state: current, summary: usageSummary(current.report, observed) };
  }
  function reset() {
    current = null;
    changed.Fire();
  }
  Sessions.RoutedChanged.Connect(reset);
  Server.Connected.Connect(reset);
  for (const name of ["atlas", "context"]) {
    ctx.AddCommand({
      id: `open-${name}`,
      title: "Inspect context \xB7 Atlas",
      group: "Context Atlas",
      slash: { name },
      requiresSession: true,
      hidden: name === "context",
      run: open
    });
  }
  ctx.AddSlot({
    id: "indicator",
    at: "session.header",
    order: 11,
    render(view, props) {
      if (!header.Get() || !props.active) return null;
      changed.Version();
      const data = read(props);
      if (!data) return null;
      const { state, summary } = data;
      const pct = summary?.percentage;
      const label = pct != null ? `${summary.reported ? "" : "~"}${pct}%` : state.status === "loading" ? "\u2026" : "\u2014";
      return ui.row({ align: "center", gap: 5, role: "button", help: "Open Context Atlas", onPress: view.Handler(open) }, [
        ...pct == null ? [] : [ui.progressCircle({ size: 14, percentage: Math.min(100, pct), strokeWidth: 2 })],
        ui.text(`Atlas \xB7 ${label}`, { size: 12, tabular: true })
      ]);
    }
  });
  ctx.AddPanel({
    id: "atlas",
    title: "Context Atlas",
    icon: "status",
    description: "Inspect captured context sources",
    mobile: { title: "Context Atlas", order: 50, kind: "menu" },
    onClose(props) {
      if (current?.id === props.sessionId && !header.Get()) reset();
    },
    render(view, props) {
      if (!props.active) return null;
      const data = read(props);
      if (!data) return muted("Waiting for the session connection\u2026");
      const { state, summary } = data;
      const mode = symbols.Get();
      const showHeader = header.Get();
      const version = JSON.stringify([
        state.id,
        state.server,
        state.directory,
        state.request,
        changed.Version(),
        summary,
        mode,
        showHeader,
        props.width,
        I18n.Locale().id
      ]);
      return view.Memo("atlas", version, () => {
        const action = (run) => view.Handler(() => {
          if (current !== state) return;
          run();
          changed.Fire();
        });
        const button = (text, run) => ui.button({ text, size: "small", onPress: action(run) });
        const select = (category, entry = null) => {
          state.category = category;
          state.entry = entry;
        };
        const back = () => select(state.entry ? state.category : null);
        const controls = [
          button("Refresh", () => load(state)),
          button(`Symbols: ${modeNames[mode]}`, () => symbols.Set(modes[(modes.indexOf(mode) + 1) % modes.length])),
          button(`Header: ${showHeader ? "On" : "Off"}`, () => header.Set(!showHeader))
        ];
        const body = [];
        const report = state.report;
        const snapshot = report?.snapshot;
        if (summary) {
          const limit = summary.limit ? ` / ${format(summary.limit)} \xB7 ${summary.percentage}%` : " \xB7 Context limit unknown";
          body.push(
            ui.text(
              `${summary.reported ? "" : "~"}${format(summary.total)} tokens${limit}`,
              { weight: "semibold", size: 16, tabular: true }
            ),
            muted(`${summary.reported ? "OpenCode usage" : "Estimated"} \xB7 ${summary.model}`)
          );
        }
        if (state.status === "loading") body.push(muted("Loading context\u2026"));
        else if (state.status === "error") body.push(ui.text("Context unavailable. Enable the Atlas server plugin and refresh to retry.", { color: "status-danger" }));
        else if (!snapshot) body.push(muted("No captured request. Send a message in this session, then refresh."));
        if (snapshot && !state.category) {
          const diff = summary.difference;
          const delta = diff === null ? "" : ` \xB7 Difference: ${diff >= 0 ? "+" : ""}${format(diff)}`;
          body.push(
            ui.text(`Captured input: ~${format(snapshot.total)}${delta}`, { weight: "medium" }),
            muted(`${snapshot.model} \xB7 ${I18n.Date(snapshot.capturedAt, "dateTime")} \xB7 o200k_base`)
          );
          if (summary.modelMismatch) body.push(muted("Different models for usage and captured input. Estimates are not directly comparable."));
          if (!report.limit) body.push(muted("Captured context limit unknown."));
          else if (snapshot.total > report.limit) body.push(muted("Estimate exceeds the context window."));
          body.push(...snapshot.notes.map(muted));
          const cells = windowMap(snapshot, report.limit, 100);
          const columns = props.width >= 400 ? 20 : 10;
          const rows = [];
          for (let i = 0; i < cells.length; i += columns) {
            rows.push(ui.row({ w: "full", gap: 2 }, cells.slice(i, i + columns).map((cell) => {
              const info = categories[cell];
              const label = info ? info.label : cell === "free" ? "Free capacity" : "Unknown capacity";
              const color = info ? ui.hex(info.color) : "text-faint";
              const block = mode === "blocks" && info;
              return ui.box(
                {
                  grow: 1,
                  w: 0,
                  h: 16,
                  center: true,
                  radius: 3,
                  help: label,
                  label,
                  fill: block ? color : "surface-1",
                  role: info ? "button" : void 0,
                  onPress: info ? action(() => select(cell)) : void 0
                },
                block ? [] : [ui.text(cellSymbol(cell, mode), { mono: true, size: 12, color })]
              );
            })));
          }
          body.push(ui.col({ w: "full", gap: 2, shrink: false }, rows));
          for (const key of categoryKeys) {
            const info = categories[key];
            const total = snapshot.entries.reduce((n, e) => n + (e.category === key ? e.tokens : 0), 0);
            body.push(ui.row({
              w: "full",
              gap: 8,
              pad: 6,
              radius: 5,
              hover: "surface-hover",
              role: "button",
              label: info.label,
              onPress: action(() => select(key))
            }, [
              ui.text(cellSymbol(key, mode), { color: ui.hex(info.color), mono: true }),
              ui.text(info.label, { grow: 1 }),
              ui.text(`~${format(total)}`, { tabular: true })
            ]));
          }
        } else if (snapshot) {
          const key = state.category;
          const entries = snapshot.entries.filter((e) => e.category === key);
          const entry = entries.find((e) => e.id === state.entry);
          body.push(ui.row({ gap: 6 }, [button("\u2039 Back", back), button(categories[key].label, () => select(key))]));
          if (entry) {
            body.push(ui.text(entry.name, { weight: "semibold" }), muted(`~${format(entry.tokens)} tokens \xB7 ${format(entry.bytes)} bytes`));
            if (entry.truncated) body.push(muted("Preview truncated; token count covers the full source."));
            body.push(ui.text(entry.preview, { mono: true, wrap: true, selectable: true, size: 12 }));
          } else if (!entries.length) body.push(muted("No sources in this category."));
          else body.push(ui.virtualList({
            count: entries.length,
            version,
            estimatedRowHeight: 32,
            scrollY: false,
            renderRow(index) {
              const item = entries[index];
              return ui.row({
                w: "full",
                gap: 8,
                pad: 6,
                radius: 5,
                hover: "surface-hover",
                role: "button",
                label: item.name,
                onPress: action(() => select(key, item.id))
              }, [
                ui.text(item.name, { grow: 1, shrink: true, truncate: true, help: item.name }),
                ui.text(`~${format(item.tokens)}`, { tabular: true })
              ]);
            }
          }));
        }
        return ui.frame({
          w: "full",
          h: "full",
          pad: 12,
          gap: 10,
          keys: state.category ? ["Escape"] : [],
          onKey: action(back)
        }, [
          ui.row({ w: "full", wrap: true, gap: 6 }, controls),
          ui.col({
            key: state.entry ? "preview" : state.category || "overview",
            w: "full",
            grow: 1,
            minH: 0,
            scrollY: true,
            gap: 6
          }, body)
        ]);
      });
    }
  });
});
