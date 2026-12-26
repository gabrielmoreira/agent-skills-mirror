---
name: kortix-connectors
description: "Load to discover, install, connect, select accounts, govern, or call external systems through Kortix connectors."
---

<skill name="kortix-connectors">

<model>
| Concept | Meaning |
| --- | --- |
| Profile (connector) | One transport to an app (for example Linear/MCP), installed once per way; its slug identifies calls. |
| Account | Call identity: workspace-shared or member-private sign-in; several per profile. |
| Rule/policy set | Named tool rules for one agent on a profile, assigned in `agents.<name>.policy_sets`. |

First matching layer wins: workspace `policies:` (unoverrideable) → agent's profile rule set →
profile base `policies:` → `sensitive: true` approval → `policy.default_mode`.
Gateway holds credentials, enforces, executes and audits; sandbox holds only `KORTIX_TOKEN`.

Every connector declares the events it emits, next to its actions: `kortix events catalog` lists them all, by source (Kortix, each channel, each App connector). A connected app's events (a new email, an issue) are workspace events, `connector.<app>.<type>`, once a connector event trigger subscribes to them (`kortix triggers events --connector <slug>`, flag `event_triggers`). An App connector's events land as `connector.<slug>.<type>` when it posts them. Hook any of them: `kortix-events`.
</model>

<fast-path>
1. **See what exists.** `kortix connectors ls`: slugs, status, and an
   `ACCOUNTS` column.
2. **Add an app the workspace lacks**, then let the human sign in. In a Kortix
   chat, show one `ConnectApps` card with every app they need (syntax: the
   `kortix-genui` skill): each row starts its own sign-in, so skip `connect` and
   paste no link. Outside a Kortix chat (Slack, email, a terminal), hand them the link:
   ```sh
   kortix connectors catalog <name>          # `installed as <slug>` = it is already here
   kortix connectors catalog install <id>    # e.g. kortix:linear, kortix:gmail; live at once
   kortix connectors connect <slug>          # prints the sign-in link for the human
   ```
   Install prints the next step. `Ready` means no sign-in is needed: call it.
   Exit 3 means the app is already installed: use that slug. When the human
   finishes signing in, Kortix tells you; do not mint a second link.
   For an account the whole workspace uses, `connect <slug> --owner workspace`
   (in a card: owner `workspace`).
   A trigger or automation runs only on that shared account: for one, mint
   the `--owner workspace` link (tool: `for_trigger=true`) and only that one.
   Never post a private link first and a shared one after it.
   Every member may connect their own account. A shared one
   (`--owner workspace`) needs `workspace.connector.connections.manage`: a
   declared agent holds it through its `kortix_permissions`, My Kortix through
   its person's role (an owner, admin or manager). A refusal names the missing
   permission and who holds it.
3. **Pick the account** (see `<accounts>`). With 2 or more accounts, pass
   `--account "<label>"`.
4. **Read the action before calling it.** `kortix connectors show <slug>.<action>`
   prints its input schema. The description says which filters run on the
   server.
5. **Call it. Send list-shaped results to a file.**
   ```sh
   kortix connectors call <slug> <action> '<json>' --account "<label>" --out /tmp/<name>.json
   ```
   The file holds `{ ok, account, data: { result: … } }`. `--out` prints the
   shape; read it before you write a query. Filter on the server with the
   action's own filters or the provider's search/query action. Do not
   download everything to filter it. Paging, attachments and GraphQL field
   selection: `references/calling.md`.
6. **Analyze in a script.** One `jq` expression for a lookup. For grouping,
   date windows or several metrics, write one `bun -e` or `python3` script.

Other reads: `kortix connectors discover "<intent>"` searches actions;
`kortix connectors policy <slug> effective` shows what each tool does for you
and which layer decided.
</fast-path>

