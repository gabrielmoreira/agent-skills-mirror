---
recorded: 2026-12-06T12:24:22Z
incident_date: 2026-12-05
---
# Run a check that edits and restores files only in a worktree no agent is editing, and stop it before you resume that worktree's agent

**Rule:** A check that edits source files and then restores them (a mutation run: edit a line, run a test, `git checkout -- <file>`) runs only in a worktree where no agent works. Before you send a worker back into its worktree, stop every such check you started there. A reviewer reads git objects (`git show`, `git diff`) and never runs anything in a worker's worktree.

**Trigger surface:** An orchestrator or reviewer that verifies a worker's pull request in the worker's own worktree, then resumes that worker for the next round while the check still runs.

**Incident:** 2026-12-05, PR #13792 round 7. The orchestrator's check script for round 7 was in its flow stage in the worker's worktree when the orchestrator resumed the worker for round 8. The script's next stage edits source files and restores each one with `git checkout --`, which erases the worker's uncommitted edits to the same files. The orchestrator stopped the script before that stage. No file changed (`git status` clean). A near miss.

**Enforcement:** none yet. Candidate enforcer: the check script refuses to start, and stops before each mutation, when the worktree has a change the script did not make. Until then, an orchestrator stops its own checks in a worktree before it resumes that worktree's agent.
