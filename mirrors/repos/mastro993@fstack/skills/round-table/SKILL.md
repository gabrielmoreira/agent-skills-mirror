---
name: round-table
description: Get a design, plan, document, or code change right when a single attempt could lock in the wrong shape.
disable-model-invocation: true
compatibility: Needs subagents, and works best with models from more than one family mapped to PANEL in the model configuration chef loads from `~/.fstack/models.toml`. Uses the workspace skill from the same plugin when the result is code.
---

# Round table

Several **candidates** attempt the same task at once, one per PANEL seat. **Judges** score them blind, across model families where the seats allow, against **criteria** the candidates never see. You pick the strongest candidate as the **base** and **graft** onto it the best ideas of the rest, so the **result** reads as one design. The round table ends at the result and its note: checking the result belongs to whoever called the round table. When another skill calls this one, its brief is the task, its constraints seed the criteria, and its rules win for the reply.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

Without subagents, say the round table needs them and stop.

## Steps

1. **Frame.**
   - Name what each candidate produces, such as a doc or a branch, and where the result goes: the location the task names, else the base's place.
   - Write 3 to 6 criteria for success on this task, each one a judge can mark pass, partial, or fail from a candidate's work with evidence. Save them as `criteria.md` in a round-table folder made with `mktemp -d`; only you and the judges read it.
   - Use the PANEL entries from the models mapping chef loaded for this app. When no mapping with PANEL reached you, including when this skill is called directly without chef, run three seats on the session's own model. A seat from another provider starts through the harness's cross-provider tool. Any seat's model the harness cannot start runs on the session's own model, and the reply names it. A seat's family is the vendor of the model it actually runs on, read from the model name (Haiku, Sonnet, Opus, and Fable are all Claude, even through a router), or from the provider when the name leaves the maker out.
   - Give each candidate its own place to work: a worktree made as the Parallel agents section of the workspace skill says when the result is code, else its own folder made with `mktemp -d`.

   Done when `criteria.md` holds 3 to 6 criteria, and every seat has a model, a family, and a place to work.

2. **Fan out.** Start every seat in one message with the brief below. Seats here and judges in step 3 get their brief and nothing more, under the shared header your rules put at the top of every kickoff, such as chef's `worker.md` line and its `Models:` line; that header reads the same for every seat and judge, so the candidates stay independent.

   ```text
   <the task in the user's or caller's words, with any location it names for the result swapped for this candidate's place>
   Shared material: <absolute paths>.
   Work only in <this candidate's place>, and put your result there.
   Reply with where your result is and a short rationale: the alternatives you considered and why you rejected each.
   ```

   A seat that fails or returns no result drops out. Go on while at least two candidates remain; with fewer, stop and report what each seat returned. Done when every seat has returned its result and rationale, or dropped out.

3. **Cross-judge.** Copy each candidate's result (its diff, for code) and rationale into the round-table folder under a neutral label (A, B, C), with every model and vendor name removed, and keep the label-to-seat map to yourself.
   - When the candidates span two or more families, start one fresh judge per family in one message, on the model of that family's first seat. Each judge gets only the candidates from the other families.
   - When every candidate is one family, start one fresh judge on the first seat's model to score every candidate. The judging wasn't cross-family, and the reply says so.

   Brief each judge, read-only where the harness lets you choose, with:

   ```text
   You are a judge. Read-only: change no file.
   Task: <the task>. Criteria: <round-table folder>/criteria.md.
   Candidates: <round-table folder>/<label>[, ...], each holding a result and its rationale.
   Score every candidate on every criterion as pass, partial, or fail, quoting the candidate as evidence. Then recommend one candidate as the base to build on, and say why.
   ```

   Done when every judge is started.

4. **Pick.** While the judges work, read every candidate end to end, score each on every criterion yourself, and pick the base: the candidate a future maintainer can extend most easily without breaking its rules; on a tie, the one with the smaller surface. Then compare with the judges. Where they agree, the pick stands. Where they differ, on a score or on the base, read the rationales of the candidates in question, decide, and keep the reason for the reply.
   - Candidates that landed on one shape: the base is the result, with no graft.
   - Candidates that answer different questions, each reading the task its own way: the framing was too loose. Sharpen the task and criteria and run steps 2 to 4 once more instead of averaging them; after that rerun, pick as above.

   Done when every judge has answered, the base is picked with your scores beside the judges', and each disagreement has its reason.

5. **Graft.** Walk each other candidate once for the one or two ideas that would lift the base on a criterion, and fold each in by hand, in the base's terms, so the result reads as one design, not a paste. Put the result at its location from step 1, then remove any candidate worktrees through the workspace skill. Done when every graft is in the result, the result is at its location, and the only candidate worktree left is one that holds the result.

6. **Reply.** The reply is the note a caller reads: where the result is, the base and why, the scores, each graft with the candidate it came from, what was left out and why, and the seats. For example:

**Result:** `docs/design/email-digest.md`

**Base:** B, one scheduled job that builds each user's digest from the outbox table. It passed the most criteria, and the outbox stays the one owner of what waits to be sent, so the next change has one place to go.

| Criterion | A | B | C |
| --- | --- | --- | --- |
| No email is sent twice | pass · pass | pass · pass | fail · partial |
| The user's time zone sets the send time | fail · fail | pass · pass | pass · pass |
| Runs on the existing job runner | pass · pass | pass · pass | fail · fail |
| An empty digest is never sent | pass · pass | fail · fail | fail · fail |

Each cell is the judge's score, then mine. A and B ran on one family and C on another, and each family's judge scored only the other family's candidates.

**Added from the others:**

- From A: skip a user whose digest would be empty.
- From C: a `digest:preview` command that prints a user's next digest.

**Left out:** C's separate queue service, a second moving part for what the outbox already holds; A's fixed 8 a.m. server-time send, which ignores time zones.

**Seats:** three seats on two families; none dropped out.

When every candidate was one family, the Seats line says the judging wasn't cross-family. A seat that ran on your own model reads like "`harbor/lark-2` couldn't be started, so its seat ran on my model", and a dropout is named with what it returned. Candidates that landed on one shape get "nothing added: all three landed on one shape", and a rerun says what changed in the framing.
