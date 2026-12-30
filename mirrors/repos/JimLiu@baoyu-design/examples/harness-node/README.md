# Headless host example

The smallest complete agent app on `@openartifactsai/harness-kit`: one chat session, no window. It shows each step an
app takes to integrate Open Artifacts, with a scripted stand-in where a real app has its model.

```bash
node examples/harness-node/main.mjs --workspace /tmp/demo [--type slides] [--once]
```

It needs Node 22.18 or later and the repository's dependencies (`npm install` at the root). It connects to the
running daemon, or starts one from the runtime it carries: `hostRuntime()` in [`harness.mjs`](harness.mjs) takes the
installed `@openartifactsai/cli` package, or in this repository the built `skills/open-artifacts` folder, and passes it
with its version as `runtime`. With neither it stops and says how to get one (`npm install @openartifactsai/cli`, or
`npm run build` then `node scripts/build-plugins.mjs`), unless `OPEN_ARTIFACTS_DAEMON_BIN` names an `open-artifacts`
entry file. An app of your own passes the runtime folder it ships ([runtime](../../docs/integrating/runtime.md)).

Then it attaches session `chat-1`, registers the tools in the
agent's own tool registry, installs the skill, makes an artifact (`quickstart` → `publish` → writes a file → `open`),
reads the page context, and then prints every message the page sends until you stop it (`--once`: after the first).
Open the printed page address, comment on the artifact or use **Ask**, and the line `wake turn …` appears.

With an OpenAI-compatible endpoint in the environment it also answers pages' model calls (the page capability `sample`)
with that model, streamed; without one it declares no `sample` cap and the daemon never asks it:

```bash
HARNESS_NODE_MODEL_URL=https://api.openai.com/v1 HARNESS_NODE_MODEL=<model> HARNESS_NODE_MODEL_KEY=<key> \
  node examples/harness-node/main.mjs --workspace /tmp/demo
```

`HARNESS_NODE_MODEL_KEY` may be left out for a local model that needs none ([sampling](../../docs/integrating/sampling.md)).

With an OpenAI-compatible Images endpoint in the environment it also makes pictures for artifacts (`media.create`,
kind `image`) with that model; without one it declares no `media` cap. The person can then choose it in Settings →
Models, and it answers the artifacts it made itself ([media from your app](../../docs/integrating/media-adapter.md)):

```bash
HARNESS_NODE_IMAGE_URL=https://api.openai.com/v1 HARNESS_NODE_IMAGE_MODEL=<model> HARNESS_NODE_IMAGE_KEY=<key> \
  node examples/harness-node/main.mjs --workspace /tmp/demo
```

With `HARNESS_NODE_MCP=1` it also lends pages an MCP server of its own, `notes` (the page capability `mcp`, as
`host:notes`); without it it declares no `mcp` cap ([connectors](../../docs/integrating/connectors.md)):

```bash
HARNESS_NODE_MCP=1 node examples/harness-node/main.mjs --workspace /tmp/demo
```

## Files

Each file covers one part of the integration. `examples/harness-electron` imports the same modules.

| File | What it shows |
| --- | --- |
| `harness.mjs` | `connectHarness`: the one `createHarness` call, with the caps a native-tools host declares. |
| `agent.mjs` | `ScriptedAgent`: a session with a transcript and a tool registry (your app's agent goes here). |
| `tools.mjs` | Registers `oa.tools()` in the agent, each call going back through `oa.call` with the session as caller; `oa.wrote` for files the agent wrote itself. |
| `wakes.mjs` | The `wake` callback: routes by `source.from.kind` — the owner's words start a turn, a collaborator's comment or a finished task is a notice. `requestBubbles` turns `source.requests` into chat bubbles: the owner's `userText`, else `text`, with a chip from `selectionSnapshot`. |
| `artifacts.mjs` | Artifact cards from `on('artifact')`, one per artifact and session, keyed by the `open-artifacts://` link. |
| `skill.mjs` | `installSkill` into the app's skill folder, and `commands()` for the command menu. |
| `allowlist.mjs` | The origins an artifact view may load, from `embedOrigins()` and `embed/origins` events; remote origins only once trusted. |
| `places.mjs` | Keeps the Shell fragment for `goto`, including a whiteboard page (for example `#page-0bc4f7014d95`) or a Motion cut and watch mode. Clears it when the page reports an empty place. |
| `sample.mjs` | `modelFromEnv`: `createHarness({ sample })` from the environment. Each `sample.create` round goes to `<HARNESS_NODE_MODEL_URL>/chat/completions` with plain `fetch`, deltas go back through `onText`, `signal` aborts the request, HTTP 429 refuses `rate_limited`, an unreachable endpoint or an HTTP 5xx `unavailable`, and any other failing answer is a failed round. |
| `mcp.mjs` | `lentServersFromEnv`: `createHarness({ mcp })` with an in-memory server `notes` (`list_notes` read-only, `add_note` a write, `broken` always a tool error). `listTools` lists it, `callTool` answers a result (`isError: true` for a tool that ran and failed) or throws a refusal with a `code`. The daemon asks the person before any call gets here. |
| `media.mjs` | `mediaFromEnv`: `createHarness({ media })` from the environment. Each `media.create` of kind `image` goes to `<HARNESS_NODE_IMAGE_URL>/images/generations`, the pictures are written into `outDir`, progress goes back through `onProgress`, HTTP 429 refuses `rate_limited`, reference pictures `unsupported`. The kit moves the files either way. |
| `main.mjs` | The run above, putting the pieces together. |

## Test

```bash
node --test examples/harness-node/harness-node.test.mjs
```

The test covers the shared modules, `mcp.mjs`, `sample.mjs` and `media.mjs` (against the kit's fake daemon and local stand-ins for
OpenAI-compatible endpoints: a streamed round, HTTP 429, a cancel that stops the request; pictures handed over by path and by address), then bundles the daemon from source into a temporary folder, starts `main.mjs`
against it in a temporary `OPEN_ARTIFACTS_HOME` with a small user type, sends a page request
(`POST /api/open-artifacts.artifacts.ask`, what the Shell's **Ask** sends), and checks that the session got it live as
the owner's turn. The root `npm test` runs it.
