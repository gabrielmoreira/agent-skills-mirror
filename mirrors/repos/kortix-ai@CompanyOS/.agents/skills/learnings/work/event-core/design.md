# Workspace events: the design as built (branch `event-core`)

The workspace event log is a core pillar of Kortix, next to sessions, files
and connectors. Every occurrence in a workspace is written to it first; every
reaction is a handler run of one of its events. Always on: there is no flag
(phase 4, 2026-12-01).

## Laws

1. **Write first, react second.** A producer appends the event before it acts
   on the occurrence. The router reacts only to committed rows.
2. **One log per workspace, one order.** `position` is gapless and rises in
   commit order: the append holds the workspace's `workspace_event_heads` row
   lock until commit. A reader resumes at `position > n` and misses nothing.
3. **Immutable.** A trigger refuses `UPDATE`. `DELETE` stays possible for the
   workspace cascade, account erasure and the archive.
4. **Infinite.** Weekly `RANGE` partitions on `recorded_at` with a DEFAULT
   partition, 8 weeks ahead (the `audit_events` pattern, which hit 210 GB
   unpartitioned). The archive to object storage is phase 4.
5. **A trigger is a handler; a reaction is a run.** In the append's
   transaction, every handler an event reaches gets one row of
   `project_trigger_executions` (`event_id`, `fire_key`). One executor
   (`lib/trigger-execution-run.ts`) fires every run: caps, pauses, the model
   and billing gates, retries (5), the dead letter, alerts and the 24 h
   failure pause are the same for every source.
6. **Causality is data.** `caused_by`, `root_id`, `depth` on every event;
   `caused_by_event_id` on every session a fire or a channel message starts.
7. **Generic.** No product column. The Humanoid, channels, goals and Apps are
   producers and consumers.
8. **The server names the source.** A client never sets `source`. Reserved
   domains are emitted only by Kortix.

## Storage

| Table | Holds |
|---|---|
| `kortix.workspace_events` | The log. PK `(project_id, position, recorded_at)`. Indexes: type (`text_pattern_ops`, for glob prefixes), subject, session, event id, caused_by, root. Data at most 256 KiB, larger stored as `{_truncated, _bytes, _preview}`. |
| `kortix.workspace_event_heads` | The last position per workspace; the append's lock. |
| `kortix.workspace_event_keys` | A source's own id → its event, 30 days. A replay inside the window returns the stored event. |

Migration `20261203024151000_workspace_events.sql`; maintenance job
`worker/jobs/event-log-maintenance.ts` (partitions, key prune).

## Dispatch

```
producer ── emit() ─────────────── one transaction ───────────────────────────┐
             append to workspace_events                                       │
             bound runs (the source names its trigger: a cron slot, a webhook, │
               a manual fire, a connector subscription)                        │
             matched runs (match.ts: `type: log` globs, `type: app` on its App, │
               `type: change_request` on its base; filter, loop guard, App      │
               rate limit, claims)                                              │
             → project_trigger_executions rows (queued, event_id, fire_key) ───┘
runs ── the leader's 1 s drain (claim, run, retry, dead-letter), or
        runHandlersNow() for a producer that answers its caller (webhook,
        manual fire, connector ingress) ── runTriggerExecution() ── fireGitTrigger
```

A replayed event (its dedup key is stored) queues nothing; the producer gets
the first delivery's runs, and a sender's redelivery reopens a run that
failed. A chain 8 hops deep is recorded and its matched runs are `skipped`
("a loop guard held it").

## Producers

| Type | Recorded |
|---|---|
| `<slack|teams|telegram|discord|email>.message.received` | always; before routing; subject = the conversation |
| `webhook.received` | always; before the pause and filter checks |
| `schedule.fired` | always for a trigger's slot; a loop's slot only when a trigger names the type |
| `connector.<app>.<event>` | always; once per provider event id |
| `app.<app>.<event>`, `app.<app>.crashed|silent|recovered` | always (test events excepted) |
| `change_request.merged` | always |
| `trigger.fired_manually` | always |
| `session.message.received` | always: a message to a session is an inbound event (the human prompt); delivering it to its session is its built-in handler |
| `session.created`, `session.turn.completed`, `session.turn.failed` | **only while a trigger of the workspace names the type** (Marko, 2026-11-30: logging every turn by default is too much) |
| `work.claimed`, `work.released` | emitted by agents and people; a claim holds agent handlers on its subject |
| custom (`POST /events`, `kortix events emit`, SDK, Apps) | always |

## Surfaces

