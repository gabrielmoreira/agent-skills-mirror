---
name: git-bisect-helper
description: Find the commit that introduced a bug with git bisect (setup, good/bad bounds, automated test script, interpreting results). Use when the user asks to "find when this broke", "bisect this regression", "which commit introduced...", or needs a bisect plan.
metadata:
  namespace: git
  topic: bisect-helper
---

# Git Bisect Helper

Binary-search history with a reliable good/bad test. Output **only** the Markdown plan with exact commands.

## Format

```markdown
## Bisect: <bug> between `<good>` and `<bad>`

**Bounds (confirm these first)**
- Good (works): `<commit/tag>` — <how verified>
- Bad (broken): `<commit/tag>` — <how verified>

**Manual bisect**
```bash
git bisect start <bad> <good>
# test at each step, then:
git bisect good    # or: git bisect bad
git bisect reset   # when done
```

**Automated bisect (preferred when a test exists)**
```bash
git bisect run <test-command>   # exit 0 = good, 1 = bad, 125 = skip
```

**Interpretation:** the first `bad` commit printed is the culprit — <what to inspect next: `git show <commit>`>

**Verify:** `git show <culprit>` — <the change that introduced the bug>
```

## Rules

- **Bounds must be verified**, not assumed: the "good" commit must actually pass and the "bad" must actually fail. State how each was confirmed.
- **Automated test preferred:** a scripted `git bisect run` beats manual testing at every step. The test command must be deterministic (no flaky/network-dependent checks) — flag flakiness explicitly.
- **Exit-code contract stated:** 0 good, 1–124/126–127 bad, 125 skip (untestable commit). Wrong codes invert the search.
- **Range sanity:** bisect needs a linear-ish range; note merge-heavy ranges may need `--first-parent` guidance.
- **Always `git bisect reset`** when done — leaving a detached bisect HEAD confuses the next session.
- Exact commands. No invented commits, tags, or test results — `<TODO>` placeholders.
