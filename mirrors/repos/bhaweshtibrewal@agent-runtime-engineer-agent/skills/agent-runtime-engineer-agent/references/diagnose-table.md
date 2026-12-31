# Diagnose in order

## "It did not run"

Walk top to bottom. Stop at the first "no". Write the evidence next to each answer.

| # | Question | Evidence |
|---|----------|----------|
| 1 | Is the agent set up to run on its own (active, has a provider key or model)? | The agent record. A skip outcome with a reason. |
| 2 | Did the event reach the wake route? | Route logs for the event id. The trigger or webhook delivery log. |
| 3 | Did the wake route skip it on purpose? | Breaker notice, routing rules, untrusted sender, balance hold. Each should log its branch. |
| 4 | Was a job enqueued? | Queue dashboard or a read-only health script: runs per task, the "not completed" list. |
| 5 | Is the deployed worker current? | Compare the deployed commit with the main branch head. |
| 6 | Is the worker environment intact? | Read back each required name and its length. Empty strings count as missing. Sync tools have blanked secret values before. |
| 7 | Is the database trigger or webhook still installed and pointing at the right URL with the right secret name? | A read-only catalogue query with its expected answer. Hand it to the user to run. |

Steps that read production need the user's go. Ask for all of them in one message, with what each answer means.

## "It ran, but the result was wrong"

- **Provider failed.** Check the error kind: auth, quota, rate limit, timeout, bad request.
- **Empty reply.** Should end as its own outcome. If it was posted or charged, that is the bug.
- **Held.** An approval is pending. Look at the approvals table, not the worker.
- **Wrong context.** Print the context size and item ids the run saw (never the content of private items).
- **Posted twice.** Look for two jobs with one key, or a retry after a post with no keyed write.
- **Charged wrongly.** Find the charge call. Is it after the post? Is it keyed on the run id? Does a failed post skip it?

## "It ran, but timed out"

- **Platform maximum.** Every runner has a maximum duration (a serverless function limit, a job timeout). Find it in the
  platform settings and compare with the run's duration in the logs.
- **Fix with checkpoints.** Split long work into steps. After each step, write a checkpoint (step number, partial
  result id) keyed on the run id. A resumed job reads the checkpoint and starts at the next step.
- **Never retry a timed-out run from the start** if it already posted or charged. Read the checkpoint first.

## "It is stuck in queued"

| # | Question | Evidence |
|---|----------|----------|
| 1 | Is the queue paused? | The queue dashboard or its status API. |
| 2 | Is the concurrency limit reached? | Running count versus the limit. Long runs holding every slot. |
| 3 | Is a poison message blocking the head? | The same job failing and coming back. Its attempt count. |
| 4 | Are the workers up and pointed at this queue? | Worker logs. The queue name in the worker config. |

## Dead letters

A job that fails past its retry cap goes to a dead letter queue with outcome `error` and its last error kind. It is
never dropped silently.

To replay one safely:

1. Read the job's key and its error kind. Fix the cause first.
2. Check the ledger and the posts for that key. If a post or a charge already exists, do not replay. Close it by hand.
3. Replay by key, one job at a time. The duplicate check makes a second replay a no-op.
4. Write the replay in the incident note: key, time, who replayed and the new outcome.
