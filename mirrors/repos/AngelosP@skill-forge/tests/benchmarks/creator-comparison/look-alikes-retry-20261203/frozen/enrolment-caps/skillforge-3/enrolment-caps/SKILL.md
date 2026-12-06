---
name: enrolment-caps
description: "Use this skill when a user wants to allocate places on elective courses with capacity caps: enrol students, build waiting lists, apply a per-student course limit, and prioritise by year of study and request time on enrolment morning. Typical cues: input.json with maxCourses, courses and requests; enrolments.csv; course-fill.json. Not for timetabling or grading."
---

# Elective course allocation

## Inputs
Read `input.json` in the working folder:
- `maxCourses`: whole number, max enrolled places per student.
- `courses`: array of `{code, cap}`.
- `requests`: array of `{student, year, course, at}`; `at` is 24-hour `HH:MM`.

IDs and codes are case-sensitive (`a1` ≠ `A1`). Compare exactly. You cannot run code: work by hand, carefully, writing intermediate tables in your reasoning.

## Steps
1. **Dedupe.** For each (student, course) pair keep only the request with the earliest `at`; drop the others entirely (they appear nowhere in output). Times are never equal for one student.
2. **Sort** the kept requests by:
   1. year descending (3, then 2, then 1);
   2. `at` ascending, compared as minutes = 60*HH + MM (equivalently, zero-padded string order);
   3. student ID ascending in plain ASCII/byte order (uppercase before lowercase, digits before letters, shorter prefix first; `"S10"` < `"S2"`).
3. **Handle each request in that order.** Keep per student `held` (enrolled count) and per course `enrolled` count and a waiting list.
   - If `held >= maxCourses` → status `limit`, place empty. Do NOT join the waiting list, even if the course is full. (If maxCourses is 0, everything is `limit`.)
   - Else if course `enrolled < cap` → `enrolled`; increment both counters. (A cap of 0 is always full.)
   - Else → append to the course's waiting list; status `waitlisted`, place = list length after appending (1, 2, …).
   - Waitlisted places never count toward `held`; waitlisted students are never promoted later.
4. **Write `enrolments.csv`** beside `input.json`: header `course,student,status,place`, one row per kept request. Group by course in ascending ASCII order of code; within a course, rows keep the handling (sorted) order from step 2. `place` is a number only for `waitlisted`, else empty (row ends with a trailing comma, e.g. `HIS210,s1,enrolled,`). Use `\n` line endings, no quoting unless a value contains a comma or quote. If there are no kept requests, write only the header.
5. **Write `course-fill.json`** beside `input.json`: a JSON array, one object per course in the order of `courses` in input.json, keys exactly `course`, `enrolled`, `waitlisted` (counts of students with those statuses on that course; `limit` rows count in neither). Untouched course → 0 and 0.
6. Re-check: row count = number of kept requests; enrolled per course ≤ cap; each student's enrolled rows ≤ maxCourses; waitlist places on each course run 1..n in handling order.

## Edge cases
- Request for a course not in `courses`: not expected; skip it and mention it in your reply.
- Missing `input.json` or malformed fields: stop and tell the user; don't guess.
- Empty requests: header-only CSV, and every course gets 0 and 0.

## Example
maxCourses 2; courses A cap 1, B cap 1.
Requests: (s1, y1, A, 09:00), (s2, y3, A, 10:40), (s1, y1, A, 09:30), (s3, y1, A, 09:00).
Dedupe drops s1's 09:30 A. Order: s2 (y3), then s1 and s3 (both y1, 09:00; s1 < s3).
s2 → A enrolled; s1 → A waitlisted 1; s3 → A waitlisted 2.
```
course,student,status,place
A,s2,enrolled,
A,s1,waitlisted,1
A,s3,waitlisted,2
```
course-fill.json: `[{"course":"A","enrolled":1,"waitlisted":2},{"course":"B","enrolled":0,"waitlisted":0}]`
