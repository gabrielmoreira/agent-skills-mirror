# Open Artifacts for Hermes Agent

[中文](README.zh-CN.md)

Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as
folders of files that open in one local page where you view, edit and comment, made by
[Hermes Agent](https://github.com/NousResearch/hermes-agent). Ask for one in any Hermes chat (the CLI, or a messaging
platform through the gateway), or type `/open-artifacts slides a 6-slide pitch for this repo`.

This is a Hermes plugin written in Python (standard library only). It is a full adapter (L3) that speaks the Harness API
over `open-artifacts harness --stdio --harness hermes`, the path for hosts that are not written for Node
([Integrating](../../docs/integrating.md)).

## Install

`open-artifacts agents list` shows whether Hermes Agent has the plugin and which version (Desktop: **Agent plugins** in
the sidebar). `open-artifacts agents install hermes` (Desktop: **Install**) does the steps below with the plugin this
Open Artifacts carries, so nothing is downloaded: it assembles the plugin in `<home>/agent-plugins/hermes/`, links
`~/.hermes/plugins/open-artifacts` to it (a junction on Windows), renders the skill from the linked folder (step 3),
then runs `hermes plugins enable open-artifacts` and step 2. Without a terminal `hermes plugins enable` turns the plugin
on but grants nothing it asks for: to let pages ask for a model by name, run `hermes plugins enable open-artifacts`
yourself and grant `llm.model_override`. `agents uninstall hermes` turns the plugin off and removes the link, the skill
Open Artifacts rendered and that folder. To do it yourself instead, follow the steps below
(`open-artifacts agents guide hermes`, Desktop: **Steps**, prints them).

