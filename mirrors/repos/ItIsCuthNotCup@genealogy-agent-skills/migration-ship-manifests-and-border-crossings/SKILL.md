---
name: migration-ship-manifests-and-border-crossings
description: >-
  Evidence-first genealogy workflow for global ship passenger manifests, INS
  manifest margin stamps, border crossings, and ocean-liner history. Queries
  verified live HTTP 200 JSON APIs for the US National Archives Catalog
  (/proxy/v3/records/search — RG 36 Customs, RG 85 INS, St. Albans, US-Mexico
  borders, Chinese Exclusion & naturalizations), Internet Archive shipping
  registers and Lloyd's Register, and the Wikidata MediaWiki API for historical
  ocean liners, paired with deterministic tools for statutory manifest columns
  (1820-1957+), port gaps/fire traps (1897 Ellis Island fire myth vs. 1906 San
  Francisco loss & Galveston 1871-1895 gap), INS District-File & margin-stamp
  decoding (3-44210, C/A, 505, 404, BSI, LPC), UK indirect transmigration, St.
  Albans (M1464/M1461), and the USCIS Genealogy Program (C-Files, Visa Files,
  Registry Files, AR-2).
---

# Migration Ship Manifests & Border Crossings

## Overview
Passenger manifests and overland border crossings are the **physical bridge between New World records and the ancestral village**, yet researchers routinely stall by treating *"Ellis Island"* as the entire system, stopping at Page 1 of a 2-page manifest, or overlooking handwritten INS verification stamps in the margins.

Use `scripts/migration_corridors_cli.py` to:
1. Query **3 verified live HTTP 200 JSON APIs** (`nara-passengers`, `ia-shipping`, `wikidata-ships`) — zero API keys, protected by cross-process `fcntl` `1 req/s` rate limiting.
2. Determine the **exact statutory manifest columns & port-specific gaps** active for any arrival year and port (`manifest-columns`).
3. Decode **INS margin annotations, detention/BSI marks, and Naturalization District verification prefixes** like `3-44210`, `11X-9932`, `C/A`, `505`, `404`, `LPC`, and `BSI` (`decode-ins-stamp`).
4. Route research across **hidden global migration corridors** including **UK indirect transmigration**, **St. Albans Canadian border crossings**, **US–Mexico / Veracruz detours**, **Angel Island**, and **return-trip chain migration** (`corridor-router`).

## Dependencies
- `uv` (to run `scripts/migration_corridors_cli.py`, 100% Python 3.10+ stdlib-only, zero third-party packages)
- Pair with `immigrant-name-change-forensics` (timeline audits & Ellis Island renaming myth), `surname-reverse-engineering` (port/dialect spelling drift), `open-archives-and-books`, `genealogy-gps-research`, and `us-vital-census-bridge`.

## Quick Start
```bash
# 1. Search US National Archives Catalog (RG 36 Customs, RG 85 INS, St. Albans, Borders) — LIVE HTTP 200
uv run scripts/migration_corridors_cli.py nara-passengers \
  --query "St. Albans" --rg 85 --limit 5 --output /tmp/nara_st_albans.json
uv run scripts/migration_corridors_cli.py nara-passengers \
  --query "Liverpool passenger" --rg all --online-only --limit 5 --output /tmp/nara_liverpool.json

# 2. Search Internet Archive shipping registers, Lloyd's Register & steamship histories — LIVE HTTP 200
uv run scripts/migration_corridors_cli.py ia-shipping \
  --query "Carpathia" --limit 5 --output /tmp/ia_carpathia.json

# 3. Look up historical ocean liners & emigrant vessels via Wikidata MediaWiki API — LIVE HTTP 200
uv run scripts/migration_corridors_cli.py wikidata-ships \
  --query "RMS Carpathia" --limit 3 --output /tmp/wd_carpathia.json

# 4. Check statutory manifest columns & port-specific fire/gap traps for any year
uv run scripts/migration_corridors_cli.py manifest-columns \
  --year 1907 --port new-york --output /tmp/cols_1907_ny.json
uv run scripts/migration_corridors_cli.py manifest-columns \
  --year 1885 --port galveston --output /tmp/cols_1885_galveston.json

# 5. Decode INS manifest margin stamps & District-File verification codes
uv run scripts/migration_corridors_cli.py decode-ins-stamp \
  --code "3-44210,C/A,BSI,404,LPC" --output /tmp/ins_decode.json

# 6. Route a hidden migration corridor or border detour
uv run scripts/migration_corridors_cli.py corridor-router \
  --corridor uk-indirect-transmigration --output /tmp/corridor_uk.json
uv run scripts/migration_corridors_cli.py corridor-router \
  --corridor st-albans-canadian --output /tmp/corridor_st_albans.json
```

