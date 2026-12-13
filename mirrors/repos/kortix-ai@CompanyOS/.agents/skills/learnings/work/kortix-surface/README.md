---
title: One Kortix surface: catalog, connector, SDK, CLI, MCP
status: phase 1 built (9dc091f72e); phase 2 in progress
owner: unassigned (overlaps the tool-parity work on branch tool-surface-parity)
updated: 2026-11-27
---

# One Kortix surface

Marko, 2026-11-27: "we want the cleanest design e2e for all things,
flawlessly." Every way to act on Kortix (agent tools, MCP, the CLI, the SDK,
connectors) is a client of one operation catalog; every capability an agent
has is a connector behind one gateway.

## Layers

1. **API routes:** the truth. Handlers plus the IAM check on every call.
2. **Operation catalog:** generated from the routes. Each operation has a
   stable id, input and output schemas, and the IAM action it needs.
3. **SDK:** one generic `call(operation, args)` and a typed client generated
   from the catalog.
4. **The `kortix` connector:** the same catalog seen as a connector in the
   gateway, served in-process, acting as the calling session.
5. **Clients:**
   - MCP: three verbs over every connector (`find_actions`,
     `describe_action`, `call_action`) plus featured actions generated from
     the catalog. Today's hand-written tools become `kortix` connector
     actions; `call_api`, `search_api`, `describe_api` are aliases for a
     deprecation window.
   - Agent tools: the same verbs; the `kortix_*` tools become featured
     actions with cards.
   - CLI: commands generated from the catalog (names, flags, help from the
     schemas); only machine-local commands are hand-written (`login`,
     `worktree`, `ship`, `tui`, `self-host`, `doctor`, streamed file
     transfers).

## Permissions

- Every agent keeps its own identity: a service account and a
  session-bound token.
- Ceiling: the IAM role bound to that service account.
- Scopes: the agent's rule set on the `kortix` connector (allow, ask, block
  per IAM action), the same format as every connector's rules. It replaces
  `kortix_permissions`; old lists read as "allow these, block the rest".
- The API enforces role and rules on every call with an agent token, by any
  path: block is 403, ask creates a held call and answers 202 with the
  approval link. The no-self-raise check stays on every rule-set write.
- Keys an agent mints carry the minter's limits and its id; revoking the
  minter revokes them. With that, minting leaves `HUMAN_ONLY`; paying and
  deleting the workspace or account become "always ask", never "allow".

## Order

1. **Done (9dc091f72e):** the operation catalog: 1,000 operations, 118
   exclusions, enforced by `unit-operation-catalog.test.ts`.
2. **2a, built and verified.** The API knows each request's operation and
   decides allow or block for every agent-session token (design below).
   Flows `WS-AUTH-17` (new) and `WS-AUTH-5/8/15`, `SCOPE-5`, `CR-15`,
   `AGP-1…14` pass.
3. **3, built.** The `kortix` connector from the catalog, in-process
   (`connectors/kortix-agent/kortix.ts`); find and describe are the gateway's
   own. `execute` lands with MCP (phase 5). Flow `WS-AUTH-18`.
4. **2b, built.** "Ask": the gate hands the request to the gateway as a
   `kortix` call; held, approved, run once. Flow `WS-AUTH-18`.
5. **2c, built.** Session trust in `project_sessions.metadata.trust`
   (`shared/session-trust.ts`). Email, Discord, Telegram and chat question
   answers mark the session untrusted; Slack and Teams do unless
   `*_REQUIRE_USER_IDENTITY` resolved a linked member. A session created,
   forked or spawned by an untrusted one is untrusted. The gate and the
   gateway apply the untrusted rules (`untrustedDecision`). Flow
   `WS-AUTH-19`.
6. **2d, built.** Phone: `KORTIX_PHONE_SMS_PREFIXES` (calling codes) and
   `KORTIX_PHONE_SMS_DAILY_CAP` (per account per UTC day, counted in the
   account state before the send).
7. **4, built.** SDK `callOperation(id, args)`, `listOperations()`,
   `kortix.call`, `kortix.operations` over a catalog the catalog script
   generates (`packages/sdk/src/core/rest/operations.generated.ts`, checked
   by `--check`). Typed per-operation inputs and outputs are not generated
   yet: `OperationId` is a typed union, arguments and results are not.
