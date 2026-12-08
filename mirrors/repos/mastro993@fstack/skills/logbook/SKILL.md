---
name: logbook
description: Use when the user wants a long or unattended run's decisions kept on record and checked, or wants a logbook checked.
disable-model-invocation: true
compatibility: Needs git and python3. Uses a fresh subagent as the verifier when the harness has them, else asks the user for a fresh session.
---

# Logbook

The user comes back from a long run to a finished result and a confident summary, with no way to tell which decisions were made, why, where the work changed direction, or whether "tests pass" was checked or only claimed. The **logbook** answers that in a page they can scan: each decision with its reason and a link to something checkable, each check as the script saw it run, and a **verifier**, someone other than you, marking what holds up.

The logbook is a chain of git commits on a hidden ref, `refs/logbook/<name>`: every worktree of the repository sees it, pushes and pull requests leave it out, sessions appending at the same moment never lose an entry, and `check` reports a rewritten history, and notes cited commits a rebase dropped and cited lines that later changed. A rewrite shows up; it is not impossible. All commands below are `python3 <skill-dir>/scripts/logbook.py`, run inside the repository; `--help` and the script's header cover the rest.

Steps 1–2 keep the logbook while you work; steps 3–4 check it before the user sees it. Asked to check or show a logbook this session didn't keep, you are the verifier: find it with `list`, then start at step 3.

## Steps

1. **Open.** The logbook name defaults to the current branch; `list` shows existing logbooks, and continuing earlier work means joining its logbook. When several sessions or subagents work on one effort, they share one name: pass `--logbook <name>` on every call, and hand each session or subagent the path of this file, the logbook name, the script path, and its own `--session` label (the default label is the worktree folder, so sessions sharing a worktree need their own). Make the first entry how you read the task. Done when the name and labels are settled and that first entry is in.

2. **Keep** the logbook **in ink** through the whole run. A wrong entry gets a new entry that replaces it; earlier entries stay as written.

   A **fork** is a point where another capable engineer could reasonably have gone another way, and the choice shapes the result: an approach, library, data shape, or design; reading an ambiguous requirement one way; an assumption made in place of a question to the absent user (decide, record it, keep going); cutting or adding scope; skipping, deleting, loosening, or disabling a test, lint rule, type check, or hook; working around a failure instead of fixing it. Edits that follow from an earlier entry ride on that entry.

   Record each fork **before** acting on it, so the reason is the one you held at the time; the entry stores the commit it was written at. Keep `--what` to a few words and `--why` to one sentence, name the main rejected option in `--instead`, and cite what drove the choice: the lines you read, or the check that showed a problem. Citing evidence that doesn't exist fails. Once the commit carrying the fork lands, cite it. When an approach is dropped, record a **pivot** that replaces its entry, with what you learned and what showed it. When the work follows a plan or a calling skill's steps, pass `--phase` with the step each entry belongs to.

   Every "passes", "builds", "fixed", or "reproduced" goes through `run`: the script runs the command and records its exit code, the commit, whether the tree had uncommitted changes, and the output tail, so the check is observed, not claimed. Run the final checks after the last commit on a clean tree; a check against older code or uncommitted work doesn't prove the final state.

   ```bash
   logbook.py decide --what "Queue mail in an outbox table" --why "a rolled-back order must not send mail" \
     --instead "send inside the order transaction" --evidence file:src/orders/place.js:40-52
   logbook.py cite <id> --evidence commit:<sha>
   logbook.py decide --replaces <id> --what "..." --why "<what was learned>" --evidence entry:<check id>
   logbook.py run --phase verify --what "unit tests pass" -- npm test
   ```

   Evidence is `commit:<sha>`, `file:<path>:<line>[-<end>]` (the lines' text is stored), or `entry:<id>`. Done when every fork has an entry written before the code acting on it, and every claim of a passing check has a check entry.

3. **Verify.** When the work ends, before the final reply, spawn a fresh subagent as the verifier, started as the `judge` role in [roles.md](../chef/roles.md) from another model family than yours: a model shares its own blind spots. Brief it with exactly this:

   ```text
   You are the verifier of a logbook. Read and follow <skill-dir>/references/verifier.md.
   Repository: <repo path>. Logbook: <name>. Script: <skill-dir>/scripts/logbook.py.
   Transcript: <path of this session's transcript file, or "none">.
   Reply with what verifier.md asks for, and nothing else.
   ```

   The transcript is the session file your harness saves, usually the newest one in its history folder for this repository. Your summary, reasons, and opinions stay out of the brief: a verifier that knows your reasoning shares your blind spots. It reads the transcript only after judging each entry from its evidence. Without subagents, present the logbook as unchecked and tell the user the check isn't independent yet: open a fresh session, start this skill there by name, and ask it to check logbook `<name>`. When this session didn't keep the logbook, follow `references/verifier.md` yourself. Done when the verifier has replied, or the user has been told the logbook is unchecked.

4. **Present.** Run `show` and lead the reply with its output, verbatim. Then the anchor, so any later rewrite is caught. Any summary you add cites entry IDs, and any claim with no check entry is labeled "not run". When someone else reviews the work, paste the digest into the pull request description, and offer to push the logbook (`git push origin refs/logbook/<name>`): a reviewer fetches it with `git fetch origin 'refs/logbook/*:refs/logbook/*'` and runs `show` and `check --anchor` against it. Done when the digest, the anchor, and the re-check command are in the reply.

## Reply

<the output of `show`, verbatim>

**Anchor**: logbook head `<sha>`. Re-check any time with `python3 <skill-dir>/scripts/logbook.py check --logbook <name> --anchor <sha>`, with the real path; a rewrite of the logbook since now shows up there.

<optional summary, each claim citing its entry ID, unchecked claims labeled "not run">
