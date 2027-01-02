# Settings, and where artifacts are kept

[中文](settings.zh-CN.md)

An artifact is a folder on your disk. This page says where a new one goes, how you choose, and where Open Artifacts
keeps its settings: one file of your own, and an optional file in a project. The home page's Settings view is
[below](#settings-on-the-home-page).

## Where a new artifact goes

When the agent's call names no folder, Open Artifacts picks one and names it from the title:

| Location | Folder | What it means |
| --- | --- | --- |
| `home` | `~/OpenArtifacts/<project>/<slug>` | Under your **Open Artifacts folder**, one folder per project. Nothing lands in the repository, so `git status` stays clean, and the artifacts outlive a deleted checkout or worktree. |
| `workspace` | `<session's folder>/artifacts/<slug>` | In the folder the agent works in. The artifacts sit beside the code and can be committed with it. |

Which one applies, when nothing is set:

| The session's app | Default | Why |
| --- | --- | --- |
| Claude Code, Codex, Cursor, GitHub Copilot, Antigravity, Grok Build, ZCode, Devin, WorkBuddy, Doubao Work, Kimi Work, MiniMax Code, Trae, DeepSeek Harness | `workspace` | In their usual modes the ones that were measured ask before, or refuse, a write outside the working folder ([below](#let-your-app-write-to-the-open-artifacts-folder)); the others are kept the same until they are measured. |
| ChatGPT on the web (`open-artifacts chatgpt`) | `workspace` | The connector tells its artifacts apart by their path. |
| The Gemini app (`mcp --harness gemini`) | `home` | It starts its MCP server in the temporary folder, so there is no project; new artifacts go to `~/OpenArtifacts/artifacts/<slug>`. |
| Pi, OMP, Hermes Agent, the `open-artifacts` command line, any app without a profile | `home` | Nothing stops the write. |
| Grok Bot | `home` | Its commands start in your home folder, so new artifacts go to a folder with that one's name: `~/OpenArtifacts/<your home folder's name>/<slug>`. |
| OpenCode | `home` | Its profile sets no default, and OpenCode 2's default policy lets its agent write outside the project without asking. If your own `permissions` ask for `external_directory`, add `{ "action": "external_directory", "resource": "~/OpenArtifacts/*", "effect": "allow" }` after them ([OpenCode](../plugins/opencode/README.md#where-artifacts-go)). |
| An app that starts the daemon with `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1` | `workspace`, always | A confined daemon keeps every folder in the workspace; no setting or call changes that. |

When an app's default puts artifacts in a Git checkout and Open Artifacts has to make the `artifacts/` folder, it also
writes `artifacts/.gitignore` (one line, `*`), so the artifacts stay out of `git status`. Delete that file to track
them. A folder that was already there, or one that you, the project or the call chose, gets no `.gitignore`: there the
artifacts are meant to be seen by git.

In Doubao Work the session's folder is the task's own folder, `~/DoubaoWork/chats/<date>/<slug>`. MiniMax Code shares
one MCP server across sessions. With `--no-workspace` it omits its own folder. If the hooks identify one session,
the daemon uses its folder. When several sessions match and no workspace is known, new artifacts default to
`~/OpenArtifacts/artifacts/<slug>` and comments wait until a session takes over. Trae's server runs with
`--no-workspace` too, but Trae names the chat with each call, so each chat gets the folder its hooks gave.

A command run from a plugin's or skill's own folder (given by `OPEN_ARTIFACTS_PLUGIN_DIR`, `PLUGIN_ROOT` or
an app's `*_PLUGIN_ROOT`) supplies no workspace of its own. Neither does one run in a folder nobody works in: the root
of a drive (`/`, `C:\`), the temporary folder (`/tmp`, `/private/tmp`, the OS temp folder) or Windows' own folder,
where desktop chat apps such as the Gemini app start their MCP servers. A project inside one still counts. If no
session supplies one, artifacts go to `home`.

Artifacts you make on the home page (no session) go to `~/OpenArtifacts/artifacts/<slug>`, as before.

### The Open Artifacts folder

```text
~/OpenArtifacts/
├── artifacts/                     made on the home page
│   └── reading-list/
├── shop/                          the project ~/code/shop
│   ├── .open-artifacts-project.json
│   ├── launch-plan/
│   └── q3-review/
└── app-3f9c/                      a second project whose folder is also called "app"
```

- **A project** is the Git checkout the session works in (its top folder), whichever folder inside it the agent
  started in. Every worktree of a repository is the same project. A folder in no checkout is its own project. A folder
  with a project settings file ([below](#the-projects-file)) is a project too, which is how a package of a monorepo
  gets its own.
- A project's folder is named after the project's folder. `.open-artifacts-project.json` says which project it holds;
  when two projects have the same name, the second gets a few digits of a hash of its path (`app-3f9c`), the same ones
  every time.
- The folder itself is `homeWorkspace` in your settings (`open-artifacts config set homeWorkspace ~/Documents/Artifacts`).

"This project's artifacts" (what `Artifact {action: "list"}` shows a session, and what `quickstart` offers to reuse) are
the ones made for the project, wherever their folders are, plus any whose folder is inside the session's folder.

You see the projects too. On the home page (`open-artifacts open`, the library page Open Artifacts Desktop shows as its
home tab too) each card says the project its artifact was made for under its title (the folder shows when you point at
it), the filter menu has a **Project** submenu with **No project** for the ones made on the home page or before
projects were kept, and the search finds a project by its path. Two projects of one name are told apart by the folder
each is in (`app (work)`, `app (play)`). In Desktop a row in the sidebar shows the project when you point at it too.

### Choosing

| You want | Do |
| --- | --- |
| One artifact somewhere else | Tell the agent: "put it in the project" or "put it in my Open Artifacts folder". It passes `location: "workspace"` or `location: "home"`. Name an exact path and it passes `folder`. A folder inside `~/.agents/open-artifacts/` (or `$OPEN_ARTIFACTS_HOME`), which holds the settings and keys, or a folder that holds it, is refused (`invalid_argument`). |
| Everything in your Open Artifacts folder | `open-artifacts config set artifactsLocation home`, and [let your app write there](#let-your-app-write-to-the-open-artifacts-folder). |
| Everything in the workspace, visible to git | `open-artifacts config set artifactsLocation workspace` |
| One project differently, for you only | In the project: `open-artifacts config set artifactsLocation home --local` |
| One project the same way for everyone | In the project: `open-artifacts config set artifactsLocation workspace --project`, then commit `.agents/open-artifacts/settings.json` |
| Back to the default | `open-artifacts config unset artifactsLocation` (with `--local` or `--project` for those) |

Nothing that exists moves: a setting decides where the **next** artifact goes, and every artifact made before stays
where it is and stays in its project's list.

## Let your app write to the Open Artifacts folder

An agent writes an artifact's files with its own file tools. Most agent apps limit those to the working folder, which
is why their default is `workspace`. To use `home` with such an app, add the Open Artifacts folder to the folders it may
write:

| App | Setting | Measured |
| --- | --- | --- |
| Claude Code | `claude --add-dir ~/OpenArtifacts`, or `"permissions": {"additionalDirectories": ["/Users/you/OpenArtifacts"]}` in its settings | 2.1.318: with it, `acceptEdits` writes there without asking. `auto` needs nothing. |
| Codex | `codex --add-dir ~/OpenArtifacts`, or `sandbox_workspace_write.writable_roots = ["/Users/you/OpenArtifacts"]` in `config.toml` | 0.171.0-alpha: without it, `workspace-write` refuses the write. |
| GitHub Copilot CLI | `copilot --add-dir ~/OpenArtifacts` | 1.0.114: without it, the write waits for your approval. |
| Cursor CLI | None found: `--add-dir` does not lift it. `--force` allows every write. | 2026.11.13 |
| Pi | Nothing to set. | 1.6.1 |

These were measured on macOS, in each app's headless mode. Not measured: Antigravity, Grok Build, ZCode, Devin, WorkBuddy, Doubao Work, Kimi Work, MiniMax Code, Trae, DeepSeek Harness, OMP, OpenCode, the
apps' interactive prompts, the Cursor editor, the Claude desktop app, Windows and Linux. Open Artifacts leaves these folder permissions to you.

When an artifact's folder is outside the agent's working folder, the create result says so. An agent that cannot
write there can still fill the artifact: `Artifact {action: "publish", url, files: {...}}` has the daemon write the
files.

## The settings files

### Your file

`~/.agents/open-artifacts/settings.json` (`$OPEN_ARTIFACTS_HOME/settings.json` when that is set) holds your settings for
every app and project on this computer. Only what you changed is in it. An app that offers Open Artifacts as a part of its own product has a home of its own, with
its own `settings.json`; what that app decides (its types, its marketplaces, its folders) stands above that file
([host apps](integrating/host-app.md)). The keys about where artifacts go:

| Key | Default | Means |
| --- | --- | --- |
| `artifactsLocation` | unset | `home` or `workspace`. Unset: the app's default, as in the table above. |
| `artifactsDir` | `artifacts` | The folder's name under a workspace, and for home-page artifacts under the Open Artifacts folder. |
| `homeWorkspace` | `~/OpenArtifacts` | Your Open Artifacts folder. `OPEN_ARTIFACTS_HOME_WORKSPACE` sets it when the file does not; a development or test run of Desktop sets it to `<home>-workspace`. Unset, with no `~/OpenArtifacts` but a `~/OpenArtifact` (its name before 0.23): that one. |
| `projects` | unset | Your own settings for single projects, by the project's folder: `{"~/code/shop": {"artifactsLocation": "home"}}`. Written by `config set --local`. An `artifactsDir` here is relative to the project's folder. |

Its other keys (types, trusted projects, sites, the port, the runtime) have commands of their own: see
[Making your own artifact types](custom-types.md), [Connecting your computers and agents](connecting-agents.md) and
[Runtime and updates](integrating/runtime.md); `sharing` (the sites artifacts are shared to, the default site, whether sharing to the web is on, automatic sharing, when [local copies](connecting-agents.md#when-it-syncs) sync) is in
[Sharing an artifact to the web](sharing.md#settings); the older `share`, `cloud` and `remotes` keys it replaces are still read. An install preset (`preset.json`) is a different thing: it gives a
computer its site at install time and sets nothing on this page.

`orca` is about agents in Orca's terminals and chats on this computer, a Remote Orca Server included (see
[Remote Orca servers](../plugins/orca/README.md#remote-orca-servers-ssh-and-wsl)). When page messages wait
for such an agent and it is idle, the daemon types one fixed line into its terminal, or sends it to its chat, so its turn starts:

| Key | Default | Means |
| --- | --- | --- |
| `orca.wakeIdleAgents` | `auto` | `auto`: in chats; in terminals where the [Orca plugin](../plugins/orca/README.md) runs, the agent's Orca is a server (`orca serve`, seen from a paired desktop) or this computer has no screen. `on`: everywhere. `off`: never. With the plugin's own **Wake idle agents** off, the agents it speaks for are not woken, whatever this says. |
| `orca.wakeLine` | `Open Artifacts: new messages from an artifact page are waiting. Handle them.` | The line for agents whose Open Artifacts hooks hand them the messages (a **Wake line** you change in the Orca plugin goes first). One line of printable text, at most 200 characters, not starting with `-`. |

The marketplaces Templates (on the home page) and `types search` list types from ([Marketplaces](custom-types.md#marketplaces)):

| Key | Default | Means |
| --- | --- | --- |
| `marketplaces` | the official one, `open-artifacts` | The marketplaces added, by name: `{"my-kits": {"source": {"source": "github", "repo": "owner/repo", "path": "templates", "ref": "main"}, "addedAt": "…"}}` (a `source` is `github`, `url` with its `url`, or `directory` with an absolute `path`). Written by `open-artifacts marketplace add` and `remove` (and Templates' **Add marketplace** and **Remove**); written once, it holds all of them, the official one too, which `marketplace remove` can remove (Templates has no **Remove** for it). What each was read as is kept in `<OPEN_ARTIFACTS_HOME>/marketplaces/<name>/`, not here. |
| `allowedMarketplaces` | unset | When set, a list of the only sources that may be added or read, as `marketplace list` writes them (`owner/repo/path#ref`, an address, a folder); a GitHub one without `#ref` allows any branch or tag of it. For a computer someone manages: one added before that is not on the list stays listed, with an error, and is not read. `[]` allows none. |
| `templateAttribution` | unset (`true`) | `false`: templates no longer instruct agents to add the Open Artifacts template attribution line and its links inside artifact metadata. `true`, or unset: on. The same switch as **Settings → Types** and the checkbox under **More options** in a template's start form (`open-artifacts config set templateAttribution off` / `on`). |

The [anonymous statistics](statistics.md):

| Key | Default | Means |
| --- | --- | --- |
| `statistics` | unset | `false`: nothing is counted or sent, and the installs of official templates are not read. `true`, or unset: on, once you were told of them. The same switch as **Settings → Statistics** and `open-artifacts statistics on` / `off`. `DO_NOT_TRACK=1` and `OPEN_ARTIFACTS_STATISTICS=off` in the environment turn them off whatever it says. What was counted and sent is in `statistics/` in the home folder, not here. |

The keys you enter ([Where your keys are kept](#where-your-keys-are-kept)):

| Key | Default | Means |
| --- | --- | --- |
| `keyStorage` | unset | `system`: in this computer's own key store. `file`: in `models.json` and `send.json`, which only you can read. Unset: `system` for your own home, `~/.agents/open-artifacts`; `file` for any other (`OPEN_ARTIFACTS_HOME`, an app with a home of its own). `open-artifacts config set keyStorage file` moves the keys back into the files at once, `system` out of them. Yours alone to set: an agent is refused at every [access level](#agent-permissions). |

The home folder also holds `agent-plugins/`, which is not a setting: the plugin folders `open-artifacts agents install`
assembles for the agent apps (laid out as a marketplace, the apps' own commands install from it; for Hermes and Devin,
the folder the app is given, which `agents install` makes and `agents update` replaces; for ZCode, the folder
`agents prepare` makes; for Grok Bot, the ZIP it writes, `agent-plugins/grok-bot/open-artifacts-grok-bot.zip`; for
Doubao Work, the ZIP it writes, `agent-plugins/doubao/open-artifacts-doubao.zip`, and,
for at most 10 minutes between two runs of `agents install doubao`, `agent-plugins/.doubao-sign-in.json`, readable by
you alone, which finishes signing in to Doubao; for Kimi Work, the folder `agent-plugins/kimi` registered in its
Personal plugins, which `agents update` assembles again at the new version), and `agent-plugins/installs.json`, which records only what that command installed or prepared,
under a lock (`installs.json.lock`) while one action writes it. Leave them to the command: see
[Install and upgrade](../plugins/README.md#install-and-upgrade).

Nor is `OPEN_ARTIFACTS_NODE`, an environment variable: a path to the `node` (22.18 or later) the OpenCode plugin starts
the daemon with. OpenCode's executable is built with Bun, so the plugin finds Node.js itself: that variable first, then
`node` on `PATH`, the one your login shell finds, and the usual places
([OpenCode](../plugins/opencode/README.md#how-it-starts-the-daemon)). Set it where OpenCode starts when none of those
has a Node.js new enough.

### The project's file

`<project>/.agents/open-artifacts/settings.json`, beside the project's types (`.agents/artifact-types/`). Commit it, and
everyone who works in the repository gets the same answer. It may set two keys:

| Key | Means |
| --- | --- |
| `artifactsLocation` | `home` or `workspace`, for sessions in this project. |
| `artifactsDir` | Where the project keeps its artifacts: a path relative to the folder the file is in, and inside it (`docs/artifacts`). |

```json
{ "artifactsLocation": "workspace", "artifactsDir": "docs/artifacts" }
```

Every other key in that file is ignored. A repository is something anyone may have written: it does not get to trust
itself, move your Open Artifacts folder, add a site or turn publishing on. `open-artifacts config list` names the keys it
ignored.

A repository set up before 0.23 has the file at `.agents/open-artifact/settings.json`: it is read when there is no
`.agents/open-artifacts/settings.json` beside it, and `config set --project` writes to it, so nothing in your repository
is moved (see [Names from before 0.23](#names-from-before-023)).

Open Artifacts looks for the file from the session's folder upward to the top of the Git checkout, and uses the nearest
one. It does not look above the checkout, nor in a folder with no checkout around it other than the session's own, and
it never takes your own settings file for a project's. (A project's **types** are still looked for in the session's
folder only: see [custom types](custom-types.md).)

### Which wins

Highest first:

1. The call: `folder` (an exact path), then `location`.
2. A confined daemon (`OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1`): the workspace.
3. Your entry for the project (`projects`, `config set --local`).
4. The project's file.
5. Your `artifactsLocation`.
6. The app's default (its harness profile's `policy.artifacts`).
7. `home`.

## `open-artifacts config`

```bash
open-artifacts config                          # what is in effect here, as JSON: each value and who set it
open-artifacts config get artifactsLocation    # one value
open-artifacts config set artifactsLocation home             # in your settings.json
open-artifacts config set artifactsLocation home --local     # yours, for this project only
open-artifacts config set artifactsDir docs/artifacts --project   # in this project's settings file
open-artifacts config unset artifactsLocation [--local | --project]
```

- **Keys:** `artifactsLocation`, `artifactsDir`, `homeWorkspace`, `serverPort`, `agentAccess`, `sharing.enabled`,
  `sharing.defaultSite`, `sharing.autoShare`, `sharing.sync`, `sharing.syncEvery`, the older `share.endpoint` and
  `share.enabled` (written as the `sharing` keys that replaced them), `orca.wakeIdleAgents`, `orca.wakeLine`, `language` (the [pages' language](library.md): `en`, `zh-CN`, `pt-BR` or `ko`), `statistics` (the [anonymous statistics](statistics.md): `on` or `off`), `keyStorage` ([where your keys are kept](#where-your-keys-are-kept): `system` or `file`) and `templateAttribution` (whether templates add Open Artifacts attribution in artifact metadata: `on` or `off`). `--project` and `--local` take the
  first two. The `sharing` keys are about [sharing an artifact to the web](sharing.md#settings), the `orca` keys about
  [waking agents in Orca](#your-file); only your own file has them.
- **When local copies sync:** `sharing.sync` is `auto` (the default) or `manual`, and `sharing.syncEvery` is a number of
  minutes from 5 to 1440, or 0 (the default) for never on a timer. They are about the
  [copy on your computer](connecting-agents.md#when-it-syncs) of an artifact you published.
- **Which project:** the one the current folder is in; `--workspace <dir>` names another. `--harness <name>` makes
  `list` and `get` answer for that app's sessions (`--harness claude-code`).
- `list` gives each value a `source`: `local` (you, for this project), `project` (its file), `user` (you),
  `environment`, `harness` (the app's default) or `default`. `project.ignored` lists the keys of the project's file
  that are not used.
- `set` and `unset` go through the daemon, so it uses the change at once. After editing a file by hand, restart it:
  `open-artifacts daemon restart`.
- Agents can use `list` and `get`. Changing settings requires **Full access**, and `keyStorage` is never theirs to change. Removing the last project setting
  deletes the empty file.

## Agent permissions

In your local library, open **Settings → Access & limits → Agent permissions**. Pick a level, check what it allows,
then choose **Save permissions**. Until you save, agents keep the level they had, and **Cancel** puts the menu back.
It applies to **all agent apps using this library**, including existing sessions. Under **Protected** the page also
names the sites you still let agents publish to one by one ([per-site permission](sharing.md#agent-permissions)), and the
[send targets](#send-targets) you let them send to.
You can also use your own terminal.

```bash
open-artifacts config get agentAccess
open-artifacts config set agentAccess sharing
open-artifacts config set agentAccess protected
```

| `agentAccess` | What you delegate on request |
| --- | --- |
| `protected` (default) | Agents check sharing status and open the Share panel for you, and can search and install templates from the official marketplace (`open-artifacts`) on request, and [keep them up to date](custom-types.md#updates), when allowed by `allowedMarketplaces`. You can still allow live publishing and removal on [individual sites](sharing.md#agent-permissions). They can also put a doc in the drafts of a [WeChat account you connected](send.md#ask-your-agent-to-send-it), and never publish it, and send it to the other [send targets](#send-targets) you let them use one by one. |
| `sharing` | Agents can also share artifacts and folders, create network invitations, change links and automatic updates, publish to connected sites, stop sharing and [send docs](#send-targets) to any service you set up. A link may give its holder access. |
| `full` | Also lets agents use administrative CLI commands, including changing settings, managing sites, trusting projects, installing third-party types and executable plugins, and explicitly publishing live connector rows. Choose this only if you trust every connected agent. |

Only you can change these grants or manage HTTPS sign-ins. Project settings cannot grant access. This choice leaves
your agent app's sandbox, site permissions and the prompts for model and connector access in place. At every level,
`full` included, only you can set up, change or test [model sources](#models-permissions-and-connectors) and
[media sources](#media-sound-pictures-and-video) and [send targets](#send-targets), let agents send to a target, and approve or deny a page's requests to
use a model or make media.
Open Artifacts relies on apps identifying their sessions. Use operating system permissions to restrict access to files and processes.

`config unset agentAccess` restores `protected`. This stops new delegated actions. Existing links, per-site and per-target grants,
automatic updates and published content keep working until you turn them off separately. A plugin may have cached its
instructions. Reconnect it or start a new conversation to refresh them.

## Names from before 0.23

Before 0.23, Open Artifacts was called Open Artifact, and its folders and variables had that name. They still work, so
an install, an older app or plugin and your own files carry on as they were. New things get the new names only.

| Before 0.23 | Now | What happens |
| --- | --- | --- |
| The home `~/.agents/open-artifact` | `~/.agents/open-artifacts` | The first program of 0.23 or later that starts (the daemon, the command line, Desktop, an app's adapter) moves it to the new place and leaves a link at the old one (a junction on Windows), so an older version still finds your library. If another program is moving the folder, startup can briefly retry and pick up the new path. If the move still fails, for example because an older program keeps a file open on Windows, startup uses the old folder and tries again next time. When both folders are there, startup uses the old one and `open-artifacts doctor` explains how to keep one. A home named with `OPEN_ARTIFACTS_HOME` or `--home` is used as it is, unless it names one of these two places. |
| Your Open Artifacts folder `~/OpenArtifact` | `~/OpenArtifacts` | Used while your settings name no `homeWorkspace`, `~/OpenArtifacts` is not there and `~/OpenArtifact` is. Nothing is moved. |
| A project's `.agents/open-artifact/settings.json` | `.agents/open-artifacts/settings.json` | Read when the new file is not there; `config set --project` writes to it. Rename the folder yourself once everyone who works in the repository has 0.23 or later. |
| `.open-artifact-project.json` in a project's folder under the Open Artifacts folder | `.open-artifacts-project.json` | Still says which project the folder holds. A new folder gets the new name. |
| Variables `OPEN_ARTIFACT_*` (`OPEN_ARTIFACT_HOME`, `OPEN_ARTIFACT_PORT`, …) | `OPEN_ARTIFACTS_*` | Each counts under the new name when that one is not set. The programs Open Artifacts starts (the daemon, type servers, the runtime's command line) get both names. |
| The machine policy file `/Library/Application Support/Open Artifact/policy.json`, `/etc/open-artifact/policy.json`, `%ProgramData%\Open Artifact\policy.json` | `Open Artifacts`, `open-artifacts` | Read when the new file is not there ([Runtime and updates](integrating/runtime.md)). |
| A self-hosted site's data `~/.open-artifact-host` | `~/.open-artifacts-host` | Used while `OA_DATA_DIR` is not set and only the old folder is there ([Self-hosting](hosting.md)). |
| The Motion voice-over package in `~/.cache/open-artifact/tts` | `~/.cache/open-artifacts/media/speech-sdk` | No longer read. The Speech SDK [media provider](#media-sound-pictures-and-video) installs the package into the new folder on first use, and uses a copy of the version it needs in `~/.cache/open-artifacts/tts` where it is. |

On macOS and Linux, if you set up the old home as a symbolic link, migration creates a link to the same library at
the new path and keeps your original link.

## Settings on the home page

The home page (`open-artifacts open`, or the daemon's address, `http://127.0.0.1:<port>/`) is the library page, the
same one as Open Artifacts Desktop's home tab, the Open Artifacts page in DeepSeek Harness's sidebar and Antigravity's
Open Artifacts view. Under its title are three tabs: **Artifacts** (the library, with search, filters, the layout and New
at the end of the row), **Templates** (what the marketplaces and your connected sites offer, to install and start from:
see [Templates on the home page](custom-types.md#templates-on-the-home-page)) and **Settings**. The Settings tab shows
the settings in the same place, under the same title and tabs; the sections are listed on the left (a row of pills when
the page is narrow, as in a side panel). The Artifacts tab, or the browser's Back, returns to the library. Below 600
pixels the page has no tabs: the settings button in its bar opens Settings under a bar whose **‹** comes back ([In a
side panel](library.md#in-a-side-panel)).

In the browser, Settings follows the [library's language](library.md): the browser's, or the one you choose in
**Language**. If your browser is set to Portuguese,
open **Configurações** and choose a section such as **Compartilhamento** (Sharing) or **Acesso e limites** (Access & limits).

| Section | What you do there |
| --- | --- |
| **Sharing** | The sites artifacts are shared to (this network, the official site, the ones you added): adding a site, signing in, the default site, automatic sharing, turning a site off, removing one ([Sites](sharing.md#sites)). In Open Artifacts Desktop a site's **…** menu also has **Open site**: a site with live sharing opens in a Desktop tab, another opens its page in your browser ([Sites in Desktop](sharing.md#sites-in-desktop)). |
| **Models** | Your model sources: add, edit, test, make one the default, remove, and where your keys are kept. The model and effort of each agent app's command line ([below](#models-permissions-and-connectors)). Under **Media**, who makes speech, transcripts, pictures, music, sound effects and video for artifacts ([Media](#media-sound-pictures-and-video)). |
| **Send targets** | The places a doc, or the article part of a page, can be sent to, such as a WeChat Official Account, Feishu, Google Docs, your blog or a program of yours: add, edit, test, sign in, remove ([below](#send-targets)). |
| **Access & limits** | [Agent permissions](#agent-permissions) and [Remote access](#open-your-library-over-https) for the local library, then, under **Model use by pages**, **Always allow** and the source it uses, the types you allowed as a whole (each can be taken back), the calls per artifact per hour, the calls per source per day with today's count, the output tokens per answer, and the media limits by the hour and by the day. |
| **Usage** | Text model calls, tokens and media use for each artifact today, this month and in all. Sorting by **Calls** includes both text and media. **Export JSON** and **Export CSV** keep the counts separate. |
| **Types** | Template attribution switch (**Include Open Artifacts template attribution**, remembered for all templates), where types are found, **Install type**, **New type**, turning a type on or off, updating or uninstalling an installed type, trusting a project's types ([Your own types](custom-types.md)). The types on the sites you connected are in **Templates**, which this section links to. |
| **Statistics** | The [anonymous statistics](statistics.md) of this computer (not **Usage**, which is what pages asked of models): the switch, and why they are off when the environment turns them off; what is sent and what never is; what will be sent next and what was sent, word for word; **Clear** empties that record. |
| **Language** | The language of the home page, the toolbar and the editors: **Same as the browser**, English, 简体中文, Português (Brasil) or 한국어 ([which editors have which](library.md)). The page loads again in it. Your content stays as written. Not there while the app that shows the page has [a language of its own](library.md). |
| **About** | The version running, **Check for updates**, the update mode (**Automatic**, **Notify me**, or **Off**), an update or **Restart now** when a newer version is offered or waiting, and the changelog. Clicking the `v…` badge next to the home page title opens the same update controls above the changelog. |

On the daemon's page the address follows the section, `#settings/<section>`: `http://127.0.0.1:<port>/#settings/types`
opens Types, and the browser's Back button returns to the library. `#models`, the address from before, opens Models.
The old address of the home page, `/_open-artifacts/home/`, takes you to `/`.

In Open Artifacts Desktop, **Settings** in the sidebar (or **Settings…**, `⌘,` in the app menu on macOS, `Ctrl+,` in the
**File** menu on Windows) opens the same view in the home tab, with the app's own
sections around these: General, Artifacts, Models, Access & limits, Usage, Types, Service & updates, Advanced. Where
Desktop updates itself (macOS on Apple silicon), there is [one update](#updates-in-desktop) for the app and the service on
this computer. In
DeepSeek Harness the runtime comes with the plugin, so About shows the plugin's update; the runtime is not updated
from there on its own.

### Updates in Desktop

On macOS with Apple silicon, Desktop shows one version and offers one update. It downloads only what changed, and says how
much that is before you start:

- **The service and the built-in types** (the library, the editors, what your agents use): usually a small download. The
  update finishes when the service is next idle, or at once with **Finish Update**. The app stays open; agent work under way
  is cut off, and unsaved changes are asked about first.
- **The app itself**: also a small download, finished with **Restart and Update** or the next time you quit.
- **The whole app**, only when something a small download cannot replace has changed, such as the version of Electron.

Desktop checks after launch and every 6 hours. It brings up a new version at most once a day, so several releases in a day
are one notice; an important update is brought up at once. Settings → Service & updates always shows what there is, and
**Check for Updates** tells you right away. Nothing is downloaded until you choose **Download Update**, unless you turn on
**Automatically download updates**.

While an update waits to be finished, a newer one is still found and can be downloaded too, so you finish only once. After
the whole app was downloaded, the next check is made once it is installed.

Other apps on this computer use the same service, and may update it first. Desktop then offers only its own part.
**Update the service on its own** is on by default. When it is off, neither Desktop nor the other apps update the service by
itself, and each update of Desktop is the whole app.

On Windows, Linux and Intel Macs the app has no updates of its own: install a new version from the
[releases](https://github.com/openartifactsai/open-artifacts/releases). The service is updated from the library's home page. A
version of it that needs a newer app is not offered until that app is installed; Settings → Service & updates says so.

**Agent plugins** is not a section of Settings but a page of its own, opened from its row in the sidebar (at the bottom, above Settings,
with a dot while something there can be updated) or **Agent Plugins…** (in the app menu on macOS, the **File** menu on
Windows). It lists the agent apps found
on this computer with the version of the Open Artifacts plugin in each, and installs, updates or removes it with one
click, through each app's own command line where it has one; ZCode, which installs plugins only in its own app, gets
the steps instead ([the same as `open-artifacts agents`](../plugins/README.md#install-and-upgrade)). Doubao Work's
plugin is uploaded with Doubao's developer command line (`dbx`) when it is found: the first time, the row shows the
sign-in code with **Open the Sign-in Page**, and once you approve there you press **Install** (or **Update**) again.
Its **Steps** (in the row's **⋯** menu when **Install** or **Update** is the row's button, or once the plugin is up to
date: the row then has no button, as for the other apps) have **Download the ZIP**, which saves the plugin ZIP to your Downloads folder as
`open-artifacts-doubao-<version>.zip` and shows it, and **Copy the Prompt**, a message in this app's language to paste
into a 「本地电脑」 task so Doubao's agent installs it itself. For manual installation, upload the ZIP directly. On first use the launcher downloads the runtime if no compatible version is installed. Grok Bot has one
button, **Install or Update**: it writes the ZIP and opens Grok Bot with a message for your primary Bot. Confirm it, press Send
and approve copying one file, and the Bot saves the skill. The page cannot see what comes of it, so the row's status is
always **Status unknown**. The ⋯ menu has **How to Uninstall** (you delete the skill in Grok Bot) and **Steps**, with the same message
to copy and the ZIP to attach instead when the Bot cannot copy it: it copies from your home folder only. Kimi Work's **Install** and **Update** register the plugin
in Kimi Work's Personal plugins with the command line inside the app; the row's note then says what to click in Kimi
Work (**Plugins**, the **Personal** tab: install it, or **Update**) until Kimi Work runs that version, and there is no
**Uninstall**: remove it in Kimi Work. MiniMax Code's **Install**, **Update** and **Uninstall** copy the plugin
folder into its plugins folder, or remove it, as for Cursor; the row's note says when another folder there holds Open
Artifacts too, which MiniMax Code would not load beside it. Trae's copy the plugin folder and add its three hooks to
`~/.trae/hooks.json`, or remove both, leaving your own hooks; the row's note says when the hooks are missing
(**Repair** adds them) or when Trae has another copy.

For the [Gemini app](../plugins/gemini/README.md), open Gemini once before installing. **Install** adds the
launcher under `gemini/open-artifacts/` in the Open Artifacts home and registers the local MCP connector after
you choose **Allow Full Access** for file and network access. Desktop checks both parts. If a previous install left the launcher
without a connector, click **Repair**. **Update** keeps the same command. **⋯ → Uninstall** removes the launcher
and the connector that uses its exact command, leaving other commands alone. Quit and reopen Gemini after a change
and check **Customize → Connectors → Custom apps**.

Orca installs its plugin itself. If it’s closed, **Install**, **Update** and **Uninstall** open it in the
background first. When Orca asks you
to approve what the plugin may do, the page asks with what it may do and **Approve** goes on. Under **Skill for other agents** it
lists every global skills folder (installed or not) and every project with a copy of the skill, each with its version
and Install, Update or Uninstall; **Add Projects…** puts a whole copy into several projects at once (in `.agents/skills`
by default, with a link to it from `.claude/skills` and any other folder you check or add), and **Update All** brings
every older copy to this version. **MCP server** gives the entry to paste into an MCP client, in its format. Each row's
state is a badge (Not installed, Up to date, Update available…); **Update all**, at the top of the list, updates every
older plugin in one go (beside it, how many and to which version; it is off when all are up to date, and leaves a move
to the new name to that app's own button); while an action runs the row says so ("Installing…"),
and how it went, done or the error with the step that failed, shows under that row. Each row runs on its own: while one
installs, you can install or update the others. **Re-detect** becomes available once the list has refreshed for all
completed actions. Use it after changing a plugin outside Desktop to see the new version.

On a [site](hosting.md), the home page uses the site's name. Sign in to see **Settings**. The sections depend on
the site and your role.

- **Types** lists the types published to the site that you can see, each with a link to its page. With
  [one domain for both](hosting.md#one-domain-for-both), only site admins see this section. It shows a read-only
  list of the built-in types the site can open, with their names and IDs. The
  [site's MCP server](connecting-agents.md#remote-mcp) lists the types an agent can use.
- **Models**, **Access & limits** and **Usage** apply when the site lets viewers use their own model keys in this browser.
- [**Default folder**](library.md#folders-on-a-site) sets where new artifacts go.
- **Language** shows the site's pages and editors in the language you choose, remembered by this browser.
- [**Member sessions**](hosting.md#member-sessions) lets a site admin sign a member out on all devices.
- **Trash** lets you restore an artifact. Its owner can also delete it forever.

The older addresses `/#types`, `/#models` and `/#trash` open the corresponding sections when available.

## Models, permissions and connectors

A page can ask a model to write (`use("sample")`), and so can a built-in editor (Sheets). You choose which **model
source** answers: one of your own API keys (OpenAI-, Anthropic- or Gemini-compatible endpoints, a proxy, or a model on
your network), or an **agent app** on this computer that can answer for pages (see
[plugins](../plugins/README.md)). A page can also call tools of your connectors (`use("mcp")`). Nothing here is ever
in an artifact's folder, so an export or a copy carries none of it.

| File (in `~/.agents/open-artifacts/`, or `$OPEN_ARTIFACTS_HOME`) | Holds | Changed in |
| --- | --- | --- |
| `models.json` (`$OPEN_ARTIFACTS_MODELS` names another path) | Your key sources (with each one's effort), the default one, the limits, the model and effort you chose for each agent app's command line (`harness`), and your media sources (`media`, [below](#media-sound-pictures-and-video)). Written with mode `0600`. Your keys are in this computer's key store, and here is what stands for each ([below](#where-your-keys-are-kept)); a key may be written `${ENV_VAR}` to read it from the environment. No route ever answers a key: lists show its last four characters. | **Settings → Models** on the home page; the consent dialog's **Add a model source…** |
| `grants.json` | What you allowed: one artifact, every artifact of a type, or every artifact (**Always allow**); a page refused with **Not this page**; each artifact's connector permissions; and the devices (camera, microphone, …) you allowed or declined for a page. A deleted artifact's entries go with it. | The dialog a page's first call opens; the page's **AI models** and **Permissions** panels; **Settings → Access & limits** |
| `usage/models.jsonl` | One line per model call: when, which artifact, source, model, tokens (exact, estimated or not reported), web searches, duration, result. A media call's line has its `kind` and `units` instead of tokens. Never the prompt or the answer, and never a key. A call you refused is kept too, as "not allowed", and counts toward no total; refusals of one artifact with the same code in the same minute are one line with a count (×N in the panel). Lines older than 400 days are folded into one total per artifact, and past 50,000 lines the oldest days are folded into one total per day, so the file stays small and the totals stay right. | Nothing: a record (shown in **Settings → Usage**) |
| `connectors.json` (`$OPEN_ARTIFACTS_CONNECTORS` names another path) | Your connectors: the MCP servers pages and Data dashboards may call. | By hand ([Data](types/data.md)) |
| `connector-usage.json` | Each artifact's calls per connector and tool: counts, failures, the last call. Never arguments or results. | Nothing: a record |

The limits in `models.json`, both in **Settings → Access & limits**:

| Key | Default | Means |
| --- | --- | --- |
| `limits.perArtifactPerHour` | `60` | Calls that reach a model, per artifact, per hour; `0` for no hourly limit. One more is refused `rate_limited`. |
| `limits.perSourcePerDay` | `500` | Calls that reach one source with a key of yours, over all artifacts, per day of this computer's calendar; `0` for no daily limit. One more is refused `rate_limited` before it goes to the source. |
| `limits.maxOutputTokens` | `16000` | The output cap of each answer. |

The daily limit bounds what a page, or a program that calls the daemon, can spend with your key in a day. It counts from
the usage records, so a restart does not start it again, and it is kept when several calls run at once. A question whose
answer took several rounds of a page's tools is one call. Agent apps answering under their own subscription, sources
without a key, and **Test** are not counted. **Settings → Access & limits** shows today's count of each source, with a
warning from 80% of the limit and when it is used up. It does not bound what a key taken from this computer can spend
elsewhere: only the spending limit at the provider does.

Choosing a source's model and effort, in **Settings → Models**:

- A key source: its **Default**, **Quick** and **Complex** models (once **Fetch models** has listed them, a searchable
  list; else typed), and its **Effort** (`low`, `medium` or `high`, kept as the source's `effort`).
- An agent app: **Change** beside it opens the same pickers for its command line, filled from the models the app
  itself lists (Cursor, GitHub Copilot, Codex; read once, kept a day, **Refresh the list** reads it again) or the names
  it suggests (Claude Code), and its **Effort** of the levels it takes (up to `xhigh` and `max`). A model the list does
  not have yet can be typed. Each field left at **The app’s default** passes nothing, so the app's own default answers.
  Kept as `harness.<app>`: `{"models": {"default": "claude-sonnet-5.5"}, "effort": "xhigh"}`; **Use the app’s
  defaults** forgets it. It applies while the app answers by its command line; an app that answers through its adapter
  or MCP connection uses the model of its own session, and the editor says so.
- Your effort answers when a page names none; a page's own `effort` wins. A level the source does not take is not
  passed. The page's **AI models** panel shows the app's current choice.
- The consent dialog offers the same choice for the source it has selected: its **Default model** (searchable) and its
  **Effort**, under the list of sources. A change is kept on that source when you allow the page (so the source's
  other pages use it too); **Don’t allow** keeps nothing. An app answering through its adapter or MCP connection has
  nothing to choose there.

### Web search

A page that declares it may let the model search the web while it answers (`sample` with `webSearch: true`).

- Only your own API key at the provider's own address can search, for OpenAI (`https://api.openai.com/v1`) and
  Anthropic (`https://api.anthropic.com`). A Gemini key, a compatible endpoint or proxy, and an agent app cannot. The
  model then answers from what it knows, and no search is sent.
- **It costs more.** The provider charges your key for the searches, on top of the tokens. One call makes at most 5, and
  nothing here repeats a search that failed. `limits.perArtifactPerHour` and `limits.perSourcePerDay` count calls, not
  searches: a page at its limit can have made five times as many searches. The provider's own spending limit is what
  bounds the bill.
- **The words searched for leave the provider** for an outside search service, and the model takes them from what the page
  sends. Do not type private things into a page that searches.
- The dialog says that the page can have the web searched. A page you allowed before it declared this, by itself, by its
  type or with **Always allow**, asks once more.
- **Settings → Usage**, the **AI models** panel and the CSV (`today_searches`, `month_searches`, `total_searches`, at the
  end of each row) show the searches the provider counted, once a page has made any.
- Pages on a site and the built-in editors never search.

### Allowing and taking back

- A page's first call opens a dialog in the Open Artifacts window: pick a source, then **Allow this page**, **Allow all
  <type> artifacts** or **Always allow, don’t ask again**. **Don’t allow** refuses it. A page allowed by its type or by
  **Always allow** runs without a dialog, and the window says so under its bar, with **Manage** and **Not this page**.
- The window's **AI** mark opens the page's **AI models** panel (**AI models and connectors** once the page has
  connectors): the source, today's, this month's and all calls and tokens, the calls this hour against the limit, the
  recent calls, **Change source** (for this page only), **Model and effort** of the source in use (its default model,
  searchable, and its effort: each change is kept on the source at once, so its other pages use it from their next
  call), **Stop allowing this page** (or its type, or **Always allow**), and, for connectors, **Stop allowing** each
  one.
- A connector is allowed per artifact only, never per type or for every artifact. A tool the connector marks
  read-only then runs; any other call asks you each time with its arguments (**Allow once**, **Always allow this
  tool**, **Allow all declared tools**).
- A source an agent app answers by its command line run read-only (Codex, Cursor: the program can still read files
  while it writes) can be allowed for one artifact at a time only, and is never picked first while another source can
  answer. One answered by MCP sampling is allowed for the client that answered; another client answering for the same
  app asks you again.
- Editing a key source keeps its saved key only while its kind and its endpoint's origin stay the same; changing
  either asks for the key again. A source never follows a redirect (the message asks for the final address), and a
  key the endpoint refuses is said in fixed words: no message carries the key or a piece of it.
- An agent cannot allow anything for you: the routes that change sources, limits and permissions refuse a request
  from inside an agent's session, and an agent does not edit these files for you.

`open-artifacts doctor --harness <name>` has a `harness-generate` check (**Model source**): whether that app can answer
pages' model calls now, and by which way (its adapter, its MCP client, or its command line). It never runs a model.

**On a site** (a self-hosted Open Artifacts), a page's model calls use your own key too, but it is kept in your browser,
for your account on that site, and your browser calls the endpoint directly: it never reaches the site's server (the
endpoint must allow calls from the site, CORS). **This tab only, don’t save** keeps it in the tab's memory instead.
Your permissions and usage are kept in the browser too, and signing out forgets that account's keys first. Allowing
a page for its type or every artifact is offered only on artifacts you own on that site. The site's
operator can turn this off or limit the endpoints ([hosting](hosting.md)). Connectors are not available to pages on a site.

### Where your keys are kept

The keys you enter for model sources, media sources and send targets stay on this computer, in its own key store:

| On | A key is kept |
| --- | --- |
| macOS | in your login keychain, as an item named **Open Artifacts** |
| Linux with a desktop | in the keyring (Secret Service: GNOME Keyring, KWallet), through `secret-tool` (Debian and Ubuntu: `libsecret-tools`) |
| Windows | in the file, encrypted for your Windows account (DPAPI) |

`models.json` and `send.json` then have a reference in its place: `oskey:…#wxyz`, or `dpapi:…#wxyz` with the
encrypted key. The four characters at the end are the key's last four (only of a key of 12 or more), for the lists. A key
written `${ENV_VAR}` stays as you wrote it.

- **Keys from before** are moved when the daemon starts: each is put in the store, read back and compared, and only
  then replaced in the file. If anything fails, the file stays as it is. `<home>/logs/daemon.log` gets one line, without a key.
- **No key store** (over SSH, a server without a desktop, CI), a locked one, or one that does not answer: the key goes
  into the file with mode `0600`, as in 0.41.0 and older. **Settings → Models** (**Where keys are kept**) and
  `open-artifacts doctor` say so and why.
- **A key the store does not give back** fails its source and asks you to enter it again. This version never sends
  the reference itself to a provider.
- Removing a source or target, or entering another key, takes the old one out of the store. `<home>/key-store.json` lists
  the items that are this home's, without a key.
- The references mean nothing on another computer. After copying the folder there, or restoring an old `models.json`,
  enter the keys again.
- To keep keys in the files: `open-artifacts config set keyStorage file`.

**What it protects, and what it does not.** Your keys are no longer in a file that a backup, a synced folder, a support
bundle or a program collecting configuration files takes along. That raises the bar, and no more: a program that runs as
you can ask the key store as Open Artifacts does. So also:

- Give Open Artifacts **a key made only for it, with a spending limit set at the provider**. The limit holds wherever the
  key is used, and you can revoke that key without touching anything else.
- Keep the daily limit near what you use.
- If you installed something you do not trust, revoke the key at the provider. Removing it here is not enough.

**What stays in a file** only you can read (`0600`): the sign-ins at Feishu and Google (`send-tokens.json`), the sign-ins
at sites, and the daemon's own token (`daemon.json`).

**An older version cannot use these keys.** The apps on this computer share one daemon, started from the newest runtime
any of them has, so an app that carries an older one normally uses the newer. An older one does run when you pinned it
(`open-artifacts runtime pin`), or when the newer cannot start here. It takes the reference for the key and sends that:
the provider answers that the key is refused. When it saves a change to the model or media settings, it also
drops the daily limits, which are then the defaults again. So before you go back to 0.41.0 or older:

```bash
open-artifacts config set keyStorage file    # with the newer version: the keys are in the files again
```

If you went back already, return to the newer version and run it, or enter the keys again.

**No server keeps your keys.** That is a [lasting rule](../AGENTS.md#security-rules-that-stay) of the project: no site,
the official one included, takes, stores or answers them. On a site a key stays in your browser (above).

### Media: sound, pictures and video

Some artifacts need media that Open Artifacts does not make itself: a voice-over for a Motion film, a transcript of a
recording, a picture for a deck, a doc, a design or a board. An agent asks for it with the artifact's `media` action,
and you choose who makes each kind: a **media source**. The files it makes are kept in the artifact as uploads; the
source and its key stay out of it.

| Kind | Makes | Built-in types that use it most |
| --- | --- | --- |
| Speech (`speech`) | One audio clip per line of text, with each word's times when the source gives them | Motion |
| Transcription (`transcript`) | The text of a recording, in timed segments | Motion; any type, to turn a recording or a video into its content |
| Image generation (`image`) | Pictures from a prompt, or a change to a picture given as a reference | Slides, Docs, Design, Whiteboard |
| Music (`music`) | A piece of music from a prompt, of a length you ask for, instrumental when asked | Motion (a bed under the film), Page |
| Sound effects (`sfx`) | A short sound from a prompt (a door, rain, a crowd), a seamless loop where the source makes one | Motion (on a cue), Page |
| Video generation (`video`) | A short clip from a prompt, starting on a picture you give where the source can | Motion (footage), Slides, Docs, Page |

A video takes minutes and costs more than the rest: the agent's call answers at once as a task and its result comes
later, a run may take up to 30 minutes (10 for the other kinds; a tool of a connector is also waited for at most 10
minutes a call, 2 for one an agent app lends, below), and each artifact makes at most 4 video calls an hour
and 10 of music unless you set another limit (30 for the other kinds).

Any artifact on this computer can ask for any kind. Whenever an agent gets a type's instructions (it creates an
artifact, takes one over, or reads a type), they start with a short section that says which kinds a source makes now,
and what each can do, so the agent knows before it writes. A tool the agent's app has built in comes first (Codex makes
pictures itself, for example, at no extra cost to you), and your source does what that tool cannot (reference
pictures, a chosen voice, word timings), unless you want a kind always from your source (**First**, below). With
neither, the agent uses another tool of its own if it has one, or does without (a film shows its words on screen; the
other types draw the picture or go without it). A type that runs on another
computer gets none of this: media is made on this computer only.

A source is one of these:

- **A provider** of the providers package: `openai` (speech, transcripts and pictures, from OpenAI or a server with
  the same API at the address you give), `elevenlabs` (speech with word times, transcripts, music and sound effects),
  `gemini` (pictures, music with Lyria, and video with Gemini Omni Flash), `ark` (video with Seedance, from Volcengine
  Ark) or `speech-sdk` (speech from many more vendors through the Speech SDK library). OpenAI makes no music, sound
  effects or video: its video API is shut down. Open Artifacts Desktop carries the
  package; a command-line install downloads it from the npm registry the first time a provider source runs, and
  `open-artifacts media install` downloads it now ([where it comes from](integrating/media.md#the-built-in-source-the-providers-package)).
- **Your own program**: a model on this computer, your company's service, anything that answers the media command
  protocol ([Writing a media command source](integrating/media.md)).
- **An agent app** whose adapter makes media with the app's own models and quota (`harness:<name>`,
  [media from your app](integrating/media-adapter.md)). It is listed among the sources of the kinds it makes while it
  is connected, and greyed out, with the reason, when it is not. You do not add or remove it: it comes with the app.
- **A tool of a connector**: one tool of an MCP server in your `connectors.json`, or one an agent app lends
  (`host:<name>`), such as ElevenLabs' `text_to_speech`, `text_to_sound_effects` or `compose_music`, or MiniMax's
  `text_to_image` or `generate_video`. A mapping says which of the request's values go in which of the tool's
  arguments and where its files come back; one ships for some official servers' tools, and you may write your own
  ([A tool of a connector](integrating/media.md#a-tool-of-a-connector)). Binding it is your consent: Open Artifacts
  calls that tool, and only that one (and the tools its mapping names for voices, or to ask how a long job is going:
  MiniMax's video is asked after with `query_video_generation` until it is ready, within the 30 minutes a video may
  take), for media, without asking each time; a page still asks you first, as for any source. Several sound effects
  or pieces of music from a tool that makes one at a time are several calls, one clip failing without the others.
  Each call can take up to 10 minutes, even if the HTTP server sends nothing while it works. A server an agent app
  lends has a 2-minute limit. Settings, `media add` and the doctor say so when a lent server would make music or a
  video in one call, and a call that runs out says which limit ended it and that the service may have charged for
  it anyway. The connector keeps its own key. When the connector is missing or turned off, or no app that lends it is connected, the
  source is greyed out with the reason and a call says it.

Who makes a call, in this order: the source chosen for that artifact (its page's AI models panel), the agent app whose
session made the artifact when that app makes the kind (its own models and quota, at no extra cost to you), then the
source of the kind here. A kind whose **First** is **Always this source** has the source here before the app. Another
app's quota is never used unless you choose that app. An app you chose that is not connected fails the call with the
reason; no other source steps in.

In **Settings → Models** on the home page, the **Media** group has a row for each kind: **Speech**,
**Transcription**, **Image generation**, **Music**, **Sound effects** and **Video generation**. Each row shows the source that makes that kind now, with "Sends what it is
given to …" or "Runs on this computer", or **Not set up**; a warning when the source takes its key from a variable that
is not set; and "Used by …", the types whose `artifact-type.json` names the kind. In a row you:

- choose the source of the kind in its list, or **None**;
- choose what comes **First**: **The agent app's own tool** (the default: an app with a tool of its own for the kind
  uses it, and this source for what it cannot do) or **Always this source** (every file of the kind from here, the
  agent's own tool and its app's adapter set aside). Only you change it: an agent's session is refused;
- **Test** it: one short real call, which the service may charge for. A speech source says a sentence and the page
  plays it, an image source draws a simple draft picture and the page shows it, a transcription source transcribes a
  second of silence and the page shows what it heard, a music source makes a few seconds of piano and a sound-effect
  source a soft click, both played. A video source is asked only what it can do: a test clip would take minutes and
  cost money, so the first real call is its test. Nothing is kept and no usage is counted;
- **Add** a source, in two steps. First **A provider** or **My own program**, and what it makes. Then its name, its key
  (**Use the environment variable**, which keeps only `${NAME}`, or **Paste a key**; your own program may have none),
  an optional **Address** for a proxy or a compatible server, the model for each kind and, for speech, the voice
  (**Load voices** lists the account's), and whether to make it the source of each kind now. Before saving, a source
  that makes several kinds has a Test for each (**Test speech**, **Test images**). Changing a model or voice
  clears that kind's preview. The first source of a kind becomes its default. If this computer lacks the providers
  package, select **Download providers** to install it.
- **A tool of a connector**, the third choice of the first step: pick the connector (`connectors.json`'s, or one an
  app lends now) and one of its tools; a tool with a shipped mapping takes it, and the kinds it makes (each mapping is
  listed with them, such as **ElevenLabs (MCP) · Sound effects**, and one that waits on a second tool says so); another
  takes a mapping of your own, typed as JSON. For a tool without parameters, use `"args": {}` for that kind.
  The wizard keeps only the checked kinds the mapping supports.
  Switching back to a shipped mapping clears the custom arguments. The connector keeps the key and address.
  In the second step, choose a name and the model and voice to pass to the tool. Use **Load voices** when the
  mapping specifies a tool for listing voices. Listing the tools starts the connectors.
- take a suggestion: when a kind has no source and a variable that usually holds a provider's key is set
  (`OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `GEMINI_API_KEY`, …), the row asks whether to use that provider. The key is
  not used until you click **Use it**.

For Doubao Seedream pictures, choose `openai` for the compatible API, select only **Image generation**, set **Address** to
`https://ark.cn-beijing.volces.com/api/v3` and enter the model ID from Ark, for example `doubao-seedream-5-0-flash-260915`.
Seedream 5.0 Flash, 5.0 Pro and 5.5 support 16:9 and 9:16 here. The file's details keep the model ID and the requested aspect ratio.

Below, **Media sources** lists every source you saved, with **Edit** and **Remove** (an agent app is not listed there). Removing one leaves the kinds it
made with no source until you choose another. On a site both groups are your browser's, with **Forget** in place of
**Remove**: see [Media on a site](#media-on-a-site).

#### Media a page or an editor makes

A page that declares `media`, and an editor that asks for it, can make speech, transcripts, pictures, music, sound
effects and video itself, while
you use it (an agent's calls never ask). The first call of each kind opens a dialog in the Open Artifacts window: it
names the artifact, the kind, the source that will make it, and whether that source sends what it is given off this
computer. **Allow this page** permits that kind with that source. **Don’t allow** blocks all media requests from the
page until you let it ask again in **AI models**.
Only the artifact's owner is asked, and a guest's view has no media. On a site, see
[Media on a site](#media-on-a-site).

Open **AI models** from the artifact title menu or the **AI** mark. An artifact that has only used media shows
**AI · Media** with today's media call count in the bar. Text model usage and tokens are counted separately.
The **Speech, transcripts, pictures, music, sound and video** section shows each kind's calls, characters, seconds
and pictures. Audio durations show up to two decimal places. Narrow screens show all-time totals.
The panel also has two controls for each kind.

- the source for this artifact only (the agent's calls included): **Default (<source>)**, or one of your sources, an
  agent app (`harness:<name>`) among them; one that cannot answer now is greyed out. Picking another source asks the
  page again on its next call of that kind;
- whether the page may use it: "The page may use it (<source>)", "The page asks first", or "Not allowed", with **Take
  back**, after which the page asks again.

What you allowed is kept in `grants.json` under the artifact (`media.allow`, by kind, with the source it was allowed
for, and `media.denied`); how each file was made (its kind, source, model, who asked and the request's replayable parts,
never a key) is kept with the artifact, in `_blobs/media-provenance.json`. It also says who made it: one of your
sources, or the agent's app with a tool of its own. An editor's **Regenerate image…** or **Record this line** uses
that: your source makes it again directly, and what the agent's app made goes back to the agent.

The same from the command line:

```text
open-artifacts media [list] [--json]                  who makes speech, transcripts, pictures, music, sound effects and video
open-artifacts media add <name> --provider <p> [--kinds speech,transcript,image] [--key-env NAME | --key-stdin]
                     [--base-url URL] [--model M] [--voice V] [--label L] [--default]   a source of the providers package
open-artifacts media add <name> --kinds <kinds> [--key-env NAME | --key-stdin] [--label L] [--default] -- <program> [args…]
                                                      a source that runs your own program
open-artifacts media add <name> --server <connector> --tool <tool> [--kinds <kinds>] [--preset P | --map-file F] [--label L] [--default]
                                                      a source that calls one tool of a connector (or host:<name>)
open-artifacts media tools [<connector>] [--json]     the connectors' tools a source can bind, and the shipped mappings
open-artifacts media use <kind> <name>|harness:<app>|none   the source of a kind (speech, transcript, image, music, sfx, video)
open-artifacts media prefer <kind> app|source         the agent app's own tool first (the default), or always your source
open-artifacts media remove <name> | limit <kind> <n> [--daily] | install
open-artifacts media test <name> [--kind <kind>] [--text <words>] [--out <file>]   one short real call
```

```bash
open-artifacts media add sounds --provider elevenlabs --kinds music,sfx --key-env ELEVENLABS_API_KEY
open-artifacts media add clips --provider gemini --kinds video --key-env GEMINI_API_KEY
open-artifacts media limit video 2                    # 2 video calls per artifact per hour
open-artifacts media add eleven --provider elevenlabs --key-env ELEVENLABS_API_KEY   # speech and transcripts
open-artifacts media add pictures --provider openai --kinds image --key-env OPENAI_API_KEY
open-artifacts media add openai-voice --provider openai --kinds speech --key-env OPENAI_API_KEY
open-artifacts media use speech openai-voice          # OpenAI's voices from now on, not ElevenLabs'
open-artifacts media test eleven --kind speech --out ~/test.mp3
open-artifacts media limit image 10                   # 10 image calls per artifact per hour
open-artifacts media limit image 50 --daily           # 50 image calls a day to each source with a key, over all artifacts
open-artifacts media prefer image source              # every picture from your source, not the agent app's own tool
open-artifacts media tools                            # the connectors and their tools
open-artifacts media add eleven-mcp --server elevenlabs --tool text_to_speech   # the shipped mapping, picked by the tool's name
```

- A key is never on the command line. `--key-env NAME` keeps `${NAME}`, and the daemon reads the variable when the
  source runs, so set it where the daemon starts. `--key-stdin` reads the key from standard input and keeps it
  [where your keys are kept](#where-your-keys-are-kept).
- Without `--kinds`, a provider's source makes every kind the provider makes (the providers package has to be on this
  computer to say which). `--model` sets the model of each kind the source makes, `--voice` the speech voice, and
  `--default` makes it the source of its kinds now.
- `media add --server … --tool …` takes the shipped mapping for a tool of that name when there is one (`--preset`
  chooses among several), or yours with `--map-file`; without `--kinds`, the kinds the mapping makes. It takes no key.
  `media tools` lists the shipped mappings with their tools and kinds (and the tool one asks until a job is done), and
  `open-artifacts doctor` names that tool too.
- `media test` prints whether it worked, the model, the seconds and the text; `--out` writes the clip or the picture
  to a file.
- `media list` (or `media --json`) shows what Settings shows: who makes each kind, the sources, suggestions, and where
  the providers package is. Everything else is yours: inside an agent's session it is refused, and so are the daemon's
  routes for it, whatever the [agent permissions](#agent-permissions).

In `models.json`:

```json
{
  "media": {
    "sources": {
      "eleven": { "provider": "elevenlabs", "kinds": ["speech", "transcript"], "apiKey": "${ELEVENLABS_API_KEY}", "speech": { "voice": "<voice id>" } },
      "pictures": { "provider": "openai", "kinds": ["image"], "apiKey": "${OPENAI_API_KEY}", "image": { "model": "gpt-image-2.6-sunburst", "models": { "draft": "gpt-image-2.6-flare" } } },
      "mine": { "command": ["node", "/path/to/my-source.mjs"], "kinds": ["speech"], "timeoutMs": 120000 },
      "minimax-pictures": { "tool": { "server": "minimax", "name": "text_to_image" }, "preset": "minimax-image", "kinds": ["image"] }
    },
    "default": { "speech": "eleven", "transcript": "eleven", "image": "pictures" },
    "limits": { "image": 10 },
    "dailyLimits": { "image": 50 },
    "prefer": { "image": "source" }
  }
}
```

| Key | Means |
| --- | --- |
| `sources.<name>` | A source, by a name of letters, digits, `.`, `-` and `_` (up to 64). Usage records say this name. |
| `provider` or `command` | One of the two (or `tool`, below): a provider of the package, or your program and its arguments (a list, never run through a shell; `~`, or a program or argument that starts with `~/`, is your home folder). |
| `kinds` | The kinds it makes. |
| `tool` | Instead of `provider` or `command`: `{server, name}`, the connector (its name in `connectors.json`, or `host:<name>`) and the tool. With `preset` (a shipped mapping's name), `map` (your own, by kind) or both (yours laid over the shipped one). No `apiKey` or `baseUrl`: the connector has its own. |
| `apiKey` | What stands for the key in [the key store](#where-your-keys-are-kept), the key itself, or `${ENV_VAR}`. The source gets it in the variable `OPEN_ARTIFACTS_MEDIA_KEY`, never on its command line. |
| `baseUrl` | Another address for the vendor's service (a proxy, a compatible server). |
| `label` | What lists show. Left out: the provider's name, or the source's own name for a program of yours. |
| `timeoutMs` | How long one run may take: 1,000 to 1,800,000 ms; left out, 10 minutes (30 for a video). No kind runs longer than its own limit. A tool of a connector: each of its calls is also waited for at most 10 minutes, 2 for a `host:` server. |
| `speech`, `transcript`, `image`, `music`, `sfx`, `video` | That kind's settings: `model`; `models: {draft?, standard?, high?}` (an image request's `quality` picks one, and `standard` falls back to `model`); `voice` (speech); anything else the source reads. |
| `options` | Anything else the source reads. |
| `default.<kind>` | The source of each kind. A kind without one has no source, and the agent does without. |
| `prefer.<kind>` | `source`: every file of the kind from your source, before the agent app's own tool and its adapter. Left out (`app`): the agent app's own tool first. |
| `limits.<kind>` | Calls per artifact per hour: when left out, `30` (music `10`, video `4`), `0` for no hourly cap. At most 2 calls of one artifact and kind run at once and 4 wait; one more is refused `rate_limited`. |
| `dailyLimits.<kind>` | Calls that go to one source with a key of yours, over all artifacts, per day: when left out, ten times the kind's hourly limit, `0` for no daily cap. One more is refused `rate_limited` before it goes to the source. An agent app's own source and one without a key are not counted. Both limits are in **Settings → Access & limits** (**Media limits**), with today's count. |

The file's rules are the same as for model sources: mode `0600`, keys in the key store, a key may be written `${ENV_VAR}`, and no route
answers a key (lists show its last four characters, or the variable's name and whether it is set). An edit that
leaves out the key, `options` or `timeoutMs` keeps them, but a source whose provider, address or command changes keeps
no saved key: give it again.

Each media call is one line in `usage/models.jsonl`, with its `kind` and its `units`: `chars` (characters said),
`seconds` (of audio or video made, or audio heard), `images` (pictures made) and, for video, `pixels` (each clip's
width times its height, summed). Never the text, the audio, the prompt or the key. They count in totals of their own
(**Settings → Usage**, under each artifact's model calls; the usage summary's `media`: calls, characters, seconds,
pictures and pixels per kind, today, this month and in all), never in the model calls'. A test is
not counted.

The CSV keeps the text model columns first. For each media kind used by any listed artifact it adds columns
for today, this month and all time, such as `today_media_speech_chars`, `month_media_music_seconds` and
`total_media_image_images`. Each row has zeros for unused kinds. Libraries with no media calls keep the original columns.

How an agent uses a source, and what it does without one, is in the
[agent guide](agent-guide.md#sound-pictures-and-video-media).

#### Media on a site

On a site (a self-hosted Open Artifacts), a page's or an editor's media is made for the artifact's owner and its
editors, in their own browser. Anyone else's call is refused. In **Settings → Models** on the site's home page, the
**Media** group has a row per kind; **Add** there takes a provider, its address and a key. The key is kept in your
browser for that site and account, as a model key is there: **This tab only**, **Forget**, and signing out forgets it
first. Your browser calls the provider itself, so the site never sees the key. What a web page cannot use is shown as
not available, with why: the Speech SDK, OpenAI's own speech models (an address that answers `/audio/speech` works),
your own program and a connector's tool. Music and sound effects are made there too, from ElevenLabs (both) or Gemini
(music); each clip is the artifact's upload, its seconds read from the file itself. Video is not made on a site: a clip
takes minutes, a browser tab closed meanwhile would lose a clip already paid for, and the site keeps no task running
that long. Its row says so, with nothing to add, and a call is refused (`unsupported`): have the artifact's agent make
the clip on a computer, and an artifact published with Link brings it to the site when it syncs. When the site has a
source of its own (a host plugin), the row of each kind it makes names it:
it makes those kinds without your key, comes first for them, and the site's hourly limits apply. The dialog, the
limits and the usage are as on this computer, kept per browser and account (**Settings → Usage**): each kind's hourly
limit is 10 for music, 4 for video and 30 for the others unless you set one, and each source with a key has its
[daily limit](#media-sound-pictures-and-video) there too. The site's
operator can turn your keys off or limit the addresses ([hosting](hosting.md#pages-and-editors-that-make-media)).

### Send targets

A **send target** is a place a doc goes to from its page: the drafts of a WeChat Official Account, Feishu or Lark, Google
Docs, a blog or website, or a program of your own. [Sending a doc](send.md) has the steps for each service. You set them up
in **Settings → Send targets**, or in a terminal:

```bash
open-artifacts send targets                              # what is set up; --json for a program
open-artifacts send targets add mp --provider wechat --set appId=wx… --secret-env WECHAT_APP_SECRET
open-artifacts send targets add fs --provider feishu --set region=lark --set appId=cli_… --secret-stdin
open-artifacts send targets add my-blog --provider micropub --set endpoint=https://example.com/micropub --secret-env BLOG_TOKEN
open-artifacts send targets add posts --set folder=/Users/me/posts -- node ~/bin/to-blog.mjs
open-artifacts send targets set mp --label "Our account" # changes one; what you leave out stays
open-artifacts send targets set fs --agent-may-send on   # agents may send there when you ask them to; off takes it back
open-artifacts send targets test mp
open-artifacts send targets check my-blog                # a blog or website only: tries everything, and leaves a test post there
open-artifacts send targets signin fs                    # opens the service's page in your browser
open-artifacts send targets remove mp
```

A secret is never an argument, where other programs could see it. `--secret-stdin` reads it from standard input and keeps
it. `--secret-env NAME` keeps only the name: the value is read from the environment of the daemon each time. A changed
address or app ID drops the kept secret, so that it never goes to a new place by itself: give it again.

When an agent reads a local doc, it can see which targets accept it and whether it may send there. A target stays
visible even when **Let agents send here** (`--agent-may-send`) is off, the default. Turn it on to let agents send
there on request at any [access level](#agent-permissions). Changing accounts or programs turns it off again.
WeChat has no such switch. Agents can always save drafts there, and only you can publish them
([Ask your agent to send it](send.md#ask-your-agent-to-send-it)).

`--set` takes `appId` and `apiBase` for `wechat`, `region`, `appId` and `folder` for `feishu`, `clientId` for `google`,
`endpoint` for `micropub` (a blog or website, whose secret is its token), and any name for a program of your own ([Writing a
program to send docs with](integrating/send-program.md)). A program can get a secret too, and `--format` chooses the file it
is given.

`check` is for whoever builds a site's endpoint. It uploads files, makes a post, reads and updates it, and prints one line a
step ([Try it](integrating/blog-endpoint.md#try-it)). The post stays on the site. When the site does not say that it keeps
drafts, the post may be public, so `check` stops unless you add `--publish`.

| File (in `~/.agents/open-artifacts/`, or `$OPEN_ARTIFACTS_HOME`) | Holds |
| --- | --- |
| `send.json` | The targets, what stands for their keys in [the key store](#where-your-keys-are-kept) (or the keys), whether agents may send there (`agentMaySend`), and for a site the other host that its last test found files go to (`mediaHost`). Mode `0600`. No page, agent or list ever gets a key: they show its last four characters |
| `send-tokens.json` | The sign-ins at Feishu and Google. Mode `0600`. **Sign out** and removing the target delete them |
| `send/<artifact id>.json` | What was sent where: the title, what you filled in, and the document's id at the service, so that the next send can update it. Kept while the artifact is in the trash |

The daemon does the sending, on this computer. An artifact on a site is sent from the computer it was published from. Over
[HTTPS](#open-your-library-over-https) you can send and change targets, but sign in at the computer itself: the service
sends the browser back to that computer's own address.

## Open your library over HTTPS

To work on your own artifacts from another device on a private network, enable the built-in HTTPS listener. The same
daemon serves your original files. No site deployment or upload is needed. For someone else, use the
[Share panel](sharing.md). **A signed-in browser can control the entire library**, including deleting artifacts,
changing agent permissions, installing types and starting agent sessions.
Editors use the library computer's model and media sources, with the same consent prompts and limits as on that computer.

1. Choose a **dedicated** IP or DNS name, one that serves nothing else. A browser sends its sign-in cookie to every
   HTTPS service at that name, on any port, and whoever has the cookie has your library. This matters more for a
   device that [stays signed in](#stay-signed-in-on-a-device). Use a certificate trusted by the other device that covers the name or IP you will open.
   Keep the PEM certificate chain and private key on the computer running Open Artifacts. Two ways to get one without
   running anything else:
   - [mkcert](https://github.com/FiloSottile/mkcert): `mkcert 192.168.1.20` writes `192.168.1.20.pem` and
     `192.168.1.20-key.pem`. Each other device must trust mkcert's root certificate once (`mkcert -CAROOT` shows
     where it is).
   - On a [Tailscale](https://tailscale.com/kb/1153/enabling-https) network, `tailscale cert <machine>.<tailnet>.ts.net`
     writes a certificate every browser trusts. Use that name as `--name` and the machine's Tailscale IP as `--host`.
2. On that computer, run the following in your own terminal. Replace the address and paths. For an IP certificate
   omit `--name` and open the IP. If you bind all interfaces (`--host 0.0.0.0` or `--host ::`), supply `--name`.
   Limit access to trusted devices with your firewall.

```bash
open-artifacts access enable --host 192.168.1.20 --name library.example.com --cert /path/fullchain.pem --key /path/key.pem --port 4840 --last-port 4899
```

3. Open the printed HTTPS address in the other browser and enter the code privately. The code (twelve characters in
   groups of four, such as `7K2M-Q9XD-4HTR`; case and spaces do not matter) grants one sign-in for five minutes.
   Five wrong tries cancel it, and requesting another invalidates the unused one. The browser stays signed in for up
   to 12 hours or until the daemon restarts, unless you tick
   [Stay signed in on this device](#stay-signed-in-on-a-device). Never send the code to an agent or paste it into a URL.

```bash
open-artifacts access status            # address and ports currently in use
open-artifacts access code              # issue a new code
open-artifacts access devices           # the browsers signed in
open-artifacts access logout <device>   # sign one of them out
open-artifacts access disable           # disconnect every browser and forget the listener
```

**Settings → Access & limits → Remote access** shows whether it is on, the address to copy and the command for a
code, or, when the saved listener could not start again, why.

### Stay signed in on a device

On your own phone or tablet, tick **Stay signed in on this device** on the sign-in page. That browser then stays signed
in, also after the daemon restarts, until you don't use it for 30 days. The box starts off, the first sign-in always
needs a code, and the 30 days cannot be changed. Leave it off on a device that other people use.

On the computer that runs Open Artifacts, **Settings → Access & limits → Signed-in devices** and
`open-artifacts access devices` list every browser that is signed in, when it was last used and whether it stays signed
in. **Sign out** there, or `open-artifacts access logout <device>`, ends one of them at once and closes what it has
open: do that when you lose a phone. Names come from what the browser says, so Safari on an iPad may be listed as a
Mac. A remote device does not see this list. It can only sign itself out, with **Sign out** in its own settings, which
leaves your other devices connected. Agents can neither read the list nor sign a device out.

When a sign-in has ended, an artifact you left open says so at the top. Choose **Sign in** there, enter a new code in the
tab that opens, and go back: the page saves your edits by itself.

The default library port is 4840. By default the next 1024 ports (up to 65535) are available for editors. Each
editor type and each isolated page gets its own origin. Ports open on demand, skip occupied ports and keep their
assignments across restarts. Allow the configured range on the same ports between your devices. A custom server
needs named addresses (`localNames`). For a single forwarded port, use [SSH](#from-another-computer-through-one-port).

Access starts off. Enabling it keeps the daemon awake and saves the address, ports and certificate paths in
`owner-access.json` under the Open Artifacts home. `owner-ports.json` keeps origin assignments. Restarting the daemon
restores the listener and invalidates every code, and every sign-in that was not kept. A page you left open keeps your
unsaved edits. Once its browser is signed in, the page saves them by itself. `owner-devices.json` holds the devices that
stay signed in: a name, two dates and a hash of each cookie, which signs nobody in. If the certificate or port is
unavailable, check `access status`. Local use still works. After you renew the certificate at the same path, restart the
daemon. To change the address, range or paths, disable and enable it again, which signs out every device.
The existing loopback port, CLI, MCP and Harness interfaces stay local. Each `access` command also accepts `--json`.

## From another computer, through one port

When Open Artifacts runs on a computer you do not sit at (a server without a screen, reached over SSH or a private
network such as Tailscale), you open its pages in a browser on your own computer through a forwarded port. One port is
enough, the daemon's (`serverPort`, 4800 unless you set another): the home page, every artifact's page and the editor of
every built-in type come through it.

```bash
ssh -N -L 4800:127.0.0.1:4800 you@server      # on your computer, then open http://127.0.0.1:4800/
```

Another port on your side works the same (`-L 4801:127.0.0.1:4800`, then `http://127.0.0.1:4801/`): the pages follow
the port your browser used. On the forwarded port use `127.0.0.1` or `localhost`. For direct access
to a private address, use [HTTPS](#open-your-library-over-https). An agent app whose own web interface shows the pages (DeepSeek
Harness's `dsh web`) gives them the daemon's own address: there, forward the same port number on both sides, besides
the app's own port.

Each type's editor and each page keep an origin of their own, `<type>.type.localhost` and
`<artifact id>.frame.localhost`. Browsers send these names to the loopback address, so they reach the forward too, and
the daemon passes them to the type's server. What one page keeps in your browser stays out of reach of another.

- **The forward is the key.** Whoever reaches the forwarded port is the owner of the whole library, as if they were at
  the server. Keep it on your computer's loopback address, which is where `ssh -L` puts it unless you give another.
- **A type that starts a program of its own** (`entry.start`) comes through the daemon's port when its program says it
  answers by name (`localNames: true` in its ready line; `serve()` of `@openartifactsai/server-sdk` does with its
  `localNames` option). Otherwise its page is at the program's own port, which then needs a forward of its own, as an
  `entry.url` on this computer does.
- **What an editor kept in your browser starts over once** (the slide you were on, a panel's width): it belongs to the
  editor's new origin. The artifacts are files on the server and do not change.
- **To go back** to an address at each type server's own port, start the daemon (or the agent app that starts it) with
  `OPEN_ARTIFACTS_EDITOR_ADDRESSES=ports`.
- An export you start in a page goes to your browser's downloads when the server has no screen
  ([where an export is saved](artifact-types.md#where-an-export-is-saved)). Sharing with other people on the network is
  the Share panel's **This network** ([Sharing](sharing.md)).

## Check it: `open-artifacts doctor`

```bash
open-artifacts doctor --harness claude-code      # in the project; --workspace <dir> names another folder
```

Among its checks, seven are about this page:

| Check | Says |
| --- | --- |
| `home-workspace` | Your Open Artifacts folder, and whether it can be written (not made yet is fine). Fails when it cannot. |
| `artifacts-location` | Where a session of that app in this folder keeps new artifacts, and who chose it. When that is your Open Artifacts folder and the app keeps its agent to the working folder (Claude Code, Codex, Copilot CLI, Cursor), a warning with the setting to add. For Claude Code and Codex doctor reads the app's own settings (`~/.claude/settings.json` and the project's `.claude/settings*.json`; `~/.codex/config.toml`) and says ok when they already allow the folder; it cannot see a `--add-dir` given on the command line. |
| `project-settings` | The project's settings file and what it sets; a warning naming the keys that are not used, or a file that is not a JSON object; and your own entry for the project. |
| `settings-projects` | A warning for entries of `projects` in your settings whose folder is gone, or that are not named by an absolute path. |
| `local-copies` | For each site you have [local copies](connecting-agents.md#the-copy-on-your-computer) of: how many syncs had changes to bring since the first one, how many of them found changes on both sides, and how many asked you to choose. Counted on this computer and sent nowhere; many choices are a reason to sync more often (`sharing.syncEvery`). |
| `media` | Who makes speech, transcripts, pictures, music, sound effects and video, and where the providers package is. A warning when a source takes its key from a variable that is not set here, or binds a tool of a connector that `connectors.json` lacks or turns off. It reads `models.json` and `connectors.json` only: no source or connector runs, nothing is sent. |
| `keys` | Where the keys of model and media sources and of send targets are kept. A warning when this computer's key store could not be used for all of them, with why and how many keys are in the file. It does not open the key store. |

Its `home` check says when the home from before 0.23 was moved, and warns when it is still in use (both folders are
there, or it could not be moved), with what to do.

doctor only reads: it changes neither your settings nor another app's.

## For agents

- Do not make up a folder. Leave `folder` out: the daemon chooses it and names it from the title.
- The person asks for the project ("in the repo", "commit it with the code"): `location: "workspace"`. For their Open
  Artifact folder: `location: "home"`. For an exact path: `folder`. A workspace-confined app refuses `location: "home"`
  (`not_granted`).
- The create result's `root` is where the files go. When it is outside your working folder the result's `notes` say
  so: tell the person where the folder is, and if your app does not let you write there, send the files with
  `Artifact {action: "publish", url, files}`.
- Use `config set` only with full access and an explicit request. Leave permission changes and sign-in codes to
  the person. Do not edit the settings files to bypass a refusal.
- Never edit `models.json`, `grants.json` or `connectors.json`, and never allow a page's model or connector use for
  the person. A page you write that uses a model or a connector must work when the answer is `not_granted`: tell the
  person where to allow it (the dialog, or the page's **AI models** panel).
- Never set up, change, test or sign in to a send target, never let yourself send there (`--agent-may-send`), and never ask
  for its keys (`open-artifacts send targets`, but `list`, refuses inside your session). Send a doc only when asked: [agent guide](agent-guide.md#sending-a-doc-to-another-service-send).
- Never set up, change or test a media source, and never ask for or pass a key: `open-artifacts media` (but `list`)
  refuses inside your session. When a kind has no source, tell the person where to set one up (**Settings → Models**
  on the home page, or `open-artifacts media add`).
