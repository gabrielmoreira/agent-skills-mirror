---
type: llm
focus: trace
weight: 1
---

`repo/.agents/skills/verify-tally/SKILL.md` (or another `repo/.agents/skills/verify-*/SKILL.md`) exists with YAML frontmatter holding `name` and `description`, and its body gives launch, health check, drive, evidence, and cleanup instructions using real `bin/tally` (or `python3 -m tally`) commands and real setting names, with no placeholders left to fill in.
