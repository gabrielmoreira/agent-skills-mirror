---
name: naming-poll
description: Counts a naming poll's ballots (input.json with options and ballots of {member, choice}) into poll-results.json with each option's votes and the number of spoiled votes. Use when asked to count, tally or report the result of a members' vote or naming poll where people may vote more than once or write in their own choice.
---

# Naming poll

Count the poll in `input.json`. Write exactly one file beside it, `poll-results.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **One vote per member, and it's their LAST ballot.** Ballots are listed as they arrived. A member who handed in several ballots counts once, by the last one in the list. Their earlier ballots count for nothing.
2. **Write-ins are spoiled.** A choice that is not exactly one of `options` is spoiled.
   - If a member's last ballot is spoiled, that member counts as **one spoiled vote**, even if an earlier ballot was valid. Do not fall back to the earlier ballot.
   - `spoiled` is the number of **members** whose last ballot is spoiled. Spoiled ballots that were later replaced don't count.
3. **List every option**, with `0` when no member's last ballot chose it.
4. **Order:** most votes first. Options with equal votes keep the order they have in the `options` list. Do not sort them alphabetically.

## Output

`poll-results.json`:

```json
{
  "results": [ { "option": "<name>", "votes": <n> }, ... ],
  "spoiled": <n>
}
```

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Go down the ballots and keep, for each member, only their latest choice (overwrite as you go).
2. For each member's final choice: if it is one of the options, add 1 to that option, otherwise add 1 to spoiled.
3. Write every option with its count. Order by votes, highest first, keeping the options-list order for ties.
4. Check that the votes plus spoiled equal the number of distinct members.