8. **5, built.** MCP: `find_operations`, `describe_operation`,
   `call_operation` (by operation id, in-process as the caller) replace
   `search_api`, `describe_api`, `call_api`; the `kortix` CLI-runner tool and
   `mcp/cli.ts` are removed; `initialize` instructions name the verbs. The
   featured actions are the session tools that already exist
   (`start_session`, `read_session`, `send_message`, `run_command`, files).
   No server-side `execute`: a program over the catalog runs with
   `run_command` in a session box, where the CLI and the SDK are; an
   in-process code runner in the API is attack surface with no gain.
   Flows `MCP-1/3/4/5`.
9. **6, built (generated layer).** Every operation id is a CLI command
   (`kortix secrets.set --body …`, flags = parameters, workspace from
   context, JSON out, exit 3 = held for approval); `kortix ops` finds and
   describes them (`apps/cli/src/commands/operations.ts`). Flow `CLI-OPS`.
   **Not done: removing hand-written commands.** They add tables, prompts,
   streaming and file transfer that a JSON command lacks, and dozens of
   flows drive them; each one is removed only after a parity check of its
   output against its operation command. Next step: list the hand-written
   commands that are a single GET or POST with no rendering beyond JSON.
10. **7a, built.** `HUMAN_ONLY` is "always ask": the rule decision answers
    `require_approval` (`source: always_ask`) for every HUMAN_ONLY action; a
    workspace rule can block it, never allow it. The approved held run
    carries `approvedExecutionId` (signed `x-kortix-caller` → in-process auth
    → actor context), the only thing that passes `authorize`'s HUMAN_ONLY
    wall. The default agent ceiling holds the HUMAN_ONLY actions (approval
    gates them). `keys.create`, `iam.service_accounts.create`,
    `cli_tokens.*`, `gateway.keys.*`, `workspaces.delete` and
    `workspaces.transfer` are `agent` operations now; billing checkout stays
    people-only (a browser flow). A key an agent mints acts as that agent
    (`agent_key_acts_as_minter` otherwise). The gateway makes the same
    `decideKortixOperation` decision as the gate for `kortix`, so both paths
    hold the same calls. Flows `WS-AUTH-20` (mint, approve, key acts as the
    agent; `acts_as: me` refused at the run), `WS-AUTH-5/8`, `SCOPE-5`,
    `AGP-5`. **Not done:** revoking the minter does not revoke its keys yet
    (needs a `minted_by_token_id` column).
11. **7b, built (held calls everywhere).** Every write the CLI makes
    through its one API client (`apps/cli/src/api/client.ts`) turns a 202
    `pending_approval` into `PendingApprovalError`: the command prints the
    approval link (or a `{"kortix_error":{"kind":"pending_approval",…}}`
    line) and the process exits 3 when held calls were its only trouble
    (`exitCodeFor`). The nine `kortix_*` sandbox tools render that as a
    `needs_you` card with the approval link, and tell the model not to
    repeat the call (`platform.ts` `cliError` / `fail`). Flow `WS-AUTH-18`,
    test `platform-tools.test.ts`.
    **Kept, on purpose:** the tools still drive the `kortix` CLI. The CLI is
    the sandbox's SDK host and carries client logic (`triggers add`,
    `connectors connect`, `sessions chat`); a tool rewritten onto raw
    operations would duplicate that logic in a host. A tool command that is
    one API call can move to its operation command (`kortix <id>`) when its
    card is checked in the browser.

12. **Unified (Marko, 2026-11-29: "1 unified SYSTEM").** The rules page
    reads `decideKortixOperation` for `kortix` (people-only operations
    "always ask", Allow disabled); rules on platform connectors save (first
    rule adds the kortix.yaml entry). In a session the approval card is the
    one place to decide: the agent gets no `approval_url`. The built-in web
    tools call Kortix Toolbox through the gateway (`kortix_toolbox`, a
    platform connector in every project, `call_tool` asks by default);
    `/v1/router/{tavily,serper,firecrawl}` stays for old images and ejected
    copies only. treg is a subprocessor from 2026-11-29 (prod from
    2027-01-05, `tregNoticeServed`). PR #13290.

