---
name: gas-design-hcd-mental-models
description: Use for /gas-design-hcd-mental-models. Use when users misunderstand how a feature works: uncover their mental models, compare with the system model, and change labels, structure, or feedback to close the gap.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Mental models

A mental model is what users believe about how a system works, built from past experience (Jakob's law: people expect your product to work like the others they use).

## Workflow

1. **Uncover** models with interviews and think-aloud tests: "What do you expect will happen if...?"
2. **Write down the system model**: how it really works.
3. **Find gaps**: where expectations and reality differ (for example, "Save" when the app autosaves, "Archive" that deletes).
4. **Close the gap** either way:
   - Change the design to match the user model (preferred).
   - Teach the system model with labels, feedback, and previews when the system must differ.
5. **Retest.**

## Checklist

- [ ] User models captured in their words
- [ ] System model documented
- [ ] Gaps listed with a fix direction
- [ ] Fixes tested

## Sources

- Nielsen Norman Group, Mental Models and User Experience Design: https://www.nngroup.com/articles/mental-models/
- Laws of UX: https://lawsofux.com/
