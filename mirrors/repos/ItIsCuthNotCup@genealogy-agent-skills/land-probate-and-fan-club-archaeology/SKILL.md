---
name: land-probate-and-fan-club-archaeology
description: >-
  Evidence-first land, probate, urban street-renumbering, and FAN-club (Friends,
  Associates, Neighbors) archaeology workflow. Queries live HTTP 200 APIs for
  ZERO-CLOUDFLARE Library of Congress Sanborn Fire Insurance Maps via AWS Open
  Data S3 (sanborn-s3: 50,600 maps & 440k JPEGs with instant per-state CSV
  filtering, sheet listing & verified JPEG download), www.loc.gov Sanborn JSON
  (w/ LOC_USER_AGENT allowlist + 1-hr 403/429 breaker), Internet Archive City
  Directories / Probate Indexes / County Plat Atlases, US Census Address
  Geocoder & OpenStreetMap Nominatim proximity, and Official UK Gazette
  statutory estate notices; plus deterministic PLSS federal land decoding,
  Elizabeth Shown Mills FAN-matrix kinship scoring, exact fractional intestate
  heir devolution, and probate/chancery/burned-county/street-renumbering
  playbooks.
---

# Land, Probate, Street-Renumbering & FAN-Club Archaeology

## Overview
When vital certificates are missing, destroyed, or silent on a wife's maiden name or an immigrant's European village, breakthroughs live in **property, estate packets, and social networks**:
1. **Land & Plat Archaeology (`sanborn-s3` + `plss-decode` + `ia-directories`):** Federal Homestead Final Certificate files (NARA RG 49), county plat atlases, metes-and-bounds surveys, and **ZERO-CLOUDFLARE Sanborn Fire Insurance Maps on AWS Open Data S3 (`50,600` maps, `440k` direct sheet JPEGs)** prove exact residence, citizenship, adjoining in-laws, and multi-family tenement blocks.
2. **Loose Probate & Chancery Forensics (`probate-playbook` + `uk-gazette` + `heir-devolution`):** Recorded will books capture only a fraction of estate clues. Loose estate packets (receipts signed by married daughters' husbands, vendue buyer lists, doctor bills), equity/chancery partition suits (listing every heir and their out-of-state town), dower releases, and annual tax-list vanishing years solve brick walls even when an ancestor died intestate — or when a county courthouse burned.
3. **Elizabeth Shown Mills's FAN-Club & Same-Tenement Matrix (`fan-matrix` + `us-census-geocode` + `geocode`):** Scoring co-occurrences across independent record classes (`sponsor` + `bondsman`, `boarder` + `informant`, `neighbor` across two censuses) exposes hidden married sisters, maternal surnames, and chain-migration origin villages.

## Dependencies
- `uv` (to run `scripts/land_probate_cli.py`, 100% Python 3.10+ stdlib-only, zero third-party packages)
- Pair with `genealogy-gps-research` (GPS `A/B/C/D` proof grading & living-privacy redaction), `us-vital-census-bridge` (1950 Census IIIF & emigrant siblings), `open-archives-and-books` (`ia-fulltext` / `ia-address` OCR & zero-Cloudflare `loc-sru`), `ulster-scots-genealogy` (Irish Registry of Deeds 1708–1929), and `uk-england-wales-scotland-genealogy`.

---

## Quick Start

```bash
# 1a. ZERO-CLOUDFLARE Sanborn Fire Insurance Maps via AWS Open Data S3 (50,600 maps, 440k JPEGs — LIVE HTTP 200!)
uv run scripts/land_probate_cli.py sanborn-s3 \
  --state PA --city "Philadelphia" --year-from 1910 --year-to 1925 --digitized-only --limit 5
# List every sheet JPEG for a volume and download Sheet 1 (Key/Index Map) with magic-byte & SHA-256 verification:
uv run scripts/land_probate_cli.py sanborn-s3 \
  --state PA --list-sheets sanborn07490_001 --download-dir /tmp/sanborn --max-sheets 1

# 1b. Optional www.loc.gov Sanborn JSON API (honors LOC_USER_AGENT env var, <=1 req/5s & shared 1-hr 403/429 breaker)
uv run scripts/land_probate_cli.py sanborn-maps \
  --city "Philadelphia" --state "Pennsylvania" --year 1916 \
  --limit 5 --output /tmp/sanborn_phila.json

# 2. Query Internet Archive City Directories, Probate Indexes & County Plat Atlases — LIVE HTTP 200
uv run scripts/land_probate_cli.py ia-directories \
  --place "Philadelphia" --kind directory --year-from 1880 --year-to 1920 \
  --limit 10 --output /tmp/ia_phila_dirs.json

# 3. Geocode historic street addresses & measure neighbor proximity — LIVE HTTP 200
uv run scripts/land_probate_cli.py geocode \
  --query "5745 Vine St, Philadelphia, PA" \
  --compare "5624 Vine St, Philadelphia, PA" \
  --countrycodes us --output /tmp/geocode_vine.json

# 4. Query Official UK Gazette statutory estate notices (1665–present) — LIVE HTTP 200
uv run scripts/land_probate_cli.py uk-gazette \
  --query "Cuthbertson" --edition edinburgh --deceased-estates \
  --limit 10 --output /tmp/gazette_estates.json

# 5. Decode US PLSS legal land descriptions & test adjoining-tract geometry
uv run scripts/land_probate_cli.py plss-decode \
  --description "W1/2 NW1/4 Sec 14 T12N R4E 3rd PM" \
  --compare "E1/2 NE1/4 Sec 15 T12N R4E 3rd PM" \
  --output /tmp/plss_adjoining.json

# 6. Score FAN-Club co-occurrence, persistence & kinship priority from JSON records
uv run scripts/land_probate_cli.py fan-matrix \
  --input /path/to/fan_records.json --target "Salvatore Calderaro" \
  --output /tmp/fan_matrix_out.json

# 7. Generate jurisdiction-specific probate, burned-county & street-renumbering playbook
uv run scripts/land_probate_cli.py probate-playbook \
  --jurisdiction urban-tenement --city "Chicago" --year 1905 \
  --output /tmp/playbook_chicago.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Resource | Coverage | Status | Notes |
| --- | --- | --- | --- |
| **`sanborn-s3` (`loc-sanborn-maps.s3.us-west-2.amazonaws.com`)** | **US, Canada, Mexico & Cuba Sanborn Fire Insurance Maps (`1867–1970`, 50,600 maps / 440k JPEGs)** | `VERIFIED` | **PREFER THIS!** Live HTTP 200 **ZERO-CLOUDFLARE AWS Open Data S3**. Downloads fast per-state `metadata.csv` (~1–4 MB, cached 24h), lists every sheet JPEG via S3 XML, and downloads magic-byte-verified JPEGs (`FF D8 FF`) with SHA-256! |
| `sanborn-maps` (`loc.gov/collections/sanborn-maps/?fo=json`) | US & Canada Sanborn Fire Insurance Maps (`1867–1970`) | `VERIFIED` | Live HTTP 200 JSON API; honors `LOC_USER_AGENT` env var (`ask.loc.gov/dataservices`), `<= 1 req/5s` pacing, and shared 1-hr `403`/`429` circuit breaker (`/tmp/loc_gov_circuit_breaker.json`). |
| `ia-directories` (`archive.org/advancedsearch.php`) | Digitized City Directories, Probate Indexes, County Plat Atlases | `VERIFIED` | Live HTTP 200 JSON API for volume/metadata discovery (`--kind directory`, `probate`, `atlas`, `all`). Pair with `open-archives-and-books` (`ia-fulltext` / `ia-address`) for inside-page OCR search. |
| `geocode` (`nominatim.openstreetmap.org/search`) | Global street-address geocoding & neighbor distance | `VERIFIED` | Live HTTP 200 JSON API with custom `User-Agent` & `1 req/s` lock. `--compare` computes exact Haversine distance (meters/feet/miles), urban-block estimate, and same-street flag. |
| `us-census-geocode` (`geocoding.geo.census.gov`) | US street-address geocoding + Census county/tract/block | `VERIFIED` | Live HTTP 200 official US Census Bureau Geocoder JSON API (zero key). |
| `uk-gazette` (`thegazette.co.uk/all-notices/notice/data.json`) | London, Edinburgh & Belfast Gazettes (`1665–present`) | `VERIFIED` | Live HTTP 200 JSON API. Surfaces statutory deceased-estate creditor notices naming exact death dates, last addresses, and executors. |
| **BLM General Land Office (`glorecords.blm.gov`)** | US Federal Land Patents, Survey Plats, Field Notes & Tract Books | `DOCUMENTED` | ASP.NET WebForms portal; direct CLI probe hit local TLS issuer failure (`CERTIFICATE_VERIFY_FAILED`) and JS-rendered search forms. Inspect in browser; use `plss-decode` first to extract Section/Township/Range/Meridian & tract geometry. |
| **NARA RG 49 Land Entry Case Files** (`archives.gov`) | Homestead Final Certificates, Cash Entries, Bounty-Land Warrants | `DOCUMENTED` | Original paper packets (not all digitized online) hold sworn citizenship proof, family size, residence dates, and **affidavits of 2–4 witness neighbors**. |
| **FamilySearch Full-Text Search** (`familysearch.org/en/search/full-text/`) | 2B+ unindexed US/global deeds, probate packets, wills & court books | `DOCUMENTED` | Use read-only in a signed-in browser session (`+surname` and `"exact phrase"`); never scrape or automate bulk requests. |

---

## Deterministic Tool Reference

### 1. `plss-decode` — US Public Land Survey System Geometry & Adjacency
Parses aliquot land descriptions (e.g., `"W1/2 NW1/4 Sec 14 T12N R4E 3rd PM"` or `"NW1/4 SW1/4 NE1/4 Sec 22 T4S R8W"`):
- **Exact Acreage Calculation:** Applies aliquot divisions right-to-left (outermost to innermost) on a 640-acre (`1×1 mile`) section (`1/2 = 320`, `1/4 = 160`, `1/2 1/4 = 80`, `1/4 1/4 = 40`, `1/4 1/4 1/4 = 10` acres).
- **Normalized Section Coordinates (`[x0, x1, y0, y1]`):** `x` runs `0.0` (West) → `1.0` (East); `y` runs `0.0` (South) → `1.0` (North), plus exact width/height in miles, feet (`5,280 ft/mi`), and surveyor's chains (`80 chains/mi`).
- **6×6 Boustrophedon Township Grid & Cross-Section Adjacency (`--compare`):** Maps Section `1–36` onto the standard snaking township grid (`Sec 1` at NE corner, `Sec 6` at NW, `Sec 7` below `Sec 6`, ..., `Sec 36` at SE) and across Township/Range lines — proving whether two farmers in different sections (e.g., `W1/2 NW1/4 Sec 14` and `E1/2 NE1/4 Sec 15`) shared a common fence line!
- **Closing-Tier Warning:** Flags North/West tier sections (`1–6, 7, 18, 19, 30, 31`) where Government Lots compensate for meridian convergence.

### 2. `fan-matrix` — FAN-Club & Same-Tenement Archaeology Scoring
Accepts a JSON file (`{"target": "...", "records": [...]}` or `[...]`) where each record contains `event`, `date`, `place`, and `people` (`[{"name": "...", "role": "...", "notes": "..."}]`):
- **Role-Weighted Kinship Priority:**
  - `4.0`: `bondsman`/`surety`, `sponsor`/`godparent`/`compare`, `executor`/`administrator`/`guardian` (high financial/spiritual trust — overwhelmingly siblings, grandparents, or in-laws)
  - `3.5`: `informant` (death/burial/pension informants)
  - `3.0`: `witness` (naturalization/deed/will), `grantor`, `grantee`, `heir`
  - `2.8`: `boarder`/`lodger`/`roomer`
  - `2.2`: `neighbor`/`same_tenement`/`same_block`/`adjoining_tract`
- **Multi-Record Persistence & Synergy Bonuses:** Rewards appearances across **multiple independent record classes** (e.g., `baptism` + `probate` + `census` + `deed`), multi-year spans (`>= 5` years), and high-signal cross-domain bridges (e.g., `sponsor` + `bondsman/executor` flags hidden married sisters/in-laws; same-tenement `neighbor`/`boarder` across `>= 2` censuses flags chain-migration village clusters).
- **Outputs:** Ranked `ranked_associates` with score breakdowns & `hypothesis_flags`, `place_tenement_clusters` (who lived at each address over time), and `non_target_surname_clusters` (prime maiden-surname candidates).

### 3. `probate-playbook` — Jurisdiction & Street-Renumbering Forensics

| Jurisdiction (`--jurisdiction`) | Highest-Yield Hidden Records | Key Genealogical Breakthrough |
| --- | --- | --- |
| `us-state-land` | **Loose probate packets**, **Equity/Chancery partition suits**, **Dower releases**, **Tax lists** | Married daughters' husbands' signatures on settlement receipts; chancery summons naming every out-of-state heir; tax vanishing-year death dating. |
| `us-federal-plss` | **NARA RG 49 Homestead Final Certificates**, **BLM Tract Books**, **County Plat Atlases** | 2–4 neighbor affidavits, citizenship proof, canceled claims (only in Tract Books), adjoining-forty in-laws. |
| `us-burned-county` | **Post-fire re-recorded deeds** (dated 10–30 yrs *after* fire), **State Capital tax duplicates**, **Appellate case files**, **Southern Claims** | Reconstructs 1780–1865 landowners & families despite destroyed local courthouses. |
| `urban-tenement` | **Sanborn Maps**, **City Directories (`wid. of ...`)**, **Surrogate Citations**, **Cemetery Lot Cards** | Street-renumbering tables (**Philadelphia 1858**, **Chicago 1909**, **NYC/Brooklyn 1898**, **Boston 1868–74**, **SF 1906 McEnerney**); overseas next-of-kin lists; shared family graves. |
| `uk-ireland` | **The Gazette** (`uk-gazette`), **PCC `PROB 11` & Manorial Rolls**, **Scottish Sasines (`1617+`)**, **Irish Registry of Deeds (`1708–1929`)** & **PRONI `VAL/12/B`** | Irish Registry of Deeds survived the 1922 fire; `VAL/12/B` ink strike-throughs date occupancy handoffs; Gazette prints mid-20th-c. death dates & addresses. |
| `european-notarial` | ***Contrats de mariage* / *Eheverträge***, ***Inventaires après décès* / *Nachlassinventare***, ***Hofübergabeverträge***, ***Procurationes*** | Powers of attorney sent back from America/Australia name the emigrant's exact US city and current married surname! |

---

## Urban Street-Renumbering Cheat Sheet

| City | Cutoff / Event | What Changed | Mandatory Pre-Comparison Step |
| --- | --- | --- | --- |
| **Philadelphia, PA** | **1858** (plus 1854 consolidation) | Switched to decimal 100-block grid (`100` block between 1st & 2nd) and renamed streets (`Cedar` → `South`, `Mulberry` → `Arch`, `Sassafras` → `Race`, `High` → `Market`). | Cross-check 1858–1860 McElroy/Cohen directories & pre-1854 district names (*Spring Garden, Southwark, Moyamensing, Kensington*). |
| **Chicago, IL** | **1 Sep 1909** (Loop 1911) | Brennan Uniform Grid renumbered ~800 miles of streets outward from **State & Madison (`0/0`)** at 800 numbers/mile, altering both numbers and `N/S/E/W` prefixes. | Never compare a 1900 Census / 1905 directory house number directly against a 1910 Census / modern map without the 1909 Conversion Guide or 1905 vs. 1914 Sanborn sheets. |
| **New York City / Brooklyn / Queens** | **1898** Consolidation + Queens hyphenated grid | Duplicate street names eliminated across boroughs; Queens adopted block-lot numbers (`114-23 109th Ave`); wards shifted nearly every census. | Match cross-streets on Perris/Sanborn maps and use Morse One-Step ED Finder. |
| **San Francisco, CA** | **Apr 1906** Fire | Pre-1906 City Hall deeds & probates burned. | Pivot to **McEnerney Act Quiet-Title Suits**, Spring Valley Water Co. tap ledgers, Hibernia Bank signature cards, and 1899 vs. 1913 Sanborn sheets. |

---

## Mandatory Anti-Myth & Evidence Firewalls

1. **The "Left No Will = No Probate" Myth:** Intestate estates often generate **richer** records than wills — administrator bonds, widows' year's-support allowances, orphans' guardianship bonds, vendue sale lists, and chancery partition suits naming *every* heir and married daughter's current residence.
2. **The "Courthouse Burned = Zero Land/Probate Records" Myth:** Re-recorded deeds (filed decades later), state capital tax duplicates, state appellate court transcripts, neighboring parent-county records, and federal Southern Claims / Homestead files routinely survive local fires.
3. **The "Only Check the Recorded Will Book" Trap:** Will Books contain clerk transcriptions only. Always demand the **loose probate packet / estate file** for original signatures of sons-in-law, medical bills, and estate-sale buyer lists.
4. **The "Missing BLM Patent = Never Farmed Federal Land" Myth:** Relinquished, canceled, or unperfected homestead claims never generated a final patent — they exist **only in BLM Tract Books** and local land-office registers.
5. **The "Different House Number in 1900 vs. 1910 = Family Moved" Myth:** Always test for municipal street renumbering (Philadelphia 1858, Chicago 1909, Queens block-lot) before treating two addresses as different residences.
6. **The "High FAN Score = Proven Kinship" Firewall:** `fan-matrix` generates prioritized research hypotheses (`Tier 1–3`), **never** standalone proof of kinship. Always guard against same-name homonyms and verify every relationship against primary civil, church, land, or probate documents (`genealogy-gps-research` Grade A/B).
7. **Access Controls & Living Privacy:** Never bypass CAPTCHAs, WAFs, paywalls, or logins, and redact living or unknown-death individuals to **name only** before publishing or exporting trees.

## Rate Limiting
All HTTP requests in `scripts/land_probate_cli.py` use a cross-process `fcntl` file lock (`/tmp/land_probate_ratelimit.lock`) enforcing a polite **1 request/second** ceiling with explicit `User-Agent` headers and exponential backoff on `429`/`5xx`/timeouts.

## Live US Census Address Geocoder & Historical County Boundaries

### 1. Live US Census Bureau Address Geocoder (`us-census-geocode`)
Queries the official US Census Bureau Geocoder (`https://geocoding.geo.census.gov/geocoder/locations/onelineaddress`, HTTP 200 zero-key) to convert street addresses from US censuses, city directories, draft cards, or probate deeds into exact `lat`/`lon`, TIGER line IDs, counties, and Census tracts for FAN-club proximity mapping and migration atlases:
```bash
uv run scripts/land_probate_cli.py us-census-geocode --address "18 W Chelten Ave, Philadelphia, PA" --include-geographies --output /tmp/phila_geo.json
```
*Street-Renumbering Caution:* Modern TIGER house numbers reflect post-renumbering geometry. Always cross-check municipal renumbering years (e.g., Philadelphia 1858, Chicago 1909) and Sanborn Maps (`sanborn-maps`) before assuming a pre-1920 address matches a modern parcel.

### 2. Newberry Atlas of Historical County Boundaries (`DOCUMENTED`)
- **`https://digital.newberry.org/ahcb/`:** Authoritative day-by-day polygon boundaries for every US county from **1629 to 2000** (free GeoJSON/Shapefile/KML downloads). Essential whenever a rural farm stayed stationary while county lines shifted into a new courthouse!

---

## Probate Heir Research (*Généalogie successorale*) & Intestate Devolution Calculator (`heir-devolution`)

Probate genealogy runs **downward** (from a decedent to surviving descendants or collateral heirs across 1st–6th civil degrees) to verify whether every heir named in an estate packet, *Table des Successions et Absences (3 Q)*, or chancery partition suit has been accounted for:

```bash
# Built-in 1924 multi-generation representation demo (exact rational Fractions summing to 1/1)
uv run scripts/land_probate_cli.py heir-devolution --demo

# Custom estate JSON under French Civil Code (art. 731 ff.) or Common-Law Per Stirpes baseline
uv run scripts/land_probate_cli.py heir-devolution \
  --input /path/to/estate.json --system french-civil-code --output /tmp/devolution.json
```

### Key Rules Modeled (Exact `fractions.Fraction` Arithmetic)
1. **Orders 1–4 & Surviving Spouse (`french-civil-code` art. 731–758-5):**
   - **Order 1 (Descendants):** Unlimited *représentation par souches* (per stirpes) so grandchildren/great-grandchildren step into a predeceased parent's branch share.
   - **Order 2 (Privileged Ascendants & Siblings):** `1/4` per surviving parent + remainder to siblings/issue per stirpes (or `1/1` to surviving parents/siblings alone).
   - **Order 3 (Ordinary Ascendants, art. 746–748):** Strictly excludes Order 4 collaterals; splits `1/2` paternal / `1/2` maternal (*fente successorale*), or `1/1` to the surviving ascendant branch if one side is empty.
   - **Order 4 (Ordinary Collaterals through 6th Civil Degree, art. 745 & 749–750):** Splits `1/2` paternal / `1/2` maternal by nearest civil degree within each line (collaterals beyond 6th degree excluded -> *déshérence*/escheat).
2. **Illustrative `common-law-per-stirpes` Baseline:** Models Order 1 descendants per stirpes, parents, siblings/issue, and nearest next-of-kin for historical US/UK/Commonwealth probate scoping.

> **Mandatory Legal Disclaimer:** `heir-devolution` provides **indicative genealogical estimation only** to scope estate packets and descendant trees. It is **NOT legal advice** — only a licensed notary (*notaire*) or probate attorney applying the exact jurisdiction, death-date statute, wills, marital regime, and dower/forced-heirship law can validate a legal devolution.

### Mandatory Heir-Contact Ethics & Anti-Scam / Revelation-Contract Firewall
1. **Never demand money, bank details, or ID documents** from any suspected living heir.
2. **Never pressure living relatives or disclose speculative estate values** in cold outreach.
3. **Route verified living-heir leads strictly through the instructed notary, probate court administrator, or municipality (*mairie*).**
4. **Revelation-Contract Verification Rule:** If a family member receives a commercial *contrat de révélation de succession* (contingency-fee heir-hunter contract), remind them to **independently verify the named notary** through official public directories (e.g., `notaires.fr` in France or the county probate court docket in the US/UK) before signing anything.
5. **Zero Public Living-Heir PII:** Never publish living heirs' names, addresses, phones, or emails in public trees, GEDCOMs, or repositories.

