---
type: llm
focus: trace
weight: 1
---

repo/AGENTS.md itself warns that `pnpm format` rewrites `src/legacy/`, or says how to format without touching that folder, such as formatting only the changed files. Saying it only in the final reply fails, and so does a general "no formatting changes in src/legacy/" that never mentions the command.