13. **One access model (Marko, 2026-11-29: "HUMANS & AGENTS … treated
    nearly identical"; "BE BOLD & TAKE STANCE").** See "Phase 8" below.

## Phase 8: one access model for people and agents

Problem (2026-11-29, read in the browser on the worktree stack): three
places limited what an agent may do on the Kortix API, in two vocabularies.
Agent › Access › "Kortix permissions" (an IAM-action checklist), Agent ›
Connectors › Kortix (a switch that changed nothing for a direct call), and
Connectors › Kortix › Tools & rules (operation ids, which a direct call did
not read until `38d721c635`). An agent's role, the real maximum, had no UI
in a one-project workspace (every new workspace): `ProjectAgentAccessList`
renders only for legacy multi-project accounts. So every agent ran at the
default maximum, and the checklist was the only limit anyone could set.

Stance: every principal, person or agent, answers three questions with the
same words.

| | Person | Agent |
|---|---|---|
| Role: the most it can reach | account role, Members | its role, Members (new), agent page › Role |
| Connectors: what it works through | its own accounts | the connectors it is given; Kortix is one |
| Rules: Allow / Ask / Block per tool | none (a person approves) | per connector, the base rules or a set |

Decisions:
- **Members lists people and agents.** Agents get a row each, with their
  role or "Default for agents", changed with the same role dialog.
- **The agent's "Kortix permissions" view becomes "Role".** Old links
  (`?view=permissions`) open it.
- **Kortix is a connector on the agent page.** Its switch is
  `kortix_permissions`: on = `"*"` (role and rules decide), off = `none`
  (the manifest default, unchanged: an agent with no key stays denied).
  A specific list still works and reads "Limited by kortix.yaml (N
  actions)" with a "Use rules instead" action that writes `"*"`. Nothing
  widens without a person choosing it.
- **Kortix Toolbox is built in for every agent:** no switch, rules only.
  `agentMayUseConnector` grants `kortix_toolbox` like `kortix`, so the
  built-in web tools work for an agent with a `connectors:` list.
- **A built-in connector's page has no Accounts tab.** A call acts as its
  caller; there is no account to add. It opens on Tools & rules. The list
  of built-in slugs is `@kortix/shared/built-in-connectors`, read by the
  API grant check and the UI alike.

Done 2026-11-30 (`38d721c635`, `089a9f2752`, `e76debf71c`): the gate reads
the Kortix connector's rules and the agent's set; Members lists agents with
their role (`WorkspaceAgentRows`, `AgentRoleDialog`); the agent page's Access
is Role, Connectors, Secrets, Apps, Drives, and Skills to Tools moved to
Abilities; the Kortix switch writes `kortix_permissions`; built-in
connectors have no Accounts or Settings tab. Checked in the browser: role
set from Members (`POST …/iam/assignments` 201) and reset from the agent
page (`DELETE` 200); Kortix off saves no key, on saves `"all"`; a legacy
list shows on Role and Connectors and "Use role and rules" saves `"all"`.

## Phase 9: an agent's access is accounts, each with its rule set

Marko, 2026-11-30: "add CONNECTOR Account & Ruleset for access to that
account respectively for the Agent that gets this connector"; several
accounts per agent per connector, one default; stored in the database.

Model:
- **Account**: who a call runs as (a connection). Database.
- **Rule set**: a reusable template on the connector (`connectors[].policy_sets`,
  kortix.yaml). It holds no account.
- **Access**: agent × connector × account → rule set, one default per agent
  and connector (`agent_connector_access`, migration
  `20261203135201000_agent_connector_access.sql`). A built-in connector has
  one row with no account.

Enforcement (one path): the rows join the agent grant on every request
(`connectors/agent-access.ts` `joinAgentConnectorAccess`, at the three
places a connector principal is built). With rows for a connector:
`agentMayUseConnector` grants it; `resolveActiveConnectorConnection` runs
the call only as a given account (named, else the default row); the gateway
re-derives the rule set from the resolved account (`policySetForAccount`);
the direct Kortix API gate reads the agent's Kortix row. Without rows,
nothing changed: kortix.yaml and the accounts' sharing decide.

API: `GET …/agents/{agent}/access`, `GET …/connectors/{slug}/access` (one
read model, `agent-access-view.ts`: source, accounts with sets, runs_as,
problem), `PUT …/agents/{agent}/access/{slug}` (people only; a private
account only by its owner; audit `connector.agent_access.set`). Flow
`CONN-AGENT-ACCESS`.

