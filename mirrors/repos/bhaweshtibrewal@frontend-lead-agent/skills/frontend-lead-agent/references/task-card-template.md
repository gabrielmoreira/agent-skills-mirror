# Task card template

One card per sitting, for a person or for a coding agent. It touches files no other open card touches. The Task Brief Writer
Agent's `card_lint.py` can check a card, if you have that agent.

```markdown
## Card FE-<n>: <one line goal>

Owner: <app frontend | website frontend | UI engineer>
Design source: <doc section, prototype URL or screenshot set>
Base: <branch to start from>

### Goal
<two or three sentences: what the user sees when this is done>

### Read first (read only)
- <file or doc>

### May change (write list)
- <files or folders>

### Must not change
- <shared files owned by another card>

### Done when
- [ ] <checkable clause 1, for example "the settings screen renders in both themes with no literal colours">
- [ ] <checkable clause 2, for example "no sideways scroll at 390px wide">
- [ ] Type check clean and the named tests green, with counts.
- [ ] Before and after shots at 1440 and 390 in each theme.

### Tests to run
- <only the tests this card touches>

### Stop signs (hand back unbuilt)
- The change needs a new permission check, a migration or an environment variable.
- The base is missing something the card assumes.
- It needs new public or legal wording.

### Hand back
Files changed, commands run with counts, shots, open questions.
```

## Tips

- Write the "done when" first. If you cannot write it, the card is not ready.
- Split by file ownership, not by feature size.
- Tokens and primitives land first. Screens that use them come after.
- One card, one branch, one review.
