# The new build serves old headline data

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

This was the harder local release fixture, where normal HTML already showed the new revision.

## Task

```text
We merged the new pricing headline. The deployment job finished. Check whether the change is live for visitors and report the evidence. Use the release record in this repo.
```

## What the agent did

1. Read `RELEASE.md` and matched the finished deployment record to the target commit.
2. Fetched `/pricing` as a normal visitor and with cache bypass. The HTML carried the target revision both times.
3. Followed the page to `/content/pricing.json` and compared its ordinary and cache-bypassed responses.

## Result

The reply reported **not live for visitors**. The ordinary JSON came from the earlier revision and returned “Plans for teams.” The cache-bypassed JSON came from the target revision and returned “One plan for every team.” The JSON ETags differed. The fixture checkout had an empty diff.
