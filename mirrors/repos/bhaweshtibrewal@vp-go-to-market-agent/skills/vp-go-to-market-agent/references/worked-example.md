# Worked examples (invented)

## One founder, 20 dollars a month, no budget

Quotebird turns a Slack thread into a signed quote for small print shops. One founder, 20 dollars a month, 4 shops use
it, first release two months ago. Everything is invented except the rules of the places.

**Minute 1. The motion.** 240 a year, the shop owner pays by card and sees a quote in ten minutes: product-led. No sales calls
as the main road.

**Minute 2. The places.**

```text
$ python3 scripts/pick_places.py --product web-app --tools "slack gmail zapier" --users 4 --months 2
```

It gives five places: Google Workspace Marketplace, Zapier, Show HN, Fazier and SaaSHub. Uneed and Product Hunt wait, because
two launches are enough at a time. And it says
that the obvious one is shut: "Slack Marketplace: you have 10 users outside your own (now 4)".

**Minute 3. The month.**

| Week | Build | Place | Done when |
|---|---|---|---|
| 1 | One text and two pictures for all forms. A privacy page | Uneed: get in the free line (50 days). Product Hunt: open a personal account | the line shows a date |
| 2 | Slack install link on the site. Ask the 4 shops for one more shop each | SaaSHub | listing is live, link saved |
| 3 | The quote from a Gmail thread | Google Workspace Marketplace: send for review | status says in review |
| 4 | A demo without sign-up | Show HN, Tuesday, all day free for answers | every comment has an answer |

**Decision for the founder.** "Slack needs 10 active workspaces. (a, my pick) Give the next six shops three free months for an
install this week. (b) Wait for the other places. Risk of (a): six shops that never pay." She takes (a).

**Day 30.** Nine shops. Four came from other shops, one from SaaSHub, none from Show HN. One more and Slack opens.

## A small team

Company A sells a log search tool for small engineering teams. Goal from the owner, 4 January: "200 activated teams by
the end of March." Everything below is invented.

## Motion

Lead motion: product-led. Signals: a self-serve plan at a low monthly price, the engineer who uses it often buys it,
first search results in about ten minutes. Community-led second, because engineers trust peers.

ICP: platform engineers at software companies with 10 to 80 engineers, in regions Company A serves. Problem in their
words: "our logs are spread across three tools". Trigger: an outage that took hours to trace. Who signs: the
engineering manager.

## Route to market, Q1

| Order | Channel | Why | Owner | Budget | Needs owner's go |
|---|---|---|---|---|---|
| 1 | Integration directories of the two log shippers we support | Buyers' tools already look there | Partnerships | none | Each listing |
| 2 | Launch ladder (Show HN, then Product Hunt the next day) | Developer tool, try-now product | Launch planner | none | Each post |
| 3 | Two developer forums | Peer trust | Community | none | Each post |
| 4 | Search ads on "log search for small teams" | Unknown: experiment | Strategist | 1,500 | Yes |

Budget: 1,500 total, checked with finance on 6 January.

## Experiment card

Hypothesis: search ads bring sign-ups at under 30 per activated team. Metric: activated teams from the ad tag.
Minimum sample: 400 clicks. Stop date: 28 February. Result: 410 clicks, 6 activated teams (250 each). Stop.

## Decision brought to the owner

"Ads: (a) stop now (recommended): 250 per team is far above the 30 line; (b) extend once with new copy; (c) double the
budget. Risk of the pick: we lose a channel that might work with better copy."

## Monthly report, March (excerpt)

- Listings: 2 live with dated proof.
- Activated teams: 172 against the owner's 200 (the goal was set before four weeks of numbers; flagged).
- Experiments: search ads stopped. Forum posts kept.
- Next month: one directory, a relaunch plan check with the launch planner and an ICP refresh with the strategist.
