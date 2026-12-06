---
name: enrolment-caps
description: "Use this skill when the user wants to allocate places on elective courses for a term: deciding who is enrolled, waitlisted or blocked by a per-student course limit, given course caps and timestamped student requests (year of study, request time), and producing enrolment and course-fill results. Not for timetabling or grading."
---

# Elective course place allocation

## Inputs
Read `input.json` in the working folder:
- `maxCourses`: whole number, the most enrolled places one student may hold.
- `courses`: array of `{code, cap}`.
- `requests`: array of `{student, year, course, at}`; `year` is 1, 2 or 3; `at` is 24-hour `HH:MM`.

IDs and codes are case-sensitive (compare exactly). A student always has one year and never has two requests at the same time. If the file is missing or unreadable, tell the user and stop. Do not ask questions otherwise; if something is odd, apply the rules below and mention it in the reply.

## Steps
1. **Deduplicate.** For each (student, course) pair keep only the request with the earliest `at`; drop the others entirely (they appear in no output). `HH:MM` strings of equal length compare correctly as text; or use minutes = 60*HH + MM.
2. **Sort** the kept requests by: year descending (3, 2, 1); then `at` ascending; then student ID ascending in ASCII order (uppercase before lowercase, digits before letters; compare character by character, a prefix comes first).
3. **Process in that order**, keeping per student `held` (enrolled count, starts 0) and per course `enrolled` count and a waiting list (both start empty):
   - If `held >= maxCourses`: status `limit`, place empty. Nothing else changes (not added to any waiting list, even if the course is full). If `maxCourses` is 0 or negative, every request is `limit`.
   - Else if course `enrolled < cap`: status `enrolled`, place empty; `enrolled += 1`, `held += 1`. (A cap of 0 or less means always full.)
   - Else: append to the course's waiting list; status `waitlisted`, place = new list length (1 for first). Waitlisting does NOT increase `held`.
   Waitlisted students are never promoted later.
4. **Write `enrolments.csv`** beside `input.json`: header `course,student,status,place`, one row per kept request. Group rows by course code in ascending ASCII order; within a course keep the processing order from step 3. Place is the number for `waitlisted`, otherwise empty (a trailing comma, e.g. `HIS210,s1,enrolled,`). Plain comma separation, no quoting unless a value contains a comma or quote; newline-terminated lines. If there are no rows, write just the header.
5. **Write `course-fill.json`** beside `input.json`: a JSON array with one object per course, in the order of `courses` in the input, with exactly the keys `course`, `enrolled`, `waitlisted` (integers: number of enrolled and of waitlisted rows for that course; 0 and 0 if nobody asked). Rows with status `limit` count in neither.
6. Re-read both files and check: row count equals number of kept requests; every course's enrolled <= cap; no student has more than `maxCourses` enrolled rows; waitlist places for each course run 1..n in processing order.

## Worked example
maxCourses 1; courses A cap 1, B cap 1.
Requests (student, year, course, at): (s2,1,A,09:00), (s1,1,A,09:30), (s1,1,B,09:05), (s3,3,A,10:40), (s1,1,A,08:00).
- s1's A requests: keep 08:00 only. Kept: s3 y3 A 10:40; s2 y1 A 09:00; s1 y1 A 08:00; s1 y1 B 09:05.
- Order: s3(y3), then year 1 by time: s1 A 08:00, s2 A 09:00, s1 B 09:05.
- s3 A: enrolled. s1 A: full, waitlisted 1. s2 A: waitlisted 2. s1 B: held 0 so enrolled.
CSV:
```
course,student,status,place
A,s3,enrolled,
A,s1,waitlisted,1
A,s2,waitlisted,2
B,s1,enrolled,
```
course-fill: A 1/2, B 1/0.
