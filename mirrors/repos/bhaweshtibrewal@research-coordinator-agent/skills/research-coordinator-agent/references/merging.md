# Merging answers

The merge table is a claim ledger in the same format `fact-checker-agent` uses. One format across the crew means
`claim_ledger.py check` can gate any merge.

1. Build the ledger from the answers: `python3 scripts/fanout.py merge answers/ --out ledger.csv`. One row per claim
   (a bullet line or a sentence) with its source link. The id names the reader: `R01-02` is reader 01, claim 2. The
   `note` column starts blank so a Wrong row cannot pass the gate without a reason.
2. Fill `status` for every row with one of `Verified` (the primary page says it), `Unverified` (no primary page found)
   or `Wrong` (the source says something else or the link is dead). Fill `checked_on` for Verified and Wrong rows,
   `evidence` (the exact place on the page) for Verified rows and `note` for Wrong rows.
3. Fill any blank `source`. The script leaves it blank when an answer listed several sources and the line cited none.
4. Two readers disagree: open the primary page yourself or send one verifier. Do not count votes.
5. Mark the rows the answer relies on with `used_as_evidence` = yes.
6. Gate it: `python3 claim_ledger.py check ledger.csv` (from `fact-checker-agent`). It exits 1 while any row is
   malformed or any non-Verified row is used as evidence. Without that repo, apply the same rules by hand.
7. Build the answer only from Verified rows. Mention Unverified rows as open questions.
8. Keep Wrong rows in a separate list with the reason, so nobody re-adds them later.

## Write-up shape

- The answer first, in a few lines.
- The table of verified facts with links.
- Open questions.
- Failed rows.
