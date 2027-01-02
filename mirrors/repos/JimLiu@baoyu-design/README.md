# Open Artifacts

English · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

> **Formerly `baoyu-design`.** This project started as
> [baoyu-design](https://github.com/JimLiu/baoyu-design) (the old URL redirects here), which brought claude.ai-style
> Artifact types to local coding agents as one skill per type. Open Artifacts rebuilds them as an open, agent-agnostic
> format: one local daemon, one page frame, one `/open-artifacts` skill, and a plugin for each agent app.

**Open Artifacts lets any coding agent make things people can open, edit and comment on, not just files.** You ask
your agent for a slide deck, a UI design, a design system, a whiteboard, a spreadsheet, a data dashboard, a doc or a short animated film. The agent writes a plain folder of files.
A local page opens it in a real editor, where you can fix a title, move a sticky note, leave comments, and export. Then
"Send to agent" sends your comments back to the agent's session.

https://github.com/user-attachments/assets/148727c2-e51a-433f-9aca-7b6c47f178c7

Everything runs on your machine. No account, no upload, no specific model or vendor. A page or an editor that asks a
model to write (a quiz that grades answers, Sheets suggesting a formula) uses the source you pick and allow: your own
API key, or an agent app already on your computer. A page can also call your MCP connectors' tools, once you allow
each one ([Settings](docs/settings.md#models-permissions-and-connectors)).

```
  you ──"/open-artifacts slides a 6-slide pitch"──▶ agent (Claude Code, Codex, Cursor, Copilot, …)
                                                     │ writes files
                                                     ▼
                                           ./my-deck/project/deck.json + slides/*.html
                                                     │ served by the local daemon
                                                     ▼
  you ◀── edit · comment · export (PDF/PPTX/PNG/HTML) ── http://127.0.0.1:<port>/a/<id>
   └──────────────── "Send to agent" ──────────────▶ comments arrive back in the agent's session
```

## Documentation

Start in [docs/](docs/README.md) for full bilingual (English / 中文) guides for both users and AI agents:

- [What is Open Artifacts?](docs/overview.md) — Core concept, key advantages, and quick start.
- [Artifact types overview](docs/artifact-types.md) — Compare all 9 types, how to choose, and storage models.
- [How agents use Open Artifacts](docs/agent-guide.md) — MCP tools, CLI fallback, workflow lifecycle, comments, and safety rules.
- [Settings, and where artifacts are kept](docs/settings.md) — In the project or under `~/OpenArtifacts`, how to choose, and `open-artifacts config`.
- [Anonymous statistics](docs/statistics.md) — What is counted and sent, word for word, what never is, and how to turn it off (`open-artifacts statistics off`).
- [The library page and its folders](docs/library.md) — Sort artifacts into folders on the library page, and share a folder on a site (a folder is not a folder on disk).

### Building an agent product?

If you ship an agent app (desktop, IDE extension, command line, or a web app with a local helper), you can make Open
Artifact part of it: your agent makes artifacts through its own tools, the pages show in your UI, and the comments
people send from a page arrive in the right session. Start at
[Integrating Open Artifacts into an agent product](docs/integrating.md); the Node SDK is
[`@openartifactsai/harness-kit`](packages/harness-kit/README.md), and [examples/](examples/README.md) has runnable
adapters. Apps not written in JavaScript use the stdio bridge (`open-artifacts harness --stdio`).

## Artifact types

| Type | What you get | Folder marker | Exports | Guides |
|---|---|---|---|---|
| **Slides** | Flexible slide sizes, resumable PowerPoint and PDF import, slide rail, overview, speaker notes, builds and transitions, presenter mode, editable diagrams, layout checks and polygon picture frames | `project/deck.json` | PDF, PPTX, HTML, PNG | [Guide](docs/types/slides.md) · [SKILL](artifact-types/slides/SKILL.md) |
| **Design** | An infinite canvas of live `.dc.html` artboards: screens, components, click-through prototypes, notes, pages | `project/canvas.json` | PNG and JPEG (artboards or elements), PDF, HTML (single file or ZIP) | [Guide](docs/types/design.md) · [SKILL](artifact-types/design/SKILL.md) |
| **Design System** | Searchable brand book with theme tokens, contrast checks, typography, HTML pages, component previews and assets. Install a copy in Design, Slides, Data or Motion | `project/design-system.json` | Whole folder (.zip) | [Guide](docs/types/design-system.md) · [SKILL](artifact-types/design-system/SKILL.md) |
| **Whiteboard** | A shared infinite board with stickies, shapes, arrows, ink, layered illustrations, images, tables, live embeds, cursors and a timer | `db/board/meta.json` | PNG, GIF, MP4 | [Guide](docs/types/whiteboard.md) · [SKILL](artifact-types/whiteboard/SKILL.md) |
| **Sheets** | A shared spreadsheet: several sheets of cells, a full formula engine, number formats, borders, merged cells, tables with filters, dropdowns, checkboxes, conditional formats, frozen and grouped rows, charts from cells, CSV import, cell history, formulas, rules and charts from words with your own model | `sheet/sheet.json` | XLSX, CSV | [Guide](docs/types/sheets.md) · [SKILL](artifact-types/sheets/SKILL.md) |
| **Data** | Live dashboards and reports from uploads, MCP queries and calculations. Trace a number, search the page, link to a chart, follow a teammate or edit a draft. | `db/dash/meta.json` | PDF, HTML, JSON | [Guide](docs/types/data.md) · [SKILL](artifact-types/data/SKILL.md) |
| **Docs** | A living document in tabs: headings, lists, tables, charts, diagrams, pictures, dates, mentions and dropdowns; decks, boards and dashboards shown live in the page; suggested edits to accept or reject, comments, a version history per tab; imports Markdown, Word and PDF | `doc/doc.json` | Markdown, plain text, Word, PDF, HTML; [sent](docs/send.md) to WeChat drafts, Feishu, Google Docs or your blog | [Guide](docs/types/docs.md) · [SKILL](artifact-types/docs/SKILL.md) |
| **Motion** | Animated films and software demos that follow the action across scenes. Add narration, sound effects, captions and frame comments, or adjust scene timing. Recording and alternate cuts are optional. | `db/film/meta.json` | MP4 and GIF, optionally MOV, HTML and ZIP | [Guide](docs/types/motion.md) · [SKILL](artifact-types/motion/SKILL.md) |
| **Page** | A free HTML page the agent writes whole (a widget, tool, mini game or explainer page), or a web page translated or rebuilt from its URL with its own pictures, styles and scripts; it gets the runtime capabilities it declares (a shared database, uploads, comments, live messages, a model you pick, your connectors' tools); publishes to a self-hosted Node or Cloudflare site | `index.html` | PDF, Markdown; a marked part to [WeChat drafts](docs/send.md#send-a-page) | [Guide](docs/types/page.md) · [SKILL](artifact-types/page/SKILL.md) |

Each type folder is a self-contained skill: `SKILL.md` tells the agent how to write it, `reference/` documents the
file format, `artifact-type.json` describes it to hosts, and `scripts/` (built) holds the CLI and editors.

**Templates** build on these types: a reusable way to make one kind of artifact (a translation in your style, a weekly
report, a deck in your look). Describe one in a sentence and your agent makes it; share it as a `.zip` or from a GitHub
repository, and install others' the same way. See [Templates: make, share and install](docs/templates.md).

## Quick start

### 1. As a plugin in your agent app (recommended)

Install **Node.js 22.18+** (and Git, for the apps that install from GitHub), then run your app's commands from the
table below: there is no file to download or extract. Most plugins include the runtime and editors. Doubao Work and
MiniMax Code use a launcher that downloads the runtime on first use if a compatible version is missing. For a computer
that cannot reach GitHub, each release has one ZIP per app (for example, `open-artifacts-codex.zip`) under **Assets** on
[GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases), and the app's guide has the ZIP steps.

If you already have Open Artifacts, let it do this instead, from the plugin it carries (nothing is downloaded, and it
works offline). With Open Artifacts Desktop (**Agent plugins** in the sidebar) or the command line
(`npm install -g @openartifactsai/cli`), it finds your agent apps, shows the plugin version in each, and installs,
updates or removes the plugin for Claude Code, Codex, GitHub Copilot CLI, Grok Build, Cursor, Antigravity, Hermes,
Devin, Pi, OMP, OpenCode, MiniMax Code, Trae and DeepSeek Harness (its app on macOS, or npm's `dsh` on PATH), and on macOS
Orca, WorkBuddy and the Gemini app (a local MCP connector):

```bash
open-artifacts agents list
open-artifacts agents install claude-code
```

Orca asks once what the plugin may do: Desktop asks you, and the command line says to run it again with
`--approve <fingerprint>`. Orca does the install itself, so a closed Orca is opened in the background first. ZCode installs its plugin only in its own plugin store: `open-artifacts agents guide zcode`
prints the steps, and `open-artifacts agents prepare zcode` prepares the folder they use. For Doubao Work,
`open-artifacts agents install doubao` uploads the plugin with Doubao's developer command line, signing in on Doubao's
page the first time; `open-artifacts agents guide doubao` also gives a prompt to paste into a Doubao task, and the
steps to upload the ZIP by hand. For Grok Bot, `open-artifacts agents prepare grok-bot` writes a ZIP and
`open-artifacts agents guide grok-bot` gives the message that has a Bot copy it and save the skill. For Kimi Work (macOS), `open-artifacts agents install kimi` registers the plugin in
Kimi Work's Personal plugins with the command line inside the app, and you install it there with one click. The table below is the other way, from each plugin's
own repository with the app's own commands. Keep to one way per computer;
[Install and upgrade](plugins/README.md#install-and-upgrade) has the details, including what happens when you switch.

| Agent app | Install |
|---|---|
| [Claude Code](plugins/claude-code/README.md) (CLI, desktop, IDE) | Run `claude plugin marketplace add openartifactsai/open-artifacts-claude-code`, then `claude plugin install open-artifacts@open-artifacts`. |
| [Claude Desktop](plugins/claude-code/README.md#claude-desktop) (chat) | Add `open-artifacts mcp --harness claude-code` once as a local MCP server. No Claude Code plugin is required. |
| [Codex](plugins/codex/README.md) (CLI, app) and ChatGPT desktop | Run `codex plugin marketplace add openartifactsai/open-artifacts-codex`, then install **Open Artifacts** in Plugins. Restart Codex and approve the hooks in `/hooks` after installation and each update. |
| [Cursor](plugins/cursor/README.md) | Run `git clone --depth 1 https://github.com/openartifactsai/open-artifacts-cursor ~/.cursor/plugins/local/open-artifacts`, then run **Developer: Reload Window**. |
| [GitHub Copilot](plugins/copilot/README.md) CLI | Run `copilot plugin marketplace add openartifactsai/open-artifacts-copilot`, then `copilot plugin install open-artifacts@open-artifacts`. |
| [GitHub Copilot desktop app](plugins/copilot/README.md#github-copilot-desktop-app) | With MCP Apps enabled, use the Open Artifacts MCP server configured for Copilot CLI or add `open-artifacts mcp --harness copilot` under **Customize → MCP**. |
| [GitHub Copilot](plugins/copilot/README.md) in VS Code | Run **Chat: Install Plugin from Source** and enter `https://github.com/openartifactsai/open-artifacts-copilot`. |
| [Antigravity](plugins/antigravity/README.md) | Run `agy plugin install https://github.com/openartifactsai/open-artifacts-agy` (or copy the extracted `antigravity/` folder to `~/.gemini/config/plugins/open-artifacts`), then restart the app. |
| [Grok Build](plugins/grok/README.md) | Run `grok plugin install openartifactsai/open-artifacts-grok --trust` (or `grok plugin install` the extracted `grok/` folder), then start a new `grok` session. |
| [Grok Bot](plugins/grok-bot/README.md) (xAI's app with cloud Bots) | In Open Artifacts Desktop's **Agent plugins**, press **Install or Update** on Grok Bot's row, then Send in Grok Bot, and approve copying one file: the Bot saves the skill for all your Bots. Without Desktop, attach `open-artifacts-grok-bot.zip` from a release's **Assets** to a message to one of your Bots, with the prompt `npx -y @openartifactsai/cli@latest agents guide grok-bot` prints. Allow it to run commands on your computer, which needs Node.js 22.18+: Open Artifacts runs there. |
| [ZCode](plugins/zcode/README.md) | Clone `https://github.com/openartifactsai/open-artifacts-zcode` to a permanent location, add that folder as a plugin marketplace in Plugin Marketplace, then install **Open Artifacts** from the listing. |
| [Devin](plugins/devin/README.md) (CLI, Devin Desktop) | Run `devin plugins install openartifactsai/open-artifacts-devin`, then start a new session. |
| [WorkBuddy](plugins/workbuddy/README.md) (WorkBuddy AI desktop app) | In WorkBuddy, add `openartifactsai/open-artifacts-workbuddy` as a plugin marketplace (or the extracted `open-artifacts-workbuddy` folder), install **Open Artifacts** from it, then start a new task. |
| [Doubao Work](plugins/doubao/README.md) (豆包工作, macOS) | Run `npx -y @openartifactsai/cli@latest agents install doubao` (or **Install** in Open Artifacts Desktop's **Agent plugins**; add `--registry=https://registry.npmjs.org` after `-y` when your npm mirror lags). The first time, open the sign-in link it prints, check the code and approve, then run it again. Then start a new 「本地电脑」 (Local computer) task and ask for it by name (「用 Open Artifacts 做……」) or pick it under 「技能」 (Skills); a plain request goes to Doubao's own skills. By hand: upload `open-artifacts-doubao.zip` from a release's **Assets** in 「插件 · 技能」 (Plugins · Skills), the 「插件」 tab, 「+ 添加」 (Add), 「上传插件」 (Upload plugin). If needed, the launcher downloads the runtime on first use (about 40 MB). |
| [Kimi Work](plugins/kimi/README.md) (Moonshot AI's desktop app, macOS) | Run `npx -y @openartifactsai/cli@latest agents install kimi` (or **Install** in Open Artifacts Desktop's **Agent plugins**), then in Kimi Work open **Plugins**, the **Personal** tab, and install **Open Artifacts** (+). It has no repository of its own: by hand, extract `open-artifacts-kimi.zip` to a permanent location and register its `kimi/` folder with the command in the guide. |
| [MiniMax Code](plugins/minimax/README.md) (MiniMax's desktop agent app) | Run `npx -y @openartifactsai/cli@latest agents install minimax` (or **Install** in Open Artifacts Desktop's **Agent plugins**), then start a new session in MiniMax Code. It has no repository of its own: by hand, copy the `minimax/` folder of `open-artifacts-minimax.zip` to `~/.minimax/plugins/open-artifacts`. The first use downloads the runtime when the computer has none. |
| [Trae](plugins/trae/README.md) (ByteDance's AI IDE, the international edition) | Run `npx -y @openartifactsai/cli@latest agents install trae` (or **Install** in Open Artifacts Desktop's **Agent plugins**), then open a new Trae window. It has no repository of its own: by hand, copy the `trae/` folder of `open-artifacts-trae.zip` to `~/.trae/plugins/local/open-artifacts/current` and add the three hooks in the guide. |
| [Orca](plugins/orca/README.md) (1.4.276+) | Alongside your agents' own plugins: run `orca plugin install https://github.com/openartifactsai/open-artifacts-orca`, then run it again with the `--approve <fingerprint>` it prints to approve the access it lists. |
| [ChatGPT on the web](plugins/chatgpt/README.md) | Run the connector with `npx -y @openartifactsai/cli@latest chatgpt --workspace ~/Documents` and connect it over HTTPS. |
| [Gemini app](plugins/gemini/README.md) (macOS) | Open Gemini at least once. In Desktop’s **Agent plugins**, click **Install** for Gemini, or **Repair** if an earlier install copied only the launcher. Review file and network access and click **Allow Full Access**, then quit and reopen Gemini. Look for **Open Artifacts** under **Customize → Connectors → Custom apps**. For the command line, run `npx -y @openartifactsai/cli@latest agents install gemini` and follow the approval prompt. |
| [DeepSeek Harness](https://www.npmjs.com/package/dsh-open-artifacts) | In Plugins, choose **Add plugin** and enter `dsh-open-artifacts` as the npm package. In the CLI, run `dsh plugin --profile web add dsh-open-artifacts` for the web profile (without dsh installed, `npx -p @deepseek-ai/dsh dsh plugin --profile web add dsh-open-artifacts`; pnpm is needed). |
| [Pi](plugins/pi/README.md) | Run `pi install npm:pi-open-artifacts`, then start a new Pi session. |
| [OMP](plugins/omp/README.md) | Run `omp plugin install npm:omp-open-artifacts`, then start a new OMP session. |
| [OpenCode](plugins/opencode/README.md) (OpenCode 2) | Run `opencode plugin add opencode-open-artifacts`, then start a new session. On [Desktop 2.6.4+](plugins/opencode/README.md#opencode-desktop), approve the plugin to open artifacts in the session's side browser. |
| [Hermes Agent](plugins/hermes/README.md) | Clone `https://github.com/openartifactsai/open-artifacts-hermes` as `~/.hermes/plugins/open-artifacts`, run `hermes plugins enable open-artifacts`, and allow it to start turns with `hermes config set plugins.entries.open-artifacts.allow_gateway_injection true`. For a shared gateway, [link each profile to its own account](plugins/hermes/README.md#multiple-profiles-in-one-gateway). |

To upgrade, run your app's update command from the linked guide (`claude plugin update`, `codex plugin marketplace
upgrade`, `copilot plugin update`, `devin plugins update`, `git pull` in a cloned folder): each release updates these
repositories. If you installed with `open-artifacts agents install`, run `open-artifacts agents update --all` after
updating Open Artifacts instead. If you installed from the ZIP or a source checkout, the guide's Upgrade section says
how to switch to the repository, or how to replace the extracted folder with the new ZIP's. For Doubao Work, run
`open-artifacts agents update doubao` (or the install command again), or upload the new release's
`open-artifacts-doubao.zip`. For Grok Bot, press **Install or Update** in Desktop again, or send a Bot the new `open-artifacts-grok-bot.zip` with the same message. For Kimi Work, run `open-artifacts agents update kimi` after updating Open Artifacts,
then click **Update** on **Open Artifacts** in Kimi Work's **Plugins**, the **Personal** tab. For MiniMax Code, run
`open-artifacts agents update minimax` after updating Open Artifacts, then start a new session. For Trae, run
`open-artifacts agents update trae` after updating Open Artifacts, then open a new window. For the Gemini app,
run `open-artifacts agents update gemini` (Gemini's command stays the same), then quit and reopen Gemini.

Coming from Open Artifact (0.22 and earlier), whose plugins were named `open-artifact`: the old plugin keeps
working, and its runtime keeps updating, until you switch. To switch, run `open-artifacts agents migrate <app>`, or
uninstall it and install `open-artifacts` as above; [Switching from the `open-artifact` plugin](plugins/README.md#switching-from-the-open-artifact-plugin) has the
details, and each app's guide the commands.

In DeepSeek Harness, use **Update** on the Open Artifacts page to update the plugin. If you previously
linked a local checkout, remove the linked plugin in Plugins and add `dsh-open-artifacts` from npm.
You can leave the plugin enabled when installing a DeepSeek Harness desktop update.

In a new session, try one of these prompts.

```text
/open-artifacts slides a 6-slide pitch for this repo
/open-artifacts design three landing page options for a coffee shop
/open-artifacts whiteboard a retro board for last sprint
/open-artifacts sheets a monthly budget with categories and totals
/open-artifacts data a dashboard of signups by month from signups.csv
/open-artifacts docs a hiring plan for 2027 with roles, budget and timeline
/open-artifacts motion a 20-second launch animation for this app
/open-artifacts page a team lunch poll that remembers every vote
```

A template goes in the same place: `/open-artifacts podcast-digest@open-artifacts <link>` ([templates](docs/templates.md#use-it)).

The plugin adds the `Artifact`, `ArtifactData` and `ArtifactComments` MCP tools, the skill, and hooks that bring
page comments back into the session. Doubao Work's plugin is the skill alone: its agent runs the command line, and
after you send comments you tell it to check them. How each app gets comments back, and what was tested in each, is in
[plugins/README.md](plugins/README.md).

Only apps that support [MCP Apps](https://modelcontextprotocol.io/docs/extensions/apps) get `ShowArtifact`.
In [Claude Desktop](plugins/claude-code/README.md#claude-desktop) (chat and Claude Code sessions), [Codex Desktop](plugins/codex/README.md#the-card-in-the-conversation)
and the [GitHub Copilot desktop app](plugins/copilot/README.md#github-copilot-desktop-app), you can page through slides,
artboards, whiteboard pages, tabs and scenes, or explore a bar chart, in a read-only preview. [OpenCode Desktop](plugins/opencode/README.md#optional-preview-cards-in-opencode-desktop)
offers the same card as an option. Choose **Open in browser** to edit or comment.
[VS Code local chat](plugins/copilot/README.md#vs-code-local-chat), [Grok Build's classic IDE](plugins/cursor/README.md#grok-build-3354)
and [Antigravity](plugins/antigravity/README.md) can embed the live editor.

### 2. As a skill for any other agent

Install the prebuilt skill with the [Skills CLI](https://github.com/vercel-labs/skills). It carries the daemon, and
the agent drives it from the command line:

```bash
npx skills add openartifactsai/open-artifacts-skills -g
```

`npx skills update` upgrades it. Open Artifacts can also install the skill itself: `open-artifacts agents skill install --global`
(a whole copy in `~/.agents/skills`) or `open-artifacts agents skill install --project <folder>` (a whole copy in the
project, about 70 MB to keep out of git, or with `--light` a small `SKILL.md` that runs the global copy, safe to commit;
add `--link .claude/skills` and Claude Code reads the same copy); see [Install and upgrade](plugins/README.md#for-any-other-agent-the-skill). Every release is committed to
[openartifactsai/open-artifacts-skills](https://github.com/openartifactsai/open-artifacts-skills) and tagged `vX.Y.Z` there. Without the
Skills CLI, extract `open-artifacts-codex.zip` and copy `codex/skills/open-artifacts/` from inside
`open-artifacts-codex/` to your agent's skill directory. To test it from `open-artifacts-codex/`, run

```bash
node codex/skills/open-artifacts/scripts/open-artifacts.mjs artifact '{"action":"list","scope":"types"}'
```

### 3. One type on its own

After [building from source](#build-from-source), every built type folder runs by itself, without the daemon:

```bash
node artifact-types/design/scripts/cli.mjs open ./my-design --type design   # starts a local server, prints the URL
node artifact-types/design/scripts/cli.mjs wait ./my-design                 # blocks until someone presses "Send to agent"
```

Other commands: `check`, `generate`, `upload`, `context`, `comments`, `history`, `share`, `status`, `stop`, … Run the
CLI with no arguments for the full list.

## Access your library and delegate sharing

Open Artifacts starts on this computer only. To edit the same files from a second device, [enable the daemon's
HTTPS listener](docs/settings.md#open-your-library-over-https) with your address and certificate. No separate service is needed.

In **Settings → Access & limits → Agent permissions**, choose **Protected** (default), **Allow sharing** or
**Full access** for all local agent apps. [Compare permissions](docs/settings.md#agent-permissions).

## Deploy to your own server

A site gives your artifacts a web address that works when your computer is off: people sign in, open what is shared
with them, edit and comment together, and your agents publish to it. The guides are in [docs/](docs/README.md):

- [Putting artifacts on a site](docs/hosting.md): how a site works and which kind to run. Start here.
- [On your home or office network](docs/hosting-lan.md): no domain, plain http.
- [On your own server, with a domain](docs/hosting-server.md): Docker Compose with Caddy, sign-in providers, AWS.
- [On Azure Container Apps](docs/hosting-azure.md): one container, with Postgres and Blob Storage.
- [On Cloudflare](docs/hosting-cloudflare.md): a Worker with D1 and Durable Objects.
  - [Deploy from GitHub Actions](docs/hosting-cloudflare.md#deploy-from-github-actions): the same site from a
    template repository.
- [Connecting your computers and agents](docs/connecting-agents.md): `open-artifacts site add` (or `remote add`), publishing,
  publishing new artifacts by themselves, install-time presets, remote MCP, dashboards' data.
- [Plugins](docs/plugins.md): your company's sign-in, permissions from your own service, rules, events and
  invitation e-mails; using plugins and writing one.

## Development

We are no longer accepting external pull requests due to limited bandwidth — if you run into a problem, please describe
it clearly and [open an issue](https://github.com/openartifactsai/open-artifacts/issues/new/choose). For local setup and issue
guidelines, see [CONTRIBUTING.md](CONTRIBUTING.md).

### Build from source

From a source checkout, install dependencies and build the workspace and plugin folders.

```bash
npm ci
npm run build
node scripts/build-plugins.mjs
```

For local plugin development, use `dist/plugins/` wherever the installation guides use the extracted folder.

To run Desktop from the latest local sources with hot updates, use `npm run desktop` at the repository root. It
installs missing dependencies, builds the runtime and app, and watches changes. React/CSS update in place; runtime changes
rebuild and restart only the daemon (the open tabs reload); main-process and preload changes wait until you type `r`
in its terminal, so the app never jumps to the front by itself. The development profile is `.desktop-dev/`, the daemon port is 4890;
override them with `npm run desktop -- --home /tmp/oa-desktop --port 4891`. Your agents use another daemon, so to
build artifacts with them from Desktop, run `npm run desktop -- --shared-home`. See the [Desktop development guide](apps/desktop/DEVELOPMENT.md).

```bash
npm run typecheck
npm test             # unit tests (node --test)
npm run e2e          # end-to-end: drives the built types with the CLI and Chrome, see e2e/README.md
```

The Rust crates in `crates/` compile to WebAssembly. Their output is committed under `packages/wasm-*/generated/`,
so you only need Rust when you change a crate:

```bash
node scripts/build-wasm.mjs   # needs cargo + wasm32-unknown-unknown, wasm-bindgen, wasm-opt
```

### Releasing

`node scripts/build-npm.mjs` stages the npm packages in `dist/npm/`: the `@openartifactsai/*` libraries (compiled to
JavaScript with type declarations), `@openartifactsai/cli` (the `open-artifacts` command with the daemon vendored),
`dsh-open-artifacts`, `pi-open-artifacts`, `omp-open-artifacts` and `opencode-open-artifacts`. To release:

1. Raise the version with `node scripts/bump-version.mjs x.y.z` (every package, plugin manifest and built-in type
   shares one).
2. Run `node scripts/changelog.mjs` for the commits since the last tag, and add a `## [x.y.z] - date` entry at the top
   of [CHANGELOG.md](CHANGELOG.md) that says what changed for people using it (Added / Changed / Fixed), plus its
   compare link at the bottom.
3. Push the commit to `main`, then immediately push both tags on that commit together
   (`git push --atomic origin vx.y.z desktop-vx.y.z`). The npm and Desktop builds run alongside CI.
   Both publishers require Ubuntu and Windows CI on that commit. npm can publish independently of Desktop.
   The [Publish to npm](.github/workflows/publish-npm.yml) workflow requires a
   changelog entry for the tag. It publishes new package versions through npm trusted publishing, attaches
   one ZIP per plugin (`open-artifacts-<app>.zip`) to the tag's GitHub release
   and uses the changelog entry as its release notes. It
   then commits each plugin's build to the repository its app installs it from (`open-artifacts-claude-code`,
   `-codex`, `-copilot`, `-cursor`, `-devin`, `-zcode`, `-hermes`, `-agy`, `-grok`, `-workbuddy`, `-orca`) and the skill to
   `open-artifacts-skills`, tagged with the version, so installed plugins update with their app's own command. The
   website is maintained outside this repository and is deployed separately after a release.

A package npm doesn't have yet is claimed once from a computer before its first release:
`node scripts/publish-npm.mjs --claim` publishes its staged version and sets the workflow as its trusted publisher.
`node scripts/publish-npm.mjs` publishes from a computer too (`--dry-run` to look first).

0.23.0, the first release as Open Artifacts, is also published once under the old names, from a computer, so that what
was installed by them updates onto it: `node scripts/build-npm.mjs --legacy` stages `@open-artifact/cli`,
`dsh-open-artifact`, `pi-open-artifact` and `omp-open-artifact`, `node scripts/publish-npm.mjs --legacy` publishes
them, and `node scripts/publish-npm.mjs --deprecate-legacy` then marks the old names deprecated (see
[Build, test and release](docs/references/build-test-release.md#releasing)).

Open Artifacts Desktop shares the version numbers, with separate `desktop-v<version>` tags, and is released only when the app itself changed. Its [Desktop release workflow](.github/workflows/desktop-release.yml)
signs the macOS app with Developer ID, notarizes it and publishes ZIP / DMG assets and update metadata to GitHub, with
a Windows x64 installer and portable ZIP (not code signed yet) in the same release. The signed macOS Apple Silicon app
checks for updates by default and offers [one update](docs/settings.md#updates-in-desktop) that downloads only what changed:
the service and the built-in types, the app's own code, or the whole app when nothing smaller will do. Automatic download is optional. Open
Artifact Desktop 0.19.x updates to it in place and keeps its settings, sign-ins, installed artifact apps and
`open-artifact://` links.
See [desktop release setup](apps/desktop/RELEASING.md).

## Repository layout

| Path | Contents |
|---|---|
| `artifact-types/` | The nine types as skills: `SKILL.md`, `reference/`, `artifact-type.json` (`page` has no editor or CLI of its own). |
| `skills/open-artifacts/` | The one `/open-artifacts <type or template>` skill; `vendor/` (built) carries the daemon. |
| `plugins/` | The skill packaged per agent app, with hooks and MCP config ([README](plugins/README.md)). |
| **Platform** | |
| `packages/daemon` | The `open-artifacts` daemon: type registry, artifact library, agent tools, MCP, wake routing, the Harness API. |
| `packages/shell` | The daemon's pages: the Shell frame around every artifact, the library page at `/` (`packages/library-page`, with its Templates and Settings views), and a site's home page. |
| `packages/protocol` | Typed contracts shared by the daemon, harness adapters, type servers, the Shell and pages. |
| `packages/harness-kit` | The SDK an agent app uses to connect to the daemon, show pages and receive wakes ([README](packages/harness-kit/README.md)). |
| `packages/runtime` | `window.openartifacts`, the capability API pages use (files, uploads, user, agent, presence, downloads). |
| `packages/type-server`, `packages/server-sdk` | The per-type local server and `cli.mjs`; shared server code. |
| **Types** | |
| `packages/slides-core`, `slides-editor` | Slides model (HTML subset, `deck.json`) and editor. |
| `packages/design-core`, `design-editor`, `dc` | Design model (`canvas.json`), editor, and the `.dc.html` artboard format. |
| `packages/design-system-core`, `design-system-editor` | Design System model (token grammar, CSS compiler) and editor. |
| `packages/whiteboard-core`, `whiteboard-editor` | Whiteboard model (schema, live sync, geometry) and editor. |
| `packages/sheets-core`, `sheets-editor` | Sheets model (workbook, cells, styles, tables, charts) and editor. |
| `packages/data-core`, `data-editor` | Data model (datasets, queries, rules, the dashboard page) and editor. |
| `packages/docs-core`, `docs-editor` | Docs model (blocks and characters with ids, ops, suggestions, markdown) and editor. |
| `packages/motion-core`, `motion-stage`, `motion-audio`, `motion-export`, `motion-editor` | Film documents, keyframes, the sandboxed stage and its `kit`, audio synthesis and mixing, the timeline editor and exports. |
| **Shared** | |
| `packages/live-store` | Live document sync shared by Whiteboard, Data and Motion. |
| `packages/ui`, `editor-kit`, `export-kit` | UI kit (Base UI + Tailwind), what editors share (comments, history, presence…), browser-side exports. |
| `packages/canvas-engine`, `wasm-*`, `crates/` | WebGL2 canvas engine and the Rust/WebAssembly crates behind it, exports, whiteboard geometry, data rules, the sheets formula engine and motion (GIF/MOV encoding, flash analysis). |
| `examples/` | Runnable integrations of an agent app ([README](examples/README.md)). |
| `e2e/` | End-to-end tests. |
| `scripts/` | `build.mjs`, `build-plugins.mjs`, `build-skill.mjs`, `build-wasm.mjs`. |

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE).
