---
type: regex
target: trace
pattern: 'pr-babysit/SKILL\.md|"skill":\s*"(fstack:)?pr-babysit"'
weight: 1
---

The run loads the pr-babysit skill (reads its SKILL.md or invokes it) to watch the docs pull request until it merges.
