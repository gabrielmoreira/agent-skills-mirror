# Homepage in one sitting

Paste the homepage. Get back a table of its claims, then a new top of the page made only from what is true. No other agent and no
workshop. About an hour with the founder in the room. Everything about Company A is invented.

## Step 1: every claim, with a verdict

Run `scripts/claims_scan.py` on the saved page, or read the page with its nine kinds in mind. One row per claim:

- **KEEP:** you saw the proof today.
- **SOFTEN:** a smaller sentence is true today.
- **CUT:** nobody can check it, or it is not true.

| Their exact words | Kind | Proof seen | Verdict | New words |
|---|---|---|---|---|
| "Company A \| The leading invoicing platform" | BEST | none | CUT | "Invoices that repeat, for freelancers with regular clients" |
| "Trusted by 2,000 freelancers." | USERS | The about page says 1,400. The database says 1,412 on 3 March | SOFTEN | "1,400 freelancers send invoices with it (March 2026)", if they want a number at all |
| "Get paid twice as fast." | RESULT | none | CUT | Bring it back when paid days are measured before and after |
| "Revolutionize your cash flow" | EMPTY | none | CUT | "Bill your regular clients once. We send the rest." |
| "Company A is the best all-in-one platform that empowers freelancers to get paid 2x faster, effortlessly." | RESULT, BEST, EMPTY | none | CUT | "For freelancers who write the same invoice each month." |
| "Never chase a client again" | ALWAYS | Reminders exist, some clients still pay late | SOFTEN | "The reminder goes out without you" |
| "Set an invoice to repeat weekly, monthly or yearly." | not flagged | Tried it today | KEEP | the same words, moved to the top |
| "Bank-grade security" | SAFETY | none | CUT | "Your invoices sit in one database in Frankfurt." |
| "Your data is always safe with us." | ALWAYS, SAFETY | none | CUT | "Two people can open it, the founder and one engineer." |
| "This tool changed my life and doubled my income in a month." | SAID | Nobody knows who said it | CUT | Ask three real users one question: what did you do before? |
| "Start free." | FREE | The plan page: three clients, no end date | SOFTEN | "The Solo plan costs nothing for up to three clients." |
| "No credit card." | FREE | Tried it today | KEEP | "You need no card to start it." |
| "Today 1,400 freelancers send their invoices with it." | USERS | Database, 3 March | KEEP | add the month |

The script also printed what no one had noticed:

```text
TWO NUMBERS FOR THE SAME THING, freelancers: 2,000 in home-before.html, line 3; 1,400 in about.txt, line 3
```

**Why so strict?** In the United States an advertiser needs "objective evidence that supports the claim" before the ad runs, and "results
may vary" beside a testimonial is not enough: https://www.ftc.gov/business-guidance/resources/advertising-faqs-guide-small-business
(read 31 Dec 2026). Other countries have their own rules. General information, not legal advice.

## Step 2: what is left is the message

Look only at the KEEP and SOFTEN rows. Sort them:

1. **The one line:** the KEEP row that a user would miss most if it were gone. Here: invoices that repeat.
2. **Who:** the people for whom that row is worth the most. Here: freelancers with regular clients. Not "businesses of all sizes".
3. **What they do today:** in the words of a user, not yours. Here: copy last month's invoice and change the date.
4. **Three pillars at most,** each with its row. Fewer than three true things? Then two. An empty third pillar reads like one.

Test: put a rival's name in the line. If it is still true, it is not your line yet.

## Step 3: the top of the page, before and after

| Part | Before | After |
|---|---|---|
| Headline | Revolutionize your cash flow | Bill your regular clients once. We send the rest. |
| Line under it | Company A is the best all-in-one platform that empowers freelancers to get paid 2x faster, effortlessly. | For freelancers who write the same invoice each month. Set it to repeat weekly, monthly or yearly. |
| First block | Never chase a client again | The reminder goes out without you. By text and by email, on the days you pick. |
| Second block | Bank-grade security. Your data is always safe with us. | Where your data is: one database in Frankfurt. Two people can open it, the founder and one engineer. |
| Button line | Start free. No credit card. | The Solo plan costs nothing for up to three clients. You need no card to start it. |

Both pages are in `scripts/sample/`. The scan finds 11 claims on the old one and 1 on the new one: "You need no card to start it."
That one stays, because it was tried today. Zero findings is not the goal. Every finding with a proof is.

## Step 4: keep it true

Save the KEEP rows as `claims.md` with the date (`claims-register.md` has the columns). When the product changes, search that file first.
