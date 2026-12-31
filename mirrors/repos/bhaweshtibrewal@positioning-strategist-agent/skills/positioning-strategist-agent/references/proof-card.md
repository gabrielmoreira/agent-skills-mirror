# The Proof Card

One card per trigger cluster. The lead cluster's card is the one the team acts on. A card is a decision, so it is
short: eight fields, one statement, one proof line.

## Fields, in order

| # | Field | What goes in it | Rule |
|---|---|---|---|
| 1 | Trigger | The event that made recent buyers start looking | Taken from the lead cluster, word for word |
| 2 | People | Who feels that event and signs | Named by role and setting, never by size alone |
| 3 | Old routine | What they did before, in their words | The thing they stopped doing when they bought |
| 4 | Promise | One outcome in the buyer's own unit | Passes the swap test both ways |
| 5 | Proof grade | Measured or Seen | Said never goes in public copy |
| 6 | Shelf phrase | The words buyers type or the budget line that pays | 3 or more sources, or a plain noun phrase |
| 7 | Depth | Teach, Show or Prove | Follows the three yes or no answers |
| 8 | Turn-away | Who this is not for | Traits shared by lost or churned deals |

The order matters. Each field narrows the next one. If you change the trigger, redo every field after it.

## The statement

Write it from the card, in this shape:

`<Product> is the <shelf phrase> that <promise> for <people> right after <trigger>. Proof: <proof>. Not for <turn-away>.`

- Keep the card's words. Do not polish them into new ones.
- The proof is one claim from the proof ledger, quoted as it stands there.
- The statement is for the team. Page copy comes later, from the Reader Path.

## Fields that often go wrong

- **Trigger too vague.** "They want to grow" is not an event. An event has a date: a new rule, a lost customer, a
  second site, a failed audit.
- **People as a size band.** "Firms with 10 to 50 staff" tells sales nothing. "Site leads who answer the dock phone"
  tells them who to call.
- **Old routine as a rival brand.** Write what the buyer did, not who they bought from. If they did use a product,
  name the habit around it: "exports from the old system into a sheet every Friday".
- **Promise as a feature.** "Online booking" is a feature. "Trucks wait under 20 minutes" is a promise in the buyer's
  unit.
- **Turn-away left blank.** A blank line means nobody chose. Read the lost and churned deals until a shared trait shows.

## JSON format for the checker

`scripts/proof_card_check.py` reads one JSON file per card. Keys:

| Key | Type | Notes |
|---|---|---|
| `product` | text | The product name as it appears in the statement |
| `deals` | list | The win file. Each row: `id`, `outcome` (`win` or `loss`), `trigger`, `first_question`, `old_routine`, `signer`, `days_to_close`, `loss_reason` (losses), `churned` (true or false, optional) |
| `clusters` | list | Each: `name`, `trigger`, `first_question`, `wins`, `losses`, `median_days` (median days to close across the cluster's wins), `reachable_accounts`, `old_routine_cost` |
| `lead_cluster` | text | Must be the cluster the pick rules choose |
| `claims` | list | The proof ledger. Each: `text`, `grade` (`measured`, `seen` or `said`), `source` |
| `card` | object | The eight fields above, in order, with these keys: `trigger`, `people`, `old_routine`, `promise`, `proof_grade`, `shelf_phrase`, `depth`, `turn_away` |
| `promise_unit` | text | The buyer's unit, which must appear in the promise |
| `swap_test` | object | `rival` and `old_routine`: true if the promise stays true with that in the product's place |
| `proof` | text | One ledger claim, word for word |
| `shelf` | object | `sources` (list) and `plain_noun_phrase` (true or false) |
| `depth_answers` | object | `noticed_trigger`, `believes_tool`, `heard_of_us`: each true or false |
| `turn_away_from` | list | Deal ids the turn-away line comes from. Each must be a loss or churned |
| `statement` | text | The statement from the template |
| `reviews` | list | Optional. Each: `reader` and `scores` (card field to a whole number from 1 to the scale maximum) |

A full example is in `references/worked-example.md`.
