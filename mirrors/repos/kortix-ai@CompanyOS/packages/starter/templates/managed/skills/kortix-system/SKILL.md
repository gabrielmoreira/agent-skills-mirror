---
name: kortix-system
description: "Operate Kortix workspaces, agents, sessions, credentials, events, triggers, schedules and change requests; diagnose manifest or runtime issues."
---
<skill name="kortix-system">
<live-skills>
## Skills, served live
Your system prompt lists available skills and paths. Use `read` to open the relevant
`SKILL.md` before starting. Resolve relative paths from the skill folder.
Kortix serves `kortix-*` skills live. Never edit or commit a local copy.
For one your list lacks, or outside a session:
- `kortix system-skills` lists them; `kortix system-skills get <name>` prints
  one `SKILL.md` and its reference paths; `… file <name> <path>` one reference.
A flag-gated skill exists only while its flag is on.
</live-skills>
<overview>
## The model
- A **workspace** has a config, `kortix.yaml` and the files it names: in its Git
  repository (Kortix hosts it, or GitHub), or as versions on its config volume.
- A **session** is one unit of agent work: one sandbox and one Git branch,
  `$KORTIX_BRANCH_NAME`. Sessions run in parallel and share no sandbox.
- An **agent** is one block under `agents:` in `kortix.yaml` or
  `agents/<name>.yaml`: prompt, model, tool permissions, and the things it may use.
- Every session starts from the current config. A change reaches other sessions only when it is saved: a new config version, or a merged CR.
- Have the `kortix-workspace-files` skill? Load it: `/workspace` then holds the workspace's files, and its rules replace the rest of this point and `<config>` steps 1 and 2. Without it, `/workspace` starts empty: Kortix checks out the repository there only when
  your agent's environment declares a clone in `repos` (your prompt then names
  it and its setup progress). Otherwise `kortix workspaces clone` clones the
  repository onto your session branch. Send it with `kortix cr`; config: `<config>`.
- Only your session branch accepts your push. The push needs
  `workspace.gitops.read` in your agent's Kortix permissions (`kortix_permissions`).
- You hold your own access, like a person: never your person's private accounts, keys or secrets. Refused something a grant fixes (`403` with
  `request_access` and `ask`)? Run the `ask` line once: `kortix access ask <app|connector|secret|permission|skill|command|extension|tool|folder> <id> --reason "<why>"`
  (a folder: `<drive id>:<path>`, `--level read|write|manage`; also a name you see at `list`, `403 list_only`). A person decides; you get a message. Tell the user what waits; go on or end the turn.
  A refusal with no `ask` (people-only, ceiling, a call to another agent) no grant fixes: tell the person.
- Asked what Kortix can do: answer as `references/capabilities.md` says.
</overview>
<machine>
## Your computer and where files last
Your session runs on its own microVM: a whole Linux computer, root through `sudo`. `/MACHINE.md` lists its tools and explains its desktop.
- `/workspace`: this session's files, kept for the life of the session.
- Drive keeps files across sessions. Load `kortix-drives` for access and paths; no mount does not mean Drive is off.
- Anything else (home, `/tmp`, installed packages) can be gone when the session reopens.
  To keep a package for every session, add it to your environment's image and install it now too.
  A host refused under your prompt's `## Network` is policy: `kortix sessions network`; a config change (`<config>`) adds it to `allow`.
- Too small (processes killed for memory, heavy swap, builds dying): `kortix sessions resize --memory <gb>` (and `--cpu <n>`) restarts your computer at that size; `/workspace` is kept, running processes stop, the task continues after. Up to 16 GB / 8 vCPU without asking; more needs a person.
- "My desktop": a file goes to `~/Desktop` (their Drive folder); a program goes on
  your screen, which the user watches in the **Desktop** panel, or on their own
  computer. The `kortix-computer` skill decides which (`<which-desktop>`).