| Surface | Contract |
|---|---|
| API | `GET/POST /v1/workspaces/:id/events`, `GET …/events/:eventId` (causes, effects, sessions), `GET …/events/types`, `GET …/events/stream` (SSE tail, NOTIFY `kortix_workspace_event` + 5 s poll). Read = `project.trigger.read`; emit = `project.trigger.fire`. |
| Runtime triggers | `POST /triggers/runtime {source:{type:"log", event, source?, subject?}}`: an agent wires its own handler, or waits in its session for an event |
| CLI | `kortix events ls|show|emit|tail|types|watch`; `kortix triggers add … --on log --event <glob>` |
| SDK | `kortix.project(id).events.list|get|emit|types|tail` |
| Skill | managed `kortix-events` (flag-gated); `kortix-apps` and `kortix-system` point at it |
| Monitors | `kortix events watch` (lives with the session's computer) and watcher Apps (durable) |

## Proof on the branch

- DB suite `apps/api/src/events/integration-event-log.test.ts` (22 tests): gapless positions under 50 concurrent appends, dedup, depth/root, immutability, audiences, type counts; runs queued in the append's transaction, rollback leaves neither, filter, loop guard, replay, bound and matched runs on one event, App rate limit, platform events, test events outside the log, change requests, claims, session-event interest.
- The trigger DB suites run on the new path unchanged in intent: 24 suites, 337 tests (alerts, caps, failure pause, setup pause, run outcome, runs, readers, reminders, goals, connectors, MCP polls), plus App events, health, silence and keep-alive (41 tests).
- Flows: `EVT-1` (HTTP, the real CLI, handled state, claims, the live tail) and the `triggers` domain, 45 of 45 (webhooks with HMAC, manual fire, replay, 402 gates, `TRG-40` with a runtime App handler and the real CLI `--run-app`).

## Decisions taken

- D1 one generic `workspace_events` table, not `audit_events` (audit is a compliance record with its own access and retention).
- D2 ingest scope: what reaches the workspace (messages to its channels, its webhooks, its subscriptions, its Apps); Kortix session chatter only on interest.
- D3 an event no trigger names is recorded and fires nothing.
- D4 loop guard depth 8.
- D5 retention: envelope forever, hot partitions in Postgres; the archive is phase 4.
- D6 home: the Kortix API now; the envelope is CloudEvents-shaped so it can move to a Platinum primitive. Not a separate service: the event and its runs commit in one Postgres transaction, which a second service would lose.
- D7 (2026-12-01) delivery is `project_trigger_executions`, the queue cron already used, not the job queue: it has claims, retries, dead letters, run history and alerts. `events.route` / `events.deliver` jobs are gone.
- D8 the log is always on: the `event_log` flag is removed (registry, contract, SDK, CLI, skill).
- D9 the integration event inbox (`integrations/event-inbox.ts`) stays: it is the transport buffer (store-then-ack, ordered per chat). The log holds the normalized `<platform>.message.received` that handlers react to, not raw provider updates.
- D10 claims are events (`work.claimed` / `work.released`), not a table: one query on the subject index per event that could start an agent.
- D11 (2026-12-02, Strix reviews 1 and 2) who reads fails closed, and each grant is decided by the rule of the store that guards that content. `audience` is a list; empty is public. Grants: `user:<id>`; `session:<id>` (private, restricted, or filed in a channel space; a merged change request carries its origin session's); `thread:<platform>:<workspace>:<thread>` (a channel message reads as the session its thread landed in; none: nobody); `app:<id>` (an App's events read as the App's access policy, `filterAppsVisibleToUser`); `runs` (a webhook body, a connector event, a manual fire: readable through a run its source started, by the run-history rule; a matched handler's own run grants nothing; no run: nobody). Reads decide per reader (projects/events/visibility.ts); data is served with run history's secret-key redaction; type counts name only public and directly granted types; event detail drops runs and sessions the reader may not open.
- D12 handlers obey audiences: a runtime handler reads as its owner, a kortix.yaml handler as any member, a session-target handler its own session's events; a refused run is skipped with the reason. A log handler's run of a private event stores a reference (`event.withheld`), never the content; the executor reads the event again before it fires, and a replay is judged on that event, not on its own `trigger.fired_manually`. The agent a handler starts (`default` resolved manifest-first, lib/handler-agent.ts) is checked at create, edit, manual run and emit (`project.trigger.fire` on the agent), and again at every automatic fire of a runtime handler against its owner.
- D13 bounds: the live tail writes only while the client reads (1 MiB queue; a client stalled 30 s is closed and resumes with `after`); custom emits and App events are capped at 100,000 events per workspace per UTC day; every append counts its data bytes against 256 MiB per workspace per UTC day (custom and App emits past it: 429 `event_quota`; Kortix's own producers past it record the envelope with `data: {withheld: 'event_quota'}`), counted on the head row under the append lock; retention drops weekly partitions older than `KORTIX_EVENT_LOG_RETENTION_DAYS` (default 365). "Forever" is the archive's job (Left 4).
- D14 (2026-12-02, architecture v2 phase 1) no per-workspace lock. The head-row lock capped one workspace at ~1,000 appends/s, p99 120 ms at 32 writers (measured; a bigserial did 14,427/s, p99 4.2 ms). `position` comes from one sequence (unique, rising, with gaps; display only). Readers page on the cursor `(tx_id, position)`, `tx_id = pg_current_xact_id()`, and read only `tx_id < pg_snapshot_xmin(pg_current_snapshot())`: a late commit is never skipped (tested). Cost: a tail waits for the oldest running transaction of the whole Postgres cluster (verified across databases); delay, never loss, and handlers are unaffected (runs are queued in the append's transaction). Source keys dedup on their unique index (10 concurrent appends with one key write one event, tested). Usage (`workspace_event_usage`, per UTC day) is bumped after commit, never inside an append.
- D15 one copy of content. The event holds it under its owner's scope; every matched run of a private event stores a reference (`event.withheld`), for every source; the executor rebuilds the source's payload at fire time; a replay is judged on the referenced event. A run payload over 1.25 MiB is stored skipped; a fire's caller payload over 64 KiB is 413; stored run bytes count toward the day's budget (manual fires and replays 429 past it).
- D16 grants added: `app:<id>` (the App's access policy) and `perm:<action>` (a project capability; a merged change request with no private origin reads for `project.gitops.read`). A kortix.yaml handler holds what a capability grant asks.
- D17 a channel message is an event only once the bot admits its sender (Slack: the link, identity when required, the join policy; Teams: linked member, access, join policy), attributed to that Kortix person; a refused sender or a bot command starts no handler.
- D18 who may bind a handler: the agent it starts (`default` resolved manifest-first) or, for a pinned trigger, the pinned session's own agent; the App it calls or hears (`project.app.read` plus the App's access policy, an agent session's App grant). A runtime handler's owner is asked both again at every automatic fire.
- D19 a run that fails for good writes `handler.failed` (caused by its event, audience as run history); the `handler` domain is Kortix's own.
