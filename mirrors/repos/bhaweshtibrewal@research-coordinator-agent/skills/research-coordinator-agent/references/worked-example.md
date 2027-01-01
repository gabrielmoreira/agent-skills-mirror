# Worked example 1: a report before a decision

Invented report, invented tools. The files are in `scripts/sample-report/`, so you can run it.

Mara has a small pottery studio with about 80 bookings a month. An AI wrote her a report: take Slotly, it is free. She asks: "Can I
trust this?"

```text
$ python3 scripts/page_says.py scripts/sample-report/report.md --pages scripts/sample-report/pages
OTHER NUMBER
  claim  Slotly is free for up to 100 bookings a month.
  page   Slotly pricing. The free plan covers up to 50 bookings a month and one calendar. > The Studio plan costs 12 euros a month and has no limit on bookings.
NOT THERE
  claim  Calendra says it "never charges for cancelled bookings".
FAR APART
  claim  Bookwell has 1.2 million users in 40 countries.
LIMIT
  claim  Bookwell stores all data in the EU.
  page   Bookwell stores booking data in the EU. > Support tickets and backups are stored in the United States.
  why    the claim says "all", the page does not say it here
5 claims, 4 pages: 1 other number, 1 not there, 1 far apart, 1 limit, 1 there. 1 sentence(s) with a number but no link were not checked.
```

Shortened. All four links work, so a check of the links alone finds nothing.

| List | Claim | The page |
|---|---|---|
| Use | Slotly takes 1.5% of each payment | "We take 1.5% of each payment made through Slotly." |
| Use with a correction | Slotly's free plan | 50 bookings, not 100. Mara needs the plan for 12 euros a month |
| Use with a correction | Bookwell and the EU | Bookings yes. Tickets and backups are in the United States |
| Do not use | Calendra never charges for cancelled bookings | It charges when a guest cancels later than a day before |
| Do not use | Bookwell in 40 countries | 1,200,000 users is there. The 40 are newsletter readers |
| Not checked | The market grows by 14% a year | No source given |

What no longer stands: "take Slotly, it is free". At 80 bookings it costs 12 euros a month plus 1.5% of each payment. The Bookwell line
is half true: LIMIT names the word to look at, a person decides. A limit in other words still comes back as THERE.

# Worked example 2: three libraries times two attributes

Invented libraries, invented pages, invented numbers. Company A wants to pick an HTTP client library. The question:
"How do Library A, Library B and Library C handle retries? What licence does each use?"

## 1. Split

Six narrow questions in `questions.txt`, one per library and attribute:

```
Does Library A retry failed requests by default, and how many times?
What licence does Library A use?
Does Library B retry failed requests by default, and how many times?
What licence does Library B use?
Does Library C retry failed requests by default, and how many times?
What licence does Library C use?
```

`fanout.py briefs questions.txt --out briefs/ --cap 600` writes six briefs. None is flagged.

## 2. Two of the six briefs

```
READER BRIEF 1 of 6
Question: Does Library A retry failed requests by default, and how many times?
Scratch folder: scratch/reader-01 (write only here)
...
READER BRIEF 2 of 6
Question: What licence does Library A use?
Scratch folder: scratch/reader-02 (write only here)
```

## 3. Two capped answers

```
ANSWER:
Library A retries three times by default. It waits 2 seconds between tries.
SOURCES:
- https://docs.library-a.example/retries (retry defaults)
```

```
ANSWER:
Library A uses the Apache-2.0 licence.
SOURCES:
- https://code.library-a.example/LICENSE
```

`check-returns answers/ --cap 600` prints PASS for all six.

## 4. The merged ledger

`fanout.py merge answers/ --out ledger.csv`, then statuses filled after opening each page:

| id | claim | source | status | evidence |
|---|---|---|---|---|
| R01-01 | Library A retries three times by default | docs.library-a.example/retries | Verified | "max_retries defaults to 3" |
| R01-02 | It waits 2 seconds between tries | docs.library-a.example/retries | Wrong | page says backoff starts at 0.5 seconds |
| R02-01 | Library A uses the Apache-2.0 licence | code.library-a.example/LICENSE | Verified | licence file header |
| R03-01 | Library B does not retry by default | docs.library-b.example/client | Verified | "retries: 0" in the options table |
| R04-01 | Library B uses the MIT licence | code.library-b.example/LICENSE | Verified | licence file |
| R05-01 | Library C retries five times | blog.example/post | Unverified | a blog post, no primary page found |
| R06-01 | Library C uses the BSD-3-Clause licence | code.library-c.example/LICENSE | Verified | licence file |

`claim_ledger.py check ledger.csv` passes once R05-01 is not marked as evidence.

## Hand-back

- Answer: Library A retries three times, Library B does not retry by default, Library C is open. Licences: Apache-2.0,
  MIT and BSD-3-Clause.
- Open question: Library C's retry default (R05-01).
- Failed row: R01-02, with the reason.
