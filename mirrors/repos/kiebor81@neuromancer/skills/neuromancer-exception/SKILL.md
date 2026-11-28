---
name: neuromancer-exception
description: Handle a requested deviation from an approved architectural invariant, including temporary migration exceptions and changes to governance checks.
---
# neuromancer-exception

Read `references/doctrine.md` in this skill before acting. Respect existing repository instructions and approvals. Do not impose an architectural style or replace the existing harness. Never weaken a governing check to pass it. Distinguish verified, review-only and unverified claims.

## Procedure
Identify the exact invariant or closure requirement, affected locations, rationale, alternatives, risks, compensating controls, owner, deadlines, and removal criteria. Use the exception template. Obtain explicit independent approval for that scope and proposal revision before applying the deviation or weakening controls. Scope any machine-readable exemption to the approved rule and targets. Keep unrelated checks active.

Record the expiry, review-by deadline, or both using the project's time convention. Expiry ends the exemption. An overdue review blocks continued use until an independent approver records renewed terms. Renewal must explicitly cover the scope and deadlines. Remove the exemption when the removal criteria are met and verify the affected rule applies again. Use `neuromancer-enforce` to verify expiry and review-by handling for automated exemptions, and pass the current record to `neuromancer-review` for closure. When applicable approval is missing or inactive, leave affected work blocked and report viable compliant options.

## Completion
Report changed artifacts, executed evidence, unresolved constraints and any approval required. Use relevant bundled templates under `references/` when existing project formats do not suffice.
