---
name: historical-geopolitics-and-place-name-resolver
description: >-
  Evidence-first historical geopolitics, exonym/endonym resolution, shifting
  borderlands, and county-boundary forensics for genealogy. Queries live
  HTTP-200 verified APIs for Wikidata MediaWiki (multilingual exonyms across
  18+ languages, historical P17/P131 sovereignty timelines, GeoNames & GND IDs),
  OpenStreetMap Nominatim (modern hierarchy, coordinates & namedetails), and
  lobid.org DNB GND Place Authority (historical German/European variants),
  paired with deterministic databases for 20 shifting borderlands (Galicia,
  Alsace-Lorraine, Silesia, Posen, East/West Prussia, Bukovina, Transylvania,
  Slovakia, Banat, Subcarpathian Rus, Congress Poland, Bessarabia, Karelia,
  Schleswig-Holstein, Two Sicilies, Veneto-Lombardy, Ulster, WV/VA, ME/MA)
  plus US mother-county chains, UK 1974/1975 reorganizations, and Ireland's
  6-level townland/parish/barony/PLU/county hierarchy.
---

# Historical Geopolitics & Place-Name Resolver

## Overview

One of the most frequent brick walls in genealogy sounds like a contradiction: *"My ancestor's country changed four times on US censuses—Austria, Poland, Russia, Ukraine—yet they never moved."* Another is checking a modern county courthouse or national archive only to find empty shelves because **the border, county line, or archival custodian moved over the ancestor's head**.

This skill resolves **where a place actually stood in a given year**, **what names and scripts it carried**, **which civil or ecclesiastical jurisdiction recorded vital events**, and **which archive holds those records today**:

1. **Multilingual Exonym & Endonym Triangulation:** Pulls 18+ historical and modern names for a single GPS coordinate (e.g., *Lemberg / Lwów / Львів / Львов / לעמבערג / Leopolis / Lviv*) plus historical `P17` (country) and `P131` (administrative unit) chains with start/end dates.
2. **Shifting Borderland Sovereignty & Language Switching:** Maps exact year ranges across **20 critical borderlands**—Pinpointing when secular civil registration began, when record languages flipped (e.g., French ↔ German in Alsace-Lorraine, Polish ↔ Russian Cyrillic in 1868 Congress Poland), and why records were evacuated or split across borders.
3. **Mother-County & Administrative Hierarchy Forensics:** Traces US parent-county splits (e.g., PA, VA/WV, ME/MA, KY/VA, TN/NC, NC, NY, Dakota Territory), UK 1974/1975 Local Government Act county overhauls, and Ireland's 6-level rural geography.

> **Evidence Grading Standard:** Every live endpoint in this skill is labeled **`VERIFIED`** (tested live with HTTP 200 structured responses) or **`DOCUMENTED`** (authoritative interactive/login/bot-gated reference to open manually in a browser). Never bypass Anubis proof-of-work checks, CAPTCHAs, or logins, and never invent historical jurisdictions.

## Dependencies

- `uv` (to run the stdlib-only Python 3.10+ CLI [`scripts/place_resolver_cli.py`](scripts/place_resolver_cli.py))
- Pair with regional and record-class skills as needed: `polish-ukrainian-czech-central-european-genealogy`, `german-austrian-swiss-dach-genealogy`, `italian-state-archives-genealogy`, `french-belgian-francophone-genealogy`, `uk-england-wales-scotland-genealogy`, `ulster-scots-genealogy`, `jewish-holocaust-and-diaspora-genealogy`, `land-probate-and-fan-club-archaeology`, and `us-vital-census-bridge`.

## Quick Start

