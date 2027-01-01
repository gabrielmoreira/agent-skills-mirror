# Findings format

```text
FILE:LINE | severity | problem | fix
```

## Proof

A Critical or a Major carries a fifth part: what shows it. `lint --proof` refuses one without it. An agent that cannot write the
proof has a question, not a finding.

```text
src/api/orders.ts:42 | Critical | any customer reads any order | load it with the owner in the query | proof: GET /orders/2 signed in as customer 1 gives 200
src/jobs/retry.ts:88 | Major | a retried job charges again | pass the job id as the repeat key | proof: the test "same job twice, one charge" fails with 2 charges
```

| Kind of bug | What counts as proof |
|---|---|
| Missing owner check | The request, who sends it and the answer |
| Double charge or double write | A test that runs it twice, with the count |
| Race | A test with two calls at once, with the count |
| Unsafe input | The exact input and where it comes out |
| Silent fallback | The step that fails and what the user sees |
| Unsafe migration | The rows or the running code that it breaks |

## Severity

| Severity | Meaning | Merge rule |
|---|---|---|
| Critical | Data loss, a security hole, wrong money, broken sign-in or a crash on a main path | Blocks the merge |
| Major | Wrong behaviour on a real path, a missing test for risky logic or a contract break | Merge only with the owner's yes |
| Minor | Naming, small clean-ups, a missing edge-case test on a safe path | Ship; log a follow-up |

## Good findings

```text
src/api/orders.ts:42 | Critical | GET /orders/:id returns any order without checking the caller owns it | load the order with owner_id = caller and answer 404 when it is not theirs
src/jobs/retry.ts:88 | Major | a retried job charges again because the charge has no idempotency key | pass the job id as the idempotency key to the charge call
src/ui/Table.tsx:15 | Minor | the empty state says "No data" with no next step | say what is missing and link the create action
```

## Bad findings (and why)

- "Consider improving error handling." No line, no issue, no fix.
- "This looks risky." No severity, no reason.
- A finding on code the diff did not touch, unless the diff makes it reachable.

## The verdict

- `SAFE TO MERGE`: no Critical and no Major open.
- `MERGE WITH OWNER YES (n Major)`: Majors open, no Critical.
- `BLOCKED (n Critical)`: at least one Critical open.

Every finding ends fixed, or logged with a reason and an owner.
