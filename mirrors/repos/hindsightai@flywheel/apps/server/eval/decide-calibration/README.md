# The calibration of the decision model

This runner sets the threshold of each decision of the decision model `hs-decide-1-flash`.

The decision is D1.

## When to run it

Run it after each change to:
- the instructions of a decision;
- the state that a caller sends;
- the model version.

CI does not run it. It sends each case to the decision model.

## The labeled set

A labeled set is a JSONL file. One line is one case:

| Field | What it holds |
| --- | --- |
| `decision` | `d1`. |
| `state` | The text the model reads. Build it as the caller builds it. |
| `options` | The options of the case. |
| `label` | The correct option, set by hand. It must be one of the options. |
| `instructions` | Optional. With none, the case uses the instructions of its decision in `src/eval/decide-format.ts`. |

`src/eval/decide-format.ts` reads the file. A bad line stops the run before any call, and the error names the line.

`fixtures/sample.jsonl` holds 7 invented cases. A unit test reads it. Do not calibrate with it.

The real cases hold the person's own words. They live in `apps/server/eval/replay-feedback/fixtures/private/decide/`.
Git ignores that folder. Never commit a real case.

To build the real set:
1. Take the comments of the person in the live organization.
2. Label each comment for D1 by hand.
3. Aim for 100 cases for D1.
4. The person checks the labels before the run.

## How to run it

The run sends the private cases to the hosted model. Get the person's yes first.

```sh
FLYWHEEL_HINDSIGHT_API_KEY=<key> pnpm --filter @hindsightai/server eval:decide
FLYWHEEL_HINDSIGHT_API_KEY=<key> pnpm --filter @hindsightai/server eval:decide path/to/one.jsonl
```

The hosted model takes the Hindsight Cloud key. `FLYWHEEL_DECIDE_API_KEY` replaces it, if set. A local model needs no key: set
`FLYWHEEL_DECIDE_URL` to it.

Without a decision model, the server asks the harness: the agent CLI that runs the agents. To calibrate the harness,
set `FLYWHEEL_DECIDE_BACKEND=harness`. The run then never calls the decision model. It sends each case to the CLI of this
machine, with the CLI's sign-in and the default model of an agent. `FLYWHEEL_DECIDE_HARNESS` names the CLI, `claude_local`
or `codex_local`. With none, the runner takes the CLI that the server recommends. The run sends the private cases to
the CLI's provider, so get the person's yes first here too.

```sh
FLYWHEEL_DECIDE_BACKEND=harness pnpm --filter @hindsightai/server eval:decide
FLYWHEEL_DECIDE_BACKEND=harness FLYWHEEL_DECIDE_HARNESS=codex_local pnpm --filter @hindsightai/server eval:decide path/to/one.jsonl
```

A harness that says it is unsure gives no confidence. The table counts it in **below the step**.

The runner calls `decide` with `record: false`, so it writes no row. It prints one table for each decision. Each row
is a confidence step of 0.05. It gives:
- **decided**: the answers at or above the step;
- **accuracy**: the share of those answers that match the label;
- **below the step**: the share of all answers below the step. An unreachable answer counts here. The server does not act on such an answer of D1: the note goes to the team lead.

The last line of each table gives the lowest step where the accuracy is at least 95%.

## After the run

Write each threshold into `apps/server/src/services/decide-thresholds.json`. A decision has one threshold, for the
decision model and for the harness. Give the date and the numbers in `calibration`:

```json
"d1": { "threshold": <step>, "calibration": { "date": "<date>", "cases": <n>, "accuracy": <at the step>, "belowTheStep": <share> } }
```

Commit the thresholds in their own commit: `feat(memory): thresholds from calibration`.
