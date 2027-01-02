# Harness API reference

[中文](harness-api.zh-CN.md)

This page lists every method, notification, event, feature and error of the Harness API, protocol 1. The TypeScript
types are in `packages/protocol/src/harness.ts` (`AdapterToDaemon`, `DaemonToAdapter`, `HarnessEvent`). For what to do
with them, start at [Integrating Open Artifacts](../integrating.md).

## Transport

| | |
| --- | --- |
| WebSocket | `ws://127.0.0.1:<port>/__harness`, subprotocol `open-artifacts-harness` |
| Messages | JSON-RPC 2.0; both sides send requests |
| Port and token | `<home>/daemon.json` (`port`, `token`, `pid`, `version`) |
| stdio | `open-artifacts harness --stdio --harness <name>`: the same methods as JSON lines ([other languages](../integrating/non-node.md)) |
| HTTP polling | [below](#http-polling) |

The first request must be `hello`. Anything else before it is refused `unauthorized`.

## Versions and the compatibility promise

`PROTOCOL_MIN` and `PROTOCOL_MAX` are both `1`. The adapter says the versions it speaks in `hello` (`protocols: { min,
max }`; left out means 1); the daemon answers with the highest both speak. When none is shared, `hello` fails with
`unsupported_protocol` and a fix line saying which side to upgrade.

Within one protocol version, methods, optional fields, events and feature names are only ever **added**. Check a
feature by name before using it; never compare daemon versions. Ignore fields and events you do not know.

From 0.14.0, every release whose Harness API, Shell or wake messages, kit, shipped profiles or stdio framing changed has
an `### Integrators` section in [CHANGELOG.md](../../CHANGELOG.md) saying what changed for you.

### Names from before the rename

Up to 0.22 the product was Open Artifact, and its names had no `s`. Use the names on this page. The daemon still
answers an adapter built on 0.22: the subprotocol `open-artifact-harness`, the routes `/api/open-artifact.*` and
`/__open-artifact/health` (which answers `openArtifact: 1` beside `openArtifacts: 1`), the headers `X-Open-Artifact-*`,
and links `open-artifact://artifact/<id>` and `open-artifact://type/<id>` in tool arguments (answers give
`open-artifacts://`). An adapter that asked for `open-artifact-harness` only, or attached at
`/api/open-artifact.session.attach`, gets wakes whose `source.kind` is `open-artifact.event`; every other adapter gets
`open-artifacts.event`. A connection by `open-artifact-harness` is also sent every `open-artifacts://` link as
`open-artifact://`, the scheme a 0.22 kit's `owns()` knows. The kit asks for both subprotocols, the new one first; it
still finds a 0.22 daemon that is running (by `/__open-artifact/health`) and calls its Library API at
`/api/open-artifact.*`, so `ensureDaemon` replaces it with a newer runtime as it does any older daemon.

## Features

`hello`'s answer lists `features`. A daemon lists only what it implements.

| Feature | The daemon |
| --- | --- |
| `hello.profile` | keeps the profile an adapter reports in `hello` |
| `skill.get` | answers `skill.get` |
| `commands.list` | answers `commands.list` |
| `embed.origins` | answers `embed.origins` and sends `embed/origins` events |
| `shell.command` | answers `shell.command` |
| `shell.event` | calls `shell.event` for top-level views |
| `view.context` | answers `view.context` and sends `view/context` events |
| `session.may` | enforces `session.attach`'s `may` and `role` |
| `wake.drafted` | takes the answer `drafted` |
| `wake.held` | takes the answer `held`: the message waits in the session's inbox, and the profile's nudge is not run |
| `session.orca` | wakes the sessions attached with `orca` in the Orca app, and answers `session.wake` ([below](#sessions-in-orca)) |
| `wake.session` | takes `{ status, session }` and moves ownership to that session |
| `wake.from` | puts `reason` and `from` in a wake's `source` |
| `tools.actions` | gives each tool's `actions` (action → kind) in `tools.list` |
| `quickstart.steps` | `quickstart` answers `steps`, `existing`, `rules`, `replaces`, and takes `type` |
| `types.remote` | describes types with `remote` and `origin`, gives `remoteActions`, and puts `remote` in `host.open` |
| `hello.runtime` | records `hello`'s `runtime` and starts the newest compatible runtime |
| `runtime.update` | answers `runtime.status` and `runtime.update`, and sends `runtime/update` events |
| `types.source` | describes types with `source` (`builtin`, `local`, `installed`) and, for an installed one, `installed_from` and `third_party_notice`, wherever types are listed and when an artifact is read; puts `third_party_notice` next to `instructions` when one is created or adopted; a project type not trusted yet gets its own `third_party_notice`, and reads of an artifact of either (`Artifact`, `ArtifactData`, `ArtifactComments`) add a page-content one |
| `view.open` | answers `view.open`: the addresses to show one of its own artifacts in your app, with no session |
| `view.resume` | answers `view.resume`: a top-level view goes on with your new connection |
| `inbox.return` | answers `inbox.return`: messages you took from a session's inbox and could not hand to its agent wait there again |
| `wake.request.parts` | may put `userText` (the person's words) and `selectionSnapshot` (what was selected at Send) on a wake's `source.requests` entries |
| `wake.comment.marks` | may put a comment's number `n`, its `target` and `space`, its newest `annotation` (marks drawn on the artifact) and `picture` (a PNG in the artifact folder) on a wake's `source.threads` entries and on `source.requests` entries that are comments; the agent's `text` has a `Comment: #n` line and the marks in words |
| `wake.request.attachments` | may put `attachments` (the images the person added in the Shell's Ask pane: `name`, `type`, and the absolute `path` of each on this computer) on a wake's `source.requests` entries; the agent's `text` names the paths |
| `sample.create` | calls `sample.create` on an adapter whose caps declare `sample`, takes its `sample.delta` notifications and sends `sample.cancel` |
| `mcp.proxy` | sends a page's call of `host:<name>` to an adapter whose caps declare `mcp`: calls `mcp.listTools` and `mcp.callTool`, and sends `mcp.cancel` |
| `session.start` | calls `session.start` on an adapter whose caps declare `sessions.start`, when the person picks its app for an artifact no session owns |
| `session.models` | calls `session.models` on an adapter whose caps declare `sessions.models` too, and `session.start` then carries the `model` and `effort` the person picked from its answer |
| `media.create` | calls `media.create` on an adapter whose caps declare `media` (speech, transcripts, pictures, music, sound effects and video for artifacts), takes its `media.progress` notifications, sends `media.cancel`, and serves the call's one-time file addresses |
| `install.request` | in the home of an app that [carries Open Artifacts](../integrating/host-app.md), calls `install.request` on that app's adapter when an agent needs a template the person decides about, and takes `install.requests` and `install.answer` |
| `embed.language` | shows its pages in the language an app says: `lang` on their address, and `language` in [`host_hello`](embed.md#host--shell) |
| `embed.shown` | plays nothing of a page an app has put away and keeps loaded: `shown: false` in [`host_hello`](embed.md#host--shell) |

`session.*`, `tools.list`, `tools.call`, `agent.wrote`, `artifact.open`, `inbox.take`, `inbox.wait` and `subscribe` are
the base protocol and need no feature.

## `hello`

| Param | Type | |
| --- | --- | --- |
| `harness` | string | `^[a-z0-9][a-z0-9._-]{0,40}$` |
| `token` | string | from `daemon.json` (not over stdio) |
| `caps` | `AdapterCaps` | below |
| `protocols` | `{ min, max }` | |
| `kit` | `{ name, version }` | the SDK you build on |
| `profile` | part of a [profile](profile.md) | kept when the daemon lists `hello.profile`; never `nudge` |
| `runtime` | `{ dir, version, update? }` | the runtime you carry ([runtime](../integrating/runtime.md)) |

Result: `{ protocol, daemon, connection, features }`.

### `AdapterCaps`

| Field | Type | Means |
| --- | --- | --- |
| `wake` | `{ resume?, mode?: 'auto' \| 'draft' }` | you take `wake.deliver`; `resume`: you can bring back a closed session; `draft`: you put the text in the input |
| `open` | `true` or `{ embed: 'frame' \| 'view', origins, remote?: 'allow' \| 'ask' \| 'deny' }` | you take `host.open` |
| `agentName` | string | what your app calls its agent |
| `tools` | `'cli' \| 'mcp' \| 'native'` | how your agent reaches the tools |
| `commands` | `{ names, menu? }` | your command names; `menu`: you list one entry per type |
| `library` | `'home' \| 'cards' \| 'own'` | where the person finds artifacts; `cards` changes what the agent is told (see below) |
| `sample` | `{ tiers?, images?, tools?, stream?, inherit? }` | you answer `sample.create`: a page's model round on your app's own model ([below](#samplecreate)) |
| `mcp` | boolean | you answer `mcp.listTools` and `mcp.callTool`: you lend your app's MCP servers to pages as `host:<name>` ([below](#mcpcalltool)) |
| `media` | `{ speech?, transcript?, image?, music?, sfx?, video?, remote? }` | you answer `media.create` for those kinds with your app's own models; each says what it can do ([below](#mediacreate)) |
| `sessions` | `{ start?: boolean, models?: boolean }` | `start`: you take `session.start`: your app can start a new session whose first turn gets a message ([below](#sessionstart)). `models`: you also answer `session.models`: the models such a session can run on, for the person to pick one ([below](#sessionmodels)); it says nothing without `start` |
| `installs` | boolean | you take `install.request`: your app asks the person about templates agents need. Only for the app the home belongs to ([below](#installrequest)) |

`library: 'cards'` changes the texts the agent gets (`skill.get`, its `prompt`, `quickstart`'s steps, the results of
`publish` and `import`): it names an artifact by its title and gives no page address, since your app's card opens it. An
`Artifact open` that was shown nowhere answers `{ opened: false, next }` without `view_url`, and `next` says that the
artifact is ready and opens from its card. The other values change nothing. The daemon checks the value, records it,
writes it in its log and in `GET /api/open-artifacts.harnesses`, and `doctor --session` prints it (`library (not said)` when it is left out).
Artifact events, the home page and `embedLibrary` work the same with any value or none. Leave it out when your app has
no place that lists artifacts; there is no separate value for that.

## Adapter → daemon

| Method | Params | Result |
| --- | --- | --- |
| `session.attach` | `session`, `workspace`, `title?`, `status?` (`idle` \| `running`), `pid?`, `may?`, `role?`, `orca?` | `{ key, inbox, waiting? }` |
| `session.status` | `session`, `workspace`, `status` | `{ ok }` |
| `session.detach` | `session`, `workspace` | `{ ok }` |
| `session.rename` | `session`, `workspace`, `title` | `{ ok }` |
| `session.wake` | `session`, `workspace` | `{ ok, reason? }`; feature `session.orca`, [below](#sessions-in-orca) |
| `tools.list` | `{ short? }` | `{ tools }` (name, description, inputSchema, `actions`, `remoteActions`). `short: true`: the same tools and arguments with short texts, or the lean tools where the profile says [`leanTools`](profile.md); the details come with `quickstart`'s `steps`, `{action: "help", name}` (an action, or a topic it lists without a name) and a refused call's `fix`. A daemon from before it answers the whole texts |
| `tools.call` | `name`, `arguments` (beside `action`, or in `args`), `caller?` | the tool's result |
| `agent.wrote` | `paths`, `caller?` or `session`/`workspace` | `{ ok, artifacts? }` |
| `artifact.open` | `url`, `caller?` or `session`/`workspace` | `{ opened, view_url? }` |
| `inbox.take` | `session`/`workspace` or `caller` | `{ messages }` |
| `inbox.wait` | the same, `timeoutMs?` (default 10 minutes, at most an hour) | `{ messages }` |
| `inbox.return` | `session`/`workspace` or `caller`, `messages` (as `session.attach`'s `inbox` gave them, at most 500) | `{ ok, returned }`; feature `inbox.return` |
| `subscribe` | `on` | `{ ok }`; `event` notifications follow while on |
| `skill.get` | `form?` (`entry` \| `full`), `command?`, `agentName?`, `tools?`, `toolNames?`, `opens?`, `locale?` | `{ name, description, argumentHint, body, version, etag, prompt? }` |
| `commands.list` | `command?`, `locale?` | `{ commands }`: `text`, `type`, `title`, `description`, `base?` (only on a template: the built-in types it makes), `templates?` (starting prompts), `remote?`, `origin?`. In order: built-in types, other types, templates. `text` names a marketplace's template by its entry (`<slug>@<marketplace>`) |
| `embed.origins` | — | `{ origins, entries }`; an entry has `origin` or `pattern`, `kind` (`daemon` \| `frame` \| `server` \| `url`), `type?`, `remote` |
| `shell.command` | `view`, `command` (a host message) | `{ ok }` |
| `view.context` | `url`, `session?`, `workspace?` | `{ at, context, changed }`; owner session only |
| `runtime.status` | — | `RuntimeStatus`, [below](#runtimestatus) |
| `runtime.update` | `version?` | `{ installed, pending, message }` |
| `view.open` | `url` (`open-artifacts://artifact/<id>`, or this daemon's `http://<host>:<port>/a/<id>`) | `{ url, view_url, title?, view?, embed_url?, remote? }`: what `host.open` carries, without `session` |
| `view.resume` | `view`, `url` (the view's `embed_url`), `session?` | `{ ok }` |
| `install.requests` | — | `{ requests }`: what agents wait for and the person has not answered, as `install.request` carries it; feature `install.request` |
| `install.answer` | `id`, `answer` (`install` \| `decline`) | `{ state: 'installed', type }`, `{ state: 'declined' }` or `{ state: 'failed', code, message }`; feature `install.request`, [below](#installrequest) |

`session.status` (and `session.attach`'s `status`) is what the person sees: while a session is `running`, the pages of
the artifacts its turn works on say its agent is working (the Shell's top bar, the library's badge, and the page
itself). A turn works on an artifact once it calls an artifact tool on it or makes it, opens it, writes its files
(`agent.wrote`), or takes a wake for it; a wake that reaches an idle session counts for the turn it starts. The pages of
its other artifacts stay as they are, and the turn's end forgets them all. Set it back to `idle` when the turn ends,
also when it fails or is stopped, or those pages keep saying so.

`skill.get` `form`: `full` (the default) is the whole skill; `entry` is a short one that has the agent call `quickstart`
for the rest, for an agent that has the tools ([commands and the skill](../integrating.md#commands-and-the-skill)).

`skill.get` `opens` picks the skill's "show it" step: `host` (your app shows the page by itself), `agent-browser` (the
agent opens `view_url` in its own browser panel), `system` (the computer's browser), `link` (the agent gives the person
`view_url`). Left out, the daemon uses `host` when your caps (from `hello` or the profile) have `open`, else a general
step that covers a built-in browser and the computer's browser.

`view.open` is for the person opening an artifact from your app (a recent list, a link), when no agent asked. It
takes only this daemon's artifacts: another daemon's address, a published page or a `/page/` address is
`invalid_argument`, and an unknown id `not_found`. An adapter with `caps.open.embed: 'view'` gets a `view` and a
ticketed `embed_url`; any other gets `embed_url` without a ticket. The daemon shows nothing by itself.

`view.resume` takes a top-level view back after your connection dropped or the daemon started again
([view tickets](embed.md#view-tickets)). Give the `session` that `host.open` named, and none for a view
of `view.open`: the daemon refuses another one, and the view's `shell.event` calls carry it again. `not_found` means that
the view has ended: replace it with `view.open`.

`session` and `workspace` name a session of the calling harness. A session with no id is keyed by its workspace.
`may` is `{ create?, modify?, remove?, reply? }` ([tools](../integrating/tools.md#session-permissions)).
A session with `modify: false` can list media sources. It cannot call `media` with a `kind`, including `transcript`.

### Sessions in Orca

For an adapter that runs in the Orca app and speaks for the agents there (feature `session.orca`). `session.attach`'s
`orca` has the daemon wake the session's idle agent with Orca's command line:

| Field | Means |
| --- | --- |
| `wake` | the person's switch in Orca. `true`: the daemon wakes this agent with `orca.wakeIdleAgents` `auto` too; `false`: it never does by itself |
| `terminal?` | the agent's terminal as Orca names it (`term_…`); left out for a chat, which the agent's hooks name |
| `line?` | the line the person set in Orca, over `orca.wakeLine` |
| `cli?` | the absolute path of this Orca's command line, for a daemon that finds none |

The messages that wait stay in the session's inbox: `inbox` is empty, and `waiting` lists the ids of the artifacts they
are about. Answer `wake.deliver` with `failed`, report `session.status`, and attach again when a field changes.

`session.wake` sends the line now because the person asked, whatever the switches say, for a session this connection
attached with `orca`. It answers `ok: false` with a `reason` when it did not: `empty` (nothing waits, or the agent took
it while Orca was asked), `working`, `blocked` or `waiting` (what Orca says the agent does), `gone` (Orca shows no such
agent), `unavailable` (no command line, or no answer) or `refused`.

## Daemon → adapter

| Method | Params | Result |
| --- | --- | --- |
| `wake.deliver` | `session`, `workspace`, `artifact`, `artifactId`, `text`, `source` | `{ status, session? }`; `status` is `delivered`, `resumed`, `queued`, `drafted`, `held` or `failed` |
| `host.open` | `session`, `url`, `view_url`, `title?`, `view?`, `embed_url?`, `remote?` (`{ type, origins }`) | `{ opened }` |
| `shell.event` | `view`, `session`, `event` (a Shell message) | `{ ok }` |
| `sample.create` | `id`, `session?`, `workspace?`, `artifactId`, `artifact`, `system`, `turns`, `tier`, `model?`, `effort?`, `maxOutputTokens`, `tools?`, `lastRound?` | `{ text, stop, toolCalls?, model?, usage? }`; feature `sample.create`, [below](#samplecreate) |
| `mcp.listTools` | `server?`, `artifactId?` | `{ servers: [{ server, tools, authStatus? }] }`; feature `mcp.proxy`, [below](#mcpcalltool) |
| `mcp.callTool` | `id`, `server`, `tool`, `arguments`, `artifactId` | `{ content, structuredContent?, isError? }`; feature `mcp.proxy`, [below](#mcpcalltool) |
| `session.start` | `text`, `artifact` (`{ id, url, title, type, root }`), `model?`, `effort?` | `{ started, session?, workspace? }`; feature `session.start`, [below](#sessionstart) |
| `session.models` | none (`{}`) | `{ models: [{ id, label, group?, efforts?, defaultEffort? }], default? }`; feature `session.models`, [below](#sessionmodels) |
| `media.create` | `id`, `kind`, `request`, `options`, `artifactId`, `artifact`, `session?`, `workspace?`, `inputs`, `put` | `{ files?, model?, voice?, failed?, text?, language?, segments?, revisedPrompt? }`; feature `media.create`, [below](#mediacreate) |
| `install.request` | `id`, `entry`, `name`, `summary`, `base`, `marketplace`, `official`, `at`, `sessions` | `{ ok }`; feature `install.request`, [below](#installrequest) |

Over stdio the bridge forwards `wake.deliver` only when your caps have `wake`, and `host.open` and `shell.event` only
when they have `open`. Without them you get no such call;
the daemon does not send it, and one that came anyway is answered `method_not_found` by the bridge. It forwards
`sample.create` and `sample.cancel` only when your caps have `sample`, and passes your `sample.delta` on. It forwards `mcp.listTools`, `mcp.callTool` and `mcp.cancel` only when your caps have `mcp`, and `session.start` only when they have `sessions.start` (`session.models` only when they have `sessions.models` as well). It forwards `media.create` and `media.cancel` only when your caps have `media` with at least one kind, and passes your `media.progress` on. It forwards `install.request` only when your caps have `installs`.

The daemon waits 30 seconds for an answer (`sample.create`: longer, `session.models`: 10 seconds, below). No answer, an error, `failed` or `held` keeps a
wake in the inbox ([wake](../integrating/wake.md)); only `held` skips the profile's nudge.

### `sample.create`

One model round of a page's `sample` call, sent only to an adapter whose `hello` caps declare `sample` and only when
the person chose that app as the page's model source. The daemon keeps consent, limits, the cache, the framing (the
`system` it sends) and the loop of page tool rounds; the adapter answers the one round. A walk-through is in
[sampling](../integrating/sampling.md); the types are `HarnessSampleCreateParams` and `HarnessSampleCreateResult` in
`packages/protocol/src/sample.ts`.

It is not the session's agent answering. The round carries no conversation history and none of the session's tools;
`session` and `workspace` are informational only (the session that owns the artifact), and the round is not part of
that session's conversation.

| `caps.sample` field | Means |
| --- | --- |
| `tiers` | the tiers you have a model for (`quick`, `default`, `complex`); default all three |
| `images` | you take `images` on the final user turn |
| `tools` | you take `tools` and answer `toolCalls`; without it the daemon describes page tools in the text |
| `stream` | you send `sample.delta` while you write |
| `inherit` | you can answer `tier: 'inherit'` with the model the session uses |

| Param | |
| --- | --- |
| `id` | the round's id; `sample.delta` and `sample.cancel` name it |
| `turns` | `{ role: 'user', content, images? }`, `{ role: 'assistant', content, toolCalls? }`, `{ role: 'tool', results }` |
| `tier` | `quick`, `default`, `complex` or `inherit` |
| `maxOutputTokens` | the round's output cap |
| `tools` | the page's tools (`name`, `description`, `inputSchema?`), when you declared `caps.tools` |
| `lastRound` | answer, call no tool |

The result's `stop` is `end`, `length`, `tools` (with `toolCalls`: `{ id, name, input }`) or `refusal`; `usage` is
`{ input, output }` tokens. `model` is your app's own name for the model that answered, shown as it is in usage. On a
`lastRound`, tool calls in the answer are not run: the daemon takes the round's text as the answer and runs no other
round.

Two notifications go with it, each naming the round's `id`:

| Notification | Direction | Params | |
| --- | --- | --- | --- |
| `sample.delta` | adapter → daemon | `{ id, text }` | more text of the round (the delta, not the text so far), before the answer; only with `caps.sample.stream` |
| `sample.cancel` | daemon → adapter | `{ id }` | stop the round: abort the model call, and send nothing more for it (no delta, no answer) |

The daemon waits `SAMPLE_ROUND_TIMEOUT_MS` (295 000 ms) for the answer, then sends `sample.cancel`. Several rounds may
be in flight at once. A dropped connection ends every round on it.

To refuse, answer a JSON-RPC error whose `data.code` is one of:

| `data.code` | |
| --- | --- |
| `rate_limited` | your model or account is rate limited now |
| `unavailable` | your app cannot answer now |
| `not_granted` | your app's own rules do not let it answer for this page |
| `session_expired` | your app's own sign-in or key was rejected: the page hears `session_expired`, and the person is told to sign in to your app |
| `prompt_too_large` | the round does not fit your model's context |

Any other error is a failed round. An adapter without `caps.sample` answers `method_not_found`.

### `mcp.callTool`

One tool call of a page on a server your app lends, sent only to a WebSocket adapter whose `hello` caps declare `mcp`
(an adapter that polls is never asked). The page names the server `host:<name>`; the params name it without the
prefix. Before it calls you, the daemon checked that the page declared the tool, that the person allowed the page the
connector, and, for a tool your listing does not mark `readOnlyHint: true`, that the person confirmed the call. A
walk-through is in [connectors](../integrating/connectors.md); the types are in `packages/protocol/src/page-mcp.ts`.

`mcp.listTools` answers the servers you lend: `{ servers: [{ server, tools, authStatus? }] }`, each tool
`{ name, description?, inputSchema?, outputSchema?, annotations? }`, `authStatus` `connected` (the default) or
`needs_reauth`. With `server`, only that one. The daemon routes `host:<name>` to the adapter whose listing has `<name>`,
the app whose session owns the artifact first; it waits 15 seconds for a listing and keeps it until the connection
goes.

| Param of `mcp.callTool` | |
| --- | --- |
| `id` | the call's id; `mcp.cancel` names it |
| `server`, `tool` | the server (without `host:`) and the tool |
| `arguments` | the page's input, an object |
| `artifactId` | the artifact whose page calls |

A media source that binds one of your tools ([media sources](../integrating/media.md#a-tool-of-a-connector)) calls it
the same way: the person's binding in Settings → Models is their consent, so no page declares it and no call is
confirmed. `artifactId` is then the artifact the media is for (any of the six kinds), and empty for a test or a voices
list asked from Settings.

The result is the tool's: `content` (an array), `structuredContent?`, `isError?`. A tool that ran and failed is a
result with `isError: true`; the page hears `tool_error` with it. The daemon waits `HARNESS_MCP_CALL_TIMEOUT_MS`
(120 000 ms), and sends the notification `mcp.cancel` `{ id }` when the page stops waiting or the time passes: stop
the call and send no answer.

To refuse, answer a JSON-RPC error whose `data.code` is one of:

| `data.code` | The page hears |
| --- | --- |
| `rate_limited` | `rate_limited`, retryable; `data.retryAfterMs` passes on |
| `needs_reauth` | `needs_reauth` |
| `server_unavailable` | `server_unavailable`, retryable |
| `timeout` | `upstream_error`, retryable |

Any other error is `upstream_error`. An adapter without `caps.mcp` answers `method_not_found`.

### `media.create`

One call for speech, a transcript, pictures, music, sound effects or a video clip, sent only to a WebSocket adapter whose `hello` caps declare `media`
with that kind, and only when it is the call's source: the source the person chose for the artifact, else the app
whose session owns the artifact, else their source for the kind (that source before the app when the person wants the
kind always from it, `media.prefer`). Another app's artifact is never sent to you unless
the person chose your app for it. The daemon keeps the limits, measures and stores the files, and writes the usage
record. A walk-through is in [media from your app](../integrating/media-adapter.md); the types are
`AdapterMediaCaps`, `HarnessMediaCreateParams` and `HarnessMediaProgress` in `packages/protocol/src/media.ts`.

| `caps.media` field | |
| --- | --- |
| `speech` | `{ voices?, defaultVoice?, timestamps?, formats?, instructions?, models? }` |
| `transcript` | `{ words?, segments?, languages?, models? }` (`segments: false`: text only, no timings) |
| `image` | `{ references?, transparent?, aspects?, maxCount?, models? }` |
| `music` | `{ instrumental?, seconds?: { min, max }, maxCount?, models? }` |
| `sfx` | `{ loop?, seconds?: { min, max }, maxCount?, models? }` |
| `video` | `{ aspects?, resolutions?, seconds?: { min, max }, firstFrame?, references?, maxReferences?, audio?, silent?, models? }` |
| `remote` | `false`: you keep what you are given on this computer (default `true`) |

| Param | |
| --- | --- |
| `id` | the call's id; `media.progress` and `media.cancel` name it |
| `kind`, `request` | `speech`, `transcript`, `image`, `music`, `sfx` or `video`, and the request with files named by input name (`audio`, `reference-1`, …, `first-frame`) |
| `options` | the request's options for your app (`options["harness:<name>"]` or `options["<name>"]`) |
| `artifactId`, `artifact` | the artifact and its title |
| `session`, `workspace` | the session that owns the artifact, only when it is one of yours |
| `inputs` | `[{ name, mime, bytes, path?, url? }]`: read `path` on the daemon's computer, else `GET` `url` |
| `put` | `{ dir?, url? }`: write your files into `dir` on the daemon's computer, else `PUT` each to `<url>/<name>` |

The answer is a media command's `result` (`MediaCommandResult`): `files` (`path` absolute in `put.dir`, relative to
it, or the name you put), `model`, and per kind `voice`, `failed`, `text`, `language`, `segments`, `revisedPrompt`. A
`PUT` name is a plain file name (`^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$`), at most 64 MB, at most 104 per call. The
addresses stop answering when the call ends.

| Notification | Direction | Params | |
| --- | --- | --- | --- |
| `media.progress` | adapter → daemon | `{ id, done, total?, note? }` | how far the call is |
| `media.cancel` | daemon → adapter | `{ id }` | stop the call, and send no answer |

The daemon waits `MEDIA_RUN_TIMEOUT_MS` (600 000 ms; for a video `MEDIA_VIDEO_RUN_TIMEOUT_MS`, 1 800 000 ms), then
sends `media.cancel`. A video takes minutes: send `media.progress` now and then. To refuse, answer a JSON-RPC error
whose `data.code` is one of `MEDIA_REFUSAL_CODES`: `rate_limited`, `unavailable`, `not_granted`, `session_expired`,
`unsupported`, `invalid_request`. Any other error is a failed call (`upstream_error` to the caller). An adapter without
`caps.media` answers `method_not_found`.

### `session.start`

Start a new session of your app, sent only to a WebSocket adapter whose `hello` caps declare `sessions: { start: true }`
(an adapter that polls is never asked). It is only ever sent because the person picked your app ("New session") in the
page of an artifact no session owns (`POST /api/open-artifacts.artifacts.start`, [below](#other-http-routes-an-adapter-uses));
an agent's call of that route is refused. Declaring it is what gets your app offered there, also while none of its
sessions is attached. A walk-through is in [wake](../integrating/wake.md#starting-a-new-session).

| Param | |
| --- | --- |
| `text` | what the new session's first turn gets: what the person asked for, then how to take the artifact over (`Artifact {action: "adopt", url}`). Give it to the agent as it is |
| `artifact` | the artifact the session is started for: `{ id, url, title, type, root }` (`url` is `open-artifacts://artifact/<id>`, `root` its folder) |
| `model?` | the model the person picked: an `id` from your `session.models` answer ([below](#sessionmodels)). Only sent when your caps declare `sessions.models`; left out, the session runs on your app's default |
| `effort?` | the reasoning effort the person picked: the `id` of one of that model's `efforts`. Only ever sent with `model` |

Answer `{ started: true }` once the session exists, within `SESSION_START_TIMEOUT_MS` (30 000 ms); do not wait for its
turn to end. Add `session` (the new session's id, as you will attach it) when you know it at once: the daemon makes
that session the artifact's owner, and what was sent from the artifact meanwhile goes to it as after
`artifacts.assign`. Add `workspace` when you know the folder the session works in. Without `session` the owner stays
empty until the new session adopts the artifact, which `text` tells it to do. `{ started: false }`, an error or no
answer in time is a session that was not started: the person is told, and nothing changes.

An app with no adapter can be offered for a new session too: the daemon runs the `start` command of its profile
itself, which only a shipped profile or the person's own may have ([profile](profile.md#start)).

The daemon passes `model` and `effort` on without asking for your list again: check them yourself, and refuse a model
or an effort your app does not offer now (`{ started: false }` or an error) instead of starting on another one.

### `session.models`

The models a new session of your app can run on, sent only to an adapter that takes `session.start` and whose caps
also declare `sessions: { start: true, models: true }`. The daemon asks each time the person is about to pick your app
for an artifact (`GET /api/open-artifacts.harnesses.models`, [below](#other-http-routes-an-adapter-uses)); the params are
`{}`. Answer within `SESSION_MODELS_TIMEOUT_MS` (10 000 ms):

```json
{
  "models": [
    { "id": "opus", "label": "Opus", "group": "Anthropic",
      "efforts": [{ "id": "low", "label": "Low" }, { "id": "high", "label": "High" }], "defaultEffort": "high" }
  ],
  "default": { "model": "opus", "effort": "high" }
}
```

| Field | |
| --- | --- |
| `models[].id` | your own id for the model: what `session.start` gets back as `model` |
| `models[].label` | its name, as your app shows it |
| `models[].group?` | a heading to list it under (its provider), when your app has more than one |
| `models[].efforts?` | the reasoning efforts it offers, each `{ id, label }`; left out or empty: none to pick. `session.start` gets the `id` back as `effort` |
| `models[].defaultEffort?` | the effort it uses when none is picked: the `id` of one of its `efforts` |
| `default?` | `{ model, effort? }`: what a new session runs on when the person picks nothing; the picker starts on it. Left out, the picker starts on **Default model** instead, which sends no `model`: you start on your own default |

The daemon cuts the answer down before the person sees it. It keeps the first 200 models that are objects with an `id`
of their own: a non-empty string of at most 200 characters with no whitespace at either end; a second model with the
same `id` is dropped. A `label` or `group` longer than 200 characters is cut, and a missing `label` is the `id`. It
keeps the first 20 `efforts` of a model by the same rule, `defaultEffort` only when it is one of them, and `default`
only when its `model` is one of the models kept (its `effort` only when that model offers it). An error, no answer in
time or an answer with no usable model is no models, not a failure: the person starts the session on your app's
default, and `session.start` carries no `model`.

### `install.request`

An agent needs a template that is not installed and that it may not install by itself. Only in the home of an app that
[carries Open Artifacts](../integrating/host-app.md) (`host.json`), and only to the adapter whose harness name that file
gives and whose caps have `installs`.

| Param | |
| --- | --- |
| `id` | the request; `install.answer` takes it |
| `entry` | `<slug>@<marketplace>` |
| `name`, `summary` | the publisher's words: show them as text |
| `base` | the types it makes artifacts of; `null` for a type with a page of its own |
| `marketplace`, `official` | where it is from; `official` only for Open Artifacts' own marketplace |
| `at` | when it was first asked for (ISO) |
| `sessions` | `[{ session, workspace }]`: those that wait for it |

Answer `{ ok: true }` at once, ask the person in your own way, then call `install.answer`. `install` installs it before
the call is answered; `failed` leaves the request waiting, so the person can try again; with the code `not_found` (its
marketplace has the template no more) the request ends. The sessions that wait are told
with a [wake](../integrating/wake.md) whose reason is `task`. There is one request per entry; it is kept until it is
answered, and is sent again with the same `id` when your adapter connects or another session needs it: go by the `id`. `not_granted` answers any other connection.

## Events

Besides `event`, the notifications are `sample.delta` and `sample.cancel` ([above](#samplecreate)), `mcp.cancel` ([above](#mcpcalltool)), and `media.progress` and `media.cancel` ([above](#mediacreate)). The notification
`event` carries one of these, while you are subscribed:

| `type` | Fields | When |
| --- | --- | --- |
| `artifacts/changed` | `id`, `author?`, `paths?`, `removed?` | an artifact was created, written or removed |
| `folders/changed` | — | a library folder was made, renamed, pinned, moved or deleted: read `folders` again (an artifact filed in another folder comes as `artifacts/changed`) |
| `types/changed` | — | types were installed, removed or changed |
| `harness/changed` | — | adapters or sessions changed |
| `wake/state` | `artifactId`, `via`, `status?` | how a wake went; `via: "taken"` when the owner session took its waiting wakes from the inbox; `via: "events"` when an MCP client of the owner session had an event stream open and took it as it came ([MCP events](../integrating/mcp-events.md)) |
| `view/context` | `id`, `at` (`url` too, from the Harness API) | the owner's selection on a page changed (best effort) |
| `embed/origins` | `origins`, `entries` | the result of `embed.origins` changed |
| `runtime/update` | `current`, `available`, `installed` | an update exists, or was installed |

## Errors

A failure is a JSON-RPC error whose `data` is `{ code, message, fix? }`. `fix` is one line saying what to do.

| JSON-RPC code | When |
| --- | --- |
| `-32700` | the message is not JSON (`data.code` `parse_error`) |
| `-32601` | unknown method (`data.code` `method_not_found`) |
| `-32602` | bad params (`data.code` `invalid_argument`) |
| `-32000` | any other failure; read `data.code` |

Decide by `data.code`, not by the JSON-RPC code.

The WebSocket and the stdio bridge answer with the same numbers (`rpcErrorCode` in `@openartifactsai/protocol`); HTTP
polling answers with an HTTP status and the same `{ code, message, fix? }` body.

| `data.code` | Meaning |
| --- | --- |
| `invalid_argument` | a param is missing or wrong |
| `parse_error` | the line or message is not JSON |
| `method_not_found` | no such method, or one the adapter did not declare in its caps (stdio) |
| `unauthorized` | no `hello` yet, or a bad token |
| `unsupported_protocol` | no protocol version both sides speak |
| `unknown_session` | polling before `session.attach` |
| `not_found` | the artifact, session, file or version does not exist |
| `invalid_host` | what an app says its product offers (`host.json`) does not read, or is not for this home |
| `not_granted` | session permissions, owner-only reads, person-only actions, updates turned off |
| `conflict` | the thing changed under you, or already exists |
| `duplicate` | a comment reply identical to the last one |
| `too_large` | the body or file is over the limit |
| `bad_path` | a path leaves the artifact folder, names its bookkeeping, or has quotes or control characters |
| `rate_limited` | too many calls; try later |
| `unsupported` | the daemon or type does not do this (for example a feature it does not list) |
| `unknown_action`, `unknown_tool` | the type has no such action; no such tool |
| `type_missing`, `type_not_runnable` | the type is not installed (an import names its id, uid and source); it is installed but cannot run |
| `type_mismatch` | the artifact was made with another type of the same id (its `typeUid` differs): not opened or written |
| `server_failed` | a type server or remote type failed |
| `unavailable` | the service needed is not there right now |
| `newer_release` | the artifact was written by a newer Open Artifacts; update first |
| `redirected` | a link host answered with a redirect; nothing was sent on |
| `download_failed`, `integrity_failed`, `bad_archive` | a runtime update or type package could not be fetched, did not match its integrity, or did not unpack safely (also an archive to import that is not one) |
| `connect_failed`, `disconnected`, `timeout` | a connection could not be made, closed, or took too long; from the kit also: the app stopped the daemon (`harness.daemon.stop()`) and has not started it again |
| `no_daemon`, `daemon_failed` | the kit or CLI found no daemon, or could not start one, or the one that runs does not answer or did not exit in time |
| `error` | anything else |

Types may add codes of their own. A tool's own failure comes back as a normal result with `error`, not as a JSON-RPC
error.

## `RuntimeStatus`

What `runtime.status` answers, and `open-artifacts runtime status --json` prints
([updates](../integrating/runtime.md#updates)):

| Field | |
| --- | --- |
| `running` | the version of the daemon that runs, or `null` |
| `selected`, `runtimes`, `missing` | the runtime that would start, every one here (`source`: `own` \| `registered` \| `shared`, `dir?`, `version`, `protocols`, `harness?`, `types?`), and the registered ones whose folder is gone |
| `policy`, `pin`, `registry` | the update policy in effect and who set it, the version range the person pinned or `null`, and the registry |
| `check` | the last check, or `null`: `at`, `available` (the newest compatible version, or `null`), `error?`, `attestation?`, and of `available` the optional `size` (about how many bytes it downloads here), `important` (`true`: nobody should stay below it) and `requires` (`{ desktop }`: the oldest Open Artifacts Desktop it works with). It stays as it is until the next check, also once `available` is installed: compare it with `running` |
| `pending` | the newer version the daemon switches to once it is idle, or `null` |
| `download?` | only while the daemon downloads an update: `{ version, received, total }`, in bytes. `total` may be `null`, and `received` may start again from 0 |

Ignore a field you do not know; a daemon from before one leaves it out.

## HTTP polling

For an adapter that cannot keep a WebSocket. Every route is `POST` with `Authorization: Bearer <token>` and
`X-Open-Artifacts-Harness: <name>`; the body is JSON.

| Route | Body | Answer |
| --- | --- | --- |
| `/api/open-artifacts.session.attach` | attach params, `agentName?` | `{ key, inbox }` |
| `/api/open-artifacts.session.wait` | `session`, `workspace`, `timeoutMs?` (default 25 s, 1 s to 60 s) | `{ messages }`, `[]` after the timeout |
| `/api/open-artifacts.session.status` | `session`, `workspace`, `status` | `{ ok }` |
| `/api/open-artifacts.session.detach` | `session`, `workspace` | `{ ok }` |
| `/api/open-artifacts.tools` | `workspace?` (query) | `{ tools, instructions }`: `instructions` is the always-on prompt with that workspace's installed types and templates |
| `/api/open-artifacts.tools.call` | `name`, `arguments`, `caller?` | the tool's result |

One `session.wait` at a time per session; a new one ends the old with `[]`. A polling adapter not seen for 20 seconds
counts as disconnected, and its wakes go to the inbox. Polling adapters get no events and no `host.open`, `shell.event`
or `wake.deliver`: their wakes arrive as `session.wait` messages.

## Other HTTP routes an adapter uses

| Route | |
| --- | --- |
| `GET /__open-artifacts/health` | the daemon is up; `pid` is its process, as in `daemon.json` (a daemon up to 0.42.0 leaves it out) |
| `GET /api/open-artifacts.harnesses` | adapters, their caps, the sessions (token). Also `starters`, left out when there are none: the apps the daemon can start a session of itself now, by the `start` command of their profile ([profile](profile.md#start)), each `{ id: "profile:<harness>", harness, title, models }` (`models`: it lists models to pick from). An app with a connected adapter that declares `caps.sessions.start` (not a polling one) is not among them: its adapter is asked. Then each agent of an app that hosts several that the daemon can start through that app's command line: `{ id: "host:<host>:<agent>", harness: "<host>:<agent>", title: "<App> · <agent's name>", models: true }`, `host` being `paseo` (the providers that Paseo's running daemon has enabled and available, `paseo provider ls --json`) or `orca` (`orca agent installed --json`, while Orca runs). What a host lists is kept a minute; when none is kept yet the route waits up to 1.5 seconds for it, and agents listed later show on the next call. The daemon finds `paseo` and `orca` on `PATH` or where the apps install them; `OPEN_ARTIFACTS_PASEO` and `OPEN_ARTIFACTS_ORCA` name another path, or `off` to leave the app out. Then the apps that can be opened with the message typed in, for the person to send there: `{ id: "link:<harness>:<link>", harness, title, models: false, mode: "link" }`, one for each `link` of a profile that this computer has an app for ([profile](profile.md#link)), with `pluginMissing: true` when the app's own files show neither the Open Artifacts plugin nor its skill and no session of it was heard from (it can still be opened); the other starters start by themselves and have no `mode` (`"auto"` means the same). Left out for an app that starts a session by itself, and for a page signed in from another device. With them comes `platform`, the system the daemon runs on (Node's `process.platform`): a page whose browser is on another system, through a forwarded port, does not offer them. And `recent`, left out when there are none: the sessions that are not attached but that the daemon can still start a turn in, each `{ key, harness, harnessTitle?, agentName?, session, workspace, title?, seenAt, waiting?, running? }` (`agentName`: what the profile says the app calls its agent, which `starters` have too; `title`: the one the app said, else the one its own records have, by the profile's `sessionInfo`; `waiting`: it is idle and a hook of its app waits for messages, so one starts a turn in it without the app's command; `running`: it runs a turn and used an artifact in the last 24 hours, and its app's hook takes the messages as the turn ends): ones it heard from in the last 24 hours (a hook, a tool call) of an app whose profile has a `nudge` that can run now ([profile](profile.md#nudge)), the latest first, at most 5 an app, and every one that is `waiting` or `running`. The person can hand an artifact no session owns to one of them: `POST /api/open-artifacts.artifacts.assign` `{ id, session: key }`, which also takes the key of a session that is online; for a session that is neither `waiting` nor `running` the daemon runs the nudge first, with how to take the artifact over as its message, and makes the session the owner only when the command succeeds (502 `unavailable` otherwise, and nothing changes). An artifact that has an owner is refused (`conflict`) unless `move: true` is sent, which moves it: what still waited with the session it leaves follows it |
| `GET /api/open-artifacts.harnesses.models?adapter=<id>` | the models a new session of the app of adapter connection `adapter` (`adapters[].id` of `harnesses`) can run on: your `session.models` answer, cut down as [above](#sessionmodels), `{ models, default? }`. `{ models: [] }` for an adapter that does not declare `caps.sessions.start` and `caps.sessions.models`, is not connected, or did not answer. With `adapter=profile:<harness>` (a `starters[].id`): the models the running app lists when that profile's `start` has `modelsFrom`, else its `models`, each `{ id, label }`, with no efforts and no `default`. With `adapter=host:<host>:<agent>`: the models that host lists for that agent (`paseo provider models --json -- <provider>`, each with its thinking options as efforts; `orca agent models --agent=<agent> --json`, each with its efforts, and the model Orca marks as its default as `default`), kept a minute; none for an agent that takes no model at launch. From the Shell or the command line only (`not_granted`, 403, from another origin); `invalid_argument` without `adapter`, and for a `POST` (405) |
| `POST /api/open-artifacts.artifacts.start` | the person's call, from the Shell or the command line (never from inside a session, never from another origin): `{ id, adapter, text?, model?, effort? }` has the app of the adapter connection `adapter` (`adapters[].id` of `harnesses`, with `caps.sessions.start`) start a session for artifact `id`, which no session owns. `text`: the first message (trimmed, at most 8,000 UTF-8 bytes); the take-over prompt is added unless the text names the artifact's link already, and is the whole message when `text` is left out. `model` and `effort`: what the person picked from `harnesses.models` (each trimmed, at most 200 characters), handed to `session.start` as they are; `invalid_argument` for `effort` without `model`, and for `model` when the adapter does not declare `caps.sessions.models`. Answers `{ artifact, started: true, session? }`; `not_found` when no such adapter can start a session, `conflict` when the artifact has an owner, unless `move: true` is sent: the person picked a new session for an artifact a session has, and the artifact leaves that one (`artifacts.assign` takes `move` the same way). `unavailable` (502) when the app did not start one, `timeout` (504) when it did not answer. `adapter` may also be a `starters[].id` (`profile:<harness>`): the daemon then runs that profile's `start` command itself, and the session id it prints, when it prints one, is the `session`. There `effort` is `invalid_argument` (the app takes a model, not a reasoning effort), and so is a `model` the profile does not list; `not_found` when the profile has no `start`; `unavailable` (502) when the app is not running or its program is not found (the fix: open the app and try again), and when the command fails or runs longer than 30 seconds. `adapter` may be a `host:<host>:<agent>` too: the daemon has that app start the agent, in the folder of the project the artifact was made for, else the artifact's own folder, with the person's text and the take-over prompt: `paseo run --no-wait --json --provider=<agent> [--model=<model>] [--thinking=<effort>] --cwd=<folder> --title=<title> -- <text>`, or `orca agent launch --agent=<agent> [--model=<model>] [--effort=<effort>] --prompt=<text> --json` run in the folder (a folder no Orca workspace contains is added first: `orca repo add --path=<folder> --kind=folder`). Neither says the new session's id, so the answer has no `session`: the session adopts the artifact itself. `not_found` when the app does not list that agent now; `invalid_argument` for a `model` or `effort` that agent's list (when the daemon has one) does not have, or one that begins with `-`; `unavailable` (502) when the app is not running or its command fails. And `adapter` may be a `link:<harness>:<link>`: the daemon opens that app with a message typed in, and the person sends it there. The message is the line `Open Artifacts · <type or template> · <title>`, then `text`, then the take-over prompt. Answers `{ artifact, started: false, opened: true }`: nothing changed hands, the artifact keeps its owner or none, and a start form's request keeps waiting for the session that adopts it. The artifact's record says which app was opened, `handedTo: { id, title, at }`, until a session owns it. With `move: true`, `release: true` has the artifact leave its owner as soon as the app opened, or started a session without saying which: the person picked it for a comment they are sending, which then waits for the session that adopts the artifact instead of waking the one it left. `handedTo` then also has `from`, the key of the session it left (that session's next write does not take the artifact back; its `adopt` does), and `started: true` when the app started a session by itself. When nothing opened or started, the owner stays. `not_found` when this computer has no app for the link now, or the page is on another device; `invalid_argument` for a `model` or an `effort`; `too_large` (413) when the message is longer than the app takes; `unavailable` (502) when the app could not be opened |
| `GET /api/open-artifacts.embed` | the declared host origins (`hosts`) and `embed.origins` |

## Library folders

The person organizes the library into folders on the library page ([guide](../library.md)). A library folder is not a
folder on disk: an artifact's files stay where they are (`ArtifactView.root`), the folders are kept in `folders.json` in
the Open Artifacts home, and each artifact's record names the folder it is filed in. The routes below are the Library
API's, called with `Authorization: Bearer <token>` (`daemon.json`), like the routes above. `GET /api/open-artifacts.folders`
is a `GET`; the others are `POST`s with a JSON body (a `GET` of one of them is refused with 405 `invalid_argument`). A
folder id is `fld_` and 10 to 40 lowercase letters and digits.

| Route | Body | Answers |
| --- | --- | --- |
| `GET /api/open-artifacts.folders` | | `{ folders, limits }`: every folder as a `FolderView`, and the limits `{ depth: 8, folders: 1000, children: 1000, name: 200 }` |
| `POST /api/open-artifacts.folders.create` | `{ name, parentId?, description?, source?, follow?, artifacts? }` (`parentId` absent or `null`: the top level) | 201 `{ folder }` |
| `POST /api/open-artifacts.folders.update` | `{ id, name?, pinned?, description?, home?, follow?, designSystem?, etag? }` | `{ folder }`; a name that is the same once checked changes nothing |
| `POST /api/open-artifacts.folders.delete` | `{ id, etag?, contents? }` | `{ moved: { artifacts, folders } }`: how many moved up a level |
| `POST /api/open-artifacts.folders.move` | `{ kind: "artifact" \| "folder", id, to, from?, confirm?, publish? }` (`to`: a folder id, or `null` for the top level) | `{ kind, id, folderId, folder? }`: where it is now, and a moved folder as it is now |
| `GET /api/open-artifacts.folders.suggestions?id=` | | `{ id, suggestions }`: the artifacts of the folder's source in no folder, newest first, each `{ id, title, type, updatedAt, source }` |
| `POST /api/open-artifacts.folders.suggestions.dismiss` | `{ id, artifacts }` | `{ id, suggestions }`: those passed over are not suggested again |
| `GET /api/open-artifacts.design-systems.default` | | `{ you }`: the design system the person made their own default (an id, or `null`) |
| `POST /api/open-artifacts.design-systems.default` | `{ id, level: "you", on }` | `{ you }`; `on: false` clears it only when it is that one. Refused (`403 not_granted`) to a caller that sends `X-Open-Artifacts-Agent`; anything but a design system is `design_system_invalid` |

A `FolderView` is `{ id, name, parentId, path, createdAt, updatedAt, pinned, etag, shared, can, description?, home,
source?, follow, suggested?, shares?, sharedBy?, ended?, designSystem? }`. `parentId` is `null` at the top level. `path` is the folders
it is in, from the top down, each `{ id, name }`. `etag` is a string that changes on every write of the folder; give it
back as `etag` in `folders.update` and `folders.delete` to refuse a write made over a change you have not seen. `can`
lists what can be done with it: `add_artifact`, `add_child`, `delete`, `delete_keeps`, `move` and `rename`, and `share`
when sharing is on and some site takes folders. On this computer:

- `description` is plain text of at most 2,000 characters (`folder_description_invalid`); an empty one clears it.
- `home` is an artifact directly in the folder, or `null` (`folder_home_invalid` for any other).
- `designSystem` in `folders.update` is a design system (an id or URL) filed in the folder or a folder above it, or
  `null` for none (`design_system_invalid` for any other). The view's `designSystem` is `{ id, title, from }`, the one
  that applies to new designs and decks in the folder: its own, else the nearest folder above's (`from` is the folder
  that chose it). One in the trash or moved out of that folder's chain is passed over. An artifact's view carries
  `designDefault: { you: true }` when it is the person's own default (`design-systems.default`, kept in
  `design-systems.json` in the Open Artifacts folder).
- `source` is `{ kind: "project", project }` (a folder on disk) or `{ kind: "session", harness, session }`. Its
  artifacts in no folder are `suggested` (a count; `folders.suggestions` lists them). `folders.create` with a `source`
  and no `artifacts` files the source's artifacts that are in no folder yet; `artifacts` (ids or URLs) are filed in the
  new folder, and one that is not there makes nothing (`not_found`).
- `follow` is `suggest` (the default), `auto` (a new artifact of the source, made through the `Artifact` tool and in no
  folder, is filed in the oldest folder that follows its source with `auto`, an `audit:` line) or `off`. `auto` requires
  `agentAccess: "full"` for a caller that sends `X-Open-Artifacts-Agent`.
- `shared` is true when a share of the folder, or of a folder above it, takes it. `shares` (by site) are the folder's
  own shares: `{ id, url, endpoint, sync, auto, allow_copy, updated_at, members, folders?, excluded?, behind?, behindBy?,
  unsent? }`. `sharedBy` lists the nearest share above it on each site, `{ site, id, name }`. `ended` (by site) says a
  share that ended without this computer stopping it (`revoked`, `removed`, `gone`).

#### Sharing a folder

These routes share a folder of this computer's library to a site, with everything in it (`packages/daemon/src/folder-shares.ts`).
They are gated as `shares.*`: from the command line or the daemon's own pages only (another origin is `403 not_granted`),
and writes from `X-Open-Artifacts-Agent` callers require [sharing or full access](../settings.md#agent-permissions). The daemon logs who asked for each change.

| Route | Body | Answers |
| --- | --- | --- |
| `GET folders.share.facts?id=&site=[&sync=]` | | `FolderShareFacts`: the way (`sync`), what is `reused`, what is uploaded (`uploads`) or published (`publishes`), the subfolders, what is `skipped`, the share places it takes, `can_share` with the `refusal` |
| `GET folders.share.status?id=[&fresh=1]` | | `FolderShareStatus`: `{ folder, progress, live? }`; `fresh=1` reads each share from its site again |
| `POST folders.share` | `{ id, site?, sync?, allow_copy?, auto?, update?, access?, role? }` | `FolderShareStatus` once the send is done |
| `POST folders.share.settings` | `{ id, site, auto?, allow_copy?, sharing? }` | `FolderShareStatus`; `sharing` is a live site's access, members and links |
| `POST folders.share.stop` | `{ id, site }` | `FolderShareStatus` |
| `POST folders.share.exclude` | `{ id, site, exclude?, include? }` | `FolderShareStatus`; what is left out goes with the next send |

To a share service the folder goes as snapshots: each artifact not there yet is uploaded with `visibility: "folder"`
(shared through the folder, at its own link too), then the tree (`POST /folders` or `PUT /folders/<id>/items`; [share service](share-service.md#shared-folders)).
To a live site it goes as `link.folders` (a `LinkFolderPut` keyed by the folder's id), its artifacts not live there
published first; `remove` names those an earlier send filed there that are in the folder no longer, and the site moves
them to the top level of the person's library there. A site that takes neither is refused with `folders_unsupported` (400). The progress of a send comes on
the library event stream as `{ type: "folders/progress", id, site, progress }`.

With a share's `auto` on, what the person changes (a name, description, home page, an artifact moved in or out, a new
revision) is sent by itself about 30 seconds later; nothing new is uploaded but what a `follow: auto` source filed and
what the person moved in with `publish: true`. What an agent changes is never sent. An artifact in the trash leaves
every share at once, and `artifacts.restore` puts it back in each.

#### Moves and deletes of shared folders

A `folders.move` that makes the item join or leave a shared folder (`folderMoveShares`) is refused with 409
`move_preview_required` and a `preview` (`FolderMovePreview`: `gains`, `loses`, `from`, `to`, `sites` with `leaves` for
those it leaves, and `digest`) beside `code` and `message`, until the request carries the preview's `digest` as
`confirm`; a `confirm` that is no longer the preview's is `move_preview_stale` with the preview as it is now. Such a
move is refused from another origin. Confirmed, what leaves a share is taken off its site at once, and what joins one is
sent now with `publish: true` (as the library page's Move and share and the command line always send it), else it
waits, not sent. A move from a caller that sends `X-Open-Artifacts-Agent` is not
previewed and sends nothing. `folders.delete` of a folder that is shared, or holds one that is, is refused with 409
`folder_shared`.

- A name is trimmed; it cannot be empty, hold a control, invisible or line-separating character (a paste's usual
  leftovers), or have more than 200 code points. Two folders may have the same name.
- `folders.delete` without `contents` deletes an empty folder only (`folder_not_empty` otherwise). With `contents: "up"`
  what it holds, folders and artifacts, moves to its parent (or the top level) first. No artifact is ever deleted by it.
- `folders.move` with `from` is refused (`moved_elsewhere`) when the item is not in that folder now (`null` for the top
  level). Moving something to where it is already is done, not an error. A folder cannot move into itself or into a
  folder in it.
- `ArtifactView.folderId` (of `artifacts`, `artifact` and what the routes above answer) is the folder an artifact is filed
  in, or `null`; a folder that is gone reads as `null`. `artifacts.create` takes `folderId` to file the new artifact
  there; a folder that is not there is `not_found` and nothing is made. A duplicate is filed where the original is.
  Filing an artifact moves none of its files.

Refusals are errors with the usual body `{ code, message }`:

| `code` | HTTP | When |
| --- | --- | --- |
| `folder_name_invalid` | 400 | the name is empty, holds a character it cannot, or is too long |
| `not_found` | 404 | the folder, the artifact, the target or the parent is not there |
| `folder_limit` | 409 | the library holds 1,000 folders |
| `folder_full` | 409 | the target (or the parent) holds 1,000 folders |
| `folder_depth_limit` | 409 | the folder, with what is in it, would be deeper than 8 levels |
| `folder_cycle` | 409 | a folder moved into itself or into a folder in it |
| `folder_closed` | 409 | the target does not take it (its `can` lacks `add_artifact` or `add_child`) |
| `folder_not_empty` | 409 | `folders.delete` of a folder that holds something, without `contents: "up"` |
| `folder_stale` | 409 | the `etag` given is not the folder's now |
| `moved_elsewhere` | 409 | the `from` given is not where the item is now |
| `folder_description_invalid` | 400 | the description is longer than 2,000 characters or not text |
| `folder_home_invalid` | 400 | the home page is not an artifact directly in the folder |
| `folder_shared` | 409 | `folders.delete` of a folder that is shared, or holds a shared folder |
| `move_preview_required`, `move_preview_stale` | 409 | a move into or out of a shared folder, not confirmed (with `preview`) |
| `folders_unsupported` | 400 | `folders.share` to a site that takes no folders |

`folders/changed` ([events](#events)) says folders changed (their records, suggestions or shares), so you read `folders`
again.

### On a site

A site (`packages/host`, [its README](../../packages/host/README.md#library-folders)) answers the same route names as its
Library API, for the signed-in person, with the session cookie in place of the daemon's token, and with more in the same
shapes. This computer's daemon never sends or asks for any of it.

- A `FolderView` also has `role` (`owner`, `editor`, `commenter` or `viewer`: `owner` for the person's own folders and for
  a site admin; for anyone else the highest role a share or an opened link of the folder, or of a folder it is in, gives)
  and, for a folder in someone else's tree, `owner` (`{ id, name }`). `shared` is true when the folder is shared by itself,
  by a share or by an open link while its general access is `link`. `can` follows the role: for `owner` all of `add_artifact`,
  `add_child`, `delete`, `delete_keeps`, `move`, `rename` and `share`; for `editor` `add_artifact` and `add_child`; for the
  others nothing. A folder's `path` stops at the highest folder the person can see. Pinning is the person's own, whatever
  their role.
- `ArtifactView.role` includes what the folder an artifact is in gives, and `ArtifactView.folderId` is the folder only
  when the person has a role on it, else `null` (an artifact shared with them by itself is at their top level).
- `folders.move` takes `confirm`. A move that changes who can open what is moved (it joins or leaves shared folders) is
  refused with 409 `move_preview_required` until the request carries the `digest` of the preview as `confirm`; the
  error's body has the preview at its top level beside `code` and `message`: `{ code, message, preview: { gains: { people, link },
  loses: { people, link }, from, to, digest } }`. `gains` and `loses` count the people (a person, an address, a domain or a
  group each) and say whether an open link reaches it through the folders it joins or leaves; `from` and `to` are the names
  of the folder it is in now and the one it goes to (`null`: the top level); `digest` changes when any of that does. A
  `confirm` that is not the preview's now is 409 `move_preview_stale` with the new `preview`. A move that changes nobody's
  access needs no `confirm`. Only an artifact's owner moves it (403 `not_granted` otherwise), into a folder whose `can` has
  `add_artifact`; a folder moves only inside its owner's tree (`folder_closed` otherwise).
- `GET folder.share?id=` and `POST folder.share` read and change a folder's sharing. The `POST` body is
  `{ id, access?, members?, links?, reset? }`: `access` is `restricted` or `link`; `members` maps a member id (as an
  artifact's `artifact.share`: `user:<id>`, `email:<address>`, `domain:<name>`, `group:<provider>:<name>`) to `editor`, `commenter`, `viewer` or `null`
  (remove); `links` maps a role to on or off; `reset` lists roles whose link gets a new address. It is checked whole before
  any of it applies, and answers the new view. The view is `{ id, name, links, cloud, inherited }`: `links` and `cloud`
  as an artifact's `ShareView` (`cloud` has `url` (the folder's page, `/f/<id>`), `access`, `owner`, `members` and
  `canManage`, and no `settings`), and `inherited`, the shared folders above, nearest first and only those the reader has a
  role on, each `{ id, name, access, members }`; on a site that leaves a kind of people out (`OA_SHARE_PEOPLE`), also
  `people`, the kinds it lets a folder be shared with by name, read as `ShellCloud.people` (absent: every kind; a member
  of another kind gives nothing and is shown without access). Only the folder's owner or a site admin signed in as a
  person changes it (403 `not_granted`, also for adding a member of a kind the site has turned off); `guests`,
  `settings` and `lan` are refused as 400 (`invalid_argument`, `unsupported`).
- A person with no role on a folder gets 404 `not_found` from every folder route. `folders/changed` goes only to signed-in
  people's event streams.
