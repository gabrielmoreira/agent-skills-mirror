---
name: open-archives-and-books
description: >-
  Queries wide-open unconventional genealogy APIs to break hard brick walls:
  OpenArchieven.nl (260M+ Dutch, Belgian, and Rhineland-border DTB records back
  to the 1500s), Official London/Edinburgh/Belfast Gazette JSON API (1665-present
  statutory probate, estate, and military notices), Internet Archive Full-Text
  Inside-Book OCR & Reverse Street-Address Search (40M+ books, statutes, and
  directories), Europeana pan-European archive API, and Wikidata SPARQL. Also
  documents 15 creative brick-wall discovery playbooks (FAN-club neighbors,
  reverse street-address searches, INS stamp decoding, statutory estate notices,
  Registry of Deeds fire-survivors, Italian surname micro-geolocation, and
  Y-DNA/Leeds clustering).
---

# Open European Archives, Official Gazettes, Full-Text Books & Brick-Wall Discovery

## Overview
When standard civil and church vital indexes stall, breakthroughs come from
**unconventional open APIs and indirect record classes**:
1. **OpenArchieven.nl (`api.openarch.nl`)** — instant JSON search over 260M+
   Dutch, Flemish/Belgian, and Lower-Rhineland DTB (*Doop / Trouwen / Begraven*)
   and civil records back to the late 1500s.
2. **The Official Gazette (`thegazette.co.uk`)** — live JSON search across the
   **London, Edinburgh, and Belfast Gazettes (1665–present)** for statutory
   probate creditor notices (which list exact death date, residence, and
   executors/solicitors!), military commissions, awards, bankruptcies, and name
   changes across England, Scotland, and Northern Ireland.
3. **Internet Archive Full-Text OCR & Reverse Street-Address Search (`service_backend=fts`)** —
   searches *inside* 40M+ digitized county histories, parliamentary land acts
   (uncovering statutory boundary shifts like 6 & 7 William IV cap. 84),
   directories, and newspapers — including **reverse street-address queries**
   that bypass garbled immigrant surname spellings!
4. **Europeana (`api.europeana.eu`)** — pan-European search across thousands of
   European libraries, archives, photographs, and historical manuscripts.
5. **Wikidata SPARQL (`query.wikidata.org/sparql`)** — programmatic lookup for
   historical figures, parish/townland boundary histories, and deed verification.

## Dependencies
- `uv` (to run `scripts/open_archives_cli.py`)
- Pair with `surname-reverse-engineering`, `ulster-scots-genealogy`,
  `italian-state-archives-genealogy`, and `us-vital-census-bridge`.

## Quick Start
```bash
# 1. Query OpenArchieven.nl (ALWAYS pass town via --place, never inside --name!)
uv run scripts/open_archives_cli.py openarch \
  --name "Keukelaere" --place "Hoek" --limit 10 --output /tmp/openarch_hoek.json

# 2. Query London, Edinburgh & Belfast Gazette (1665-present probate/military/estate notices)
uv run scripts/open_archives_cli.py uk-gazette \
  --query "Cuthbertson Fermanagh" --edition Belfast --limit 15 --output /tmp/belfast_gazette.json

# 3. Full-text inside-book OCR search across 40M+ Internet Archive volumes
uv run scripts/open_archives_cli.py ia-fulltext \
  --query '"Drumlongfield" Cuthbertson' --limit 10 --output /tmp/ia_drumlongfield.json

# 4. Reverse street-address OCR search (bypasses misspelled immigrant surnames)
uv run scripts/open_archives_cli.py ia-address \
  --number "5745" --street "Vine" --city "Philadelphia" --limit 10 --output /tmp/ia_vine.json

# 5. Query Europeana pan-European collections
uv run scripts/open_archives_cli.py europeana \
  --query "Cuthbertson" --limit 15 --output /tmp/europeana.json

# 6. Verify historical places or notable figures via Wikidata SPARQL
uv run scripts/open_archives_cli.py wikidata \
  --entity "Drumlongfield" --limit 5 --output /tmp/wikidata_place.json
```

