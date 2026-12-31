# One-page spec

For one developer and a founder. If it does not fit on one page, the piece is too big: cut it in two.

Use the full `spec-template.md` when the change touches money, permissions, personal data or a data migration.

```
<Feature> · <date> · decided by <you>

Why now:      <one line: who has the problem and how you know>
They can:     <one sentence a user would say, "I can ...">
Works when:   1. <test you can click through yourself>
              2. <test>
              3. <what they see when it goes wrong>
Not now:      <what you leave out on purpose>
Touches:      <screens, data, outside services>
Must not break: <one or two things>
Time box:     <days>. Not done by then: ship the smaller half, which is <...>
Undo:         <how to switch it off>
Open question: <one, with your suggested answer>
```

## Rules

- Three tests at most. You run them yourself on the live product. That is the acceptance.
- Say what it does, not how to code it. The developer picks how.
- Every number is yours or marked "guess".
- Talk it through for ten minutes before the build starts. Write the answers into the page.

## Example (invented)

```
Export to CSV · 4 May · decided by you

Why now:      Three of nine paying customers asked for it in April (tickets 12, 19 and 23)
They can:     "I can download my bookings for a month and open them in a spreadsheet."
Works when:   1. Pick April, press Export, the file opens with one row for each booking
              2. A month with no bookings gives a file with the headings only
              3. If it fails, the page says so and offers to try again
Not now:      PDF, scheduled exports, choosing columns
Touches:      Bookings page. Reads bookings, changes nothing
Must not break: A customer sees only their own bookings
Time box:     2 days. Not done by then: ship the current month only
Undo:         Hide the button
Open question: Dates as 2026-05-04 or 4 May? Suggested: 2026-05-04, spreadsheets sort it
```
