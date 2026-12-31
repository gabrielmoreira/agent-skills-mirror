# Open Artifacts documentation

[中文](README.zh-CN.md)

Guides written for both **people** (fast overview, concrete workflows, examples) and **AI agents** (exact tools, CLI commands, decision rules, and safety checks).

## Getting started & core concepts

| Guide | Read it when |
| --- | --- |
| [What is Open Artifacts?](overview.md) | You want to understand what Open Artifacts is, its core advantages, how the daemon/Shell/agent loop works, and how to get started. |
| [Artifact types overview](artifact-types.md) | You want to compare all 9 built-in artifact types, decide which type fits a task, or understand the storage models. |
| [How agents use Open Artifacts](agent-guide.md) | You are an AI agent (or setting up one) and need the exact MCP tools, CLI fallback, creation lifecycle, comment handling, and safety rules. |
| [Settings, and where artifacts are kept](settings.md) | You want to know where a new artifact's folder goes (your Open Artifacts folder or the project), choose it for everything, one project or one artifact, or read and set Open Artifacts' settings (`open-artifacts config`, or Settings on the home page), including the model sources, permissions and usage files pages' model and connector calls use; and opening the pages of Open Artifacts on a server from your own computer through one forwarded port. |
| [Anonymous statistics](statistics.md) | You want to know what Open Artifacts counts (installs of official templates and a few numbers a day), exactly what is sent and when, what is never sent, how to read what was sent, and how to turn it off. |
| [The library page and its folders](library.md) | You want to sort a long list of artifacts into folders on the library page: make, open, rename, pin, move and delete folders, file artifacts in them, and what search shows; and, on a site, sharing a folder with people, the folders shared with you, and the move that asks before it changes who can open something. A library folder is not a folder on disk. |
| [Sharing an artifact to the web](sharing.md) | You want a read-only link anyone can open for one artifact, or to share to a site: the sites (this network, the built-in one, the ones you add), sign in, share, update, stop, the default site (`open-artifacts site`, `open-artifacts share`, the older `open-artifacts account`). |
| [Sending a doc to WeChat, Feishu, Google Docs or your blog](send.md) | You want a doc in the drafts of a WeChat Official Account, in Feishu, in Google Docs or on your own blog: getting the keys, signing in, what arrives and what changes on the way, updating it later, what stays on this computer, and what to do when it fails. |
| [Templates: make, share and install](templates.md) | You want a reusable way to make one kind of artifact (a translation in your style, a weekly report): describe it in a sentence for your agent, then share it as a `.zip` or from GitHub, and install others'. |
| [Making your own artifact types](custom-types.md) | You want a kind of page you make again and again as a type of its own: make, check and try one, turn a page into a type, turn types off, trust a project's types. |

## Artifact type guides

Detailed feature breakdowns and usage guides (for both users and agents) for each built-in type:

| Type | Guide | Best for | Exports |
| --- | --- | --- | --- |
| `slides` | [Slides](types/slides.md) | 16:9 / 4:3 decks, speaker notes, builds, full-screen presenter | PDF, PPTX, HTML, PNG |
| `design` | [Design](types/design.md) | Infinite canvas of live `.dc.html` artboards, prototypes, print pieces | PNG, JPEG, PDF, HTML (+ Figma, ZIP) |
| `design-system` | [Design System](types/design-system.md) | Brand book, multi-theme tokens, live component previews, asset groups | Installed by Design, Slides, Data, Motion |
| `whiteboard` | [Whiteboard](types/whiteboard.md) | Shared infinite board: stickies, shapes, arrows, ink, tables, live embeds | PNG |
| `sheets` | [Sheets](types/sheets.md) | Multi-sheet spreadsheets with Rust/WASM formula engine, tables, charts, interactive panels | XLSX, CSV |
| `data` | [Data](types/data.md) | Live dashboards & reports from MCP connectors, CSV/JSON files, calculations | PDF, HTML, JSON |
| `docs` | [Docs](types/docs.md) | Multi-tab living documents with smart chips, tracked suggestions, Mermaid diagrams | Markdown, Word (`.docx`), PDF, HTML |
| `motion` | [Motion](types/motion.md) | Short animated films drawn from time `t`, score, voiceover, by-hand editing | MP4, GIF, HTML player, ZIP |
| `page` | [Page](types/page.md) | A free HTML page the agent writes, with the runtime capabilities it declares | — |

## Self-hosting & extensions

Guides for putting artifacts on a **site** (a server that gives them a web address that works when your computer is off) and connecting your computers and agents to it:

