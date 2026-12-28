---
name: surname-reverse-engineering
description: >-
  Reverse-engineers Americanized, Ellis-Island, census-garbled, and pre-modern
  regional-dialect surnames (Italian/Neapolitan/Sicilian, Scots/Ulster-Scots,
  German/Palatine, French Huguenot, Dutch, Jewish/Ashkenazi/Sephardi/Libyan,
  Hispanic/Luso-Brazilian, Slavic/Cyrillic, Arabic/Levantine, and Armenian),
  generates boolean/regex search queries, and routes surname etymology to the
  exact primary archives most likely to survive. Use whenever genealogical
  searches hit a brick wall on an immigrant ancestor, when US census/manifest
  spellings diverge from overseas records, or when planning archive coverage
  from a surname's linguistic origin.
---

# Surname Reverse-Engineering & Archive Routing

## Overview
Immigrant genealogy most often stalls because researchers search one modern
English spelling in one modern national portal. This skill systematically
reconstructs pre-migration surname orthography, regional language/dialect drift,
clerk/OCR corruption, and historical place-name changes, then maps the
surname's linguistic and geographic origin directly to surviving primary
archive classes.

## Dependencies
- `uv` (to run the bundled stdlib Python CLI with `uv run`)
- Pair with `italian-state-archives-genealogy`, `ulster-scots-genealogy`,
  `jewish-holocaust-and-diaspora-genealogy`, `latin-american-caribbean-and-hispanic-genealogy`,
  `middle-eastern-armenian-romani-and-post-soviet-genealogy`, and `us-vital-census-bridge`.

## Quick Start
```bash
uv run scripts/surname_variants.py variants \
  --surname "Trappen" --origin italian --output /tmp/trapani_variants.json

uv run scripts/surname_variants.py route \
  --surname "Cuthbertson" --origin scots-ulster --region "County Fermanagh" \
  --output /tmp/cuthbertson_route.json
```

## Utility Scripts

### 1. `variants` — Generate Americanized & Dialect Spelling Sets
Generates ranked phonetic, paleographic, dialect, and census-garble variants,
plus `?`/`*` `wildcard_queries` (keeping ≥3 anchored letters), a `search_regex`,
and a `boolean_query`.
```bash
uv run scripts/surname_variants.py variants \
  --surname "<Surname>" \
  --origin auto|italian|scots-ulster|german|french|dutch|jewish|hispanic|portuguese-brazilian|slavic|arabic-levantine|armenian \
  --output <path.json>
```

### 2. `route` — Map Surname Origin to Surviving Archive Classes
Maps surname etymology and migration corridors to prioritized primary archives
(probate, military conscription, parish books, hearth/tax rolls, and US state
indices) following the four-stage GPS escalation order.
```bash
uv run scripts/surname_variants.py route \
  --surname "<Surname>" \
  --origin auto|italian|scots-ulster|german|french|dutch|jewish|hispanic|portuguese-brazilian|slavic|arabic-levantine|armenian \
  --region "<Optional county/province>" \
  --output <path.json>
```

## Real-World Verified Drift Examples (From Primary Archives)
- **Italian / Neapolitan / Sicilian → Philadelphia US records:**
  - `Napoletano` (Eboli *Liste di Leva*) → `Napolitano` (death cert) → `Nofalitany` (1910 Soundex) → `Neapolitan` / `Neopolitan` (1950 US Census ED 51-684 & 51-686)
  - `Francia` (Eboli *Liste di Leva* & 1910/1912 PA birth index) → `Franco` (daughter's death cert) → `Fuonica` (1908 PA birth index) → `Frioce` (1916 PA birth index)
  - `Trapani` (Barcellona Pozzo di Gotto) → `Trappen` / `Trappan` (newspaper & birth index) → `Traffan` (1910 US Census)
- **Portuguese / Brazilian Archaic & Clerk Orthography:**
  - `Moraes` ↔ `Morais`; `Menezes` ↔ `Meneses`; `Souza` ↔ `Sousa`; `Mattos` ↔ `Matos`; `Phelipe` ↔ `Felipe`; `Baptista` ↔ `Batista`; `de Almeida` ↔ `d'Almeida`; immigrant phonetic shifts in Brazil (`Schmidt` → `Ximite`, `Giovanni` → `João`)
- **Scots / Ulster-Scots → Fermanagh/Donegal/Tyrone:**
  - `Cuthbertson` (patronymic of St. Cuthbert of Lindisfarne) → `Cudbertson` (1665 Donegal Hearth Money) → `Culbertson` (1879 marriage & 1885–90 births) → `Culvertson` (1882 birth) → `Cutherbertson` (all 13 entries in 1901 Fermanagh census!)
  - `Nicholl` → `Nickle` → `Nichole` → `McNicholl` (all for one family in Tievemore/Churchtown!)
- **Continental European → Colonial PA/NJ:**
  - `Bodin` (Medis, Saintonge, France) → `Bodine` / `Bordine` (Somerset Co., NJ)
  - `Hübner` (Silesia) → `Heebner`; `Rittinghausen` (Broich/Minden) → `Rittenhouse`; `Beitenman` → `Beideman` / `Bideman`

## Probability Tagging Rule (Mandatory)
Never discard a plausible variant match AND never over-claim it as proven.
Assign every candidate link an explicit grade:
- **A · Direct account** — primary record explicitly naming the relationship, corroborated
- **B · Probable** — strong multi-point convergence (names, ages, townland/comune, witnesses/siblings)
- **C · Possible** — single indirect record, spelling/date discrepancy, or compilation lead
- **D · Unresolved** — material conflict or missing documentary bridge (keep regional surname history cleanly separate from direct parent-child links)

## Common Mistakes
1. **Searching only the modern spelling in a single census:** A single `l`/`th` or `e`/`a` swap (e.g., `Cutherbertson`, `Neopolitan`) hides an entire household.
2. **Conflating surname origin with a direct pedigree link:** Proving `Cuthbertson` originates in Lowland Scotland / North Ayrshire provides regional migration context, NOT proof of a specific Scottish father without bridging records.
3. **Ignoring historical town renames & splits:** Pre-1865 `Castell'Umberto` was `Castania`; pre-1929 `Battipaglia` births are in `Eboli` and `Montecorvino Rovella`; pre-1835 `Barcellona Pozzo di Gotto` was part of `Castroreale`.