---

## Live APIs vs. Documented Portals (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Portal | Coverage | Status | Verified Behavior & Practical Notes |
|---|---|---|---|
| `nara-passengers` (`catalog.archives.gov/proxy/v3/records/search`) | US NARA Catalog (`RG 36` Customs 1820–1891, `RG 85` INS 1891+, St. Albans `M1461`/`M1464`, US–Mexico borders, Chinese Exclusion, `RG 21` courts) | `VERIFIED` | Live HTTP 200 JSON API returning `naId`, Record Group/Series hierarchy, microform IDs, and direct digitized JPG URLs. Avoid raw boolean `OR` in `q` (causes NARA v3 error); CLI handles clean keyword scoping. |
| `ia-shipping` (`archive.org/advancedsearch.php`) | 40M+ digitized texts: *Lloyd's Register*, Morton Allan Steamship Directory, port histories, passenger abstracts & emigration guides | `VERIFIED` | Live HTTP 200 JSON API returning item identifiers, dates, subjects, and direct `details_url` + `_djvu.txt` OCR download links. |
| `wikidata-ships` (`wikidata.org/w/api.php`) | Historical ocean liners, steamships & packet ships (*SS Saint Paul*, *RMS Carpathia*, *SS Rotterdam*, *RMS Lusitania*) | `VERIFIED` | Live HTTP 200 MediaWiki API (`wbsearchentities` + `wbgetentities`) resolving operators/lines (`P137`), builders (`P176`), ports of registry (`P532`), launch/maiden/wreck event dates (`P793` + `P585`), and Wikipedia links — avoids WDQS SPARQL 429 limits. |
| **Statue of Liberty–Ellis Island Foundation** (`heritage.statueofliberty.org`) | ~65M **Port of New York ONLY** arrivals (`1820–1957`, incl. Castle Garden era, cabin & crew) | `DOCUMENTED` | Search requires free account login; covers **New York ONLY** (zero Boston, Philadelphia, Baltimore, or border records). Inspect interactively in a browser. |
| **CastleGarden.org** (`castlegarden.org`) | Port of New York (`1820–1913`) legacy index | `DOCUMENTED` | Legacy HTML portal; use interactively in browser or cross-check against NARA `M237`/`T715` and Steve Morse One-Step (`stevemorse.org`). |
| **Ancestry & FamilySearch** | Global ship manifests, Hamburg (`col. 1068`), St. Albans, and UK/Canadian indexes | `DOCUMENTED` | Paywall (Ancestry) and login-gated film/index viewer (FamilySearch); search interactively in a browser. |
| **UK Outward Lists `BT 27`** (Findmypast / Ancestry) | UK Outward Passenger Lists (`1890–1960`, Liverpool, Southampton, Glasgow, London, Queenstown) | `DOCUMENTED` | Paywalled on Findmypast/Ancestry; pre-1890 outward lists did not survive, and some short-stay transmigrants are omitted. |
| **CEMLA** (`cemla.com`) | Buenos Aires, Argentina arrivals (`1882–1960`, 4M+ entries) | `DOCUMENTED` | Protected by interactive CAPTCHA; search manually in a browser (never automate/bypass). |
| **Library and Archives Canada (LAC)** (`bac-lac.gc.ca`) | Canadian Arrival Lists (`RG 76`, Quebec 1865–1935, Halifax 1881–1935, Victoria/Vancouver) | `DOCUMENTED` | Protected by Cloudflare/Security Check WAF (`HTTP 403` to CLI); search interactively in a browser. |

---

## Statutory Manifest Columns & Breakthrough Years (`manifest-columns`)

Never assume a manifest "should" contain a birth village or parent's name without checking the **statutory law active in that exact year**:

1. **1820–1892 Customs Passenger Lists (Steerage Act of 1819, eff. 1 Jan 1820):**
   - **Columns:** Name, Age, Sex, Occupation, Country to which they belong, Country of intended residence, Died on voyage.
   - **Critical Trap:** **NO town/village of birth, NO relative at home, NO US destination street address!** Rely on family clusters, companions, Hamburg/Bremen departure lists, or a later return trip.
2. **1893–1896 (Immigration Act of 3 March 1893):**
   - **Breakthrough:** Added **final destination**, **who paid passage**, money on hand, **prior US stays (dates & place!)**, and **US receiving relative (name, relationship & address)**.
