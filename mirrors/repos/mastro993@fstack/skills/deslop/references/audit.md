# Whole-repository audit

**Goal:** a report of what the repository could lose with the same behavior, where every finding survived an attempt to prove the code is needed. No file changes.

1. **List** the tracked source and test files, without generated, vendored, lock, and migration files, and split them into batches that one agent can read in full.
2. **Read.** Start one read-only agent per batch. It reads every file in full and reports each finding as path, lines, type, and why it can go, plus any bug it sees. The types are those in step 2 of [SKILL.md](../SKILL.md), and:
   - tests that can't fail, repeat what the types prove, or test the framework;
   - support for old versions, formats, or flags that nothing uses any more.
3. **Merge.** Look for the same logic written in several batches, which no single reader can see. Count each line once.
4. **Challenge.** Give the findings to fresh read-only REVIEW agents, whose job is to prove the code is needed: step 3 of SKILL.md, callers, config, entry points, build scripts, dynamic loading, anything other people install or fork, and the commit that added it. Drop what they prove needed, and mark what they can't settle as unsure.

Without subagents, do each step yourself and say so in the reply.

**Reply:** a table by type, most lines first: where, lines that can go, and risk (high, medium, or low) with its reason. Then the unsure findings, the bugs, and the files nobody read. Offer to remove the groups the user picks, one branch per group.
