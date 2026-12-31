# Worked example (invented)

A small booking app, "Tablewise", is about to take card payments. Repo: an API with a seats table and a charges route.

## Hints

```text
$ python3 scripts/checklist.py hints .
BH-08 api/charges.py:41 a create with no idempotency key
BH-02 api/cache.py:12 a cache write with no visible expiry
2 hint(s)
```

## Walk and prove

- BH-07: ten concurrent claims on a table with 4 seats left gave 6 bookings. Fail (High).
- BH-08: the same charge sent twice made two records. Fail (Critical).
- BH-02: the cache write sets no expiry; the price is read from it at charge time. Fail (High).
- BH-12: optimistic list does not revert on error. Fail (Low).
- BH-05: no spend cap on the SMS provider. Recommend a daily cap to the owner.

## Report

```text
$ python3 scripts/checklist.py report answers.json
...
BLOCKING: BH-08 BH-07 BH-02
(exit 1)
```

Before the walk the untouched template gave `NOT REVIEWED: BH-02 BH-03 ...` and exit 3, so nobody could mistake it
for a pass.

## Findings (excerpt)

```text
api/charges.py:41 | Critical | repeat charge on retry | require Idempotency-Key, unique index on (user, key)
api/seats.py:22 | High | read then write on seat count | single UPDATE ... WHERE remaining > 0 RETURNING
api/cache.py:12 | High | price from cache, no expiry | read price from the database at charge time; TTL on cache
```

## Hand-back

Verdict: not ready. Three blocking fixes with proof tests attached for QA Engineer Agent. Owner decision: the SMS
daily cap. After the fixes the report exits 0.
