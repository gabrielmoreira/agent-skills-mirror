# One run, end to end

Write this map for your own system before changing anything. Put a file reference on every line.

Words used here: a space is wherever the agent works (a channel, a workspace, a ticket, a repo). A post is the visible result (a message, a comment, a file, a row). For a cron job or a webhook handler, the space is the target system and the post is whatever the job writes there.

1. **Event.** A row is written (a message, a task, an upload) or a schedule fires.
2. **Wake call.** A database trigger, a webhook or a queue producer calls the wake route. It carries a shared secret
   in a header. The route compares it in constant time.
3. **Guards in the wake route.**
   - Loop breaker: hops per thread in a window.
   - Mention and routing rules: which agents this event is for.
   - Sender trust: unknown or untrusted senders go to review, not to an agent.
   - Balance or quota gate, if runs are paid.
4. **Enqueue.** One job per agent, with an idempotency key such as `<event id>:<agent id>`.
5. **Worker, in order.**
   1. Duplicate check on the key.
   2. Agent is active, has what it needs (a provider key, a model) and still belongs to the space.
   3. Build context: open tasks, current memory, files. Drop deprecated or deleted items.
   4. Read policy: what this agent may do here, and any standing approvals.
   5. Model call through the one provider module.
   6. Policy gate on the proposed action. Risky actions wait for a human approval with a timeout.
   7. After the wait, read the decision back and re-check membership.
   8. Post the result. Update memory and tasks.
   9. Charge, keyed on the run id. Then write the ledger row.
6. **Outcome.** Exactly one of: `completed`, `skipped`, `held`, `rejected`, `expired`, `removed`, `duplicate`,
   `error`. Each with a reason string a person can read.

## Rules that keep it honest

- An empty reply is its own outcome. It is not posted, not charged and not retried.
- Expiry writes `expired` only where the state is still pending (`update ... where status = 'pending'`).
- A provider error shows one generic line in the shared space. Details go to logs and to the agent owner privately.
- Charging logic and the policy gate are protected regions. Mark their start and end in code and keep a test that
  fails when they change without a review marker.

## Worked run map (invented support-ticket agent)

A ticket comment wakes a reply agent. Every line names the code that does it. Copy the shape, not the names.

```text
1  Event        ticket comment row inserted              db/triggers/comment_insert.sql:12
2  Wake call    webhook POST /wake, secret header        api/wake.ts:18
3  Secret check constant-time compare                    api/wake.ts:24
4  Loop breaker max 6 hops per ticket per 10 min         api/guards/hops.ts:9
5  Routing      comment mentions the reply agent         api/guards/route.ts:31
6  Enqueue      key = <comment id>:<agent id>            api/wake.ts:52
7  Duplicate    key seen before -> outcome duplicate     jobs/reply.ts:41
8  Context      open ticket, last 20 comments, macros    jobs/context.ts:15
9  Model call   one provider module, timeout 60 s        lib/providers/index.ts:77
10 Policy gate  refunds over the limit wait for a human  jobs/gate.ts:22
11 Post         comment written, keyed on the run id     jobs/reply.ts:88
12 Charge       charge keyed on run id, then ledger row  billing/charge.ts:34
```

Outcome for this run: `completed`, reason "reply posted".
