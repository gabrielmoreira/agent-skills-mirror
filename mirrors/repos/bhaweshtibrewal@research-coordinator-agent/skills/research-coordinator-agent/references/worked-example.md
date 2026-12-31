# Worked example: three libraries times two attributes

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
