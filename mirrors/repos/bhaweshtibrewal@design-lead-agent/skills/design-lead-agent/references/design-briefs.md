# Briefing designers and writers

Return a plan block. Whoever runs the team runs each line without guessing.

```
PLAN <title> | from design lead | ask: "<original ask>"
1. product designer | <task, states, option count, widths, themes, constraints> | inputs: <paths> | done when: <one decision page with every state, contrast computed> | after: - | parallel: yes
2. UX writer | <check every sentence the screens show and propose fixes beside today's words> | inputs: <paths> | done when: <each sentence passes the checklist, each change beside today's words with its reason> | after: - | parallel: yes
NEEDS A HUMAN YES: <the look or words that ship with a switch; "none" if neither>
REVIEW: design lead reviews 1-2 against the review checklist, then the product head
RISKS: <one line, or "none">
```

## Example (fictional): a usage meter in two themes

```
PLAN Usage meter in light and dark | from design lead | ask: "show usage before limits are enforced"
1. product designer | Draw the file upload on Settings and Home, every state (empty, dragging, uploading, failed, too large, done), 2-3 options each, desktop and phone, light and dark, no raw internal units on screen | inputs: src/components/upload/; specs/upload.md; design-system.md sections 2, 5, 6 | done when: one decision page with every state, contrast computed in both themes | after: - | parallel: yes
2. UX writer | Check every sentence the meter shows and propose fixes beside today's words | inputs: src/usage/messages.ts; specs/usage.md | done when: each sentence passes the checklist with an (a)/(b) for the decider | after: - | parallel: yes
NEEDS A HUMAN YES: the meter's look; the words that ship with enforcement
REVIEW: design lead reviews 1-2, then the product head
RISKS: light theme tokens are not final, so contrast may need a second pass
```

## A good brief always says

- The done-when, in checkable terms.
- The states to cover.
- The widths and themes.
- The system rules that matter most for this work.
- What is out of scope.
