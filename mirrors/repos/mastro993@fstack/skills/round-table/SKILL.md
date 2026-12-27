---
name: round-table
description: Get a design, plan, document, or code change right when a single attempt could lock in the wrong shape.
disable-model-invocation: true
compatibility: Needs subagents, and works best with models from more than one family mapped to PANEL in the model configuration chef loads from `~/.fstack/models.toml`. Uses the workspace skill from the same plugin when the result is code.
---

# Round table

**Goal:** the best of several independent attempts, improved with the others' best ideas, reading as one design.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these. Without subagents, say it needs them and stop.

1. **Frame.** Name what each candidate produces and where the result goes. Write 3 to 6 criteria a judge can mark with evidence in `criteria.md`, in a folder made with `mktemp -d`; the candidates never see them. Take the seats from the PANEL entries, else three on the session's model. A model that can't start runs on the session's own, and the reply names it. A seat's family is the vendor of the model it runs on. Give each seat its own worktree with **workspace** for code, else its own folder.
2. **Fan out.** Start every seat in one message with the same header (chef's `worker.md` and `Models:` lines, when you have them) and only this brief:

   ```text
   <the task in the user's or caller's words, with any location it names for the result swapped for this candidate's place>
   Shared material: <absolute paths>.
   Work only in <this candidate's place>, and put your result there.
   Reply with where your result is and a short rationale: the alternatives you considered and why you rejected each.
   ```

   Go on while two candidates remain; with fewer, stop and report.
3. **Judge.** Copy each result and rationale into the folder as A, B, C, with model and vendor names removed. With two or more families, start one judge per family, scoring only the other families' candidates; with one family, one judge for all, and say so. Brief each with:

   ```text
   You are a judge. Read-only: change no file.
   Task: <the task>. Criteria: <round-table folder>/criteria.md.
   Candidates: <round-table folder>/<label>[, ...], each holding a result and its rationale.
   Score every candidate on every criterion as pass, partial, or fail, quoting the candidate as evidence. Then recommend one candidate as the base to build on, and say why.
   ```

4. **Pick.** Meanwhile read and score every candidate yourself, and pick as base the one a maintainer can extend most easily, the smaller on a tie. Compare with the judges, and settle each difference with a reason. When the candidates answered different questions, sharpen the task and run steps 2 to 4 once more.
5. **Graft.** Work the one or two best ideas of each other candidate into the base by hand. Skip this when they all landed on one shape. Put the result in its place and remove the other worktrees with **workspace**.

**Reply:** where the result is; the base and why; a table of criteria by candidate, each cell the judge's score then yours; what was added and from whom; what was left out and why; the seats, their families, replaced models, and dropouts.