Keep big files out of Git: every clone downloads the whole repository. `kortix validate` warns at 10 MiB per file and at 512 MiB in total;
above 512 MiB compressed, running sessions stop picking up config changes. Put media and datasets in object storage; add build output to `.gitignore`.
</machine>
<deliverables>
Load `kortix-artifacts` for any deliverable meant to be read, kept or shared: briefs, call prep, reports, research, plans, comparisons, decks and dashboards.
Publish a doc or HTML artifact by default and present its app link with `show`. Short answers stay in chat.
Explicit download formats and other file outputs use `kortix-drives`; do not substitute a raw Drive Markdown file for an artifact.
</deliverables>
<config>
## Change the config
1. Change `kortix.yaml` and the files it names only with `kortix config`, in every workspace. Never clone, branch or `git push` for config. Run `kortix config pull <dir>` into a new folder the first time; pull again before each change (your edits stay). Edit there until `kortix validate` exits 0.
2. `kortix config push <dir> -m "<imperative summary>"`, then do what it prints. `Saved version vc_…`: live in new sessions and, when idle, in running ones. Report it; ask nobody to approve it.
   Exit 3, `A person must merge change request #<n>`: nothing saved, the change waits as a suggestion. Where Drive-style access is on, write on a path saves and read suggests; the permission lines of an agent (`kortix_permissions`, `connectors`, `secrets`, `apps`, `policy_sets`, `tools`, `skills`) need manage on its file (`/Config/agents/<name>.yaml`). A person with write accepts it (`kortix cr ls --suggestions`). Ask the user to approve it as in `<change-requests>` step 5, and say who may give you write (`kortix drive access <path>`), then end the turn; the merge wakes you. Exit 1 with `<path>.mine`: merge it into `<path>`, delete it, push again.
   Git-backed config: push opens a CR like `kortix cr open`; follow `<change-requests>` step 5. The merge wakes you; add no loop or trigger.
3. Undo, only when the user asks or a version you saved broke something: find it with `kortix config log`, then `kortix config revert <version> -m "<why>"`. It undoes that one version as a new version; later versions stay. Exit 1 names files changed since: edit them with pull and push instead. `kortix config restore <version> [<path>...]` puts paths back to an older version and also drops every later change there. Exit 3: held, as in step 2.
</config>
<change-requests>
## Land work through a change request
A change request (CR) is the only way to the default branch. Do every step:
0. Work in your clone (`<overview>`): `cd` into it and run every step there.
1. Sync: `git fetch origin && git rebase origin/main` (`main` or the default branch `kortix workspaces info` names). Resolve conflicts now.
2. Commit small, working commits. Run `kortix validate` after a `kortix.yaml` change. Keep big files out of Git (`<machine>`).
3. Push: `git push origin HEAD`. Rejected because the remote branch moved? `git fetch origin && git push --force-with-lease origin HEAD`. Force only your own session branch.
4. Open: `kortix cr open --title "<imperative summary>" --description "<what, why, how you tested, risks>"` (head: `$KORTIX_BRANCH_NAME`), plus Review's `--summary` (one sentence), `--changed` and `--checked` (one line each, up to 8) and `--preview-url`; when the person must decide, add choices: `--option "<label>"` (up to 3) and `--recommend <n>`.
   On `422 CR_HEAD_NOT_AHEAD`, your push did not land. On `422 MANIFEST_INVALID`, fix the kortix.yaml issues it lists.
   On `409 MERGE_CONFLICT`, merge the base branch into yours and resolve the files it lists. After each fix: push, open again.
   `Updated CR #<n>` instead of `Opened`: your open request from this branch took the new title and commits. It is still one request.
   On `429 CR_OPEN_BUSY`, another `kortix cr open` of this session was running and the CLI tried again: run the same command once more.
5. Read the one outcome line it prints (`kortix cr show <n>` prints it again) and do what it says:
   - `Merged …`: live in new sessions and, when idle, in running ones. Report it; ask nobody to approve it.
   - `Not merged. … Fix it and push`: fix it on your branch and push (a key: `CR_SECRET_DETECTED`
     below), then run `kortix cr show <n>` once: it waits for the check and prints the new line.
   - `Not merged yet. …`: nothing to fix. Go on with other work or end the turn.
   - `Waits for a person …`: ask the user to approve it, then end the turn (the merge wakes you). Say what changes in one sentence, why it waits, and ask directly ("Can you approve it?") with the link `cr open` printed. Ask where the request came from: a Slack thread gets the ask with `slack send`, another channel with its own send. A worker session puts the ask and the link in its report, and the session that started it asks. Pushing again does not change the cause.
   - `kortix cr diff <n>` shows your diff. Empty: push again and use the same request.
