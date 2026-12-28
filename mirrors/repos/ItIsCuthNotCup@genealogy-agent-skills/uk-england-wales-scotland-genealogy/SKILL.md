---
name: uk-england-wales-scotland-genealogy
description: >-
  Evidence-first genealogy protocol for England, Wales, Scotland, Channel Islands
  (Jersey, Guernsey), and Isle of Man. Queries live open JSON APIs for The
  Gazette (London, Edinburgh & Belfast, 1665-present), the Dictionary of
  National Biography (Wikisource API), and Wikidata UK/ODNB/TNA identifiers,
  paired with deterministic tools for England & Wales GRO reference decoding
  (1 Jul 1837+, Q3 1911/Q1 1912, 1866 death ages, 1852 district renumbering,
  £3 digital images), Scotland statutory registration & the "1855 Golden Year",
  pre-1752 Lady Day double-dating (plus Scotland's 1600 Jan-1 shift & Sept 2 ->
  Sept 14, 1752 skip), English/British regnal years, and strict firewalls for
  1841 census age-rounding, Welsh patronymics (ap/ferch), and TNA RG 4/5/6/8
  non-conformist registers.
---

# UK Genealogy (England, Wales, Scotland, Channel Islands & Isle of Man)

## Overview
British Isles genealogy is **jurisdiction-split**: England & Wales share one statutory civil registration and probate framework, **Scotland** maintains an entirely separate legal, parish, probate, and registration system (beginning 18 years later, with far richer kinship fields), and the **Channel Islands** and **Isle of Man** are Crown Dependencies excluded from both England & Wales GRO and the 1939 National Register (`RG 101`).

Use `scripts/uk_genealogy_cli.py` to:
1. Query **verified live HTTP 200 JSON APIs** (`uk-gazette`, `dnb-search`, `wikidata-uk`).
2. Decode **GRO Birth/Marriage/Death index references** and Scotland statutory rules (`gro-decode`).
3. Convert **Pre-1752 Julian / Old Style Lady Day dates**, **Scotland's 1600 Jan-1 transition**, **Sept 2 -> Sept 14, 1752**, and **English/British Regnal Years** (`uk-date-convert`).
4. Route searches accurately across **England, Wales, Scotland, Channel Islands & Isle of Man** (`route-uk`).

## Dependencies
- `uv` (to run `scripts/uk_genealogy_cli.py`, 100% Python 3.10+ stdlib-only, zero third-party packages)
- Pair with `genealogy-gps-research` (proof standards & living-person privacy)
- Pair with `ulster-scots-genealogy` (Scottish-to-Ulster migration, Ayrshire/Lanarkshire/Borders Commissariots)
- Pair with `surname-reverse-engineering` (dialect & patronymic surname variants)

