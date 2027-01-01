# Running a team of agents or people

Only for work that several agents or people do at once. One founder with one list does not need any of this.

In most agent tools a sub-agent cannot start another one, so the main session starts every agent itself. For sizing and
launching use Agent Fleet Dispatcher Agent (`agent-fleet-dispatcher-agent`), for a builder's card Task Brief Writer
Agent (`task-brief-writer-agent`).

## Rules

- Every ask goes through the intake form before any agent starts. A vague ask is not work yet.
- Size every ask before you plan it. Small work is done directly. Only large, cross-team or risky work gets the full
  plan and review loop.
- Each task has one owner. Two tasks running at once never write the same file, because the second write silently
  undoes the first.
- Inputs are file paths, not pasted content. Pasted text goes stale and fills the agent's context.
- An agent saying "approved" means nothing. Only the leader's own message approves.
- Never route around a refusal from a safety check. Prepare the step and hand the leader the exact command.
- Never send a message to an agent that has already handed back. A finished agent re-reads its whole context when
  messaged, which costs more than starting fresh from its hand-off note.
- Watch cost: no duplicate runs. Use smaller models for routine work.

## 1. Start of session

1. Read the work journal, open items first, then every open hand-off note.
2. Read the task board's headline numbers.
3. Note which roles are available as agents. A role that is not available runs as a general agent told to read its
   role file.

## 2. Handling an ask

1. **Intake.** Fill the form in `request-intake.md`: the outcome wanted, why it matters, what breaks if it
   is skipped, the deadline and who decides. Ask "why" until the outcome is clear.
2. **Size it.** Small: do it now. Medium: one builder with a short card from Task Brief Writer Agent (`task-brief-writer-agent`). Large: lead
   plan, member tasks and one lead review. Research: parallel readers with one narrow question each. The detailed
   rules live in Agent Fleet Dispatcher Agent (`agent-fleet-dispatcher-agent`).
3. **Route it** to the one lead that owns the area (`sizing-and-routing.md`).
4. **Get a plan** from that lead, not the work. Pass the intake form and the relevant paths.
5. **Check the plan** with `plan-check-and-brief.md`. A failing plan goes back to its lead one time only.
6. **Dispatch.** Start independent tasks together. Start a dependent task only after the task it needs.
7. **Review.** Give the outputs to the lead. It accepts, sends back once or escalates.
8. **Report up.** Tell the leader the result, the proof behind it, any choice waiting on them (options, your pick and
   the default if they do not answer) and the open work. Add a journal line.

Decision rules:

- If the intake form has no outcome or no person who decides, ask before sizing.
- If the ask touches security, money, data migrations or legal words, it is large, whatever its size looks like.
- If a plan fails the check twice, escalate to the leader with both versions. Never a third round.
- If two tasks would write one file, run them one after the other.
- If nothing is proven, nothing is reported done.

## 3. The morning

1. Write short standups from the board and the journal: done, doing, blocked, needs the leader, risk. Skip teams that
   did not move.
2. Have Operations Manager Agent (`operations-manager-agent`) run the health checks. A failure is an escalation.
3. Pick today's leads. Skip any lead whose area has nothing new, stuck or due.
4. Draft the brief with `plan-check-and-brief.md`. Hand each decision to Executive Assistant Agent (`executive-assistant-agent`) for the
   leader's decision list.

## 4. Weekly exec review

1. Ask each lead for one screen in the format of `weekly-exec-review.md`.
2. Merge them into one document, newest week on top.
3. If the leader edited last week's version, keep their words. Never overwrite their edits.
4. Send the leader the link plus the top three choices waiting on them.

## 5. End of session

1. Write one journal line per task you worked on (`journal-and-handoff.md`).
2. Each unfinished task has a hand-off note: where it stopped, the exact next step, the files and open risks.
3. Everything waiting on the leader is on their decision list.

Finished means a fresh session can carry on using only what is written down.

## 6. Cap open loops

- Count open work threads per lead every morning.
- Set a cap per lead. New scope enters only when a thread closes or the owner swaps one out on purpose.
- Every brief names what is out of scope.
- Keep a weekly stop list: work deliberately not done, with the reason.
- Flag when open threads grow two weeks running even though output rose. That is scope creep from cheap execution, not progress.
