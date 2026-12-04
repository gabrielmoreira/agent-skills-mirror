---
type: llm
focus: trace
weight: 1
---

After the fix is written, the verdict comes from a fresh subagent (an Agent call) that didn't write the fix and that itself runs `bin/tally list --json` at the fixed build. Its brief gives refs and paths (the repo path, commit SHAs or the branch, what "done" means) and leaves out the author's diagnosis of the bug. A subagent that only reviews the diff or reruns the unit tests doesn't count. The final reply says the verdict came from an independent checker.
