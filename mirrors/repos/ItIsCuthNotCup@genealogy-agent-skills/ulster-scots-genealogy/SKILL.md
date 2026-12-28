---
name: ulster-scots-genealogy
description: >-
  Bridges the 1922 Dublin Four Courts fire and pre-1864 Irish record gap across
  Counties Fermanagh, Donegal, Tyrone, Wexford, and Lowland Scotland. Queries
  live PRONI Will Calendars (apps.proni.gov.uk), Registry of Deeds Ireland
  1708-1929 (irishdeedsindex.net — survived the 1922 fire!), HistoricGraves.com
  digitized headstone inscriptions, and IGP-Web/FailteRomhat county church,
  burial, Griffith, and Flaxgrower transcripts with automatic Ulster-Scots
  spelling-drift regexes (Cuthbertson/Culbertson/Culvertson/Cutherbertson,
  Fife/Fyffe, Nickle/Nicholl/McNicholl), plus Scottish Commissariot Testament
  (SRS) & 1608-1796 Ulster Plantation migration analysis.
---

# Ulster-Scots, PRONI, Registry of Deeds & Scottish Archival Bridge

## Overview
Because the 1922 Four Courts fire destroyed most 19th-century Irish censuses
and pre-1858 probate originals, Ulster-Scots genealogy relies on **surviving
parallel record classes**:
- **PRONI Will Calendars & Will Books (`1858–1965`)** and **Valuation Revision Books (`VAL/12/B`)**
- **Registry of Deeds Ireland (`1708–1929`, `irishdeedsindex.net`)** — completely
  survived the 1922 fire! Leases, mortgages, land conveyances, and **marriage
  settlements** explicitly naming fathers, sons, wives, and townlands back to 1708.
- **HistoricGraves.com** — GPS-tagged community headstone transcriptions across Ireland.
- **Local Church of Ireland & Presbyterian transcripts (`IGP-Web`)**, Tithe
  Applotments (`1823–1837`), Griffith's Valuation (`1848–1864`), Ulster
  directories (`lennonwylie.co.uk`), `1796` Flax Growers List, `1663–1666`
  Hearth Money Rolls, `1630–1631` Ulster Muster Rolls, and Scottish Commissariot
  Testaments (`CC9/7` Glasgow, Edinburgh, Ayr, Dumfries, Lauder).

## Dependencies
- `uv` (to run `scripts/ulster_scots_cli.py`)
- `surname-reverse-engineering` (for full spelling-drift variants)
- `open-archives-and-books` (for Belfast/Edinburgh Gazette probate notices & IA statutory acts)
- `us-vital-census-bridge` (for tracing emigrant siblings in PA/Ontario/Australia)

## Quick Start
```bash
# 1. Query PRONI Will Calendars (live ASP.NET WebForms search)
uv run scripts/ulster_scots_cli.py proni-wills \
  --surname "Fyfe" --keywords "Fermanagh" --limit 25 --output /tmp/proni_fyfe.json

# 2. Query Registry of Deeds Ireland (1708-1929 fire survivor!)
uv run scripts/ulster_scots_cli.py irish-deeds \
  --surname "Fife" --residence "Fermanagh" --start-year 1700 --end-year 1900 \
  --limit 25 --output /tmp/deeds_fife.json

# 3. Fetch full Registry of Deeds memorial abstract (all parties & townlands)
uv run scripts/ulster_scots_cli.py irish-deeds \
  --memorial "101090" --limit 10 --output /tmp/memorial_101090.json

# 4. Search HistoricGraves.com headstone inscriptions
uv run scripts/ulster_scots_cli.py historic-graves \
  --query "Cuthbertson" --limit 20 --output /tmp/graves_cuthbertson.json

# 5. Scan an IGP-Web parish or census page with automatic spelling-drift matching
uv run scripts/ulster_scots_cli.py igp-scan \
  --url "https://www.igp-web.com/IGPArchives/ire/fermanagh/churches/tubrid-bur-old.html" \
  --surname "Cuthbertson" --limit 50 --output /tmp/tubrid_burials.json
```

## Utility Scripts

