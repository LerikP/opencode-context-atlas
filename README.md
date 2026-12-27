# Context Atlas

A Claude Code-inspired **context map for OpenCode v2 — terminal and Rune Desktop**. See what occupies your
context window, then drill into the actual rules, skills, tool definitions and
messages behind the numbers.

Integrating another OpenCode client? The [Atlas SDK](#client-sdk) exposes
usage, category estimates, source previews and snapshot notifications.
For ACP clients, use the [Atlas ACP launcher](#agent-client-protocol) and `/atlas`.

![Context Atlas with default Nerd Font icons, category usage and the Symbols switch](docs/screenshot-overview-nerd-font.png)

**Nerd Font icons are the default.** Select a Nerd Font Mono in your terminal,
or use the **Symbols** button / **`s`** to switch to Unicode or plain blocks.

<details>
<summary>Inspect loaded skills and MCP sources</summary>

These are native terminal screenshots from OpenCode 2.0.22. Context7 is connected
to its live MCP server; the conversation, rules, loaded skill and provider usage
are illustrative demo data.

### Loaded skills

![Loaded skills and their estimated context usage](docs/screenshot-loaded-skills.png)

### Skill contents

![Reading the captured contents of the ui-review skill](docs/screenshot-skill-content.png)

### MCP sources

![Context7 tool definitions and MCP instructions in their own category](docs/screenshot-mcp.png)

### MCP instructions

![Inspecting the instructions supplied by the connected Context7 server](docs/screenshot-mcp-instructions.png)

</details>

## Open it in the terminal

- **`/context`**, or **`/atlas`** — open the inspector for the current session.
- **Click `Atlas ↗`** in the sidebar — open the same inspector.
- Click a colored cell or a category, or use **↑/↓ and Enter**, to inspect its sources.
- Select a source to read its captured text. **Esc** goes back, then closes.
- Click the **category name** in the source header (for example, **Skill catalogue**)
  to return to its source list. Click **‹** to go back one level: source → list →
  context map. This works in every category and keeps the inspector open.
- **`r`** refreshes. Long lists and source previews scroll; narrow terminals stack
  the map above the legend.
- **Click `Symbols`** in the footer, or press **`s`**, to cycle Blocks → Unicode →
  Nerd Font. The map and sidebar update together, and your choice is saved.

The command is a local TUI action. Opening the inspector does not send a prompt
or make a model call.

### In the main window

The sidebar shows an estimated category map and OpenCode's usage total. Click **Atlas ↗**
to open the full inspector shown above.

![Atlas sidebar with default Nerd Font icons and Context7 connected](docs/screenshot-sidebar-nerd-font.png)

## Install

- **Terminal (TUI):** OpenCode **2.2.0 or newer**.
- **Rune Desktop (Atlas 0.3.0+):** OpenCode **2.6.x** with the Psychoscript
  plugin contract **1.15** or newer (checked on **2.6.6**).
- **Legacy Electron Desktop:** [pin Atlas `v0.2.4`](#pin-a-release) (tested on
  Desktop **2.2.6**). The [OpenCode 2.6.6 loader](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/module.ts#L189-L195)
  skips that release's `.cjs` GUI even for remote plugins. This does not affect the TUI.

Atlas 0.1.x targets the older terminal API. OpenCode 1 is not supported.

### Desktop

Install the package on the server used by Rune Desktop, then restart the server
and Desktop. Enable **Context Atlas** when prompted. Its only requested capability,
`server-rpc`, lets the panel fetch the report from the session's server.
Send a message to capture a request. Open **`/atlas`**, **`/context`**,
the **Inspect context · Atlas** palette command, or **+ → Context Atlas** in the
session's side panel.

Atlas opens as a side-panel tab with a colored context map, category totals,
source lists and text previews. Click a category or cell, then a source.
**Back** or **Escape** with panel focus returns one level; **Refresh** fetches the latest snapshot.
The panel follows the selected session and its server. Its headline matches
OpenCode usage; the captured-input estimate and difference are shown separately.
**Symbols** in the panel header cycles **Blocks → Unicode → Nerd Font**, updating both the map
and category icons. Nerd Font is the default, as in the TUI. The choice is saved
in Desktop plugin storage, independently of the terminal preference. For Nerd
Font mode, choose an installed Nerd Font Mono as Desktop's monospace font;
Unicode and Blocks work without it.

**Header: On/Off** in the Atlas panel optionally adds **Atlas · 54%**
with a small usage ring beside Desktop's built-in context indicator. The percentage
uses the same usage total and model limit as OpenCode. Without reported usage,
it falls back to a clearly marked estimate, such as **Atlas · ~51%**. It is **off
by default**, and the choice is saved across restarts. Click it to open Atlas for
that session. If neither usage nor an estimate is available, or its model limit
is unknown, the indicator shows **Atlas · —**, not zero.
Disabled indicators and inactive session headers make no Atlas RPC
requests. Desktop's built-in indicator remains available.

Rune loads `dist/rune/plugin.toml` via `./gui-experimental`.

#### Legacy Electron Desktop screenshots

Captured in OpenCode Desktop 2.2.6 with illustrative demo data. The source
previews, token estimates and provider usage are curated screenshot fixtures.
The headline and header ring show OpenCode's **108,424 tokens / 54%**. The captured
input is estimated separately at **101,000 tokens**, with a **+7,424** difference.

<img src="docs/screenshot-desktop-overview-nerd-font.png" alt="Desktop context map with Nerd Font icons, category estimates and the Symbols switch" width="640">

The optional header indicator opens Atlas and shows OpenCode's context occupancy:

![Atlas header indicator with a usage ring and 54% context occupancy](docs/screenshot-desktop-header.png)

<details>
<summary>Desktop symbol modes and source inspection</summary>

**Blocks**

<img src="docs/screenshot-desktop-overview-blocks.png" alt="Desktop context map using colored blocks" width="640">

**Unicode**

<img src="docs/screenshot-desktop-overview-unicode.png" alt="Desktop context map using Unicode category symbols" width="640">

**Loaded skill contents**

<img src="docs/screenshot-desktop-skill-content.png" alt="Desktop inspector showing the ui-review skill preview and navigation controls" width="640">

</details>

### Quick install — no Node.js required

```sh
curl -fsSL https://raw.githubusercontent.com/LerikP/opencode-context-atlas/main/install.sh | sh
```

The shell installer finds a compatible `opencode` or `opencode2` executable and
uses OpenCode's built-in package installer. You do **not** need to install Node.js,
npm or Bun separately. OpenCode fetches the plugin and its dependencies and adds
it to the global configuration. Repeating the command does not duplicate the entry.

For an OpenCode executable outside `PATH`:

```sh
curl -fsSL https://raw.githubusercontent.com/LerikP/opencode-context-atlas/main/install.sh |
  OPENCODE_BIN=/absolute/path/to/opencode-v2 sh
```

You can also invoke the underlying command directly:

```sh
opencode plugin add github:LerikP/opencode-context-atlas
```

### Pin a release

For a fixed version, pick an existing tag from [GitHub Releases](https://github.com/LerikP/opencode-context-atlas/releases)
and install it with OpenCode's built-in installer:

```sh
# Replace vX.Y.Z with an existing release tag.
opencode plugin add 'github:LerikP/opencode-context-atlas#vX.Y.Z'
```

If Atlas is already installed, replace its existing `plugins` entry with the
tagged specification instead of keeping both tagged and untagged entries. Use
the same specification in `cli.json` if you configured an explicit TUI entry.
To roll back, replace it with an earlier release tag and restart OpenCode.

### Install from a checkout — development

This option needs Node.js/npm for dependency installation:

```sh
git clone https://github.com/LerikP/opencode-context-atlas.git
cd opencode-context-atlas
npm ci
npm run bundle
```

For a checkout installation, add the **absolute checkout path** to `plugins` in your OpenCode v2
`opencode.json` or `opencode.jsonc`. This package provides the server capture hook,
TUI entry point and Desktop GUI bundle:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["/absolute/path/to/opencode-context-atlas"]
}
```

### Terminal sidebar indicator

For either installation method, to replace the built-in sidebar context indicator, add this directive to your
global **`cli.json`** (usually `~/.config/opencode/cli.json`):

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": ["-opencode.sidebar.context"]
}
```

Merge these entries with your existing configuration. Restart OpenCode and send
one message to capture a request. Atlas keeps snapshots in memory, so a server
restart or eviction requires another request in that session.

For a remote server, install the server entry there and configure this package
in the client's `cli.json` as well. Atlas's RPC retrieves the snapshot from the
server; it does not assume a shared filesystem. Remote deployment has not yet
been exercised end to end.

## Category symbols

Use the **`[s Symbols: …]`** button at the bottom of the inspector, or press **`s`**,
to switch modes immediately. The selected mode is stored in OpenCode's plugin
storage and survives closing the dialog and restarting OpenCode. No config edit
or restart is needed when using the button.

### Compare the modes

The main screenshot above shows the default **Nerd Font** mode. Switching symbols
also updates the sidebar without changing the token counts or category colors.

<details>
<summary>Unicode symbols and plain blocks</summary>

**Unicode** — distinct symbols without an icon font:

![Context map with Unicode symbols and the Symbols button](docs/screenshot-overview-unicode.png)
![Sidebar with Unicode category symbols](docs/screenshot-sidebar-unicode.png)

**Blocks** — the original color-only presentation:

![Context map with plain colored blocks](docs/screenshot-overview-blocks.png)
![Sidebar with plain colored blocks](docs/screenshot-sidebar-blocks.png)

</details>

### Configured default

To choose the initial mode, set `options.symbols` on an explicit TUI plugin entry in your global **`cli.json`**
(usually `~/.config/opencode/cli.json`):

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": [
    "-opencode.sidebar.context",
    {
      "package": "github:LerikP/opencode-context-atlas",
      "options": { "symbols": "nerd-font" }
    }
  ]
}
```

If this package is already listed in `cli.json`, replace its string entry with
the object above. Keep the server plugin entry in `opencode.json(c)` for context
capture. OpenCode 2.0.22 auto-discovers its TUI entry but does not forward options
from the server configuration; an explicit `cli.json` entry supplies them and
takes precedence. For a checkout installation, use your existing local path as
`package`.

A saved choice from the button takes precedence over this configured default.
Use the button again to change it.

| `symbols` | Display | Font requirement |
| --- | --- | --- |
| `"nerd-font"` (default) | Microchip, document, book, bookmark, wrench, plug, comment, code-file, lightbulb and ellipsis icons | A **Nerd Font Mono** selected in your terminal |
| `"unicode"` | A different symbol for each category | A font covering the Unicode symbols below; no icon font required |
| `"blocks"` | Colored blocks | Normal terminal font |

The Unicode legend is **◆** system, **≡** rules, **◇** skill catalogue,
**◈** loaded skills, **⌘** tools, **⇄** MCP, **●** messages, **▤** tool results,
**∴** reasoning and **+** other. The map, legend and sidebar use the same category
symbols; colors and token accounting are unchanged.

For Nerd Font icons, select a font such as **JetBrainsMono Nerd Font Mono** in
your terminal settings and use `"symbols": "nerd-font"`. Installing a font alone
does not select it for the terminal. OpenCode cannot report which font or glyphs
the terminal supports, so Atlas does not auto-detect font availability. If icons
appear as empty squares or overlap, choose `"unicode"` or `"blocks"` instead.
Unrecognized option values fall back to blocks. Restart OpenCode after changing
plugin options.

## What is counted

| Category | Contents |
| --- | --- |
| System prompt | Base instructions and environment text |
| Rules & memory | `Instructions from:` blocks, including AGENTS.md |
| Skill catalogue | Names/descriptions advertised to the model |
| Loaded skills | Skill bodies present in tool results |
| Tool definitions | Native schemas and advertised Code Mode tool signatures |
| MCP servers | Definitions attributed to configured MCP namespaces and MCP instructions |
| Messages | User/assistant text and tool-call inputs |
| Tool results | Text/JSON results replayed into the current request |
| Reasoning | Replayed reasoning text |
| Other | Overflow of the bounded source list |

Categories are disjoint: a loaded skill is not charged again to tool results.
Installed skills and connected MCP servers are not counted merely for existing.
For Code Mode, only the advertised portion of the catalogue is counted.

### Accuracy

**The map and every `~` figure are estimates.** Atlas captures the assembled
`session.context` request and counts its textual parts with `o200k_base`.
This works without intercepting provider traffic, including WebSocket-backed
sessions. It is not the provider's tokenizer/framing contract, and attribution
of instruction blocks relies on OpenCode's prompt markers.

**The main total and percentage match OpenCode**, in both Desktop and TUI:
`input + output + reasoning + cache.read + cache.write`. Atlas uses the SDK's
`lastAssistantWithUsage` in the TUI and Rune's session usage in Desktop, selecting
a message after the last completed compaction
and before the undo boundary, and looks up that message's model in the session's
location catalog. A missing model limit stays unknown; the captured request's
model limit is not substituted for it. Reported usage remains available even
when Atlas has no captured request.

Without eligible reported usage, the headline falls back to the captured-input
estimate, explicitly marked as estimated. The signed difference compares OpenCode
usage with the latest captured-input estimate; it is **not a measurement of
overhead**. It can include the response, tokenizer/framing differences and changes
between request snapshots. If the two model IDs differ, Atlas shows a warning
instead of subtracting incomparable values. Category counts are never rescaled.
The map describes the **last captured request**, not a prediction of the next one.

Media, files embedded in tool results, and opaque provider state cannot be
measured as ordinary text. Unsupported content parts produce coverage notes.
Unknown model limits, missing captures and failed requests are shown explicitly.
Provider-side compaction can make the server-side text estimate differ
substantially from actual window occupancy.

### Storage

Atlas holds at most eight session snapshots in memory. Each source preview is
limited to 8 KiB, and each snapshot to 128 KiB of preview text; full source text
is counted before truncating previews. It never writes prompt text to disk,
logs it, or sends it to another service. The inspector deliberately exposes the
captured source text to the local user.

## Client SDK

Atlas has shipped an ESM client with TypeScript declarations since 0.4.0. Install the same
Atlas package in your integration and on the OpenCode v2 server running the
session. The client entry loads neither Solid nor OpenTUI. Reuse the host's
authenticated `@opencode/client` promise client and the OpenCode session ID.
Pass the exact `session.location.directory` on the server, including for remote
sessions. A new server or a different location has its own in-memory cache.

```ts
import { createAtlasClient, windowMap } from "opencode-context-atlas/client"

const atlas = createAtlasClient(openCodeClient)
const target = { sessionID: session.id, directory: session.location.directory }
const { apiVersion } = await atlas.capabilities(target) // 1
const { usage, snapshot } = await atlas.summary(target)
const cells = windowMap(snapshot, snapshot?.limit ?? null, 100)

// Refresh from summary when the captured request changes.
const unsubscribe = atlas.onSnapshot(target, () => invalidateContextPanel())
// Call unsubscribe() when switching sessions or disposing the panel.
```

The RPC namespace is `context-atlas`. The client validates replies, checks the
session ID and accepts an optional `signal` on each target. On a cold server,
wait for `context-atlas.server` to become active in `client.plugin.list({ location })`.
An unavailable plugin or an unknown method rejects the call. A successful response
with `snapshot: null` means there is no capture for this session.

| Method | Result |
| --- | --- |
| `capabilities({ directory })` | API version, method names and event names |
| `summary(target)` | Usage headline and latest estimated input by category, without source names or previews |
| `summary({ ...target, includeSources: true })` | Also includes source IDs, names, categories, counts and truncation flags |
| `source({ ...target, capturedAt, id })` | One bounded preview in `entry`, or `entry: null` if the capture changed, expired or lacks that ID |
| `report(target)` | Original inspector response with all previews, coverage notes and the captured model's limit |

`usage.reported` distinguishes OpenCode usage from the fallback estimate.
`usage` can be null when neither is available. The snapshot and usage can
refer to different models. Use `usage.limit` for the headline and
`snapshot.limit` for the map. A missing limit stays null.

The `snapshot.updated` event carries only `sessionID` and `capturedAt`. It
fires when a request is assembled, before the provider reports that step's
usage. Read once on open and refresh after turn completion, undo or reconnect
as well. The SDK filters by directory and session. Discard late results when
switching sessions or servers.

Fetch text only when someone opens a source. Treat previews as sensitive
plain text and keep them out of telemetry, logs and persistent stores.

```ts
const details = await atlas.summary({ ...target, includeSources: true })
const capture = details.snapshot
const selected = capture?.sources?.[0]
if (capture && selected) {
  const { entry } = await atlas.source({ ...target, capturedAt: capture.capturedAt, id: selected.id })
  if (entry) showPlainText(entry.preview)
}
```

The package also exports the schemas, types, `atlasRpc` definition, category
metadata and map helpers from `/client`. For an ACP connection, use the launcher below.

## Agent Client Protocol

Starting in Atlas 0.5.0, the experimental `context-atlas-acp` launcher wraps the stock OpenCode v2 ACP
agent. It adds a chat command and a read-only extension for client plugins.
Use the launcher and server plugin from the same Atlas version.

### Try it in T3 Code or Paseo

1. Install Node.js 22+ and OpenCode v2, then install the launcher from the GitHub release.

   ```sh
   npm install --global 'github:LerikP/opencode-context-atlas#v0.5.0'
   ```

2. Add a **Local ACP command** in T3 Code or a **Custom command** provider in
   Paseo. Use the following command on the machine running the agent.

   ```sh
   context-atlas-acp --with-plugin
   ```

3. Select this provider in a new chat. Send a regular prompt, wait for the
   reply, then send **`/atlas`** by itself. The reply shows the context window
   reported by OpenCode and a separate estimate for each nonempty input
   category. This command runs locally and makes no model request.

For a development checkout, run `npm ci` there and configure the host to run
`node /path/to/opencode-context-atlas/dist/client/acp/cli.js --with-plugin`.

`--with-plugin` adds this checkout to the child process's `OPENCODE_CONFIG_CONTENT`.
It preserves existing inline JSON settings and leaves configuration files alone.
If you already configured this version of Atlas, omit the flag. Avoid loading
two different versions of the plugin. `--opencode` defaults to
`OPENCODE_V2_BINARY`, then `opencode` on PATH. The launcher appends `acp` itself.

The integration applies to sessions opened through this launcher. Existing
native-provider chats and the host's built-in panels stay unchanged. A resumed
session needs a new model request to populate the breakdown. If OpenCode already
advertises an `atlas` command, it takes precedence. Mixed prompts, attachments
and commands with arguments continue to OpenCode.

### Client plugins

The launcher uses [ACP slash commands](https://agentclientprotocol.com/protocol/v1/slash-commands)
and [ACP extensions](https://agentclientprotocol.com/protocol/v1/extensibility).
Check `agentCapabilities._meta["context-atlas"].version === 1` after initialization.
Use the **same connection** and the **ACP sessionId**. The official TypeScript
SDK's `ClientSideConnection` works directly.

```ts
import { readAcpSummary } from "opencode-context-atlas/client"

const { usage, snapshot } = await readAcpSummary(connection, sessionId)
// usage?.used and usage?.size come from OpenCode's usage_update.
// snapshot?.total and snapshot?.categories are estimated input counts.
```

The wire method is `_context-atlas/summary` with `{ sessionId }`. Its result is
`{ sessionId, usage, snapshot }`. A snapshot contains `capturedAt`, `total` and
`categories` (an array of `{ category, tokens }`). Either part can be null.
The launcher also attaches the summary to `update._meta["context-atlas"]` on
native `usage_update` notifications when the capture is available. Read again
after a turn if the notification arrived first. No additional usage events
are emitted. Provider totals and compaction decisions remain unchanged.

Only the launcher opens a temporary local IPC endpoint (a Unix socket or a
Windows named pipe). The server plugin sends session IDs, timestamps and counts
over it. The launcher keeps at most eight snapshots in memory. It exposes no
source names or previews. Ordinary ACP traffic still travels over stdio,
including the user's original prompt. The host may save the `/atlas` reply
as part of its transcript.

To check the complete path with a local fixture model, run
`OPENCODE_V2_BINARY=/path/to/opencode-v2 npm run test:acp` from the checkout.
The test uses the real launcher, the official ACP SDK and the isolated demo
environment. It has been exercised on macOS with OpenCode 2.4.1 and ACP v1.

## Development

Use Node.js 22+ and Bun (tested with Bun 1.4.2):

```sh
npm ci
npm run bundle
npm run typecheck
npm test
npm run preview
```

`test:core` exercises the shipped client against the registered plugin through
the OpenCode SDK with a test transport. To run the optional end-to-end check,
set `OPENCODE_V2_BINARY` to an absolute OpenCode v2 CLI path and run
`npm run test:integration`. It uses the isolated demo workspace and loopback
provider to verify token usage, events and source retrieval.

`test:core` checks attribution, token conservation, bounded previews, session
isolation, grid allocation and the shell installer (with Node.js/npm/Bun absent
from the installer's `PATH`). `test:tui` uses the real OpenTUI renderer for
keyboard navigation, mouse inspection, resizing, refresh and session switching.
`test:core` also runs the shipped Rune entry against a simulated host to check
RPC routing, stale responses, navigation and settings. `test:gui` uses Solid
DOM rendering with a simulated legacy Electron host to check local
commands, source navigation, text escaping, server/session changes and RPC errors.

The scoped npm override for `@opentui/solid` replaces its exact Solid 1.9.12 peer
with the project's patched Solid version. Keep a single Solid runtime for the TUI;
the lockfile also pins the patched Seroval dependencies. Run all three test suites
and rebuild both bundles when updating this override or the Solid compiler.
The `glob` and `minimatch` overrides pin patched versions across the SDK and
build-tool dependency trees until their upstream constraints are updated.
These overrides apply when installing this checkout as the root project; npm
does not apply them when Atlas is a dependency. The published peer range remains
compatible with OpenTUI 0.7.0's exact peer. Updating Solid in a consuming runtime
requires a compatible OpenTUI release or an override owned and tested by that host;
the checkout's audit results do not certify the host's dependency tree.

GitHub Actions runs dependency installation, shell syntax validation, TypeScript
checking, all three test suites and bundle freshness on pushes and pull requests. The **Check** workflow
also supports manual runs from the Actions tab.

### Releases

The **Release** workflow runs on tags matching `v*`. It accepts stable `vX.Y.Z`
tags only, verifies the version against `package.json` and both root versions in
`package-lock.json`, then runs the same checks as the **Check** workflow.
Only after these pass does it create a GitHub Release with generated notes and
a version-pinned installation command. No npm publication or separate build is
needed for installation: the tagged Git package ships the server TypeScript
entry, client JS and declarations, and prebuilt TUI/GUI bundles. Run `npm run bundle` before committing a release.

The combined build script is named `bundle` deliberately. A script named `build`
triggers npm's Git dependency preparation even when bundles are already committed.
OpenCode's embedded installer cannot run that nested npm command, causing
`git dep preparation failed` and `Unrecognized flag` errors. Git installation
is tested with the real npm Git fetcher and no external npm CLI.

To prepare a release, update the package, lockfile and `dist/rune/plugin.toml` versions, commit and push
that change, then create and push its matching tag:

```sh
npm version 0.5.0 --no-git-tag-version
# Set version = "0.5.0" in dist/rune/plugin.toml as well.
# Review, commit and push the version change before tagging.
git tag -a v0.5.0 -m 'Context Atlas v0.5.0'
git push origin v0.5.0
```

The workflow's manual **Run workflow** action validates the supplied tag against
the selected ref and runs the checks, but **never publishes** a release. It can
be used to check release readiness before creating the tag. Published tags
should remain fixed; ship corrections under a new version.

### Isolated OpenCode demo

Point `OPENCODE_V2_BINARY` at an OpenCode 2.2.0 executable, then:

```sh
OPENCODE_V2_BINARY=/absolute/path/to/opencode-v2 npm run demo
```

The development launcher creates a separate HOME/XDG configuration under
`.dev/runtime`, disables external compatibility skill discovery, and serves a
deterministic model on loopback. It seeds a session with that model explicitly,
then launches the TUI. Its provider usage is illustrative fixture data.
The launcher writes **fixture-only** request data under `.dev/` for debugging;
this behavior belongs to the demo provider, not the plugin.

The local default binary path is
`../opencode-v2-context-atlas/node_modules/@opencode/cli-darwin-arm64/bin/opencode`.
No shell profile or normal OpenCode installation is modified.

### Desktop demo and legacy screenshots

On macOS with `/Applications/OpenCode.app` installed:

```sh
npm run demo:desktop      # Rune: real capture hook and a deterministic local provider
npm run demo:screenshots  # Electron only: build the legacy GUI and use curated data
```

Run one demo at a time; quit the demo application before starting it again.
For another installation, set `OPENCODE_V2_BINARY` to the Desktop executable.
The launcher sets HOME and XDG paths under `.dev/runtime`. The legacy Electron
demo also uses `OPENCODE_DESKTOP_TEST_ROOT` to isolate the Desktop profile.

Choose a project in the demo window, send one message to the **Atlas Demo** model,
then run `/atlas`. The screenshot mode has a 200k context window, a 101k estimate,
108.4k illustrative provider input, and browsable rules, skills, tools, MCP,
conversation and result sources. Try **Loaded skills → ui-review** and
**MCP servers → Context7 · instructions** for detail screenshots.

Screenshot mode uses a development-only RPC fixture (`dev/desktop-fixture.ts`),
not live request attribution. Its values and previews are explicitly labelled
illustrative. It requires no real provider credentials or MCP connection. The
fixture and generated demo package are excluded from the installable package.
Both demo commands share the disposable `.dev/runtime` profile.

An agterm smoke probe can exercise an explicitly addressed demo terminal:

```sh
npx tsx dev/verify-agterm.ts <session-id> <window-id>
```

In the isolated demo, **Ctrl+G** exports the visible Atlas dialog to
`.dev/capture-N.svg` using OpenTUI's own framebuffer. This development-only
capture plugin is excluded from the installable package and never loads in a
normal installation.

See [DESIGN.md](DESIGN.md) for module boundaries and accounting decisions.

## License

MIT.
