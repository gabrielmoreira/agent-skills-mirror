---
name: enrolment-caps
description: Allocate limited elective course places from an input.json of courses (code, cap), maxCourses and timestamped student requests, producing enrolments.csv and course-fill.json. Use whenever the task involves enrolment morning, course caps, waiting lists, priority by year of study then request time, or a per-student course limit, even if the files are named slightly differently. Works by hand-simulation, no code execution needed.
---

# Enrolment caps

You cannot run code, so you will simulate the process carefully by hand and write two files. Accuracy comes from working in explicit stages and writing intermediate tables in your reasoning. Do not skip the stages; most errors come from sorting mistakes or from forgetting that a student's earlier enrolments count toward the limit.

## Input
`input.json` in the working folder:
- `maxCourses`: integer limit on *enrolled* places per student.
- `courses`: array of `{code, cap}`.
- `requests`: array of `{student, year, course, at}`; `at` is `HH:MM` 24-hour.

Student IDs and course codes are case-sensitive: `s1` and `S1` are different students, `his210` and `HIS210` different courses. Never normalise them. Read the file in full before starting.

## Stage 1 - Drop repeat requests
Group requests by the pair (student, course). Keep only the one with the earliest `at`; discard the others entirely (they appear nowhere in the output). The same student asking for different courses is not a repeat. Compare times as minutes = HH*60 + MM (do not compare as text if hours might be unpadded). Request order in the file is not meaningful; use the time, not position.

## Stage 2 - Sort the surviving requests into priority order
Sort by, in this order:
1. Year descending (3, then 2, then 1) - always, regardless of time.
2. `at` ascending (earlier first) within the same year.
3. Student ID ascending in ASCII/byte order when year and time are equal. ASCII order means digits < uppercase letters < lowercase letters, and compare character by character; a shorter ID that is a prefix of a longer one goes first (e.g. `A10` comes before `A9`, because `1` < `9`). Do not use natural/numeric ordering.

Write the sorted list out as a numbered table (n, year, time, student, course) before continuing. With many requests, sort by building year-3 group, year-2 group, year-1 group separately, then order each by time.

## Stage 3 - Process one at a time
Keep a ledger:
- `enrolledCount[student]` (starts 0, counts enrolled places across all courses)
- per course: `enrolled` count and an ordered `waitlist`.

For each request in sorted order:
1. If `enrolledCount[student] >= maxCourses` -> status `limit`, place empty. Change nothing else: do not enrol, do not waitlist, even if the course is full. (If maxCourses is 0, every request is `limit`.)
2. Else if the course's `enrolled` < its `cap` -> status `enrolled`, place empty; increment the course's enrolled and the student's `enrolledCount`.
3. Else (course full) -> status `waitlisted`; append to the end of that course's waitlist; place = the new length of the waitlist (1 for the first to join, then 2, ...). A waitlisted request does NOT increase `enrolledCount`, so the student can still be enrolled on later requests. Waitlisted students are never promoted; nobody leaves a list, so places never change.

A cap of 0 means the course is always full. Record each request's result next to its row in the table as you go, and re-check the ledger counts every few rows.

## Stage 4 - Write `enrolments.csv` (beside input.json)
- Header exactly: `course,student,status,place`
- One row per surviving request (every status, including `limit`).
- Group by course, courses in ascending ASCII order of code (uppercase before lowercase, digits before letters). Within a course, keep the Stage 2/3 processing order (not file order, not alphabetical by student).
- `place` is the integer for `waitlisted` rows and empty for `enrolled` and `limit` rows (row ends with a trailing comma, e.g. `HIS210,s7,enrolled,`).
- No quotes needed unless a value contains a comma or quote. One row per line, newline after the last row. If there are no surviving requests, write only the header line.

## Stage 5 - Write `course-fill.json` (beside input.json)
A JSON array with one object per entry of `courses`, **in the same order as in input.json** (not sorted), each with exactly the keys `course`, `enrolled`, `waitlisted`: the final number of enrolled rows and of waitlisted rows for that course. `limit` rows count toward neither. A course with no requests gets 0 and 0. Counts are JSON numbers. Example:

```json
[
  {"course": "HIS210", "enrolled": 2, "waitlisted": 1},
  {"course": "CS101", "enrolled": 0, "waitlisted": 0}
]
```

## Final check
- Row count in CSV = number of requests after Stage 1.
- For each course: enrolled rows <= cap; waitlisted places run 1..k with no gaps, in processing order.
- No student has more than maxCourses `enrolled` rows.
- No `limit` row exists for a student who had fewer than maxCourses enrolled at that moment.
- Sum of enrolled + waitlisted + limit over all courses = CSV row count.
- course-fill.json order matches input.json `courses`; CSV course order is sorted by code.
