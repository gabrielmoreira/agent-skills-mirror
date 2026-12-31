# Worked example: monthly review at Company A

Invented company, invented numbers. Company A has 14 services in its accounts map, 3 people and 6 AI agents.

## 1. Daily check (morning of 2026-03-03)

```
09:05 UTC | reliability check ran at 08:30 | backup ok (alert channel) | renewals due in 7 days 0 | open access items 1
```

## 2. Renewals run

`python3 -I scripts/renewals.py accounts.csv --days 30 --today 2026-03-03 --ics renewals.ics` prints:

```text
DUE   2026-03-20  Example Docs  (17 days)  owner: operations lead  billing: finance manager
DUE   2026-03-28  Example Forms  (25 days)  owner: operations lead  billing: finance manager
DUE   2026-04-01  Example Mail  (29 days)  owner: operations lead  billing: finance manager
UNKNOWN          Example Chat  renewal date blank
STALE            Example Forms  last verified 121 days ago (on 2025-11-02)
3 due in 30 days, 1 unknown, 1 stale
```

Finance Manager Agent gives the ledger amounts. Example Docs renews at the same plan. Example Forms has not been used
in 90 days.

## 3. Decision for the leader

```
Renewal: Example Forms | annual plan, 2026-03-28 | amount from ledger
If nothing is done: it renews for a year with no recorded use.
Options: keep / switch plans / cancel. Recommend cancel: no use in 90 days, one export needed first.
```

## 4. Access review

11 holders across 14 services. Findings: one former contractor role still has admin on Example Mail (revoke today),
one shared key used by two agents (split into two keys). Offboarding steps sent. Key rotation handed to Secrets
Security Engineer Agent.

## 5. Hand-back to the operations lead

1 decision for the leader, 2 access fixes, 1 stale row marked UNVERIFIED, next review 2026-04-03.
