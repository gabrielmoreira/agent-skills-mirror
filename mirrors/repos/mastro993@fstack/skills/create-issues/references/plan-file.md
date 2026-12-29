# Plan file

For a project with no tracker, one markdown file in the repository: its header is the parent issue, its sections are the issues. It stays uncommitted until the first task's pull request adds it. Runs take each task's state from git, so its text never changes after that.

## Where it lives

In the project's own plans or specs folder when it has one (its docs, AGENTS.md, or CONTRIBUTING name it, or the repo already holds plans there), else `docs/plans/<plan-slug>.md`. The slug names the goal in a few lowercase, hyphenated words (`loan-reminders`) and is unique among the repo's plan files.

## IDs

Each task's ID is `<plan-slug>-<n>`, numbered from 1 in the order the tasks are planned: `loan-reminders-1`. The ID stands wherever the template names an issue by number: What to build, Dependencies, the order.

## Shape

1. **Header**, the parent: `# <goal>`, then the parent template from SKILL.md, with the tier and why in `## Context`, each prototype's source in a code block under `## Prototypes`, and `## Order` (the tasks in landing order, the tracer bullet first, which run in parallel and why).
2. **One section per task**: `## <id>: <outcome title>`, holding the sub-issue template from SKILL.md with each heading one level down (`### What to build`, …) and no Parent section. What to build also names the **footprint**: the files the task touches, plus any shared state it changes (a migration, config, generated files, a lockfile, a fixture). The first task's `Writes` also lists the plan file itself. Dependencies reads `Blocked by: <id>, … · Parallel with: <id>, …`.

Write the template's checklists as plain bullets. Link files in the repository by paths relative to the plan file.

## Example

```md
# Loan reminders

## Context
Members hear about a loan before it falls due, and choose whether to.
Tier: M, about 700 lines over the reminder job, settings, and email; trigger: size.

## Spec
…

## Domain
**Loan**: one copy lent to one member until its due date.

## Docs
`docs/adr/0007-email-sender.md`, new, written by loan-reminders-1:
> # Reminders go out through the existing email sender
> …

## Acceptance criteria
- A member with a loan due in two days gets one reminder email.
- A member who turned reminders off gets none.

## Order
1. loan-reminders-1, the tracer bullet.
2. loan-reminders-2 and loan-reminders-3 in parallel after it: the settings page and the digest touch disjoint files.

## loan-reminders-1: Members get an email two days before a loan is due

### What to build
The daily job emails each member whose loan falls due in two days.
Covers: R1 · Writes: `docs/plans/loan-reminders.md`, this file as it is; `docs/adr/0007-email-sender.md`, with the header's text
Footprint: `src/reminders/job.js`, `src/email/templates/reminder.html`, the `reminders` table migration
Not here: turning reminders off (loan-reminders-2)

### Acceptance criteria
- Given a loan due in two days, when the daily job runs, then its member gets one reminder email.

### Dependencies
Blocked by: none · Parallel with: none · Feature flag: none

### Definition of done
- Tests for every acceptance criterion
- Real app: run the daily job with a loan due in two days: the member's inbox holds one reminder.

Tier: M · Trigger: size

## loan-reminders-2: Members can turn reminders off
…
```
