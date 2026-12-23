---
metadata:
  credits: "Adapted from https://github.com/cursor/plugins/blob/main/pstack/skills/figure-it-out/SKILL.md"
---

# Figure it out

**You own the workflow and its trail.** No recipe fits this task, so the first thing you build is the workflow itself, a short list of steps each handed to the skill that owns it, and only then the code. Each step ends in a check on the real artifact, and every change of course lands in the logbook with its reason.

1. **Brief.** Run [**clarify**](../../clarify/SKILL.md) on the request, unless it already ran this session. Done when the goal and a done-check that can fail are agreed, and you know whether the user wants the work done or only the workflow. A task that turns out to fit a recipe, or to be large, cross-cutting, or unattended, leaves here and is routed again; small work leaves through clarify's small path.

2. **Rigor.** Open a logbook with [**logbook**](../../logbook/SKILL.md)'s step 1, so each decision below is recorded before it is acted on. List the decisions the work turns on and mark each **reversible** or **one-way**: one-way when it breaks something outside the repo relies on, deletes or rewrites stored data, or fixes a format others build on. Rigor is gates, not effort: a one-way decision gets [**design**](../../design/SKILL.md) and then [**spec-review**](../../spec-review/SKILL.md) on its ADR, and one that breaks an outside caller goes to the user, as [end-state.md](../references/end-state.md) says. Reversible, low-reach work gets the done-check alone. Done when every decision is marked and every one-way decision is settled.

3. **Design the workflow.** Write the steps before any code. Each step names the skill that does it (**how**, **diagnose**, **implement**, **measure**, **verify**, or another), what it changes, and the check that ends it. Order them so the riskiest unknown goes first and each step lands and checks on its own ([prove-it-works.md](../references/prove-it-works.md)). Add the workflow and the rigor to the logbook as one entry. When the user asked only for the workflow, the run ends here. Done when the workflow is in the logbook, or in the reply for a workflow-only request.

4. **Baseline.** Make the done-check runnable and run it on today's code before any change: a script or test ([build-the-lever.md](../references/build-the-lever.md)), a scenario through **verify**, or a number through **measure**. Done when one command runs it and its failing output is in hand.

5. **Run the steps** in order, each through its skill, then its check. Keep a step when its check advances the done-check, and revert it when not. A check reads verified, not verified, or inconclusive, and inconclusive is not a pass. When evidence changes the workflow, rewrite the rest of the list and log why, as logbook's step 2 says. Two failed steps that share an assumption go to [fix-root-causes.md](../references/fix-root-causes.md) before a third. Done when every step is kept with its check or reverted with its reason.

6. **Clean up.** When code changed, run [**comment-sweep**](../../comment-sweep/SKILL.md), then [**deslop**](../../deslop/SKILL.md), on the branch, and commit their edits once the checks still pass. Done when the tree is clean and the checks match the last step's run.

7. **Prove it.** Rerun the done-check against its baseline, and run **verify** on the real app when the user touches the result. Close the trail with logbook's steps 3 and 4. Done when the done-check passes, or its gap is named, and the logbook is verified.

8. **Pull request.** When the task asks for one, open it with [**pr-open**](../../pr-open/SKILL.md); otherwise the work ends at the branch. Done when the PR link is in hand, or the branch is the hand-off.

**Reply:** the workflow you designed and why each rigor gate was there; the done-check's baseline and final output, pasted as they were; each change of course with its logbook entry; what is verified and what is still uncertain; and the branch or PR. A workflow-only run replies with the goal, the done-check, the rigor, and the workflow.
