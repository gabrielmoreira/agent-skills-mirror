---
name: superpowers
description: >-
  The master orchestrator for Jesse Vincent's Superpowers software development methodology.
  Coordinates the complete engineering lifecycle across composable skills: brainstorming intent,
  test-driven development (TDD), systematic debugging, subagent-driven development, and plan execution.
version: 7.0.2
category: workflow
author: Jesse Vincent (obra)
license: MIT
source: upstream
source_repo: https://github.com/obra/superpowers
tags:
  - superpowers
  - workflow
  - tdd
  - debugging
  - agent-harness
  - subagents
---

# Superpowers: Autonomous Software Engineering Methodology

**Superpowers** is a complete, production-tested software development methodology for coding agents (Claude Code, Cursor, Codex, OpenCode, Pi, Devin), built by Jesse Vincent (`obra/superpowers`, MIT).

It shifts an agent from impulsive "vibe coding" to disciplined, verifiable software engineering by chaining 14 specialized, composable skills.

---

## The Core Lifecycle

```
[ User Prompt ]
       │
       ▼
1. Brainstorming (Tease out intent, design short digestible specs, YAGNI, DRY)
       │
       ▼
2. Writing Plans (Decompose specs into granular, bite-sized tasks)
       │
       ▼
3. Execution & TDD (Red-Green-Refactor, write failing test before implementation)
       │
       ▼
4. Subagent-Driven Development (Dispatch isolated depth-1 workers, two-stage code review)
       │
       ▼
5. Systematic Debugging (4-phase root cause analysis, trace conditions, zero guessing)
       │
       ▼
6. Verification Before Completion (Verify evidence before declaring done)
       │
       ▼
7. Finishing Development Branch (Worktree cleanup, squashing, PR decision)
```

---

## Composable Skills in the Suite

| Phase | Skill ID | Core Discipline & Purpose |
| :--- | :--- | :--- |
| **Bootstrap** | `using-superpowers` | Enforces mandatory skill invocation before any response or action. |
| **Intent & Design** | `brainstorming` | Ask clarifying questions, flesh out design, prevent over-engineering. |
| **Planning** | `writing-plans` | Construct detailed step-by-step implementation roadmaps. |
| **Plan Execution** | `executing-plans` | Execute plans in-line with continuous quality gates. |
| **Testing** | `test-driven-development` | True RED-GREEN-REFACTOR cycle with anti-pattern prevention. |
| **Debugging** | `systematic-debugging` | 4-phase root cause isolation, defensive checks, condition-based waits. |
| **Verification** | `verification-before-completion` | Require hard test evidence before declaring any task complete. |
| **Subagents** | `subagent-driven-development` | Orchestrate isolated subagents with two-stage review gates. |
| **Concurrency** | `dispatching-parallel-agents` | Run non-interfering subagents across independent worktrees. |
| **Code Review** | `requesting-code-review`<br>`receiving-code-review` | Structured checklists for self-review and responding to human feedback. |
| **Git Worktrees** | `using-git-worktrees` | Manage isolated parallel branches safely. |
| **Branch Finishing**| `finishing-a-development-branch` | Merge, rebase, or PR creation workflow. |
| **Meta & Diagnostic**| `diagnosing-superpowers`<br>`writing-skills` | Analyze session anomalies and author new custom agent skills. |

---

## Golden Principles

1. **Test-Driven Development (TDD):** Never write code without first writing a failing test.
2. **Systematic Over Ad-Hoc:** Follow the process instead of guessing or rationalizing shortcuts.
3. **Complexity Reduction:** Simplicity is the primary goal; apply YAGNI (You Aren't Gonna Need It) ruthlessly.
4. **Evidence Over Claims:** Verify with test logs and screenshots before declaring success.

---

## Quickstart

To equip your coding agent with the complete Superpowers suite:

```bash
# Link the bootstrap and foundational skills to current workspace
./vas install superpowers using-superpowers brainstorming test-driven-development systematic-debugging --target workspace --mode link

# Check status
./vas status --target workspace
```
