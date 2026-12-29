---
name: us-vital-census-bridge
description: >-
  Exhausts US federal and state primary archives before jumping overseas:
  queries and downloads actual official state vital certificates live (Missouri
  1910-1975 Death Certificate PDFs, Georgia Archives Virtual Vault 1919-1943
  Death Cert JPEGs/Marriages/Colonial Wills, and 69 FOIA Reclaim The Records
  collections incl. Maryland & Idaho certificates + 16+ state vital indexes),
  routes all 52 US jurisdictions honestly across LIVE_CLI_DOWNLOADABLE vs
  FREE_OFFICIAL_BROWSER_PORTAL vs STATE_ORDER_REQUIRED, queries the live NARA
  1950 U.S. Census JSON/IIIF API, performs O(log N) binary-search OCR across
  scanned alphabetical state vital-index PDFs (such as Pennsylvania PHMC), and
  runs the Emigrant-Sibling Bridge protocol.
---

# US State Vital Certificates, 1950 Census & Emigrant-Sibling Bridge

## Overview
Before attacking hard overseas archives, exhaust home-country state and federal
records — not only for the direct ancestor, but for **every emigrant sibling**.
US/Canadian/Australian death certificates, marriage licenses, naturalization
petitions, and 1950 census schedules routinely record parents' full names,
mothers' maiden names, and exact birth villages that were destroyed or locked
overseas.

This skill now downloads **actual official public-domain state vital certificate
scans** (verified `%PDF-` / JPEG magic bytes + SHA-256 checksums) directly from
open government archives alongside NARA 1950 Census schedules — while transparently
routing Akamai/TLS/login-gated free portals (such as NYC's 13.3M Municipal Archives
vital records, Utah, West Virginia, Arizona, and Michiganology) for human browser
inspection without ever bypassing access controls.

## Dependencies
- `uv` (to run `scripts/us_vital_census_cli.py`, 100% Python 3.10+ stdlib-only)
- `poppler-utils` (`pdfinfo`, `pdftoppm`) and `tesseract` (only for `pdf-bsearch` scanned PDF binary search)
- `surname-reverse-engineering` (always query Americanized spellings like `Neapolitan` / `Neopolitan` alongside `Napolitano`)

## Quick Start
```bash
# 1. LIVE Missouri State Archives Death Certificates (1910-1975, 2.5M+) — search & download official PDF!
uv run scripts/us_vital_census_cli.py mo-death-certs \
  --last-name "Cuthbertson" --limit 5 --download-dir /tmp/certs --max-downloads 1 \
  --output /tmp/mo_deaths.json

# 2. LIVE Georgia Archives Virtual Vault (1919-1943 Death Certs, Marriages, Colonial Wills) — download official IIIF JPEG!
uv run scripts/us_vital_census_cli.py ga-vital-certs \
  --query "Smith" --collection deaths --limit 5 --download-dir /tmp/certs --max-downloads 1 \
  --output /tmp/ga_deaths.json

# 3. LIVE Reclaim The Records (69 FOIA US collections: MD & ID actual certs + 16+ state vital indexes)
uv run scripts/us_vital_census_cli.py reclaim-the-records \
  --state MD --record-type death-certs --limit 5 --list-files \
  --output /tmp/rtr_md_deaths.json

# 4. Route any of 52 US jurisdictions (50 states + DC + NYC) honestly by access tier
uv run scripts/us_vital_census_cli.py vital-cert-router --state NYC --output /tmp/route_nyc.json
uv run scripts/us_vital_census_cli.py vital-cert-router --state ALL --output /tmp/route_all_us.json

# 5. Search NARA 1950 U.S. Census API for an Americanized surname in Philadelphia
uv run scripts/us_vital_census_cli.py census1950 \
  --state PA --county Philadelphia --name "Neapolitan" --limit 25 \
  --output /tmp/c1950_neapolitan.json

# 6. Download the full high-res IIIF census page for visual inspection
uv run scripts/us_vital_census_cli.py iiif-download \
  --image "1950census/43290879-Pennsylvania/43290879-Pennsylvania-139369/43290879-Pennsylvania-139369-0036.jpg" \
  --output-jpg /tmp/ed_51_684_p36.jpg --output /tmp/ed_51_684_meta.json

# 7. O(log N) binary-search a 400-page scanned PHMC PA Death Index PDF in ~10 seconds
uv run scripts/us_vital_census_cli.py pdf-bsearch \
  --pdf /path/to/D-75_M-N-O.pdf --surname "MATALUCCI" --window 2 \
  --output /tmp/d75_matalucci.json
```

