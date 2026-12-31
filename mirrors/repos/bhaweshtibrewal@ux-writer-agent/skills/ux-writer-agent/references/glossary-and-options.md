# Glossary and word options

## The glossary (one word per idea)

Keep a table. Every screen, message and email uses these words.

| Idea | Use | Do not use | Note |
|---|---|---|---|
| A shared space for a team | workspace | team, org, account | "account" is the person's login |
| Removing an item for good | delete | remove, erase | "remove" only for taking something out of a list |
| Pausing a member's access | suspend | disable, block | |
| A person invited from outside | guest | external user, client | |

Rules:

- When two words mean the same thing, pick one and replace the other everywhere.
- When one word means two things, split it.
- Changes to the glossary are agreed with the design lead and applied in one pass.

## Preparing word options for a decision

Use this when the owner or design lead must choose.

```
### <number> <where and when the user sees it>
Where: <screen or message>       Shown when: <the state>
Current: "<current words>"
A) "<option>" : <what it gets right, what it risks>
B) "<option>" : <what it gets right, what it risks>
C) "<option>" : <what it gets right, what it risks>
Pick: <letter>, because <one line>.
Proof in code: <file and function>
```

- A handful of decisions: list them numbered in chat so the reply can be a short list of picks.
- Many decisions: collect them in a shared document.
- Record the choice and the date.

## The word sheet (for engineering)

| Location | Key or component | State | Current | New | Proof in code | Test to update |
|---|---|---|---|---|---|---|
