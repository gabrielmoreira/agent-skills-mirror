# The cash calendar: write the plan, read the day

## Write `plan.csv`

```csv
kind,what,amount,every,from,to,customers,new,leave,fee,cost,paid_after
cash,bank balance,"18,400.00",once,2026-12-31,,,,,,,
out,my own pay,"2,200.00",month,2027-01-28,,,,,,,
out,income tax bill,"4,100.00",once,2027-01-31,,,,,,,
out,insurance,"1,150.00",year,2027-03-15,,,,,,,
in,client Company B,"1,500.00",month,2027-01-20,2027-04-20,,,,,,
plan,Pro plan,29,month,,,38,6,6%,5% + 0.50,2.10,next-15
```

Take the last twelve months of bank lines and ask of each: does it come back, on which day, how much? These are forgotten
most often:

- Tax: income tax, advance payments and the VAT or sales tax you collected. That money was never yours. Write it as `out`
  on the day it is due. The accountant gives the day and the sum.
- Once a year: insurance, domains, the accountant, software paid by the year, chamber or register fees.
- The end of a contract. An `in` line without a `to` day claims that a client stays for ever.
- Your own pay. A plan that works only while you live on nothing is not a plan. Write what you need.
- Refunds and chargebacks in the weeks after a launch.

## Fee and payout day: when a sale becomes money

Read on 31 December 2026 from each provider's own page. Put the fee in `fee` and the wait in `paid_after`.

| Provider | Fee for a card sale | Extra | When you get it | `paid_after` |
|---|---|---|---|---|
| [Paddle](https://www.paddle.com/pricing), sells in its own name and handles sales tax | 5% + 0.50 USD | Under 10 USD: ask them for a price | [Once a month, by the 15th](https://www.paddle.com/help/manage/get-paid/when-and-how-do-i-get-paid), from 100 USD | next-15 |
| [Polar](https://polar.sh/docs/merchant-of-record/fees), sells in its own name and handles sales tax | 5% + 0.50 USD on the Starter plan | 1.5% for cards from outside the US, 15 USD for each dispute | Payout fees extra, see their page | not confirmed |
| [Stripe](https://stripe.com/pricing), you sell and handle tax yourself | Depends on your country: open the page from there | Subscriptions, tax tools and disputes cost extra | [First payout 7 to 14 days after the first payment](https://docs.stripe.com/payouts). After that mostly 2 to 7 days | 14, later 7 |
| [Lemon Squeezy](https://docs.lemonsqueezy.com/help/getting-started/fees) | Closed to new sellers. It shuts down on 31 March 2027 | If you sell there today, move before that day | Held 13 days, then on the [14th and 28th](https://docs.lemonsqueezy.com/help/getting-started/getting-paid) | 14 |

Payout days can differ for a single account. Check yours before you plan with it.
On a price of 5, a fee of 5% + 0.50 takes 0.75: 15 percent. On 29 it takes 1.95: under 7 percent.

## Read the answer

1. **The day.** Not "about nine months". A day can be put in a calendar, with the day 90 days before it.
2. **The usual sum against the calendar.** Cash divided by this month's loss forgets the tax bill, the insurance and the
   client whose contract ends. The gap between the two is what you did not see.
3. **If one thing goes wrong.** The first line is your largest risk. Is it one client? Then a second client matters more
   than any saving.
4. **What one change buys.** Days, not money. Dropping a tool for 20 a month feels good and buys a week.
5. **New customers to never hit zero.** Compare with what you really get in a month, from the last three months.

## Decide before the day, with these three lines

> On [day 90 days before] I decide. If the balance is under [sum] or fewer than [number] customers came since [month], I
> [take a client project / stop the designer / raise the price for new customers]. I wrote this on [today] so that I do not
> argue with myself then.

> To a freelancer or a supplier: "I plan until [month]. I need to cut our hours to [number] from [day]. I would rather tell
> you eight weeks before than one."

> To a client whose contract ends: "Our work together ends on [day]. If you want to go on, I hold the days for you until
> [two weeks from now]. After that I offer them to somebody else."

These are plans on your own figures, not a promise and not tax advice. The accountant checks the tax lines.
