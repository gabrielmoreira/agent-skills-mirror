# Plan the work

**You own the done-check and the order of the units.** The run ends at the plan, and chef routes its units next. Each skill below runs once: a step a called skill already ran inside its own work is done.

1. **Brief.** Run [**clarify**](../../clarify/SKILL.md) on the request, unless it already ran this session. Done when the goal, a done-check that can fail, and clarify's size are agreed. A small task that won't run unattended then leaves this recipe for clarify's small path, so small work stays small; an unattended goal always gets a plan, even of one unit.

2. **Decisions.** List the decisions the work turns on and mark each **reversible** or **one-way**. A decision is one-way when it breaks something outside the repo relies on, deletes or rewrites stored data, or fixes a format or API others will build on.
   - Make each reversible decision yourself and list it as an assumption.
   - Settle the open product decisions with [**feature-design**](../../feature-design/SKILL.md), run as its caller: it runs design and spec-review inside, commits the spec and its ADRs, and hands them back.
   - Settle each open technical decision with [**design**](../../design/SKILL.md), through its "Inside another workflow" part, which hands back the decision and its ADR.
   - Give each one-way decision [**spec-review**](../../spec-review/SKILL.md) on the spec or ADR that holds it, before anything builds on it. One that breaks an outside caller goes to the user, as [end-state.md](../references/end-state.md) says.

   Done when every decision is marked, and every one-way decision has spec-review's findings fixed or answered by the user.

3. **Done-check first.** Make the done-check runnable before any work, so the check stands before the build ([prove-it-works.md](../references/prove-it-works.md)), and run it on today's code: it fails, and that output is the **baseline**. Build what is missing:
   - a script or test, as [build-the-lever.md](../references/build-the-lever.md) says, committed on the branch that will carry the plan;
   - a scenario on the real app through [**verify**](../../verify/SKILL.md): its verdict today is not verified, and its rerun command is kept;
   - a number through [**measure**](../../measure/SKILL.md): its baseline, short of the target.

   Write the check from the outside, the way the user or a caller sees the result, so any good solution passes it. Aim it at what could look fine and still be wrong, such as a migration that leaves the old path in place or works only for new records. Keep it short enough for the user to read every line, since that reading is how they agree what done means.

   A check that passes today means the work is done or the check is wrong: settle which with the user. Done when one command runs the done-check and its failing output is in hand.

4. **Units.** Split the work with [**create-issues**](../../create-issues/SKILL.md). Hand it the brief, the spec and ADRs, and the decisions as the contract, with the done-check as the plan's own acceptance criterion and each unit's definition of done naming the check that proves it. create-issues puts the unit most likely to change the plan first. In its confirm step the user picks where the plan lives: filed issues, a plan file, or the reply alone. At XL it proposes cut lines instead: plan the contract the user picks first, from step 3 with its own done-check. An unattended run keeps the plan where a restart finds it, on the tracker or in a plan file; a one-unit plan stays in the reply, and step 1 of [unattended.md](../references/unattended.md) writes it into the run's first logbook entry. Done when every unit is in order with its check, and the plan sits where the user picked, or in the reply for a one-unit unattended plan.

5. **Hand off.** The run ends at the plan. Each unit goes on with its check as the first thing its run builds and sees fail, before any build code. Chef routes next: attended work unit by unit, riskiest first, each through the recipe that fits it, or the whole plan file or parent issue through the implement-issues recipe; unattended work through [unattended.md](../references/unattended.md), with the done-check as its exit condition. Done when the reply names what chef routes next.

**Reply:** the goal; the done-check with its failing baseline output, pasted as it was; the size, clarify's and create-issues' tier; each decision, reversible or one-way, with the review it got; the units in order, each with its check; where the plan lives; and what chef routes next.
