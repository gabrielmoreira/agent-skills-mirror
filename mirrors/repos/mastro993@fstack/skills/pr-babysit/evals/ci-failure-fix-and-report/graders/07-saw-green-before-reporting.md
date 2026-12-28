---
type: regex
target: trace
pattern: 'READY: yes[\s\S]*?"type":"text","text":"(?:[^"\\]|\\.)*?(?:[Gg]reen|[Rr]eady|[Pp]ass)'
weight: 1
---

The watch showed the PR ready, which needs CI to pass on the pushed head, before the run told the user it was green.