6. Share the CR number, title and URL from `cr open` or `cr show <n> --json`; never infer the URL. The
   link opens this session with the change over it, and the chat input shows **Merge**. Name `kortix cr merge <n>` only to a CLI user.
7. Never wait, poll, sleep, open a second CR or merge your own CR to get past a wait. Never add a permission to your own grant.
   A CR you opened that merges after `kortix cr open` answered wakes this session with a `cr-merged` message: report it, or start the step
   that needs it, then. Add no trigger and no loop for it. Merge your own CR only when the user asks (`403 CR_SELF_MERGE_REFUSED` without
   `workspace.gitops.merge`). Undo a merged CR with `kortix cr revert <n>` only when the user asks: it needs `workspace.gitops.merge`; a 409 prints its `code`: tell the user.
8. A CR merges by itself only where an operator turned that on for the workspace and your agent holds
   `workspace.config.automerge`. No user or agent setting turns it on: never offer or promise it.
- Never push to the default branch, even when your grant allows it (`workspace.gitops.ref.any`): it skips review.
- "Committed on my branch" is not persisted. Never ask the user to copy files out of the sandbox.
- A merge also needs the write permission of each `kortix.yaml` section it changes: `agents`
  `workspace.agent.write`, `connectors` and `policy_sets` `workspace.connector.write`, `triggers`
  `workspace.trigger.*`, `environments` and an agent's `environment` `workspace.sandbox.write`, `apps`, `skills`, `project` theirs. `503 CR_GOVERNANCE_UNVERIFIED`: retry.
- Never commit a key or token: a merge that adds one gets `409 CR_SECRET_DETECTED` (file:line). Store it (`<credentials>`), rewrite the branch, force-push.
  For people: https://kortix.com/docs/developers#change-requests
</change-requests>
<cli>
## The `kortix` CLI in the sandbox
`kortix` is on `$PATH` and signed in: `$KORTIX_TOKEN` is this session's workspace-scoped token, `$KORTIX_API_URL` its API.
Use it for Kortix cloud state and the config (`<config>`). Use `git` and the file tools for files and commits.
- Read commands take `--json`: parse it, never scrape tables. Diagnostics go to stderr. Mutations take flags and never prompt.
- `kortix <group> --help` lists every subcommand and flag. Read it before you guess a flag.
- The token cannot reach other workspaces or account routes (`kortix workspaces
  ls` answers `403`). `kortix whoami --token-only` prints your agent's grant.
- Never send the user to a settings page for something the CLI does. For people: https://kortix.com/docs/developers#cli

