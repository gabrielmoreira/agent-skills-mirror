# Fix a bug

Ends with the root cause fixed on a branch, the failing check that showed the bug committed before the fix, and a fresh review.

- **Cause before fix.** Reproduce the bug and confirm its cause before you change code. When the cause isn't plain from the reproduction and the code, use [**diagnose**](../../diagnose/SKILL.md), which says what confirms one. Without a confirmed cause, the run ends with the strongest hypothesis and what you need from the user, not with a speculative fix.
- **Fix the fault, not where it surfaced.** When the state that triggers the symptom is legitimate, handle it where the code broke; when it should never exist, fix what produced it. Look for the same fault elsewhere, and for damage it already did to stored data.
- **Build** with [**implement**](../../implement/SKILL.md), the reproduction as its first failing test and its done-check. A fix that evidence rules out is reverted whole before the next attempt.

**Reply:** what was broken, the root cause at `file:line`, the fix with its branch, and the reproduction's output before and after.
