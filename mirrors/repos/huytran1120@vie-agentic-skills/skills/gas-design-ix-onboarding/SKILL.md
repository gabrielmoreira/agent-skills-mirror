---
name: gas-design-ix-onboarding
description: Use for /gas-design-ix-onboarding. Use when designing first-run and onboarding: when tutorials help, contextual tips over upfront tours, empty states that teach, sample data, and measuring activation.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Onboarding

## Principles

- **Let people start.** Skip or delay long upfront tours; people forget them and skip them.
- **Teach in context**: a tip at the moment the feature matters, dismissible and not repeated.
- **Empty states teach**: first-use states explain value and offer the first action (`gas-design-ix-feedback-states`).
- **Sample data or templates** so the product is not blank.
- **Ask for permissions in context** (notifications when the user turns on alerts, not on launch).
- **Define activation**: the action that predicts retention (first project created, first invite sent) and measure it.

## Workflow

1. Name the activation event.
2. Map the shortest path to it and remove steps.
3. Replace tours with contextual tips and good empty states.
4. Test with first-time users (`gas-design-hcd-usability-testing`).

## Checklist

- [ ] Activation event defined and tracked
- [ ] No mandatory tour before value
- [ ] Contextual tips dismissible
- [ ] Permissions requested in context

## Sources

- Nielsen Norman Group, Onboarding Tutorials vs. Contextual Help: https://www.nngroup.com/articles/onboarding-tutorials/
- Nielsen Norman Group, Mobile-App Onboarding: https://www.nngroup.com/articles/mobile-app-onboarding/
