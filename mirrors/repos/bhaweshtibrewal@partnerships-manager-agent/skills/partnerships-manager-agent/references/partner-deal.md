# The first partner deal: what others pay, your sum and the words

Read on 31 December 2026, each on the company's own page. Rates move: open the page again before you quote one.

## What known programmes pay

| Programme | The partner gets | For how long | The click counts | More from the page |
|---|---|---|---|---|
| [HubSpot affiliates](https://www.hubspot.com/partners/affiliates) | 30% | up to 12 months | 180 days | $10 before a payout |
| [HubSpot solutions partners](https://www.hubspot.com/partners/solutions) | 20% | 3 years | not a link: deals they bring | the partner pays from $400 a month, or spends as much on the software |
| [Kit](https://kit.com/affiliate) | 50% | first 12 months | 90 days | pays after 31 days, so refunds are out. 10 paying customers in a year add 10% for as long as they stay |
| [beehiiv](https://www.beehiiv.com/partners) | 50% to 60% by level | 12 months | 60 days | no ads on the brand name in Google or Bing. Own link does not count |
| [Framer](https://www.framer.com/partners/) | up to 50% | 12 months | not stated | |
| [ActiveCampaign](https://www.activecampaign.com/partner/affiliate) | 20% to 30% | up to 12 months | not stated | |
| [DigitalOcean](https://www.digitalocean.com/affiliates) | 10% of the spend | 12 months | not stated | |
| [Text (LiveChat)](https://www.text.com/partners/) | up to 22%, or up to 25% off when the partner bills | as long as the customer stays | not stated | $50 before a payout |
| [CookieYes](https://www.cookieyes.com/partners/) | 30%, or licences at up to 50% off for agencies | "recurring", no end stated | not stated | |
| [Shopify affiliates](https://www.shopify.com/affiliates) | up to $150 once, by country | once | 30 days | only full-price plans |
| [Semrush](https://www.semrush.com/lp/affiliate-program/en/) | $50 to $300 a sale by product, $10 a trial | once | 120 days | no ads on the brand name. Locked 27 days after the month ends |
| [Notion](https://www.notion.com/affiliates) | up to $50 a sign-up and 20% | first year | 180 days | taken back on a refund in the first 2 months. Closed to new affiliates that day |

What this says, counted in the twelve rows: eight pay a share with an end, and seven of those stop after the first year. The other
runs 3 years. Two run as long as the customer stays, or name no end. So "20% for life" is a richer promise than most of these
companies make. These are large brands with much traffic. A small product may have to offer more, and the sum below says how much.

## Which deal for which partner

| They | Offer | Because |
|---|---|---|
| Write, teach or have a newsletter | A share for 12 months, by link or code | They send many, know nobody by name and need it simple |
| Advise clients one by one (agency, freelancer) | A share for 12 months, or a discount when they bill | They choose the tool, set it up and answer the first questions |
| Bill the client themselves | A discount of the price, no share on top | They carry the invoice, the support and the risk that the client does not pay |
| Sell another tool to the same buyer | No money: a link both ways and one joint use case | Money makes a small swap slow. Add it once customers came |

## Your sum, before you name a number

```text
python3 scripts/partner_deal.py --price 49 --margin 80% --churn 5% --commission 30% --months 12 \
  --setup 400 --monthly-cost 49 --customers 10 --own-cost 120
```

- **Margin:** price minus hosting, payment fees and your support time. A reseller discount above your margin loses money on
  every customer. That is the first check the script makes.
- **Leaving:** customers lost last month divided by customers at its start. Fewer than 100 customers: take a quarter, divide by 3.
- **Tracking tool:** [Rewardful](https://www.rewardful.com/pricing) starts at $49 a month (up to $7,500 a month from affiliates). For the
  first three partners you do not need one: give each their own promotion code. In
  [Stripe](https://docs.stripe.com/billing/subscriptions/coupons) a code can be limited to first orders, to a number of uses and to
  an end date. Count its uses once a month and pay by hand.

## The first message (draft)

```text
Subject: <their client type> and <your product>

Hi <name>,

you set up <their service> for <their client type>. After that, those clients still <the problem you solve>. <Product> does that
part: <one true sentence>.

I would like to try something small with you. You get <30>% of what each client you send pays in the first <12> months. I
do the set-up of the first two myself, with you watching. We look at the numbers on <date, 90 days on> and either of us can
stop that day.

Here is <product> with one of my own examples in it: <link>. Is there one client it would fit?

<your name>
```

## The terms on one page (a draft to discuss, not legal advice)

Put your numbers in. A lawyer reads it before a reseller deal, a deal in another country or any promise of a territory.

| Point | Words to start from | Why |
|---|---|---|
| What counts | "A new customer who uses your code and pays within <90> days. Existing customers and your own accounts do not count." | Kit gives 90 days. beehiiv and Notion refuse own accounts |
| The share | "<30>% of what the customer paid, without tax and refunds, for <12> months from the first payment." | Paid, not billed. You owe nothing on a bill nobody pays |
| When | "By the <15th> of each month, for payments older than <31> days, once <$50> is reached." | 31 days is what Kit waits, so refunds are out. $50 is what Text asks |
| Not allowed | "No ads on our name or a spelling near it. No emails to people who did not ask for them. No promise the product does not make." | beehiiv and Semrush forbid ads on the name: you would pay for people who were on their way to you |
| Saying it | "You tell people that you are paid, next to the recommendation." | The US regulator says that "affiliate link" alone may not be understood ([FTC](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)). Its example: "I get commissions for purchases made through links in this post." Other countries have their own rules |
| Data | "I tell you how many came and what is due, no names of customers." | Names are personal data. Sharing them needs a reason and a contract |
| Not promised | "No exclusive area, no minimum, no use of the other's logo without a yes in writing." | Each of these is hard to take back |
| The end | "Either side ends it with <30> days' notice. Shares for customers already sent run to the end of their <12> months." | Fair to them, and the sum stays the one you made |

Tax: in the United States payments of $2,000 or more in a year to a partner who is not a company employee are reported on
[Form 1099-NEC](https://www.irs.gov/instructions/i1099mec) (years after 2025. Payments by card or a payment network are reported by that
network). Elsewhere, and for a partner abroad, ask your accountant before the first payout.

## The 90 days

| Day | Look at | Do |
|---|---|---|
| 14 | Has the partner sent anybody? | No: write one line and ask what is in the way |
| 45 | One paying customer? | No: offer to join the next client call yourself |
| 90 | The stop point the script printed | Under it: end it kindly that day. Over it: ask what they would need to send twice as many |

The days are rules of thumb. The stop point is a quarter of what you expected.
