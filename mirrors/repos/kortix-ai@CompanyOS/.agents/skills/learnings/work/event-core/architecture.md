# Event architecture v2: one log, one emitter system, one handler system

Status: plan, 2026-12-02. Supersedes the storage and access parts of
`design.md` (D1–D13 stay as history). Owner: event-core branch.

## 1. The problem, from first principles

Kortix turns signals into finished work. The atom is always the same:

    a fact happens  →  something reacts  →  the reaction produces new facts

Today Kortix implements that atom about a dozen ways. The event log on this
branch decides only trigger reactions. The core of the product reacts around
it (inventory, 2026-12-02):

| Reaction path that bypasses the log | Size |
|---|---|
| Turn end (`turn-stream-handlers.ts`) | 15 direct calls: inbox promotion, Slack/Teams cards, push, subagent parent, idle watches, title, model fallback, trigger alerts |
| Prompt and notice delivery (`enqueueContinueSessionCommand`, `enqueueSessionNotice`) | 13 direct callers |
| Notifications (`deliver()`) | 9 direct callers |
| Inbound chat (integration inbox on `job_queue`, Slack/Teams dedup + redelivery) | 4 queues, per-platform consumers |
| CR merge and git push side effects | 7 direct `void` calls |
| Goals, spaces | own feeds and schedulers |

Consequences: an agent cannot react to most of what happens; a failure in one
of these paths leaves no record of what was handled; every new source needs
custom wiring.

## 2. Requirements

1. **One door.** Every fact enters through `emit(event)`, whatever the source.
2. **Durable before acknowledged.** A provider, a person or an agent hears
   "accepted" only after the event is committed.
3. **Recorded once.** A source's own id deduplicates (`source` + `id`, the
   CloudEvents rule).
4. **Every reaction is a run** with a state and an outcome. Nothing drops
   silently: an event nobody handles reads `ignored`; a failed run is
   visible and alerts.
5. **Order where it matters:** per subject (one chat thread, one session, one
   order), never globally.
6. **Conversation latency unchanged:** a chat reply starts within +50 ms of
   today's path.
7. **Access is decided by the store that owns the content.** The log never
   becomes a second copy of private data.
8. **Agents build emitters and handlers** through the same API as people,
   bounded by agent grants, spend budgets, quotas and loop guards.
9. **Bounded cost:** quotas per workspace, retention, archival.
10. **Postgres only.** One transaction covers the event, its runs and the
    state they change.

## 3. The model: six primitives

