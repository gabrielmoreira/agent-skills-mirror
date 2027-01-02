# The replay eval

This eval replays streams of feedback through the learning loop on a real Hindsight. It measures how well a
person's notes become rules.

## When to run it

Run it before every change to:
- `apps/server/src/services/distill.ts`;
- `apps/server/src/services/rule-sweep.ts`;
- the bank template (`apps/server/src/services/bank-template.ts`).

CI does not run it, because it needs an LLM.

## What it does

A fixture is an ordered stream of events for one function. An event is one of these:
- a note of the person: `comment`, `verdict` or `answer`;
- a `review` by an agent;
- a `reading` of a result.

Each note has an expected outcome: `new`, `none`, or `repeat of <n>`. `<n>` is the number of the earlier note that
gave the rule. `repeat of 3 or 7` accepts a repeat of either rule.

For each fixture, the runner does these steps:
1. It makes an organization, one agent for each role, a team, a function and its stages. The team gets a new bank.
2. It installs the skills of the fixture for the agent of each skill's role.
3. For each note, it writes the note as a comment of the person on the task of the event. Then it calls
   `personRules.fromNote`, which runs `distill` and `personRules.apply`. A new rule runs the sweep against the skills.
4. It skips each review and each reading. The server sends no event to Hindsight, so they change no result.
5. It deletes the bank. `--keep-banks` keeps it.

The runner prints one line for each note and for each contradicted skill line. Then it prints 4 numbers for each
fixture:
- **Repeats matched**: the share of expected repeats where the distiller counted a repeat of the right rule.
- **New made a rule**: the share of `new` notes that made a rule.
- **None made no rule**: the share of `none` notes that made no rule. A false repeat counts as no rule here.
- **Sweep found**: the share of contradicted skill lines that the sweep amended. An amendment counts when its quote
  and the line hold one another, after white space is made one space.

It exits 1 when a number is under 0.8. It exits 2 when it cannot run.

The repeat rate on the team page (Task K1) uses the distiller's own judgment of a repeat. Read it next to the
"Repeats matched" number below.

## How to run it

The runner needs:
- the Postgres of the server tests (`FLYWHEEL_DATABASE_URL`, default `postgresql://flywheel:flywheel@localhost:5440/flywheel`).
  It uses its own database, `flywheel_test_replay_eval`, and drops it at each start.
- a Hindsight with an LLM at `FLYWHEEL_HINDSIGHT_URL`. Never point it at the production Hindsight.

One way to run Hindsight on this machine:

```sh
uv venv --python 3.12 /tmp/hs-venv
VIRTUAL_ENV=/tmp/hs-venv uv pip install hindsight-api-slim==1.2.1
PGPASSWORD=flywheel psql -h 127.0.0.1 -p 5440 -U flywheel -d postgres -c "create database hindsight_replay"
PGPASSWORD=flywheel psql -h 127.0.0.1 -p 5440 -U flywheel -d hindsight_replay -c "create extension if not exists vector"
HINDSIGHT_API_DATABASE_URL=postgresql://flywheel:flywheel@127.0.0.1:5440/hindsight_replay \
HINDSIGHT_API_LLM_PROVIDER=gemini HINDSIGHT_API_LLM_MODEL=gemini-3.5-flash-lite HINDSIGHT_API_LLM_API_KEY="$GEMINI_API_KEY" \
HINDSIGHT_API_EMBEDDINGS_PROVIDER=google HINDSIGHT_API_EMBEDDINGS_GEMINI_API_KEY="$GEMINI_API_KEY" \
HINDSIGHT_API_RERANKER_PROVIDER=rrf HINDSIGHT_API_PORT=8890 HINDSIGHT_API_HOST=127.0.0.1 \
/tmp/hs-venv/bin/hindsight-api
```

Use `gemini-3.5-flash-lite`. Two other models failed on 2026-11-22:
- `gemini-3.5-flash`, the default, spends the 1,024-token output cap of each reflect tool call on thinking. About half
  of the distill reflects then fail. The Gemini provider of Hindsight ignores `HINDSIGHT_API_LLM_REASONING_EFFORT`.
- `gemini-2.5-flash-lite` gets HTTP 400 on every call from the API version that the provider uses.

Then:

```sh
FLYWHEEL_HINDSIGHT_URL=http://127.0.0.1:8890 pnpm --filter @hindsightai/server eval:replay
FLYWHEEL_HINDSIGHT_URL=http://127.0.0.1:8890 pnpm --filter @hindsightai/server eval:replay --only support-desk
```

The runner reads the LLM calls from the `/metrics` page of Hindsight and prints them for each fixture. Flywheel
calls no LLM itself. The distill and the sweep are reflects on Hindsight.

## The fixtures

The public fixtures cover a support desk and finance approvals. Each defines its own feedback stream, expected rule outcomes, and skills. Use these as examples when writing a new fixture. Local cases can go in the ignored `fixtures/private/` directory.
