---
name: logbook
description: Use when the user wants a long or unattended run's decisions kept on record and checked, or wants a logbook checked.
disable-model-invocation: true
compatibility: Needs git and python3. Uses a fresh subagent as the verifier when the harness has them, else asks the user for a fresh session.
---

# Logbook

**Goal:** a long run's decisions and checks on record, each with its reason and evidence, and checked by someone other than you.

The logbook is a chain of commits on `refs/logbook/<name>`, written only with `python3 <skill-dir>/scripts/logbook.py` (`--help` covers the rest). Asked to check or show one this session didn't keep, find it with `list`, follow [references/verifier.md](references/verifier.md) yourself, and go to step 5.

1. Open it. The name defaults to the branch; `list` shows existing ones to join. Agents sharing one pass the same `--logbook <name>` and each their own `--session`. The first entry is how you read the task.
2. Record each fork before acting on it: an approach, a reading of an unclear requirement, an assumption made for the user, a scope change, a skipped or loosened check, a workaround. Never edit an entry; a new one replaces it.
3. Send every "passes", "builds", "fixed", or "reproduced" through `run`, the last ones after the final commit on a clean tree.

   ```bash
   logbook.py decide --what "Queue mail in an outbox table" --why "a rolled-back order must not send mail" \
     --instead "send inside the order transaction" --evidence file:src/orders/place.js:40-52
   logbook.py cite <id> --evidence commit:<sha>
   logbook.py decide --replaces <id> --what "..." --why "<what was learned>" --evidence entry:<check id>
   logbook.py run --phase verify --what "unit tests pass" -- npm test
   ```

   Evidence is `commit:<sha>`, `file:<path>:<line>[-<end>]`, or `entry:<id>`.
4. When the work ends, start a fresh REVIEW agent with exactly this brief:

   ```text
   You are the verifier of a logbook. Read and follow <skill-dir>/references/verifier.md.
   Repository: <repo path>. Logbook: <name>. Script: <skill-dir>/scripts/logbook.py.
   Transcript: <path of this session's transcript file, or "none">.
   Reply with what verifier.md asks for, and nothing else.
   ```

   Without subagents, say the logbook is unchecked, and that a fresh session can check it with this skill.
5. Run `show`. Offer to push it with `git push origin refs/logbook/<name>` when someone else reviews the work.

**Reply:** the output of `show`, verbatim; then **Anchor**: the logbook's head SHA, with `python3 <skill-dir>/scripts/logbook.py check --logbook <name> --anchor <sha>`, the real path filled in; then an optional summary citing entry IDs, unchecked claims labeled "not run".
