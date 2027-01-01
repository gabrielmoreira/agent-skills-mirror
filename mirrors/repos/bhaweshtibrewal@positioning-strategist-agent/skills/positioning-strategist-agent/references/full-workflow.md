# The full way, with about twelve deals

Use this when there are deals to read, when two groups fight over the story or when the choice costs real money. The ten
minutes in `SKILL.md` come first: the line from there is the draft this work tests.

## What it needs

Ask for what is missing, in one short list:

1. What the product does today, what is in beta and what is planned. Only today's product is positioned.
2. The last 12 wins and losses, with call notes or CRM fields. More is fine; fewer weakens every step. None or fewer than
   about five: use `references/no-customers-yet.md`. Never wait for deals before you help.
3. Buyer words: call notes, support tickets, reviews, search queries. Their words beat ours.
4. Any measured results, logs or pilot notes that could serve as proof.
5. The owner's goal for the next stage (for example a revenue or usage target) and any decision already made.
6. Any current pitch, homepage or deck, to check before changing.

## The steps

Proof-led positioning finds the position in steps 1 to 7. Steps 8 to 12 write it down, test it and hand it off. Each
step feeds the next, so run them in order. If a later step breaks, go back to the step that fed it.

### 1. Build the win file

- Take the last 12 wins and losses by default. Recent deals beat old ones, and losses count as much as wins.
- For each deal record: the trigger event (what happened that made them look), the first question they asked, the old
  routine they stopped, who signed, days to close and, for a loss, the loss reason.
- Use the buyer's words. "Retailer started fining late trucks" beats "compliance pressure".
- A field nobody knows says "Unknown". Ask sales or call the buyer before step 2 if more than a quarter are unknown.

### 2. Cluster by trigger and pick the lead

- Group deals that share a trigger and a first question. Two deals with the same trigger but different first questions
  are different clusters.
- Pick the lead cluster with these rules, in order:
  1. Most wins.
  2. Shortest median days to close across the cluster's wins.
  3. At least 50 reachable accounts you can list by name. A cluster below that cannot lead, however it ranks.
  4. Lowest loss rate.
  5. A tie after all four goes to the cluster with the costliest old routine.
- Write the pick rule by rule, so anyone can redo it. The others wait or get their own card later.

### 3. Grade the proof

- List every claim you might make. Grade each one:
  - **Measured:** a number from logs, tests or records, with its source.
  - **Seen:** you watched it happen at a real site or in a real account.
  - **Said:** a buyer or the team said it. Useful inside. Never in public copy.
- Public copy uses Measured and Seen only. A Said claim becomes public only after someone measures or sees it.

### 4. Write one promise

- One outcome, in the buyer's own unit: minutes, orders, hours a week, fines avoided. Not a feature.
- Run the swap test both ways: put a rival in the product's place, then the old routine. If the sentence stays true
  either time, drop it and write a sharper one.

### 5. Find the search shelf

- The shelf phrase is the phrase buyers type or the budget line that pays for it.
- Use it if it shows up in 3 or more independent sources. If not, use a plain noun phrase that names the thing.
- Method and examples: `references/shelf-and-depth.md`.

### 6. Set the explain depth

- Ask three yes or no questions about the lead cluster: Have they noticed the trigger? Do they believe a tool can
  handle it? Have they heard of us?
- The answers give the depth: **Teach** if they have not noticed the trigger, **Prove** if all three are yes, **Show**
  otherwise. The full rule is in `references/shelf-and-depth.md`.

### 7. Draw the turn-away line

- Read the lost and churned deals. Write the traits they share as one plain line: who this is not for.
- List the deal ids behind it. A turn-away line with no deals behind it is a guess.

### 8. Fill the Proof Card and write the statement

- Fill one card per cluster with `references/proof-card.md`. Fields, in order: trigger, people, old routine, promise,
  proof grade, shelf phrase, depth, turn-away.
- Write the statement from the card:
  `<Product> is the <shelf phrase> that <promise> for <people> right after <trigger>. Proof: <proof>. Not for <turn-away>.`

### 9. Lay out the Reader Path

- Order the story by the three questions a reader asks: "Is this about me?", "Will it work here?", "What happens
  next?".
- Depth decides where it starts and how long each part runs. Teach expands the first question with a short self-check
  of signs. Prove starts at "Will it work here?".
- Template and checks: `references/reader-path.md`.

### 10. Score the decision

- Run `python3 scripts/proof_card_check.py card.json` and fix every finding, or explain it.
- Run the Proof Scorecard in `references/proof-scorecard.md`. Each field passes or fails. The card goes to the owner
  only when every field passes.
- Where two people review it, take both sets of scores and talk through any gap of 2 or more.

### 11. Diagnose before rewriting

When the user brings a story that is not working, name the cause before changing a word:

| Symptom | Usual cause | First fix |
|---|---|---|
| Readers cannot tell what it is | No shelf phrase, or one the team made up | Step 5: find the phrase buyers use |
| They understand it but do not act | The promise survives the swap test, or the proof is Said only | Steps 4 and 3 |
| The team cannot agree who to sell to first | The lead was picked by taste, not by the rules | Step 2 with the win file on the table |
| Staff tell the story differently | The Proof Card was never shared inside | Publish the card and the Reader Path internally |
| The pitch lands with some buyers and confuses others | One message across clusters at different depths | One card per cluster; recheck step 6 |
| Many deals stall late or churn early | No turn-away line, so poor-fit deals get in | Step 7 |

### 12. Hand off and field-test

- Send the card, statement and Reader Path to the owner for a decision.
- After approval, hand off (see Hand-offs) and agree one live asset to test it on. Review it after the next 12 deals.

## Outputs

- `WINS.md`: the win file, one row per deal.
- `CLUSTERS.md`: the trigger clusters and the lead pick, rule by rule.
- `PROOF-LEDGER.md`: every claim with its grade and source.
- `card/<cluster>.json` and `PROOF-CARD.md`: one Proof Card per cluster.
- `STATEMENT.md`: the statement per card.
- `READER-PATH.md`: the Reader Path for the lead cluster.
- `SCORECARD.md`: pass or fail per field, the fixes and the checker output.
- A short list of fields marked "Unproven", each with the proof that would settle it.

## Quality checklist

- [ ] The win file holds the latest 12 deals (or the owner's number), losses included.
- [ ] The lead cluster follows the pick rules, written out rule by rule.
- [ ] Every claim in the ledger has a grade and a source.
- [ ] Public copy uses only Measured and Seen claims.
- [ ] The promise is in the buyer's unit and fails the swap test both ways.
- [ ] The shelf phrase has 3 or more sources, or the plain noun phrase fallback is recorded.
- [ ] The depth matches the three yes or no answers.
- [ ] The turn-away line lists the deals it comes from.
- [ ] The statement fits the template and reads in one breath.
- [ ] The Reader Path starts where the depth says and promises nothing the product does not do today.
- [ ] `scripts/proof_card_check.py` returns 0 findings, or each one is explained.
- [ ] No rival named in anything meant for publishing.
