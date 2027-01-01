# Creative test grid and verdict rule

Every size and threshold below is a parameter the user sets. First run `scripts/budget_fit.py --things N` with the number
of cells you plan: it says how many the money can judge. On a few hundred a month that is one or two ads and no grid.

## 1. Lock the topic list

A topic is a problem the buyer feels before they know your product exists. Write it in the buyer's words.

- Keep the list short (`topic_count`). A long list spreads spend too thin to judge.
- Every topic is action-driven: it points at something the buyer wants to get done. Never an explainer of the product.
- Prospecting topics (people who do not know you) and remarketing topics (people who visited) are separate lists.

## 2. Build the grid

| Market | Problem (topic) | Angle | Copy version | Format |
|---|---|---|---|---|
| each region or language you run | from the locked list | outcome, cost of waiting, simple comparison, proof | A, B | banner, short video, carousel, ad text |

- Make each topic in every format you run before adding new topics.
- Change one thing per cell so a result can be read.
- Give every cell an asset code so its leads can be traced. The Marketing Measurement Engineer Agent sets the codes.

## 3. Judge on qualified leads

- Read the lead-quality ledger from the Revenue Operations Analyst Agent: on target, called, entered the journey and
  converted, per lead.
- Join each lead to its cell by asset code.
- Compare against your own campaigns on the same days and windows. Never compare a long run with a short one.

## 4. The verdict rule

| Result | Verdict |
|---|---|
| Fewer qualified leads than `min_qualified_to_judge` | not enough data |
| Qualified leads and outcomes at or above your baseline | keep, add a new angle next round |
| Clicks high, qualified leads below baseline | cut |
| Leads on target but no outcomes after `outcome_window_days` | hold, check the sales follow-up first |

## 5. Cold targeting summary (one page)

- The words buyers use for their own work and problems, not the product's name.
- Every targeting parameter (locations, languages, interests, keywords, exclusions) with where it was read: a live read
  of the account by its operators, with the date.
- What is excluded and why.
- Any customer-list exclusion needs the operators' privacy policy check and the platform's current rules first.
