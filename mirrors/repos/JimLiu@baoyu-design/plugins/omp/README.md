# Open Artifacts for OMP

[中文](README.zh-CN.md)

Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as
folders of files that open in one local page where you view, edit and comment, made by
[OMP](https://omp.sh). Type `/open-artifacts slides a 6-slide pitch for this repo` (or `design …`, `whiteboard …`,
`sheets …`, `data …`, `docs …`, `motion …`, `page …`).

This is an OMP package (`omp-open-artifacts`) with one extension. It is a full adapter (L3) over the Harness API, built
on `@openartifactsai/harness-kit`, and it carries the Open Artifacts runtime (`@openartifactsai/cli`).

## Install

`open-artifacts agents list` shows whether OMP has the plugin and which version (Desktop: **Agent plugins** in the
sidebar). `open-artifacts agents install omp` (Desktop: **Install**) runs `omp plugin install
omp-open-artifacts@<version>`, pinned to the version of that Open Artifacts (OMP fetches it from npm), and after Open
Artifacts is updated, `agents update omp` (Desktop: **Update**) runs it again with the newer version; `agents uninstall
omp` runs `omp plugin uninstall omp-open-artifacts`. Then start a new OMP session. `open-artifacts agents guide omp`
prints the same steps. OMP is found by its `~/.omp` folder and the plugin by its package file there; that, and these
commands, have not been checked against a real OMP install (they are read from OMP's source).

OMP (tested with 19.2.1) on Bun 1.4.4 or later, as OMP needs.

```bash
omp plugin install npm:omp-open-artifacts
```

Then start a new OMP session.

From a source checkout of this repository, after `npm ci`, `npm run build` and `node scripts/build-skill.mjs` (the
runtime the extension starts):

```bash
omp plugin install ./plugins/omp
```

To try it for one run without installing it, use `omp -e ./plugins/omp`. Upgrade with `omp plugin upgrade`.

## Switching from `omp-open-artifact`

Up to 0.22 this package was `omp-open-artifact`, with the `/open-artifact` command. It keeps working until you switch,
and `omp plugin upgrade` brings it one last update, 0.23.0 (see
[Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)). `open-artifacts agents migrate omp`
(Desktop: **Migrate**) installs the new one, then removes the old one. To switch by hand, then start a new OMP session:

```bash
omp plugin uninstall omp-open-artifact
omp plugin install npm:omp-open-artifacts
```

## What it gives OMP

| Part | Does |
| --- | --- |
| Tools `Artifact`, `ArtifactData`, `ArtifactComments` | Registered as OMP tools with the daemon's own schemas, `essential` so they stay in the top-level tool list. Each call names the OMP session, so the artifacts it makes belong to that session. A daemon error fails the call, and its text keeps everything the daemon said (a conflict's current files included). Esc stops waiting for a call; nothing else times a call out. |
| Comments and requests from the page | They reach the session that owns the artifact right away. Your own words become a user message: a new turn when OMP is idle, steered into the running turn otherwise. A collaborator's comment or a system message (a background task's result) becomes an `open-artifacts` custom message that the model reads and that is never taken for your words; it wakes an idle OMP the same way. What was sent while the session was closed comes when you open it again (`omp --resume`). |
| System prompt | The always-on Open Artifacts prompt, added on `before_agent_start` to the system prompt OMP sends: a short one until the session has the tools ([below](#when-a-session-gets-the-tools)). A session without the artifact tools gets none; one with some of them reads only about those. |
| Skill `open-artifacts` | Rendered for OMP (native tools, pages in the computer's browser) into this package's `skills/` folder, which OMP scans as an extension package; an installed copy rewrites it with the installed types once the daemon answers (a source checkout keeps the tracked file). It says how to begin; the tools say the rest. `/skill:open-artifacts` loads it. |
| Command `/open-artifacts <type or template> <what to make>` | Sends the skill and your request as one user message, with the installed types, then the templates, as completions. OMP sends a message without expanding `/skill:`, so the command carries the skill text itself. |
| Session state | `running` while OMP works and `idle` when it has settled, so pages say whether the agent is busy. A loop stop inside a run (OMP's `willContinue`) stays `running`. Files OMP's own `write` and `edit` tools change are reported (`agent.wrote`), so an open page follows at once. |

OMP has no page view of its own: `Artifact {action: "open"}` opens the page in the computer's browser, and the agent
gives you its `view_url` too.

## When a session gets the tools

The three tools and their instructions are about 20,000 characters, in every request. So a session starts with about
1,000: what Open Artifacts is, when something belongs in an artifact, and one small tool, `open_artifacts`, which the
model calls to get the rest. `/open-artifacts`, an `open-artifacts://` address and a comment or request from a page bring
them without that call, in the same request. Once a session has them it keeps them, also with `/resume` and `/fork`; the
extension notes it in the session with an `open-artifacts.tools` entry the model does not see. `/new` starts without them
again. When the model makes the call itself, that is one more request, and the instructions are in the call's answer. A model that
takes no new tools in the middle of a session then reads what it had cached of it again, once.

To give every session the tools from its start, with their whole texts (about 28,800 characters), set
`OPEN_ARTIFACTS_LOADING=always` in the environment OMP starts in, or
`loading: 'always'` when your own extension calls `openArtifacts()`
([all the plugins](../README.md#when-a-session-gets-the-tools)). A tool list that names the artifact tools
(`--tools`, an agent's own) gives them from the start too, as does an OMP whose extensions cannot add tools later.

## Pages that ask a model

A page can ask a model for text (`sample`). When you pick OMP as the page's model source, OMP answers with its own
models and the keys or logins it already has: nothing new to set up. You are asked before a page can use a model at
all, and the Shell shows how much each artifact has used. When OMP's key or login is missing or rejected, the page
tells you to sign in to OMP again; when its text does not fit the model's context, it says so.

The request goes straight to the model, outside the session: it is not added to the conversation, no provider-side
thread is kept, and OMP runs none of its own tools for it (a page's tools run in the page). A page's fast tier uses
your `smol` role, its most capable tier your `slow` role, and its default tier your `default` role (else the session's
model); "the model you use" is the session's. Limits:

- The tiers offered are the roles your settings name when OMP connects to Open Artifacts.
- Images only when the session's model reads them, as of that moment; a role's model that does not read them refuses
  them.
- An OMP without `ctx.models` and `ctx.modelRegistry` does not offer this.

## Where artifacts go

New artifacts go under your own Open Artifacts folder, one folder per project: `~/OpenArtifacts/<project>/<slug>`. OMP
lets its agent write there, and the repository stays clean. To keep them in the project instead
(`<session's folder>/artifacts/<slug>`), run `open-artifacts config set artifactsLocation workspace` in your terminal,
with `--local` for one project only. See [Settings](../../docs/settings.md).

## How it starts the daemon

An OMP session that never makes an artifact starts nothing. When a daemon already runs at session start, the session
connects and attaches, so comments reach it. Otherwise the first Open Artifacts tool call starts the newest compatible
runtime on this computer (this package's `@openartifactsai/cli` is one) and connects. A reconnect attaches the session
again. `/new`, `/resume` and `/fork` change the session id in place: the extension detaches the old id and attaches
the new one on the same connection. `/reload` keeps the session.

The daemon's profile for OMP is `packages/daemon/harnesses/omp.json` (harness `omp`). OMP's bash-tool commands carry
`OMP_BASH_SESSION` (the session id), so an `open-artifacts` command the agent runs through its bash tool is known as
OMP's, and the commands that are the person's (publishing, sites) refuse to run there. OMP's `eval` `sh()` does not
set it: a command run there is not seen as OMP's.

Set `OMP_OPEN_ARTIFACTS_DEBUG=1` to have the extension write what it does to stderr. To check a running session, run
`open-artifacts doctor --harness omp --session <id>` (the session id is in `OMP_BASH_SESSION` in a bash-tool command
OMP runs).

## Build and test

There is nothing to build: OMP loads `src/index.ts` as it is. OMP's API is declared in `src/omp.ts`, so the package
depends on no copy of OMP.

```bash
node --test plugins/omp/test/*.test.ts   # against a fake OMP and the kit's fake daemon (part of npm test)
```

The suite checks the four differences from the Pi adapter: the system prompt goes back from `before_agent_start`, the
skill is written where OMP scans extension packages, `/open-artifacts` sends the skill text itself, and `agent_end`
(not `agent_settled`) says the session is idle.

An installed copy rewrites `skills/open-artifacts/SKILL.md` with your installed types once the daemon answers. Run from
a source checkout of this repository, the extension leaves that tracked file alone (it lists the skill without the
installed types); `node scripts/build-skill.mjs` renders it.
