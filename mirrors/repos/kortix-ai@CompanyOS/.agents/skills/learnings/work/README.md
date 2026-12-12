# Work in progress: plans, designs, open thoughts

The ledger in `entries/` records rules paid for with incidents. This folder holds
the other half of the project's memory: the thinking behind work that is
planned, in flight, or parked, so another person or agent can pick it up.

- One folder per topic. Its `README.md` starts with frontmatter (`title`,
  `status`, `owner`, `updated`), then the problem, the files, and how to pick
  it up.
- Living documents: edit them in place. Keep a dated `decisions.md` when a topic
  has decisions.
- Same data rules as everywhere: no customer names, personal data, or real
  prod IDs.
- When the work ships, keep the folder and set `status` to what shipped and
  where (PR, merge SHA).

## Topics

| Topic | Status |
|---|---|
| [`kortix-core-v2/`](kortix-core-v2/README.md) | planned (Marko, 2026-12-11): Track 1 functional core for every workspace (volumes as source of truth, Drive-style levels for people and agents, rules in YAML, admin-only two-way git; via `config-volume/` and `drive-access/`, Dimitrije) and Track 2 v2 UX behind one flag `kortix_v2_ux` (Agents and Channels on a Board, one Review inbox, one Agent modal; Jay); Board core unowned |
| [`local-terminal/`](local-terminal/README.md) | P0 in review (#13837, `local-terminal`): the session terminal as a main coding environment: exact-byte resume (protocol v2), a passthrough attach client in the CLI and the TUI; next P1, a link to the person's computer (ports, clipboard, browser, exec) |
| [`calendar-removal/`](calendar-removal/README.md) | planned (Marko, 2026-12-04): Calendar code, flag and routes removed (branch `flags-groups`, old calls `410`); step 2 drops `kortix.calendar_*` tables one release after step 1 is live in prod |
| [`agentic-payments/`](agentic-payments/README.md) | v1 in draft PR #13618 (flag `agent_payments`): a card per agent as a person would send it to a coworker, with a note, no enforced limits; build-out parked with research: Ramp/Mercury single-use cards, Stripe Issuing, x402; Plaid is no payment rail |
| [`workspace-regions/`](workspace-regions/README.md) | parked, intent only (Marko, 2026-12-04): the workspace region (today: sandboxes and volumes only, branch `sandbox-region`) also dictates the API server, the database and storage; proper regional boundaries, EU first; D1–D6 open |
| [`pipedream-removal/`](pipedream-removal/README.md) | step 1 (code) in review 2026-12-04: routes, SDK names, CLI flags, UI and subprocessor row removed; old `provider: pipedream` entries are dropped with a warning; step 2 (delete rows, drop the enum value, recreate the data-boundary trigger) waits until step 1 runs in prod |
| [`eu-data-boundary/`](eu-data-boundary/README.md) | in progress (started 2026-12-02): one switch per account keeps its data in the EU; every non-EU Kortix feature answers 403 `data_boundary`; models stay usable with a warning; hosting waits for the Frankfurt move, workspace config for Config Volume, dictation for the Mistral EU route |
| [`drive-access/`](drive-access/README.md) | in progress (started 2026-12-10): Google-Drive-style access for workspace config and Files, for people, teams and agents; write saves, read suggests, none is 404; one YAML file per agent; flag `path_access` (needs `config_volume`); A0 to A5.2 and the SDK shipped on dev behind the flag; decision log in `decisions.md` |
| [`config-volume/`](config-volume/README.md) | in progress (started 2026-12-02): workspace config moves from git to one versioned Platinum volume per workspace; auto-merge of change requests under the permission `project.config.automerge`; flags `config_volume`, `change_request_automerge` and `change_request_lifecycle`; P0 and P1 in flight |
| [`everything-is-a-connector/`](everything-is-a-connector/README.md) | parked, intent only (Marko, 2026-12-03): every capability and every config surface (secrets, sandbox templates) behind the connector mechanism for one enforcement point; D1–D4 open |
| [`company-mailboxes/`](company-mailboxes/README.md) | parked (Marko, 2026-12-05): Kortix Email with four providers (Kortix address, Google, Microsoft, IMAP/SMTP for every other mail system), later the agent's own account created from the IdP; design done, API draft on branch `email-native-mailboxes`; D1–D5 open |
| [`phone-bring-your-number/`](phone-bring-your-number/README.md) | parked, intent only (Marko, 2026-12-03): port a number from any carrier into `kortix_phone` ("Bring my number"); D1–D4 open |
| [`volume-first/`](volume-first/README.md) | planned (Marko, 2026-11-30): the workspace is one volume (`/config` + Drive), git is a background two-way sync, no change requests; `config` write is a scope; P0 Platinum retention, P1 reads, P2 no change requests, P3 sync, P4 cutover; stopgap #13386 |
| [`event-core/`](event-core/README.md) | parked, intent only: the event log as the core primitive (every source in, a handler per event type, lineage as the graph); verdict: consolidate the 7+ per-source stores behind triggers, no rewrite; D1–D6 open (Marko, 2026-11-30) |
| [`managed-pi-agents/`](managed-pi-agents/README.md) | parked, intent only: managed pi agents in Platinum (loop in a durable object, the sandbox is tools), Kortix wraps them; research done, D1–D7 open; D7: Platinum becomes the AI agent cloud, Kortix is the product layer and customer #1 (Marko, 2026-11-30) |
| [`change-request-auto-merge/`](change-request-auto-merge/README.md) | in progress as phase P1 of [`config-volume/`](config-volume/README.md): change requests merge by themselves, gated by the permission `project.config.automerge` (intent: Marko, 2026-11-28; decided 2026-12-02) |
| [`kortix-surface/`](kortix-surface/README.md) | building (branch `kortix-surface`): one operation catalog under the SDK, the `kortix` connector, a 4-verb MCP and a generated CLI; agent scopes become `kortix` connector rules enforced by the API |
| [`automation-test-gate/`](automation-test-gate/README.md) | planned, not built: an agent's automation goes live only after its test on every path (API-side rule); kortixd half shipped in #13195, #13210 |
| [`continual-learning/`](continual-learning/README.md) | planned, not built: learning built into My Kortix and the default harness (observe, learner agent, self-written eval gate, skill and eval maintenance); 4 decisions open |
| [`agent-benchmark-expansion/`](agent-benchmark-expansion/README.md) | research done 2026-11-17: the agent-eval landscape and a ranked backlog of tasks and graders for `evals/my-kortix` |
| [`opencode-history-recovery/`](opencode-history-recovery/README.md) | done and removed: OpenCode-era conversations copied off archived Platinum boxes on prod (6,267 written); Daytona written off; script deleted, restorable from `550757a87b` |
| [`harness-architecture-diagram/`](harness-architecture-diagram/README.md) | designed, not built: the home-page harness diagram (mock + box copy); placement A (own section) or B (replaces the Framework tab) open |
| [`per-agent-config-release/`](per-agent-config-release/README.md) | planned, D1–D3 decided 2026-11-23: one config release per (commit, agent) with only the files that agent uses; shadow mode proves no miss before the flip |
| [`project-repository-access/`](project-repository-access/README.md) | phase 1 on dev (#11492 partial object store, #11501 named image steps); target decided: one Platinum volume per project (git inside, external repos only a sync target); interim: box checkouts off the API, branch-scoped refreshes, shared config snapshot |
| [`stateless-sessions/`](stateless-sessions/README.md) | target decided: a session is its workspace + transcript on its volume, the transcript file is the one source of truth, the sandbox is disposable; stage 1 on dev (#11503), the rest not started |
| [`long-horizon-runtime/`](long-horizon-runtime/README.md) | planned (`my-kortix-v2`), phase 1 decided: retrieval from the full record instead of compaction, an orchestrator that never waits, background commands, workers that own their threads |
| [`long-horizon-follow-through/`](long-horizon-follow-through/README.md) | on dev (#11332 bd2d6ac89c, #11344, #11347, #11351): every agent sets its own wake-up after each wait: loops, session event triggers, App events |
| [`my-kortix-multi-agent-parity/`](my-kortix-multi-agent-parity/README.md) | building (`my-kortix-v2`): messages between sessions, agent teams (flag `agent_teams`), agent board, workflow controls; async orchestration |
| [`goals-and-workflows/`](goals-and-workflows/README.md) | stage 1 merged on dev (flag `goals`); stage 2 planning |
| [`email-cost-passthrough/`](email-cost-passthrough/README.md) | done 2026-12-05: managed inboxes and emails charged from credits at Resend's price |
| [`connector-policy-sets/`](connector-policy-sets/README.md) | in progress: one connector profile, a named rule set per agent |
| [`kortix-yaml-versionless/`](kortix-yaml-versionless/README.md) | building (`one-schema`): one versionless kortix.yaml, hard cut of v1/v2/TOML, broken entries off at run time; zod single source next |
| [`image-generation/`](image-generation/README.md) | in progress (branch `image-gen`): `image_gen` tool, gpt-image-2 on a connected ChatGPT plan |
| [`platinum-machines-apps/`](platinum-machines-apps/README.md) | planning: the sandbox becomes a Machine, Apps move into Platinum; 7 decisions open; parked idea: bare-metal marketplace |
| [`workspaces/`](workspaces/README.md) | planning: Project → Workspace, 1 account = 1 project (the Slack model); D2–D4 open |
| [`prompt-identity/`](prompt-identity/README.md) | building (`prompt-identity`): one id per prompt, visible from accept to answer |
| [`my-kortix-account-actions/`](my-kortix-account-actions/README.md) | planned: account-level My Kortix actions as server-side held approvals |
| [`oauth-mfa-level/`](oauth-mfa-level/README.md) | closed, not needed: bound grants pass the MFA gate; only grants made before v0.15.3 need a reconnect. The App viewer half shipped in #12423 |
| [`synthetic-users-rl-envs/`](synthetic-users-rl-envs/README.md) | parked, intent only: generated RL environments and synthetic users for My Kortix (2026-11-29) |
