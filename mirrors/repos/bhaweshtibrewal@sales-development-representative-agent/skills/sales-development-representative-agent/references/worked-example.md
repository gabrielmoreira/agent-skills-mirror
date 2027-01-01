# Worked examples (invented)

## Example 1: four companies before lunch

Mira sells a tool that reads supplier invoices, alone, for 1,200 a year. She has four companies in mind and one morning. The table and
the posts are in `scripts/sample`:

```text
$ python3 scripts/job_signals.py scripts/sample/companies.csv --say "by hand" --say "spreadsheet"
Harbour Bikes: 1 post read, 1 sentence
  QUOTE     "You will copy each supplier invoice by hand from the PDF into our ledger, about 60 a week."
            "harbour-bikes", no date, harbour-bikes.txt
Nordlicht Labs: 1 post read, 0 sentences
Tally & Sons: 1 post read, 1 sentence
  QUOTE     "You keep the orders of 30 shops in one spreadsheet and send it to the warehouse every evening."
            "tally-and-sons", no date, tally-and-sons.txt
NOT READ  Pine Street Clinic: no job page

3 companies and 3 posts read, 2 with a quote: Harbour Bikes, Tally & Sons. 1 not read.
```

| Company | Decision |
|---|---|
| Harbour Bikes | Write today. The task, the number and the hiring are all there. Mail 1 in `quote-to-mail.md` |
| Tally & Sons | A real problem, but orders and not invoices. Mira does not sell that. Close |
| Nordlicht Labs | No sentence. The post says that results go straight into the system. Close |
| Pine Street Clinic | Not read, so nothing is known. Five minutes on their own page, then decide |

One mail, not four. How long may she look? 1,200 a year x 1 in 100 (a rule of thumb until she has her own number) = 12. An hour of hers is
worth 60, so 12 minutes for each company.

## Example 2: a scored batch, from research to replies

Company A sells software that matches supplier invoices to purchase orders. ICP: finance teams at manufacturers with
100 to 1,000 staff in regions Company A serves. Cut-off: 8 of 12, problem evidence at 2.

### Research and scores

| Account | Problem | Workflow | Size | Region | Trigger | Role | Total | Result |
|---|---|---|---|---|---|---|---|---|
| Company B | 2 | 2 | 2 | 2 | 1 | 1 | 10 | Draft |
| Company C | 1 | 2 | 2 | 2 | 2 | 1 | 10 | Close: problem below 2 |
| Company D | 2 | 1 | 1 | 1 | 2 | 1 | 8 | Hold: new region, sent to legal |

Company B evidence: a public job post from last month says "invoices arrive as PDFs and are keyed in by hand".

### First message to Company B (67 words)

> Subject: invoice matching at Company B
>
> Hi <first name>,
>
> Your job post for an accounts payable clerk says invoices arrive as PDFs and are keyed in by hand.
>
> We help finance teams spend month end on the few invoices that do not match, instead of retyping all of them.
>
> Would a 20-minute call next week be useful? <booking link>
>
> If this is not relevant, say so and I will not write again.
>
> <sender first name>, Company A

### Follow-ups

Day 4: how it works in one line (it reads the PDF and matches it to the purchase order). Day 11: one public figure on
keying errors with its source, plus the simplest next step.
No reply after day 11: parked.

### Replies in the same batch

| Account | Reply | Class | Next action |
|---|---|---|---|
| Company E | "Can you show this on Thursday?" | Interested | Handed to the account executive the same day |
| Company F | "After our audit in May." | Not now | Reminder set for 1 May |
| Company G | "Please remove me." | Stop | Row closed, address on the do-not-contact list |

### Cold copy craft on one invented account

The invented prospect has published two expansion announcements in three years, so the track record reads
"occasional" and the opening speaks to doing it well every time.

- Block 1: their second site opened last quarter (linked, dated).
- Block 2: companies opening a second site often run two booking systems for a while (sourced).
- Block 3: who we are, with our company name for the first time.
- Block 4: "Worth a 15-minute look next week?"
- No PS in email one. The public figure on second-site setup time waits for the second message.

Slow reveal over four touches (cap set by the owner): an outcome hook, how it works in one line, an unnamed proof
story, then the simplest next step with a graceful way out. No touch repeats another.
