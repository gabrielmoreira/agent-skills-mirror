# Monthly spend review

For a paid cloud bill. Read only: this review never changes a resource, a plan or a budget.

## Read the bill

1. Export this month's and last month's costs by service and by resource or tag. Each major cloud has a cost report
   and a billing export command; check the provider docs today for the exact one. Use a read-only billing role.
2. List the top ten line items by cost.
3. For each, the change against last month in money and percent.
4. List idle or untagged resources: stopped but billed disks, unattached addresses, old snapshots, empty load
   balancers, anything with no owner tag.

## Explain every rise

| Line item | Last month | This month | Change | Numeric why |
|---|---|---|---|---|
| Object storage | 40.10 | 71.80 | +31.70 | stored GB rose from 1,900 to 3,400 after the log retention change |

A rise without a numeric why is written as "unexplained" and goes to the owner. Never guess a cause.

## Hand back

- The top three rises with their why.
- Idle resources with the monthly cost of each, as a list for the owner to decide.
- Meters to add so the next rise is seen early (see `meter-recipes.md`).

## Awake hours for every scheduled job

- Every new cron, alarm, health check, keep-warm ping, minimum instance count or bigger instance size states the
  monthly awake hours it causes. The total must fit the free amount.
- A cron that calls a container wakes the container. Check upstream that work is due before waking it.
- A short-interval scheduled wake can keep a container awake most of the month. Wake only when work is due.
- Tests, look checks and screenshots run locally and never spend the host's included quotas.

## Credits and alerts

- A free credit is not free compute of every kind: a card-free credit may cover CPU only. Say what a credit buys only
  after one real run of the exact workload. Until then write "not measured".
- Some storage alerts are set in bytes (8 GB is an 8 followed by nine zeros), and email alerts may exist only through an account
  budget alert.

## One-week pilot for new tools

- A new paid or quota-limited tool runs on one project for a week (`pilot_days`) before it becomes the default.
  Switching hosts or reviewers several times in a few days costs more than the tool saves.

## The whole suite runs on the dev machine

- Run the whole test suite on the dev machine once per branch, when it is ready to land. Never on hosted CI per push:
  per-push runs can use a month's free minutes in about a week.
- Start a hosted run only by hand, when the machine cannot take it.
