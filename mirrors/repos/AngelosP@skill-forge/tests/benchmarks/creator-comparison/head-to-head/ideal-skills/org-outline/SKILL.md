---
name: org-outline
description: Turns a staff list (input.json with people {id, name, reportsTo}) into an org outline, writing org-outline.csv with each person's level, direct reports and total reports in outline order and org-summary.json with the head count, top-level people and the widest managers. Use when asked to build an org chart, reporting tree or org outline from an HR staff export.
---

# Org outline

Build the outline for the staff list in `input.json`. Write exactly two files beside it: `org-outline.csv` and `org-summary.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

- **Top-level people**: anyone whose `reportsTo` is null, **or** points to an id that is not on the list. Keep these people and their whole teams; do not drop them.
- **Name order**: order people with the same manager, and the top-level people, by plain ASCII order of name, character by character.
  - All capital letters come before all lower-case letters, so `LeAnn` comes before `Leah`, and `DeShawn` before `Deb`.
  - Do not ignore case, and do not use ids or the input order.
- **Outline order** is depth-first: write a person, then their whole team (each direct report followed by their own whole team), before moving on to the person's next colleague.
- `level`: top-level people are 1, their direct reports are 2, and so on.
- `direct_reports`: the number of people whose manager is this person.
- `all_reports`: everyone below the person at any depth, **not** counting the person.

## Outputs

### org-outline.csv

Header: `name,level,direct_reports,all_reports`. One row per person, in outline order.

### org-summary.json

An object with exactly these keys:

- `people`: the number of rows.
- `top`: the top-level people's names, in name order.
- `widest`: the names of **everyone** tied for the most direct reports, in outline order (the order they appear in the CSV), not re-sorted.

Example: Zoe (top) manages Cleo, who manages Hal and Ivy. Liam's manager is not on the list, and Liam manages Uma, who manages Gus and Ida. Then:

- `top` is `["Liam Fox", "Zoe Hart"]`.
- The outline is Liam, Uma, Gus, Ida, Zoe, Cleo, Hal, Ivy.
- `widest` is `["Uma Patel", "Cleo Wu"]`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. List each person's direct reports.
2. Find the top-level people.
3. Sort every group of names by ASCII order. Comparing character by character, an upper-case letter always wins over a lower-case one.
4. Walk the tree depth-first to write the rows.
5. Count each person's team from the bottom up: all_reports = sum over direct reports of (1 + their all_reports).
6. Write both files and re-read them against the rules.
