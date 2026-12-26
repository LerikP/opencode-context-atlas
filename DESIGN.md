# Context Atlas

## Experience

A Claude Code-inspired context map for the OpenCode v2 TUI and Rune Desktop. `/context`
(alias `/atlas`) and a clickable sidebar indicator open the same centered
dialog. A colored cell map and category legend sit above a scrollable inspector.
Select a category to see individual sources; select a source to read its captured
text. Keyboard navigation and mouse interaction are equivalent. Escape goes back
from a source, then closes the dialog. Small terminals use a stacked layout.

Categories: system, rules, skill catalogue, loaded skills, tool definitions,
MCP definitions/instructions, messages, tool results, reasoning, and other.
Tools in the Code Mode catalogue are counted only when actually advertised.
An installed skill or connected MCP server alone is not evidence of context use.

## Accounting contract

- Capture the assembled `session.context` event, without editing it. It works
  for HTTP and WebSocket providers and already reflects compaction.
- Only the latest primary request snapshot per session is represented.
- Estimate text tokens with `o200k_base`. Explicitly label every category and
  the map as estimates, including for OpenAI (provider framing is not captured).
- The main total and occupancy percentage match OpenCode: select its last
  assistant with usage after completed compaction and before undo, sum input,
  output, reasoning and both cache counters, and use that message's model limit.
  If usage is absent, explicitly label the fallback estimate. If its model limit
  is absent, show unknown rather than borrowing the snapshot model's limit.
- Show captured-input estimates and signed differences separately. Differences
  are not necessarily overhead; different models are not compared. Never rescale
  category numbers to pretend their sum is the provider's measured count.
- Unknown segments remain visible. Images and opaque provider state cannot be
  counted as ordinary text and produce a visible incomplete-coverage note.
- Skills advertised in the catalogue and loaded skill bodies are separate.
- No request snapshot means the source breakdown is unavailable, not zero.
  Reported usage can still be shown independently. Errors, stale snapshots,
  model switches and missing server plugins have explicit states.

## Modules and test seams

`analyze(request, options) -> Snapshot` owns attribution, counting and bounded
text previews. Without this module that logic would leak into the capture hook
and UI. It is a pure function, not a gateway interface; it accepts a tokenizer
function (real BPE in production, independent deterministic counts in tests).
Tests cross this seam with real prompt shapes and assert conservation and source
attribution, including Code Mode, MCP identity, skills and compaction snapshots.

`windowMap(snapshot, limit, cells) -> MapCell[]` owns visual allocation. Both the
dialog and sidebar consume it. Tests assert fixed grid size, free capacity,
unknown limits, rounding and overflow. It has no interchangeable adapters.

The server adapter owns OpenCode hooks, model/MCP metadata and a bounded in-memory
LRU. The TUI adapter owns lifecycle, RPC, focus, themes and commands. Rune Desktop
loads `dist/rune/plugin.toml` and the Psychoscript bundle built from `src/rune.cjs`.
The panel and header share one in-memory report per window. `Server.RpcAsync`
targets the routed server and directory; the adapter checks the response envelope,
session and request generation before drawing native nodes with plain-text previews.
Rune supplies session usage and model limits; the TUI uses `src/usage.ts`.
`src/summary.ts` and `src/map.ts` keep headline and allocation rules independent
of Solid, Zod and the host. The map retains
the captured input's original estimates and model limit.
RPC is the
actual cross-process boundary. The server and clients share the schemas in
`src/report.ts`.
There is no filesystem cache and no provider proxy in production.

## External clients

The `/client` entry targets an existing OpenCode promise client. TypeScript emits
ESM and declarations into `dist/client` without importing a plugin host, Solid,
OpenTUI or the tokenizer at runtime. Scope RPCs and event subscriptions to the
selected server, session and directory. API version 1 keeps the original
`report` response for TUI and Desktop and adds three methods.

- `capabilities` identifies the contract and lists supported methods and events.
- `summary` combines the latest capture with usage read from the active session
  context. The server applies the same compaction, undo and model rules as the
  TUI. Source metadata is opt-in. The summary never includes preview text.
- `source` reads one entry by session, capture timestamp and entry ID. Timestamps
  increase within a plugin instance, even for requests captured in one millisecond.
  A stale request cannot resolve to a newer entry with the same name.

The ephemeral `snapshot.updated` event carries the session ID and capture timestamp.
Consumers refresh on turn completion as well, since the capture happens before
provider usage arrives. Delivery failures cannot invalidate a successful capture.

## Limits

Keep at most 8 sessions and 2 MiB of preview text across the cache. Individual
previews are capped at 8 KiB and each snapshot at 128 KiB. Counts cover the full
text; previews disclose truncation. Report generation performs no model calls.
Prompt text is held in process memory only and never logged or persisted.

Disable `opencode.sidebar.context` explicitly in `cli.json` and add Atlas to
`sidebar.content`. The documented slot API has no target for wrapping just the
built-in context contribution. Do not replace the entire sidebar.

## Verification

Pure behavioral tests; TypeScript against pinned SDK 2.2.0; OpenTUI renderer tests
and simulated Rune host/RPC tests of the shipped entry. The legacy Electron adapter
(`src/gui.tsx`) retains its DOM tests and screenshot fixture. The isolated demo's
local deterministic test provider supports manual terminal and Desktop checks.
Desktop 2.2.6 has been exercised with the real capture/RPC path, slash command,
source navigation, Escape, Back and Refresh. Screenshot mode replaces only the
server report with curated, labelled fixture data. The Electron launcher uses
`OPENCODE_DESKTOP_TEST_ROOT` to isolate the profile and server state.
