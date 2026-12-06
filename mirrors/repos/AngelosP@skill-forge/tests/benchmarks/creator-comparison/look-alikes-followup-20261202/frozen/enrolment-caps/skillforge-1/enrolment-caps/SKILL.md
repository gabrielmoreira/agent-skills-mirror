---
name: enrolment-caps
description: "Use this skill when a user wants to allocate places on elective courses for a term: work out who is enrolled, waitlisted or blocked by a course-count limit, given course caps and timestamped student requests prioritised by year of study. Produces an enrolments CSV and a per-course fill summary from input.json. Not for timetabling or grading."
---

# Elective place allocation

Read `input.json` in the working folder and write `enrolments.csv` and `course-fill.json` beside it. Work by hand through the steps; no program can be run, so be careful and re-check.

## Input
- `maxCourses`: whole number (limit on *enrolled* places per student).
- `courses`: array of `{code, cap}`; cap is the number of places.
- `requests`: array of `{student, year, course, at}`; `year` is 1, 2 or 3; `at` is 24-hour `HH:MM`.
- IDs and codes are case-sensitive: compare exactly, never normalise case or whitespace.
- If `maxCourses` is 0, every counted request is `limit`. A cap of 0 means nobody is enrolled and everyone who gets past the limit check joins the waiting list.

## Steps
1. **Deduplicate.** For each (student, course) pair keep only the request with the earliest `at`; drop the others entirely (they appear nowhere in the output). Compare times as minutes = 60*HH + MM (zero-padded `HH:MM` also compares correctly as text).
2. **Sort** the kept requests into priority order, using these keys in order:
   1. year descending (3, then 2, then 1);
   2. `at` ascending;
   3. student ID ascending by plain ASCII/byte order (uppercase before lowercase, digits before letters; `"A10"` < `"A9"` since `'1'` < `'9'`).
   A student never has two requests at the same time, so this is a total order.
3. **Handle** each request in that order, keeping per student `held` (enrolled count, starting 0) and per course `enrolled` count and a waiting list (starting empty):
   - If `held >= maxCourses`: status `limit`, place empty. Nothing else changes (not added to any waiting list, even if the course is full).
   - Else if course `enrolled < cap`: status `enrolled`, place empty; `enrolled += 1`, `held += 1`.
   - Else: append to the course's waiting list; status `waitlisted`, place = new list length (1 for the first to join). `held` does not change; waiting-list places never count toward the limit.
   Waitlisted students are never promoted later.
   Record each result row as (course, student, status, place) in the order handled.
4. **Write `enrolments.csv`**: header line `course,student,status,place`, then one row per kept request. Group by course code in ascending ASCII order (all courses that have rows; courses with no requests have no rows). Within a course keep the handling order from step 3. `place` is the number for `waitlisted`, otherwise empty (the line ends with a trailing comma, e.g. `MTH101,s2,enrolled,`). No quoting is needed unless an ID contains a comma or quote (then CSV-quote it). Use `\n` line endings, with a final newline.
5. **Write `course-fill.json`**: JSON array with one object per course in the **same order as `courses` in input.json** (not sorted), each with exactly keys `course`, `enrolled`, `waitlisted` (counts of enrolled and waitlisted rows for that course; 0 and 0 if nobody asked). Numbers, not strings.
6. **Check**: row count equals the number of kept requests; per course enrolled <= cap; no student has more than `maxCourses` enrolled rows; waitlist places in each course run 1..n in handling order.

## Ambiguity
Do not ask questions. If a request names a course not in `courses`, still handle it by the rules only if it is listed; otherwise skip it and mention it in your reply. If `input.json` is missing or malformed, say so and write nothing.

## Example
maxCourses 2; courses A cap 1, B cap 1, C cap 1.
Requests: (s1, y1, A, 09:00), (s2, y3, A, 10:40), (s2, y3, B, 10:41), (s1, y1, A, 09:05), (s2, y3, C, 10:42).
- Drop s1's 09:05 request for A (duplicate).
- Order: s2 A, s2 B, s2 C (year 3), then s1 A.
- s2 A enrolled; s2 B enrolled; s2 C: held 2 = max, `limit`; s1 A: full, waitlisted place 1.

```
course,student,status,place
A,s2,enrolled,
A,s1,waitlisted,1
B,s2,enrolled,
C,s2,limit,
```
course-fill.json: `[{"course":"A","enrolled":1,"waitlisted":1},{"course":"B","enrolled":1,"waitlisted":0},{"course":"C","enrolled":0,"waitlisted":0}]`
