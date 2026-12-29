---
name: military-service-and-pension-forensics
description: >-
  Evidence-first military service, war-pension, conscription-window, and
  fire-reconstruction forensics across US, UK, Canada, Australia, Italy,
  France, and Germany. Queries 6 live HTTP 200 APIs — US National Archives
  Catalog (/proxy/v3/records/search — Rev War, War of 1812, Civil War/USCT
  pensions, WWII records & digitized JPGs), US VA Master Index (7M+ veterans
  that survived the 1973 NPRC fire) & NY WWI National Guard Service Cards via
  Reclaim The Records, Georgia & Alabama State Military Archives (Confederate
  Pensions, Muster Rolls, Enlistment Oaths & AL Military Service Reports w/
  IIIF scans), Official UK Gazettes, Internet Archive rosters, and Wikidata —
  paired with deterministic 7-nation draft-eligibility windows and 1973 St.
  Louis NPRC & 1940 UK Blitz fire-reconstruction stacks.
---

# Military Service, Pension & Fire-Reconstruction Forensics

## Overview
Military and war-pension files are among the **densest biographical records in genealogy**, routinely preserving exact birth dates, birth towns, physical descriptions, occupations, marriage proofs, family Bible pages, children's birthdates, and decades of post-war addresses. Yet researchers routinely stall on two avoidable traps:
1. **Concluding "the records burned" too early:** Even when the **1973 St. Louis NPRC Fire** (~80% of 1912–1960 US Army & ~75% of 1947–1964 Air Force OMPFs) or the **1940 UK Blitz Arnside Street Fire** (~60% of WWI British Army `WO 363`) destroyed a central personnel folder, **parallel administrative layers survived intact** — the **US VA Master Index (7M+ veterans, searchable live via `va-master-and-wwi-ny`!)**, VA BIRLS/`XC-Files`, county DD-214 books, state war bonuses, Morning Reports, `WO 372` Medal Index Cards, `WO 364` Unburnt Pension Files, and 1918–1921 Absent Voters Lists.
2. **Missing multi-cohort & cross-border enlistments:** Men too old for early WWI drafts were swept into the **12 Sep 1918** registration (born Sep 1872–Sep 1900) and the **27 Apr 1942 "Old Man's" Registration** (born Apr 1877–Feb 1897), while many US residents and British/Irish immigrants served in the **100%-digitized Canadian CEF (`RG 150`)** or **Australian AIF (`B2455`)**.

Use `scripts/military_records_cli.py` to:
1. Search **6 verified live HTTP 200 public-domain military APIs** (`nara-search`, `va-master-and-wwi-ny`, `state-military-archives`, `uk-gazette-military`, `ia-military`, `wikidata-military`) — free public-domain alternatives to Fold3 without scraping paywalled sites!
2. Compute **every exact conscription, draft registration, and pension window** (`draft-eligibility`).
3. Build **10-source / 8-source fire-reconstruction playbooks** (`fire-reconstruction-plan`).

## Dependencies
- `uv` (to run `scripts/military_records_cli.py`, 100% Python 3.10+ stdlib-only, zero third-party packages)
- Pair with `genealogy-gps-research` (proof standards & living-veteran privacy), `surname-reverse-engineering` (dialect/transliteration variants), `uk-england-wales-scotland-genealogy`, `italian-state-archives-genealogy` (`salerno`, `cosenza`, `messina`), `french-belgian-francophone-genealogy`, `german-austrian-swiss-dach-genealogy`, and `us-vital-census-bridge`.

