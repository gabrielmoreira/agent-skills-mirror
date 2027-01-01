# Worked example: ten things and one week

Invented people and numbers. A founder pastes a brain dump on Tuesday 10 March 2026. Nothing on it looks impossible.
She has about 4 hours a day for this work and only 2 on Wednesday. The rows are in `examples/tasks.csv` in the repo.

`python3 -I scripts/fits.py tasks.csv --hours 4 --busy 2026-03-11=2 --today 2026-03-10` prints:

```text
Your dated work: 7 items, 20h45. Free: 4 hours a working day from Tue 2026-03-10
BREAKS    Fri 2026-03-13: 16h15 due by then, 14h00 free. 2h15 too much
MOVE      Newsletter: 2h30, due 2026-03-13, breaks: annoys. Move or drop it today
TIGHT     then it fits, but if everything takes 1.5 times as long it breaks on Fri 2026-03-13: 20h38 for 14h00. Next to move: Slides for the meetup talk
TODAY 1   Reply to two trial customers 45 min
TODAY 2   Proposal for Company B 3h15
PLAN      Wed 2026-03-11: Proposal for Company B 45 min; Fix the export bug for Company C 1h15
PLAN      Thu 2026-03-12: Fix the export bug for Company C 3h45; Slides for the meetup talk 15 min
PLAN      Fri 2026-03-13: Slides for the meetup talk 3h45; VAT return 15 min
PLAN      Mon 2026-03-16: VAT return 2h45; Read the contract from Company D 1h15
NO DATE   Update the terms on the site: breaks law and has no day. Work without a day loses to work with one. Set it
STOP      Try the new note app: nothing breaks and nobody waits. Take it off the list
1 item(s) belong to somebody else and are not in the sum
```

## Check the sum by hand

Due by Friday: proposal 4h, export bug 5h, slides 4h, two replies 45 min, newsletter 2h30. That is 16h15. Free: 4 on
Tuesday, 2 on Wednesday, 4 on Thursday and 4 on Friday. That is 14h. No single item is the problem. The pile is.

## What she did on Tuesday morning

1. Newsletter: moved to next Tuesday. One line to nobody, because nobody waits for it.
2. Slides: TIGHT named them next. She asked the organiser the same day for a ten-minute slot instead of thirty, which
   takes an hour of slides and not four. That frees 3 hours, enough for one estimate to go wrong.
3. Terms on the site: she gave it a day, 18 March.
4. The note app: gone.

```text
DRAFT, not sent
Hi, I said a thirty-minute talk on the 13th. I want to do it well, so I would rather do ten minutes with one example.
Does that work for your programme? If you need the full slot filled, tell me today so you have time to ask somebody.
```