| Guide | Read it when |
| --- | --- |
| [Putting artifacts on a site](hosting.md) | You want to know how a site works and which kind to run. Start here. |
| [A site on your home or office network](hosting-lan.md) | Everyone is on one network; no domain, plain http. Includes systemd, launchd and Docker set-ups. |
| [A site on your own server, with a domain](hosting-server.md) | A VPS or EC2 with Docker Compose and Caddy, sign-in providers, AWS CloudFormation, backups. |
| [A site on Azure Container Apps](hosting-azure.md) | No server and no disk to look after, in your Azure subscription: Postgres, Blob Storage, a managed identity. |
| [A site on Cloudflare](hosting-cloudflare.md) | No server to look after: a Worker, D1 and Durable Objects. |
| [Connecting your computers and agents](connecting-agents.md) | Connecting a computer, publishing, publishing by itself, install-time presets per agent app, remote MCP, dashboards' data. |
| [Plugins](plugins.md) | People should sign in with your company's login, permissions should come from your own service or a table, an action must be refused by policy, or other systems must hear what happens. Using plugins on Node and Cloudflare, five worked examples, and writing one. |

Each hosting guide works for a person reading it and for an agent doing it on someone's behalf: the steps are numbered, each with the exact command, the output to expect, a check and what to do if it fails, and each guide starts with the questions an agent must ask rather than guess.

## Integrating Open Artifacts into an agent product

For engineers who ship an agent app (desktop, IDE extension, command-line agent, web app with a local helper) and want
its agent to make artifacts, show their pages in the app, and get people's comments back:

| Guide | Read it when |
| --- | --- |
| [Integrating Open Artifacts](integrating.md) | Start here: the levels from a skill file to pages in your UI, with code from the examples and a checklist. |
| [The agent tools](integrating/tools.md) | Callers, action kinds for approval prompts, what leaves the computer, session permissions, ownership. |
| [Wake](integrating/wake.md) | Comments and page requests reaching the right session; owner versus collaborator. |
| [MCP events](integrating/mcp-events.md) | Feedback pushed to an MCP client as `artifact.feedback` events (Beta): poll, stream, and webhooks on a site. |
| [Showing pages in your UI](integrating/embedding.md) | Frames and top-level views, allowed origins, the Shell's requests, thumbnails. |
| [Remote types](integrating/remote-types.md) | Types whose pages live on another computer. |
| [Carry Open Artifacts as part of your app](integrating/host-app.md) | Your product offers it as its own: only some types, your own marketplace and preinstalled templates, installs in your pages (`oa.templates`), and agents that ask through your app. |
| [Runtime and updates](integrating/runtime.md) | Shipping the runtime with your app, which copy starts, update policy. |
| [Apps not written in JavaScript](integrating/non-node.md) | The stdio bridge, with a Python sketch. |
| [Answering pages' model calls](integrating/sampling.md) | Your app as a model source for pages: `sample.create`, one round at a time on your own model. |
| [Writing a media command source](integrating/media.md) | A program of your own that makes speech, transcripts, pictures, music, sound effects or video for artifacts: `describe` and `run` over standard input and output; or one tool of an MCP connector, with a mapping. |
| [Writing a program to send docs with](integrating/send-program.md) | A program of your own as a place docs are sent to: `describe` and `run` over standard input and output, with a short example. |
| [Adding an endpoint to your site, for docs to be sent to](integrating/blog-endpoint.md) | Your blog or website takes docs as posts, with their pictures and videos: the interface (Micropub), the smallest version, drafts, updates, security, how to check it, and an example server. Hand it to your coding agent. |
| [Lending your app's connectors to pages](integrating/connectors.md) | Pages calling your app's MCP servers as `host:<name>`: `mcp.listTools` and `mcp.callTool` (feature `mcp.proxy`). |
| [Security](integrating/security.md), [Testing](integrating/testing.md), [Known limits](integrating/limits.md) | Trust boundaries, the fake daemon and `doctor`, what does not work yet. |
| [Harness API](spec/harness-api.md), [Embed](spec/embed.md), [Profile](spec/profile.md) references | Every method, message and field. |
| [Site discovery](spec/site-discovery.md) | What a site tells the computers that link to it (`/.well-known/open-artifacts`): its name, live or snapshot sharing, access levels, roles, and what an account has or can upgrade to. |
| [Sharing to the web: routes and service](spec/share-service.md) | The daemon's `webshare.*` routes and events a Shell drives, and the share service's API the daemon calls. |

Runnable code: [examples/](../examples/README.md).

## More detail for operators & contributors

- [AGENTS.md](../AGENTS.md) and `docs/references/` — Coding-agent guide, architecture, build/test/release, and documentation sync rules.
- [plugins/README.md](../plugins/README.md) — Every supported agent app, hooks, and MCP wiring.
- [packages/host/README.md](../packages/host/README.md) — Every setting of the Node site.
- [deploy/cloudflare/README.md](../deploy/cloudflare/README.md) — The Worker's internals, limits and costs.
- [deploy/aws/README.md](../deploy/aws/README.md) — AWS deployment details.
- [deploy/azure/README.md](../deploy/azure/README.md) — What the Azure template creates, and its parameters.
