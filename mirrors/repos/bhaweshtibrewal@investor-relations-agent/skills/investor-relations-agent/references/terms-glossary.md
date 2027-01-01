# Round terms in plain words

Not legal or financial advice. Terms differ by country and by document. Read the actual document with a lawyer
before you sign anything.

Primary sources for the standard documents:
- Standard SAFE documents and their user guides: https://www.ycombinator.com/documents
- Model venture financing documents (term sheet and others): https://nvca.org/model-legal-documents/

| Term | Plain words |
|---|---|
| SAFE | An agreement where an investor pays now and gets shares later, usually at the next priced round. No interest and no repayment date. |
| Convertible note | A loan that turns into shares at a later round. It has an interest rate and a maturity date. |
| Valuation cap | The highest company value at which a SAFE or note converts. A lower cap gives the investor more shares. |
| Discount | A percentage off the next round's share price when a SAFE or note converts. |
| Pre-money valuation | The company's agreed value before the new money comes in. |
| Post-money valuation | Pre-money plus the new money. Investor ownership is new money divided by post-money. |
| Priced round | A round where shares are sold at a set price per share, usually with a term sheet. |
| Term sheet | A short summary of the main terms of an investment. Mostly not binding until final documents are signed. |
| Lead investor | The investor who sets the terms and usually puts in the most money. |
| Dilution | The drop in each existing holder's percentage when new shares are issued. |
| Option pool | Shares set aside for future staff. If created before the round, it dilutes only existing holders. |
| Pro rata right | The right to invest in later rounds to keep the same ownership percentage. |
| Liquidation preference | Who gets paid first, and how much, when the company is sold or wound up. "1x non-participating" is the common simple form. |
| Information rights | What reports the company must send an investor and how often. |
| Vesting and cliff | Shares earned over time. A cliff means nothing vests until a set date, often one year. |

## What does it cost us?

New money divided by the value after the money is only the new investor's part. SAFEs, notes and a larger pool come on top and are paid
by those who hold shares today. `scripts/dilution.py` adds all of them up for three valuations. Its results match the three worked
examples in the SAFE user guide of Y Combinator (https://www.ycombinator.com/documents, read 31 Dec 2026).

Three things to look for in each paper:

| Look for | Why |
|---|---|
| "Post-Money Valuation Cap" on the first page, or an older form | Post-money: the share is fixed at amount divided by cap. 200,000 at 4 million is 5 percent before the round. Older form: it depends on what else converts |
| Cap and discount together | The holder takes the better one, not both |
| A right to buy more in the next round (pro rata) | It takes a part of the new money, not of your shares. The script does not count it |
