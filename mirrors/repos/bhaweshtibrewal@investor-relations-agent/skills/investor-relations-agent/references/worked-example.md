# Worked example: what a valuation cap cost, then a monthly update

Invented companies, invented numbers.

## Part 1: "what does the cap mean for us?"

Two founders hold 4.5 million shares each. They took four cheques in two years: 850,000 in all. Now an investor speaks of 3 million.

```text
$ python3 scripts/dilution.py scripts/sample/captable.csv --raise 3m --pre 6m,12m,18m --pool 10
Raise 3,000,000. Free options after the round: 10%.

                             today   at 6,000,000  at 12,000,000  at 18,000,000
Founder 1                    45.0%          21.0%          27.8%          30.3%
Founder 2                    45.0%          21.0%          27.8%          30.3%
Options given out             6.0%           2.8%           3.7%           4.0%
Angel 1 (first cheque)           -           2.9%           3.6%           3.9%
Angel group                      -           4.4%           3.6%           3.9%
Angel 2 (no cap)                 -           1.4%           0.8%           0.6%
Bridge note                      -           3.0%           2.5%           2.7%
Free options                  4.0%          10.0%          10.0%          10.0%
New money                        -          33.3%          20.0%          14.3%
Price per share                            0.4207         0.9281         1.4125

WHAT EACH PAPER COSTS
  Angel 1 (first cheque)   pays against the round price: -43% (cap), -72% (cap), -82% (cap)
  Angel group              pays against the round price: 0% (round price), -26% (cap), -51% (cap)
  Angel 2 (no cap)         pays against the round price: -20% (discount), -20% (discount), -20% (discount)
  Bridge note              pays against the round price: -20% (discount), -42% (cap), -62% (cap)
  At 18,000,000 the caps and discounts cost the holders of shares 6.6 points, worth 1,380,432 at the price of that round.
  Sold already by post-money caps, before any round: at least 10.0%.

This counts shares. Your documents and your lawyer decide.
```

**The read.** The two founders go from 90 percent to 56 percent at 12 million, not to the 72 percent they get by taking off only the 20
percent of the new investor. The rest is the four papers and the larger pool, which both come out of their side.

**What the first cheque cost.** Angel 1 gave 150,000 at a cap of 3 million. With the cap of the Angel group, 8 million, the founders would hold
62.7 instead of 60.5 percent at 18 million. That is 2.2 points, worth 464,178 at the price of that round. The first money is
the dearest, and it was perhaps the right price for the risk on that day. It is now a number and no longer a feeling.

**What to take from it.**

1. The uncapped SAFE with 20 percent off is the cheapest paper at a high price. At 6 million it costs about the same as the note.
2. At 6 million the cap of the Angel group does nothing. They convert at the price of the round.
3. Ten percent of free options comes from the founders and not from the new investor. Ask for a hiring plan that needs 6 percent and
   run it again with `--pool 6`.
4. The bridge note has a pre-money cap. Whether the pool belongs to it stands in the note. A lawyer reads that line.

## Part 2: Company A's monthly investor update

Invented company, invented numbers. Company A is a two-person software company with six angel investors from a small
pre-launch round.

## Inputs

- Product report (as of 31 May): 410 signed up, 96 reached first value, 22 active in week 4, 3 paying.
- Last month: 300 signed up, 70 reached first value, 15 active in week 4, 1 paying.
- Same day: 2 in 5 accounts with first value reached it on day one, 1 in 5 last month.
- Founder's notes: setup screen shipped 12 May. Integration moved to July because a supplier changed its access rules.
- Finance (accounts closed 3 June): 182,000 in bank, monthly burn 14,000.
- Founder's confidential topics list: the long-term platform plan, a pending partnership.
- Founder's ask: an intro to someone who has run a support team of five.

## Draft

```
Subject: Company A update, May

Headline: three paying customers (up from one). Same-day first value doubled in the month
the new setup screen shipped.

Numbers (as of 31 May)
- Signed up: 410 (April 300) · source: product report 1 June
- Reached first value: 96 (April 70) · source: same
- Active in week 4: 22 (April 15) · source: same
- Paying: 3 (April 1) · source: billing records 1 June
- Cash in bank: 182,000 · runway: 13 months at 14,000 a month · source: accounts closed 3 June

Wins
- Shipped the new setup screen on 12 May. Of accounts that reached first value, the share that did it on day one
  went from 1 in 5 (April) to 2 in 5 (May) · source: product report 1 June

Misses
- The integration we planned for May slipped to July. One supplier changed their access rules.

Asks
- An intro to someone who has run a support team of five.

Next month
- Ship the import tool. Talk to all three paying customers about renewals.
```

## Claim check

- Every number has a date and a source. Pass.
- "Doubled" is backed by the same-day line, with its denominator (accounts that reached first value) and source.
  Overall first value stayed near 23 percent both months, so the headline does not claim more. Pass.
- The pending partnership is on the confidential list, so it is left out. Pass.
- No person named. Pass.

## Hand-back

The draft goes to the founder to edit and send. A log line goes in the fundraising folder. The agent sends nothing.
