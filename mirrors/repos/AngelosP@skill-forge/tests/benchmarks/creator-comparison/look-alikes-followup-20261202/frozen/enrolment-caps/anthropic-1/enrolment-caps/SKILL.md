---
name: enrolment-caps
description: Allocate capped elective-course places from an input.json of maxCourses, courses (code, cap) and requests (student, year, course, at), producing enrolments.csv and course-fill.json. Use whenever a task involves course enrolment, seat caps, waiting lists, year-of-study priority, per-student course limits, or files named input.json / enrolments.csv / course-fill.json, even if this skill is not named.
---

# Enrolment caps

You cannot run code, so you do the allocation by hand, carefully, as an explicit written worklist. Mistakes come from skipping steps in your head, so write each intermediate table into a scratch file (e.g. `scratch.md` beside input.json) and work from it. Delete nothing else; the only deliverables are `enrolments.csv` and `course-fill.json`, written next to input.json.

## Step 1: Read input.json
Note `maxCourses`, the `courses` list (keep its original order for step 6), and number every request 1..N in file order. Codes and student IDs are case-sensitive: `ab1` and `AB1` are different, so never normalise case or trim anything.

## Step 2: Drop repeat requests
For each (student, course) pair keep only the request with the earliest `at`; drop the others entirely (they appear nowhere in any output, and do not affect anything). Times are zero-padded HH:MM, so compare as hours*60+minutes. The same student can't have two requests at the same time, so there are no ties. A student asking for different courses keeps each of those requests.

## Step 3: Sort the surviving requests into handling order
Sort by, in this order:
1. year descending (3, then 2, then 1) — regardless of time;
2. `at` ascending (convert to minutes);
3. student ID ascending in plain ASCII/byte order (digits < uppercase < lowercase; `Z9` comes before `a1`; `S10` comes before `S2` because it is character-by-character comparison).

Write the sorted list as a numbered table: position, student, year, at, course. Re-check adjacent rows for order errors before continuing.

## Step 4: Process the sorted list top to bottom
Keep, in your scratch file, for each course: `enrolled count` and a `waitlist count`; and for each student: `enrolled count`. All start at 0. For each request in order:

1. If the student's enrolled count is already >= maxCourses → status `limit`, place empty. Change nothing else (no waitlist join, even if the course is full; if maxCourses is 0 everyone is `limit`).
2. Else if the course's enrolled count < its cap → status `enrolled`, place empty; add 1 to the course's enrolled count and to the student's enrolled count.
3. Else → status `waitlisted`; add 1 to the course's waitlist count and use the new value as `place` (first to join gets 1, next 2, ...). The student's enrolled count does not change: waiting-list entries never count toward maxCourses.

Nobody is ever promoted from a waiting list, and a `limit` row never changes any counts. Record each result next to its row in the scratch table. Cap 0 means every non-limit request is waitlisted.

## Step 5: Write enrolments.csv
Header line exactly `course,student,status,place`. One row per surviving request. Group by course, courses sorted by code in ascending ASCII order (uppercase before lowercase, digits before letters; compare character by character); inside a course keep the handling order from step 3 (not file order). Rows for `enrolled` and `limit` end with a trailing comma and an empty place, e.g. `HIS210,s1,enrolled,`. Waitlisted: `HIS210,s9,waitlisted,2`. If a value contained a comma or quote, CSV-quote it; otherwise write plainly. Use a newline after each line, no blank lines, no extra spaces. Include every course that has at least one row; courses with no requests have no rows.

## Step 6: Write course-fill.json
A JSON array with one object per entry in `courses`, in the same order as input.json (not sorted), each with exactly the keys `course`, `enrolled`, `waitlisted` (integers): the number of `enrolled` rows and the number of `waitlisted` rows for that course in your results. A course nobody requested gives 0 and 0. `limit` rows count toward neither. Example:

```json
[
  {"course": "HIS210", "enrolled": 2, "waitlisted": 1},
  {"course": "ART101", "enrolled": 0, "waitlisted": 0}
]
```

## Step 7: Verify before finishing
- Row count of the CSV equals the number of requests after step 2.
- Per course: enrolled <= cap, and waitlist places run 1..k with no gaps, in handling order.
- No student has more than maxCourses `enrolled` rows.
- Sum of enrolled+waitlisted+limit over everything equals the CSV row count.
- A `limit` row only occurs for a student who really had maxCourses enrolled rows earlier in the handling order.
Fix any discrepancy by redoing the affected steps, then finish with a brief summary of the files written.
