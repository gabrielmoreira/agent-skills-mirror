# Open Artifacts for DeepSeek Harness

`dsh-open-artifacts` is the DeepSeek Harness (DSH) plugin of Open Artifacts. It is a full adapter (level 3) built on
`@openartifactsai/harness-kit`, and the reference for an integration that shows pages inside the app. The integrator
guide is [docs/integrating.md](../../docs/integrating.md).

## What it gives DSH

| Part | What it does | Code |
| --- | --- | --- |
| Tools | `Artifact`, `ArtifactData` and `ArtifactComments` as native DSH tools, each call made as the calling session (`caller: { session: <agent id>, workspace: <its folder> }`) | `src/server/index.ts` |
| Wakes | A comment or request from a page reaches the session that owns the artifact right away: a new turn when it idles, added to the running turn otherwise. The owner's words go in as the person's; a collaborator's message or a task result goes in as a notice. A session with no live agent is resumed through DSH's session controller (which answers with the agent, or in current DSH with `{ agent }` or `{ error }`); when nothing can take it, the answer is `failed` and the daemon keeps it in the inbox. | `src/server/wake.ts` |
| New sessions | On the page of an artifact no session owns, the person picks **New session in DeepSeek Harness** with a model and reasoning effort from DSH's own catalog (`session.models`), and DSH starts a session whose first message is what they asked for (`session.start`). The session is started as the app starts one for the person (`sessionController.create`, `selectModel`, `prompt`), so the message is the person's own. It joins the workspace whose folder holds the artifact, else the first workspace the app lists (the plugin's `workspace` setting when it has none), and is attached at once. As in the app, DSH keeps the model picked as the default of its next new sessions. A model DSH no longer lists starts nothing. | `src/server/sessions.ts` |
| Pages | `host.open` shows the Shell's `embed_url` in the session's Browser in the right sidebar, as a top-level view; what the Shell says comes back as `shell.event` | `src/server/host-open.ts`, `src/client/` |
| Library | The Open Artifacts page in the sidebar lists the library, with update checks and release notes; narrower than 600 pixels it lays itself out for a side panel ([In a side panel](../../docs/library.md#in-a-side-panel)). The page itself is `@openartifactsai/library-page` (`packages/library-page`); the plugin gives it its routes, sessions, update offer, release notes and the settings route (the page's Settings tab, under its title beside the Artifacts tab, shows the settings view, whose calls the plugin forwards to the daemon; the runtime itself is updated with the plugin, so `runtime.update` is refused), Import from link (the link of an artifact shared to the web, or of a design canvas, slide deck, design system or page shared on claude.ai: its route sends only `{ url }` to the daemon's `artifacts.import`, passes back the daemon's `notes` on what a copy left out, and a failure keeps the daemon's error code), library folders (the page's folder cards, New folder, Move to and drag-and-drop: the folder routes pass only the fields a page may send to the daemon's `folders*` routes and keep its status and error code, and the daemon's `folders/changed` event reaches the page through the events stream; a folder has no address of its own in DSH, so the page keeps the folder on screen itself, with no Back or Forward and no Copy link, and New on a folder's page starts the agent session with that folder's id in its prompt, so the agent passes `library_folder` to `Artifact publish` and the new artifact is filed in that folder; a folder is shared from its page as on the daemon's: create, update and move pass the new fields (`description`, `source`, `follow`, `artifacts`, `home`, `confirm`, `publish`), the page's other folder routes go by name through `folder-call` (`?route=`, only the routes of `FOLDER_ROUTES`), a refusal keeps its code and the move's `preview`, and the send's `folders/progress` events reach the page through the events stream), maps the page's `--oa-page-*` tokens onto DSH's (`src/client/styles.ts`), and adds the chat cards and the words that start a session (`src/client/words.ts`) | `src/server/routes.ts`, `updates.ts`, `changelog.ts`, `src/client/` |
| Start forms | A type or template started on the library page that has a start form (a template's `inputs`): the plugin's `create` and `source` routes have the daemon make the artifact with the person's request and write their files into its `sources/`, then a new session starts with the prompt that has it adopt the artifact, and adopting hands it the request | `src/server/routes.ts`, `src/client/api.ts`, `src/client/page-host.ts` |
| Skill | `/open-artifacts <type or template> …`, rendered by the daemon for DSH | `src/server/skill.ts` |
| System prompt | When and how to use the tools, as the `open-artifacts` section. It follows the tools each agent has: one whose tool filter (`tools.restrict`) leaves none of them gets no section, one with some of them reads only about those | `src/server/index.ts` |
| On demand | A session starts with a short text and one small tool, and gets the three tools and the section when it first needs them ([below](#when-a-session-gets-the-tools)) | `src/server/on-demand.ts` |
| Status | A session going `running` and back to `idle` is passed on, so the Shell shows the agent working only while it is | `src/server/index.ts` |

A request from a page shows in the chat as a card with the words the person typed (`userText`) and a chip of what was
selected when they sent it (`selectionSnapshot`, opened to list the items; feature `wake.request.parts`), not the
request as the agent reads it with the page's fenced selection. A collaborator's request shows its full text, and one
without `userText` (a button such as Ask agent to fix) shows its text as before. The agent reads the daemon's text
unchanged (`src/client/cards.ts`).

Not wired, for want of a DSH API: cards of the artifacts a turn made, the person's selection on a page as context, and
`agent.wrote` for files DSH's own tools write. A DSH user message has one text, the one the agent reads; the person's
words and the chip are drawn from the message's source by the plugin's browser half, so a DSH view that does not load
it shows the full text ([limits](../../docs/integrating/limits.md)).

## Pages that ask a model

A page can ask a model for text (`sample`). When you pick DeepSeek Harness as the page's model source, DSH answers
with the default model its settings name for new sessions (or, when the page asks for the model you use, the model of
the session that owns the artifact), with the keys or sign-in DSH already has: nothing new to set up. You are asked
before a page can use a model at all, and the Shell shows how much each artifact has used. When DSH's key or sign-in is
missing or rejected, the page tells you to sign in to DSH again; when its text does not fit the model's context, it
says so.

Each request is one request of DSH's model runtime, marked `open-artifacts-sample`, outside every session: no session
reads or records it, and DSH runs none of its own tools for it (a page's tools run in the page). Limits:

- One tier: DSH's default model. A page that asks for a fast or most capable one gets the default model.
- No images: DSH sends images to a model only as attachments it stores.
- DSH cannot forbid tool calls. On a call's last round the page's tools are left out, unless earlier rounds used
  them.
- A DSH without the `llm` service when the plugin connects does not offer this.

## Install

`open-artifacts agents list` shows whether DeepSeek Harness has the plugin and which version (Desktop: **Agent plugins**
in the sidebar). `open-artifacts agents install dsh` (Desktop: **Install**) runs `dsh plugin --profile <profile> add
dsh-open-artifacts@<version>`, pinned to the version of that Open Artifacts (DSH fetches it from npm, checks it and rolls
back a failed add). After Open Artifacts is updated, `agents update dsh` (Desktop: **Update**) adds the newer version the
same way; `agents uninstall dsh` runs `… plugin --profile <profile> remove dsh-open-artifacts`. The profile is the one
the package is in; else it depends on which `dsh` runs it:

- The app's own command line, `DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh` on macOS (also a `dsh` on
  PATH that links to it, as `/usr/local/bin/dsh` does when the app put it there), is used first. It adds to the
  `desktop` profile, which the app makes the first time it opens, with the pnpm the app carries. The app can stay open:
  the command line waits for the profile's lock, which the app's own Plugins page takes too. Then, if the app is open,
  quit it and open it again.
- Without the app, the `dsh` of npm's `@deepseek-ai/dsh` on PATH (any system) adds to the `web` profile, which it makes
  the first time. It needs `pnpm` on PATH, and it never changes the `desktop` profile: with the package there, the
  action stops (`dsh_desktop_profile`); use the app's Plugins. Then, if `dsh web` is running, stop it and start it again.

`open-artifacts agents guide dsh` prints the steps below.

In DSH's Plugins, choose **Add plugin** and enter `dsh-open-artifacts` as the npm package. With dsh on the command line
(its web profile), or without it installed (pnpm is needed):

```bash
dsh plugin --profile web add dsh-open-artifacts
npx -p @deepseek-ai/dsh dsh plugin --profile web add dsh-open-artifacts
```

## Desktop updates

You can leave the plugin enabled when updating DeepSeek Harness Desktop. The app waits for open HTTP requests to
finish before restarting. When it reports `installing`, the plugin closes both event streams, including the one
that listens for requests to open artifacts even when you are only in chat. If you cancel or installation fails,
the plugin reconnects, keeps existing tabs linked to their sessions and refreshes the library if it is open.
In `dsh web` and hosts without desktop update notifications, the streams stay connected as usual.

## Switching from `dsh-open-artifact`

Up to 0.22 the plugin was `dsh-open-artifact`. It keeps working until you switch, and its Open Artifact page offers it
one last update, 0.23.0, after which it offers none (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)). To
switch, remove `dsh-open-artifact` in Plugins, then add `dsh-open-artifacts` as above, or run `open-artifacts agents
migrate dsh` (Desktop: **Migrate**): it adds the new one, then removes the old one. Keep only one of
the two.

A plugin added from a folder of this repository (a `link:` to `plugins/dsh`, as in development) is not updated by DSH
and has no bridge: once the checkout has the rename, its `cordis.patch.yml` names `dsh-open-artifacts`, and DSH, which
still knows it as `dsh-open-artifact`, does not load it (no Open Artifacts page in the sidebar). Build the checkout
(`npm install && npm run build`), remove `dsh-open-artifact` in Plugins and add the folder again: it comes back as
`dsh-open-artifacts`.

## Settings

| Setting | Default | |
| --- | --- | --- |
| `agentName` | `Agent` | what the Shell calls the agent |
| `autoStart` | `true` | start the daemon when none runs |
| `daemonBin` | — | an `open-artifacts.mjs` to start, skipping the runtime choice |
| `endWithApp` | `true` in the desktop app on Windows, else `false` | a daemon the plugin starts ends when DSH quits ([below](#when-dsh-quits)) |
| `loading` | `on-demand` (or what `OPEN_ARTIFACTS_LOADING` says) | `always`: a session has the tools and their whole instructions from its start ([below](#when-a-session-gets-the-tools)) |
| `workspace` | — | the folder new artifacts go to when a session has none |

A setting goes in your profile's `cordis.patch.yml` (`~/.dsh/profiles/desktop/cordis.patch.yml` for the desktop app,
`~/.dsh/profiles/web/cordis.patch.yml` for `dsh web`), in a row for the plugin. Keep the rows that are there, then
restart DSH:

```yaml
- id: open-artifacts
  config:
    loading: always
```

## When a session gets the tools

The three tools and their instructions are about 19,000 characters, in every request, whether the session makes an
artifact or not. So a session starts with about 1,000: what Open Artifacts is, when something belongs in an artifact,
and one small tool, `open_artifacts`, which the agent calls to get the rest.

The session has the tools and the instructions, without that call, as soon as you use `/open-artifacts`, start it from an
artifact's page or the Open Artifacts page, name an artifact by its `open-artifacts://` address, or send it a comment or a
request from a page.

- Once a session has them, it keeps them, also after DSH restarts. Other sessions are not affected, and a session that
  started before you changed the setting stays as it is.
- When the agent makes the call itself, the first artifact of a session takes one more model request.
- With DeepSeek's models, what is cached of the session stays valid: DSH adds the tools and the instructions after it. A
  model that takes no tools in the middle of a session reads its start again, once.
- An agent whose tool filter leaves out `Artifact` is offered nothing.
- With the preset whose model calls tools from programs (`ptc`), nothing is held back. DSH declares all tools in one text
  there and sends it whole again when one is added: about 78,000 characters, 50,000 of them DSH's own tools. So such a
  session has the three tools from its start in their [lean form](../README.md#when-a-session-gets-the-tools), about
  3,800 characters with the instructions, and nothing is sent again.

To give every session the tools with their whole texts from its start, about 28,000 characters, set `loading` to `always`,
or `OPEN_ARTIFACTS_LOADING=always` in the environment DSH starts in
([all the plugins](../README.md#when-a-session-gets-the-tools)). How often an agent calls `open_artifacts` when it should,
next to having the tools all along, has not been measured.

## Where artifacts go

New artifacts go in the session's folder (the `workspace` setting when a session has none): `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

To keep them under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal. Whether DSH lets its agent write outside the
working folder was not measured; when it does not, the agent sends the files through the daemon. See
[Settings](../../docs/settings.md).

## On a computer without a screen

When DSH runs on a server and you open it from your own computer, the pages DSH shows, its Open Artifacts page and the
editors of the built-in types all come through the daemon's port. Forward it with the same number on both sides,
besides DSH's own port: `ssh -N -L 4800:127.0.0.1:4800 you@server` (4800 unless `serverPort` says another). Whoever
reaches that port is the owner of the library, so keep the forward on your computer's loopback address. See
[Settings](../../docs/settings.md#from-another-computer-through-one-port). Measured with the daemon in Chrome through a
forward; not tried with `dsh web` itself.

## How it starts the daemon

DSH installs no dependencies of a plugin, so the build puts what the daemon needs into `vendor/`: the daemon as one
file (`vendor/open-artifacts.mjs`), the Shell and home pages, the type server and the built-in types, and the harness
profiles (`src/server/vendor.ts`). It also writes `scripts/open-artifacts.mjs` (the open-artifacts skill's launcher) and
`vendor/runtime.json`, so the plugin folder is a runtime folder like the skill's: the plugin names it in `hello`, the
daemon records it, and another app on this computer can start it.

When no daemon runs, the kit chooses among this vendored runtime, the runtimes other apps registered and the shared
ones under `<home>/runtime/<version>/`, and starts the newest compatible one. A newer runtime already on the computer
wins; the vendored one is never older than what runs, since `hello` declares it and the daemon replaces an older
running one. The plugin declares its runtime with `update: "bundled"`: DSH's plugin manager updates the plugin, and the
runtime with it ([runtime](../../docs/integrating/runtime.md)). `daemonBin` or `OPEN_ARTIFACTS_DAEMON_BIN` names one
entry instead and skips the choice.

The vendored runtime never runs from the plugin folder: the kit copies the folder to `<home>/runtime/<version>/` (the
first time this version starts) and starts the copy, so the daemon and its type servers work there. DSH's plugin manager
updates the plugin by renaming a new folder over the old one, which Windows refuses while a process works inside the
old one: until 0.26.3 the daemon ran from the plugin folder, an in-app update failed with `ERR_PNPM_EPERM` and left only
`vendor/` behind. When the copy cannot be made, the daemon starts from the plugin folder as before, and
`<home>/logs/daemon.out` says why.

Updating from 0.26.3 or earlier on Windows meets the lock once more, since the old version's daemon is the one running:
turn off the plugin's `autoStart` setting (the plugin then does not start the daemon again), stop the daemon and the
type servers it started (restarting Windows does it), update the plugin in Plugins, and turn `autoStart` back on.

### When DSH quits

The daemon runs on the executable DSH runs on. In the desktop app that is DSH's own, started as Node, so the daemon and
its type servers show as "DeepSeek Harness" in the task manager. By itself the daemon would stay after DSH quits, for
the other apps on this computer and the pages still open, until 30 minutes with nothing connected. On Windows that kept
DSH from updating itself: a file a process runs on cannot be replaced
([#181](https://github.com/openartifactsai/open-artifacts/issues/181)).

So in the desktop app on Windows the plugin starts the daemon with the kit's `daemon.endWithApp`: once DSH has quit,
crashed or been ended, the daemon stops its type servers and exits within about a second. Another app connected to it
reconnects and starts a daemon on its own executable; with none, a page still open in a browser stops working until an
app starts the daemon again. Only a daemon this plugin started ends this way: one that another app started runs on that
app's executable, and stays. On macOS and Linux a running app can be replaced, so there the daemon stays as before.
`endWithApp: true` or `false` in the plugin's settings decides it on any system.

## Remote type pages

DSH declares `embed: { origins: [], mode: 'view', remote: 'allow' }` (`src/server/index.ts`): a remote type's page
(one served from another computer) is shown without asking. DSH chose `allow` because its Browser tab is a
general-purpose browser that goes wherever the person or the agent sends it, with no allowlist for Open Artifacts to
widen, and remote pages opened in that tab before the move to the kit too. `ask` would need an `allowRemote` dialog,
for which DSH has no API. `open-artifacts doctor --harness dsh` shows the policy for each remote type
([remote types](../../docs/integrating/remote-types.md)).

## Build and test

```bash
node plugins/dsh/scripts/build.mjs     # lib/, vendor/, scripts/open-artifacts.mjs and skills/open-artifacts/SKILL.md (run by npm run build)
node --test plugins/dsh/test/*.test.ts # part of npm test
```

`--no-vendor` leaves `vendor/` as it is. Otherwise a missing build output (run `npm run build` first) or a daemon that
does not bundle fails the build.

`node plugins/dsh/test/look/look.mjs capture <dir>` renders the Open Artifacts page in Chrome in 19 states and 4 looks
(light, dark, with and without macOS) on a fake DSH, and `compare <a> <b>` diffs two captures: DOM, computed styles
and pixels. It is not part of `npm test`; run it before and after a change to the page's markup or CSS.
