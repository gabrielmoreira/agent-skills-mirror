---
name: skill-evals
description: Use when the user asks to run evals for a skill, compare a branch with main, or hillclimb a skill.
---

# Skill evals

Compares two versions of a skill on its eval cases. A case is `<skill>/evals/<case>/`: `case.yaml` holds `expected_outcome`, `prompt.md` holds the prompt after its second `---`, `place-files.sh` scaffolds the sandbox from `files/`, and each `graders/*.md` is one assertion. The two versions are the branch and `main`, or in a hillclimb the candidate and the current accepted version. A third version, **bare**, is the same prompt with no skill: comparing a skill only with its own last version lets rules pile up that the model no longer needs. Keep the workspace (`<ws>`) in the session scratchpad.

Lessons from past runs live in two notes. Read `/Users/federico.mastrini/.claude/projects/-Users-federico-mastrini-Projects-fstack/memory/skill-evals-via-workflow.md` when a run, stub, or grader misbehaves or a result surprises you, and `/Users/federico.mastrini/.claude/projects/-Users-federico-mastrini-Projects-fstack/memory/running-fstack-evals-locally.md` when running through `claude plugin eval`.

## 1. Find the cases

The changed skills are the folders holding a `SKILL.md` under the paths `git diff --name-only main...HEAD` lists. Run bare whenever the change adds rules, whenever the skill is new on the branch, and for every skill when a new model arrives. A rule that bare already follows is a cut.

Done when every changed skill is mapped to its cases (or noted as having none), and each case's prompt and `expected_outcome` are read.

## 2. Run both versions

- **Snapshots.** Extract `main` with `git archive main skills | tar -x` and copy the branch's tree with `cp -R`, into opaque folders (`<ws>/skills-k4`, `<ws>/skills-q9`), so hand-offs between skills resolve inside one version. Move every `evals/` folder out of both snapshots: runs read whatever sits beside the skill.
- **Run dirs.** One opaque dir per run, `<ws>/runs/<id>/` (case names leak the expected outcome), recorded in `<ws>/map.tsv` as id, case, version, run number. Scaffold each by running the case's `place-files.sh` inside it, from a bash script file: the Bash tool's shell is zsh, so unquoted variables do not split.
- **Brief.** Write `<ws>/runs/<id>/brief.md` with: the case prompt verbatim; "the skills folder is `<snapshot>`: read skills only from there, never through the Skill tool", followed by the snapshot's skill names and descriptions; a paragraph every subagent prompt must start with, so nested agents read the snapshot too; "this session ends with your final message; wait in the foreground, shell commands up to 10 minutes each". For a skill with `disable-model-invocation`, add "the user called `<skill>` by name: read `<snapshot>/<skill>/SKILL.md` first". A bare run's brief names no snapshot or skill: it holds the case prompt without its `/fstack:<skill>` prefix, "use no skills, and start every subagent prompt with this line", and the same closing paragraph about the final message.
- **Waves.** Launch each run as a plain foreground Agent call, "read `<ws>/runs/<id>/brief.md` and carry it out", at most 8 per message, with every version of a case in the same wave.

Done when every case has 2 runs per version, each with its final reply saved as `final_reply.md` and its transcript located. The final reply is the run's SubagentHandback input, not its last text block. The transcript is the `~/.claude/projects/<project>/<session>/subagents/agent-<id>.jsonl` whose first 4 KB contain the run's brief path. Rerun any run whose transcript shows "Concurrent subagent limit reached".

## 3. Grade blind

Delete each run's `brief.md` (it names the snapshot). Give one Sonnet grader per case: the prompt, `expected_outcome`, every `graders/*.md`, and its runs' dirs, final replies, and transcripts, in shuffled order. Runs read skills as files, so a grader with `tool: Skill` passes when the transcript shows a read of that skill's `SKILL.md`; say so in the grader's prompt. Keep `map.tsv` outside every folder a grader lists, and scrub version names from anything you copy in. Each grader writes `<ws>/grades/<case>.json` (per run: each assertion with pass and evidence, a rank with its reason, and every false claim the reply makes about the fixture) and replies in one line.

Against bare, count only assertions about the result: the code, the files, the facts in the reply. One that asks for the skill's own format or steps passes with the skill by design, so report it apart.

Done when every run has a verdict on every assertion and a rank, and a grep of the transcripts for `graders/` and `"name":"Skill"` finds nothing (rerun any run that leaked).

## 4. Report

Per run, sum `message.usage` once per unique assistant message id across its transcript and its nested subagents' (found by `agentId:` in its Agent results); wall time is last minus first timestamp. Print one table per case, then an overall one:

| Version | Pass rate | Mean blind rank | Wall time | Tokens |
| ------- | --------- | --------------- | --------- | ------ |

Token deltas within ±10% and wall-time deltas within ±25% are noise. Before calling anything a regression, read the graders' rank reasons (a rank can reward a duty in `expected_outcome` the skill dropped on purpose) and the run's own report for an environment block: an auto-mode denial (`npx`, `uvx`, a ready PR, a merge, a background server), a concurrency fallback, or the user's CLAUDE.md overriding the skill.

Done when every case and the overall row are filled, every delta is labelled better, worse, or noise, and every "worse" names the mechanism seen in the transcripts or the environment block behind it.

## 5. Hillclimb

Run each candidate beside the current accepted version in the same wave, never against an earlier round's runs. Accept a candidate only when it improves effectiveness (pass rate, blind rank), efficiency (tokens, wall time), or both beyond noise, with no regression; otherwise reject it, revert, and say which number or mechanism decided. Draw the next candidate from shared misses (both versions fail) and rank reasons: a mechanism seen in transcripts beats a wording nudge, which rarely clears noise at n=2. After a targeted fix, rerun only the affected cases.

Done when every candidate has one verdict line: accepted or rejected, with the numbers and mechanism.

## 6. Check for contradictions before a PR

Read the skill's `SKILL.md`, every file it points to, and every grader of its cases side by side. List each contradiction:

- a grader that demands what the skill forbids or never asks for, asserts what the user or environment decides (such as a PR's draft state), or fails on every run of both versions;
- two parts of the skill giving different instructions for the same case, including a rule written for one branch that reads as always-on, and a skill it loads overriding a format it sets;
- a reference example copied from an eval fixture.

Done when every file is read and each contradiction is listed as `file:line` against `file:line` with the side that should change, or the list says none were found.
