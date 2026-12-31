# Experiments, including when traffic is small

## Why A/B tests often have to wait

To tell a step converting at 40% from one at 60%, with 95% confidence and 80% power, you need about 94 accounts in
each arm. The standard two-proportion estimate:

```
n per arm = (1.96 + 0.84)^2 x (0.4 x 0.6 + 0.6 x 0.4) / (0.2)^2 = about 94
```

Smaller differences need far more. A 40% to 45% change needs well over a thousand per arm.

Get the number for your own rates: `python3 scripts/sample_size.py n --base 0.40 --target 0.60 --monthly 120`.
It also prints the months of traffic and a verdict. `sample_size.py mde --base 0.40 --per-arm 50` gives the smallest
lift your traffic can see.

## The small-traffic method

Until a step sees enough accounts each month, judge changes in this order:

1. **The walk-through** as the gate. Nothing ships that fails it.
2. **A dated switch,** so the change has a clean before and after.
3. **A cohort read** after a number of accounts or days you fixed in advance.
4. **Talk to users.** Customer success asks, and the answers go in the task notes word for word.

## Experiment card

Write it before the change ships.

```
Change: <what, where, the release or switch>
Step it should move: <funnel step> · today: <rate or [DATA_NEEDED]>
Hypothesis: <because X, doing Y will move the step by about Z>
Read on: <date, or after N accounts> · decision rule: keep if <...>, revert if <...>
Guardrails: <metrics that must not get worse>
Excluded: test accounts, internal accounts
Owner: growth product manager · reader: product analyst
```

## Reading the result

- Report the numbers, the window and the exclusions.
- Before and after is a comparison, not proof of cause. Say what else changed in the window.
- Stop on the rule you wrote. Do not move the goal posts after seeing the data.