| Primitive | What it is |
|---|---|
| **Event** | An immutable fact. CloudEvents envelope: `id`, `source`, `type`, `subject`, `time`, `data` or `dataref`, plus `scope`, `actor`, `caused_by`, `root_id`, `depth`. |
| **Emitter** | Anything that calls `emit`. Registered kinds: channel adapters, webhook endpoints, connector subscriptions, schedules, monitors, Apps, agents (CLI/SDK/tool), people, Kortix itself. |
| **Handler** | `when <match> do <target> with <controls>`. Match: type glob, source, subject, filter expression. |
| **Target** (`do`) | What a run does, three kinds (2026-12-02, with Marko): `session` (a session handles it: new, or an existing one by key or id; the agent is a model agent or a program agent, which is code in a sandbox), `call` (HTTP, no session: an App's path or any URL), `person` (a task or approval card; the answer is an event). A connector call, a chain of calls, a transform or an emit is code: a `call` to an App or a program agent. |
| **Run** | One handler's job on one event: `queued → running → fired / failed / skipped / dead`. |
| **Wait** | A handler that fires once for a matching event or at a deadline, whichever comes first. A human task is a wait plus an assignee. |

Plus **claims** (a person or agent owns a subject; agent handlers hold off)
and the **catalog** (which event types exist, their shape, who emits and who
handles each).

One rule separates the log from everything else: **the log and the runs
decide what happens and who does it; a target owns its own delivery.** The
`session` target still delivers through the session's mailbox
(`session_lifecycle_commands`), the way an actor owns its mailbox. The log
replaces the decision paths, not every internal queue.

A second rule keeps aggregates consistent: **state transitions of the
aggregate that owns the change stay synchronous; side effects become
handlers.** Turn end still promotes the next prompt in the same transaction;
the Slack card, the push, the parent notice and the title become handlers of
`session.turn.ended`.

## 4. Storage (Postgres)

Decisions, with the evidence:

1. **No gapless per-workspace position, no head-row lock.** Measured on this
   branch's Postgres (16 cores, one workspace, one row per transaction):
   head lock 1,004 ev/s at 32 writers, p99 120 ms; `bigserial` 14,427 ev/s,
   p99 4.2 ms. The real emit transaction holds the lock longer (dedup, match,
   run inserts), so the real ceiling is lower. Every Postgres event store and
   queue in production avoids a counter row (Message DB, Marten, DBOS,
   Hatchet; Cybertec advises against it).
   - `id bigint generated always as identity`, `tx_id xid8 default
     pg_current_xact_id()`.
   - Readers (tail, catch-up, the Events page) read only
     `tx_id < pg_snapshot_xmin(pg_current_snapshot())`, cursor `(tx_id, id)`,
     exposed as an opaque string. This fixes the "a late commit is skipped"
     bug that a plain bigserial cursor has.
   - Every role that emits gets `idle_in_transaction_session_timeout`; the
     cursor lag (how far xmin trails) is a metric with an alert.
2. **Dedup without a lock:** `event_keys(workspace_id, source, source_id)`
   unique, `INSERT … ON CONFLICT DO NOTHING RETURNING`, 30-day TTL.
3. **Quotas without a hot row:** each replica counts per workspace in memory
   and flushes `+= delta` every 5 s to `event_usage(workspace_id, day)`. A
   soft quota: overshoot ≤ 5 s of traffic per replica. Custom and App emits
   past it answer 429.
4. **Runs:** a mutable queue row (every Postgres queue that scales does this).
   Claimed under READ COMMITTED with `FOR UPDATE SKIP LOCKED` through a
   partial index on queued rows `(lane_priority, available_at)` (DBOS: the
   partial index is what took them from ~8k/s to 30k/s). Attempts go to an
   append-only `run_attempts` table, not the queue row.
5. **Run outcomes are events, selectively:** `handler.failed`,
   `handler.dead`, `wait.expired`, `handler.skipped` (refusals) go into the
   log with `caused_by`. `queued` and `fired` are not logged; they are the
   event's handled state, read from the runs. Logging every transition
   doubles writes and feeds loops.
6. **Ordering lanes:** `run_lanes(handler_id, subject)` holds at most one
   running run. The executor claims the lowest `(tx_id, id)` queued run per
   free lane. A run that dies after its retries is parked (`dead`, event
   `handler.dead`) and the lane moves on, so one poison event never blocks a
   chat thread.
7. **Fan-out:** handlers indexed by `(workspace, type)`. Runs are inserted in
   the emit transaction up to 32 handlers; above that a dispatcher
   materializes the rest from the log cursor (the event is already durable).
8. **No NOTIFY in the emit transaction** (Recall.ai: the NOTIFY commit lock
   serialized every commit). Wake-ups: the inline path (below) plus a 250 ms
   executor poll.
9. **Partitions by time, never by workspace.** Weekly partitions for events,
   runs by month; detach concurrently, export to object storage, drop.

### The inline path (chat latency)

1. The request (a Slack webhook, a prompt) commits the event and its runs in
   one short transaction and answers the provider.
2. After commit, the same process claims its own `inline` runs by primary key
   (`UPDATE … WHERE id = $1 AND state = 'queued' RETURNING`) and runs them at
   once.
3. If the process dies, lease expiry hands the run to the executor's poll.

Target: event commit to handler start ≤ 20 ms p50 (Hatchet reports 20 ms
average queue time; Inngest 10–100 ms).

## 5. Access: claim check, not copies

- **Scope** on the envelope names the owner of the content: `public`,
  `user:<id>`, `session:<id>`, `thread:<…>`, `app:<id>`, `trigger:<slug>`. An
  unknown scope reads for nobody.
- **Content with an owning store travels by reference** (`dataref`, the
  CloudEvents claim-check extension): chat messages, prompts, session turns,
  App payloads, change requests. The event carries type, subject, ids and
  small non-sensitive metadata. A handler reads the content from the owning
  store, as its owner (runtime handler), as a workspace member (kortix.yaml
  handler) or as Kortix (built-in handler).
- **Content whose only home is the log stays inline:** custom emits, monitor
  diffs, webhook bodies (scope `trigger:<slug>`, the run-history rule), and
  Kortix's own events.
- Results: revoking access takes effect at once; erasing PII happens in one
  place; the event log is never the leak (the class of finding behind three
  Strix rounds on PR #13392).
- Agent checks stay where PR #13392 put them: create, edit, manual run, emit,
  and every automatic fire against the handler's owner.

## 6. Built-in handlers replace the direct calls

| Event (always emitted, thin) | Built-in handlers (Kortix-owned, visible, a workspace can add its own beside them) |
|---|---|
| `<platform>.message.received` | **converse**: identity check, route to the thread's session (lane: thread, inline; a message while a turn runs steers it) |
| `session.message.received` | **deliver**: into the session's mailbox (lane: session, inline) |
| `session.turn.ended` / `.failed` | chat relays (Slack/Teams/Telegram/Discord/email), push notification, subagent parent notice, idle watches, title, model-fallback revert, trigger run end |
| `change_request.merged`, `git.pushed` | origin notice, goal wake, base-move convergence, template prebuilds, snapshot, mirror invalidation |
| `connector.call.held` / `.decided` | approval card, continue the session |
| any event with a matching user rule | **notify** (`human` target): inbox row, push, email/digest by the person's preferences |

## 7. What agents get

**Making anything a source, cheapest first** (the ladder the kortix-events skill teaches):

1. A connector event exists (the catalog: Attio, Vercel, GitHub, …): subscribe. No code.
2. The provider sends webhooks: a webhook emitter endpoint (URL + secret; the type named, or read from a header or body field). No code.
3. Nothing pushes: a monitor App. Kortix calls its `/tick` every N minutes; it fetches and emits each item with the provider's own id as the event id, so the log records it once (30-day dedup) and the poller stays stateless. A stream (websocket, IMAP IDLE) is an always-on App.
4. The fact appears in a session: `kortix events emit`.
5. No API at all: a session with the browser on a schedule. Last resort.


- **Emitters they can create:** an HTTP endpoint (URL + secret + mapping →
  events of a type), a monitor (schedule + App code that polls and emits only
  what changed), a connector subscription, a custom emit from any session.
- **Handlers they can create:** every target kind, with controls: ordering
  key, concurrency per key, debounce, batch, throttle, priority lane, retry
  policy, deadline (waits).
- **The catalog:** `event_types(name, version, json_schema, sensitivity,
  examples)` plus derived emitters and handlers per type. `kortix events
  types` and the MCP server read it; emit validates against a declared schema
  (flag or block, per type). This is how My Kortix builds a company's
  automation without guessing event names.
- **Guardrails:** agent grants, spend budgets per handler, a 10-hop
  `caused_by` limit, one run per (handler, root event) for agent targets, an
  emission budget per handler per window.

## 8. Out of scope (stays separate, linked by ids)

| Store | Why it stays separate |
|---|---|
| `audit_events` | Compliance: captured by DB triggers even outside the app, tamper evidence, its own archive. Who did what, not what happened. |
| `gateway_request_logs`, `usage_events`, `credit_ledger` | Metering at high volume with billing semantics. |
| `session_logs*` (transcripts) | The session's own content store; events point at it. |
| PostHog product analytics | Product telemetry, not automation. |
| ClickHouse | Not now. Later an async read-only projection for long-range analytics, if the Events page needs it. Never the write path. |
| Kafka / Temporal | Not needed at Kortix's volume; both lose the single Postgres transaction. |

## 9. Delivery plan

Each phase lands as one PR from the event-core line, deletes the path it
replaces in the same PR, and has a measured acceptance bar.

| Phase | Content | Acceptance |
|---|---|---|
| **1. Foundation** (PR #13392; its migrations were unmerged, so the schema changed in place) | sequence position + `(tx_id, position)` cursor, no lock (D14); key-table dedup; usage after commit; one copy of content (D15); grants `app:`/`perm:` (D16); admission before recording (D17); who may bind a handler (D18); `handler.failed` (D19); merge dev; Strix clean | tail never skips a late commit (tested); concurrent appends and keys (tested); trigger, App, CR, channel suites and flows; live e2e 27/27 |
| **2. Chat on the log** | run lanes (per-subject order, poison parked) and the inline claim; an attempts table; channel adapters only emit; built-in `converse` handler; delete the integration inbox queues and the Slack redelivery path; a claimable-runs partial index if the claim scan measures slow | Slack and Teams first-reply latency p50/p95 within +50 ms of the baseline measured before the change; per-thread order test; Slack/Teams/Telegram/Discord/email flows |
| **3. Sessions on the log** | `session.message.received` → `deliver`; `session.turn.ended` always emitted; turn-end side effects become built-in handlers; notifications as the `human` target | prompt-to-first-token unchanged; every turn-end side effect visible as a handler run |
| **4. Handler power** | the `call` target to any URL, the `person` target (tasks, approvals), waits with deadlines (a cursor, so an earlier event still matches), debounce, batch, throttle, concurrency per key | one flow per control |
| **5. Agents build automation** | catalog with schemas, webhook emitter endpoints (independent of any handler), `kortix emitters ls` with silence alerts, the monitor template, the source ladder in the kortix-events skill and a kortix-system router line, the Events page (failed / ignored / pending, claims, replay) | My Kortix builds a monitor from one prompt and a handler fires on it, in the live e2e |
| **6. Fold the rest** | goals, spaces, CR/git side effects, sales outbox; archival to object storage | the inventory's bypass list is empty except §8 |

## 10. Decisions for Marko

1. Audit, metering, transcripts and analytics stay separate stores (§8).
2. The public event cursor becomes an opaque string; `position` as a gapless
   number goes away. No released client depends on it (the events SDK and
   CLI ship in PR #13392).
3. A chat message that arrives while a turn runs steers that turn (today's
   behavior, now an explicit handler control).
4. Phase 1 merges as the foundation before phase 2 starts; each later phase
   is its own PR. One PR for all six would exceed what a person can review
   and would hold every phase hostage to the slowest.

## Sources

Internal inventory and benchmark: this session, 2026-12-02. External:
Inngest (concurrency, debounce, batching, waitForEvent, queue fairness),
Restate (virtual objects, awakeables), DBOS (making Postgres queues scale),
Hatchet (multi-tenant queues, v1 engine), Trigger.dev (concurrency,
idempotency, wait-for-token), Temporal (limits), Kafka (partitioning,
compaction), Kurrent (persistent subscriptions), Message DB, CloudEvents
(spec, `dataref`), Postgres docs (NOTIFY, partitioning), Recall.ai (NOTIFY
at scale), Marten (high-water mark), Cybertec (gapless sequences).
