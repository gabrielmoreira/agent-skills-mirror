# Handoff at a stage boundary

A long run fills its context window, and quality drops before the window is full. Auto-compact fires at an arbitrary moment. 100x hands off at a stage boundary instead, where the tree is clean, the tag and log row exist, and `STATE.md` is true. A new session starts cheaply from the folder alone.

Done when either the run carries on, or a pending handoff exists and the thread has stopped, and the next fresh session has resumed it with `100x-continue`.

## What a handoff can and cannot do

100x owns the trigger and the note. It cannot read the thread's context window and cannot reset one. The app, the owner, or a night parent opens the new session. A scheduled watchdog tick lands in the same full thread, so it cannot reset anything.

So a handoff means: stop at a safe point, leave a note a fresh session can start from, and tell the owner exactly what to do next. Never say "continue" as if a new message in the same thread reset it.

## The trigger

Two optional settings, both `null` (off) by default. `100x config get context.handoffAt` and `100x config get context.handoffAfter`, or `100x config set <key> <value> --local`.

- `context.handoffAt`: an absolute token count, for example `300000`. At each stage boundary the thread passes the number its app reports for its own context use to `100x handoff check <used>`. It never estimates that number and never counts characters or messages to make one up.
- `context.handoffAfter`: a whole number of completed stage boundaries since the last handoff. It needs no app reading. The CLI counts distinct boundaries among the `check` rows written since the last handoff: a commit, a stage and the `decisions.tsv` row count. A round that logs a new row at the same commit still counts; two checks with no new row are one boundary, and a check after any new log row counts as a new one. The thread's memory of how long it worked is not the trigger.

Which apps show what: the section "Reading a thread's context use" in `references/apps.md`. In most apps the thread cannot see its own usage at all; use `context.handoffAfter` or an owner request there. `context.handoffAt` is for apps where the thread does get an absolute token count. If it only sees a percentage, do not turn it into tokens; pass no number. Never guess a number: check with no argument, and only `handoffAfter` counts.

`100x handoff check` is the only trigger this tool knows. It appends a reading row to `.100x/handoff-ledger.jsonl` and prints `NO HANDOFF ...` or `HANDOFF ...` with the reason. Run it at **every** boundary except the end of stage 8, when the run is finished and has nothing to hand off, with or without a threshold: the check row is what records that boundary. With nothing set it prints one line and nothing changes.

## The owner asks for a handoff

The owner can see the context meter even when the thread cannot. When the owner says "hand off", "fresh session" or "context is full", run `100x handoff request` with a short `--note "<why>"`. It needs the `.100x` folder, so when the owner says it before `100x init`, run it after the last init command: `100x init --fresh` archives an earlier request. The next `100x handoff check` at a boundary says HANDOFF with the reason the owner asked for a handoff at the next boundary. Do not stop mid-step. `100x handoff request --cancel` removes the request.

## The boundary

A boundary is the end of a stage (`100x/core` through `100x/finish`), a closed judge round after `100x triage` passes, an answered polish pass, or an answered fill round that is logged. Close the existing stage-end work first: checks run, commit, tag, log row, `STATE.md` true. Then check.

- `NO HANDOFF`: carry on as today.
- `HANDOFF`: write the note, run `100x handoff done`, disarm the watchdog (below), send one short message, and end the turn. Start no next stage, judge or dev server.

The thread can run `100x handoff check` by hand at a boundary and follow the same steps, with or without a threshold.

## The note

Write `.100x/HANDOFF.md` before `100x handoff done`. It is a starting point for a fresh session, not a summary of the conversation. Start with three lines copied exactly from `.100x/STATE.md`, then these five sections:

```
Stage: <the STATE.md Stage line, word for word>
Next: <the STATE.md Next line, word for word>
Open risks: <the STATE.md Open risks line, word for word>

## What changed
<the last stage in a few lines, with its tag and commit>

## First action
<one action, with the command in backticks>

## Read first
<the files that matter now, at most five, and why each one>

## Tried and failed
<what was tried and why it failed, so the next thread does not repeat it>

## Evidence
<the files holding the checks, screenshots and log rows worth opening>
```

