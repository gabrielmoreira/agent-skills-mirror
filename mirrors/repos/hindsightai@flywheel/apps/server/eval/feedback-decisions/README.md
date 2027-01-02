# Feedback decision replay

Three fictional exhibit-team cases test whether a later lead can recover an action, its author and its scope from saved feedback. Each case in `cases.json` supplies the original comment, changes to a draft-review standard, a follow-up question and four grading checks.

Run the route test with a test PostgreSQL instance to export decisions using the fake memory client. The optional Python comparison requires the requests package, ANTHROPIC_API_KEY and HINDSIGHT_API_KEY. It sends the fixture to a new Hindsight Cloud bank and uses paid model calls for source selection, answers and grading.

```sh
FEEDBACK_REPLAY_EXPORT=/tmp/feedback-capture.json pnpm --filter @hindsightai/server exec vitest run test/routes/agent-feedback-decisions.test.ts
python3 apps/server/eval/feedback-decisions/pilot.py /tmp/feedback-capture.json /tmp/feedback-results.json
```

The runner compares comment search, local decision search and optional Reflect. For each method it opens up to two sources and generates three answers per case. Output records the sources, four binary grades per answer, token use and timing. The console reports immediate-action passes, answers passing all four checks and median answer-plus-selection tokens.

## Repair missed deliveries

Set `FLYWHEEL_DATABASE_URL` to the intended, migrated instance. From the repository root, preview a single function.

```sh
pnpm --filter @hindsightai/server exec tsx eval/feedback-decisions/repair.ts COMPANY_UUID TEAM_UUID FUNCTION_UUID
```

Append `--apply` to queue only the eligible, unscheduled revisions shown by a fresh check. The regular worker sends them. The command prints decision IDs and never replays messages, edits, approvals or agent runs. A repeated scan skips queued and delivered rows. Previously delivered documents need a separate audit.
