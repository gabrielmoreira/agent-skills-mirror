# Worked example: a filled spec at Company A

Invented company, invented numbers. A one-page spec for a small feature, filled with every section.

```text
specs/2026-04-02-task-export-design.md

0. What it is
Admins and members can download a project's tasks as a CSV file from the project page or the API.

Success
In production, a member of Company A exports a project with 1,200 tasks. The file arrives in under 10 seconds with
one header row and 1,200 data rows. It holds no task from a project the member does not belong to. A viewer sees no
export button and the route answers 403.

Decisions
- CSV only, no Excel file: decided by the product head, 2026-03-28.
- Max 50,000 rows per export: PROVISIONAL, owner the engineering lead.

Actors
See Example B in actor-walkthrough-and-invariants.md (admin, member, viewer, API key). Every cell filled.

Data
No new table. One new audit event type. No migration.

The record
export.created: who, which project, row count, time.

Integrations
GET /projects/:id/export with scope projects:read. Rate limited like other reads.

Money
Free on every plan.

The switch
EXPORT_ENABLED, default off. On for internal accounts, then 10 percent, then everyone. Rollback: switch off.

Words
Button label, the 403 message, the "too many rows" message. Listed for the UX writer with the facts each carries.

Failure
If the export job fails, fail closed: no partial file, an error message with a retry.

Security
Does the route check membership on the server? Can a crafted project id leak another tenant's tasks? Can a cell
start with = and run as a formula in a spreadsheet? (Escape leading = + - @.)

Non-goals
Scheduled exports (not asked for by any account). Exporting comments (privacy review needed first).

Proof
QA script signs in as a member and a viewer of a test project with 1,200 tasks, exports, checks rows and the 403.
The test project and its tasks are deleted after the run.
```

Invariants: private stays private (ticked: membership check on the server), access control in the data layer
(ticked), who pays (ticked: free), permissions explicit (ticked), every action recorded (ticked: export.created),
secrets hashed (not relevant: no secrets), the two optional agent rows (not relevant: no agents act here), protected
modules (not relevant).

Acceptance after release: proven in production, with the run output and the deleted test data recorded.
