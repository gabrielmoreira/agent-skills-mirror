---
name: bird-tally
description: Combines volunteers' bird survey tally sheets (input.json with sheets of {observer, site, tallies}) into one count per species per site, writing site-species.csv and site-totals.json with species and bird totals per site. Use when asked to merge or tally bird survey or wildlife count sheets where species names are typed inconsistently.
---

# Bird tally

Combine the sheets in `input.json`. Write exactly two files beside it: `site-species.csv` and `site-totals.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Same species**: two names are the same species when they match after ignoring letter case, spaces at either end, and extra spaces inside the name. "Grey Heron", "grey  heron" and "GREY HERON " are one species.
2. **Display name**: lower case, with single spaces and no outer spaces ("grey heron"). Hyphens stay as they are.
3. **Within one sheet**: lines for the same species are **added together**.
4. **Across sheets at one site**: a species' count is the **highest** of the sheet totals from step 3. Do not add sheets together, since volunteers may have counted the same birds.
5. **Zeros**: leave out a species whose final count at a site is 0. That includes species that were only ever written down with 0.

## Outputs

### site-species.csv

- Header: `site,species,count`. One row per species per site.
- Sites go in plain ASCII order of name.
- Within a site, sort by count, largest first.
- Equal counts go in ASCII order of the display name.

### site-totals.json

An array with one object `{site, species, birds}` per site, in the same site order:

- `species`: the number of rows for that site.
- `birds`: the sum of their counts.

## Example

- Sheet A at North Marsh: Mallard 12, Grey Heron 2, mallard 3.
- Sheet B at North Marsh: MALLARD 9, grey  heron 4, Coot 0.

Mallard is 15 on A and 9 on B, so it is 15. Grey heron is 4. Coot is dropped. The rows are `North Marsh,mallard,15` and `North Marsh,grey heron,4`, and the totals entry is `{"site": "North Marsh", "species": 2, "birds": 19}`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Group the sheets by site.
2. For each sheet, tidy every name using rules 1 and 2, then add up lines with the same tidy name.
3. For each site, take each species' highest sheet total and drop zeros.
4. Sort, write both files and re-read them against the rules.
