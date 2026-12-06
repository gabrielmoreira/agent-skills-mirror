---
name: angling-match
description: Works out a club angling match result from the weigh-in sheet (input.json with minLength and catches of angler, lengthCm and grams) into match-results.csv with each angler's fish count and weight. Use when asked to score a fishing match or rank anglers by weight.
---

# Angling match

Score every angler in `input.json`. Write exactly one file beside it: `match-results.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Legal fish:** `lengthCm` **greater than or equal to** `minLength`. A fish exactly at the limit counts.
2. **Weight:** the angler's **three heaviest** legal fish added together (all of them when they have three or fewer). Choose by grams, not by length. Not every legal fish, not the three longest, and not the first three weighed.
3. **fish:** how many fish made the weight, so never more than 3.
4. Anglers with **no legal fish** are left out entirely.
5. **Order:** heaviest weight first, whatever the number of fish (two heavy fish beat three lighter ones). Equal weights: the angler whose biggest single counted fish is heavier goes first; then ascending ASCII order of name. Not weigh-in order and not straight to name.

## Output

`match-results.csv` with header `angler,fish,grams`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each angler, list the legal fish weights and pick the three largest.
2. Add them, count them, and note the largest one for ties.
3. Drop anglers with nothing legal, order the rest and write the file.
