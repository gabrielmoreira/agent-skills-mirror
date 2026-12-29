# Open Artifacts for Antigravity

For Google Antigravity (the `agy` CLI and the Antigravity app). Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as
folders of files that open in one local page where you view, edit and comment: `/open-artifacts slides …`,
`design …`, `whiteboard …`, `sheets …`, `data …`, `docs …`, `motion …` or `page …`. Needs Node.js 22.18+.

## Install

One command, or Open Artifacts Desktop's **Agent plugins** in the sidebar (**Install**), installs the plugin that
Open Artifacts carries (the same version as your command line or Desktop; nothing is downloaded):

```bash
open-artifacts agents install antigravity
```

It copies the plugin folder to `~/.gemini/config/plugins/open-artifacts` itself (no `agy` command is run). Then
restart Antigravity; its first Open Artifacts tool call asks for permission once. `open-artifacts agents list` shows
the installed version and whether it needs an update. Node.js 22.18+ must be installed.

By hand:

Install directly from the [prebuilt Antigravity plugin repository](https://github.com/openartifactsai/open-artifacts-agy) with `agy`:

```bash
agy plugin install https://github.com/openartifactsai/open-artifacts-agy
```

If you prefer an offline ZIP or do not have the `agy` CLI, download `open-artifacts-antigravity.zip` from
[GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases), extract it, and either install the `antigravity/`
folder with `agy plugin install "/path/to/open-artifacts-antigravity/antigravity"` or copy it to
`~/.gemini/config/plugins/open-artifacts/`.

Restart Antigravity to load the MCP server. Antigravity asks you to allow each Open Artifacts tool call until you choose
to always allow it.

## Upgrade

`open-artifacts agents update antigravity` (or **Update** in Desktop's **Agent plugins** in the sidebar;
`agents update --all` updates every app whose plugin is older), then restart Antigravity. `agents uninstall antigravity`
removes the folder. A folder put there by `agy plugin install` or by hand is replaced only with `--replace`.

By hand: re-run the same `agy plugin install https://github.com/openartifactsai/open-artifacts-agy` command. For a
manual install, replace
the entire `~/.gemini/config/plugins/open-artifacts/` folder with the new `antigravity/` folder from the release ZIP,
retaining the installed folder name `open-artifacts`. Restart Antigravity and start a new conversation.

## Switching from `open-artifact`

Up to 0.22 the plugin was named `open-artifact`. It keeps working until you switch: its runtime keeps updating
itself, to the newest `@openartifactsai/cli` (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)).
To switch, run `open-artifacts agents migrate antigravity` (Desktop: **Migrate**), which installs the new folder and
removes the old one, then restart Antigravity. By hand, remove the old plugin (a copied install is the folder
`~/.gemini/config/plugins/open-artifact/`), then
install `open-artifacts` as in [Install](#install) and restart Antigravity.

## Where artifacts go

New artifacts go in the folder Antigravity works in: `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

To keep them under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal. Whether Antigravity lets its agent write outside the
working folder was not measured; when it does not, the agent sends the files through the daemon. See
[Settings](../../docs/settings.md).

If several conversations share the MCP server, Open Artifacts uses the conversation ID or a unique match from the
hooks (ignoring finished conversations whose `Stop` hook has run, as well as subagent conversations such as the
`browser` or `image-generator` subagents). Only when multiple root conversations are running concurrently and cannot
be told apart does a new artifact stay unowned. Check `root` in the publish
result. Without a known workspace the default is your Open Artifacts folder. Comments wait until a conversation
takes over. In the Ask pane, pick the intended conversation under **Recent sessions** if available. If the
conversation can identify itself to Open Artifacts, you can also paste the take-over prompt there.
Taking over keeps the files where they are.

## What it adds

- `mcp_config.json`: the `Artifact`, `ArtifactData`, `ArtifactComments` and `ShowArtifact` tools (stdio, through the local daemon),
  namespaced by Antigravity as `open-artifacts_open-artifacts`;
  - `ShowArtifact` declares Antigravity MCP App entrypoints (`global` and `aux_pane`), so **Open Artifacts** appears in Antigravity's left sidebar (full page) and side pane `+` menu. Launched directly, it shows the same library page as the DSH plugin, Open Artifacts Desktop and the daemon's own address (`http://127.0.0.1:<port>/`): the running runtime's version beside the title (clicking it opens the changelog; a small dot marks notes not opened yet), **Make something new** type tiles, artifact cards with thumbnails, search, filters, a New button (+) listing the types as the tiles do, the runtime update offer, under the title an Artifacts tab (the library) and a Settings tab (Models, Access & limits, Usage, Types, About; see [Settings](../../docs/settings.md#settings-on-the-home-page)). In the side pane, narrower than 600 pixels, the page lays itself out for it: a bar with search and settings, New chips with **More…**, the official templates as rows with **Use**, **Recent** and **All artifacts ›**, and its dialogs over the whole pane ([In a side panel](../../docs/library.md#in-a-side-panel)). A card opens the artifact in the same view, with no top bar of the view's own: the artifact's bar starts with a home icon back to the library, and its title menu has **Open in browser**; a type tile makes an untitled artifact of that type and opens it (an editor that starts blank opens ready to edit, any other type opens on its hand-over prompt);
- `skills/open-artifacts/`: the skill, carrying the daemon;
- `hooks.json`: `SessionStart`, `PreInvocation` and `Stop`.

## Pictures

Antigravity makes pictures with an image tool of its own, included with the app (its profile's
[`agentMedia`](../../docs/spec/profile.md#agentmedia)). So an artifact's instructions tell its agent to use that first,
at no extra cost to you, and store the file with `upload` (`provenance: {kind: "image", app: true}`); an image source
set up in Settings → Models makes what the app's tool cannot (reference pictures, a transparent background), or every
picture when you choose **Always this source** there
([Media](../../docs/settings.md#media-sound-pictures-and-video)).

## Opening artifacts

In the Antigravity app, the agent opens artifacts in the built-in **Browser** side pane by default (via the `browser`
subagent). In the `agy` CLI, or when the built-in browser cannot open the page, the agent opens it in your computer's
browser with `Artifact {action: "open", url}`.

To use the live editor alongside the conversation, choose **Open Artifacts** from the side pane's **+** menu
and select an artifact from the library. You can turn pages in Slides and use the dashboard controls in Data
without leaving the pane.

## Recommended with Gemini models: `gemini-frontend-design`

For design work (`/open-artifacts design …`: screens, landing pages, mockups) on a Gemini model, pair this plugin with
Google's [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md)
skill. It guides the model's visual direction, color, typography, layout and motion; the Design type's own skill
covers how a canvas and its artboards are written. Open Artifacts does not ship it: it lives in Google's
[`google-gemini/demolab`](https://github.com/google-gemini/demolab) repository (Apache-2.0), so install it from
there, following that repository's README:

```bash
agy plugin install https://github.com/google-gemini/demolab
```

```bash
npx skills add google-gemini/demolab --skill gemini-frontend-design
```

The first installs the whole demolab plugin in Antigravity, the second only this skill. Once it is installed the
agent uses both together; where they differ on the canvas's files or on checking the result, the Design type's
rules apply. Without it everything still works: the agent mentions the link once before it starts a design, so you
can install it first, and goes on without it unless you say otherwise.

## Publish to a server

The plugin has no setting for it. Put the site in `~/.agents/open-artifacts/preset.json`
(`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`), or link one yourself with
`open-artifacts remote add <name> <https://host>`. See [the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments sent from the page reach the agent at session start, before its next model call (`PreInvocation`, so also
in the middle of a turn), or, when they arrive as it finishes, by keeping it going (`Stop` with
`decision: "continue"`). The hooks add them as system messages.

While the conversation is idle, the daemon starts a turn in it with the app's own command line
(`agentapi send-message <conversation> <text>`, found at `~/.gemini/antigravity/bin/agentapi`, or set
`OPEN_ARTIFACTS_ANTIGRAVITY_AGENTAPI`; on Windows [the program behind it](#on-windows)), pointed at the running app by its
hub file in `~/.gemini/antigravity/daemon/`; that turn's hooks then hand over the comments. While the Antigravity app is
running, the artifact's Ask pane shows the session as idle (ready to wake), switches to working while the turn touches the
artifact, and shows Antigravity's final reply in the Ask pane when `Stop` ends the turn (or when the agent calls
`ArtifactComments {action: "reply", url, thread_id: "ask_…", text}`). When the app is not running, the comments wait for
the conversation's next turn.

The page says which conversation works on it and with what: the Shell's bar (**Antigravity is working · <title> ·
Gemini 4 Carbon (High)**), the Ask pane and the comment thread being worked on name the conversation by its title in
Antigravity, the model of its latest step and its thinking level, as Antigravity's own model picker names them. The
title comes from the running app, the model from the conversation's log
(`~/.gemini/antigravity/brain/<id>/.system_generated/logs/transcript.jsonl`). In a doc, the agent's caret waits at the
end of the thread's text, with its name, until the agent starts writing; then it follows what it writes. Only you see
this, on this computer: a page shared to the web never gets it.

## New session from an artifact's page

An artifact no session owns (one you made on the home page, or a folder you opened) can be handed to a new Antigravity
conversation from its page. While the Antigravity app is running, the page offers **New session in Antigravity** under
**Hand it to an agent**, on an empty artifact's page and under the Ask pane's message box, with a model to pick:
**Default model** (Antigravity's own choice), or one of the models Antigravity's own model picker lists, in its order
(Gemini 4 Neon, Carbon and Hydrogen at their thinking levels, for example), as the running app reports them. When the
app does not report them, the picker offers **Flash Lite**, **Flash** and **Pro**, Antigravity's own tiers. This
command has no separate reasoning effort setting: the thinking level is part of the model. The picker starts on **Default model**, and your last choice is
kept for the next time. **Hand over** starts a conversation
named after the artifact, whose first message is what you wrote and how to take the artifact over; that conversation
owns the artifact at once, the page immediately switches to showing Antigravity at work with the conversation's title
and picked model (and on macOS an **Open Antigravity** button to bring the app to the front), and what you send from
the page goes to it.

The daemon starts it with the app's own command line (`agentapi new-conversation`, found as above, or set
`OPEN_ARTIFACTS_ANTIGRAVITY_AGENTAPI`), pointed at the running app by its hub file. When the app is not running, the
page does not offer it: open Antigravity, or paste the page's prompt into a conversation. A new conversation has no
workspace folder until it works in one, so the daemon records none for it at first.

The same picker lists, under **Recent sessions**, up to five Antigravity conversations the daemon heard from in the
last day (their hooks ran), named by the folder they work in and when they were last active, since Antigravity gives
a conversation's title to nobody. Picking one sends it a message through the same command line (`agentapi
send-message`) saying the artifact is its to take over; when Antigravity takes the message, that conversation owns
the artifact and finds what you wrote in its inbox. If it does not (the conversation is gone), nothing changes and
the page says so.

So a page opened from the plugin's own **Open Artifacts** view in Antigravity, where no conversation made the
artifact, still reaches an agent: write in the Ask pane, pick a new session or a recent one, and **Hand over**.

Checked by hand with Antigravity 2.37.0 on macOS and 2.43.1 on Windows 11 (a conversation is created and its id read; a
message is sent to an existing conversation and its turn starts); not on Linux.

## On Windows

On Windows `agentapi` is a batch file (`agentapi.bat`), which Node.js runs only through a shell, so the daemon never
runs it. It runs the program that file calls, the app's own `language_server.exe`, with `agentapi` as its first
argument: in `%USERPROFILE%\AppData\Local\Programs\antigravity\resources\bin`, where Antigravity's installer puts it, or in
`C:\Program Files\antigravity\resources\bin`. For an app installed elsewhere, comments wait for the conversation's next
turn and the page offers no new session. `OPEN_ARTIFACTS_ANTIGRAVITY_AGENTAPI` does not help there: it names a program
without arguments, and one set to the `.bat` is passed over.
