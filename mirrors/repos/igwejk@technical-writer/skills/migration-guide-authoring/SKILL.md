---
name: migration-guide-authoring
description: Create or revise a migration guide that moves platform teams, architects and program leads from a source system or version to a target with controlled risk, covering inventory, compatibility gaps, waves, pilot, coexistence, cutover criteria, rollback, data validation and decommissioning. Use for new guides, substantive rewrites and focused revisions of migration or upgrade guidance. Not for one executable step in the migration, such as a cutover procedure; use `runbook-authoring`. Not for a greenfield deployment with no source to move from; use `implementation-guide-authoring`. Not for summarizing what changed in a release; use `release-notes-authoring`.
---

# Migration guide authoring

Write for two readers: the program or migration lead who must plan, sequence and sign off the move, and the engineer who will migrate each workload. The lead needs to know the scope, the order, the risks and the points at which the program can still turn back. The engineer needs to know what to check before moving a workload, what to do, how to prove nothing was lost and what to do if it fails.

## Establish the brief

Read the request and supplied material before outlining. Identify the source and target, including versions, the workloads and data in scope, the reason for migrating, any deadline such as an end-of-support date, the tolerated downtime and who owns the decision to cut over. For a revision, identify the intended baseline: a published guide may predate a later pilot's findings. Do not silently substitute one for the other. If an indispensable source such as an inventory, an assessment or the target's documentation is inaccessible, request it. Otherwise ask only questions whose answers would materially change the guide.

The user can supply as little as a source, a target and a reason. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
From and to: [systems and versions]
Why and by when:
What is in scope: [workloads, data, integrations, users]
Tolerated downtime and who decides cutover:
Sources: [inventory, assessment, release notes, pilot results]
For a revision: [what to change and what to preserve]
```

## Plan the transition, not only the move

1. **Start from inventory and compatibility gaps.** Tell the reader how to build or confirm an inventory of what will move: workloads, data, integrations, identities, automation and the people who depend on them. Map each source feature to its target equivalent and name the gaps: unsupported features, changed behavior, removed APIs and settings that do not carry over. For each gap, say whether it blocks migration, needs remediation first or is an accepted loss. Trace compatibility claims to the target's documentation or release notes for the stated versions; never infer them.
2. **Sequence the migration in waves, starting with a pilot.** Group workloads by dependency, risk and business tolerance, and explain the grouping rule so the reader can apply it to items the guide does not list. Choose a pilot that is representative but recoverable, and state what the pilot must prove before the first wave begins. Feed pilot findings back into later waves.
3. **Design the coexistence period.** Describe how source and target run side by side: which system is authoritative for each kind of data, how changes are synchronized or frozen, how users and integrations are routed and how long the period may last. Coexistence is where data diverges and costs double, so give it an exit condition.
4. **Define cutover criteria and the point of no return.** State the measurable conditions for cutting over each wave, the role that decides and the rollback plan. Identify the step after which rolling back is no longer possible or costs more than fixing forward, such as when users write new data only to the target, and tell the reader before they reach it. Validate data by counts, checksums, sampled records or reconciliation reports, not by the absence of errors.
5. **Finish with decommissioning.** Cover how to confirm that nothing still uses the source, which data and audit records must be retained and for how long, how to revoke credentials and integrations, and when the source may be shut down. A migration that never decommissions leaves two systems to secure and pay for.

## Write and revise

- Write like a migration lead briefing the team. Use tables for inventory, the compatibility map and wave plans; numbered steps where order matters; and code blocks for tested commands only. Never invent commands, tool flags, version support or downtime figures; insert a visible placeholder such as `[OWNER REQUIRED]` or `[TESTED COMMAND REQUIRED]` where an indispensable fact is missing. Hand the executable detail of a single step, such as the cutover itself, to a runbook and link it. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Migrate the repositories” leaves open whether history, permissions and webhooks move. “Migrate each repository with its full history; permissions and webhooks are recreated on the target afterward, so integrations stop receiving events until that step completes” makes the consequence clear. Label illustrative waves and timings as examples.
- In a substantive rewrite, preserve verified compatibility findings, pilot lessons and rollback details while restructuring and correcting. In a focused revision, change the requested sections and any affected sequencing, criteria or rollback steps; leave unrelated content intact.

## Review and deliver

Read the draft once as the migration lead: *What is in scope, in what order does it move, what must the pilot prove, and when can we no longer turn back?* Then read it as the engineer migrating a workload: *What must I check first, how do I prove the data arrived intact, and what do I do if the cutover fails?* Resolve gaps in the text. Check that every compatibility claim names its versions and source, that coexistence has an exit and that decommissioning is covered.

Unless the user specifies another format, return only the complete migration guide as Markdown source in one fenced `markdown` block, with supporting references in the guide. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
