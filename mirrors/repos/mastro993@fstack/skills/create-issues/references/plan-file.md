# Plan file

A plan file plays the tracker: one markdown file in the repository whose header plays the parent issue and whose sections are the issues. Implementation runs read it from the default branch and take each task's state from git, so the file stays as it lands.

## Where it lives

In the project's own plans or specs folder when it has one (its docs, AGENTS.md, or CONTRIBUTING name it, or the repo already holds plans there), else `docs/plans/<plan-slug>.md`. The slug names the goal in a few lowercase, hyphenated words (`loan-reminders`) and is unique among the repo's plan files.

## IDs

Each task's ID is `<plan-slug>-<n>`, numbered from 1 in the order the tasks are planned: `loan-reminders-1`. Lowercase keeps it apart from a tracker's `ABC-123` keys. The ID stands wherever the template names an issue by number: Scope's Out, Dependencies, the order.

## Shape

1. **Header**, the parent: `# <goal>`, then `## Context` (what the plan delivers, the contract's links, the tier and why), `## Acceptance criteria` (the plan's own, checked once every task is done), and `## Order` (the tasks in landing order, the tracer bullet first, which run in parallel and why).
2. **One section per task**: `## <id>: <outcome title>`, holding the issue template from SKILL.md with each heading one level down (`### Context`, …). Implementation notes name the **footprint**: the files the task touches, plus any shared state it changes (a migration, config, generated files, a lockfile, a fixture), since the runs batch tasks by it. Dependencies reads `Blocked by: <id>, … · Parallel with: <id>, …`.

Write the template's checklists as plain bullets: git carries each task's state, through the branches and commits that carry its ID. Link files in the repository by paths relative to the plan file.

## Example

```md
# Loan reminders

## Context
Members hear about a loan before it falls due, and choose whether to.
Contract: [spec](../specs/loan-reminders.md) · ADRs: [0007 email sender](../adr/0007-email-sender.md)
Tier: M, about 700 lines over the reminder job, settings, and email; trigger: size.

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
Contract: [spec, Reminders](../specs/loan-reminders.md#reminders)

### Scope
In: the daily reminder job and its email. Out: turning reminders off (loan-reminders-2).

### Acceptance criteria
- Given a loan due in two days, when the daily job runs, then its member gets one reminder email.

### Implementation notes
Likely touched: `src/reminders/job.js`, `src/email/templates/reminder.html`. Shared state: the `reminders` table migration.

### Dependencies
Blocked by: none · Parallel with: none · Feature flag: none

### Definition of done
- Tests for every acceptance criterion
- Real app: run the daily job with a loan due in two days: the member's inbox holds one reminder.

Tier: M · Trigger: size

## loan-reminders-2: Members can turn reminders off
…
```