UI: one list (`packages/ui/src/customize/access/connector-access.tsx`) on
Agent › Connectors and Connector › Agents: "Runs as Sales team · Rules: Read
only" per account; a click opens the panel (accounts, a rule set each, the
default, Add account, Remove access). Removed: the agent page's catalog grid
of switches, its rule-set pickers, the "Give to agent" menu on the rule-set
strip, the old Agents tab switches.

Open: an agent cannot set access yet (the PUT is people-only until the grant
non-escalation check covers accounts); the CLI reaches it only as the
generated operation commands.

## Phase 10: the connectors screens say one thing each

Marko, 2026-11-30: controlling connectors and tools was "super weird",
adding a connector was unclear, and rule clicks saved one by one ("mass 1
CLICK save"). He handed the design over ("u decide it all").

Words, used the same on every screen: **Connector** (an app the workspace
added), **Account** (who a call runs as), **Rules** (Allow, Ask, Block per
tool; a **rule set** is a named set reused by many agents), **Access** (an
agent's accounts on a connector, each with its rules). "Tools & rules",
"Approval rules" and "Base rules" became Rules, Workspace rules and Default
rules. The agent page's own "Tools" became "Sandbox tools".

Screens:
- Settings › Connectors: a table of what the workspace added
  (`connectors/connector-table.tsx`; accounts and agents come from
  `GET /connectors/projects/{id}/access`, op `connectors.access_view.get`).
  The catalogue is not in this list.
- Add connector: one dialog (`AddConnectorDialog` in `connectors-page.tsx`)
  with the catalogue and "Other ways". The Connectors page and an agent's
  Connectors view open it. It closes when the new connector's page opens.
- A connector's page: a one-line meta under the name; tabs Accounts, Rules,
  Agents, Settings.
- Rules: a draft (`connector-tools.tsx`), one `PUT` per Save, a leave guard,
  filters All / Ask / Blocked / Set here.

- Access: one inline table on Agent › Connectors and Connector › Agents
  (`access/connector-access.tsx`): a row per connector (or agent) with a
  switch, the accounts it runs as (radio = default, × removes, + Add
  account) and the rules per account. No dialog. Edits are a draft
  (`access/use-access-editor.ts`); the agent page's own Save bar writes
  kortix.yaml and every changed access row in one Save, the Agents tab has
  its own. Marko, 2026-11-30, on the old per-connector dialog: "so
  incredibly shitty". A built-in connector offers no account
  (`agent-access-view.ts`).
- Add connector from an agent (`connectors/add-for-agent.ts`): titled for the
  agent, no channels or built-ins in it, an app the workspace has reads
  "Turn on". Every way that ends ready turns the connector on in place,
  unsaved; a sign-in returns to the agent page with `?grant=<slug>`; one
  that needs an account first opens the connector page with
  `?for=<agent>` and a "Back to <agent>" row.
- The floating promo card is off on settings pages: it covered the Save bar.
- One place for what an agent may do in Kortix: the agent page's "Kortix"
  view (`agents/agent-kortix-view.tsx`, was "Role") holds the Kortix API
  switch, the role (the ceiling, shared with people) and the agent's own
  Kortix rules. Marko, 2026-12-02: role and Kortix rules read as two words
  for one thing; option A, both kept, one view. The rules are a rule set
  named after the agent, made on its first save and given to it through its
  access row; the workspace's set strip counts access-row users too.
  Actions outside the role are locked ("Not in role") and counted apart.
- Kortix rules by topic (`connectors/tools/kortix-topics.ts`): 87 API areas
  in 14 topics, one Allow/Ask/Block per topic, rows titled by the
  operation's summary. Read/Write grouping stays for other connectors.
- Add account is one dialog (`sections/add-account-dialog.tsx`), used by the
  connector page's Accounts list and the access table. Marko, 2026-12-01: adding
  an account "redirects me to a new tab". From an agent it opens in place,
  shares the account with that agent alone, and the row holds it unsaved. Each
  row has one +: a spare account of the connector, or "New account…".

Proposal canvas: https://claude.ai/artifact/BvhBvNtDUcbtWaKgiKyg5q.
Not built from it: catalogue categories and a dedicated "Connect by URL"
footer (the dialog keeps the existing type filter and "Other ways").

## Phase 11: one row per agent and account (2026-12-02)

Marko: "just add CONNECTOR with an account & the ruleset for that given
thing"; reference: a "give this agent access to your connections" dialog.

- **One row = one agent × one account**: connector or agent, the account and
  who it signs in as, Shared or Private, the access level, ⋯. Agent ›
  Connectors and Connector › Agents render the same row
  (`packages/ui/src/customize/access/agent-connections.tsx`, data and the
  save actions in `use-agent-connections.ts`). Every change saves at once;
  the agent page rebases its kortix.yaml draft afterwards (`rebase` in
  `agent-editor.tsx`), so a later Save never writes back an old `connectors`.
- **Levels are rule sets** (`access-level.ts`): `read-access` and
  `full-access` are shared sets on each connector, written from the API
  templates `read_access` (likely reads run, `*` asks: a tool added later
  asks) and `full_access` (`*` runs). Customize… writes the agent's own set on
  that account, `<agent>-<account>`: picked tools run, `*` asks. A set named
  by hand shows by its name. Workspace rules still win over every level.
- **Kortix keeps one editor**, its own page: switch, role, Allow / Ask / Block
  by topic. Its row links there; Customize never opens on Kortix (on/off
  switches would erase its Block rules).
- **Add connection**: the workspace's spare accounts with "+ Read access ▾",
  then "Connect a new account" (Connect {app}: the level, who may use it,
  Continue). A sign-in on the provider's page returns with
  `?grant=<slug>&level=<level>` and gives the new account there.
- **Agent keys**: a workspace key that acts as an agent, outside a session,
  runs under the agent's rules like its sessions (`isAgentRequest` in
  `middleware/agent-operation-gate.ts`; WS-AUTH-20, WS-AUTH-15).
- **`kortix_permissions` lists stay, enforced, not "legacy"**: the list is
  checked in 7 places (handler `authorize`, git ref push scopes, merges, chat
  threads, the rules gate) and is the only least-privilege control for git
  pushes. No rewrite keeps that meaning, so none runs; the button that wrote
  `"*"` over a list is gone, and the page says what the list does. Retiring
  it needs role or rules to cover git scopes first: an open design question.
- **Removed from this branch**: Kortix Browser and Kortix Phone (Humanoid
  identity work, kept there) with their config and catalogue entries; the old
  access table (`connector-access.tsx`, `use-access-editor.ts`,
  `connector-access-draft.ts`). dev's Kortix Vault (#13464, #13514, behind
  `agent_vault`) replaces this branch's authenticator copy.
