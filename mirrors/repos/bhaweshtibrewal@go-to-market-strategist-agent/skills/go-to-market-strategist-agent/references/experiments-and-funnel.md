# Experiments and funnel diagnosis

## Experiment card

```
ID: EXP-<nn>     Owner: <role>     Start: <date>     Stop: <date or N accounts>
Hypothesis: we expect <change> to cause <effect> since <reason>
Metric (one): <exact definition and its source>
Decision rule: keep if <...>; stop if <...>
Needs approval: <yes, because it changes the product, site, pricing or anything public / no, it only reads counts>
Result (filled in at the end): <figures, where from, when, the call made, the lesson>
```

Rules:

- Write the card before day one.
- Measure only from the named source.
- Never extend without writing the reason first.

Worked example (observation only, no approval needed):

```
ID: EXP-01   Start: first Monday after launch   Stop: 30 new accounts or 30 days
Hypothesis: accounts that invite a teammate in their first hour reach first value within 7 days more often, because
the teammate arrives while the first user is still engaged.
Metric: share of accounts reaching first value within 7 days, split by teammate invite within 60 minutes of sign-up.
Decision rule: if early inviters reach first value at twice the rate or more, propose an invite prompt during onboarding. If not, abandon the idea.
```

## Small numbers: counts, not significance

Early on you have tens of accounts, not thousands. Significance tests mislead at that size.

- Judge by counts against a threshold written before day one. For example: "keep if 6 or more of the first 20
  accounts reach first value".
- Write the stop rule in accounts and days: "stop at 20 accounts or 30 days, whichever comes first".
- Check the reach first. If you cannot get 20 accounts through the step before the stop date, change the step or the
  threshold now.
- Report the raw counts every time (6 of 20), never only a percentage.
- Treat a result from under 20 accounts as a direction, not a proof. Say so in the result.

## Funnel diagnosis

1. Get counts per step for the period. Counts and ids only, no personal data.
2. Locate the step where the share lost is highest. Call it out by name rather than blending it into an overall rate.
3. Write two or three explanations. For each, note what data would tell it apart from the others.
   - Example: "invited users never got the email" (check sending limits and delivery logs).
   - Example: "users never connected their data source" (the connect step is missing in their events).
4. Propose the smallest experiment that tells them apart.
