# Worked example: double replies at Company A

Invented company, invented numbers. It shows one bug from symptom to hand-back.

## Symptom

Company A runs a reply agent on its help desk. On Tuesday, 14 tickets got the same reply twice. 9 of those customers
were charged twice. The owner asks: "Find why and make it stop."

## Run map (short)

The engineer writes the map first (see `run-lifecycle.md`). The relevant lines:

```text
6  Enqueue      key = <comment id>                    api/wake.ts:52
7  Duplicate    checks key in jobs table               jobs/reply.ts:41
11 Post         insert comment (no key)                jobs/reply.ts:88
12 Charge       charge(amount) (no key)                billing/charge.ts:34
```

## Diagnosis

1. The key is the comment id only. Two agents on one ticket share a key, but that is not this bug.
2. The logs show every doubled run had a timeout at 30 s, then a retry. The first attempt had already posted.
3. The post and the charge are not keyed, so the retry posted and charged again.

First failing step: line 11. Evidence: 14 runs with two posts, each pair 31 to 34 seconds apart, all after a timeout.

## Fix

- Key changed to `<comment id>:<agent id>`.
- Post writes with `on conflict (run_id) do nothing`. Charge passes the run id as its idempotency key.
- Timeout raised to 60 s, the platform maximum. Long runs write a checkpoint after the post.
- Error table applied: timeouts retry 3 times. After that the job goes to the dead letter queue.

## Tests added

`duplicate` (same key twice gives one post, one charge) and `error` (timeout past the cap ends in the dead letter
queue, no second post). Both failed before the fix and pass after.

## Hand-back

```text
Change: keyed post and charge, new dedupe key, timeout 60 s, checkpoint after post
Outcome tests: 8 of 8 pass
Deploy check: worker on commit 4f2a91c, 6 env names present, none empty
Refunds: 9 double charges listed for the finance owner (run ids attached)
Review: platform engineering lead; security engineer for the charge change
```
