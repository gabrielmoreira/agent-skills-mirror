# The agent tools

[中文](tools.zh-CN.md)

After reading this you can give your agent Open Artifacts' tools, tell which calls need the person's approval, know what
a call sends off the computer, limit what a session may do, and report files your agent writes by itself.

## Three tools

The daemon has three tools. Get their definitions with `tools()` (`tools.list`), or `tools({ short: true })` for the
same tools with texts about half as long; the kit falls back to the definitions it
carries when no daemon answers. Run them with `call(name, args, caller)` (`tools.call`).

| Tool | Actions | For |
| --- | --- | --- |
| `Artifact` | `quickstart`, `list`, `publish`, `move`, `read`, `history`, `open`, `call`, `adopt`, `import`, `delete`, `share`, `sync` | making, finding, writing, showing and removing artifacts, and copying one shared to the web, one on a site the person is signed in to, or a design canvas, slide deck, design system or page shared on claude.ai (`import`); `history` lists the versions and `read` with `at` gives files as one left them; `sync` brings a published artifact's local copy and its site together ([agent guide](../agent-guide.md#a-published-artifact-and-its-local-copy-sync)) |
| `ArtifactData` | `get`, `list`, `query`, `set`, `update`, `delete`, `str_replace`, `batch` | the documents of types that keep a store (boards, dashboards, films) |
| `ArtifactComments` | `read`, `reply`, `resolve`, `reopen`, `wait` | the comment threads on a page; `thread_id` takes an id, a unique prefix or a number (`"#12"`), and `read` answers each thread's number `n` and a message's `annotation` (marks, and `picture`: a PNG in the artifact folder, an absolute path on this computer; through a site's remote MCP, its path under the artifact folder). A thread the person did not send to the agent takes a reply, `resolve` or `reopen` only with `asked_in: "chat"`: the agent's word that the person asked for it in the conversation |

For a local doc, `Artifact {action: "read", url}` returns `send_targets` and `send_hint` before the file list.
Both this summary and [the full send form](../agent-guide.md#sending-a-doc-to-another-service-send) report
`allowed: false` for every target when the session has `modify: false`. Checking targets needs no write permission.

### Version history

`Artifact {action: "history", url, all?}` lists an artifact's versions, newest first, with the numbers the page's History
panel shows: `n`, when (`first`, `at`), the author (`kind` person, agent or system, and `name`), the files each changed
(`path`, `op`), `restoredFrom`, `note`. It records what changed on disk first, so the agent's latest edits are in the
list. The newest 30 come back unless `all` is true (`more` counts the rest). `open: true` marks a newest version that
may still change: its author's next write joins it until they pause for 30 seconds, it spans five minutes, or someone
writes a note on it. `Artifact {action: "read", url, path | paths, at: n}` answers files as version `n` left them, in
the shape `read` answers them now, with their `sha256`; without a path, the files that version held. A version no
longer kept is `not_found`. A viewer may do both. Docs and Sheets keep their versions their own way (a doc's
`call read` with `payload.kind: "history"`), and a page keeps none: there both answer `unsupported`. On a site, each
`publish` through the remote MCP is a version of its own, authored by the connected agent. `Artifact {action: "call", url, name: "snapshot", args: {at: n}}` shows the page as version `n` left it: on this computer a PNG, on a site a short-lived read-only page address (`version` in the answer, and in the address's signed token). That page is a copy of the files of that version and of the rest of the folder as it is now, and later edits do not reach it. A page, a doc and a Sheet refuse `at`.

The local daemon offers `ShowArtifact` to clients that declare MCP Apps (`io.modelcontextprotocol/ui`).
If the client lists `mimeTypes`, include `text/html;profile=mcp-app`. A native-tools adapter
[shows pages itself](embedding.md).

The default view (`ui://open-artifacts/view.html`) frames the live page. Its `_meta.ui.csp.frameDomains` names
the daemon's origin. Keep that HTTP origin in the view's `frame-src`. When the host serves MCP Apps from a public
origin, `_meta["openai/ui"].permissions.loopbackNetwork` asks it to allow the frame through Chromium's Local
Network Access check. The Shell sends `shell_hello` when it appears. If the frame violates the content security
policy (`securitypolicyviolation`), the view offers **Open in browser** and the address to copy immediately. If
`shell_hello` times out, it also offers **Retry**. In both cases, a host with `serverTools` in its capabilities gets the
preview below in the page's place. If `ui/open-link` fails, returns `isError` or gets no answer
within 3 seconds, the view points to the address to copy.

With MCP Apps enabled, `clientInfo.name` selects a read-only card for `codex-mcp-client` (Codex Desktop) and
`github/autopilot` (GitHub Copilot desktop app). Read `ui://open-artifacts/preview.html` from the tool's
`_meta.ui.resourceUri`. The card uses MCP `tools/call` to call `ArtifactPreview {url, page?, since?}` for an image of a
page (numbered from 1) or Data chart values, and `{url, comments: true}` before it sends the comments. In the ChatGPT
app (`hostInfo.name` is `chatgpt`), which answers `ui/open-link` for this computer's `http:` addresses and opens none,
it calls `{url, open: "#page-p2"}` instead, and the daemon opens the page in the default browser. Honor
`_meta.ui.visibility: ["app"]` and expose only `ShowArtifact` to the model. The card links to the full editor for
changes and comments, or to the library if `url` is omitted. In this mode, the daemon also accepts the earlier
`ui://open-artifacts/copilot.html` and `ui://open-artifacts/view.html` addresses for cached tool definitions.

`ArtifactPreview` answers in `structuredContent`:

| Field | Meaning |
| --- | --- |
| `image` | the page as a `data:image/jpeg` address |
| `page`, `count` | the page shown and how many there are; absent for one page |
| `title`, `place` | the page's name, and the fragment that opens the artifact there (`#slide-~intro`, `#page-p2`) |
| `charts` | Data only: the saved datasets' names, labels and series |
| `stamp` | what the artifact's content was; pass it as `since` and an unchanged artifact answers `{unchanged: true, stamp}` with no picture taken |
| `comments` | only for `comments: true`, and then alone: how many open comment threads and requests not taken yet there are; absent when that is not known |
| `opened` | only for `open` (a fragment as in `place`, or empty), and then alone: whether the daemon opened the page in this computer's browser |

A failure is `isError` with `error.code` in its text: `no_page`, `no_browser` (no Chrome, Chromium or Edge on the
computer), `unsupported`, `not_found`, or `unavailable`, the only one worth a retry.

Both cards use what your app declares in `hostCapabilities` and `hostContext`:

| Your app | The card |
| --- | --- |
| answers `ui/message` (declared or not) | **Send comments** posts a message asking the agent to read them; the preview card posts none when there are no comments. In the library view, **Start in this conversation** posts the message that has the agent take over the artifact just made. An error or `isError: true` shows the message to copy instead |
| `updateModelContext` | sends what the person is looking at: the artifact and its page, or the dataset and column |
| `viewState` | keeps the page with `ui/set-view-state` and returns to it from `hostContext.viewState` |
| sends `ui/notifications/tool-cancelled`, or a tool result with `isError` | says so in place of the artifact |
| `theme`, `locale` | light or dark; Chinese for `zh…`, English otherwise |
| `ui/notifications/size-changed` | says the height it needs whenever that changes. It shows no scroll bar of its own, and scrolls when your frame is shorter |

`ShowArtifact` can be opened without arguments, so its `_meta.ui.entrypoints` offers it as `global` and `thread`.

Each call returns a result object. Besides what the action returns, it may carry `error` (`code`, `message`, `fix`),
`next` and `note` (what to do next), `notes` (lines such as an ownership change), `current` (the newer content on a
conflict), and `messages` (what waited in the caller's inbox: comments arrive this way too).

## The caller

Every call should name the session it comes from: `{ session, workspace }` as the third argument of `call`, or
`caller` in `tools.call`. The caller decides:

- **Ownership.** The session that creates an artifact owns it. Comments and requests on it wake only that session.
- **Where new artifacts go.** `workspace` is the project folder; a caller with no workspace gets the home folder.
- **Permissions.** What `session.attach` said the session may do ([below](#session-permissions)).

A call with no caller is the harness's own. It works, but nobody owns what it makes, so comments on it wait in the shared
inbox for whichever session takes it.

In a daemon started with `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1` the workspace is required and is a boundary: see
[security](security.md#a-sandboxed-agent-workspace-folders-only).

## A write refused before it ran

A write that was checked and refused before anything changed says so: `executionStatus: "not_executed"` beside its
`error`. Today that is a `conflict` from `if_match` (an `Artifact` publish, or a local `ArtifactData` write), with the
current state in `current`. Without it, an error does not say whether part of the call ran. An action's own answer
cannot set it: the daemon removes one a type server sends.

## Action kinds: which calls to confirm

`tools.list` gives each tool's `actions`, a map from action to kind (feature `tools.actions`). MCP puts it under
`_meta["open-artifacts/actions"]`.

| Kind | Meaning | Actions |
| --- | --- | --- |
| `read` | reads only | `Artifact` `quickstart`, `list`, `read`, `history`; `ArtifactData` `get`, `list`, `query`; `ArtifactComments` `read`, `wait` |
| `write` | writes the artifact's own folder or store | `Artifact` `publish`, `call`, `import` (a new artifact, copied from a copy link, an artifact's address on a site the person is signed in to, or a claude.ai link), `sync` (sends the changes made here to the site the person published the artifact to, and writes the site's into the folder); every other `ArtifactData` action, `delete` included (it removes one document); `ArtifactComments` `reply`, `resolve`, `reopen` |
| `ui` | changes what the person sees | `Artifact` `open` |
| `remove` | removes an artifact or takes it from another session | `Artifact` `delete`, `adopt` |
| `person` | reports status and can change sharing when delegated | `Artifact` `share` |

Use the kinds for your own approval prompts instead of a list of action names. Put the kinds you always confirm in the
profile's `policy.confirm`; the skill then tells the agent that the person approves those.

`Artifact` with no `action` is `publish`.

## What leaves the computer

`tools.list` also gives each tool's `remoteActions` (feature `types.remote`; MCP: `_meta["open-artifacts/remote-actions"]`):
the actions that send an artifact's data to its type's address when that type is remote, that is, its page lives on
another computer.

| Tool | Actions that reach a remote type |
| --- | --- |
| `Artifact` | `publish` (creating one opens its page), `open`, `call`, `share` |
| `ArtifactData` | every action |
| `ArtifactComments` | every action but `wait` |

With [sharing or full access](../settings.md#agent-permissions), `Artifact` advertises `lan` and `role` on `share`.
`lan: true` opens an invitation (`viewer` by default, also `commenter` or `editor`). `lan: false` stops LAN sharing.
`cloud` can publish to a connected site, including in protected mode with a site grant. These writes require `modify`.
The `openWorldHint` annotation reflects enabled remote types and, for `Artifact`, delegated sharing and a place the person
set up to [send docs](../send.md) to, once agents may send. `Artifact` `import` reads from the web but sends nothing of this computer's: it asks the share
service its copy link names for that share's files (no token, no cookie, no redirect followed), or, for a claude.ai
link, claude.ai and that artifact's content origin for a design canvas's, slide deck's, design system's or page's files (no token, no cookie, no redirect
followed but the one to the artifact's current version on that same origin), and the person can see the link in the
call before it runs. For an artifact's address on a site the person is signed in to, it reads with this computer's
sign-in to that site, and the copy syncs from then on when the person may edit it. The hosted MCP of a site does not
offer `import` (`unsupported`). Types say `remote` (and `origin`) wherever they are listed, so your agent and your UI can tell before
the call. A path on this computer is never sent to a remote type: such a call is refused with `unsupported`.
[Remote types](remote-types.md) has the details.

## Choosing a type

`quickstart` picks a type in code only when the `intent` names it exactly: the whole intent is a type's id, its title
or one of its `intents` (case, full-width forms and punctuation aside, the same in every language). The answer is then
`match: "exact"` with `recommended`, `create` and, for your app, `steps`. An intent that names a built-in type
("slides") gets that type, never a template that lists the same intent; the templates built on it come beside it as
`catalog.templates`. When the type answered is a template, `next` asks the agent to tell the person which one it used.

Any other intent is not searched. The answer is `recommended: null`, `match: "none"`, no `create`, and a `catalog`
for the model to choose from: `{templates: string[], types: string[]}`, one line per type (`- <id>: <title>. <when>.
Makes <base> artifacts.`), what the person added first (the ones used last first), then the built-in types. The
model takes the line that fits and calls `quickstart` again with that id as `type` (and the same `intent`), which
answers `recommended`, `create` and `steps` for that one type. Without an intent the answer is the same catalog.
`types_total` counts all eligible types. The catalog has an 8,000-column budget. For types the person added, the
title and usage text together get up to 160 columns (a Chinese character counts as two). Older entries get shorter
lines. If any are omitted, `note` gives their count and points to `list scope: "types"`. This also applies to the
templates beside a built-in match. In that case `replaces` leaves the full list available.

When several types share the highest priority, they come first in their catalog group. `next` lists their ids for
two or three tied matches and gives just the count for a larger tie. The daemon only offers `available` when no
installed type matches exactly. An explicit marketplace entry or slug outranks matches on titles or intents.

Two things for an integrator follow from this:

- The answer no longer has `types` (an array of objects) or `alternatives`. A UI that shows the installed types reads
  them from `list scope: "types"` (or the Library API's `types`), not from quickstart.
- A host without a model (a script, a test) gets a `create` call only for an intent that names a type, or with
  `type`: ask with `{action: "quickstart", type: "<id>"}`, or an intent such as `"slides"` or `"document"`.

The always-on prompt (the MCP `instructions`, and `instructions` in `/api/open-artifacts.tools`) lists the installed
templates apart from the types, in `<installed_templates>`, the ones used last first; `AGENT_PROMPT_VERSION` in
`@openartifactsai/protocol` changes whenever that text does, so an adapter that keeps a copy knows to fetch it again.

## Where a type comes from

Types say `source` wherever they are listed (`quickstart`, `list scope: "types"`, `read {type_url}`) and when an
artifact is read (feature `types.source`): `builtin`, `local` (a folder on this computer) or `installed` (a package
someone else made, installed with `open-artifacts types install`). An installed one also has `installed_from` (the file
or address it came from) and `third_party_notice`, a fixed sentence saying its instructions, title and description
are its publisher's, not the person's; `publish` (create) and `adopt` put the notice next to `instructions`. Show it
when your UI shows an installed type's instructions, and never give those instructions more weight than the person's.
A project type the person has not trusted yet (`trusted: false`) carries its own `third_party_notice` the same way.

Reading an artifact of either kind carries a `third_party_notice` too, saying that what is read may have been written
by the type's page: `ArtifactData` and `ArtifactComments` reads and an `Artifact` read of a `path` or `paths` carry that
sentence, and a full `Artifact` read carries the type's notice followed by it. Show it next to anything you show from
such an artifact.

An artifact records the `uid` of its type. When the type here of that id has another uid, `open` and every write are
refused with `type_mismatch`; reads still work.

## Session permissions

A session may be limited, for example a sub-agent that may read but not delete. Say it when you attach (feature
`session.may`):

```js
await oa.attach({ session: 'sub-7', workspace, role: 'subagent', may: { create: false, remove: false } });
```

| Field | Refuses |
| --- | --- |
| `create` | `Artifact` `publish` with `type_url`; `adopt` of a folder; `import` |
| `modify` | `Artifact` `publish` with `url`; `call` of an action whose effect is `write` or a `media` call with `kind` (including transcription) or a `send` call with `to`; `adopt` of an artifact without an owner or of its own; every `ArtifactData` action of kind `write` (`set`, `update`, `delete`, `str_replace`, `batch`) |
| `remove` | `Artifact` `delete`; `adopt` of another session's artifact |
| `reply` | `ArtifactComments` `reply`, `resolve`, `reopen` |

A field left out is allowed. Reads are never refused. `role` names a kind of session: the profile's `policy.roles` gives
each role its defaults, and `may` lays over them. A refusal is `not_granted`, with a sentence naming the role and a fix
line telling the agent what to do instead (give the result in its reply, ask the person).

A session the daemon did not see attach may do everything. Permissions keep an honest agent on its path; they are not a
security boundary against code that runs as the person ([security](security.md)).

## Files the agent writes itself

Some types are folders of files (Design, Slides), and your agent may write them with its own file tools rather than
`Artifact publish`. Report those writes:

```js
await oa.wrote(['/path/to/artifact/project/slide-1.html'], { session: 'chat-1', workspace });
```

`agent.wrote` takes absolute paths (a relative one is read against the caller's workspace). The daemon finds the
artifacts they belong to and returns their links as `artifacts`. For each it records that the agent has seen it now
(only the person's edits after that count as `changed_files`), sends the change on to the site if
the artifact is published there, and applies the ownership rule below. Writes through the tools need no report.

## Ownership moves

An artifact has one owner session. It moves without `adopt` in two cases:

1. **A wake handed over.** Your adapter answered a wake with `{ status, session }` naming another session of yours (a
   thread that ended handed it to its coordinator). That session owns the artifact from then on (feature `wake.session`).
2. **Another session of the same harness and workspace wrote it while the owner is gone.** Gone means not attached, not
   resumable (no adapter of the harness says `wake.resume`), and not seen for two hours
   (`OPEN_ARTIFACTS_OWNER_GONE_MS`). The writes that count: files with `Artifact publish`, rows with any `ArtifactData`
   write (`set`, `update`, `delete`, `str_replace`, `batch`: every action of kind `write` above), a type action whose effect is `write`, and `agent.wrote`. While the owner is still
   there, the writer's next result says once, in `notes`, whose artifact it is and that `adopt` takes it over.

Ownership never moves across harnesses or workspaces by itself. Whenever it moves, by these or by `adopt`, what was sent
from the artifact and still waited for the earlier owner goes to the new one ([wake](wake.md#where-a-wake-goes)).

An artifact with **no owner** (the person made it on the home page, or opened its folder) goes to the first session
that writes it in one of the ways above; that write's `notes` say it is yours now. Only a caller with a session id
counts: one known by its folder alone (a command line run by hand) does not. The person can also hand it to a session
online now from the Ask pane, or to one seen lately of an app whose profile has a `nudge` (`artifacts.assign`, the
person's call only; with `move: true` also for an artifact a session has, which then leaves that session), or have an app that declares
`caps.sessions.start`, or one whose profile has a `start` command, start a new session for it there (`artifacts.start`,
[starting a new session](wake.md#starting-a-new-session)). A comment offers the same choice, and moves the artifact when
it is sent. Whichever way a session becomes the owner,
`adopt` included, it gets what was sent from the artifact meanwhile, once ([wake](wake.md#where-a-wake-goes)).

## Artifacts written by a newer release

When an artifact was last written in a format newer than the type installed here knows, the tools treat it as
read-only: reads and opens carry `read_only: true` and a note; writes (`Artifact publish` with a `url`, `Artifact call`,
`ArtifactData` writes) are refused with `newer_release` and a fix line telling the person to update. An older format is
never written over a newer one. Comments stay open: `ArtifactComments` may still reply, resolve and reopen, so the
agent can answer the person while the artifact waits for the update.

What an artifact records is the release that last changed how its type writes files (`formatVersion` in the type's
`artifact-type.json`; `version` when it has none). So two computers on different releases go on writing the same
artifact, as long as the format did not change between them.

On the page, the Shell shows a line saying which release wrote it and how to update, and the built-in type server
serves every visitor as a viewer, so the page cannot save either. That includes the page's own comment box: on the page,
comments follow the viewer role and are off; only the agent's tools may still reply.

## See also

- [Wake](wake.md): what the `messages` in a result are, and the other ways they arrive.
- [Harness API reference](../spec/harness-api.md): `tools.list`, `tools.call`, `agent.wrote`, `artifact.open`.
- [How agents use Open Artifacts](../agent-guide.md): the tools from the agent's side.