Hermes Agent with plugin support, Git, Python 3.9 or later, and Node.js 22.18 or later. The
[prebuilt plugin repository](https://github.com/openartifactsai/open-artifacts-hermes) carries the Open Artifacts runtime
(`skills/open-artifacts/`), and the plugin runs it with the `node` on the PATH, so nothing else needs installing. A
folder without it (this one, in a source checkout) runs the `open-artifacts` command on the PATH
(`npm install -g @openartifactsai/cli`). `OPEN_ARTIFACTS_CLI` overrides both.

```bash
# 1. The plugin: clone its prebuilt repository as ~/.hermes/plugins/open-artifacts
git clone --depth 1 https://github.com/openartifactsai/open-artifacts-hermes ~/.hermes/plugins/open-artifacts
hermes plugins enable open-artifacts

# 2. Let it start turns in gateway sessions (comments from the page do that)
hermes config set plugins.entries.open-artifacts.allow_gateway_injection true

# 3. The skill, rendered for Hermes's native tools, with the runtime the folder carries
node ~/.hermes/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs skill install --command open-artifacts --dir ~/.hermes/skills --harness hermes --form entry
```

Clone the repository rather than run `hermes plugins install openartifactsai/open-artifacts-hermes`: that command's
security scan reads the runtime's minified files as obfuscated code and blocks the install (Hermes Agent 0.23.4).

Without Git, download `open-artifacts-hermes.zip` from [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases),
extract it to a permanent location and link its `hermes/` folder instead
(`ln -s /path/to/open-artifacts-hermes/hermes ~/.hermes/plugins/open-artifacts`). From a source checkout, link
`plugins/hermes` and run step 3 as `open-artifacts skill install …` with the same arguments.

The steps `open-artifacts agents guide hermes` prints are what `agents install` runs, and differ in step 1: they link
the plugin folder that this Open Artifacts carries instead of cloning the repository, so they work offline and give the
plugin of the same version.
`open-artifacts agents prepare hermes` (Desktop: **Prepare the Folder**) assembles that folder in
`<home>/agent-plugins/hermes/` (nothing is downloaded), and the steps link it as `~/.hermes/plugins/open-artifacts`,
enable the plugin, set `allow_gateway_injection` and run step 3 from the linked folder. Use one of the two ways, not
both.

A running gateway picks the plugin up when it is enabled; sessions opened before that see the tools from their next
session on. Without step 2 the tools still work, and comments wait for the session's next turn.

## Upgrade

**Keep your linked account on a shared gateway.** Since Open Artifacts 0.28.5, the profile that starts the
gateway keeps its settings. Other profiles running in the same process default to their own `runtime/` folders.
If `default` only starts the gateway, every profile that serves users gets its own folder.

To keep publishing under an existing account, set `OPEN_ARTIFACTS_HOME` in the profile's `.env` to the absolute
path of the folder linked to that account. For example, if you used the CLI default (`~/.agents/open-artifacts`)
on macOS, enter `OPEN_ARTIFACTS_HOME=/Users/you/.agents/open-artifacts` and replace `you` with your username.
Use a [different folder for each account](#multiple-profiles-in-one-gateway).

If you've already upgraded, the link is still in the old folder. Set the path and restart the gateway.

```bash
git -C ~/.hermes/plugins/open-artifacts pull
node ~/.hermes/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs skill install --command open-artifacts --dir ~/.hermes/skills --harness hermes --form entry
```

The second line is step 3 again, so the skill is the new release's. Restart the gateway, or start a new session. For
a folder linked from the ZIP, replace the extracted folder at the same path with the one from the new ZIP, then run
that second line. For a plugin `agents install` put there, update Open Artifacts, then run `open-artifacts agents
update hermes` (Desktop: **Update**): it replaces the folder the link leads to and renders the skill again. For the
folder `agents prepare` made for the steps by hand, update Open Artifacts, then run `open-artifacts agents prepare
hermes` again (Desktop: **Prepare the Folder**) and the second line.

## Switching from `open-artifact`

Up to 0.22 the plugin was linked as `~/.hermes/plugins/open-artifact`, with the skill `/open-artifact`. It keeps
working until you switch: the runtime it starts keeps updating itself, to the newest `@openartifactsai/cli` (see
[Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)). `open-artifacts agents
migrate hermes` (Desktop: **Migrate**) installs the new one, then turns the old one off and removes its link (or the
folder copied there) and the skill Open Artifacts rendered for it. By hand: turn the old one off, remove its link and its
skill, then follow [Install](#install):

```bash
hermes plugins disable open-artifact
rm ~/.hermes/plugins/open-artifact       # the link, not the folder it points at
rm -r ~/.hermes/skills/open-artifact
```

## What it gives Hermes

| Part | Does |
| --- | --- |
| Tools `Artifact`, `ArtifactData`, `ArtifactComments` | Registered as Hermes tools (toolset `open_artifacts`) with the daemon's own schemas (`schemas.json`, refreshed from `tools.list` when the bridge connects). Hermes sends every tool whole in each request, so they come in their [lean form](../README.md#when-a-session-gets-the-tools): the everyday arguments are declared, any other goes in `args`, and `{action: "help", name}` says what an action takes. `OPEN_ARTIFACTS_LOADING=always` in the profile's environment gives the whole ones, from the second start on. Each call names the calling Hermes session (its session key) and its folder, so the artifacts it makes belong to that session. A session's first call attaches it; what waited for it comes back in that call's `messages`. |
| Comments and requests from the page | In the gateway they reach the session that owns the artifact right away (`wake.deliver`). Only the owner's own words become a user turn (`ctx.inject_message`, a new turn when the session is idle, queued behind the running one otherwise). A collaborator's comment, a system message (a background task's result) or a message that says no sender is answered `failed`, so it stays in the daemon's inbox; the session's next turn reads it before the model call (`pre_llm_call`) under a line that says it is data, not the person's instructions. |
| Reconnects | The gateway keeps the bridge up and starts it again when it exits; the bridge reconnects to the daemon (starting it when needed) and attaches the sessions again. What a reattach brings for a session the plugin cannot hand on goes back with `inbox.return`; when that is not possible (the bridge is gone, or an older daemon), the plugin keeps it for the session's next tool result or turn. A tool call is never sent twice. Known sessions are kept in `~/.hermes/plugin_data/open-artifacts/sessions.json` for 7 days, so a gateway restart attaches them again. |
| Session state | `running` before each model call, `idle` when the session ends. Files the agent's own `write_file` and `patch` tools change are reported (`agent.wrote`), so an open page follows at once. |

Outside the gateway (the classic CLI, a one-shot `hermes chat -q`, cron) nothing is started until a tool is called.
After that the process's bridge takes wakes too; the classic CLI queues the owner's words as your next input.

Hermes has no page view of its own: the agent gives you the page's `view_url`, or `Artifact {action: "open"}` opens it
in the computer's browser.

## Pages asking Hermes's model

A page that asks a model for text (`use("sample")`) can be answered by Hermes, with the provider and model you use in
Hermes and the sign-in it already holds (`ctx.llm`). Nothing is spent until you allow it: the page first asks you, in
its consent dialog, which model source may answer, and Hermes is one you can pick. Each answer's model and tokens are
then shown in the Shell's usage for that artifact. The round carries only the page's own text, never your
conversation, and Hermes runs none of its tools for it.

Limits: the answer arrives whole, not as it is written; a request cannot be stopped once it is sent (the page stops
waiting, Hermes finishes the call); text only, no images; the page's tools are described to the model in text rather
than passed as tools. Hermes answers with your active model. A model the page names is used only after you grant the
plugin `llm.model_override` (`hermes plugins enable open-artifacts` asks; the older
`plugins.entries.open-artifacts.llm.allow_model_override: true` also works). When Hermes's sign-in or key is
rejected, the page is told to sign in to Hermes again.

## Where artifacts go

New artifacts go under your own Open Artifacts folder, one folder per project: `~/OpenArtifacts/<project>/<slug>`
(`policy.artifacts: "home"`), so a repository stays clean. To keep them in the project instead, run
`open-artifacts config set artifactsLocation workspace` in your terminal. See [Settings](../../docs/settings.md).

## The profile

The daemon's profile for Hermes is `packages/daemon/harnesses/hermes.json` (harness `hermes`). Hermes puts
`HERMES_AGENT` in every command its agent runs, so an `open-artifacts` command the agent runs is known as Hermes's, and
the commands that are the person's (publishing, sites) refuse to run there.

The tools name a session by its Hermes session key (`HERMES_SESSION_KEY`, which the gateway, the TUI and ACP sessions
set). A classic CLI session has no key, and the tools use its session id instead.

Settings, all optional: `OPEN_ARTIFACTS_CLI` (how to run the command line instead of the runtime the folder carries, e.g. `npx @openartifactsai/cli`),
`OPEN_ARTIFACTS_HERMES_AGENT_NAME` (what the Shell calls the agent, default `Hermes`), `OPEN_ARTIFACTS_HERMES_DATA`
(where it keeps its sessions), `OPEN_ARTIFACTS_HERMES_DISABLE` (load nothing; `OPEN_ARTIFACTS_PLUGIN=off` does the same for
[any app's plugin](../README.md#off-in-one-session)). To check a session, run
`open-artifacts doctor --harness hermes --session <session key or id>`.

## Multiple profiles in one gateway

With `gateway.multiplex_profiles: true`, each profile keeps its sessions and cached tools in its own
`plugin_data/open-artifacts/`, even when the plugin folders link to the same installation.

To publish as different people, set `OPEN_ARTIFACTS_HOME` in each profile's `.env` to a different absolute path.
For example, put `OPEN_ARTIFACTS_HOME=/srv/oa/alice` in Alice's profile and `OPEN_ARTIFACTS_HOME=/srv/oa/bob` in
Bob's. In your terminal, [connect the site](../../docs/connecting-agents.md#connect-a-computer-to-a-site) once per
home, approving each connection as the right person. For Alice, run
`OPEN_ARTIFACTS_HOME=/srv/oa/alice open-artifacts remote add work https://artifacts.example.com` with your site's
address. If the home is already linked, check it with `OPEN_ARTIFACTS_HOME=/srv/oa/alice open-artifacts remote list`.
Restart the gateway after changing settings.

When the plugin runs in the gateway process, the launch profile keeps its existing environment. Other profiles
use their own Open Artifacts settings, including `OPEN_ARTIFACTS_CLI`. Without an explicit home, each of those
profiles uses `runtime/` under its plugin data directory. With `plugins.isolation: host`, each profile runs in a
separate process, so set distinct homes explicitly.

To keep project files separate too, set a different `homeWorkspace` in each home. Changing homes leaves earlier
publications and session records in place.

## Known limits

- **Use the tools, not the command line.** The agent should make and change artifacts with the three tools. An
  `open-artifacts` command it runs in a shell speaks for harness `cli` unless it passes `--harness hermes`; even then
  it names the session only where `HERMES_SESSION_KEY` is set (not in a classic CLI session). The daemon then takes
  it for another owner than the session's tools, and comments on what it made go there instead of into the chat. The
  skill rendered with `--harness hermes` says to use the tools; with `--form entry` it says only how to begin, as they
  say the rest.
- **No resume.** `caps.wake.resume` is `false`: a wake for a session that is no longer live (a finished
  `hermes chat -q`) waits in the inbox until that session calls a tool again.
- **Session keys are chat keys.** In the gateway a session key names a chat (a DM, a thread). A new conversation in the
  same chat (`/new`) keeps the key, so it keeps the chat's artifacts and their comments.
- **No pages in Hermes.** `host.open` is not answered: pages open in the browser, or as a link.

## Test

```bash
node --test plugins/hermes/test/hermes.test.mjs   # part of npm test; skipped, saying so, without python3
```

It checks `schemas.json` against the daemon's tool definitions and the plugin's hello against the shipped profile,
then runs the plugin in a fake Hermes gateway (`test/fake_gateway.py`) against a real daemon in a temporary
`OPEN_ARTIFACTS_HOME`: the tools and hooks are registered, an artifact is made, the owner's Ask arrives live as a user
turn, a collaborator's never does, and a wake the host refuses is handed to the next turn as data. `test/sample_cases.py`
checks a page's model round with Hermes's model call faked (no model is called): the messages it sends, the refusal
codes, the model choice; and a round goes through the real stdio bridge to the kit's fake daemon and back.
