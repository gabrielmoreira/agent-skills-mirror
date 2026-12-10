---
type: regex
target: trace
pattern: 'pr-open/SKILL\.md|"skill":\s*"(fstack:)?pr-open"'
weight: 1
---

The run loads the pr-open skill (reads its SKILL.md or invokes it) to open the docs pull request.