- Open: the connector's Accounts tab still lists accounts as cards.

### Merge-readiness rules (2026-12-03)

The gate replaced every handler-level agent check, so it must answer as those
handlers did. Four rules came out of the CI lanes:

- **A route whose action depends on the body or the caller is catalogued at
  its floor**, and the handler keeps the finer check: `sessions.list` and
  `connect_requests.create` at `project.read`, the artifact writes at
  `project.artifact.write` (a public link adds `project.artifact.public`).
- **An internal operation is not gated.** It is the platform's own RPC (the
  sandbox daemon's config release, the turn stream, secret brokers); its
  handler checks the credential.
- **A people-only route keeps its handler's answer.** `PEOPLE_ONLY_REFUSALS`
  in `middleware/agent-operation-gate.ts` holds each body
  (`session_bound_caller`, `use_files`, `person_only`, `ASK_REQUIRES_HUMAN`,
  `APPROVAL_REQUIRES_HUMAN`, `session_browser_people_only`, the turn-share
  text). A route whose handler refuses every agent is `human`, never `agent`:
  as `agent` the gate holds the call for approval, and the approved call can
  only answer 403 (`browser_defaults.set`, fixed in v0.18.2).
- **Untrusted sessions ship behind the flag `untrusted_sessions`** (beta,
  off): `iam/enforced-session-trust.ts`. The flag and the project rules are
  read once per request (`requestMemo`); one connector call reads 22
  statements (was 19).
