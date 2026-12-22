# Open Artifacts for Doubao Work

[中文](README.zh-CN.md)

For Doubao Work (豆包工作, ByteDance's desktop agent app), in tasks that run on your own computer (「本地电脑」, Local
computer). Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design
systems as folders of files that open in one local page where you view, edit, comment and export. Nothing else to
install. Doubao Work uses its own Node.js. Upload `open-artifacts-doubao.zip` directly. The small ZIP (about 63 KiB
in 0.30.0) contains the skill and launcher. If no compatible runtime is installed, the launcher downloads it on
first use (39.3 MB in 0.30.0, 112.9 MB unpacked).

## Install

`open-artifacts agents list` shows whether Doubao Work is on this computer and which version of the plugin it has
(Desktop: **Agent plugins** in the sidebar). The version is read from the skill Doubao Work copies from the plugin
when a task starts, `…/DoubaoWork/<profile>/.doubaowork/agent_mode/workspace/.user_skills/open-artifacts/SKILL.md` (under
`~/Library/Application Support/` on macOS). `agents list` looks for Doubao Work on macOS only: where it keeps its files
on other systems is not known.

### One command

```bash
open-artifacts agents install doubao
```

Or **Install** on Doubao Work's row in Open Artifacts Desktop (**Agent plugins** in the sidebar). Without Open
Artifacts on the computer, run it with npx:

```bash
npx -y @openartifactsai/cli@latest agents install doubao
```

When your npm uses a mirror (such as npmmirror) that does not have the latest release yet, add
`--registry=https://registry.npmjs.org`: `npx -y --registry=https://registry.npmjs.org @openartifactsai/cli@latest
agents install doubao`.

It uploads the plugin as a personal plugin through Doubao's developer command line, `dbx` (`@doubao-dev/cli`): a
`dbx` on your `PATH`, or else `npx -y @doubao-dev/cli@1` run by a Node.js 22.13.0 or later (`OPEN_ARTIFACTS_DBX_BIN`
names another one). Without either, `agents list` says the command line was not found and offers the steps by hand.

1. **Sign in.** The first time, the command stops with a link to Doubao's sign-in page (`https://open.doubao.com/…`)
   and a code. Open the link, check that the page shows the same code, approve, then run the command again within 10
   minutes (Desktop: the row shows the code and **Open the Sign-in Page**; press **Install** again). What finishes the
   sign-in is kept in a file only you can read, `<home>/agent-plugins/.doubao-sign-in.json`, and deleted on the next run
   whatever happens; it is never printed. dbx keeps its own sign-in in `~/.dbx/`, which Open Artifacts never reads.
2. **Find the plugin.** It lists your personal plugins (`dbx list --source personal --type plugin`) and keeps the ones
   named **Open Artifacts**. It pulls each one and checks that its `plugin.json` names `open-artifacts`, so the upload
   replaces this plugin rather than adding a second one. A plugin of that name that is not this one is left alone.
3. **Upload.** It uploads the plugin this Open Artifacts carries (`dbx upload`), in a temporary folder removed
   afterwards, then checks with `dbx status` that Doubao has the version just uploaded. When Doubao refuses the plugin,
   the command says what Doubao printed.
4. **Start a new 「本地电脑」 task.** Doubao Work loads a plugin when a task starts. Until then `agents list` shows the
   version uploaded, with a note that it loads with the next task.

The upload is recorded in `<home>/agent-plugins/installs.json` (the resource id and version Doubao gave it).

It is a personal plugin: only you see it. It shows as **Open Artifacts**, turned on, under Settings →
「插件·技能·连接器」 → 「插件」 → 个人 (Personal). Doubao Work gives a personal upload a version of its own (1.0.0,
then 1.0.1…) and does not show the one in the ZIP; `agents list` reads the real one from the skill.

Open Artifacts does not remove it: open 「管理」 (Manage) in the 「插件」 tab of 「插件 · 技能」.

### Ask Doubao Work to do it

