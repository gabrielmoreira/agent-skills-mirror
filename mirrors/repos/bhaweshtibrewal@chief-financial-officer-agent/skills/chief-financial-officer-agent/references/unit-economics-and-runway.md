# Unit economics and runway

Founders ask these four numbers most. Label each one measured, planning or worst case, the same as every other figure.

## Definitions

| Number | Formula | Notes |
|---|---|---|
| Cost per active account | variable cost of the month / active accounts | Variable cost = hosting, database, email, jobs, storage, model calls. Not salaries |
| Gross margin per plan | (plan revenue - variable cost of that plan's accounts) / plan revenue | Measure the cost per plan from usage if you can. Otherwise say planning |
| Contribution after payment fees | revenue - variable cost - payment fees | Payment fees = percentage plus fixed fee per charge, from the provider page |
| Net burn | fixed costs + variable cost + payment fees - revenue | A negative net burn means the company makes money that month |
| Months of runway | cash / net burn | Round down. Say the date the cash runs out |

## Worked example (invented numbers)

Company A, one month, measured from bills unless marked.

- Active accounts: 1,000 (200 paying at $30 a month, 800 free).
- Variable cost: hosting $400, database $250, model calls $1,150, email $50. Total $1,850.
- Payment fees: 5 percent plus $0.50 per charge. 200 charges on $6,000 gives $300 + $100 = $400.
- Fixed costs: $9,000 (from the owner).
- Cash: $84,000 (bank balance, read on the 1st).

| Number | Working | Result |
|---|---|---|
| Revenue | 200 x $30 | $6,000 |
| Cost per active account | $1,850 / 1,000 | $1.85 |
| Paid plan cost per account | from usage: $620 / 200 | $3.10 |
| Free plan cost per account | ($1,850 - $620) / 800 | $1.54 |
| Gross margin, paid plan | ($30 - $3.10) / $30 | 89.7 percent |
| Gross margin, whole company | ($6,000 - $1,850) / $6,000 | 69.2 percent |
| Contribution after payment fees | $6,000 - $1,850 - $400 | $3,750 |
| Net burn | $9,000 + $1,850 + $400 - $6,000 | $5,250 |
| Months of runway | $84,000 / $5,250 | 16 months |

The free plan costs $1,230 a month. That is 23 percent of net burn. Raise it as a fact, not as a recommendation, unless
the owner asks for options.
