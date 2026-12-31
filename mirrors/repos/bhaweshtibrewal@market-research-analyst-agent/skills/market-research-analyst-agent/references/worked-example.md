# Worked example: should we serve dental clinics or vet clinics first?

Invented company, sources and numbers. Real reports quote real sentences with real links.

## Brief

Question: which segment should Acme Scheduling serve first? Asked by the founder. Feeds the next quarter's roadmap.
Needed by Friday.

Sub-questions: how many clinics of each kind in Country X; what competitors charge; where buyers ask for help.

## Findings (shortened)

| # | Finding | Source sentence | Fetched | Strength |
|---|---|---|---|---|
| F1 | 12,400 dental clinics in Country X | "There were 12,400 registered dental practices at year end." National health register page | 4 May | Strong (primary, official) |
| F2 | 6,100 vet clinics | "6,100 veterinary premises are licensed." Regulator annual report | 4 May | Strong |
| F3 | Competitor entry prices 25 to 60 per clinic per month | Five competitor pricing pages | 4 May | Strong (own pages) |
| F4 | "Most clinics will switch tools this year" | Vendor survey, 140 respondents, funded by a competitor | 4 May | Weak (vendor study, stated intent) |

## Quote check run

```text
$ python3 S/quote_check.py quotes.jsonl
FOUND      200  https://register.example/dental   There were 12,400 registered dental practices at
FOUND      200  https://regulator.example/report  6,100 veterinary premises are licensed.
BLOCKED    403  https://vendor.example/survey     Most clinics will switch tools this year
summary: BLOCKED 1, FOUND 2
```

F4 was then opened in a browser by hand and the sentence confirmed. It stays Weak.

## Market sizing (bottom-up, scenario)

| | Dental | Vet |
|---|---|---|
| Buyers in scope | 12,400 | 6,100 |
| Price per year (from F3: mid of 25 to 60 is 42.50 a month) | 510 | 510 |
| Share at 1 / 3 / 5 percent | 63,240 / 189,720 / 316,200 | 31,110 / 93,330 / 155,550 |

## Demand check

| Candidate | Questions (90 days) | Competitors | Entry price range | Reachability |
|---|---|---|---|---|
| Dental | 210 | 9 | 25 to 60 | Two national associations with public member directories |
| Vet | 95 | 3 | 30 to 45 | One association, directory behind a login |

## Five-line answer

1. Dental has twice the clinics (F1, F2).
2. Dental has more competitors but also more open questions (demand check).
3. Prices overlap: 25 to 60 for dental, 30 to 45 for vet (demand check). The sizing uses one middle price for both.
4. The switching claim is a weak vendor study and is not used (F4).
5. Opinion: start with dental. The decision is the founder's.