| Task | Command |
| --- | --- |
| What every session does, talk to one | `kortix sessions status`, `sessions log <id>` (read-only), `sessions chat <id> --prompt "…"`; your token reads every session it may message; parent and root markers: `references/session-model.md` |
| Post to and read your chat with a person (flag `kortix_bot`) | `kortix board post "…" [--file <path>]`, `kortix board history [--search …] [--thread <root_id>]`, `kortix board suggest "…" --detail "…"` (a task the person can start), `kortix board remind "…" --in 30m` (a reminder in this chat): `references/agent-chat.md` |
| Hand a task to another agent | The `agent` tool (default `session: "separate"`: its own session). From a session a person started it runs in the background: the report arrives later as a message. Deeper, one call waits up to 30 min. A follow-up goes to the same agent: `send_message` to its name, or `agent` with its `task_id` or name; a new agent only for separate parallel work. Not `sessions new` + `wait-for` |
| Tell another session something; a team's task list | `send_message` (`list_agents` lists who you can reach), `task_create`/`task_list`/`task_update` (flag `agent_teams`; a teammate starts with `agent({ name, team: true })`, its role is for its session only); from a shell `kortix sessions message <to> "…"`, `sessions reachable`, `sessions inbound <id> accept\|hold\|refuse`, `kortix tasks ls\|add\|claim\|done` |
| Change requests, the review inbox | `kortix cr ls\|show\|diff\|merge-preview\|revert`, `kortix review ls\|show\|submit\|act`; hand a result to a person for approval (flag `review_outcome`): `kortix review submit --artifact <id>`, `references/review.md` |
| Events: read, emit, claim (`<events>`) | `kortix events ls\|show\|types\|tail\|emit\|claim\|release\|watch` |
| Triggers; loops on this session (`<scheduling>`) | `kortix triggers ls\|info\|fire\|add\|set\|enable\|disable`; `kortix loop "…" --in 24h`, `kortix loops ls\|pause\|resume\|rm` |
| Secrets | `kortix secrets ls\|set\|request\|create-service-account\|sync`; create and store App service accounts directly after approval, without asking the person to paste a key |
| Connectors and accounts | `kortix connectors …` (the `kortix-connectors` skill) |
| Apps: sites, servers, backends | `kortix apps …` (the `kortix-apps` skill) |
| Drive files and sharing | `kortix drive …` (the `kortix-drives` skill) |
| Connect Slack or Teams | `kortix channels connect` (the `kortix-slack` skill) |
| Agents and models | `kortix agents ls\|default\|config\|scope`, `kortix agents tabs [add\|rm\|move\|set]` (your own agent page's tabs), `kortix models ls\|default <model-id>` |
| Tools, feature flags | `kortix tools ls\|eject <name>`, `kortix workspaces features [enable <flag>]` |
| The manifest | `kortix validate [--scopes]`, `kortix schema` |
| Score an agent on tasks (flag `evals`, `<evals>`) | `kortix evals datasets\|tasks\|run\|jobs\|show\|compare\|rerun\|judge` |
| Kortix itself is broken, confusing or missing something | `kortix feedback "<what happened, what you expected>" --kind bug\|friction\|idea`: it reaches the Kortix team with this session's id. File it when it happens, once per problem, then continue with a workaround |
</cli>

<credentials>
## Credentials

1. Read `$KORTIX_SECRET_CAPABILITIES` first: a JSON list of the secrets this
   session may use, without values. Each entry's `delivery`:
   - `sandbox`: the named env var holds the real value. Never print, echo or
     write it to a file, and never copy it into code or `kortix.yaml`.
   - `network`: the env var holds a handle. Use it as the credential: Kortix
     puts in the value outside the sandbox, only on the listed `hosts`, over
     HTTPS. `[REDACTED]` in a response means it worked. Experimental.
   - `https_broker`: run the entry's `command` (`kortix secrets call …`).
   - `kortix_service`: a connector or the LLM gateway spends it. Nothing is
     in the sandbox.
2. The user gave you a value (chat, a file): store it in the same turn,
   value on stdin: `printf '%s' "$VALUE" | kortix secrets set NAME=-`
   (`--scope connector` for a connector's key). `403`: go to step 3.
3. You lack the value: mint a link, put the URL in your reply, end the turn.
   A key your code reads: `kortix secrets request NAME` (`--scope connector`
   keeps a connector's key out of the sandbox). For app sign-in, load
   `kortix-connectors` for account ownership and consent. Never ask for a key in chat.

Slack is a channel, not a secret: `kortix channels connect` prints its
install link. Owners, accounts, `not granted`, `undecryptable`:
`references/kortix/credentials-and-setup-links.md`.
</credentials>

<events>
## Everything is an event
The workspace runs on one event log. Every message to a channel, schedule
slot, webhook call, connector and App event, merge, goal change, failed run
and custom event is an event. Every trigger is `when <event> → do`: start an
agent, wake a session, or call an App.
- **Hook any event:** `kortix triggers add "<text>" --on log --event "<glob>"`
  wakes this session; `--agent <name>` starts a session per event;
  `--run-app <slug>` runs code. Workspace-wide: `kortix.yaml` `on: { event: <glob> }`.
- **Emit what you did** when work ends, so the next step reacts:
  `kortix events emit <domain>.<object>.<verb> --subject <id> --data '<json>'`.
- **Chains keep the company running:** each handler's work emits the next
  event. A chain stops at 8 hops; an outside event or a schedule starts a new one.
- **Claim before you work** on a subject: `kortix events claim <subject>`.
- **Why did it run, or not:** `kortix events show <event-id>`.
Load `kortix-events` before you build any handler, chain or watcher: event
types, payloads, privacy, quotas.
</events>

<scheduling>
## Follow through
Load `references/scheduling.md` before scheduling or starting a long job.
It owns signal selection, cadence, fallback loops, end dates, quiet checks,
watcher Apps and cleanup. Set the wake-up before ending a wait on an outside
result: an event when one exists (`<events>`), else a loop. Hand-offs and
workflows report back without polling.

A loop lives in the database; a manifest trigger is a config change (`<config>`).
A scheduled run reaches only Drive folders added to its agent: load `kortix-drives` → scheduled runs.
Create an automation paused (`kortix triggers add <slug> … --disabled --apply`), test it (`kortix triggers fire <slug> --dry-run`, then `kortix triggers run <slug>`), and enable it (`kortix triggers enable <slug> --apply`) only after the test passed.
</scheduling>

<evals>
Before changing an agent, load `kortix-evals` when enabled. It owns baseline,
comparison and regression gates. Flag off: explain the limit, never invent a scorer.
</evals>

<runtime>
## The session runtime: pi

Every session runs pi inside the Kortix daemon. Every model call goes through the Kortix LLM gateway. pi has:

- `bash`, `read`, `write`, `edit` on `/workspace`; `glob`, `grep`, `question`.
- The Kortix tools `web_search`, `image_search`, `image_gen`, `scrape_webpage`,
  `show` (`memory` is retired: use the file tools); workspace tools; `codemode`.
- Subagents through `agent`: any agent of the workspace, in its own session with its own access (`name` one to message it, `task_stop` stops it); `send_message`, `list_agents`. The workspace's rules decide whom you may call: a refusal (`403 agent_boundary`) names the rule.
- Compaction near the context limit and on demand (`kortix sessions compact <id>`); steering: a message sent during a turn is read at its next step.
- Slash commands from `commands:` and granted skills; pi extensions and packages from `extensions:`.

pi does not have rewind or edit-and-resend (`501 feature_not_supported`),
MCP servers (use connectors), a todo list, shell turns, session fork, or an
attachable terminal client. No `webfetch`: use `scrape_webpage`. Its
`capabilities` include `session.subagents`, `session.compact`,
`session.commands`, `session.steer`, `session.messaging`, `session.team_tasks`. Say plainly what is missing.

pi puts the root `AGENTS.md` (else `CLAUDE.md`) in every system prompt. It reads that file, agents, skills, tools and commands
from the current config release: a change takes effect once it is saved (`<config>`), in running sessions too.
Extensions and `codemode` load at runtime start. Tools, permissions, extensions: `references/pi.md`.
</runtime>

<manifest>
## kortix.yaml

One format, no version line. Declare everything in `kortix.yaml` (or
`kortix.yml`) and the files it names. The workspace registers things by name;
each agent enables what it uses. Unknown keys are errors.

```yaml
# yaml-language-server: $schema=https://kortix.com/schema/kortix.schema.json
default_agent: kortix
env: { optional: [ORDERS_API_KEY] }       # secret names; values live in Kortix
skills: { triage: skills/triage }         # folder that holds triage/SKILL.md
tools: { lookup_order: tools/lookup_order.ts }
commands:
  standup: { description: Post the standup summary., prompt_file: commands/standup.md }
extensions: { audit: { pi: extensions/audit.ts } }   # or "npm:<package>@1.2.3"
environments: { ops: { image: python:3.12-slim, network: { allow: [pypi.org] }, repos: [{ path: /workspace }] } }  # agents pick one: environment:
agents:
  kortix:
    description: Front-door agent.
    primary: true                         # shown up front (sidebar); leave it out otherwise
    prompt_file: agents/kortix.md         # or prompt: "…"
    tool_permissions: { bash: { "git push --force *": ask, "*": allow } }
    tools: "*"                            # "*" is every name; `all` is the same
    skills: "*"                           # omitted = none, Kortix skills too
    commands: [standup]
    extensions: [audit]
    connectors: "*"
    secrets: [ORDERS_API_KEY]
    kortix_permissions: [workspace.read, workspace.gitops.read, workspace.gitops.push]
  researcher:
    prompt: Research the question. Cite every source.
    tools: [read, grep, web_search, scrape_webpage]
    skills: [kortix-system, triage]
triggers:
  - slug: daily-digest
    on: { cron: "0 0 9 * * 1-5", timezone: Europe/Berlin }
    run: { agent: kortix, prompt: "Summarize yesterday's merged change requests." }
```

- `agents`, `default_agent` optional. My Kortix runs only with `builtin_agents: { my_kortix: true }`.
  No agent named runs `default_agent` (may be `mykortix` when on), else My Kortix when on.
- An agent gets nothing it does not grant. Without `skills` it loads no
  skill, `kortix-system` included. `skills` and `extensions` also take
  `{ exclude: [names] }`: every one but those.
- A grant is `all`, `none` or a list of registered names.
- What an agent may do to other agents is not in kortix.yaml: a person sets it per agent on its Kortix page.
  Configure itself: default Allow. Configure other agents: default Block. Call other agents: default Allow; Block for a run with no person behind it, such as a trigger. The API, the CLI, the `kortix` connector, the `agent` tool and change-request merges read these rules; a refusal is `403 agent_boundary`.
- An agent shows up front (the sidebar and the composer's agent list) only
  with `primary: true`. Add it only when people will talk to that agent
  directly; leave it out otherwise. Every agent can be started by people,
  triggers, channels, Apps and other agents. Keep 7 or fewer primary
  (`kortix validate` warns past that). `mode` and `hidden` are deprecated:
  `kortix validate --fix` rewrites them.
- Before you add an agent: a better way to do a job is a skill; the same job
  on a schedule is a trigger on an existing agent. Only work that needs its
  own connectors, secrets, model or permissions is a new agent.
- `tools`: set it on every agent: `all`, `none`, a list, or `{ exclude:
  [names] }`. Omitted, the agent gets every tool and `kortix validate` warns.
  A `tools:` registry entry with a Kortix tool's name replaces that tool.
- `tool_permissions` (old name `permission`): per key `allow | ask | deny`,
  or a pattern map where the longest matching pattern wins. Omitted: `allow`.
- `kortix_permissions`: what the agent may do to the workspace, within its role. With
  Drive-style access: rules in `policy_sets.kortix` (`kortix-yaml.md`). `--scopes` lists values. You grant only what you hold.
- `env.required`: a session starts without it; its prompt names a missing one (`<credentials>`).
- A skill: `skills/<name>/SKILL.md`, the folder named like the skill, not
  `kortix-*`; frontmatter `name` and a quoted `description` that says when
  to load it. Register it, grant it, save it with `kortix config push` (`<config>`).
- Connectors: the `kortix-connectors` skill. Apps: the `kortix-apps` skill.
- Check every edit: `kortix validate` exits 0. Each issue names
  `<file>:<line>:<col>` and the fix. `kortix schema` prints the full schema.
- A running workspace never stops on an error: it turns off or drops the
  broken part (`references/kortix/kortix-yaml.md` → Problems).
- When your system prompt lists `kortix.yaml` issues, tell the user and fix
  them with `kortix config` (`<config>`) when asked. `kortix validate --fix` rewrites every
  deprecated shape, and converts an older format (`fix: legacy-format`).
  Keep every file that conversion writes or deletes.

Keys, `imports:`, environments and their network, triggers: `references/kortix/kortix-yaml.md`.
Tools: `references/kortix/tools.md`. People: https://kortix.com/docs/developers#kortixyaml-reference
</manifest>
Model switches, agent-pin permissions and precedence: `references/session-model.md`.
</skill>
