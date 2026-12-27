# Fix a bug

**Goal:** the root cause fixed, proven by a check that failed before the fix.

1. Reproduce the bug and confirm its cause, with [**diagnose**](../../diagnose/SKILL.md) when it isn't plain. No confirmed cause: stop and report the strongest hypothesis.
2. Look for the same fault elsewhere, and for damage it left in stored data.
3. Fix it with [**implement**](../../implement/SKILL.md), the reproduction as its first failing test. When the state that triggered the bug should never exist, fix what produced it; a guard, retry, clamp, or swallowed error where it surfaced hides it.

**Reply:** the cause at `file:line`, the fix, and the reproduction's output before and after. When the cause took a deep dig, the signal that would have shown it at once.
