# CSV export

## Brief

Users want a copy of their notes they can open in a spreadsheet. Notekeep should let a signed-in user download all their notes as one CSV file. Success: the user opens the file in a spreadsheet and sees every note, one per row. Out of scope: importing, other formats, attachments.

## Decisions

1. The export holds every note of the signed-in user, and only theirs.
2. Columns are `title`, `body`, `created_at`, in that order, after a header row; `created_at` is ISO 8601 in UTC.
3. Every field is wrapped in double quotes, and a double quote inside a field is doubled, so commas, quotes, and line breaks in a note survive.
4. A field that starts with `=`, `+`, `-`, or `@` gets a leading `'`, so a spreadsheet shows it as text instead of running it as a formula.
5. The file is named `notes-YYYY-MM-DD.csv`, with the UTC date of the export.
6. A user with no notes gets a file with the header row only.
7. Rows are oldest note first, and the file starts with a UTF-8 byte-order mark so spreadsheets read accented letters correctly.

## Design

A new function `toCsv(notes)` in `src/notes/csv.js` turns the list that `listNotes(userId)` in `src/notes/repo.js` returns into the CSV text, applying decisions 2, 3, 4, 6, and 7. `listNotes` already returns notes oldest first, with `createdAt` parsed from the ISO text in `db/schema.sql`.

A new route `GET /notes/export.csv` in `src/routes/notes.js`, behind `requireUser` like `GET /notes` (ADR 0001), calls `listNotes(req.user.id)` and `toCsv`, and answers with `Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename="notes-YYYY-MM-DD.csv"`.

The notes list page, `src/views/notes-list.html`, gets an "Export as CSV" link to that route.

## Acceptance checks

1. A user with notes A and B downloads a file with the header row and exactly two rows, A and B; a note of another user never appears.
2. After the byte-order mark, the header row is `"title","body","created_at"`, and a note created at 09:30 UTC on 1 March 2026 has `"2026-03-01T09:30:00.000Z"` in the third column.
3. A note whose body is `He said "hi", then left` followed by a line break and `Bye` reads back, when the output of `toCsv` is parsed as CSV, as exactly that body.
4. Notes titled `=SUM(A1:A2)`, `+1`, `-1`, and `@A1` appear in the file as `"'=SUM(A1:A2)"`, `"'+1"`, `"'-1"`, and `"'@A1"`; a note whose body is `=1+1` has `"'=1+1"` in the body column; a title `Total = 3` stays as it is.
5. An export on 5 March 2026 (UTC) downloads as `notes-2026-03-05.csv`.
6. `toCsv([])` returns only the byte-order mark and the header row.
7. `GET /notes/export.csv` with no one signed in answers 401.
8. The output of `toCsv`, decoded as UTF-8, reads back a note titled `Café` as `Café`, and lists the notes in the order given (oldest first, as `listNotes` returns them).
9. `GET /notes/export.csv` answers with `Content-Type: text/csv; charset=utf-8`, and the notes list page has an "Export as CSV" link to it.

## Slices

### Slice 1: CSV text

`toCsv` in `src/notes/csv.js`, with unit tests.
Checks: 2, 3, 4, 6, 8.
Depends on: nothing.

### Slice 2: download

The route and the link on the notes list page.
Checks: 1, 5, 7, 9.
Depends on: slice 1.