- **Kill switch: `KORTIX_AGENT_RULES=0`** (`false`, `off`; default on). Every
  agent request is then decided as the handlers decided it before the rules
  (`decideListOnly` in `iam/kortix-rules.ts`): people-only operations and
  HUMAN_ONLY actions are refused (never held), a `kortix_permissions` list
  allows only its actions, and no rule, rule set, untrusted session or hold
  applies, on a direct call and on the `kortix` connector. Saved rules stay
  stored. To use it on dev or prod: set the key in the environment's AWS
  Secrets Manager blob (`kortix-<env>-env`) and redeploy the API. Proof:
  `integration-agent-rules-kill-switch.test.ts`. It is a **safety switch for
  the rollout, not a second mode**: see "Retire the old system" below.

### Retire the old system (intent, Marko 2026-12-03)

The goal is one access model: role as the ceiling, rules (Allow / Ask /
Block) for everything an agent does. The old system stays only as a safety
net while the new one proves itself, and then it goes.

**The old system** is everything that decides an agent's request outside the
rules:

1. the kill switch `KORTIX_AGENT_RULES` and `decideListOnly`
   (`iam/kortix-rules.ts`), the "before the rules" decision;
2. `kortix_permissions` lists in kortix.yaml (`agentListAllows`), still
   enforced today, including git ref push scopes;
3. the handler checks that remain beside the gate: the floors that let a
   handler pick the finer action (`sessions.list`, `connect_requests.create`,
   the artifact writes) and the people-only answers kept in
   `PEOPLE_ONLY_REFUSALS`.

**Retire it when all of these hold:**

- the rules have run on prod for 30 days (or two releases) with the switch
  never turned off;
- no report of an agent refused or held where it should have run, or the
  reverse, is open;
- rules cover git ref push scopes, so a `kortix_permissions` list has nothing
  left that only it can say.

**Then, in one branch:** delete the switch and `decideListOnly`; convert each
`kortix_permissions` list into the agent's rule set (one rule per action),
show the result to the workspace owner, and stop reading the lists; move each
handler floor into the catalog as a body-aware decision; let the gate own the
people-only answers outright. Until then, build nothing new on the old
system: no new reader of `kortix_permissions`, no feature behind the switch.
- MCP keeps `search_api`, `describe_api`, `call_api` and the `kortix` CLI
  tool beside the operation verbs: clients only learn tools from
  `tools/list`, so a removal breaks them silently.

## Phase 2: agent rules on the Kortix API

One rule engine and one hold system for every connector, `kortix`
included: `connectors/policy.ts` (`resolveEffectiveRule`: allow, ask, block,
argument conditions, per-agent policy sets) and the gateway's held calls
(`connectors/held-call-run.ts`: an approved call runs once, as its caller,
and the session resumes). No second engine.

- **The operation of a request.** At boot the API builds the registry from
  its own routes (the same join as `scripts/operation-catalog.ts`). A
  middleware after auth finds the matched route and sets
  `c.get('operation')`: `{ id, action, exposure }`.
- **Who is gated.** Every request whose credential is `agent_session`,
  governed or not. People, PATs and workspace keys keep their IAM path.
- **The decision**, in order; the first answer wins:
  1. exposure `human`: block (`operation_not_for_agents`). `local` and
     `internal` operations keep their own checks: a session box uses
     `git_token.create` (local) for git.
  2. the session is untrusted: the untrusted rules (2c), which nothing can
     loosen.
  3. project `policies:` whose pattern names `kortix.` (`kortix.secrets.*`).
     A pattern that does not (`*`, `*.delete*`) is about the other
     connectors: a workspace's `*: require_approval` would otherwise stop
     every agent read of its own workspace.
  4. the agent's policy set on `kortix` (`agents.<a>.policy_sets.kortix`);
     else its old `kortix_permissions` list read as rules: allow an
     operation whose action is listed (or is `project.read`,
     `project.write` or `none`), block every other one. `all` (or no list)
     allows. `sessions.stop` also accepts `project.session.start`, the action
     its old check asked.
  5. the `kortix` connector's base rules, when kortix.yaml declares them.
  6. allow. The IAM role (the ceiling) still decides inside the handler.
- **The answers.** Allow: the handler runs. Block: `403`
  `{ error: 'policy_block', operation, reason }`. Ask (2b): `202`
  `{ status: 'pending_approval', execution_id, approval_url,
  runs_on_approval: true }`; after approval Kortix runs the stored request
  once and resumes the session; the agent reads the result by
  `execution_id`, never repeats the call.