<kortix-built>
Kortix serves its own connectors with no sign-in: **Kortix Toolbox** (paid
data and generation tools billed to credits: search, scraping, people and
company data, SEO, social, market data, image and video generation) and, where
the workspace turned it on, **Kortix Vault** (each agent's logins, passwords and 2FA codes). A paid tool the workspace has no account for: Toolbox first, before
asking a person for an API key. Kortix and Kortix Toolbox are in every
workspace and every agent holds them, whatever its `connectors:` list: their
rules decide (Allow, Ask, Block). Actions, steps and the sign-in flow:
`references/kortix-built.md`.
</kortix-built>

<accounts>
List uninspected profiles with `kortix connectors accounts <slug>` (default first).
Never infer account count from `get_profile`/`whoami`: those describe only the selected account.

| Accounts | Action |
| --- | --- |
| One | Call. |
| Several, human named one | `--account <label|id|me|project>`; `me` = private default, `project` = shared default. |
| Several, unclear | Ask. No selection/default → `account_required`; human pins with `accounts <slug> --default <label>`. |

Read result `account`; report the identity when relevant.

**Which agents can call a profile** is two gates, and both must pass: the
agent's grant (`connectors:` in kortix.yaml) and an account the agent may use.
A shared account limited to named agents
(`kortix connectors connections share <connection-id> --agent <name>`) refuses
every other agent, so a grant alone does not mean the agent can call.
`kortix connectors agents <slug>` answers both. Per agent (`--json`):
`may_use` (granted, and a shared account allows it), `can_call` (it can call
now) and `blocked_by` (`not_granted`, `no_account`, `not_signed_in`,
`policy_set_missing`). Per shared account: `allowed_agents`. Answer "who can
use X" from `may_use` and `can_call`, never from `granted` alone, and say
when the only allowed account still needs a sign-in. A private account
reaches an agent only in its owner's private sessions: it is counted in
`private_accounts`, never credited to an agent.

Example: two Gmail mailboxes and “check my gmail” → ask which. For “the work one”,
pass its label in `--account` and report “Checked <work label>”.

**Another account** ("connect my other Gmail"): mint a link with a label,
`kortix connectors connect <slug> --label "Personal Gmail"`. The human names
the account and chooses who can use it; you are told its name. Never install
a second profile to get a second account.

**Phone** numbers are accounts of `kortix_phone`. Kortix fills in the number you
text and call from; name it with `--account` when the workspace has several:
```sh
kortix connectors accounts kortix_phone
kortix connectors call kortix_phone send_message '{"to":"+14155550123","text":"On it."}' --account "<number or label>"
kortix connectors call kortix_phone place_call '{"to":"+14155550123","mode":"agent"}'
```
A number on "replies only" texts and calls only people who reached it first.
`"mode":"socket"` returns `audio_url`: a WebSocket URL with the call's live
audio that you, or any client you give it to, connect to (PCM16LE, 16 kHz).

**Email** inboxes are accounts of `kortix_email`. Kortix fills in `inbox_id`:
```sh
kortix connectors accounts kortix_email
kortix connectors call kortix_email reply_message \
  '{"thread_id":"<thread-id>","message_id":"<message-id>","text":"Reply text"}' \
  --account "<inbox address>"
```
</accounts>

<approvals>
For writes with id-only args, pass `--reason "<what this does>"` for the approver:
`send_draft` needs recipients/subject/body; deletion needs what goes.

A held call returns `approval_url`: share it, then stop the turn. Approve
runs the call once, as you, and your next prompt carries the result. Do not
repeat the call: a repeat while it waits returns the same `execution_id`. A
deny, and any message with it, also arrives as your next prompt. A deny with
a message is an instruction. `kortix review show call:<execution_id>` shows
the decision and `detail.run` (the run state and a redacted result).

Read `approval_instructions` every time. When the response has no
`runs_on_approval` (an older or unscoped token), approval alone does not run
the call: when the prompt says approved, repeat the exact same call (same
arguments and `--account`) within 15 minutes, and that call runs once. In a Slack or Teams session Kortix posts the
approval card in the thread (`approval_instructions` says so): do not repost
the link.
</approvals>


<adding-connectors>
Search the catalog first:

```sh
kortix connectors catalog gmail                     # one row per app
kortix connectors catalog crm --kind mcp,composio   # kortix, mcp, composio, openapi, graphql
kortix connectors catalog notes --one-click         # apps the human connects by signing in
kortix connectors catalog show kortix:gmail         # every way to connect it + its tools
```

Ways to connect, best first (the first is marked `recommended`):

0. built by Kortix (`kind: kortix`): the channels Slack, Microsoft Teams,
   Email, Telegram, Discord and Phone, and Computer. They are never installed. The
   human sets them up: `kortix channels connect` (Slack; `--platform teams`),
   `kortix channels email inboxes add`, `kortix channels phone add`, Telegram and Discord on their web
   pages, Computer
   with `npx --yes @kortix/agent-tunnel@latest connect` on that machine or
   the desktop app;
1. a one-click MCP server: the vendor's own, or Kortix's own for Gmail,
   Google Calendar, Drive, Docs and Sheets (`kortix:gmail`,
   `kortix:google_calendar`, …: Composio's tool names and arguments, so a
   Composio skill or rule works unchanged); the human only signs in;
2. Composio: a third-party partner that runs the sign-in (one click);
3. an MCP server that needs the human's own OAuth app or key, then the REST
   (OpenAPI) and GraphQL APIs: they need a key or token after install.

```sh
kortix connectors catalog install kortix:linear
kortix connectors catalog install kortix:gmail --name "Support inbox"
kortix connectors catalog install <id> --way <way-id>
```

Install is idempotent (same app/way → exit 3 + existing slug).
`--new-profile` requires a human request. Different transports (Stripe MCP vs REST)
are separate profiles with different tools/sign-ins.

Prefer vendor MCP over Composio. The catalog is an incomplete index, not an allowlist.
For `catalogue has no URL`, obtain the URL from vendor docs/human, then
`kortix connectors catalog install <id> --way <way-id> --url <url>`.
For a missing app, find vendor MCP (developer docs/registry.modelcontextprotocol.io)
or OpenAPI spec, then add:

```sh
kortix connectors add acme --provider mcp --url https://mcp.acme.com/mcp --transport http --apply
kortix connectors add acme --provider openapi --spec https://acme.com/openapi.json --apply
```

Without `--apply`, `add` edits the `kortix.yaml` of the folder you are in
(`kortix config pull <dir>`; `/workspace` has none at boot), saved with `kortix config push` (`kortix-system`). A
server URL that neither the catalog publishes nor the workspace already has
needs a one-time approval of that exact URL: the answer is
`custom_connector_needs_human` with a `setup_url`. Hand the human the link;
it opens the server prefilled, and adding it is the approval. Do not retry.

Credentials: load `kortix-system` → `<credentials>` for secure intake; use
`--scope connector` and bind the stored key with `kortix connectors secret <slug> NAME`.
Connector-specific OAuth setup:
- OAuth2 client credentials (an OpenAPI or HTTP API with a client id and
  secret): `kortix connectors credential <slug> --oauth2-client-credentials
  --token-url <url> --client-id <id> --client-secret-from - [--scope "<a b>"]`,
  secret on stdin. Kortix fetches and refreshes the tokens.

If the catalog and the web have nothing, build the connector yourself as an
App (`<build-your-own>` below).
</adding-connectors>

<build-your-own>
A workspace App can be a connector: Kortix treats it like any other. Use it
when no connector exists for a system, or one lacks the events or actions you
need.

1. `kortix apps launch --template connector --name <slug>` writes
   `apps/<slug>/`: `server.js` (the contract; do not edit) and `connector.js`
   (edit: `events`, `actions`, optional `poll`).
2. `events`: `{ type: 'deal.won', title, description, subject: 'deal:<id>',
   data: { amount: { type: 'number', description } } }`. Each lands in the log
   as `connector.<slug>.<type>`. `actions`: `{ '<name>': { title, description,
   risk: 'read' | 'write' | 'destructive', input_schema, run(input, account, caller) } }`.
   `account.credential` is the connector account's credential, for that one
   call: never store it. `caller` is who asked, verified by the server:
   `caller.userId` is the caller (a person, or the agent's service account),
   `caller.agent` names the agent and `onBehalfOfUserId`, who asked (null for
   a person's own call), and
   `caller.approval` (`executionId`, `approvedBy`) is set when a person
   approved the call first. `write` and `destructive` actions ask a person
   by default; mark an action `destructive` when only an approved call may
   run it, and check `caller.approval` in `run`.
3. `kortix apps deploy apps/<slug>`, then declare it in kortix.yaml and ship:
   `connectors: - slug: <slug>, provider: app, app: <slug>` (add `auth:` when
   accounts carry a credential). Kortix reads `GET /kortix/connector` on every
   deploy of the App.
4. Push events from the App: `POST ${KORTIX_APP_EVENTS_URL%/events}/connector-events`
   with `Authorization: Bearer $KORTIX_APP_TOKEN`, body `{ events: [{ type, id,
   subject, data }] }` (at most 50; `id` deduplicates for 30 days; only declared
   types). Or poll: a trigger `--every 5m --target-app <slug> --target-path /tick`
   runs `poll({ listened, account })`; `account.credential` is the connector's
   default shared account, for that poll only (`GET …/connector-account`). The
   server posts only the types some trigger listens to (`GET …/connector-subscriptions`).
5. React: `kortix triggers add <name> --type log --event "connector.<slug>.deal.won"
   --prompt "…{{ event.data.amount }}…" --apply`. Call: `kortix connectors call
   <slug> <action> '{…}'`, under the same grants, policies and approvals as any
   connector.

The events read under the App's access policy: a private App's events reach
only its owner's triggers.
</build-your-own>

<policy-sets>
A rule set is a named rule list on one profile (`connectors[].policy_sets`).
Give an agent one with `agents.<name>.policy_sets: { <slug>: <set> }`. A
caller with no set (a person's token, a script, a trigger poll) gets the base
rules. A subagent in your session (`agent` tool, `session: "same"`) runs
under your set; a named subagent in its own session runs under its own
agent's set.

```yaml
connectors:
  - slug: gmail
    provider: mcp
    url: https://google.mcp.kortix.com/gmail
    policy_sets:
      read_only:
        description: Read and search, never send
        policies:
          - match: /^(send_|reply_to_thread$|forward_message$)/   # every way Gmail sends
            action: block
agents:
  support:
    tools: "*"
    connectors: [gmail]
    policy_sets:
      gmail: read_only
```

Each command commits `kortix.yaml` on the default branch and syncs:

```sh
kortix connectors policy-sets gmail ls                                  # sets + the agents that use each
kortix connectors policy-sets gmail create read_only --template read-only   # or ask-before-writes
kortix connectors policy gmail --policy-set read_only set "/^(send_|reply_to_thread$|forward_message$)/" block   # ls, set, rm, clear
kortix connectors policy gmail effective --policy-set read_only         # what each tool does now
kortix connectors policy-sets gmail rename read_only readonly           # agents move with it
kortix connectors policy-sets gmail rm readonly                         # refused while an agent uses it
kortix agents scope support --policy-set gmail=read_only                # gmail=base removes the entry
kortix connectors agents gmail                                          # who can call gmail, through which account, with which set
kortix connectors rules                                                 # every agent × every profile
```

- **A rule about an action covers every tool that does it.** List the
  profile's tools first (`kortix connectors catalog tools <app>` when no account
  is signed in, else `policy <slug> effective`). Gmail sends through
  `send_email`, `send_draft`, `reply_to_thread` and `forward_message`, so
  `send_*` alone leaves replies and forwards free.
- **A rule for everyone goes in the base rules** (`kortix connectors policy
  <slug> set "<match>" ask`, no `--policy-set`). A rule set binds one agent
  only: you, the person's own token and every other agent keep the base rules.
- Say what a rule does only after `policy <slug> effective` shows it.
- `--template read-only` blocks every tool that is not a read;
  `ask-before-writes` asks for them. Unknown-risk tools count as writes.
  Check the result with `policy <slug> effective`.
- A name is `[a-z0-9][a-z0-9_-]{0,63}`; `base` is reserved. Channel profiles
  and `computer` hold no sets.
- Changing any agent's `policy_sets` needs `workspace.agent.write` AND
  `workspace.connector.write`. Without both in your own grant you cannot change
  any entry, your own included (`403 agent_grant_escalation`): ask the human.
- `list_connectors` (MCP) shows `policy_set` per profile: the set YOUR agent
  runs under, `null` for base rules.
</policy-sets>

<sdk-workflows>
Use `@kortix/sdk` for dependent calls, pagination, branching, retries, reusable
scripts and all App/backend/program code. Load `references/sdk.md` for client
setup, typed calls, examples, result envelopes and ambiguous-write handling.
Use `bun run path/to/script.ts`; never put provider credentials in code.
</sdk-workflows>

<from-apps-and-backends>
Load `references/sdk.md` → “Calling from an App, a backend, or a script”
before writing integration code. It owns client setup and credential scope:
viewer identity per request for interactive Apps; human-provisioned service
accounts for unattended jobs (shared accounts only); workspace-bound PATs for
external programs. Never substitute a provider key or a shared personal token
for the viewer. Load `kortix-system` → `<credentials>` for secure intake.
</from-apps-and-backends>

<rules>
- Decision order: workspace rules → your rule set → base rules → sensitive →
  default mode. A `policy_block` (with `policy_set` when your set decided)
  or `policy_set_missing` is final: tell the human which set blocked which
  action. Never route around it through another profile, account, or raw key.
- A profile is not an account. Asked which or how many accounts exist, list
  them with `kortix connectors accounts <slug>`.
- Install an app once per way. Another account → `connect --label`. Other
  rules for one agent → a rule set. Never a duplicate profile.
- Treat `denied`, `not_shared`, `needs_auth`, `account_required`,
  `tool_error` and `ok: false` as real outcomes. `call` exits 1 on them. Do
  not retry blind.
- Use the CLI for one-off actions; `@kortix/sdk` for durable workflows and
  for App, backend and program code. Never use raw provider tokens.
- Confirm irreversible work before a destructive call.
- `rm --apply`, `add --apply`, `catalog install` and the `policy` and
  `policy-sets` commands change `kortix.yaml` on the default branch at once,
  with no change request. Run them only for what the human asked. Otherwise
  edit `kortix.yaml` in a `kortix config pull` folder and save it with
  `kortix config push` (do what it prints: `kortix-system`); a change to
  `connectors`, `policies` or `policy` needs `workspace.connector.write`.
- Never write a key, token or password into a file: code, `kortix.yaml`
  (`headers:` included) or `.env`. Store it with `kortix secrets set` or
  `kortix secrets request` (Credentials above). A change request whose commits
  add one does not merge (`409 CR_SECRET_DETECTED`).
</rules>

</skill>
