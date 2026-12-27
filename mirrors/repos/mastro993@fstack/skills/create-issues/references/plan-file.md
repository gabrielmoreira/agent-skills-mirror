# Plan file

One markdown file in the repository: its header is the parent issue, its sections are the issues. It stays uncommitted until the first task's pull request adds it. Runs take each task's state from git, so its text never changes after that.

## Where it lives

In the project's own plans or specs folder when it has one (its docs, AGENTS.md, or CONTRIBUTING name it, or the repo already holds plans there), else `docs/plans/<plan-slug>.md`. The slug names the goal in a few lowercase, hyphenated words (`loan-reminders`) and is unique among the repo's plan files.

## IDs

Each task's ID is `<plan-slug>-<n>`, numbered from 1 in the order the tasks are planned: `loan-reminders-1`. The ID stands wherever the template names an issue by number: Scope's Out, Dependencies, the order.

## Shape

1. **Header**, the parent: `# <goal>`, then `## Context` (what the plan delivers, the tier and why), `## Spec` (the full spec, or its link when it is already on the default branch), `## Acceptance criteria` (the plan's own, checked once every task is done), and `## Order` (the tasks in landing order, the tracer bullet first, which run in parallel and why).
2. **One section per task**: `## <id>: <outcome title>`, holding the issue template from SKILL.md with each heading one level down (`### Context`, …). Implementation notes name the **footprint**: the files the task touches, plus any shared state it changes (a migration, config, generated files, a lockfile, a fixture). The first task's Docs also lists the plan file itself. Dependencies reads `Blocked by: <id>, … · Parallel with: <id>, …`.

Write the template's checklists as plain bullets. Link files in the repository by paths relative to the plan file.

## Example

```md
# Loan reminders

## Context
Members hear about a loan before it falls due, and choose whether to.
Tier: M, about 700 lines over the reminder job, settings, and email; trigger: size.

## Spec
…

## Acceptance criteria
- A member with a loan due in two days gets one reminder email.
- A member who turned reminders off gets none.

## Order
1. loan-reminders-1, the tracer bullet.
2. loan-reminders-2 and loan-reminders-3 in parallel after it: the settings page and the digest touch disjoint files.

## loan-reminders-1: Members get an email two days before a loan is due

### Context
The daily job emails each member whose loan falls due in two days.
> Members get an email two days before a loan is due.

### Scope
In: the daily reminder job and its email. Out: turning reminders off (loan-reminders-2).

### Acceptance criteria
- Given a loan due in two days, when the daily job runs, then its member gets one reminder email.

### Implementation notes
Likely touched: `src/reminders/job.js`, `src/email/templates/reminder.html`. Shared state: the `reminders` table migration.

### Docs
- `docs/plans/loan-reminders.md`: this file, as it is.
- `docs/adr/0007-email-sender.md`, new:
  > # Reminders go out through the existing email sender
  > …

### Dependencies
Blocked by: none · Parallel with: none · Feature flag: none

### Definition of done
- Tests for every acceptance criterion
- Real app: run the daily job with a loan due in two days: the member's inbox holds one reminder.

Tier: M · Trigger: size

## loan-reminders-2: Members can turn reminders off
…
```