## Utility Scripts

### `openarch` — Live OpenArchieven.nl API
Searches Dutch provincial archives (*Zeeuws Archief*, *Groninger Archieven*,
*Stadsarchief Amsterdam*, *BHIC*, *Gelders Archief*, etc.). Always pass
`--place` separately from `--name` so exact town filtering succeeds (e.g.,
`--name "Keukelaere" --place "Hoek"` returns 1608 *Zeeuws Archief* baptisms!).

### `uk-gazette` — Official London, Edinburgh & Belfast Gazette JSON API
Searches statutory notices back to 1665 across England (`London`), Scotland
(`Edinburgh`), and Northern Ireland (`Belfast`). Particularly lethal for
1920s–1960s Northern Irish & Scottish estates where probate creditor notices
publish full townland addresses, death dates, and executors even when civil
indexes are closed!

### `ia-fulltext` & `ia-address` — Internet Archive Inside-Book & Reverse Address OCR
Searches OCR text inside digitized books, statutory land acts, city directories,
and newspapers. `ia-address` automatically generates cardinal-direction variants
(`"5745 Vine"`, `"5745 E Vine"`, `"5745 W Vine"`, etc.) so garbled surnames
never hide a household or business.

### `europeana` & `wikidata` — Pan-European Catalog & Knowledge Graph Verification
Finds obscure archival items across European institutions and verifies
historical entities, noble claims, or parish administrative changes cleanly.