```bash
# 1. Resolve multilingual exonyms (18+ languages), GeoNames/GND IDs & historical P17/P131 sovereignty via Wikidata
uv run scripts/place_resolver_cli.py wikidata-place \
  --place "Lviv" --limit 3 --output /tmp/wd_lviv.json

# 2. Geocode modern coordinates, bounding box, administrative hierarchy & OSM namedetails
uv run scripts/place_resolver_cli.py nominatim-place \
  --place "Eboli, Italy" --country-code it --limit 3 --output /tmp/nom_eboli.json

# 3. Query German National Library (DNB) GND PlaceOrGeographicName historical variants via lobid.org
uv run scripts/place_resolver_cli.py gnd-place \
  --place "Breslau" --limit 5 --output /tmp/gnd_breslau.json

# 4. Inspect shifting borderland timelines, exact year rulers, record languages & split archives
uv run scripts/place_resolver_cli.py border-shift-timeline --list
uv run scripts/place_resolver_cli.py border-shift-timeline --region galicia --year 1895
uv run scripts/place_resolver_cli.py border-shift-timeline --region alsace-lorraine --year 1880
uv run scripts/place_resolver_cli.py border-shift-timeline --search "Czernowitz"

# 5. Trace US mother counties, state separations, UK 1974/75 county overhauls & Ireland 6-level hierarchy
uv run scripts/place_resolver_cli.py county-boundary-warning --list
uv run scripts/place_resolver_cli.py county-boundary-warning --state PA
uv run scripts/place_resolver_cli.py county-boundary-warning --state VA
uv run scripts/place_resolver_cli.py county-boundary-warning --county "Yorkshire"
```

---

## Core Methodology

### 1. Exonym vs. Endonym & Multi-Script Traps
A single European or Mediterranean town often appears in primary sources under four or five completely different names depending on **who held sovereignty** and **which clerk wrote the record**:
- **Imperial vs. Vernacular Names:** *Czernowitz* (German/Austrian) = *Cernăuți* (Romanian) = *Chernivtsi / Чернівці* (Ukrainian) = *טשערנאָוויץ* (Yiddish). *Pressburg* (German) = *Pozsony* (Hungarian) = *Bratislava* (Slovak). *Agram* = *Zágráb* = *Zagreb*. *Laibach* = *Ljubljana*.
- **Phonetic "Americanization" of European Place Names:** US ship manifests and naturalization petitions recorded sounds, not standardized gazetteers—e.g., *"Stanislau"* written as *"Stanislawow"* or *"Stanslow"*, *"Munkács"* as *"Munkatch"*, *"Przemyśl"* as *"Pshemish"*.
- **Workflow:** Always run `wikidata-place` AND `gnd-place` first to harvest every historical label, alias, and `variantName`, then run `nominatim-place` to confirm exact latitude/longitude so you do not confuse **homonymous villages** (dozens of villages named *Novoselitsa*, *Neudorf*, *Ballymore*, or *San Giovanni* exist in different provinces!).

### 2. The 4-Tier Jurisdictional Stack: Village ≠ Parish ≠ Civil Registry ≠ Judicial District
Researchers routinely get zero hits because they type a tiny hamlet name into a national archive catalog indexed at a higher administrative tier:

| Geographic Tier | Examples | What Was Recorded There? |
| --- | --- | --- |
| **1. Micro-locality / Hamlet** | Italian *frazione*, Irish *townland*, German *Ortsteil / Gutsbezirk* (estate), Polish *wieś / kolonia* | Appears on census schedules, Griffith's Valuation, and passenger manifests ("last residence"), **rarely** as the catalog title of a vital register. |
| **2. Ecclesiastical Parish** | Catholic *parafia / Pfarrei / parrocchia*, Protestant *Kirchspiel / sogn / församling*, Jewish *gmina / Kehilla* | **Primary pre-civil vital records** (baptisms, marriages, burials) AND state-legal records in Austria/Bohemia/Galicia/Bukovina (to 1938–49) and Veneto (1816–1871). Note that **Catholic, Protestant, and Jewish parish boundaries rarely match**! |
| **3. Civil Registry Office** | German *Standesamt*, Polish *USC*, French *Mairie*, Italian *Comune*, Hungarian *Anyakönyvi hivatal*, UK/Irish *Poor Law Union (PLU)* | **Secular birth, marriage, and death certificates** (e.g., France 1792, Alsace 1792, Southern Italy 1809/1820, England/Wales 1837, Ireland 1864, Prussia Oct 1874, Imperial Germany Jan 1876, Hungary Oct 1895). One rural *Standesamt* or PLU often served 5–15 surrounding villages! |
| **4. County / District Court / Province** | US *County*, Polish *Powiat*, Austrian *Bezirkshauptmannschaft*, German *Kreis / Amtsgericht*, Russian *Uyezd / Guberniya* | **Probate, land deeds, duplicate *Zweitregister* / *Kirchenbuchduplikate*, military conscription (*Liste di Leva* / *Registres Matricules*), and tax lists.** |