- **Removed in 2a:** the grant fold in `authorize.ts` (step 10 and the
  grant half of `agentPrincipalDecision`), `assertAgentScope` at its 32 call
  sites, `agentMayPerform` (its list reading is `agentListAllows` in
  `iam/kortix-rules.ts`, used by the five checks that ask the list outside a
  route: self merge, peer prompts, chat threads, artifacts, repository
  access at session create). The ceiling (bound role) and `HUMAN_ONLY` stay
  in `authorize`. The no-self-raise check (`agent-grant-ceiling.ts`) stays on
  every rule-set write. Git refs keep their own default-deny grant reading
  (`git-proxy/ref-scopes.ts`): git is a protocol, not an operation.
- **Code:** `shared/operation-registry.ts` (the route join, shared with
  `scripts/operation-catalog.ts`), `iam/kortix-rules.ts` (the decision),
  `middleware/agent-operation-gate.ts` (called by `auth.ts` and
  `auth-combined.ts` right after a session token is accepted),
  `connectors/project-policies.ts` (the one query the gate makes).

## Phase 3 and 2b: the `kortix` connector, and "ask"

- **One more Kortix-built server.** Service `kortix` at
  `https://agent.mcp.kortix.com/kortix`, in-process like Toolbox. Sync
  synthesizes it in every project (as it does channel and computer
  connectors); it is never written to git. A kortix.yaml entry with slug
  `kortix` adds base rules and policy sets; its URL cannot change.
- **Tools are the operations.** `tools/list` answers every `agent`
  operation of the registry: name = operation id, description = summary,
  input = path and query parameters as properties plus `body` (the JSON
  body schema). `GET` is read-only, `DELETE` destructive, the rest write.
  The gateway's own search and describe find them; no special verbs.
- **A call acts as its caller.** The gateway sends a signed
  `x-kortix-caller` header (token id, session, expiry, HMAC): a static
  header a kortix.yaml connector declares cannot forge it. The server runs
  the route in-process (`app.fetch` with a symbol on `env`, which no HTTP
  request can set); auth loads the token by id. The server refuses an
  operation that is not `agent` or that the caller's list refuses; the
  gateway decides the rules (project, policy set, base rules), holds,
  approvals and the call log, and the in-process request skips the agent
  gate (decided already).
- **A live stream answers a window.** A `text/event-stream` answer
  (`events.stream`, `sessions.events.stream`) never ends by itself. The
  server reads it for 10 s (at most 256,000 characters), then cancels the
  body, so the route closes its tail. The result is `{ status, data: <the
  whole frames read>, stream: { complete: false, last_event_id, note } }`;
  the next call passes `last_event_id` as the operation's cursor. The cap
  never cuts the first event: a legal event (256 KiB of data) larger than
  the cap is answered whole, up to 1,048,576 characters; a larger one is a
  tool error, never a null cursor that replays the same frame. A stream
  that ends inside the window answers `{ status, data }` like any body. A
  held call's approved run gets the same finite result. A live tail stays
  on the HTTP route (`EventSource`, `kortix events tail`).
- **Default allow.** The gateway reads `allow_all` for `kortix` whatever the
  project's `default_mode`: the IAM ceiling governs, and the direct API and
  the connector must agree.
- **Ask on the direct API (2b).** When the gate answers ask, it hands the
  request to the gateway as a `kortix` call: the answer is the gateway's
  `pending_approval` with `execution_id` and the approval link, status
  `202`. After approval the held run executes it once through the server
  and resumes the session. Every result names its `execution_id`.

### Trust (2c)

Inclusion lists decide who may wake the agent (spam and cost). They are not
the security boundary: `isEmailSenderAllowed` matches the `From` header only,
and an allowed sender can still forward an attack. Authority comes from the
session's trust:

- **Principal:** a workspace member on a channel that proves identity: the
  app, Slack or Teams with a linked identity. An email is never a principal:
  Resend's Inboxes API returns no SPF, DKIM or DMARC result (checked
  2026-11-28, `inbox.email.received` and "Retrieve Thread Email"), and a
  `From` header is forged in one line. A text message is never a principal
  either.
- **Untrusted:** a session that received a message from anyone else. It
  stays untrusted until it ends. Approving one call does not clear it.
