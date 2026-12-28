---
name: us-vital-census-bridge
description: >-
  Exhausts US federal and state primary archives before jumping overseas:
  queries the live NARA 1950 U.S. Census JSON API and downloads high-resolution
  IIIF schedule images, performs O(log N) binary-search OCR across scanned
  alphabetical state vital-index PDFs (such as Pennsylvania PHMC Birth 1906-1919
  and Death 1906-1975 indices), and runs the Emigrant-Sibling Bridge protocol
  to recover parents' names, mothers' maiden names, and exact overseas birth
  towns from US/Canadian/Australian records.
---

# US State Vital Indices, 1950 Census & Emigrant-Sibling Bridge

## Overview
Before attacking hard overseas archives, exhaust home-country state and federal
records — not only for the direct ancestor, but for **every emigrant sibling**.
US/Canadian/Australian death certificates, marriage licenses, naturalization
petitions, and 1950 census schedules routinely record parents' full names,
mothers' maiden names, and exact birth villages that were destroyed or locked
overseas.

## Dependencies
- `uv` (to run `scripts/us_vital_census_cli.py`)
- `poppler-utils` (`pdfinfo`, `pdftoppm`) and `tesseract` for scanned PDF binary search
- `surname-reverse-engineering` (always query Americanized spellings like `Neapolitan` / `Neopolitan` alongside `Napolitano`)

## Quick Start
```bash
# 1. Search NARA 1950 U.S. Census API for an Americanized surname in Philadelphia
uv run scripts/us_vital_census_cli.py census1950 \
  --state PA --county Philadelphia --name "Neapolitan" --limit 25 \
  --output /tmp/c1950_neapolitan.json

# 2. Download the full high-res IIIF census page for visual inspection
uv run scripts/us_vital_census_cli.py iiif-download \
  --image "1950census/43290879-Pennsylvania/43290879-Pennsylvania-139369/43290879-Pennsylvania-139369-0036.jpg" \
  --output-jpg /tmp/ed_51_684_p36.jpg --output /tmp/ed_51_684_meta.json

# 3. O(log N) binary-search a 400-page scanned PHMC PA Death Index PDF in ~10 seconds
uv run scripts/us_vital_census_cli.py pdf-bsearch \
  --pdf /path/to/D-75_M-N-O.pdf --surname "MATALUCCI" --window 2 \
  --output /tmp/d75_matalucci.json
```

## Utility Scripts

### `census1950` & `iiif-download` — Official NARA 1950 Census API
Queries `https://1950census.archives.gov/api/search` directly and downloads
2,400px-wide IIIF JPEGs (`https://1950census.archives.gov/iiif/2/...`) so you
can visually verify handwriting, sample-line parents' birth countries,
occupations, and street addresses (never trust OCR alone!).

### `pdf-bsearch` — $O(\log N)$ Binary-Search OCR on Scanned State Index PDFs
State archives (like Pennsylvania PHMC `pa.gov` Death Indices 1906–1975 and
Birth Indices 1906–1919) publish huge 300–600 page image-only alphabetical PDFs
with no text layer. Binary-searching via `pdftoppm` + `tesseract` locates any
surname in ~9 page renders (~10 seconds) instead of OCRing 400+ pages!

## Emigrant-Sibling Bridge Protocol
1. Extract **all siblings** from US censuses, ship manifests, and passenger
   contact lines (e.g., `brother Sebastiano at 5624 Vine St.`, `brother-in-law
   Giuseppe De Giacomo at 318 Haines St.`, `uncle Andrew Fyffe in Merion, PA`).
2. Track siblings forward into 1920–1950 censuses, WWII draft cards, Social
   Security claims, and state death indices — **even after marriage** (middle
   initials like `Jennie N. Matalucci`, b. 25 Mar 1905, preserve the maiden
   surname!).
3. Match any Italy/Ireland-born sibling's exact DOB from US records directly
   against overseas military or parish rolls to lock the entire family's village
   and parents' names (e.g., `Vincent Neapolitan` age 47 in 1950 Germantown ↔
   `Vincenzo Napoletano` b. 2 Oct 1902 in Eboli, parents `Giuseppe & Sofia Francia`).

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/us_vital_census_ratelimit.lock`) with automatic backoff on HTTP 429/5xx.

## Common Mistakes
1. **Trusting NARA AI transcription without viewing the IIIF scan:** Always download and visually inspect the schedule image (e.g., `Mcopolitan` on the AI index actually read `Neopolitan, Michael` in clean ink!).
2. **OCRing entire 400-page state PDFs sequentially:** Use `pdf-bsearch` to hit the exact alphabetical page in ~9 probes.
3. **Stopping at the direct ancestor when an immigrant brother or sister lived decades longer:** Younger siblings often died in the 1960s–1980s with far fuller vital records and Social Security claims naming both parents.

## IIIF Region Cropping & Bulk Linked US Census Datasets

### 1. Deterministic IIIF Region-Crop URL Builder (`iiif-crop-url`)
When inspecting dense 40-line census sheets or wide double-page registers served over IIIF Image API v2/v3, isolate exact horizontal bands (`pct:0,25,100,25`) or single-row crops for legible transcription:
```bash
uv run scripts/us_vital_census_cli.py iiif-crop-url   --base-service-url "https://example.org/iiif/2/sheet01"   --region "pct:0,40,100,15" --size "1600," --output /tmp/crop_urls.json
```

### 2. Free Bulk Linked US Census Research Datasets (`DOCUMENTED` — Research Registration / Bulk Download)
- **IPUMS Multigenerational Longitudinal Panel (MLP v1.2, `https://usa.ipums.org/usa/mlp/mlp.shtml`):** **645+ million** crosswalked individual links across US Federal Censuses (`1850–1950`) plus **SSA NUMIDENT maiden-name linkages** bridging women across marriage surname changes!
- **The Census Tree (`https://www.censustree.org/`):** **700+ million** linked US census records (`1850–1940`) built with machine learning and crowdsourced FamilySearch anchors — invaluable for testing competing hypotheses across decades (always verify links against original census images before grading `Tier A`!).
