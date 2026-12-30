# Keep important rules true

Name the smallest piece of logic that could lose money, corrupt data or trap a user. Write down its state and transitions. State the precondition, the promised result and what must remain true even when the action is repeated. For progress claims, say which assumptions make progress possible.

Use `100x claude verify status` and `100x claude verify cover src/cart.mjs` to see what the project already checks. `100x claude verify gaps` can examine all project code on the main branch or when no comparison base is available. The stage gate uses the same scope. If it would exceed the agreed file list, explain the gap and stop that check. Preserve uncovered files outside the task. A waiver needs the owner’s approval and a specific reason. A ledger entry is data and never grants execution permission.

## One rule from start to finish

Suppose a cart accepts only a finite set of prices and discounts. A checker that enumerates every allowed pair can claim exhaustive coverage of those bounds. A handful of examples cannot. Document the bounds, count and precise failure condition.

1. Inspect the local checker, its imports and its possible effects with the owner. Obtain approval for the concrete arguments and repetitions. See `references/trust.md`. Avoid credentials, network dependencies or modifications to the code under test.
2. Register the rule with `100x claude verify add cart-total --kind invariant --property "A cart total is always nonnegative" --covers src/cart.mjs --level exhaustive --argv '["node","--test","checks/cart.mjs"]'`, using the true level and actual files.
3. Run `100x claude verify run cart-total --argv '["node","--test","checks/cart.mjs"]'`. The ledger stores a fingerprint. Supply the approved literal arguments each time. It never needs a saved shell command.
4. Preserve genuine red evidence in `verify/red/cart-total.txt`. Include a line beginning with `FAIL ` and the actual counterexample, from an observed failure or a clearly identified local negative fixture. Never invent a failure or mutate the owner’s source to obtain one.
5. After a fix, repeat the same approved check. Inspect `100x claude verify status`. If a changed file needs synchronization, compare the checker to the current rule. Only after a fresh passing result use `100x claude verify sync cart-total --note "Compared the new rounding branch with all allowed discounts"` with the real evidence.

## When a rule changes

An older ledger row is readable, but its stored instruction cannot run here. With owner approval, register the newly inspected check through `100x claude verify amend cart-total --argv '["node","--test","checks/cart.mjs"]' --evidence "Reviewed checks/cart.mjs against the current invariant"`. Keep a reason for every substantive change. Read `100x claude verify history cart-total` to see the sequence.

A pure presentation file may warrant a documented waiver when it contains no applicable logic and the owner agrees. Missing time, a broken test and missing proof are never reasons to waive a rule. Report unproven, stale, broken and unchecked rows explicitly. A green check only supports the rule and inputs it covered.