`open-artifacts agents guide doubao` (Desktop: **Steps**, in the row's **⋯** menu when **Install** or **Update** is its button,
then **Copy the Prompt**) gives a message to paste into a
「本地电脑」 task. Doubao's agent runs the install command with this computer's Open Artifacts, sends you the sign-in
link and code when it asks for them, and tells you to start a new task when it is done (or that the plugin is up to
date already, when there is nothing to upload). Inside a Doubao Work task,
`agents install doubao` and `agents update doubao` are the only `agents` commands its agent may run.

### By hand

1. Get the plugin, `open-artifacts-doubao.zip`: from the **Assets** of a
   [GitHub Release](https://github.com/openartifactsai/open-artifacts/releases), or with
   `open-artifacts agents prepare doubao`, which writes the one this Open Artifacts carries to
   `<home>/agent-plugins/doubao/open-artifacts-doubao.zip` (nothing is downloaded). In Desktop, **Download the ZIP** in
   the **Steps** dialog makes it when needed, saves it to your Downloads folder as `open-artifacts-doubao-<version>.zip`
   and shows it in the Finder. From a source checkout, `node scripts/build-plugins.mjs` writes
   `dist/plugins/open-artifacts-doubao.zip`.
2. In Doubao Work, open 「插件 · 技能」 (Plugins · Skills) in the sidebar and the 「插件」 (Plugins) tab, choose
   「+ 添加」 (Add) at the top right, then 「上传插件」 (Upload plugin), and pick the ZIP.

Doubao copies the skill into its `.user_skills/` folder when the next task starts.

## Use it

1. Start a task that runs on 「本地电脑」 (Local computer). Doubao Work's cloud sandbox has no Open Artifacts daemon and
   cannot reach pages on `127.0.0.1`.
2. Name Open Artifacts in the request: 「用 Open Artifacts 做一份 6 页的路演幻灯片」. A plain 「做一份幻灯片」 goes to
   Doubao's own PPT skill. You can also pick Open Artifacts under 「技能」 (Skills), or type `/` in the message box and
   choose it.
3. The agent writes the artifact, checks it and opens it in your browser, and gives you the link in its reply.

## Upgrade

Run `open-artifacts agents update doubao` (or `install` again; Desktop: **Update**) after updating Open Artifacts: it
uploads the new plugin over the same one, signing in again first when dbx asks. The prompt does the same from a
Doubao task. By hand, upload the new ZIP the same way. The new plugin downloads its own version the first time it
runs, unless a runtime at least that new is already on the computer.

## What it adds

| Part | File | Does |
|---|---|---|
| Manifest | `plugin.json` | the name `open-artifacts`, and `extensions["com.doubao"]`: the name, description (Chinese and English) and icon Doubao Work shows |
| Icon | `com.doubao/assets/plugin-icon.png` | 512×512 |
| Skill `open-artifacts` | `skills/open-artifacts/SKILL.md` | how to pick the type, create, fill, check and show an artifact, rendered for Doubao (the command line only), with the front matter Doubao Work takes (`name`, a `description` of at most 300 characters, `metadata`) |
| | `skills/open-artifacts/reference/new-template.md` | the guide to making a template from a sentence |
| | `skills/open-artifacts/reference/new-type.md` | the guide to making an artifact type of your own |
| Launcher | `skills/open-artifacts/scripts/open-artifacts.mjs` | about 90 KB, Node's built-ins only: finds or downloads the runtime and runs it |

Plus `LICENSE` and `NOTICE`: eight files, a ZIP of about 80 KB. There are no hooks, no MCP server and no runtime in it.
Doubao Work refuses hooks in a personal plugin, drops a CLI connector (`com.doubao/cli.json`), takes only remote HTTPS
MCP servers, and limits a plugin to 16 MB, which the runtime does not fit in.

## Pictures

Doubao Work makes pictures with an image tool of its own, included with the app (its profile's
[`agentMedia`](../../docs/spec/profile.md#agentmedia)). So an artifact's instructions tell its agent to use that first,
at no extra cost to you, and store the file with `upload` (`provenance: {kind: "image", app: true}`); an image source
set up in Settings → Models makes what the app's tool cannot (reference pictures, a transparent background), or every
picture when you choose **Always this source** there
([Media](../../docs/settings.md#media-sound-pictures-and-video)).

## How it runs

The agent runs the launcher with the skill folder's full path, quoted, since Doubao Work keeps skills under
`Application Support`:

```bash
node "<skill>/scripts/open-artifacts.mjs" artifact '{"action":"list","scope":"types"}'
```

The launcher:

1. Picks the highest runtime on this computer, registered in `<home>/runtimes.json` (Open Artifacts Desktop and other
   apps register theirs) or in `<home>/runtime/<version>/`, whose version is at least the plugin's and whose Harness
   API versions fit, within your `runtime.pin`. `<home>` is `~/.agents/open-artifacts` (or `$OPEN_ARTIFACTS_HOME`).
2. When there is none, downloads exactly the plugin's version of `@openartifactsai/cli`,
   never the latest. It asks the registry npm is set to first (in Doubao Work, its mirror, npmmirror), and
   `https://registry.npmjs.org/` when that one lacks the version; `OPEN_ARTIFACTS_REGISTRY`, or `runtime.registry` in `settings.json`, names the only one to
   use. The download carries no credentials. It is refused unless its sha512 matches the registry's, unpacked into a
   staging folder and renamed to `<home>/runtime/<version>/`. A download cut off leaves nothing behind, and the next
   command starts it again. The agent sees how it goes on stderr.
3. Runs that runtime's `scripts/open-artifacts.mjs` with the same arguments, as harness `doubao`
   (`OPEN_ARTIFACTS_HARNESS`, unless one is set) with `OPEN_ARTIFACTS_PLUGIN_DIR` set to the skill folder, and passes
   its exit code on. Doubao Work's own credentials (variables whose names start with `DOUBAO_` and contain `TOKEN`,
   `KEY` or `SECRET`) are taken out of the runtime's environment; their values are never read.

`open-artifacts runtime update` requires [full access](../../docs/settings.md#agent-permissions) in an agent session. The launcher downloads only the version the
plugin was built with, which you chose when you installed the plugin; it never changes the pin. It downloads nothing
when the computer turns runtime downloads off (`OPEN_ARTIFACTS_RUNTIME_UPDATE=off`, or `"runtimeUpdate": "off"` in the
machine policy file), and when your pin keeps out the plugin's version and every newer one. The command then stops and
says what to do in your own terminal: install Open Artifacts Desktop, or run
`npm install -g @openartifactsai/cli@<version>` and then `open-artifacts daemon restart`; for the pin,
`open-artifacts runtime pin --clear`.

A `hook` command never downloads: an app gives a hook seconds (MiniMax Code stops one after 10), so with no runtime
here it ends at once, saying nothing. Doubao Work runs no hooks of a personal plugin; the rule comes from the launcher
this plugin shares with [MiniMax Code's](../minimax/README.md) (`packages/daemon/src/light-launcher.ts`).

To see which runtime runs, without downloading or starting anything:

```bash
node "<skill>/scripts/open-artifacts.mjs" runtime-path
```

It prints JSON: the runtime's folder, entry, version and source, the version the plugin needs, the home, the pin, and,
when no runtime fits, where the first call would download from (or why it would not).

## Where artifacts go

New artifacts go in the task's own folder, `~/DoubaoWork/chats/<date>/<slug>`: `artifacts/<slug>`. Each Doubao task
is one session (`MCP_VM_CONVERSATION_ID`, the same across the task's turns), so an artifact belongs to the task that
made it.

To keep them under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal. Whether Doubao Work asks before its agent writes
outside the task folder was not measured; when it cannot write there, the agent sends the files through the daemon.
See [Settings](../../docs/settings.md).

The skill's own folder is never taken for a workspace: a command run from there makes its artifact in your Open
Artifacts folder.

## Opening artifacts

Pages open in your computer's browser. The agent gives you the link (`view_url`) in its reply.

## Send to Doubao

Doubao Work cannot be woken from outside, and a personal plugin has no hooks. So when you press "Send to Doubao" on a
page (or name Doubao with `@` in a comment, or ask in the Ask pane), the page says the comments wait. The agent says so
too whenever it gives you a link. Go back to the task that made the artifact and say 「看评论」 ("check the comments"):
the agent reads them, makes the changes, checks the artifact and replies in the threads, resolving them. They also come
along in the result of the agent's next Open Artifacts command in that task.

## Publish to a server

The plugin has no setting for it. Put the site in `~/.agents/open-artifacts/preset.json`
(`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`), or link one yourself with
`open-artifacts remote add <name> <https://host>`. See [the plugins README](../README.md#use-a-server-instead-of-this-computer).

## The profile

`packages/daemon/harnesses/doubao.json`: level L1, `entry: "cli"` (the agent reaches the daemon through the command
line), `sessionEnv: "MCP_VM_CONVERSATION_ID"`, `markers: ["DOUBAO_OFFICE_AGENT_NAME"]` (set in every command Doubao's
agent runs, so the CLI checks the current permission level), `wake: ["inbox"]` with
`wakesIdle: false`, `open: "browser"`, `caps.tools: "cli"` and `policy.artifacts: "workspace"`. Its `rules` tell the
agent that nothing sent from a page can start a turn: whenever it gives a `view_url`, it tells you to come back to the
task and say 「看评论」 after sending, then reads what was sent with `comments '{"action":"read",…}'`; it starts no
background `wait`, since Doubao Work cannot tell it when one ends. The profile has no `generate`, so a page that asks a
model (`use("sample")`) is not offered Doubao's.

## What was checked

In Doubao Work 2.40.3 on macOS, this plugin uploaded as a personal plugin and used in a 「本地电脑」 task: asked by
name, the agent made a deck (its files written in the task folder's `artifacts/`), ran the check and opened it, with
the link in its reply. A request sent from the page's Ask pane waited; after 「看评论」 the agent read it, changed the
deck, checked it again and replied in the thread, resolving it. With no runtime on the computer, the first call
downloaded about 26 MB in 4 seconds from `registry.npmjs.org`. With the profile's rules as they are now, the agent
ended the reply that gave the link to a doc it made by telling you to come back and say 「看评论」.

Measured before, with a test plugin: hooks are refused at upload, `com.doubao/cli.json` is dropped, and the skill folder
is copied to `.user_skills/<skill>/` with its scripts still executable. In a local-computer task the agent's shell runs
in the task folder with Doubao's Node.js 22 and npm (its registry set to npmmirror) first on `PATH`, can write the home
folder, reach `127.0.0.1` and leave a process running, and has `DOUBAO_OFFICE_AGENT_NAME` and `MCP_VM_CONVERSATION_ID`
set.

The ZIP's rules, the launcher (choosing a runtime, the registries, a sha512 that does not match, two downloads at once,
the machine policy, the environment the runtime gets) and the profile are unit tests (`plugins/doubao/test/`,
`packages/daemon/test/doubao-package.test.ts`). The `doubao` end-to-end suite unpacks the built ZIP where Doubao Work
puts a skill and runs it as Doubao does, in a task folder, with a fake npm registry: the first call downloads and
installs the runtime, the artifact lands in the task folder owned by `doubao:<MCP_VM_CONVERSATION_ID>`.

The one-command install (`agents install doubao`) is tested with a fake `dbx` that keeps a sign-in, a list of
personal plugins and their versions: unit tests (`packages/daemon/test/agent-apps-doubao.test.ts`) and the `agents`
end-to-end suite's Doubao case, which also runs it inside a Doubao session, where only `install doubao` and
`update doubao` are allowed.

Not checked: Windows, a download over a slow connection inside one Doubao command, and the one-command install
against Doubao's real open platform.
