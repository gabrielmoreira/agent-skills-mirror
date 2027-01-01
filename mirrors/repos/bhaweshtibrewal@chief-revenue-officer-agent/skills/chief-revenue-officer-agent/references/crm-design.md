# CRM design (spreadsheet first)

A spreadsheet is enough. Alone, start with three tabs: Companies, Messages and Deals. Add the others when a row has nowhere
to go. The columns for scoring are in `scripts/accounts.csv`.

## Tabs (nine columns or fewer each)

| Tab | Columns |
|---|---|
| Companies | Id · Company · What they do (link) · Why they fit · Stage · Next step and date · Owner · Region · Notes |
| People | Id · Company id · Name · Title · Source of contact · Region · May we contact them (yes / ask / no) · Opted out (date) · Last contact |
| Messages | Id · To (person id) · Channel · Draft link · Drafted by / checked by · Owner's yes (date) · Sent (date) · Reply (one line) · Next |
| Deals | Id · Company id · What they want · Their tools · Stage · Blocker · Next step and date · Owner · Value `[owner]` |
| Customers | Id · Deal id · Start date · Review dates · What they achieved · Open issues · Verdict · Evidence link · Owner |
| Support | Id · Received · From · Kind · Clock that applies · Due by · Status · Owner · Ticket or reply link |
| Feedback | Id · Company id · What they said (verbatim) · Problem in their words · Area · Count · Product ticket · Answer |

Ids stay fixed. Keep every row. The one exception is erasing personal data when someone asks.

## Stages

Found → Drafted → Cleared → Sent → Answered → Meeting set → Meeting held → Trial proposed → Trial live →
Trial review → Won / Expand / Lost. Side exits: Poor fit, Never contact.

## Privacy rules

- Company-level rows by default.
- Add a named person only if they reached you first, or after legal confirms a lawful basis for public research in
  their region.
- Never store guessed emails, personal phone numbers, home addresses, sensitive data or a bought or scraped list.
- On an opt-out or deletion request: wipe the person's details that day. Keep only their company link, the date they opted out and
  the "Never contact" flag.
- Working files and repos never carry names, emails or phone numbers. Refer to people by role plus CRM id.
- Git history cannot be cleaned later, so keep personal data out of it from the start.

## Hygiene

- Every open row has a next step and a date.
- Nothing sits in "Drafted" or "Cleared" over a week without a reason.
- "Answered" rows get a meeting or a reason within two working days.
