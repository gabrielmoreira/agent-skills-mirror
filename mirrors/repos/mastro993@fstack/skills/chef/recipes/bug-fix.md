# Fix a bug

**You own the evidence.** Every line that ships traces to an observation from the running program; a change that only might help is a guess and stays out. When evidence rules out a hypothesis, revert everything that hypothesis led to, and ship the smallest change the evidence supports ([fix-root-causes.md](../references/fix-root-causes.md)).

1. **Workspace.** Run [**workspace**](../../workspace/SKILL.md). Done when you hold the branch, its base, and the baseline of the project's checks.

2. **Cause.** Run [**diagnose**](../../diagnose/SKILL.md) on the report. Skip it only when the user already gave the cause with runtime evidence; their reproduction then stands in for diagnose's. Done when you hold a confirmed cause at `file:line` and a reproduction that fires on demand, with the output line that shows the bug. A strongest hypothesis or "not reproduced" ends the run here, with diagnose's answer and its ask as the reply.

3. **Design** the fix with [**design**](../../design/SKILL.md) when it crosses a function boundary, the cause as its question. Done when design's decision is in hand, or the fix stays inside one function.

4. **Fix** with [**implement**](../../implement/SKILL.md). Hand it the goal, the cause as the place the fix lands, design's decision when there is one, and the reproduction twice: as the first failing test on its test list, and as its done-check, so [**verify**](../../verify/SKILL.md) checks the fix on the surface where the bug showed. When implement stops after two failed attempts, revert what those attempts changed and go back to step 2 with its report. Done when implement reports a committed, reviewed branch with the reproduction failing before the fix and passing after.

5. **Clean up.** Run [**comment-sweep**](../../comment-sweep/SKILL.md), then [**deslop**](../../deslop/SKILL.md), on the branch. Both leave their edits uncommitted; commit them once the checks implement ran still pass. Done when the tree is clean and those checks match implement's last run.

6. **Pull request.** When the task asks for one, open it with [**pr-open**](../../pr-open/SKILL.md); otherwise the work ends at the branch. Done when the PR link is in hand, or the branch is the hand-off.

**Reply:** what was broken, the root cause at `file:line`, the fix with its branch and commits, and the reproduction's output pasted as it was, failing before the fix and passing after ([prove-it-works.md](../references/prove-it-works.md)).
