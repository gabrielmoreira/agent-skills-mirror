---
name: code-of-conduct-writer
description: Add a Code of Conduct (Contributor Covenant based) with enforcement contacts and reporting procedure. Use when the user asks for a "code of conduct", "CODE_OF_CONDUCT.md", "community guidelines", or a public repo needs conduct standards.
metadata:
  namespace: community
  topic: code-of-conduct-writer
---

# Code of Conduct Writer

Contributor Covenant (v2.1) based, with real enforcement contacts. Output **only** the Markdown file content (plus a 2-line note on what the user must fill in).

## Template

```markdown
# Contributor Covenant Code of Conduct

## Our pledge

We as members, contributors, and leaders pledge to make participation in our
community a harassment-free experience for everyone, regardless of age, body
size, visible or invisible disability, ethnicity, sex characteristics, gender
identity and expression, level of experience, education, socio-economic status,
nationality, personal appearance, race, caste, color, religion, or sexual
identity and orientation.

<…standard Covenant sections: standards, unacceptable behavior, enforcement
responsibilities, scope, enforcement guidelines…>

## Enforcement

Instances of abusive, harassing, or otherwise unacceptable behavior may be
reported to the community leaders responsible for enforcement at:

<CONTACT — email or form the maintainers actually monitor>

All complaints will be reviewed and investigated promptly and fairly.
```

## Rules

- **Use the current Covenant text** (v2.1) faithfully — do not paraphrase the pledge/enforcement sections into a weaker custom version. Link the canonical text.
- **Enforcement contact is mandatory and real:** a monitored email/form, never a placeholder presented as working. `<TODO: maintainer contact>` when unknown — flag that the file is not ready until filled.
- **Attribution footer** to contributor-covenant.org with version, as the Covenant requires.
- **Scope is explicit:** applies in project spaces and when representing the project publicly.
- **No invented maintainers, emails, or response-time promises.** Keep the file standalone (no other edits needed to adopt it).
- Suggest linking it from README/CONTRIBUTING in one line when asked.
