import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const snapshot = {
  capturedAt: 1, total: 40, model: "test/model", notes: ["Partial coverage"],
  entries: [{ id: "rule", category: "rules", name: "AGENTS.md", tokens: 40,
    bytes: 42, truncated: true, preview: "<script>plain text</script>" }],
};
const response = (sessionID = "s1", captured: typeof snapshot | null = snapshot) =>
  ({ ok: true, json: { output: { sessionID, snapshot: captured, limit: 100 } } });

interface Node {
  text?: string; label?: string; children?: Node[]; onPress?: () => void; onKey?: () => void;
}
function nodes(tree: Node): Node[] { return [tree, ...(tree.children ?? []).flatMap(nodes)]; }
function text(tree: Node) { return nodes(tree).map((n) => n.text).filter(Boolean).join(" "); }
function press(tree: Node, name: string) {
  const button = nodes(tree).find((n) => n.onPress && (n.label === name || n.text === name));
  assert.ok(button?.onPress, `Missing ${name}`);
  button.onPress();
}

// Run the actual shipped Psychoscript with no Node, DOM, Solid or SDK globals.
function desktop() {
  const session = { id: "s1", serverId: "local", directory: "/project", busy: false,
    usageMessageId: "m1", usageProviderId: "test", usageModelId: "model",
    usage: { input: 10, output: 20, reasoning: 5, cacheRead: 10, cacheWrite: 5 } };
  const commands = new Map<string, () => void>();
  const calls: unknown[][] = [];
  const pending: Array<(r: unknown) => void> = [];
  const tasks: Promise<void>[] = [];
  const opened: string[] = [];
  const box = (props: Node, children: Node[]) => ({ ...props, children });
  const ui = { col: box, row: box, frame: box, box, button: box, progressCircle: box,
    hex: String, text: (value: string) => ({ text: value }),
    virtualList: ({ count, renderRow }: { count: number; renderRow: (index: number) => Node }) =>
      ({ children: Array.from({ length: count }, (_, i) => renderRow(i)) }),
  };
  const signal = { Connect() {} };
  const services: Record<string, unknown> = {
    Layout: { OpenPanel: (name: string) => opened.push(name) },
    Sessions: { Routed: () => session, RoutedChanged: signal },
    Models: { Get: () => ({ contextLimit: 100 }) },
    Store: { Value: (_: string, value: unknown) => ({ Get: () => value, Set: (next: unknown) => { value = next; } }) },
    Server: { Connected: signal, RpcAsync: (...args: unknown[]) => {
      calls.push(args);
      return new Promise((resolve) => pending.push(resolve));
    } },
    I18n: { Number: String, Date: String, Locale: () => ({ id: "en" }) },
  };
  const view = { Handler: (fn: unknown) => fn, Memo: (_: string, __: string, fn: () => Node) => fn() };
  type Render = (view: object, props: object) => Node;
  let panel!: Render;
  let header!: Render;
  let version = 0;
  const context = {
    GetService: (name: string) => services[name],
    CreateSignal: () => ({ Version: () => version, Fire: () => version++ }),
    AddPanel: ({ render }: { render: Render }) => { panel = render; },
    AddSlot: ({ render }: { render: Render }) => { header = render; },
    AddCommand: (cmd: { slash: { name: string }; run: () => void }) => commands.set(cmd.slash.name, cmd.run),
  };
  const module = { exports: (_: unknown) => {} };
  runInNewContext(readFileSync("dist/rune/init.js", "utf8"), {
    module, task: { spawn: (fn: () => Promise<void>) => tasks.push(fn()) },
    require(name: string) {
      if (name === "@opencode/plugin") return { defineWindow: (fn: unknown) => fn };
      if (name === "@opencode/ui") return ui;
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  module.exports(context);
  const props = (active: boolean) => ({ active, sessionId: session.id, width: 420 });
  return { session, commands, opened, calls, render: () => panel(view, props(true)),
    header: (active = true) => header(view, props(active)),
    answer: async (i: number, reply: unknown) => { pending[i](reply); await tasks[i]; } };
}

test("Rune opens locally, shares the report with the header and drills into plain text", async () => {
  const app = desktop();
  app.commands.get("atlas")!();
  app.commands.get("context")!();
  assert.deepEqual(app.opened, ["atlas", "atlas"]);
  assert.equal(app.header(), null);
  assert.equal(app.calls.length, 0);
  assert.match(text(app.render()), /Loading/);
  assert.deepEqual(structuredClone(app.calls[0]), ["context-atlas", "report", { sessionID: "s1" },
    { server: "local", directory: "/project" }]);
  await app.answer(0, response());
  assert.match(text(app.render()), /50 tokens \/ 100 · 50%.*Captured input: ~40.*Difference: \+10.*Partial coverage/);
  press(app.render(), "Header: Off");
  assert.equal(app.header(false), null);
  assert.match(text(app.header()), /Atlas · 50%/);
  press(app.render(), "Symbols: Nerd Font");
  assert.match(text(app.render()), /Symbols: Blocks/);
  press(app.render(), "Rules & memory");
  press(app.render(), "AGENTS.md");
  assert.match(text(app.render()), /Preview truncated.*<script>plain text<\/script>/);
  app.render().onKey!();
  assert.doesNotMatch(text(app.render()), /<script>/);
  press(app.render(), "‹ Back");
  assert.match(text(app.render()), /System prompt/);
  assert.equal(app.calls.length, 1);
});

test("Rune rejects stale, cross-session and malformed responses and retries on a new turn", async () => {
  const app = desktop();
  app.render();
  app.session.serverId = "remote";
  app.render();
  await app.answer(1, response("s1", null));
  await app.answer(0, response());
  assert.match(text(app.render()), /No captured request/);
  app.session.id = "s2";
  app.render();
  await app.answer(2, response("s1"));
  assert.match(text(app.render()), /Context unavailable/);
  press(app.render(), "Refresh");
  await app.answer(3, { ok: true, json: { output: { sessionID: "s2", limit: null, snapshot: {} } } });
  assert.match(text(app.render()), /Context unavailable/);
  app.session.usageMessageId = "m2";
  app.session.usageModelId = "different";
  app.render();
  await app.answer(4, response("s2"));
  assert.match(text(app.render()), /Different models/);
  assert.doesNotMatch(text(app.render()), /Difference:/);
  app.session.directory = "/another";
  assert.doesNotMatch(text(app.render()), /Captured input/);
  await app.answer(5, { ok: false });
  assert.match(text(app.render()), /Context unavailable/);
});
