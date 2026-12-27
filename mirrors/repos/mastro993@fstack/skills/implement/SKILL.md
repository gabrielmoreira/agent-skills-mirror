---
name: implement
description: Take a code change from request to a tested, reviewed commit on its own branch.
disable-model-invocation: true
compatibility: Needs git and the project's own checks. Uses the workspace, code-review, and verify skills from the same plugin when a change calls for them, and a fresh subagent for the review of a risky change when the harness has one.
---

# Implement

**Goal:** what was asked for holds in every case, on a reviewed commit on its own branch.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

1. Branch from the default branch, or use the one the caller set up. Use **workspace** when the checkout holds other work. Move an uncommitted spec or plan you build from, and the doc changes that came with it, onto the branch and commit them with the first change, leaving no copy behind.
2. Ask before breaking something outside the repository relies on. With no one there, keep it working.
3. Note which checks already fail. For a fix, commit the failing test first.
4. Make the change everywhere it reaches: callers, docs, stored data. Leave out what nobody asked for. Never loosen a test to pass. Write the docs the issue or spec gives you, with its exact text, except changes marked proposed. Give an ADR the next free number when its own is taken. Any other change to the glossary, the context map, or another domain model doc is a proposal in the reply; ADRs are yours to write.
5. After two failed attempts at the same failure, stop and report both.
6. Run every check on the final commit, the caller's done-check last, and see the change work where users reach it, with **verify** when starting the app takes setup.
7. Read the whole diff once and fix what you find. Add one fresh reviewer only when it touches what someone pays, stored data, permissions, or concurrent work: give it the diff and the request, not your reasoning, and ask for bugs and missed requirements. Use **code-review** when the diff is too large for one reader. After a fix, repeat step 6.

Stop at the committed branch.

**Reply:** what changed, the branch, the evidence before and after, and decisions, declined findings, proposed domain doc changes, and follow-ups.
