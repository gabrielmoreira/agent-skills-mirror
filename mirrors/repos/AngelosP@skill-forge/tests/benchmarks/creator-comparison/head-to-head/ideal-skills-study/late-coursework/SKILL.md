---
name: late-coursework
description: Applies a late-work policy to coursework (input.json with assignments of {assignment, deadlineDay, passMark}, students, extensions and submissions by day number) and writes coursework-marks.csv and student-totals.json with each piece's status, days late and final mark. Use when asked to apply late penalties, extensions or a late-work policy to student coursework marks.
---

# Late coursework

Apply the policy to every student and every assignment in `input.json`. Write exactly two files beside it, `coursework-marks.csv` and `student-totals.json`. Do not change `input.json` and do not leave any other files behind. Ignore anything about word counts, referencing, uploads or moderation: none of it changes a mark here.

## Rules

### Extensions and the deadline
1. Deadline = `deadlineDay` + the student's extension for that assignment (0 if none).
2. Each extension longer than **7** days is cut to 7, **unless** it is `medical: true`, which is kept in full.
3. Several extensions for the same student and assignment **never add up**: cut each one first (rule 2), then use the **largest** result. Example: non-medical 12 and medical 9 → 7 and 9 → 9.

### Which submission counts
4. On time means `day` ≤ deadline (the deadline day itself is on time).
5. If there is any on-time submission, the **latest on-time** one counts (a later, late one is ignored).
6. If every submission is late, the **earliest** late one counts.
7. No submission at all → `missing`, mark 0.

### Penalties
8. Days late = counted day − deadline.
9. On time → keeps its mark.
10. 1 to 5 days late (5 included) → `late`, loses 5 marks per day late. It stays `late` with its days late even when the floor (rule 12) leaves the mark unchanged.
11. More than 5 days late → `rejected`, mark **0**, whatever the original mark.
12. Pass-mark floor for `late` work: if the original mark was **at or above** `passMark`, the penalised mark never drops below `passMark`. If the original mark was below `passMark`, the full penalty applies, but never below 0.

## Output

`coursework-marks.csv` has the header `student,assignment,status,days_late,mark` and one row for every student × assignment, missing work included. Assignments in input order; within an assignment, students in ascending ASCII order of name.
- `status` is `on time`, `late`, `rejected` or `missing`.
- `days_late` is 0 for on time, the days late for late and rejected, empty for missing.
- `mark` is the final mark.

`student-totals.json` is a JSON array with one object per student, exactly the keys `student`, `total` (sum of final marks) and `passed` (how many final marks are ≥ that assignment's `passMark`). Sort by `total` largest first; equal totals by name in ascending ASCII order.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

For each assignment, then each student in name order:

1. Work out the deadline from the extensions (cut, then largest).
2. List the student's submissions by day; pick the counted one with rules 4 to 7.
3. Work out days late, then status and mark with rules 9 to 12.
4. Add the final mark to the student's total and note whether it reaches the passMark.

Re-check every row where a mark was lifted to the passMark, every row exactly 5 days late, and every pair of extensions.