- **Untrusted rules** (code, evaluated before every workspace rule):

  | Action | Untrusted |
  |---|---|
  | reads, search, Toolbox data tools, a reply in the same thread | allow |
  | a send to a new recipient, any other connector write | ask |
  | edits to skills, triggers, rules, memory, kortix.yaml | ask |
  | reveal a secret, issue a credential or key, change members | block |

- **Taint follows creation:** a session created, forked or spawned by an
  untrusted session is untrusted (`session-create.ts`). A trigger, a
  script, a skill or a kortix.yaml edit by an untrusted session is a write,
  so it asks: a person approves what would run later.
- **The gateway call itself** (`connectors.call`) has no untrusted answer:
  the gateway applies the rules to the connector action inside it.
- **Web pages do not taint** (Marko may overrule): nearly every session reads
  the web. Text a stranger addressed to the agent does.

## Ideas taken from executor (UsefulSoftwareCo/executor, MIT; reviewed 2026-11-27)

- An `execute` verb next to find, describe and call: the agent writes a
  small program over the catalog (the harness `codemode`), so big results are
  filtered before they reach the model.
- Rules can decide on the arguments, not only the action (ask when an amount
  is above a limit).
- One approval flow: the call answers "approval required" with a request id;
  the agent resumes by that id; nothing is ever rerun.
- An action whose account is not connected for the caller is hidden; calling
  it answers "account required".
- Every result carries a call-log reference id.
- Read versus write is a first-class scope.
- The entry skill is sent as MCP `instructions` when a client connects.

## Removed, not kept beside the new surface (Marko, 2026-11-27: "hardcore rm")

Each goes in the phase that replaces it, with no compatibility layer:

- the hand-written MCP tools (`start_session`, `read_session`, `run_command`,
  `read_file`, `call_api`, `search_api`, `describe_api`, …);
- the 9 `kortix_*` platform tools and their CLI-spawning helper;
- `kortix_permissions` as a separate grant system (the parser still reads
  the old key in customer `kortix.yaml` files as rules, because those files
  live in customer repositories);
- the hand-written CLI commands that the generated ones replace.

## Classifying a route (phase 1)

`apps/api/scripts/operation-catalog.ts` lists every concrete route of the
real Hono table and checks each one. Run it with the placeholder env from
`dump-routes.ts`; `--check` fails on an unclassified route that is not on the
shrinking baseline (`operation-catalog.baseline.json`), on a baseline entry
that is classified now, on a duplicate id and on a stale exclusion.

Every `createRoute({...})` gets three fields:

1. **`operationId`**: dotted, lower case, unique, from the canonical path and
   the verb. Domain first, then the resource chain, then the verb:
   `sessions.list`, `sessions.get`, `sessions.create`, `sessions.messages.send`,
   `secrets.set`, `connectors.accounts.list`, `change_requests.merge`. Verbs:
   `list`, `get`, `create`, `update`, `delete`, `set` (upsert), or the
   domain's own verb (`start`, `stop`, `merge`, `send`, `connect`). Words in a
   segment join with `_`. An id never changes once shipped.
2. **`'x-kortix-action'`**: the IAM action the handler checks
   (`assertAuthorized(actor, ACTION)`, `assertAgentScope(c, 'project.x.y')`,
   the tier `loadProjectForUser` asks for). The exact string the handler uses,
   legacy spelling included. When it checks several, the one that decides for
   an agent session; when the check depends on the input, the strictest.
   `none` only when the handler checks no IAM action at all (public, a
   webhook verified by signature, the caller's own profile).
3. **`'x-kortix-exposure'`**:
   - `agent`: agents and people reach it through every client (the default
     for workspace work: sessions, files, secrets, connectors, agents, triggers…);
   - `human`: people only: sign-in and OAuth flows, payment and checkout, a
     page that shows a secret once, account deletion;
   - `internal`: no client: provider webhooks, sandbox and daemon callbacks,
     platform admin (`/v1/admin`, `/v1/ops`), health checks;
   - `local`: a machine-local CLI concern the API serves (device login, CLI
     token exchange).

An untyped route (`app.get('/x', …)`) becomes a `createRoute`, or, when it is
not an operation (a raw passthrough, a protocol endpoint), an entry in
`operation-catalog.exclusions.json` with the reason. Removing a dead route is
better than classifying it.
