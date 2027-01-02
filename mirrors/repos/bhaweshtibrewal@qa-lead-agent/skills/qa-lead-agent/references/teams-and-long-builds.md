# With other people and on long builds

Three notes that were separate files before. Alone you need them rarely.

## How we review QA work

Review is there to catch real problems. Every extra reviewer costs time and rarely finds more. These are the defaults.
A team can make any of them stricter in its own rules.

### The path for ordinary work

1. **Self-check first.** Whoever ran the proof plan reads the record once against "done when" and fixes gaps before
   handing it up. A record with a missing clause goes back without a review.
2. **One independent judge.** Someone who did not run the steps judges the evidence. They get the plan, the record and
   the deployment and commit. They do not get the runner's opinion of how it went.
3. **Specialists only on a trigger.** Add a security check when the flow touches sign-in, permissions or secrets. Add a
   legal check when it changes policy words. Add one browser run when it changes what a user sees. Nothing else.
4. **One fix round.** Approve it, or return it one time in writing. Later findings ship as tracked follow-ups.
5. **No audit of an audit.** A small fix to a finding gets no second judging. Nobody reviews the review.
6. **Ship first, prove after.** Ordinary work may go live before the proof run. The proof then runs in the background
   and its findings become the one fix round.

### The full path (never lean)

Money, sign-in and permissions, data loss, migrations and legal words keep every check:

- automated tests on changed code and the full suite before release
- a production proof run as `severity-and-risk.md` requires
- a rollback or cleanup path written before the run
- the owner's approval for any production write

### Findings line

Use one line per finding, most serious first. It matches the code review format so one tracker can hold both:

```text
WHERE | severity | problem | fix
```

`WHERE` is `FILE:LINE` for code, or `step <n>` plus the evidence line for a proof run. Severity follows
`severity-and-risk.md`. When a finding moves to a code reviewer, Blocker reads as Critical. Major and Minor keep
their names.

### Decision rules

- When unsure whether a full-path area applies, treat it as applying.
- A passing test proves only what it checks. It is never the whole verdict.
- A judge who finds nothing says so in one line. A review is not graded by how many findings it has.

## Numbers and coverage

A green result is only as good as what it looked at.

### Coverage first

- Compare items checked with items that exist. Put both numbers in the first line of the report.
- Count partly read items apart from checked ones. Skipped tests follow "Run evidence and freezing" below.
- A bulk run that stops at a size cap can still exit quietly. Count the outputs, not the exit code.
- Items the tool could not check need another method or an open row. Never drop them.

### Numbers

- Name the version, the machine and the date next to each number. If the version changed since, say "not rerun".
- Mark a simulated or stubbed run inside the raw file and in the report. Never put it in one table with real runs.
- Keep the raw runs. Build the report from them with a script, so a number cannot be typed wrong.
- Compare like with like: same input, same limits, same moment.

### Flags and scores

- Open the flagged line before you accept a severity. Text that warns about an attack can look like the attack.
- Report how many flags you opened and how many you did not.
- State what a clean result does not prove.

```
CHECKED: <n> of <total>     PARTLY: <n>     NOT CHECKED: <n, listed in <file>>
KIND: real | simulated     VERSION: <id>     DATE: <date>
FLAGS OPENED: <n> of <n>     REAL ISSUES: <n>
DOES NOT PROVE: <one line>
```

## Run evidence and freezing

### Skipped is not green

- Report executed, skipped and inconclusive counts for every run.
- A run where checks were skipped for missing dependencies, or where nothing actually executed, is not evidence.

### Fail-first

- Every fix's test must fail on the old code: stash the fix, run the test, see it red, then restore the fix.

### Hidden groups

- A suite script that stops at the first failing group hides every later group. Run the remaining groups separately
  before landing.
- After a batch of merges, run the full suite on the merged head as well.

### Where the full suite runs

- Run the whole suite on the dev machine once per branch, when it is ready to land (key `suite_where`). Do not run it
  on hosted CI per push; per-push runs can use up a month of free hosted minutes in days. Start a hosted run by hand
  only when the machine cannot take it.

### Mistake register

- On long or unattended builds, keep a register of every mistake a person caught (key `mistake_register`).
- A recurring reviewer-then-fixer loop checks each new piece against it, so nobody re-checks a class of mistake by
  hand.

### Sweep, then freeze

- Run one typed sweep first: sizing, terms and restated facts.
- Then freeze the build by hash and count clean rounds (key `clean_rounds`). Notes outside the error list never touch
  the frozen build.

### Freeze wording before pinning it

- Tests that pin exact wording turn every copy change into a fix commit. Agree the words first, then write the tests
  that pin them.
