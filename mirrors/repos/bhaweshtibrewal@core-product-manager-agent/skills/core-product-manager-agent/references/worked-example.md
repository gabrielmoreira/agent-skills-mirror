# Worked example: one sentence, one page and 20 hard rows

Invented companies, invented numbers.

## Part 1: a founder alone

A founder with a client list tool writes: "People want to bring their clients over from a spreadsheet." The agent reads the code,
finds a form and no import and gives back:

```
Import clients · 6 May · decided by you

Why now:      Three of nine accounts asked in April, one typed 60 clients by hand
They can:     "I can upload my client list and see everybody in it."
Works when:   1. A file with 200 rows gives 200 clients
              2. The same file again: still 200, matched by email
              3. Three broken rows: 197 come in, I get a file with the three and why
Not now:      Excel files, choosing columns, photos
Touches:      Clients page, client table. Writes new rows
Must not break: Clients that are already there
Time box:     3 days. Not done by then: ship without test 3, bad files are refused as a whole
Undo:         Hide the button. Imported rows carry the date, so they can be removed
Open question: Client without an email? Suggested: import it, never match it (guess)

From "what breaks"
- Two addresses that differ only in capitals are one client.
- Zeros in front of phone numbers stay.
- A date is read as 2026-03-04. Any other form is a broken row, never a guess.
```

Three days later: "It is done." The three tests pass. The agent makes the hard rows, the founder imports them into a test account
and exports the list. Run inside `skills/core-product-manager-agent/`:

```text
$ python3 scripts/hard_rows.py sample
  01 ok       a normal row
  02 ok       comma and quotes
  03 ok       line break
  04 ok       accents and other scripts
  05 ok       emoji of several signs
  06 MISSING  a real family name that code reads as empty: did not come back. Did the import say so?
  07 CHANGED  zeros in front: the zeros in front are gone: the field is stored as a number
  08 ok       a number longer than 15 digits
  09 ok       cents
  10 CHANGED  zero is not empty: zero came back empty
  11 CHANGED  day and month can be swapped: the export writes a date that reads as March or April, by country. Write 2026-03-04
  12 note     29 February: right, but written so that another country can misread other dates
  13 CHANGED  a formula in a spreadsheet: came back as it went in: a spreadsheet can run it as a formula. Export it with a tab in front, inside the quotes
  14 CHANGED  starts like a formula: came back as it went in: a spreadsheet can run it as a formula. Export it with a tab in front, inside the quotes
  15 CHANGED  marks that HTML uses: the marks were removed without a word
  16 ok       spaces around a name: spaces removed
  17 CHANGED  5,003 characters: cut at 255 characters. Was the person told?
  18 ok       apostrophe
  19 note     one address in small and in capital letters: 1 record(s) came back. Decide: one person or two?

Read: 19 lines. Test rows found: 17 of 18 and the double address. Changed or missing: 8. Delete the test records now.
```

**What it found.** A client called Null is thrown away and nobody is told. Phone numbers lose their zeros, although the page said
they stay. A balance of zero becomes empty. Notes are cut at 255 characters in silence. None of these shows in the three tests or
on the screen. The agent writes two defect cards (the lost row and the zeros, both Major: data is lost), one for the cut notes and
leaves the formula rows for the export's own page.

## Part 2: a full spec at Company A

For a change that touches permissions, with every section.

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