### 3. Split-Archive Discovery Protocol (Why Records Sit Across Modern Borders)
Never assume records stayed inside the modern country containing the town's GPS coordinates:
- **Evacuated & Repatriated Collections:**
  - **East Galicia & Volhynia → Warsaw:** Hundreds of pre-1945 Roman Catholic and Jewish registers from Lviv, Tarnopol, and Stanisławów were moved after WWII to **AGAD Warsaw** (*Archiwum Zabużańskie*), while Greek Catholic and municipal books stayed in **TsDIAL Lviv** and Ukrainian Oblast Archives.
  - **Former German Eastern Territories → Berlin & Bayreuth:** Surviving *Standesamt* books and Protestant parish registers from East Prussia (Königsberg/Kaliningrad), Pomerania, Silesia, and Posen are split between **Polish State Archives** (Wrocław, Gdańsk, Poznań, Olsztyn, Szczecin) and **Berlin** (*Standesamt I in Berlin*, *EZAB*, *GStA PK*), with post-1945 expellee cards at **Bundesarchiv Bayreuth (*HOK / Lastenausgleich*)**.
  - **Finnish Karelia → Mikkeli, Finland:** Pre-1944 Lutheran and Orthodox registers from Viipuri, Sortavala, and Käkisalmi were evacuated westward and sit intact at the **National Archives of Finland (*Kansallisarkisto* Mikkeli)**—not in Russia.
  - **North Schleswig → Aabenraa, Denmark:** Prussian-era *Standesamt* civil registers (1874–1920) for Haderslev, Aabenraa, Sønderborg, and Tønder are housed at **Rigsarkivet Aabenraa**.
  - **Northern Bukovina & Subcarpathian Rus → Ukraine:** Pre-1918 Austrian/Hungarian and interwar Romanian/Czechoslovak vital books sit primarily at **DACO Chernivtsi** and **DAZO Berehove/Uzhhorod** (not Vienna, Bucharest, or Budapest).
  - **Pre-1863 West Virginia & Pre-1820 Maine:** State land grants, legislative petitions, Revolutionary military rolls, and early US Federal Censuses sit under **Virginia** (*Library of Virginia*, Richmond) and **Massachusetts** (*Massachusetts Archives*, Boston) respectively.

### 4. US Mother-County & State-Split Courthouse Checks
When an ancestor's land deed, will, or marriage bond does not appear in the county where their farm sits today, **walk backward through the parent-county chain** using `county-boundary-warning --state <CODE>`:
1. **Check the Formation Date:** If the farm was settled in 1765 in what is now Allegheny County, PA (formed 1788), check **Westmoreland** (1773–1788), **Bedford** (1771–1773), and **Cumberland** (1750–1771)—plus **Virginia's Yohogania County** (1776–1786) for disputed SW PA!
2. **Watch Abolished & Disputed Counties:** *Tryon County, NC* (1768–1779, split into Lincoln & Rutherford, with southern strip ceded to SC in 1772), *Fincastle County, VA* (1772–1776), *Tryon/Charlotte Counties, NY* (renamed Montgomery/Washington 1784), *Westmoreland County, CT* (Wyoming Valley, PA 1774–1782), *State of Franklin* (East TN 1784–1788), *Greer County, TX* (awarded to OK 1896), and *Campbell/Milton Counties, GA* (merged into Fulton 1932).
3. **Virginia Independent Cities:** Cities like Richmond, Staunton, Lynchburg, Norfolk, and Roanoke hold independent court records separate from their namesake/surrounding counties.

