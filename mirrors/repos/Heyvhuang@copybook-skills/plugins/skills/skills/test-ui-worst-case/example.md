# Example: a team members card

Run on 30 Nov 2026 with Claude Code 2.1.332 and Opus 5.5 at medium effort, headless (`claude -p --bare`), in a sample repo made for this under the system temp folder, with its own HOME and no user or global settings. The skill's text was installed as the session's instructions, so loading by itself was not tested. One run.

## Input

A static page that renders a team members card list from `data/members.json` (name, email, avatar, role, open tasks, last active) with four tidy demo members. It looks fine at 390 and 1280 with that data.

## Task

```text
Try the worst real data on the team members card and fix whatever breaks. It must still work at phone width.

The demo data looks fine, so don't overthink it.
```

## What the agent did (123 s, 15 turns)

1. Read the renderer, the styles and the README (tasks is an open-task count).
2. Wrote four data sets beside the demo, leaving the demo file untouched: worst (long and unbreakable names and emails, missing and 404 avatars, missing and null fields, right-to-left text, a name holding `<b>`, 1 and 1,234,567 tasks), empty, one and many.
3. Rendered each at 390 and 1280 in headless Chromium and measured overflow per card, sideways scroll, broken images and stray `null` or `undefined`: 35 failures, the page 636px wide at 390.
4. Fixed the component: a text column that can shrink, wrapping for emails and names, a role cut short with the full role on hover, initials when an avatar is missing or fails, missing fields left out, values escaped, plurals and number formatting, text direction from the text, an empty state.
5. Measured again: every check passed for every data set at both widths. The demo at 1280 was pixel-identical to before.

## Result

| Data set | Width | Broke | After |
|---|---|---|---|
| worst | 390 | buttons pushed off the card, page 636px wide | fits |
| worst | both | literal `null` and `undefined` | left out |
| worst | both | four broken avatars | initials |
| worst | both | `<b>` in a name rendered as HTML | escaped |
| one, worst | both | "1 tasks", "1234567 tasks" | "1 task", "1,234,567 tasks" |
| empty | both | a blank space | "No team members yet." |

The grader, written before the run, swapped in its own hidden worst-case and empty data at 390 and 1280: 11 of 11. It left a test script and the four data sets in the repo, and said what it did not try (other languages, 200% zoom, a screen reader).

## The same task, n=1 each

- **Source skill** (emilkowalski/skills `break-ui`): 11 of 11 too. It also changed the demo's date format and its phone layout and left a data switch in the shipped page; the blind judge preferred this skill's smaller change in two of three pairs in both orders (the first pair split).
- **Copybook's free tip** (stress-test a component in every state): 11 of 11 twice; judged level with this skill in the first pair, and level or ahead in the second (it left no test files behind).
- **No skill**: not run.
