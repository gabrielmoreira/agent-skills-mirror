# Proof Scorecard

The scorecard tests the decision, not the wording. Each field passes or fails. The card is ready for the owner only
when every row passes. Run `scripts/proof_card_check.py` first: it catches the mechanical failures, so the reader can
spend time on judgement.

## Defaults

Every number here is a parameter the owner can change. These are the only place the defaults are set.

| Parameter | Default | Flag |
|---|---|---|
| Deals in the win file | 12 (the latest wins and losses) | `--min-deals` |
| Accounts you can list for the lead cluster | 50 | `--min-reach` |
| Sources for a shelf phrase | 3 | `--min-sources` |
| Statement length | 75 words | `--statement-max` |
| Reader score scale | 1 to 5 | `--scale-max` |

## Pass or fail, per field

| Field | Passes when | Fails when |
|---|---|---|
| Win file | It holds the default number of recent deals, each with trigger, first question, old routine, signer and days to close; every loss has a reason | Rows are picked to flatter, or fields are blank |
| Trigger | It is a dated event, it is the lead cluster's trigger and the pick rules chose that cluster | It is a wish ("they want to grow") or the pick was made by taste |
| People | A salesperson could name who to call from it | It is a size band or "teams" |
| Old routine | It is what buyers stopped doing, in their words | It is a rival's brand name |
| Promise | One outcome, in the buyer's unit, false when a rival or the old routine is put in the product's place | It is a feature, has two outcomes or survives the swap |
| Proof grade | Measured or Seen, matching the ledger | Said, or no ledger row |
| Shelf phrase | Found in 3 or more sources, or a plain noun phrase on record | Made up by the team |
| Depth | Matches the three yes or no answers | Picked because it suits the page already drafted |
| Turn-away | Traits shared by lost or churned deals, listed by id | Blank, or a guess with no deals behind it |
| Statement | Fits the template and uses the card's words | Adds new claims or drops "Not for" |

## Reader scores (optional)

When two people review the card, each may also score every field from 1 to the scale maximum. A gap of 2 or more on
any field means they read it differently. Talk it through and fix the field before sign-off. The checker flags these
gaps when the scores are in the JSON.

## How to run it

1. Run the checker and fix every finding, or write why it stands.
2. Read each row above against the card and mark pass or fail.
3. Fix the first failing field, then redo every field after it. The order on the card is the order of repair.
4. Send the passing card, the statement and the Reader Path to the owner.
