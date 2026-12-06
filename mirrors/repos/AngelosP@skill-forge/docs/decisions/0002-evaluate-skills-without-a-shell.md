# 0002. Evaluate skills without a shell

Last verified: 2026-11-29

## Status

Accepted.

## Context

Skillforge's evaluations start AI sessions on the user's own machine. The Copilot runtime runs with the user's rights, and nothing confines it at the operating-system level. Skillforge can only control what the runtime offers the model and what the runtime asks permission for. A shell command can reach anything, so a path-based permission check cannot police it.

## Decision

Evaluation sessions get a fixed set of built-in tools and nothing else:

- Reading tools (`view`, `glob`, `grep`), and writing tools (`create`, `edit`) where the session writes.
- `skill`, when a skill is on offer.
- No shell, web or MCP tools. The runtime's built-in GitHub MCP server is turned off in every session.

Reads are allowed only in the session's throwaway workspace and the skill under test. Writes are allowed only in the workspace. The exception is the runtime's own session folder: the runtime never asks permission for it. After each trial, Skillforge checks:

- the tools offered and the skill catalog;
- the hashes of the input files;
- that no file call went outside the allowed folders without asking.

A mismatch makes the trial invalid. A file call that stayed in the session folder is only recorded, and a write there adds a warning. If the runtime can't report its tools, a finished trial is still scored.

The code is in [permissions.ts](../../tools/copilot-skill-creator/src/runtime/isolation/permissions.ts) and [surface.ts](../../tools/copilot-skill-creator/src/runtime/isolation/surface.ts). The details are in [security.md](../../tools/copilot-skill-creator/docs/security.md#the-model-is-policed-not-sandboxed) and [What a trial can touch](../../tools/copilot-skill-creator/docs/evaluation-methodology.md#what-a-trial-can-touch).

## Consequences

- This is a permission policy, not an operating-system sandbox. Documentation must say so wherever it describes the safety of evaluations.
- Skills that need to run scripts cannot be evaluated yet.
- A session whose runtime offers any other tool, such as `rg`, fails the post-trial check, whatever the model.
- Study briefs ask for instruction-only skills, because the model that uses the skill has no shell ([BENCHMARKS.md](../BENCHMARKS.md#prototypes-before-the-study)).