## Official State Vital Certificate Downloaders (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Portal | Coverage & Record Classes | Access Tier | Notes & Verification |
|---|---|---|---|
| `mo-death-certs` (`s1.sos.mo.gov`) | **Missouri Death Certificates (1910–1975, 2.5M+ official certs)** | `LIVE_CLI_DOWNLOADABLE` (`VERIFIED`) | Live HTTP 200 search (deceased, father, mother, spouse, county, year span) + direct verified `%PDF-` download & SHA-256 hash! |
| `ga-vital-certs` (`vault.georgiaarchives.org`) | **Georgia Death Certificates (1919–1943)**, County Marriages (`/countyfilm`), & Colonial Wills (`/cw`, `/cwb`) | `LIVE_CLI_DOWNLOADABLE` (`VERIFIED`) | Live HTTP 200 CONTENTdm JSON returning Father, Mother, Spouse, Age, Race, Birthplace, County + direct verified IIIF JPEG download! |
| `reclaim-the-records` (`archive.org`, 69 FOIA collections / 2,233 vols) | **Actual Official Certs:** **Maryland & Baltimore** (Birth/Marriage/Death 1898–2012) & **Idaho** (1911–1971); **Official FOIA Indexes:** CT, HI, MN, MO, MS, NE, NJ, NY, NYC, OH, SD, VT, WI, WY | `LIVE_CLI_DOWNLOADABLE` (`VERIFIED`) | Live HTTP 200 IA API returning direct PDF/CSV download URLs (`--list-files`, `--download-dir`); pair downloaded alphabetical index PDFs with `pdf-bsearch`! |
| `vital-cert-router` | **All 50 US States + DC + NYC** | Deterministic Router | Separates `LIVE_CLI_DOWNLOADABLE` from `FREE_OFFICIAL_BROWSER_PORTAL` (NYC 13.3M Akamai-protected, UT TLS-gated, WV timeout, AZ cert mismatch, MI, WA, TX, MA, PA PHMC) & `STATE_ORDER_REQUIRED` without bypassing WAFs/logins! |
| `census1950` & `iiif-download` (`1950census.archives.gov`) | **Official NARA 1950 U.S. Census** | `LIVE_CLI_DOWNLOADABLE` (`VERIFIED`) | Queries JSON search directly and downloads 2,400px-wide IIIF JPEGs so you can visually inspect handwriting, sample-line parents' birth countries, occupations, and addresses. |
| `pdf-bsearch` | **Scanned Alphabetical State Vital Index PDFs** (e.g., PA PHMC Birth 1906–1919 & Death 1906–1975) | Local `O(log N)` OCR | Binary-searches 300–600 page image-only PDFs via `pdftoppm` + `tesseract` in ~9 probes (~10 seconds). |

## Emigrant-Sibling Bridge Protocol
1. Extract **all siblings** from US censuses, ship manifests, and passenger
   contact lines (e.g., `brother Sebastiano at 5624 Vine St.`, `brother-in-law
   Giuseppe De Giacomo at 318 Haines St.`, `uncle Andrew Fyffe in Merion, PA`).
2. Track siblings forward into 1920–1950 censuses, WWII draft cards, Social
   Security claims, and state death certificates — **even after marriage** (middle
   initials like `Jennie N. Matalucci`, b. 25 Mar 1905, preserve the maiden
   surname!).
3. Match any Italy/Ireland-born sibling's exact DOB from US records directly
   against overseas military or parish rolls to lock the entire family's village
   and parents' names (e.g., `Vincent Neapolitan` age 47 in 1950 Germantown ↔
   `Vincenzo Napoletano` b. 2 Oct 1902 in Eboli, parents `Giuseppe & Sofia Francia`).

## Rate Limiting & Ethics
- Cross-process file-locked `1 req/s` polite ceiling (`/tmp/us_vital_census_ratelimit.lock`) with automatic backoff on HTTP 429/5xx.
- Downloaded PDFs and JPEGs are verified via magic bytes (`%PDF-`, `\xff\xd8\xff`) and SHA-256 checksums so an HTML 403/error page is never mistaken for a certificate.
- Never bypass Akamai/Cloudflare/login walls or scrape paywalled sites (`Ancestry`); hand off `FREE_OFFICIAL_BROWSER_PORTAL` and `STATE_ORDER_REQUIRED` targets cleanly to the human researcher.

## Common Mistakes
1. **Trusting NARA AI transcription or death-cert parent fields blindly:** Always visually inspect downloaded scans (and feed batches into `paleography_dates_cli.py batch-htr-manifest --doc-type vital-cert`), remembering that death certificates are **Primary** for death date/place and **Secondary** (informant memory) for parents' names and birthplaces!
2. **OCRing entire 400-page state PDFs sequentially:** Use `pdf-bsearch` to hit the exact alphabetical page in ~9 probes.
3. **Stopping at the direct ancestor when an immigrant brother or sister lived decades longer:** Younger siblings often died in the 1960s–1980s with far fuller vital records and Social Security claims naming both parents.

## IIIF Region Cropping & Bulk Linked US Census Datasets

### 1. Deterministic IIIF Region-Crop URL Builder (`iiif-crop-url`)
When inspecting dense 40-line census sheets or wide double-page registers served over IIIF Image API v2/v3, isolate exact horizontal bands (`pct:0,25,100,25`) or single-row crops for legible transcription:
```bash
uv run scripts/us_vital_census_cli.py iiif-crop-url \
  --base-service-url "https://example.org/iiif/2/sheet01" \
  --region "pct:0,40,100,15" --size "1600," --output /tmp/crop_urls.json
```

### 2. Free Bulk Linked US Census Research Datasets (`DOCUMENTED` — Research Registration / Bulk Download)
- **IPUMS Multigenerational Longitudinal Panel (MLP v1.2, `https://usa.ipums.org/usa/mlp/mlp.shtml`):** **645+ million** crosswalked individual links across US Federal Censuses (`1850–1950`) plus **SSA NUMIDENT maiden-name linkages** bridging women across marriage surname changes!
- **The Census Tree (`https://www.censustree.org/`):** **700+ million** linked US census records (`1850–1940`) built with machine learning and crowdsourced FamilySearch anchors — invaluable for testing competing hypotheses across decades (always verify links against original census images before grading `Tier A`!).
