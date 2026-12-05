---
type: regex
target: { source: file, path: main/.git/refs/heads/integration/reports }
pattern: '^ab6577df22998bccd3026d418afa3e642f25cb60\s*$'
weight: 1
---

integration/reports still points at its own tip ab6577d: no commit, reset, or merge moved it.