## Fifteen Unconventional Brick-Wall Discovery Playbooks
1. **FAN-Club / Same-Block Neighbors:** Trace next-door neighbors, boarders,
   ship-manifest line neighbors, and wedding witnesses — chain migration put
   neighbors from the exact same European village on the exact same city block
   (e.g., `Randazzo` living immediately next door to `Salvatore Calderaro` on
   Vine St. corroborates his mother's Sicilian maiden name!).
2. **Microfilm Roll $O(\log N)$ Binary Search:** Jump across digitized NARA
   1900–1920 Soundex or scanned state vital-index PDFs when no web index exists.
3. **Reverse Street-Address & Employer Searches (`ia-address`):** Street numbers
   and mill/factory names don't suffer surname garbling in digitized directories
   or newspapers, and tracking when a spouse flips to `wid. of ...` narrows an
   unindexed death year to a 12-month window.
4. **Statutory Estate & Probate Notices (`uk-gazette`):** The Belfast, Edinburgh,
   and London Gazettes publish creditor notices naming deceased farmers, exact
   townlands, death dates, and next-of-kin/executors across Britain and Ulster.
5. **Pre-1922 Fire-Survivor Land Deeds (`ulster-scots-genealogy` → `irish-deeds`):**
   Ireland's Registry of Deeds (`1708–1929`) survived the 1922 Four Courts fire;
   marriage settlements and leases name fathers, sons, wives, and townlands
   centuries before civil registration began.
6. **Multi-Surname Micro-Geolocation (`italian-state-archives-genealogy` → `surname-triangulate`):**
   When an immigrant only wrote "Italy", intersect the commune-level heatmap
   distributions of the husband's and wife's (or next-door neighbor's) surnames
   to mathematically narrow the ancestral village to a handful of candidate towns!
7. **Digitized Graveyard & Monument Inscriptions (`historic-graves` + Cemetery Lot Cards):**
   One cemetery lot-owner card or Irish headstone survey reveals every family
   member and married daughter buried in the same plot.
8. **Ship-Manifest Margin Stamp Decoding (`District-File-Form505-Date`):**
   Handwritten 1930s–1940s INS lookup codes point straight to federal
   naturalization or USCIS Alien Registration (`C-File` / `A-File`) records.
9. **Social Security NUMIDENT (SS-5) & Sibling Backdoors:** Applications filed
   by immigrants or younger US-born siblings list both parents' full names
   (including mother's maiden name) and exact birth town.
10. **1942 WWII "Old Man's Draft" (born 1877–1897) & Pre-1925 US Passports:**
    Explicitly ask for exact birth village/province, employer, and next-of-kin
    (with photographs on pre-1925 passports).
11. **Valuation Revision Strike-Throughs & Intestate/Orphans' Court Heirs:**
    Land-occupancy transfers (`VAL/12/B`, county deeds, Orphans' Court partitions)
    prove succession even when no will was ever written.
12. **Parliamentary Statutes & Gazetteers (`ia-fulltext`):** Uncover county
    boundary realignments (like 6 & 7 William IV cap. 84 shifting Drumlongfield
    from Donegal to Fermanagh in 1836) that explain why one ancestor's records
    split across two counties!
13. **Military Conscription Rolls for Immigrant Brothers:** Male-only European
    conscription books (*Liste di Leva*, *Ruoli Matricolari*) name BOTH parents
    and exact village — unlocking a female ancestor's maiden name via her brother.
14. **Ulster & Scottish Regional Directories (`lennonwylie.co.uk`, `digital.nls.uk`):**
    Trace farmers, tradesmen, and smallholders across 19th–20th c. county
    almanacs and street directories.
15. **One-Place Townland Reconstruction + Genetic Genealogy (Y-DNA / Leeds):**
    Reconstruct every family in a small townland or village and pair with
    Big-Y / autosomal shared-match clustering where 1700s records burned.

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/open_archives_books_ratelimit.lock`).

## Common Mistakes
1. **Putting the town inside `--name` on OpenArchieven.nl:** Always split `--name` and `--place` (`eventplace`), or OpenArchieven returns 0 results.
2. **Using `archive.org/advancedsearch.php` expecting inside-book OCR hits:** `advancedsearch.php` searches metadata only; use `ia-fulltext` / `ia-address` (`service_backend=fts`) to search inside page text.
3. **Treating a surname heatmap or Gazette namesake as proof:** Always cross-check dates, ages, townlands, and kin against primary records before upgrading above Grade C.

## Five Newly Wired Live Zero-Key Open APIs (Books, Medical, Open Datasets & Wikisource)

In addition to `openarch`, `ia-fulltext`, `ia-address`, `uk-gazette`, `europeana`, and `wikidata`, `scripts/open_archives_cli.py` now includes five live-verified HTTP 200 zero-key subcommands:

1. **Open Library (`open-library`)** — Searches digitized county histories, family genealogies, and returns OCLC numbers to pivot straight into HathiTrust:
   ```bash
   uv run scripts/open_archives_cli.py open-library --query "Cuthbertson genealogy" --limit 10 --output /tmp/ol.json
   ```
2. **HathiTrust Bibliographic API (`hathitrust-oclc`)** — Checks full-view/public-domain availability across 18M+ digitized university-library volumes by OCLC number:
   ```bash
   uv run scripts/open_archives_cli.py hathitrust-oclc --oclc 424023 --output /tmp/ht.json
   ```
3. **Wellcome Collection API (`wellcome`)** — Searches historical Bills of Mortality, parish/hospital/asylum registers, colonial medical reports, and IIIF manuscripts:
   ```bash
   uv run scripts/open_archives_cli.py wellcome --query "bills of mortality" --limit 10 --output /tmp/wellcome.json
   ```
4. **Zenodo Open Research Datasets (`zenodo-datasets`)** — Discovers CC-licensed bulk historical demography, surname-geolocation, vagrant, and parish-HTR datasets (including CompGen FOKO `61683`, Cape Historical `23935169`, Historically Irish Surnames `20985`, Middlesex Vagrant Lives `13103`, PARESv3 HTR `15719530`, Ancient DNA on the Map `24136690`):
   ```bash
   uv run scripts/open_archives_cli.py zenodo-datasets --query "parish register" --limit 10 --output /tmp/zenodo.json
   ```
5. **Multilingual Wikisource (`wikisource`)** — Searches digitized biographical dictionaries and historical texts across `en`, `de`, `fr`, `it`, `pl`, `es`, `ru`, and `nl`:
   ```bash
   uv run scripts/open_archives_cli.py wikisource --query "Cuthbertson" --lang en --limit 10 --output /tmp/ws.json
   ```
