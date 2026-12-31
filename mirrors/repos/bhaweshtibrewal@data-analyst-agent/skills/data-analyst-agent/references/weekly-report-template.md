# Weekly report template

```
# Product numbers, week ending <date> (UTC)
Excluded: <n> accounts per the exclusions list (<date of last change>) · Period: <dates>
State: <feature flags or release switches that affect the numbers>

| Metric (name in the metrics document) | This week | Last week | Observed or derived | Source | Note |
| North star | | | | sql/north-star.out.txt | |
| Activation (share of new accounts reaching the core action) | | | derived | | |
| Retention, week 1 | | | derived | sql/cohort.out.txt | |
| Retention, week 4 | | | derived | sql/cohort.out.txt | |
| Core action count | | | observed | | |
| Revenue or usage | | | observed | billing or usage export | |
| Site visits, sessions | | | observed | exports | consent caveat |

Anomalies: <metric, what moved, no explaining release found>
Data quality: <reconciliation results>
Gaps: <[DATA_NEEDED] items and why>
```

Counts under 5 show as "<5" in anything shared outside the team, so no small group can be singled out.

## Leader summary view

Put this above the full table when the report goes to a leader. One row per initiative. Calm words, no adjectives.

```
| Initiative | Number | Change | Status | Asks (max 3) |
| Onboarding checklist | Activation 41% | +3 pts | on track | none |
| Invoice reminders | Paid in 14 days 62% | -2 pts | watch | 1. Confirm the reminder switch is on for all plans |
```

Status words: on track, watch, off track, no data.

## Labelled example: rows for a collaboration product

Products where teams invite each other can add these rows under the generic ones:

```
| Breadth (distinct pairs or teams) | ... |
| Invites sent, accepted | ... |
| Invited users who now own a project | ... |
| Automated actions; audit mismatches | ... | audit log vs events | mismatches should be 0 |
```

## Anomaly line

```
<metric> moved <a> to <b>; checked: <releases and switches looked at>; likely cause: unknown | <one line>
```

A number goes on the list when it moved with no dated release to explain it, disagrees with its reconciliation
partner or comes from a source that changed since last period. Then stop. Interpretation belongs to the product
analyst.

## Before you hand it over

- [ ] Every cell has a source, or `[DATA_NEEDED]`.
- [ ] Last week's numbers match last week's report, or the change is explained.
- [ ] Exclusions applied and stated.
- [ ] No personal data anywhere. Counts under 5 shown as "<5" outside the team.
- [ ] Every number that moved since the last version is listed with why (see `comparing-periods.md`).
