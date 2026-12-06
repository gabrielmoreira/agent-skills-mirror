---
name: enrolment-caps
description: Allocates places on capped elective courses from timestamped student requests (input.json with maxCourses, courses of {code, cap} and requests of {student, year, course, at}) and writes enrolments.csv and course-fill.json with enrolled, waitlisted and limit outcomes. Use when asked to allocate elective or course places, enrol students on capped courses, or build waiting lists from enrolment requests.
---

# Elective enrolment caps

Allocate the places from `input.json`. Write exactly two files beside it, `enrolments.csv` and `course-fill.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Repeats:** if a student asked for the same course more than once, keep only their **earliest** request for it. The later ones are dropped completely and appear nowhere.
2. **Priority order** for the requests that are left:
   - higher year first (3, then 2, then 1), **whatever the times**;
   - within a year, earlier `at` time first;
   - same year and exactly the same time: ascending ASCII order of student ID (`S1203` before `S4410`).
3. **Handle each request in that order:**
   - if the student already holds `maxCourses` **enrolled** places → status `limit`, nothing else changes (they do **not** join the waiting list, even if the course is full);
   - else if the course has fewer enrolled students than its `cap` → `enrolled`;
   - else → `waitlisted`, joining the end of that course's waiting list (place 1, 2, 3, … in the order they joined).
4. **Waiting-list places never count toward `maxCourses`.** Only enrolled places do.

## Output

`enrolments.csv` has the header `course,student,status,place` and one row per request that counts (dropped repeats get no row).
- `place` is the waiting-list number for `waitlisted` rows and empty for `enrolled` and `limit` rows (e.g. `HIS210,S1203,enrolled,`).
- Rows are grouped by course, courses in ascending ASCII order of code. Within one course, rows follow the priority order from rule 2.

`course-fill.json` is a JSON array with one object per course, in the order the courses appear in `input.json`, each with exactly the keys `course`, `enrolled` and `waitlisted` (counts). A course nobody asked for has 0 and 0.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Cross out every repeat request (same student, same course, not the earliest).
2. Write the remaining requests as one priority list: year 3 block, then year 2, then year 1; each block by time, ties by student ID.
3. Keep a tally per course (enrolled, waiting) and per student (enrolled places only).
4. Walk the list once, giving each request its status and place.
5. Regroup the rows by course code for `enrolments.csv`, keeping the priority order inside each course, and copy the course tallies into `course-fill.json` in input order.
