---
title: The event log as the core primitive (every source in, a handler per event type, lineage as the graph)
status: phase 4 (events first) built on branch `event-core`, PR #13392, held for Marko's "merge"; the log is always on (no flag); design.md is the design as built
owner: Marko (decisions)
updated: 2026-12-01
---

# The event log as the core primitive

The design as built, the decisions taken and what is left: [`design.md`](design.md).

## The intent (Marko, 2026-11-30)

The company is a stream of inbound events. Kortix ingests every event from
every tool into one place and reacts to each one.

- A human message, a webhook, a cron tick, a monitor and any custom code are
  all events. Custom event types exist.
- An event handler is code per event type. It runs deterministic code, starts
  an agent session, or sends the event to the session that owns it.
- The events are immutable and persisted. They keep the machine running.
- Self-prompting is events too: check-ins on a goal, scheduled reviews.
- The agent configures its own sources and handlers ("an AI FDE"): it
  connects the company's software, sets up monitors, then builds the
  automations that handle what comes in.
- A graph shows how events cause other events and sessions. Domains (sales,
  recruiting) are groups of event types.
- Agents deliver reviewable artifacts. The person reviews them and gives
  feedback there. That review surface is the source of truth.
- Git is a secondary sync. File access control decides who may edit a file,
  not an explicit change request.
- Connectors (Slack and the others) adopt the same event pattern, so an agent
  has reference code to build a new connector.

## What exists on dev (`4dbc89d405`)

Most of the handler half exists. The log in the middle does not.

| Piece of the intent | On dev | Where |
|---|---|---|
| Source + handler | yes: a trigger is a SOURCE plus a TARGET | `apps/api/src/projects/lib/runtime-triggers.ts` header |
| Sources | cron/every/at/in, webhook, monitor, connector event (Composio + MCP poll), App event, change request merged | `projects/routes/triggers.ts` (`type` enum), `projects/trigger-events/` |
| Route to the owning session | yes: `session_key` template, target `session` (a loop) | `projects/lib/trigger-payload.ts`, `lib/session-reminders.ts` |
| Handler = code, no model | yes: program agents, `run: <command>` per turn (flag `program_agents`) | `harness/pi/program.ts` |
| Agent creates its own triggers | yes: `POST /triggers/runtime`, loops | `projects/lib/runtime-triggers.ts` |
| Self-prompting toward an outcome | yes: goals with heartbeat and event wakes (flag `goals`) | `projects/goals/` |
| Loop and cost guard | yes: per-trigger hourly/daily caps, auto-pause | `projects/lib/trigger-run-caps.ts` |
| Durable inbound queue | yes: CloudEvents-shaped `IntegrationEvent`, dedup on (source, id), ordered per subject | `integrations/event-inbox.ts` on `shared/job-queue.ts` |
| Review surface | yes: artifacts with comments, Review page "Needs you", swipe deck (flag `review_swipe`) | `packages/ui/src/workspace/review/` |
| One persisted, queryable event log | **no**: 7+ per-source stores | `project_trigger_executions`, `project_monitor_events`, `project_space_events`, `project_goal_events`, `artifact_events`, `app_deployment_events`, `job_queue` (rows pruned after 7 days, `pruneFinishedJobs`) |
| Human/channel messages as events | **no**: channel inbound routes straight to a session | `apps/api/src/channels/*/inbound.ts` |
| Custom event types, `emit` | **no** | — |
| Handler on an arbitrary event type | **no**: a trigger matches one source kind | `triggers.ts` `type` enum |
| Lineage (event → session → event) | **no** | — |

The trigger code is ~12.8k lines (`projects/lib/trigger-*.ts`,
`projects/trigger-events/`, `triggers.ts`, the trigger routes). It is the
handler engine. The refactor keeps it.

History: the Humanoid spec (branch `digital-employee`,
`work/humanoid/README.md` section 2) built a per-humanoid log
`humanoid_events`. #13211 dropped that table from dev on 2026-11-27. This
topic proposes one generic project log, not a humanoid table (D1).

## Verdict: worth it as a consolidation, not as a rewrite

Worth it:

1. One log replaces 7+ per-source stores. Every source gets dedup, ordering,
   retention, audit and replay once, not per source.
2. `emit` makes any code a source: an App, a program agent, a session, a
   script on a laptop. That is the "custom events" ask.
3. Lineage (`caused_by`) gives the graph for free, and it answers "why did
   this session run?", which no surface answers today.
4. Channels become one more source. The planned agents-first channels
   (flag `channels`, 2026-11-30) need exactly this split: a message is an
   event, a session handles it.

Not worth it:

1. Rewriting triggers. A trigger already is a handler. Point it at the log.
2. Ingesting every event of every tool by default. Gmail, Slack and GitHub
   at full volume cost storage, and an agent per event costs model money.
   Ingest what a handler subscribes to; log the rest only on opt-in (D2).
