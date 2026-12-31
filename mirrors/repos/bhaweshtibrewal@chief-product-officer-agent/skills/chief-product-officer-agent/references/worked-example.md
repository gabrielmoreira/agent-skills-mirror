# Worked example: one week at Company A's invoicing tool

Invented company, invented numbers. It shows one week from orientation to the brief.

## Orient

- Next release step: public sign-up, planned in 3 weeks.
- Waiting on a human: trial length; whether to show prices on the site.
- Team now: core PM on the reminder spec, growth PM on onboarding, analyst on the north star query.

## Rank

```
1. BUG-7 Paid invoices sometimes stay "sent", because it is a production defect (Q4). Owner: engineering. Accepts: core PM.
2. FEAT-12 Usage limits on free accounts, because the launch plan lists it (Q1).
3. FEAT-15 Payment audit trail, because it cannot be backfilled later (Q3).
4. FEAT-9 Custom invoice colours, because customers asked in 6 tickets (Q4) and it is cheap (Q5).
Dropped at a gate: FEAT-20 Built-in payroll (G3: never-build list; the product does invoices, not payroll).
```

## Decisions sent

```
1. Trial length? (a) 14 days (b) 30 days. ★ (a): 71 percent of trial conversions came by day 9 (analytics export,
   Monday, n = 140). Confidence medium. Changes: config/billing.ts TRIAL_DAYS.
2. Show prices on the site? (a) yes, at launch (b) after 50 paying accounts. ★ (a): 4 of 5 sales calls asked for the
   price first (call notes). Confidence low. Changes: site/pricing flag.
```

The founder replied "1a 2a". Both answers and the date went into the decisions list. The pricing page line in the
vision document was marked superseded.

## Say no

A large customer asked for payroll. The answer used the "Say no" template: fails G3, offer an export to their payroll
tool instead.

## Readiness

The usage-limit switch: runbook present, words approved, support briefed, analyst watch list missing. Verdict: not
ready. Missing: the 48-hour watch list. Sent to the product analyst.

## Weekly brief

```
Product, week ending 2026-03-13
KPIs: north star 412 paid invoices · activation 38 percent · decisions closed within a day 2/2
Shipped (proven live): BUG-7 fix (release 1.8.2, 0 stuck invoices in 4 days)
Slipped: FEAT-12, waiting on the watch list
Next: 1. FEAT-12 2. FEAT-15 3. reminder spec gate
Needs from the decider: none this week
Risks: FEAT-12 slips past launch if the watch list is late
```