3. **1897–1902:**
   - **Breakthrough:** Added **Last Permanent Residence** (often capturing town/province before exact birthplace was required).
4. **1903–1905 (Immigration Act of 3 March 1903):**
   - **Breakthrough:** Added **"Race or People"** — essential for multi-ethnic empires (separating *Polish, Hebrew, Ruthenian/Ukrainian, Slovak, Croatian, Lithuanian, German* inside *Austria-Hungary* or *Russia*).
5. **1906 (Naturalization Act of 29 June 1906):**
   - **Breakthrough:** Added **exact city/town of birth** and **personal physical description** to support federal Certificates of Arrival.
6. **1907–1916 (Immigration Act of 20 Feb 1907 — 2-Page Manifest!):**
   - **GOLDMINE ERA:** Split across **Sheet 1 and Sheet 2** — **ALWAYS read BOTH pages** (match exact line number `1–30`)!
   - Added **Column 11**: *Name and complete address of nearest relative or friend in country whence alien came* — the single richest genealogical field on any US manifest!
7. **1917–1923 (Immigration Act of 5 Feb 1917):**
   - **Breakthrough:** Added **language in which alien can read/write** (reveals true mother tongue/minority dialect).
8. **1924–1957+ (Immigration Act of 1 July 1924):**
   - **Breakthrough:** Added **consular Immigration Visa Number, place (exact US Consulate!), and date of visa issue** — unlocking **USCIS Visa Files (1 Jul 1924 – 31 Mar 1944)**!

---

## Decoding INS Margin Stamps & Detention Sheets (`decode-ins-stamp`)

Stamps and handwritten margin numbers in a **different ink or handwriting** were added *years later* during naturalization or status verification, whereas red/blue/pencil marks on the left or remarks column were made on **arrival day**:

- **District-File Numbers (e.g., `2-145892`, `3-44210`, `11X-9932`):**
  - Prefix = INS Naturalization District (`1` Boston, `2` New York, `3` Philadelphia, `4` Baltimore, `7` Buffalo, `8` Detroit, `10` Cleveland/Pittsburgh, `11` Chicago, `13` San Francisco, `14` San Antonio, `16` Los Angeles, `17` New Orleans, `18` Seattle, `21` Newark, `23` Hartford, etc.).
  - Trailing number = Certificate of Arrival / Form 505 control number (often with verification date & clerk initials). Search court **Petitions for Naturalization** ~1–12 months after that date and request the **USCIS C-File**!
- **`C/A` & `505`:** Certificate of Arrival issued / Form 505 verification for post-27 Sep 1906 naturalization.
- **`404` (Registry Act of 2 March 1929):** Immigrant arrived before **3 June 1921** with no original manifest found (or under another name) -> unlocks a **USCIS Registry File (1929–1944)** containing photos, affidavits, and alias history!
- **`BSI` / `SI` & `X` / `D` & `LPC`:** Detained or held for **Board of Special Inquiry** (often *LPC = Likely to Become a Public Charge*). **ALWAYS flip to the end of that ship's manifest** for the *Record of Detained Aliens* and *Record of Aliens Held for Special Inquiry* pages!
- **`Hosp` / `Trachoma`:** Port hospital admission (discharge date may be weeks after ship arrival).
- **`US Cit` / `USC`:** Returning US citizen — search **US Passport Applications (1795–1925, NARA `M1490`/`M1372`)**!
- **`Non-Imm` / `Sec. 3(2)`:** Temporary visitor under the 1924 Act (no permanent quota visa file for that crossing).
- **`NOB` / `Not Shipped` / `Did Not Sail`:** Crossed out — passenger never boarded; check the next 1–3 sailings of the same line!

---

## Debunking the Two Biggest Manifest Myths & Real Port Gaps

1. **Myth #1: "Everyone came through Ellis Island" (and "Ellis Island burned all records in 1897"):**
   - **Fact:** Ellis Island did not open until **1 Jan 1892** and processed **Port of New York arrivals ONLY**. Check **Baltimore** (huge Bremen/Midwest German & Slavic hub), **Philadelphia** (Red Star Line from Antwerp), **Boston**, **New Orleans**, **Galveston**, **San Francisco / Angel Island**, **Quebec**, and **Halifax**!
   - **1897 Fire Reality:** The **15 June 1897 Ellis Island fire** destroyed *NY State* Castle Garden/Barge Office administrative files (1855–1890) and 1892–1897 station correspondence — it did **NOT** destroy the federal US Customs lists (`M237`, 1820–1897) or post-1897 INS lists (`T715`)!
