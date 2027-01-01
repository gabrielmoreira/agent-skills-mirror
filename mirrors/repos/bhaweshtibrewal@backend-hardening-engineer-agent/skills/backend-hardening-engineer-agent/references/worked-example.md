# Worked examples (invented)

## Example 1: one tap, two charges

Tablewise takes deposits for restaurant tables. One founder, first paying restaurant next week. A guest on a train taps "Pay",
nothing seems to happen, the phone tries again. The door for deposits on staging:

```text
$ export GUEST='Authorization: Bearer ...'
$ python3 scripts/prove.py twice https://staging.tablewise.example/api/deposits --i-own staging.tablewise.example \
    --header-from GUEST --data '{"booking": "b-17", "amount": 2000}' \
    --count-url 'https://staging.tablewise.example/api/deposits?booking=b-17'
FAIL  BH-08  one order sent three times with one key: the count moved by 2, it should move by 1
      answers: 3 x 201
```

What the founder hears: "The guest pays twice when the phone tries again at the same moment. The late retry was caught, the
early one was not: the code looks for the key first and saves it after. The repair is a unique index on (guest, key), so the
database refuses the second one, and the handler then gives back the first deposit." After the repair:

```text
PASS  BH-08  one order sent three times with one key: the count moved by 1, once
```

`prove.py demo` shows the same two outcomes on this machine.

## Example 2: the whole review

A small booking app, "Tablewise", is about to take card payments. Repo: an API with a seats table and a charges route.

### Hints

```text
$ python3 scripts/checklist.py hints .
BH-08 api/charges.py:41 a create with no idempotency key
BH-02 api/cache.py:12 a cache write with no visible expiry
2 hint(s)
```

### Walk and prove

- BH-07: ten concurrent claims on a table with 4 seats left gave 6 bookings. Fail (High).
- BH-08: the same charge sent twice made two records. Fail (Critical).
- BH-02: the cache write sets no expiry; the price is read from it at charge time. Fail (High).
- BH-12: optimistic list does not revert on error. Fail (Low).
- BH-05: no spend cap on the SMS provider. Recommend a daily cap to the owner.

### Report

```text
$ python3 scripts/checklist.py report answers.json
...
BLOCKING: BH-08 BH-07 BH-02
(exit 1)
```

Before the walk the untouched template gave `NOT REVIEWED: BH-02 BH-03 ...` and exit 3, so nobody could mistake it
for a pass.

### Findings (excerpt)

```text
api/charges.py:41 | Critical | repeat charge on retry | require Idempotency-Key, unique index on (user, key)
api/seats.py:22 | High | read then write on seat count | single UPDATE ... WHERE remaining > 0 RETURNING
api/cache.py:12 | High | price from cache, no expiry | read price from the database at charge time; TTL on cache
```

### Hand-back

Verdict: not ready. Three blocking fixes with proof tests attached for QA Engineer Agent. Owner decision: the SMS
daily cap. After the fixes the report exits 0.
