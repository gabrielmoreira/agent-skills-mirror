# Worked examples (invented)

## Example 1: which post brought the orders?

Mira bakes cakes and works alone. Orders come through a form and through WhatsApp. She posts reels, hands out a flyer with a QR code
and paid 60 for an ad. She asks: "Should I pay for the ad again?" So far no order says where it came from.

**Links**, ten minutes. Each place gets its own link, made by `utm_matrix.py build`:

```text
base_url,source,medium,campaign,content
https://mirascakes.example/order,instagram,social,christmas,reel-3
https://mirascakes.example/order,instagram,paid_social,christmas,ad-1
https://mirascakes.example/order,flyer,qr,christmas,flyer-market
```

**The page.** `where-from.js` on the site, one line. From then on each order form has a field `wf_code`, and each chat begins like this:

```text
Hello, I would like a cake for 12 people

Ref: flyer-market
```

**Two weeks later** she counts the orders she received, not the taps:

| Code | Orders | Cost | Cost for one order |
|---|---|---|---|
| flyer-market | 7 | 21 | 3 |
| reel-3 | 4 | 0 | 0 |
| ad-1 | 2 | 60 | 30 |
| no code | 5 | | |

18 orders. What she hears: "The flyer brings an order for 3, the ad for 30. A cake leaves you 18, so the ad loses 12 on each order. Do
not pay for it again as it is. But 5 of 18 orders have no code: people who typed the address or deleted the line. Two orders are few:
one more would make the ad 20 each, still more than 18."

## Example 2: twelve ads and three pages

An invented company sells a booking tool to small gyms. It runs social video and banner ads to three landing routes.
Leads arrive by form and by a chat button. Every number below is invented.

**Conversion.** A lead is a form received in the form backend or a chat message received in the chat inbox. Button
taps are secondary.

**Asset codes.** The Paid Media Manager Agent sends 12 cells. Codes run from `p1-a1-v1-ban` to `p3-a2-v1-vid`.

**Routing table to matrix.** Three routes times 12 cells gives 36 matrix rows. `utm_matrix.py build` writes 36 links
and flags one row with a capital letter in the source. Fixed and re-run: 0 problems.

**Landing page.** The page reads the asset code and click id, sends both on page view and on submit and prefills the
chat with "Ref p2-a1-v1-vid".

**One week of leads.** 58 forms and 31 chat messages received. 55 forms matched by click id. 27 chat messages matched
by reference. 4 chat messages had no reference and were counted as "unknown". 3 forms came from staff tests and were
excluded.

**Hand-off.** Asset codes on every lead row go to the Revenue Operations Analyst Agent for the lead-quality ledger.
The matched counts per cell go to the Paid Media Manager Agent.