## Quick Start
```bash
# 1. Search The Gazette (London, Edinburgh, Belfast, 1665-present) — LIVE HTTP 200
uv run scripts/uk_genealogy_cli.py uk-gazette \
  --query "Cuthbertson" --edition edinburgh --start-year 1900 --end-year 1980 \
  --limit 10 --output /tmp/uk_gazette.json

# 2. Search Dictionary of National Biography (1885-1900) via Wikisource API — LIVE HTTP 200
uv run scripts/uk_genealogy_cli.py dnb-search \
  --query "Robert Burns" --fetch-extract --limit 5 --output /tmp/uk_dnb.json

# 3. Resolve Wikidata UK biographical dates, parents, spouses & ODNB/TNA IDs — LIVE HTTP 200
uv run scripts/uk_genealogy_cli.py wikidata-uk \
  --query "Robert Burns" --limit 5 --output /tmp/uk_wikidata.json

# 4. Decode England & Wales GRO reference (1837+, Q3 1911, 1866, 1852, £3 digital image)
uv run scripts/uk_genealogy_cli.py gro-decode \
  --event birth --year 1888 --quarter Q4 --volume 10b --page 412 \
  --district "Newcastle upon Tyne" --output /tmp/uk_gro.json

# 5. Check Scotland "1855 Golden Year" statutory rules
uv run scripts/uk_genealogy_cli.py gro-decode \
  --jurisdiction scotland --event birth --year 1855 --output /tmp/uk_scot_1855.json

# 6. Convert Pre-1752 Lady Day double-date or look up an English/British Regnal Year
uv run scripts/uk_genealogy_cli.py uk-date-convert \
  --date "14 Feb 1684/5" --jurisdiction england-wales --output /tmp/uk_date.json
uv run scripts/uk_genealogy_cli.py uk-date-convert \
  --regnal "14 Eliz I" --output /tmp/uk_regnal.json

# 7. Route research across Wales (with Welsh patronymic firewall), Scotland, or Crown Dependencies
uv run scripts/uk_genealogy_cli.py route-uk \
  --jurisdiction wales --year-from 1750 --year-to 1940 \
  --surname "Williams" --county "Carmarthenshire" --output /tmp/uk_route.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Source | Coverage | Status | Notes |
|---|---|---|---|
| `uk-gazette` (`thegazette.co.uk/all-notices/notice/data.json`) | London, Edinburgh & Belfast Gazettes (`1665–present`) | `VERIFIED` | Live HTTP 200 JSON API; statutory probate creditor notices, bankruptcies, officer commissions, name changes (`--deceased-estates`, `--name-change`, `--edition`). |
| `dnb-search` (`en.wikisource.org/w/api.php`) | Dictionary of National Biography (`1885–1900` & Supplements) | `VERIFIED` | Live HTTP 200 MediaWiki JSON API; prioritizes actual biography entries (`Last, First`) and extracts clean plain text (`--fetch-extract`). |
| `wikidata-uk` (`www.wikidata.org/w/api.php`) | UK / Scottish / Welsh historical figures | `VERIFIED` | Live HTTP 200 JSON API; returns birth/death dates & places, parents, spouses, Oxford DNB (`P1415`), TNA (`P3029`), History of Parliament (`P1614`), The Peerage (`P4638`). |
| **GRO Online** (`gro.gov.uk`) & **FreeBMD** (`freebmd.org.uk`) | England & Wales Civil B/M/D (`1 Jul 1837–present`) | `DOCUMENTED` | £3 instant digital images on `gro.gov.uk` for **Births (1837–1924)** and **Deaths (1837–1957)**; Marriages remain £12.50 paper certificates. Decoded deterministically via `gro-decode`. |
| **ScotlandsPeople** (`scotlandspeople.gov.uk`) | Scotland Statutory (`1 Jan 1855+`), OPRs (`1553–1854`), Censuses (`1841–1921`), Wills (`1513–1925`), Kirk Sessions | `DOCUMENTED` | Free index search; pay-per-view credits for original register images (requires browser/account; no open REST API). |
| **The National Archives (Kew)** (`discovery.nationalarchives.gov.uk`) | `PROB 11` PCC Wills (`1384–1858`), `WO 97` / `WO 372` Military, `ADM` Navy, `C` Chancery, `RG 4/5/6/8` Non-Conformist, `MH 12` Poor Law, `RG 101` 1939 Register | `DOCUMENTED` | TNA Discovery REST API (`/API/search/v1/records`) returned **HTTP 503 Service Unavailable** during live testing and is therefore NOT shipped as a live CLI subcommand. |
| **CWGC** (`cwgc.org`) | Commonwealth War Graves Commission (WWI & WWII) | `DOCUMENTED` | Protected by an Azure WAF JS challenge against CLI HTTP requests; inspect in a standard browser rather than scraping. |
| **Principal Probate Registry** (`probatesearch.service.gov.uk`) | England & Wales Probate Calendar (`12 Jan 1858–present`) | `DOCUMENTED` | Names executors, exact death date, last address, and estate value. |
| **National Library of Wales** (`library.wales`, `newspapers.library.wales`) | Welsh Pre-1858 Probate Indexes, Bishop's Transcripts, Great Sessions (`1542–1830`), Welsh Newspapers (`1804–1919`) | `DOCUMENTED` | Free online Welsh probate index (Bangor, St Asaph, St Davids, Llandaff, Brecon, Hawarden) and free historical Welsh newspapers. |
| **Channel Islands & Isle of Man** (`jerseyheritage.org`, `priaulxlibrary.co.uk`, `imuseum.im`) | Jersey Civil (`1842+`), Guernsey Civil (`1840+`), Manx Civil (`1878+` B/D, `1849/1884` M), 1940–45 Occupation Cards | `DOCUMENTED` | Crown Dependencies are excluded from England & Wales GRO and `RG 101` 1939 Register. |

---

## Jurisdictional Playbooks

### 1. England & Wales Civil Registration (`gro-decode`)
- **Start Date (`VERIFIED`):** **1 July 1837** (Q3 / Sep 1837 was the first quarter). Anything earlier requires Parish Registers (`1538+`), Bishop's Transcripts (`1598+`), or TNA Non-Conformist registers (`RG 4/5/6/8`).
- **42-Day Registration Lag:** Because parents had 42 days to register a birth, a child born in mid-November or December routinely appears in **Q1 (Mar)** of the *following* calendar year.
- **1852 Registration District Renumbering:** Before 1 Jan 1852, GRO volumes used **Roman numerals (`I`–`XXVII`)**; from 1852–1946 they used **Arabic numerals + letter (`1a`–`11b`)**.
- **1866 Death Age Column:** Legacy quarterly GRO Death indexes added **age at death** in **1866** (`gro.gov.uk`'s modernized online index displays age back to 1837).
- **Q3 1911 & Q1 1912 Index Expansion:** **Q3 1911** added **mother's maiden surname** to GRO Birth indexes (`gro.gov.uk` digitized index extracts it back to 1837); **Q1 1912** added **spouse surname** to GRO Marriage indexes.
- **1969 & 1984 Milestones:** Exact date of birth added to Death indexes in **1969**; quarterly indexing replaced by annual/monthly indexing in **1984**.

### 2. Scotland (`ScotlandsPeople` & National Records of Scotland)
- **Start Date:** **1 January 1855** (18 years after England & Wales).
- **The "1855 Golden Year":** Certificates from **1855 ONLY** captured extraordinary detail dropped in 1856:
  - *1855 Births:* Parents' ages, parents' birthplaces, date & place of parents' marriage, and number of previous children (living and deceased).
  - *1855 Marriages:* Birthplaces, ages, usual residences, both sets of parents & occupations, previous marriages/issue.
  - *1855 Deaths:* Birthplace, length of residence in parish/district, parents' names, spouse & children's names/ages, and exact burial ground.
- **1855 & 1861+ Kinship Advantage:** Scottish birth certificates (1855 and 1861+) always record the **date and place of parents' marriage**; Scottish death certificates (1855+) always record **both parents' names including mother's maiden surname**!
- **Pre-1855 Records:**
  - **Old Parish Registers (OPRs, 1553–1854):** Church of Scotland only; uneven survival, burials often omitted, and mothers' names omitted in some early parishes.
  - **Irregular Border Marriages:** Check **Gretna Green, Coldstream, and Lamberton** registers for English/Scottish elopements (`1754–1856`).
  - **Kirk Session Minutes:** Local church court discipline (fornication/paternity cases, illegitimacy fines, poor relief) — critical when baptisms are missing.
  - **Commissariot Testaments (`CC`, 1513–1823) & Sheriff Court Wills (`SC`, 1824+):** Distinguish *Testament Testamentar* (will left) from *Testament Dative* (intestate inventory naming executors/creditors).
  - **Register of Sasines (`1617+`):** Heritable property deeds & marriage contracts involving land.

### 3. Censuses (`1841–1921`) & 1939 Register
- **1841 Census (`6 June 1841`):** Ages **15 and over were rounded DOWN to the nearest multiple of 5** (e.g., age 29 recorded as `25`, age 44 as `40`), relationships to head were **not stated**, and birthplace was only `Y`/`N` (same county) or `S`/`I`/`F` (Scotland/Ireland/Foreign).
- **1851–1921 Censuses:** Exact ages, exact relationship to head, marital status, occupation, and **parish & county of birth** (`1911` adds years married, total children born alive, living, and deceased; `1921` adds employer name & workplace address).
- **1931 & 1941 Censuses:** The **1931 England & Wales** census was destroyed by a **1942 WWII fire** in Hayes, Middlesex (**1931 Scotland survived** and is due for release after 100 years in 2031–2032); **no census was taken in 1941**.
- **1939 Register (`29 Sep 1939`, `RG 101`):** Covers England & Wales ONLY; records **exact dates of birth** and later NHS surname updates (especially married women's subsequent surnames up to 1991). Closed for living individuals under 100 years old unless death is confirmed.

### 4. Poor Law, Parish Chest & Non-Conformists
- **Parish Chest (`1662–1834`):** **Settlement Examinations**, **Removal Orders**, **Bastardy Bonds**, and **Apprenticeship Indentures** in County Record Offices often preserve verbatim multi-decade biographies (birthplace, former employers, marriage date/place, children) for landless laborers who left no wills!
- **New Poor Law Unions (`1834–1930`):** Workhouse admission/discharge books + TNA `MH 12` correspondence.
- **Non-Conformist Registers (`RG 4 / RG 5 / RG 6 / RG 8`):** Baptists, Independents, Presbyterians, Methodists, and Quakers (`RG 6`) surrendered ~7,000+ registers to the Crown in 1840/1857 — if an ancestor vanishes from Anglican parish books between 1650 and 1837, search TNA `RG 4–8`!

---

## Traps & Myths Firewall
1. **The Pre-1752 Lady Day Off-by-One Bug (`uk-date-convert`):**
   - In **England, Wales & Ireland**, New Year's Day was **25 March (Lady Day)** until **1752**. Thus `14 Feb 1684` in an English parish register or PCC will actually fell in historical year **1685** (`14 Feb 1684/5`).
   - **Scotland switched to 1 January in 1600!** So `14 Feb 1684` in a Scottish OPR is **1684** (NOT 1685), though Scotland stayed on the Julian calendar until 1752.
   - **The 1751 English Short Year:** `1751` in England/Wales had **NO Jan 1 – Mar 24** (`24 Mar 1750/1` -> `25 Mar 1751` -> `31 Dec 1751` -> `1 Jan 1752`).
   - **The 1752 11-Day Skip:** Across all of Britain & Ireland, **Wednesday 2 September 1752** was followed directly by **Thursday 14 September 1752**. Any cited British event dated 3–13 September 1752 is a transcription or conversion error!
2. **Welsh Patronymics (`ap` / `ferch` / `ab`) Trap:** Rural Welsh families did NOT adopt fixed hereditary surnames until the **late 1700s–1830s**. An `Evan ap Rhys` could father `John Evans` or `John Price`, whose son might be `David Jones`! Trace by **parish, farm name, patronymic chain, and NLW pre-1858 probates**, never by static surname assumption.
3. **1841 Census Age-Rounding Trap:** Never reject a candidate ancestor because their 1841 census age is 1–4 years lower than expected — enumerators were instructed to round ages 15+ **down** to the nearest 5.
4. **Channel Islands & Isle of Man Exclusion:** Neither the Channel Islands nor the Isle of Man appear in England & Wales GRO indexes or the `RG 101` 1939 Register. Check Jersey Archive (`1842+`), Guernsey Greffe (`1840+`), German Occupation ID cards (`1940–45`), and Manx iMuseum (`1878+`).
5. **Charles II Regnal Numbering:** Upon the 1660 Restoration, Charles II backdated his reign to **30 January 1649** (`1648/9 OS`), so **1660 = 12 Chas II** (skipping the 1649–1660 Interregnum in regnal numbers).

## Rate Limiting
All live HTTP requests in `scripts/uk_genealogy_cli.py` use a cross-process `fcntl` file lock (`/tmp/uk_genealogy_ratelimit.lock`) enforcing a polite **1 request/second** ceiling with Wikimedia-compliant `User-Agent` headers and exponential backoff on `429`/`5xx`.

## Live Old Bailey Online API & Open British/Scottish Bulk Datasets

### 1. Live Old Bailey Online Trial Search (`old-bailey`, 1674–1913)
Queries the Digital Humanities Institute JSON API (`https://www.dhi.ac.uk/api/data/oldbailey_record`, HTTP 200 zero-key) across **203,163** London & Middlesex criminal trials with verbatim full text and direct GIF page-scan URLs:
```bash
uv run scripts/uk_genealogy_cli.py old-bailey --query "Cuthbertson" --limit 10 --output /tmp/old_bailey.json
```
Always inspect `scan_images` to verify verbatim parish residences, occupations, witness relationships, and ages.

### 2. High-Value Open Bulk Datasets (`DOCUMENTED` — Browser / Direct Download)
- **National Library of Scotland Data Foundry (`https://data.nls.uk/`, CC0 / Public Domain):** 700+ digitized **Scottish Post Office Directories (1773–1911)** with full-text OCR, *Gazetteer of Scotland*, *Scottish Book Trade Index*, and *Scots Abroad* (note: automated datacenter GET returns HTTP 405; download cleanly in browser).
- **Middlesex Vagrant Lives 1777–1786 (`https://zenodo.org/records/13103`, CC-BY-4.0):** 14,789 pauper/vagrant settlement examinations naming birth parishes and family ties across England, Scotland, and Ireland.
- **Wellcome Collection Bills of Mortality & Hospital Registers (`open_archives_cli.py wellcome`):** Live zero-key JSON API for historical London/Glasgow Bills of Mortality and asylum/hospital registers.
