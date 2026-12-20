---
name: skill-writer
description: Create a new Agent Skill (SKILL.md with frontmatter, description triggers, templates, and rules) in this repo's format. Use when the user asks to "create a skill", "write a new skill for...", "make a skill that...", or wants a reusable agent capability added.
metadata:
  namespace: skills
  topic: skill-writer
---

# Skill Writer

Create one skill directory with a `SKILL.md` following this repo's conventions. Output the file (create it when asked to save) and confirm the path.

## File format

```markdown
---
name: <kebab-case-name-matching-folder>
description: <What it does + when to use it. Include trigger phrases users actually say.>
metadata:
  namespace: <area>
  topic: <kebab-topic>
---

# <Human Title>

<One-paragraph purpose.>

## Format / Template

<The exact output shape the skill produces.>

## Rules

- <constraint preventing the common failure mode>
- <constraint>
```

## Procedure

1. **Name:** kebab-case, matches the folder exactly (`skills/<name>/SKILL.md`). Check for duplicates first (`ls skills/`).
2. **Description is the trigger:** state what it does *and* when to use it, with the phrases users say ("write a bug report", "explain this regex"). Vague descriptions never load.
3. **Template first:** the exact output shape (headings, tables, code blocks) the skill must produce. Agents follow templates better than prose rules.
4. **Rules target failure modes:** each rule prevents a real mistake (invented facts, preamble, empty sections). No filler rules.
5. **Grounding rule mandatory:** "never invent X — `<TODO>` placeholders" for facts the skill cannot know (dates, versions, test results, line numbers).
6. **Output-only rule:** state what the skill outputs and that it outputs *only* that (no preamble) when the artifact is paste-ready.

## Quality checks before saving

- Name matches folder; description contains trigger phrases; namespace/topic present.
- Template is copyable as-is; rules are falsifiable (a reviewer can check compliance).
- Fences balanced; no excluded-topic content; ~30–65 lines like sibling skills.
- Validate: frontmatter parses, `name` matches folder, file exists under `~/.copilot/skills/` via symlink when the repo is linked.
