# Ranking the road map

Rank in two passes. Gates first. A row that fails a gate is dropped or reshaped, and never ranked.

## Pass 1: gates

Write your product's gates from its anchor document. Four gates most products need:

| Gate | The row fails when |
|---|---|
| G1. Core promise | It only makes sense for a use the product does not exist for. A side use is a fallback, never the pitch. |
| G2. Business model fit | It needs a cost the model does not carry, such as paying for work the customer should pay for. |
| G3. Never-build list | It turns the product into something the anchor rules out. |
| G4. Principle fit | It breaks a stated product principle, for example making a manual step the point of a product built to remove it. |

If the product has no never-build list, propose one. It saves more time than any ranking.

## Pass 2: ranking questions

Ask in this order. Stop at the first question that separates two rows.

1. Is it on the release path? A step in the launch plan or on the open critical path ranks first.
2. Does it raise the north star? Say how, in one sentence that uses the metric's written definition.
3. Does it lay a foundation that cannot be added later? Records, audit trails, event logs and identity data that
   cannot be backfilled rank above features that can wait.
4. How strong is the evidence? In order: a defect found in production, an explicit instruction from the owner, a
   customer's own words, then the team's own idea.
5. Cost and reversibility, as engineering estimates them. Cheap and reversible goes first.

## Output format

```
1. <ID> <item>, because <question that placed it>. Owner: <role>. Accepts: <role>.
2. ...
Dropped at a gate: <ID> <item> (G<n>: <one line>)
```

## Worked example (fictional)

1. BUG-12 Invoices export blank for some users, because it is a production defect (Q4). Owner: engineering.
   Accepts: core product manager.
2. FEAT-30 Usage limits before public sign-up, because the launch plan lists it as a step (Q1).
3. FEAT-41 Audit log for admin actions, because the records cannot be backfilled later (Q3).
4. FEAT-18 Dark mode, because customers asked for it in support tickets (Q4), and it is cheap and reversible (Q5).

Dropped at a gate: FEAT-22 Built-in chat with a single assistant (G3: on the never-build list).

## Monthly check against the long-term plan

For each item shipped this month write: the item, the strategic layer it feeds, the record or building block it adds
and what it makes possible later. A month in which nothing fed the long-term plan is a finding. Raise it.