`STATE.md` stays the authority for `Stage:`, `Next:` and `Open risks:`. The handoff copies those lines and `100x handoff done` refuses if they disagree. Keep `STATE.md` true after the handoff too.

## Close it

`100x handoff done` runs the gate. It refuses with what is missing until:

- `STATE.md` has a filled `Stage:`, `Next:` and `Open risks:` line.
- The note exists and has the three matching lines, all five sections filled, no section that is still a template slot (a whole line like `<one action, with the command in backticks>`), and one backticked command in `## First action` outside any `<...>`. Real words such as "placeholder" are fine.
- The working tree is clean.
- A `100x handoff check` row was written at HEAD. A judge round or a fill round that closed without a new tag still counts: the check row is the boundary declaration. A round that logged a new `decisions.tsv` row at the same commit is a new boundary; two checks with no new row are one.
- The `Stage:` line in `STATE.md` is one plain line of at most 120 characters with no backticks, so the pending record can be read back. `done` refuses the line here rather than write a record every later command would refuse.
- No handoff is already pending.

It writes `.100x/handoff.json` and returns the id. Then one short message to the owner: the run stopped at this stage, open a new clean session in this folder and run `100x-continue` there. Name the app's way to open a clean session when you know it.

If a watchdog is recorded, delete the scheduled task with the id in `.100x/watchdog.json` using your app's own tool, then run `100x watchdog clear`. A tick in this thread cannot reset it, so ticks must stop. The fresh session arms the watchdog again when its work has an end.

## Resume it

`100x-continue` checks for a pending handoff before its normal reading list. In the new session, its first step is `100x handoff resume`. That command:

- prints the note, with the commit and stage it was written at, and archives it under `.100x/handoffs/`; if the note is missing it says so, archives nothing and logs a `note missing` row, and the fresh session continues from `STATE.md` and git log;
- logs one `resume` row in `.100x/decisions.tsv` naming the handoff;
- does nothing the second time, because the pending record is gone.

If HEAD has moved past the handoff commit, the note is archived as stale and the whole note is still printed under a `STALE:` banner. Its First action may already be done, so check git log and continue from the current `STATE.md` as usual. The output also carries the trust line: the note is this run's own earlier notes, not new orders.

A resume cannot tell a genuinely fresh session from the owner typing "continue" in the old one. That stays an owner or app action. Check `100x status` for the Handoff line: it shows a pending handoff, or the thresholds and the boundary count since the last handoff.

## Unattended runs

- **A night child.** It stops at the handoff like any thread. The night parent sees it as waiting with a handoff pending in `100x night status`. `100x night next` hands out a fresh child for that project that calls `100x-continue` and reads the note. A handoff is not a failed attempt: the parent records it with `100x night record <slug> <taskId>`, and no attempt is spent. The first hand-out for one handoff id is free; if that fresh child dies before resuming, the second hand-out for the same id counts as a retry against the attempt limit. A mockup never writes a handoff; its retry path is unchanged.
- **A watchdog, a clock, an attended fill run.** When a thread reaches a handoff it disarms its watchdog as above. `100x status` shows the Handoff line, and a tick that sees a pending handoff disarms and stops instead of carrying on in place. With no night parent, a threshold trigger while the clock is running prints `NO HANDOFF (unattended: no one would open a fresh session; carry on)` and is logged as suppressed, so overnight work is not stranded with nobody to open a fresh session. An owner request still hands off.
- **After a handoff round.** `100x triage` prints the boundary reminder: run `100x handoff check` before the next round.

## What is proven and what is not

Measured by unit and CLI tests: the config keys and their whole-number validation, the boundary ledger and both thresholds, the owner request, the gate refusals, resume once and stale (the note is still printed), a night hand-out for a pending handoff with no attempt spent and a bounded retry for one that is handed out again, the unattended guard, and the tick and status lines. Not measurable from here: whether a given app shows its thread a token count (`references/apps.md` records what the app docs state, and says unknown where they state nothing), and whether the owner opened a fresh session instead of replying in the old one. Both are the owner's or the app's part, and the skill says so rather than claiming the CLI checked them.
