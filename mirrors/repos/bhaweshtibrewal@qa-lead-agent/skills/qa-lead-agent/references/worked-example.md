# Worked examples (invented)

## A. Three green tests

An invented piano school sells lessons: 35 euros each, from ten lessons 10 percent off, students 10 euros off above 100. A coding
agent wrote `price.py` and three tests. All green. The files are in `scripts/sample/`.

```text
$ python3 ../gate_check.py --gate "python3 check_price.py" --break price.py
Untouched: exit 0 in 0.1 s
8 of 15 breaks were noticed (15 possible, --max 20)

The gate stayed green with these:

| Where | Break | The line | Became |
|---|---|---|---|
| price.py:6 | limit moved by one | `if lessons <= 0:` | `if lessons < 0:` |
| price.py:9 | limit moved by one | `if lessons >= 10:` | `if lessons > 10:` |
| price.py:9 | a number changed | `if lessons >= 10:` | `if lessons >= 11:` |
| price.py:11 | limit moved by one | `if student and total > 100:` | `if student and total >= 100:` |
| price.py:11 | a number changed | `if student and total > 100:` | `if student and total > 101:` |
| price.py:12 | a number changed | `total = total - 10` | `total = total - 11` |
| price.py:13 | a number changed | `return round(total, 2)` | `return round(total, 3)` |
```

What that means for the founder: nobody has checked what ten lessons cost. The tests ask for 1 and for 20. If the code gave the
discount from eleven lessons on, every customer who books exactly ten would pay 350 instead of 315 euros and the tests would
stay green. Nor does any test check that a student gets exactly 10 euros off, or that zero lessons are refused.

Six checks were added (`check_price_after.py`): 9 and 10 lessons, zero lessons and a student with 2, 3 and 4 lessons.

```text
$ python3 ../gate_check.py --gate "python3 check_price_after.py" --break price.py
Untouched: exit 0 in 0.1 s
12 of 15 breaks were noticed (15 possible, --max 20)

The gate stayed green with these:

| Where | Break | The line | Became |
|---|---|---|---|
| price.py:11 | limit moved by one | `if student and total > 100:` | `if student and total >= 100:` |
| price.py:11 | a number changed | `if student and total > 100:` | `if student and total > 101:` |
| price.py:13 | a number changed | `return round(total, 2)` | `return round(total, 3)` |
```

The three that are left change nothing: a price is a multiple of 35 or of 31.5, so it is never 100 or 101 and never has a third
decimal. That is written down and the work ends here. Chasing them would be a waste.

**Verdict on the tests:** they guard the price now. That says nothing yet about the checkout page. Its proof is a booking of ten
lessons with a test account that ends at 315 euros.

## B. Proof plan and verdict for an invite flow at Company A

Invented company, invented ids. Company A ships team invites. Done when: (1) an admin can invite by email, (2) the
invitee can join from the email link, (3) the admin sees the new member in the members list, (4) an expired link is
refused.

### 1. Risk and strategy

Invites touch permissions, so `severity-and-risk.md` says: automated tests with an outsider test, plus a production
proof run. One exploratory charter on invite links.

### 2. Proof plan (short form)

```text
Environment: production   Deployment: dep-example-41   Commit: 3f9a2c1
Approved by: product owner (test account writes only)

| # | Proves clause | Action | Evidence expected |
| 1 | 1 | Admin test account invites qa-invitee-1 at the test domain | invite id, status pending |
| 2 | 2 | Open link from the test inbox, join | member id, team id |
| 3 | 3 | Admin reloads members list | screenshot showing qa-invitee-1 |
| 4 | 4 | Open a link created 8 days ago | refusal screen, status 410 |

Data created: 2 invites, 1 member row. Cleanup: remove by test-domain email.
Kept data: real team members (never touched).
```

### 3. Record and judgement

| Clause | Evidence line | Result |
|---|---|---|
| 1 | step 1, invite inv-example-88, 09:14 UTC | shown |
| 2 | step 2, member mem-example-12, 09:16 UTC | shown |
| 3 | step 3, screenshot members-after.png, 09:17 UTC | shown |
| 4 | step 4 | missing: the run used a link 2 days old, so it was accepted |

Right code: deployment commit matches the reviewed branch, source diff empty. Cleanup query returns 0 rows.

**Verdict: PARTIAL.** Clause 4 has no evidence. To show it: create an invite, set its expiry in the past in the test
account and open it.

Findings:

```text
1. Major Step 4: expired link should be refused / the run used a link 2 days old. Evidence: step 4 line. Owner: QA.
```

### 4. Exploratory charter result

45 minutes on invite links. One Minor found: "1 members" on the members header. Logged with an owner.

### 5. Second run and hand-back

Clause 4 shown at 11:02 UTC with a 410 refusal. **Verdict: VERIFIED.** The feature joins the ready-to-mark list with
a link to its record. The owner gives the final go.
