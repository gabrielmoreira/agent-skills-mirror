# Payment reminders

## Brief

Studios chase late payments by hand, and some forget. Ledgerly should email customers about overdue invoices so studios get paid without chasing. Success: overdue invoices get reminders with no action from the studio. Out of scope: SMS, late fees, reminders before the due date.

## Decisions

1. Reminders go to the customer's email on file.
2. The first reminder is sent 3 days after the due date.
3. A second reminder is sent 14 days after the due date. No more after that.
4. A customer who opted out of reminders gets none.
5. Each reminder is sent at most once per invoice, even if the job runs twice.
6. Only `open` invoices get reminders; paid or void invoices never do.

## Assumptions

- A. The reminder email has a fixed English text; studios can't edit it yet.

## Design

A new nightly job, `sendReminders`, registered in `src/jobs/index.js` (ADR 0001). Each night it selects overdue invoices, works out which reminder each one is due for, and sends it with `sendMail`.

### Behavior

- The first reminder goes out 7 days after the due date, the second 14 days after it.
- Customers get an opt-out link in every reminder; clicking it sets `customers.reminders_opt_out` to true.

### Data

- `customers.reminders_opt_out BOOLEAN NOT NULL DEFAULT false`.
- `reminder_log (invoice_id, reminder_number, sent_at)`, unique on `(invoice_id, reminder_number)`. For each reminder the job inserts its row and sends the email in one transaction: when the row already exists it skips the reminder, which keeps decision 5, and when `sendMail` throws the transaction rolls back, so the next night tries again.

## Acceptance checks

1. An `open` invoice due on 1 March gets its first reminder on the night of 4 March.
2. The same invoice gets its second reminder on the night of 15 March, and no third one.
3. Running the job twice on the same night sends each reminder once.
4. Given a customer who opted out, the nightly job finishes without error.
5. A `paid` or `void` invoice past its due date gets no reminder.

## Slices

### Slice 1: first and second reminders

The nightly job sends both reminders and records each in `reminder_log`.
Checks: 1, 2, 3, 5.
Depends on: slice 3.

### Slice 2: opt-out

The opt-out link and the `reminders_opt_out` column; the job skips opted-out customers.
Checks: 4.
Depends on: slice 1.

### Slice 3: reminder log table

Migration that creates `reminder_log`.
Checks: none of its own; slice 1's check 3 covers it.
Depends on: nothing.