3. A graph UI before the lineage data exists.

## Target design

```
sources ──► append ──► project_events ──► match ──► handlers ──► effects
cron, webhook,         one row per event,   type glob    filter (free)     new session
monitor, connector,    immutable, dedup     + filter     program agent     session (key)
App, channel msg,      (source, id),                     agent session     App call
session/goal/CR        ordered per subject                                 emit (caused_by)
lifecycle, emit()
```

1. **Envelope.** Reuse `IntegrationEvent` (CloudEvents): `id`, `source`,
   `type` (`<integration>.<object>.<verb>`), `time`, `subject`, `data`, plus
   `project_id`, `caused_by_event_id`, `caused_by_session_id`.
2. **Store.** One table `kortix.project_events`, partitioned by month, with
   retention on `data` (D5). Postgres is the log, because dedup, ordering,
   SKIP LOCKED claims and queries need it. The volume gets a mirror
   (`Events/<yyyy-mm-dd>.jsonl` in the Drive) so an agent greps it, the same
   pattern the space watcher used for `events.md`.
3. **Handlers.** A trigger gets `on: { type: 'gmail.message.*', filter }`
   over the log. Targets stay: `agent`, `session` (`session_key`), `app`,
   and a program agent for deterministic code. The cost ladder is filter,
   then code, then model: a handler reaches a model only after the cheaper
   steps pass.
4. **Loop guard.** Every handler run records its cause. A chain deeper than
   N (D4) stops and alerts. The existing per-trigger caps stay.
5. **Emit.** `POST /v1/workspaces/:id/events`, `kortix events emit`,
   `kortix.events.emit()` in `@kortix/sdk`, and the App runtime.
6. **Read.** `kortix events ls|tail --type --subject`, an Events page with
   filters, and the lineage graph derived from `caused_by`.
7. **The AI FDE.** A managed skill for My Kortix: inventory the connectors,
   propose sources and handlers per domain, write them into `kortix.yaml`,
   test each on a replayed event before it goes live
   (`work/automation-test-gate/`).

## Phases (each behind flag `event_log`, each provable alone)

1. Table + append path; dual-write every trigger fire and every channel
   inbound message. Nothing reads it yet. Proof: DB suite, one REST flow.
2. `emit` (API, CLI, SDK) and `kortix events ls|tail`. Proof: REST flow +
   real CLI process.
3. `on:` handlers over the log; triggers keep their old sources as aliases.
   Proof: an emitted custom event starts a session; a keyed one continues it.
4. Lineage + loop guard + Events page. Proof: agent-browser on the page.
5. Session, goal, artifact review and change request lifecycle as events.
6. Retire the per-source stores one at a time (views first, then drop).
7. The AI FDE skill.

## The change request part (separate objective)

"Git as secondary sync, file access control instead of change requests" is a
second objective. It touches the git proxy ref policy and change request
governance, not the event log. Recommendation:

- Direct writes to the project files where file access control allows them.
  Git records every write as history (auto-commit).
- An approval stays only on protected paths: `kortix.yaml`, `agents/`,
  anything that changes access, secrets or connectors. An agent that edits
  its own grants escalates its own privilege; file access control on those
  paths is the approval.
- `work/change-request-auto-merge/` (2026-11-28) is the first step of this.

## Open decisions

- **D1** One generic `project_events` table on dev, after #13211 dropped
  `humanoid_events`? Recommended: yes, generic, never product-specific.
- **D2** Ingest scope: only subscribed event types (recommended) or every
  event of every connected tool.
- **D3** Default for an event no handler matches: log only (recommended) or a
  triage agent over a batched digest.
- **D4** Loop guard depth (recommended 8) and the alert target.
- **D5** Retention: `data` 90 days, envelope 1 year (recommended).
- **D6** Home: Kortix API now, or a Platinum primitive
  (`work/managed-pi-agents/` D7 puts triggers/inbound last in its order).
  Recommended: Kortix API now, with a generic envelope that can move.

Unknown: "executor.sh-esque, framework server-side only" in the intent. I
did not read executor.sh. Read it before deciding whether the web workspace
stays the primary surface.

## Where to look

- Triggers: `apps/api/src/projects/lib/runtime-triggers.ts`,
  `trigger-fire.ts`, `trigger-payload.ts`, `trigger-run-caps.ts`.
- Inbound queue: `apps/api/src/integrations/event-inbox.ts`,
  `apps/api/src/shared/job-queue.ts`.
- Channels inbound: `apps/api/src/channels/*/inbound.ts`.
- Goals: `apps/api/src/projects/goals/`.
- Program agents: `apps/kortix-sandbox-agent-server/src/harness/pi/program.ts`.
