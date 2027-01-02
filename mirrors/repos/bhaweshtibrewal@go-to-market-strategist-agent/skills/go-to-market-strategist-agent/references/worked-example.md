# Worked example: the sum, two segment cards and one channel plan row

Everything here is invented. Company B makes a small tool that turns support tickets into a weekly summary for
product teams. The community quoted below is invented too.

## The sum first

The founder of Company B works alone, has 5 hours a week and charges 29 a month to businesses.

```text
$ python3 scripts/first_customers.py --price 29 --per month --hours 5 --buyer business
21 hours by day 30. One customer leaves you about 139 in all.
...
START WITH: People you know (40 messages, 8 hours) and Partners who serve the same buyer (15 partners asked, 13 hours)
Customers by day 30: 1.4 to 5.0. Chance of none at all: 1% to 25%, if the rates hold.
```

What it changed: the founder had planned four blog posts and a newsletter ad. The posts bring a first sign after about 90
days and the ad costs about 250, so both were left out. Ten messages went out the same evening.

**After two weeks.** 24 messages to people the founder knows and 6 support consultants asked as partners. Nobody bought. The
counts are in `scripts/counts.csv`:

```text
$ python3 scripts/update_rates.py scripts/counts.csv --price 29 --per month --hours 5 --buyer business --out my-channels.csv
People you know: 24 tried, 9 answered, 4 talked, 0 bought
  a reply in 100: 30 to 60 was the guess, 31.1 to 50.5 with your counts
  customers in 100: 2 to 8 was the guess, 1.8 to 6.4 with your counts
  loses most at: TOO EARLY for a no. 0 bought from 24 can be luck; after 90 more without a buyer it is not. [...]
```

The founder wanted to stop and buy an ad. Zero from 24 felt like a no and is not one. The forecast moves from "1.4 to 5.0" to "1.3 to
4.2" customers by day 30. So nothing changes for two more weeks, except the profile: three of the four talks said "I would need it
to read our own help desk". That goes on the card below as a trait.

## ICP card

```
Ideal customer profile: product teams of 5 to 30 people at software firms that run their own support desk
Confidence: medium
Traits: support desk in use that we can read; a product manager reads tickets by hand (3 of 5 discovery calls, weeks 1 to 2)
Trigger events: a new product manager joins (2 of 5 calls); ticket volume doubles after a launch (1 of 5)
The job: "know what customers complain about without reading 300 tickets" (call 4)
Current workaround: a weekly spreadsheet built by hand, about half a day (calls 2 and 4)
Disqualifiers: teams with a dedicated research team (they already summarise); support outsourced to an agency
```

## Segment card 1

```
Segment: newly hired product managers at software firms        Confidence: medium
Why now (sourced): 2 of 5 calls named a new PM as the trigger (call notes, weeks 1 and 2)
Where they would meet us: product manager communities, AI answers for "summarise support tickets"
Fit today: works with two support desks, both with recorded tests
First measure: sign-up to first summary within 3 days
What would change this: fewer than 4 of the first 20 sign-ups reach a first summary
```

## Segment card 2

```
Segment: teams just after a launch                              Confidence: low
Why now (sourced): 1 of 5 calls; [DATA_NEEDED] on how often launches double ticket volume
Where they would meet us: launch boards, founder communities
Fit today: same two support desks
First measure: sign-ups in the two weeks after a public launch
What would change this: research shows volume rarely doubles after launches
```

Ranking: segment 1 first. It has more evidence and is cheaper to test.

## Channel plan row

| Channel | Rule (quoted, fetched today) | Allowed now? | Timing | Owner | Success signal | Never do |
|---|---|---|---|---|---|---|
| An invented product manager forum | "Self-promotion only in the monthly tools thread. No AI-written posts." | Yes, in the thread only | Next monthly thread | Founder writes from the fact sheet | 10 sign-ups from the forum's referral tag | Post outside the thread; paste generated text; ask for upvotes |

## Experiment

```
ID: EXP-01   Stop: 20 sign-ups from segment 1 or 30 days
Metric: sign-ups reaching a first summary within 3 days, as a count
Decision rule: keep if 6 or more of 20; stop if 3 or fewer; between, run one more month with the reason written first
```
