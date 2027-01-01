# Worked example: a price rise, a milestone note and a programme week

Invented companies and invented numbers.

## A price rise, from first sentence to send

Mira runs a booking tool for dog groomers alone. She says: "Texts cost me more every month. I want to go from $19 to $25 for
all 140 shops." She pastes one old email.

**The sum first.** Today 140 x $19 = $2,660 a month. At $25 she needs 107 shops to pass that (107 x $25 = $2,675). So she can
lose 33 (140 x (1 - 19 / 25) = 33.6, rounded down). Last year 11 left after a smaller change. She goes on.

**Facts list.**

| Figure | Source | Status |
|---|---|---|
| $19 now, $25 from 1 March | her price page and her decision | true |
| texts cost more than $19 on the busiest shops | text provider bill, top 9 shops | true |
| "most customers will understand" | no source | cut |
| notice of 30 days in her own terms | terms, section on price changes | send by 30 January |

**Her own first draft, linted** (`note_lint.py price-before.md --genre hard --about price`):

```text
half an apology       any inconvenience
dressed as good news  excited
dressed as good news  reflect the value
news comes late       the first 45 words do not say it
not in the text       a way to answer you
not in the text       the old and the new price
not in the text       the date it starts
not in the text       how to leave or stay
exclamation           remove it
length                32 words, expected 60 to 350
32 words, 10 flag(s)
```

**The version in `hard-messages.md`, linted:** `134 words, 0 flag(s)`

**Who hears first.** The 9 shops that send the most texts, by phone on the morning of 28 January. One asks for yearly billing by
invoice. She adds that to her answers. All 140 get the email at 10:00 the same day, then the price page changes.

**Questions she wrote answers for.** Can I keep $19? What if I leave in March? Will it go up again? Do my texts change? Can I
pay by invoice?

# The good-news side

The product below is a scheduling tool for small clinics.

## The milestone note

**Intake.** Genre: founder note. Sender: the founder. Audience: investors and early partners. Channel: email. Facts:
the 500th clinic went live on a Tuesday. Source: the billing system count, read on the morning of the send. Credit:
the onboarding team, who cut set-up from two weeks to three days.

**Facts list.**

| Figure | Source | Status |
|---|---|---|
| 500 clinics live | billing count, read on send day | true |
| set-up from two weeks to three days | onboarding log, first 30 and last 30 clinics, medians | true |
| "the clinics love it" | no source | cut |

What the milestone does not mean: it is not 500 paying customers on annual plans. Many are monthly. The note does not
imply otherwise.

**Shape.** Story, turning point, what it means, thanks, what is next.

**Lint.** `note_lint.py draft.md --genre founder` flagged one exclamation mark and the phrase "book a call with us".
Both removed. Second run clean.

**Hand-back.** The draft, the facts list and the clean lint report. The founder edits and sends.

## One programme week

Pillars for the founder: running a small team, what clinics taught us, building a calm product.

The pick sheet offered six ideas for three slots. The founder picked:

1. A text post on why the team stopped weekly status meetings (running a small team).
2. A carousel on three mistakes clinics make with reminders (what clinics taught us).
3. A short poll on how readers handle no-shows (what clinics taught us).

The week check found two posts opening with "We" and a repeated signature phrase. Both fixed. The approved week went to
Social Media Manager Agent for the posting kit.