## Quick Start
```bash
# 1. LIVE US VA Master Index (7M+ veterans — SURVIVED 1973 NPRC Fire!) & NY WWI National Guard Service Cards
uv run scripts/military_records_cli.py va-master-and-wwi-ny \
  --collection both --limit 6 --output /tmp/va_wwi_ny.json

# 2. LIVE Georgia & Alabama State Military Archives (Confederate Pensions/Muster/Oaths & AL Military Reports + IIIF!)
uv run scripts/military_records_cli.py state-military-archives \
  --source ga-pensions --query "Smith" --limit 5 --output /tmp/ga_pensions.json
uv run scripts/military_records_cli.py state-military-archives \
  --source al-military --query "Smith" --limit 5 --output /tmp/al_military.json

# 3. Search US National Archives Catalog (Rev War/Civil War pensions RG 15, digitized JPGs) — LIVE HTTP 200
uv run scripts/military_records_cli.py nara-search \
  --query "Cuthbertson" --record-group 15 --online-only --limit 10 \
  --output /tmp/nara_rg15.json

# 4. Search Official UK Gazettes (London, Edinburgh, Belfast) for WWI/WWII commissions & awards — LIVE HTTP 200
uv run scripts/military_records_cli.py uk-gazette-military \
  --query "Cuthbertson regiment" --start-year 1914 --end-year 1919 --limit 10 \
  --output /tmp/gazette_wwi.json

# 5. Inside-book OCR search across Internet Archive military rosters & regimental histories — LIVE HTTP 200
uv run scripts/military_records_cli.py ia-military \
  --query "Cuthbertson" --mode fts --limit 10 --output /tmp/ia_military.json

# 6. Resolve Wikidata military rank, branch, conflicts, awards & TNA/ODNB/CWGC IDs — LIVE HTTP 200
uv run scripts/military_records_cli.py wikidata-military \
  --query "Douglas Haig" --limit 3 --output /tmp/wd_haig.json

# 7. Compute exact draft, conscription & pension windows for a birth year/date
uv run scripts/military_records_cli.py draft-eligibility \
  --birth-year 1894 --birth-date 1894-05-12 --country us --sex M \
  --output /tmp/draft_1894_us.json
uv run scripts/military_records_cli.py draft-eligibility \
  --birth-year 1896 --country all --sex M --output /tmp/draft_1896_all.json

# 8. Generate 1973 NPRC Fire or 1940 UK Blitz Fire reconstruction plan
uv run scripts/military_records_cli.py fire-reconstruction-plan \
  --disaster 1973-nprc --branch army --era wwii --state PA --surname "Cuthbertson" \
  --output /tmp/fire_nprc.json
uv run scripts/military_records_cli.py fire-reconstruction-plan \
  --disaster 1940-uk-blitz --branch army --output /tmp/fire_uk_blitz.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Source | Coverage | Status | Notes & Critical Empirical Findings |
|---|---|---|---|
| `va-master-and-wwi-ny` (`archive.org`, Reclaim The Records FOIA) | **US Veterans Affairs Master Index (`vamasterindex`, 7M+ veterans — survived 1973 NPRC fire!)** & **NY WWI National Guard Service Cards (`newyork_nationalguardservicewwi`)** | `VERIFIED` | Live HTTP 200 IA API returning reel PDFs/OCR links; VA Master Index gives Claim/XC-File numbers needed to pull surviving VA folders after 1973 fire! |
| `state-military-archives` (`vault.georgiaarchives.org` & `digital.archives.alabama.gov`) | **Georgia Confederate Pensions (`/pension`, `/TestApps`), Muster Rolls (`/cmr`), Enlistment Oaths (`/confed`)** & **Alabama Military Service Reports (`/p17217coll16`) & Civil War Newspapers (`/cwnp`)** | `VERIFIED` | Live HTTP 200 CONTENTdm JSON returning structured soldier metadata + direct IIIF JPEG scan URLs! |
| `nara-search` (`catalog.archives.gov/proxy/v3/records/search`) | US NARA Catalog (`RG 15` Pensions, `RG 94` CMSRs, `RG 407` WWII, `RG 24` Navy, `RG 389` POWs, `M804` Rev War) | `VERIFIED` | Live HTTP 200 JSON API returning `naId`, Record Group/Series hierarchy, microform IDs, and direct digitized JPG URLs. **Note:** NARA's documented `/api/v2/` path returns the React SPA HTML shell even on 200; the CLI queries `/proxy/v3/records/search` and rejects any HTML fallback. |
| `uk-gazette-military` (`thegazette.co.uk`) | Official London, Edinburgh & Belfast Gazettes (`1665–present`) | `VERIFIED` | Live HTTP 200 JSON API for commissions, promotions, casualty lists, gallantry awards (`--awards-only`), and estate notices. **Trap:** Pre-1960 historical OCR pages carry `category=null`, so omit `--categorycode` for WWI/WWII/Boer War searches! |
| `ia-military` (`archive.org`) | 40M+ digitized books, regimental histories, state Adjutant General rosters & war bonus volumes | `VERIFIED` | Live HTTP 200 inside-book OCR (`--mode fts`) and catalog metadata (`--mode catalog`). |
| `wikidata-military` (`wikidata.org` & `query.wikidata.org`) | Historical commanders, medal recipients, conflicts & archival IDs | `VERIFIED` | Live HTTP 200 entity & SPARQL API resolving `P241` branch, `P410` rank, `P607` conflict, `P166` awards, `P1415` ODNB, `P3029` TNA, `P1908` CWGC, and `P535` Find a Grave. |
| **Library and Archives Canada (LAC)** (`bac-lac.gc.ca`) | **WWI CEF (`RG 150`, 620k+ files 100% digitized!)**, Boer War (`RG 9/38`), WWII Fatalities (`RG 24`) | `DOCUMENTED` | Protected by Security Check WAF (`HTTP 403` to automated CLI); browse interactively in a standard browser. |
| **National Archives of Australia (NAA)** (`recordsearch.naa.gov.au`) & **AWM** (`awm.gov.au`) | **WWI AIF (`B2455`, 376k+ dossiers 100% digitized!)**, WWII `B883`/`A9300`, Boer War | `DOCUMENTED` | NAA RecordSearch is session-driven and AWM's legacy API path returns `HTTP 404`; inspect directly in a browser. |
| **Commonwealth War Graves Commission (CWGC)** (`cwgc.org`) | Global Commonwealth WWI & WWII dead | `DOCUMENTED` | Protected by Azure WAF JS challenge; inspect in a standard browser. |
| **Fold3 (`fold3.com`) & Commercial Military Portals** | US/UK/Allied compiled military records | `DOCUMENTED` | Commercial paywall (AI cannot access — exhaust `va-master-and-wwi-ny`, `state-military-archives`, `nara-search`, and free public library Fold3 access first!). |
| **Auckland Museum Online Cenotaph** (`aucklandmuseum.com`) | New Zealand WWI & WWII service personnel | `DOCUMENTED` | Returned `HTTP 403` to automated CLI requests; inspect in a standard browser. |
| **Italian *Liste di Leva* / *Ruoli Matricolari*** | Salerno (`>548k`), Cosenza, Messina, provincial *Archivi di Stato* | `VERIFIED` (in `italian-state-archives-genealogy`) | Query directly via `italian-state-archives-genealogy` (`salerno`, `cosenza`, `messina`). |

---

## Conscription, Draft & Service Cohort Reference (`draft-eligibility`)

### 1. United States (1775–1973)
- **Revolutionary War (`1775–1783`):** Pension Acts of `1818`, `1820`, `1832` (survivors) and `1836`/`1838`/`1848`/`1853` (widows), `RG 15` (`M804`/`M805`), Bounty-Land Warrants, and `1840 Census of Pensioners`.
- **War of 1812 (`1812–1815`):** `RG 94` CMSRs, Bounty-Land Acts (`1850`, `1855`), Pension Acts of `1871` & `1878` (`M313`).
- **Mexican-American War (`1846–1848`):** `RG 94` (`M316`/`M616`), `RG 15` Old War & `1887` Pension Act.
- **Civil War (`1861–1865`) & Enrollment Act Draft (`1863–1865`, men 20–45):**
  - Union CMSRs (`RG 94`), **USCT** files, and Federal Union Pensions (`RG 15`, `T288` index — General Law `1862` + Dependent Pension Act `1890`). **Confederate pensions are STATE-level** (Alabama, Georgia, Texas, Virginia, North Carolina, etc.), never federal!
  - **1890 Veterans & Widows Schedule (`M123`) Firewall:** Survived **ONLY for Kentucky (partial) through Wyoming + DC**; **Alabama through Kansas (and half of Kentucky) were destroyed** in the 1921 Commerce Building fire. Check **1910 Census Col. 30** (`UA`/`UN`/`CA`/`CN`) and **1930 Census Col. 30–31** (`Civ`) as backups.
- **Spanish-American War (`1898`) & Philippine-American War (`1899–1902`):** `RG 94` CMSRs, `RG 15` (`T288`), `1930 Census` (`Sp`).
- **WWI Selective Service Draft (`1917–1918`, `M1509`, ~24M men, free on FamilySearch):**
  - **1st Reg (`5 Jun 1917`):** Men ages **21–31** (born **6 Jun 1886 – 5 Jun 1896**).
  - **2nd Reg (`5 Jun & 24 Aug 1918`):** Newly turned **21** (born **6 Jun 1896 – 24 Aug 1897**).
  - **3rd Reg (`12 Sep 1918`):** Men ages **18–45** (born **13 Sep 1872 – 12 Sep 1900**).
  - **Rule:** Non-citizen aliens STILL had to register; cards capture exact birth date, foreign town/country, employer, nearest relative, and the ancestor's **own signature**.
- **WWII Draft (`1940–1946`, `RG 147`):**
  - **1st (`16 Oct 1940`) & 2nd (`1 Jul 1941`):** Ages **21–36** (born ~1904–1920).
  - **3rd (`16 Feb 1942`):** Ages **20–44** (born ~1897–1921).
  - **4th "Old Man's" Registration (`27 Apr 1942`):** Men ages **45–64** — born **28 Apr 1877 – 16 Feb 1897**! **CRITICAL TRAP:** **FamilySearch Pennsylvania collection `2603579` EXCLUDES the 4th Registration** — check Ancestry, Fold3, or NARA St. Louis directly!
  - **5th (`30 Jun 1942`) & 6th (`Dec 1942–1946`):** Ages **18–20** (born **1922–1928**).
- **Korean War (`1950–1953`) & Vietnam War (`1964–1973`, lottery `1969–1972`):** Respect **62-year NPRC archival rule** and living-veteran privacy!

### 2. United Kingdom, Canada & Australia
- **UK Pre-1914 (`WO 97` 1760–1913, Boer War `WO 100`/`WO 128`) & Royal Navy (`ADM 188` 1853–1928):** **SURVIVED INTACT** (never stored at Arnside Street).
- **UK WWI (`1914–1918`, Military Service Acts `1916`/`1918` ages 18–51):** `WO 363` (~60% burned 1940), `WO 364` (Unburnt pension files), `WO 372` (5.4M Medal Index Cards — intact!), `WO 339`/`374` (Officers), `AIR 79` (RAF), `ADM 188` (Royal Navy).
- **Canada WWI (`RG 150`, ~620k CEF dossiers) & Australia WWI (`NAA Series B2455`, ~376k AIF dossiers):** **100% SURVIVED & DIGITIZED FREE ONLINE** — check both whenever an ancestor emigrated to or through Canada/Australia or enlisted across borders in 1914–1917!

### 3. Continental Europe (Italy, France, Germany)
- **Italy (*Leva Militare*):** **`Classe di Leva` = birth year** (called up at age **18–20**). *Liste di Leva* list EVERY male in the cohort (even emigrants marked *renitente*) with exact birth date, town, father, and **mother's maiden surname**; *Ruoli Matricolari* open ~70–75 years post-birth.
- **France (*Registres Matricules*, Series `1 R` / *Grand Mémorial*):** **`Classe` = birth year + 20**. Tracks **every residential move from age 20 to age 46**, parents, physical description, and WWI/WWII units.
- **Germany (WWII & WWI Firewall):** **Prussian Army** personnel files burned in **Potsdam (Apr 1945)**, **EXCEPT** **Bavaria (`BayHStA`), Württemberg (`HStA Stuttgart`), Saxony (`HStA Dresden`), and Baden (`GLAK`)** survived intact, the **Imperial Navy** (`BArch-MA` Freiburg) survived, AND the **WWI *Verlustlisten* (~8.5M casualty entries)** survived completely for ALL German states! For WWII, query **Bundesarchiv Abt. PA (formerly WASt, Berlin)**, Volksbund, DRK Suchdienst, and Arolsen Archives.

---

## Fire-Reconstruction Firewalls (`fire-reconstruction-plan`)

1. **1973 St. Louis NPRC Fire (`12 Jul 1973`):**
   - **What burned:** ~80% of US Army files discharged **1 Nov 1912 – 1 Jan 1960**; ~75% of US Air Force files discharged **25 Sep 1947 – 1 Jan 1964** (heaviest loss: surnames **Hubbard–Z**).
   - **What did NOT burn:** **US Navy, Marine Corps, and Coast Guard** files (mostly survived!), plus ~20% of Army files, **VA BIRLS & VA Claim Files (`XC-Files`)**, **County Recorder DD-214 Books**, **State Bonus Files**, **Morning Reports (1912–1959)**, **Final Pay Vouchers (`1940–1945` B-Files)**, **VA Headstone Applications (`M1916`)**, **NARA WWII Enlistment (`AAD`)**, **Selective Service Draft Cards**, **WWII Hospital Admission Cards (`SGO`)**, and **local newspapers / IA unit histories**.
2. **1940 UK Blitz Arnside Street Fire (`Sep 1940`):**
   - **What burned:** ~60% of WWI British Army Other Ranks service files (`WO 363`, leaving ~40% charred).
   - **What did NOT burn:** **Medal Index Cards (`WO 372`)**, **Silver War Badge Rolls (`WO 329`)**, **Unburnt Pension Files (`WO 364` & `PIN 26`)**, **Absent Voters Lists (`1918–1921`)**, **CWGC / `SDGW`**, **The Gazette**, **Regimental War Diaries (`WO 95`)**, **Royal Navy (`ADM 188`)**, **RAF (`AIR 79`)**, **CEF (`RG 150`)**, and **AIF (`B2455`)**.

---

## Rate Limiting & Ethics
- Every HTTP request in `scripts/military_records_cli.py` uses `fcntl` exclusive locking on `/tmp/military_records_ratelimit.lock` to enforce a strict **cross-process `1 req/s` ceiling**, with exponential backoff on HTTP 429/5xx.
- **No CAPTCHA, paywall, or login bypass:** Portals gated by WAFs/sessions (`bac-lac.gc.ca`, `cwgc.org`, `aucklandmuseum.com`, `recordsearch.naa.gov.au`) are documented as browser-only targets rather than scraped.
- **Living-Veteran Privacy:** Never expose SSNs, living veterans' service numbers, or restricted WWII/Korean/Vietnam records in public exports.