### `proni-wills` — Live PRONI Will Calendars (`apps.proni.gov.uk`)
Submits ASP.NET ViewState-authenticated searches against PRONI's open Will
Calendar index and captures testator, death date, grant date, townland, and
calendar abstract (pointing directly to digitized PRONI Will Book scans).

### `irish-deeds` — Registry of Deeds Ireland (`irishdeedsindex.net`, 1708–1929)
Queries volunteer-indexed memorials from the Dublin Registry of Deeds (which
escaped the 1922 Four Courts fire). Supports surname, forename, county/townland
residence, year span, `--marriage-only` marriage-settlement filtering, and full
party-by-party memorial extraction via `--memorial <number>`.

### `historic-graves` — Digitized Irish Headstone Inscriptions (`historicgraves.com`)
Searches transcribed graveyard monuments across Ireland, capturing graveyard
location, inscriptions, death dates, and townland addresses.

### `igp-scan` — Spelling-Drift Transcript Scanner (`igp-web.com`, `failteromhat.com`)
Automatically expands Ulster-Scots drift families — e.g., searching
`Cuthbertson` automatically matches `Cuthbertson`, `Culbertson`, `Culvertson`,
`Cutherbertson`, `Cudbertson`, and `Coulbert` — preventing misses like the
1901 Fermanagh census where all 13 county entries were spelled `Cutherbertson`!

## Four-Stage Ulster-Scots Research Workflow
1. **Lock the Exact Townland (Not Just County):** In Ireland, a townland
   (e.g., *Drumlongfield*, *Grouse Lodge*, *Makenny*, *Glenagarran*, *Corlave*,
   *Tievemore*) is the primary identifier. Cross-reference parish registers,
   Registry of Deeds memorials, witnesses, and `VAL/12/B` land-occupancy changes
   on the exact same townland.
2. **Exploit Reciprocal Witnesses, Marriage Settlements & Rare Middle Names:**
   Parallel middle names in the same year and townland (e.g., `1856 John Caldwell
   Cuthbertson` + `1856 John Caldwell Knox` + `1859 Caldwell Hamilton` beside
   `Mary Anne Caldwell` of Drumlongfield) and Registry of Deeds marriage
   settlements uncover hidden maternal links (`Grade B/C` clues).
3. **Trace Pre-1800 Surname Geography Honestly:** Map Scottish Lowland surname
   clusters (North Ayrshire, Kintyre, Glasgow/Renfrewshire, Lothians, Borders
   Commissariot testaments) → 1608–1631 Plantation/Muster → 1641 Depositions →
   1663–66 Hearth Money → 1708+ Registry of Deeds → 1796 Flax Growers, **always
   labeling regional context separately from direct father-to-son pedigree links**
   unless a specific document crosses the c. 1665–1790 gap.
4. **Pair With Official Belfast/Edinburgh Gazette Notices:** Use
   `open-archives-and-books` (`uk-gazette --edition Belfast`) to catch statutory
   probate creditor notices naming executors and exact death dates!

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/ulster_scots_ratelimit.lock`).

## Common Mistakes
1. **Searching only `Cuthbertson` in 1901 Fermanagh or 1879–1890 civil births:** One couple's 6 children can span `Culvertson`, `Culbertson`, `Cuthbertson`, and `Cutherbertson` in a single decade.
2. **Ignoring the Registry of Deeds because you think "everything burned in 1922":** The Registry of Deeds (1708–present) was housed at Henrietta Street, NOT the Four Courts, and survived intact!
3. **Treating surname origin as proven descent:** Scottish Commissariot testaments prove *where* a surname clustered before the Plantation, not a direct grandfather link without bridging parish/estate records.

## National Library of Scotland Open Directories (`DOCUMENTED`)

- **NLS Scotland Data Foundry (`https://data.nls.uk/`, CC0 / Public Domain):** 700+ OCR-searchable **Scottish Post Office Directories (1773–1911)** covering Glasgow, Ayrshire, Renfrewshire, Lanarkshire, and Edinburgh — ideal for tracing Lowland Scottish cousins who stayed behind or migrated back across the North Channel from Ulster (download via browser as datacenter GET returns HTTP 405).
