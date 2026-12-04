---
name: kortix-harness-refinement
description: "Load for in-session harness repair or a scheduled reflection on recurring agent failures."
---

<skill name="kortix-harness-refinement">

<overview>
Harness = prompts, sub-agents, skills, tools/extensions and shared memory.
`kortix-system` owns registry, grants and config lifecycle; load it first.
This protocol repairs observed recurring failures, not speculative weaknesses.

Self-invoke after a failure costs you twice, and scan roughly every 25 turns
of long work; then resume the task. Optional scheduled reflection reviews
recent sessions in a new sandbox. New workspaces have no reflection trigger.
Memory edits are readable immediately; other harness edits apply after CR
merge/reload, not merely after editing a session branch.
</overview>

<failure-signatures>
| Evidence | Repair |
|---|---|
| repeated tool errors or exception workaround | fix executable tool; capture working alternative |
| rediscovering an existing fact/decision | update routed memory |
| stalled objective, repeated planning without progress | responsible prompt or useful decomposition |
| same 3+ step sequence performed twice | existing skill for guidance, tool for execution |
| missed shortcut/information | whichever component owns it |
</failure-signatures>

<four-passes>
Every pass may create, update or delete; prefer existing owners.
1. Prompts: compare responsible instructions to failures; tighten ignored
   rules, add missing guidance, remove text that earns no tokens.
2. Sub-agents: add only recurring work needing separate scope/prompt;
   edit implicated agents; delete unproductive ones after checking use.
3. Skills/tools: codify successful sequences; repair tools that raised.
   Register new files and grant them to callers under `kortix-system`.
4. Memory: load `kortix-drives` for routing/privacy and `kortix-memory` for
   shared-fact rubric; correct gaps, demote obsolete entries, update index.

Fix only observed failures, usually one or two components, not all five.
</four-passes>

<project-review-fanout>
This section applies only to a top-level reflection run. If you
loaded this skill as a subagent, skip the fan-out and review the sessions
yourself.

For workspace-level reflection, do not skim a
digest and call it a review. Work through every session:

1. **Enumerate** every session in the window:
   `kortix sessions digest --since 24h --json` (add `--all` for a first
   ever run). Note per session: id, agent, status, title, whether a live
   transcript is available.
2. **Fan out one read-only reviewer subagent per session** with the `agent`
   tool (at most 4 at a time; review every session, skip none silently). Each
   reviewer gets the session id and returns a structured findings report.
   Reviewers gather the FULL picture for their session:
   - the transcript: `kortix sessions log <id> --json` (a stopped session
     reads its saved transcript),
   - the session's git branch: its commits, diffs, and files touched,
   - change requests the session opened and their review outcomes.
3. **Aggregate** all reviewer reports. Deduplicate findings that recur
   across sessions — a failure signature seen in three sessions outranks
   one seen once. Rank by cost (turns wasted × sessions affected).
4. **Run the four passes** on the ranked findings, then land per the
   rules below.

Sub-agent review is read-only: reviewers never edit the harness or open
CRs. Only the orchestrating reflection agent writes.
</project-review-fanout>

<landing-rules>
Load `kortix-system` and follow `<change-requests>` for clone, sync, commit,
push, CR and review. Keep harness changes separate from task/code work; stage
only the harness paths you changed. Use one `harness: …` CR per session and
update it rather than opening another. Include observed failures and evidence.
Never merge your own harness CR by hand. Where the workspace does not merge it by itself, an authorized independent reviewer does.
Read the outcome line `cr open` prints and act on it (`kortix-system`).

Edits to prompts, skills and tools do not change this session's compiled config.
They apply after merge; `kortix sessions reload <session id>` loads it now.
Memory is readable immediately after editing. Resume the interrupted task.
</landing-rules>

<guardrails>
- **Never edit managed `kortix-*` skills.** Kortix serves them from
  `/opt/kortix/managed-skills` and replaces them on every update, and
  `skills:` refuses a `kortix-` name. To extend platform behavior, create
  a workspace skill with a different name.
- **Never merge your own harness CR by hand.** Where the workspace does not
  merge it by itself, a reviewer (human, or a reviewer agent with merge rights)
  does. The CR gate is what makes self-authored
  harness edits safe; self-authored + self-merged scaffolding is known to
  degrade agent performance.
- **One concern per CR.** Harness CRs contain only harness changes
  (agent and registry entries in `kortix.yaml`, `agents/`, `skills/`,
  `tools/`, `extensions/`, `memory/`) — never mixed with task/code changes.
- **No secrets, tokens, or PII** in any harness file. Secrets belong in
  the Kortix Secrets Manager.
- **Budget.** A mid-session refinement should cost a small fraction of
  the session: minutes, not hours. If a fix needs deep work (a real
  tool rewrite), record it in memory as a TODO and open the CR with what
  you have.
- **No-op is a valid outcome.** If the window shows no failure
  signatures, change nothing and say so in one line. Do not invent work.
- **Do not disable or weaken guardrails** — including this skill's rules,
  agent permission blocks, or CR review requirements — as a "refinement".
</guardrails>


</skill>
