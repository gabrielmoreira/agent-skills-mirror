---
name: invigilation-rota
description: Draws up an exam-day invigilation rota (input.json with staff and exams of {exam, start, candidates}) and writes invigilation-rota.csv and duty-count.json. Use when asked to assign invigilators or proctors to exams or to count each teacher's invigilation duties.
---

# Invigilation rota

Staff every exam in `input.json`. Write exactly two files beside it, `invigilation-rota.csv` and `duty-count.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Invigilators needed** = one for every started 30 candidates: candidates ÷ 30, and any remainder adds one more.
   - 12 → 1, 30 → 1, 31 → 2, 45 → 2, 60 → 2, 61 → 3, 90 → 3.
2. **Exam order:** by start time, earliest first. Exams with the same start go in ascending ASCII order of exam name (not input order, not by size).
3. **Rota:** take teachers from the `staff` list in order. The rota **carries on** from the next teacher after each exam (it does not restart for each exam) and wraps back to the top of the list when it reaches the end.

## Output

`invigilation-rota.csv` has the header `exam,start,invigilator` and one row per invigilator per exam, in the order they were assigned.

`duty-count.json` is a JSON array with one object `{"name": …, "duties": …}` for **every** teacher, in `staff` list order, including teachers with 0 duties.

Example: staff Rosa, Femi, Tariq; Physics 09:00 (20), Biology 09:00 (45), History 14:00 (61) → Biology: Rosa, Femi; Physics: Tariq; History: Rosa, Femi, Tariq.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Write the number needed beside each exam.
2. Put the exams in order (start time, then name).
3. Keep a pointer into the staff list; for each exam hand out the needed number of teachers from the pointer, wrapping round.
4. Count each teacher's rows.
