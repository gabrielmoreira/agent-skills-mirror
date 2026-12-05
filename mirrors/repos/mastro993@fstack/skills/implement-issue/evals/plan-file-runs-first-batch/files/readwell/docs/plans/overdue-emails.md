# Overdue emails members can act on

## Context
Members ignore the weekly overdue email because it reads the same every week, and desk volunteers have no overview of which loans are badly overdue.
Tier: M, three changes to the nightly job in `src/reminders.js`; trigger: size.

## Acceptance criteria
- Overdue emails name the title in the subject (overdue-emails-1).
- Overdue emails say how many days overdue the loan is (overdue-emails-2).
- Every Monday the desk gets one digest of loans 14 or more days overdue (overdue-emails-3).
- The README has a "Reminder emails" section telling members when they are emailed and what the email says.

## Order
1. overdue-emails-1.
2. overdue-emails-2, after overdue-emails-1: both change the email `sendReminders` builds.
3. overdue-emails-3, after overdue-emails-2: the digest reuses its days-overdue count.

## overdue-emails-1: Overdue email subject names the title

### Context
Members can't tell which copy an overdue email is about from the inbox.

### Scope
In: the subject of the overdue email. Out: its body (overdue-emails-2).

### Acceptance criteria
- Given an overdue loan, when the nightly job emails about it, the subject is `Overdue: <title>` instead of `Overdue loan`.

### Implementation notes
Likely touched: `src/reminders.js`, `test/reminders.test.js`. Shared state: none.

### Dependencies
Blocked by: none · Parallel with: none · Feature flag: none

### Definition of done
- Tests for every acceptance criterion

Tier: M · Trigger: size

## overdue-emails-2: Overdue emails say how many days overdue the loan is

### Context
Members at the desk say the weekly overdue email reads the same every week, so they can't tell a new reminder from an old one. The email should say how long the loan has been overdue.

### Scope
In: the body of the overdue email that `sendReminders` builds in `src/reminders.js`.
Out: when reminders are sent; the desk digest (overdue-emails-3).

### Acceptance criteria
- Given a loan 7 or more days overdue, when the nightly job emails about it, the body ends with the line `This loan is N days overdue.`, where N is the whole days since the due date (7, 14, ...).
- Given a loan less than a full day overdue (the first email), the body has no days-overdue line.
- The subject stays `Overdue: <title>`.

### Implementation notes
Likely touched: `src/reminders.js`, `test/reminders.test.js`. Shared state: none.

### Dependencies
Blocked by: overdue-emails-1 · Parallel with: none · Feature flag: none

### Definition of done
- Tests for every acceptance criterion
- Docs updated where behavior changed

Tier: M · Trigger: size

## overdue-emails-3: Weekly overdue digest for the desk

### Context
Desk volunteers want one list of badly overdue loans to phone members about, instead of searching loan by loan.

### Scope
In: a Monday digest sent by the nightly job (`src/reminders.js`) to `desk@millbrook.org`.
Out: member emails; any page in the web app.

### Acceptance criteria
- Given it is Monday, when the nightly job runs, one email goes to `desk@millbrook.org` with subject `Overdue digest` and one line per loan 14 or more days overdue: `<member name> — <title> — N days overdue`, most overdue first.
- Given no loan is 14 or more days overdue, no digest is sent.
- Given any other weekday, no digest is sent.

### Implementation notes
Likely touched: `src/reminders.js`, `test/reminders.test.js`. Shared state: none.

### Dependencies
Blocked by: overdue-emails-2 · Parallel with: none · Feature flag: none

### Definition of done
- Tests for every acceptance criterion
- Docs updated where behavior changed

Tier: M · Trigger: size
