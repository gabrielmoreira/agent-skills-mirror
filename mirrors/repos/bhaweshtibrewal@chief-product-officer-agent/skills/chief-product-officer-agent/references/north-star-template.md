# North star template

Ranking question 2 ("does it raise the north star?") only works when the metric has a written definition. Fill this
with the owner. Keep it on one screen.

```text
North star: <name>
Definition: <one sentence a stranger could compute>
Counted unit: <what one count is, for example one invoice paid through the product>
Window: <per week, per month>
Exclusions: <test accounts, internal users, refunds, bots>
Source: <table or event, and the query owner>
What it is not: <the vanity number people confuse it with>
Leading inputs: <two or three metrics that move it, for example activation and week-4 retention>
Owner: <named person>     Agreed: <date>
```

Example (fictional, an invoicing tool):

```text
North star: invoices paid through the product per week
Definition: count of invoices whose status became paid in the week, from accounts older than 7 days
Counted unit: one paid invoice
Window: Monday to Sunday, UTC
Exclusions: internal and test accounts, invoices refunded within 14 days
Source: billing events table, owned by the product analyst
What it is not: invoices created or sent
Leading inputs: share of new accounts that send a first invoice in 3 days; week-4 retention
Owner: the founder     Agreed: 2026-02-03
```
