# Running the fleet

## Briefs

An agent knows nothing beyond its brief. Keep it short, pass paths not pastes, fence its write paths, give it a
checkable finish line and a tool-call count after which it writes a hand-off note and stops. To lint a brief before launch, hand it to
Task Brief Writer Agent (`task-brief-writer-agent`) rather than repeating its rules here.

### Brief template (filled, invented)

```text
GOAL: add a CSV export button to the orders table
READ ONLY: web/orders/, docs/api.md
WRITE ONLY: web/orders/export.ts, web/orders/export.test.ts (branch export-csv, own worktree)
DONE WHEN: `npm test -- export` passes and web/orders/export.ts exists
BUDGET: about 30 tool calls, then write the hand-back note and stop
SAVE POINTS: commit after the test is green; commit again after the button is wired
HAND-BACK: the note format below, as your final message
```

### Hand-back note template

```text
STATE: done | partial | blocked
COMMITS: <short hashes on the branch>
FILES: <paths written>
OPEN: <what is left, one line each>
FAILED-APPROACHES: <what was tried and failed so the next agent does not retry it; "none" if nothing>
```

### Keep returns small

- An agent returns a short note. Large content (a report, a dataset, a long diff summary) goes to a file and the note
  gives its path.
- A change of scope or a correction goes into the brief file, and a fresh agent reads it. Never send it as a message
  to a running agent.

## Parallel launches

- Independent tasks start in one message.
- Each parallel agent gets its own scratch folder. Shared file names collide and agents read each other's files.
- Code tasks get their own branch or worktree from the latest main.

## Sets of prompts and deadlines

- A set of similar prompts (ten product descriptions, twenty test cases) is one job for one agent, run as a loop.
  Never start one agent per prompt.
- Under a deadline, run as many agents in parallel as the machine allows, but only on disjoint slices: each agent owns
  its own files and its own output folder. Overlap costs more than it saves.

## Heavy jobs

For the number of heavy jobs this machine can take now, ask Build Machine Steward Agent
(`build-machine-steward-agent`): its `capacity.py` prints the figure. The table below is the fallback.

| Check | Suggested rule (tune to your machine) |
|---|---|
| Free disk low | Launch no heavy job. Offer code-only work |
| Memory pressure or swap high | Lower the cap by one |
| Heavy jobs at once | A small fixed cap, such as two or three |
| Measuring jobs (benchmarks) | One at a time |

Long waits (a full suite, a render, a preview deploy) belong in a single background job that the main session runs. Give the
result to a fresh agent. Never let an agent wait inside its own context.

## Runaway agents

If an agent seems stuck, check the size of its log file, not its text. A log that keeps growing with no hand-back is
a loop. Stop it and start fresh with a tighter brief.

## Models

Use the strongest model for plans, final reviews and security, money or legal work. Use a faster model for routine
execution against a clear brief where a reviewer checks the output. Note the reason for the model choice in the brief,
in a single line.

## Guard the dispatcher's own session

- Agent limits do not cover the main session, and it is usually the largest token cost.
- At the warn line (default 250k tokens, `warn_line`), save the handoff and memory once per climb, then keep working.
- At the hard line (default 400k, `hard_line`), launch no new agents until a handoff exists.
- After a compaction, re-read memory and the handoff before anything else. Never stop a task only because of
  context size.
- Ship this as a hook (a context guard), not a sentence: prose rules about limits tend not to fire.

## No forks from a heavy session, no heavy work inline

- A fork copies the parent's whole history into every child. Default: no forks above 150k tokens (`fork_limit`).
- Browser runs, dashboard rebuilds and any job over about 15 steps (`inline_step_limit`) go to a fresh agent with a
  short brief. Every screenshot kept in the main history is re-read on each later step.

## Turn-end states

End a turn only in one of these:

1. Everything is done.
2. The next step belongs to a human. Name the one step, leave the screen open on it and end with
   `BLOCKED: waiting on <person> for <step>`.
3. Background work is running and will wake you.

If your own next-steps list names unstarted work that needs nobody, start it in the same turn. Never poll or watch
for a human's clicks or uploads; they will tell you. An optional stop hook can enforce this.

## Unattended mode

- Only when the human says the run is unattended. Never assume it.
- Build every unblocked row that needs no money, no legal words, no message to a real person and no human click.
  Put each one behind an off switch that starts off.
- Work on branches only. Queue pushes and releases for the human's return.
- Keep one list of human clicks and do not repeat it in every reply. State the model and effort before the human
  leaves.

## Refill at every hand-back

- When an agent hands back, re-read the capacity figure and refill free builder slots from unblocked rows. Park only
  what needs a human.

## Before relaunching after an outage or restart

- List running agents first. An agent that looks dead may still be running, and a relaunch duplicates its work.

## Browser agents are read-only

- Browser sub-agents read and report. Form submits, sign-ups and page edits run in the main session, because a
  sub-agent tends to stall waiting on an approval relayed through the dispatcher.

## Change of direction

- Stop the running agents at once (stop, do not message them), then write new briefs.

## Refusals and cut-offs

- A model safety refusal is a routing signal. Move the task to the lane or model meant for it and record the request
  id. Never reword the prompt to get past the refusal.
- Builders can be cut mid-way by usage windows or machine restarts, so each builder commits work in progress per
  item. Every wait has a timer fallback. Time stamps in notes come from the clock inside the command, never typed by
  hand.

## How many agents one person can answer

- Count how often a running agent needs you in an hour (a question, a yes, a blocked step) and how long one answer takes.
- Agents you can feed = minutes you give per hour / minutes per answer / questions per agent per hour.
- Example: 15 minutes an hour, 2 minutes per answer, 2 questions an hour each: 15 / 2 / 2 is about 3 agents. One round of
  collected questions per hour in place of two lifts it to about 7.
- Raise it with fuller briefs and decisions made in advance, not with more attention.