2. **Where Records ACTUALLY Burned or Have Real Gaps:**
   - **San Francisco Pre-1893:** Destroyed in the **April 1906 earthquake & fire** (reconstruct 1849–1892 via *Daily Alta California* / *SF Call* shipping lists & Honolulu/Victoria BC logs).
   - **Galveston `1871–1895` Gap:** Federal arrival lists for Dec 1871–Dec 1895 are largely missing (reconstruct via *Galveston Daily News*, Bremen/Hamburg departure lists, and Texas naturalizations).
   - **Bremen Departure Lists:** Routinely pulped after 3 years (1875–1908) and bombed in WWII; complete runs survive **ONLY for 1907–1908, 1913–1914, and 1920–1939** (NYPL).
   - **Hamburg Departure Lists (`1850–1934`):** Survive broadly **EXCEPT for the 1915–1919 WWI gap**.
   - **Quebec Pre-1865:** Regular surviving Canadian federal lists (`LAC RG 76`) begin in **1865**.

---

## Hidden Migration Corridors & USCIS Genealogy Bridge (`corridor-router`)

1. **UK Indirect Transmigration (`uk-indirect-transmigration`):** Poles, Jews, Lithuanians, Swedes, Norwegians, Finns, and Czechs sailed from **Hamburg, Bremen, Libau, Gothenburg, Oslo, or Antwerp** across the North Sea to **Hull, Grimsby, or Leith**, rode emigrant trains across England/Scotland to **Liverpool, Glasgow, or Southampton**, and boarded Cunard/White Star/Allan ships to North America. *"Sailed from Liverpool"* NEVER proves British ancestry — check **Hamburg Indirect Lists** (`Indirekte Listen`), Scandinavian police protocols, and Column 11/Race on the arrival sheet!
2. **St. Albans Canadian Border Crossings (`st-albans-canadian`, `1895–1954`):** Millions bound for Chicago, Detroit, Minneapolis, or Boston sailed into **Quebec City, Montreal, Halifax, or Saint John** and crossed overland into the US. NARA **`M1464` (Soundex 1895–1924)** and **`M1461` (1895–1954)** cover **ALL US–Canada ports from Maine to Washington State** (not just Vermont!) and often name the original Atlantic ocean liner!
3. **US–Mexico Border & Veracruz/Havana Stepping Stones (`us-mexico-border`):** El Paso (`M1757`), Laredo (`M1772`), Brownsville (`M1502`), and Nogales (`M1769`) capture not only Mexican migration and Braceros (`1942–1964`), but also **Syrian, Lebanese, Armenian, Jewish, Spanish, and Chinese** migrants who landed at **Veracruz, Tampico, or Havana** after the 1921/1924 US Quota Acts.
4. **Chain Migration & 2nd-Voyage Forensics (`chain-migration`):** Always search for **return visits** (a 1909 re-entry manifest holds 3x more genealogical detail than an 1889 Customs arrival) and mine **Column 11 + "Going to join..." + adjacent manifest lines** to reconstruct an entire village's transplanted FAN club.
5. **USCIS Genealogy Program (`uscis.gov/history-and-genealogy/genealogy`):** Order **C-Files** (`27 Sep 1906 – 31 Mar 1956`), **Visa Files** (`1 Jul 1924 – 31 Mar 1944`), **Registry Files** (`2 Mar 1929 – 31 Mar 1944`), and **A-Files** (`1 Apr 1944 – 1 May 1951`) via Form **`G-1041`** (index search) and **`G-1041A`** (record copy).

---

## Rate Limiting & Ethics
- Every HTTP request in `scripts/migration_corridors_cli.py` uses `fcntl` exclusive locking on `/tmp/migration_corridors_ratelimit.lock` to enforce a strict **cross-process `1 req/s` ceiling**, with exponential backoff on HTTP 429/5xx.
- **No CAPTCHA, login, or paywall bypass:** Portals gated by logins, paywalls, WAFs, or CAPTCHAs (Ancestry, FamilySearch, Statue of Liberty–Ellis Island Foundation login search, CEMLA CAPTCHA, Findmypast `BT 27`, LAC WAF) are documented honestly as `DOCUMENTED` browser-only portals.
- **Living-Person Privacy:** Never publish or expose A-numbers, passport numbers, or post-1940 visa/border records of potentially living individuals.
