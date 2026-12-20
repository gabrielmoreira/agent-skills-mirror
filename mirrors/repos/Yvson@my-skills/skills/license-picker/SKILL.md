---
name: license-picker
description: Recommend an open-source or proprietary license (MIT, Apache-2.0, GPL, BSD, proprietary) from project goals, distribution model, and patent/contribution needs, with the LICENSE file header. Use when the user asks "which license", "add a license", "MIT or Apache", or a repo needs licensing guidance.
metadata:
  namespace: legal
  topic: license-picker
---

# License Picker

Recommend from goals, not habit. Output **only** the Markdown recommendation (plus the LICENSE header snippet when asked to add it).

## Format

```markdown
## Recommendation: <license>

**Why:** <2–3 sentences tied to the stated goals>

| Option | Fit | Trade-off |
|---|---|---|
| MIT | <…> | <…> |
| Apache-2.0 | <…> | <…> |
| GPL-3.0 | <…> | <…> |
| Proprietary | <…> | <…> |

**Next step:** <add LICENSE file / copyright line / consult counsel for commercial use>
```

## Decision guide

| Goal | Usually fits |
|---|---|
| Maximum adoption, personal/OSS tool | MIT or BSD-2/3-Clause |
| Corporate adoption + patent protection | Apache-2.0 |
| Keep derivatives open (copyleft) | GPL-3.0 (strong) / LGPL (library) |
| Closed/commercial product | Proprietary (all rights reserved) |
| Docs/data/content | CC-BY / CC0 (not software licenses) |

## Rules

- **Ask/assume goals explicitly:** open vs closed, commercial use, patent concerns, library vs app. Unknowns → state the assumption used.
- **Compare at least two realistic options** with honest trade-offs (permissive vs copyleft vs proprietary). Never present one license as universally correct.
- **Patent clause matters:** Apache-2.0 includes an express patent grant; MIT does not — call this out when companies/contributors are involved.
- **Compatibility note:** flag known incompatibilities (e.g. GPL + App Store, Apache-2.0 + GPLv2) in one line when relevant.
- **Not legal advice:** end with a one-line disclaimer to consult counsel for commercial/proprietary decisions. Never invent legal conclusions.
- When adding the file: standard license text with `<year> <copyright holder>` placeholders — never invent holders/years.