### 5. UK 1974/1975 Reorganization & Ireland's 6-Level Hierarchy
- **England & Wales (Local Government Act 1972, effective 1 Apr 1974) & Scotland (16 May 1975):**
  - Always index pre-1974 genealogy by **Historic County** and **GRO Registration District** (not post-1974 creations like *Cumbria*, *Avon*, *Humberside*, *Cleveland*, *Greater Manchester*, *Merseyside*, *Strathclyde*, or *Lothian*).
  - Remember **Middlesex** (absorbed into Greater London 1965), **Yorkshire's three Ridings** (East/North/West), **Furness** moving from Lancashire to Cumbria (1974), **Rutland** (temporarily in Leicestershire 1974–1997), and **Monmouthshire** (listed under England in many 19th-c. indexes before joining Wales/Gwent in 1974).
- **Ireland's 6-Level Administrative Stack (Boundaries Do Not Align!):**
  - **Townland** (~61,000 tiny rural units; crucial for Griffith's Valuation & 1901/1911 censuses) → **Civil Parish vs. Catholic Parish** (often different names & boundaries) → **Barony** (medieval tax unit) → **Poor Law Union (PLU) / Superintendent Registrar's District** (1845/1864+ civil registration index unit—**routinely crossed county borders!**) → **County** (32 historic; note 1922 NI/RoI partition split 9-county Ulster into 6 NI + 3 RoI counties) → **Province**.

---

## Verified vs. Documented Source Status

| Source / Endpoint | Status | Access Method & Coverage | Notes & Constraints |
| --- | --- | --- | --- |
| **Wikidata MediaWiki API** (`www.wikidata.org/w/api.php`) | **`VERIFIED`** | `wikidata-place` CLI (`wbsearchentities` + batched `wbgetentities`) | HTTP 200 live; 18+ language exonyms, `P17`/`P131` historical timelines (`P580`/`P582`), `P625` GPS, `P1566` GeoNames, `P227` GND. Descriptive `User-Agent` + `1 req/s`. (Avoids WDQS SPARQL 429s.) |
| **OpenStreetMap Nominatim** (`nominatim.openstreetmap.org/search`) | **`VERIFIED`** | `nominatim-place` CLI (`jsonv2`, `addressdetails=1`, `namedetails=1`) | HTTP 200 live with descriptive non-placeholder `User-Agent` + strict `1 req/s` lock. Modern hierarchy, coordinates, bounding box, multilingual `namedetails`. |
| **DNB GND via lobid.org** (`lobid.org/gnd/search`) | **`VERIFIED`** | `gnd-place` CLI (`filter=type:PlaceOrGeographicName`) | HTTP 200 live; German National Library place authority records, historical `variantName` exonyms, coordinates, `geographicAreaCode`, `sameAs` links. |
| **20 Shifting Borderlands DB** (Bundled) | **`VERIFIED`** | `border-shift-timeline` CLI (deterministic local JSON/DB) | Exact year-by-year sovereignty, civil/church languages, scripts/calendars, split-archive warnings & US Census birthplace decoder. |
| **US/UK/IE County Boundary DB** (Bundled) | **`VERIFIED`** | `county-boundary-warning` CLI (deterministic local JSON/DB) | US mother-county chains & state splits + UK 1974/75 reorgs + Ireland 6-level hierarchy. |
| **CompGen GOV** (`gov.genealogy.net`) | **`DOCUMENTED`** | Interactive web browser only | Protected by **Anubis proof-of-work** bot check; gold-standard German/Central European historical *Standesamt*, parish & *Kreis* hierarchy—open manually in a browser. |
| **Meyers Gazetteer** (`meyersgaz.org`) | **`DOCUMENTED`** | Interactive web browser only | 1912 *Meyers Orts- und Verkehrs-Lexikon* (Imperial Germany *Standesamt*, Protestant/Catholic parishes, *Amtsgericht*, *Kreis*); inspect interactively in a browser. |
| **JewishGen Gazetteer / Communities** (`jewishgen.org`) | **`DOCUMENTED`** | Account/login-gated web portal | Requires user login for full town/distance searches across Eastern & Central Europe; use interactively in a browser. |
| **FamilySearch Places / Research Wiki** (`familysearch.org`) | **`DOCUMENTED`** | OAuth / bot-gated portal | Excellent standardized historical place hierarchies and parish jurisdictions; inspect interactively in a browser. |
| **Atlas of Historical County Boundaries** (`digital.newberry.org/ahcb/`) | **`DOCUMENTED`** | Interactive Newberry Library web map / GIS shapefiles | Exact day-by-day US county polygon boundary evolution from 1629–2000; open interactively in a browser. |

---

## Rate Limiting & Common Mistakes

- **Rate Limiting:** [`scripts/place_resolver_cli.py`](scripts/place_resolver_cli.py) enforces a cross-process `fcntl` file lock (`/tmp/place_resolver_ratelimit.lock`) at **`1 req/s`** with exponential backoff on HTTP 429/5xx and a descriptive `User-Agent` required by Nominatim and Wikimedia.
- **Common Mistakes to Avoid:**
  1. **Searching modern countries for pre-1918 births:** Never search *"Ukraine"* for an 1895 Lviv birth (*Galicia, Austria-Hungary*) or *"Poland"* for an 1895 Posen birth (*Prussia, German Empire*).
  2. **Assuming *"Russia"* on a US census means Moscow/ethnic Russia:** Pre-1917 *"Russia"* routinely meant **Congress Poland**, **Lithuania**, **Belarus**, **Ukraine**, **Bessarabia**, or **Finland**.
  3. **Looking for secular civil certificates where parish books were the state registry:** Austria, Bohemia, Galicia, Bukovina (to 1938–1949), Veneto (1816–1871), and pre-Oct 1895 Hungary relied on **ecclesiastical *Matriken***, not municipal offices.
  4. **Ignoring 1974 UK & US mother-county splits:** Searching *Cumbria* or *Allegheny County* for 18th/19th-century records misses *Cumberland/Westmorland/Lancashire* and *Westmoreland/Bedford/Cumberland* respectively.
  5. **Bypassing bot checks:** Never script around Anubis (`gov.genealogy.net`) or login gates (JewishGen)—query `wikidata-place`, `gnd-place`, and `nominatim-place` live, and escalate to browser-only gazetteers manually.

## Live Pleiades Ancient Place Lookup, Open Historical Gazetteers & Uncertainty Encoding

### 1. Live Pleiades Historical Place JSON (`pleiades-place`, HTTP 200 zero-key)
Resolves classical/ancient/medieval Mediterranean, Near Eastern, and European place attestations, historical variants, and coordinates (`https://pleiades.stoa.org/places/<id>/json`):
```bash
uv run scripts/place_resolver_cli.py pleiades-place --id 687928 --output /tmp/pleiades_jerusalem.json
```

### 2. Companion Open Historical Gazetteers (`DOCUMENTED`)
- **Newberry Atlas of Historical County Boundaries (`https://digital.newberry.org/ahcb/`):** Exact day-by-day US county boundary polygons (`1629–2000`) for tracing when a courthouse changed while a family never moved.
- **World Historical Gazetteer (`https://whgazetteer.org/`):** Linked Places Format (LPF v1.1) & OpenRefine Reconciliation API v0.2 across WHG, GeoNames & Getty TGN (note: legacy `/api/index` is deprecated; Reconciliation API requires a free personal token from `whgazetteer.org/profile/`).
- **GeoNames Bulk Gazetteer Dump (`https://download.geonames.org/export/dump/`, CC-BY):** 12M+ places and 15M+ alternate multilingual names for offline local resolution.

### 3. Spatio-Temporal Uncertainty Encoding Rule
When plotting resolved places onto a migration map (see `interactive-family-tree-builder` -> `build-migration-map`), **never flatten geographic precision**:
- Tag exact towns/parishes as `precision: "city"`
- Tag province/county-only attestations (e.g., *"Galicia"*, *"Calabria"*, *"Ulster"*) as `precision: "region"` (rendered as a dashed hollow ring, NOT a fake dot on a capital city)
- Tag disputed or shifting borderlands as `precision: "estimated_border"` with `event_type: "sovereignty_shift"`!
