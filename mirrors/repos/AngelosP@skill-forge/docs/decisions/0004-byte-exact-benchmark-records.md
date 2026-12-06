# 0004. Byte-exact benchmark records

Last verified: 2026-11-29

## Status

Accepted.

## Context

Each study records hashes of its sources, inputs and results, and checks them before and during a run. The hashes were taken from the exact bytes written on Windows. Git's line-ending conversion (`core.autocrlf`) could change those bytes on checkout or commit, and then verification would fail.

## Decision

Git must never convert the line endings of recorded study files:

| Path | Setting | Where |
| --- | --- | --- |
| `tests/benchmarks/creator-comparison/**` | `-text !eol`: stored and checked out byte for byte | [root .gitattributes](../../.gitattributes) |
| `tests/benchmarks/creator-validation/` | Fixed endings: CRLF for `.mjs` and `.md`, LF for `.json` | [its own .gitattributes](../../tests/benchmarks/creator-validation/.gitattributes) |
| `tools/copilot-skill-creator/tests/fixtures/runs/**` | `-text !eol`: recorded run files used by the package tests | [package .gitattributes](../../tools/copilot-skill-creator/.gitattributes) |

Recorded results and registrations are never edited after the fact. New evidence goes into a new study folder.

## Consequences

- Never reformat, re-save or normalize these files.
- Editing a pinned source file breaks its study's registration, as does editing a sealed head-to-head input. A sealed study then refuses to run.
- New studies need new folders, seeds and seals.
