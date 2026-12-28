---
name: hungarian-romanian-moldovan-and-carpathian-genealogy
description: >-
  Evidence-first genealogy and border-bridge workflow for Hungarian (Magyar,
  Székely, Csángó), Romanian (Old Kingdom Regat, Transylvania, Banat, Crișana,
  Maramureș, Bukovina, Dobruja), Moldovan (Bessarabia), Transylvanian Saxon
  (Siebenbürger Sachsen), Danube Swabian (Donauschwaben), and Upper Hungary /
  Carpathian Basin lineages. Bundles a Python 3.10+ stdlib-only CLI querying
  verified HTTP-200 live APIs — Matricula Online (Burgenland & Vojvodina/Subotica
  parish registers), Wikidata MediaWiki API (multilingual hu/ro/de/sk/sr/uk/hr/en
  village resolution + P625 coords), Europeana v2, and Internet Archive
  (Ortsfamilienbücher & 1873/1913 Helységnévtár) — paired with deterministic
  decoders for Hungarian SURNAME Given order, the -né married-woman trap
  (Kovács Jánosné), 1815–1945 Névváltoztatások Magyarization, Romania/Moldova/
  Serbia Julian-to-Gregorian shifts, 1920 Treaty of Trianon archive splitting,
  Bessarabian 4-regime shifts & 1941/1949 deportations, and Danube Swabian
  Ulmer Schachtel colonization & 1944–1948 displacement.
---

# Hungarian, Romanian, Moldovan & Carpathian Basin Genealogy

## Overview

Tracing ancestors across the **Carpathian Basin, Lower Danube, and Bessarabia** requires mastering **three interlocking archival fractures**:

1. **The 1920 Treaty of Trianon & Multi-Empire Border Splits:** Before 1918–1920, a single Hungarian *vármegye* (county) system spanned modern **Hungary, Slovakia (Upper Hungary / *Felvidék*), Carpathian Ruthenia (*Kárpátalja*, now Ukraine), Transylvania, Banat, Crișana, Maramureș (Romania), Vojvodina/*Délvidék* (Serbia/Croatia), and Burgenland/*Őrvidék* (Austria)**. Pre-1918 US ship manifests routinely list Slovaks, Rusyns, Transylvanian Romanians, Banat Swabians, and Vojvodina Serbs as **"Hungary"** or **"Austria-Hungary"**, while Bukovinians appear as **"Austria"** and Bessarabians as **"Russia"**.
2. **Hungarian Eastern Name Order & the `-né` Married-Woman Trap:** Hungarian civil and church records write **`SURNAME Given`** (`Kovács János`), which US manifests reverse to `János Kovács` / `John Kovacs`. Even trickier: married women appear as **`Kovács Jánosné`** (*"Mrs. János Kovács"*), erasing both her own given name and her maiden surname (*leánykori név*) unless you inspect a marriage entry, child's post-1895 civil birth act, or death record.
3. **1815–1945 *Névváltoztatások* (Magyarization) & Multi-Regime Scripts:** Millions of German, Jewish, Slovak, Romanian, and South Slavic residents of Greater Hungary officially translated or replaced surnames (`Schneider → Szabó`, `Schmidt → Kovács`, `Schwarz → Fekete`, `Pop → Papp`). Meanwhile, **Old Kingdom Romania** (*Regat*) used **Romanian Cyrillic** until ~1860 and the **Julian calendar** until **April 1/14, 1919**, while **Moldova/Bessarabia** cycled through **Ottoman-Moldavian → Russian Empire (1812–1917) → Romania (1918–1940/1941–1944) → Moldavian SSR (1940–1991) → Moldova (1991+)**.

> **Evidence Grading Standard:** Every endpoint and portal below is explicitly tagged **`VERIFIED`** (probed live on HTTP 200 during build/verification) or **`DOCUMENTED`** (authoritative archive or portal requiring login, subscription, browser session, or formal request). Never bypass logins, paywalls, or CAPTCHAs.

---

## Dependencies

- `uv` (runs the Python 3.10+ stdlib-only CLI [`scripts/carpathian_danube_cli.py`](file:///home/antigravity/ItIsCuthNotCup/genealogy-agent-skills/hungarian-romanian-moldovan-and-carpathian-genealogy/scripts/carpathian_danube_cli.py))
- Pair with `genealogy-gps-research`, `surname-reverse-engineering`, `migration-ship-manifests-and-border-crossings`, `german-austrian-swiss-dach-genealogy` (for Vienna *Hofkammerarchiv* & Austrian crownland context), `polish-ukrainian-czech-central-european-genealogy` (for Bukovina/Galicia/Slovakia/Ruthenia overlap), and `jewish-holocaust-and-diaspora-genealogy` (for Hungarian/Romanian/Bessarabian Shoah & Neolog/Orthodox *Izraelita* records).

---

## Quick Start (`uv run` Examples)

```bash
# 1. Live query of Matricula Online for Burgenland / Vojvodina / Subotica parishes
uv run scripts/carpathian_danube_cli.py matricula-danube \
  --place "Subotica" --fetch-books 2 --limit 5 --output /tmp/mat_subotica.json

# 2. Resolve Carpathian/Danube place names across hu/ro/de/sk/sr/uk/hr/en + P625 coords
uv run scripts/carpathian_danube_cli.py wikidata-carpathian \
  --query "Kolozsvár" --kind place --limit 5 --output /tmp/wd_kolozsvar.json

# 3. Search Europeana v2 digitized collections for Hungary, Romania, Moldova & neighbors
uv run scripts/carpathian_danube_cli.py europeana-danube \
  --query "Transylvania" --country romania --limit 10 --output /tmp/eu_transylvania.json

# 4. Search Internet Archive for Ortsfamilienbücher, 1873/1913 Helységnévtár & directories
uv run scripts/carpathian_danube_cli.py ia-danube-swabian \
  --query "Helységnévtára" --scope hungary-gazetteers --limit 10 --output /tmp/ia_helyseg.json

# 5. Decode Hungarian SURNAME Given order, -né married-woman trap & Magyarization pairs
uv run scripts/carpathian_danube_cli.py decode-danube-names \
  --name "Kovács Jánosné" --output /tmp/name_ne.json

# 6. Exact Julian <-> Gregorian conversion for Old Kingdom Romania / Bessarabia / Banat
uv run scripts/carpathian_danube_cli.py convert-carpathian-dates \
  --date 1919-03-31 --from julian --jurisdiction romania-old-kingdom --output /tmp/cal_ro.json

# 7. Route regional archives, record classes & Trianon/Bessarabia traps
uv run scripts/carpathian_danube_cli.py route-carpathian \
  --region moldova-bessarabia --year 1905 --output /tmp/route_md.json
```

---

## Live Endpoints & Regional Archive Matrix (`VERIFIED` vs `DOCUMENTED`)

| Resource / Portal | Status | Primary Holdings & Record Classes | Access Notes & Critical Caveats |
| --- | --- | --- | --- |
| **Matricula Online** (`data.matricula-online.eu` via `matricula-danube`) | `VERIFIED` (Live HTTP 200) | Digitized Catholic & Protestant parish books for **Burgenland** (pre-1921 Western Hungary: *Ev. A.B./H.B.* & *Rk. Pfarren*), **Subotica (*Szabadka*) & Bajmok (*Nagelsdorf*)** in Bács-Bodrog / Vojvodina, plus Vienna & Graz border dioceses. | Core Hungary, Transylvania, Romania, Moldova & Slovakia are **not** on Matricula. |
| **Wikidata MediaWiki Action API** (`wikidata-carpathian`) | `VERIFIED` (Live HTTP 200) | Resolves towns & historical figures across `hu`, `ro`, `de`, `sk`, `sr`, `uk`, `hr`, `en` via `wbsearchentities` + `wbgetentities` (avoids WDQS SPARQL 429s) with `P625` coordinates, `P131` admin hierarchy & `P1566` GeoNames IDs. | Essential before any archive search: e.g., *Kolozsvár / Cluj-Napoca / Klausenburg*, *Temesvár / Timișoara / Temeschwar*, *Pozsony / Bratislava / Pressburg*. |
| **Europeana Search API v2** (`europeana-danube`) | `VERIFIED` (Live HTTP 200) | Digitized collections across **Hungary** (1.05M+), **Romania** (532k+), **Moldova** (4.3k+), **Austria** (2.25M+), **Slovakia** (42k+), **Serbia** (83k+), **Croatia** (189k+), and **Ukraine** (5.4k+). | Filter with `--country` and `--media-type TEXT\|IMAGE`. |
| **Internet Archive Texts** (`ia-danube-swabian`) | `VERIFIED` (Live HTTP 200) | Digitized **1873 & 1913 *Magyarország helységnévtára*** gazetteers, Danube Swabian ***Ortsfamilienbücher***, Transylvanian/Banat histories, and diaspora directories. | Use `--scope` (`danube-swabian-ofb`, `hungary-gazetteers`, `transylvania-banat`, `romania-moldova`, `upper-hungary-ruthenia`). |
| **FamilySearch Hungary Civil Registration (1895–1980) & 1869 Census** | `DOCUMENTED` | National civil births, marriages & deaths (**1 Oct 1895+**), pre-1895 parish books, **1869 Hungarian Census** (best survival in Slovakia/Transylvania/Croatia), and **Slovakia Church & Synagogue Books (1592–1930)**. | Free login required; many post-1895 civil & parish reels require a FamilySearch Center or Affiliate Library. |
| **MACSE** (`macse.hu`) | `DOCUMENTED` | *Magyar Családtörténet-kutató Egyesület*: indexed Hungarian civil, parish, *Névváltoztatás*, and cemetery databases. | Interactive portal; member login required for full index access. |
| **Hungaricana & Arcanum** (`hungaricana.hu`, `adt.arcanum.com`) | `DOCUMENTED` | **Hungaricana** (free archival library: county histories, maps, digitized *anyakönyv* & military lists); **Arcanum** (full-text OCR of Hungarian newspapers, *Budapesti Közlöny*, directories & *Névváltoztatás* notices). | Hungaricana is open browser-interactive; Arcanum requires subscription. |
| **MNL — Hungarian National Archives** (`mnl.gov.hu` / `adatbazisokonline.mnl.gov.hu`) | `DOCUMENTED` | **1715 & 1720 *Regnicolaris Conscriptio***, **1828 Land/Tax Census**, ***Névváltoztatások* (1815–1945)**, *Királyi Könyvek* (*Libri Regii* noble patents), WWII & 1956 records. | Interactive web databases + onsite/written requests in Budapest & county branches. |
| **Arhivele Naționale ale României (ANR) & *Portalul Arhivelor*** (`arhivelenationale.ro`, `portal.arhivelenationale.ro`) | `DOCUMENTED` | County DJAN *Stare Civilă* (**1865+** Old Kingdom, **1895+** Transylvania/Banat), Orthodox/Greek-Catholic *Mitrici*, 1838 Wallachian *Catagrafia*, and Transylvanian Saxon/Hungarian registers. | Official portal / written archive requests; ~100-year statutory privacy closure (recent records held by local *Primăria*). |
| **ANRM — National Archives Agency of Moldova** (`arhiva.gov.md`) | `DOCUMENTED` | Bessarabian Russian-era *Metricheskie knigi* (1812–1917), **1835/1850/1858 Revision Lists (*Revizskie skazki*)**, 1897 Census fragments, interwar Romanian *Stare Civilă* (1918–1940), and 1941/1949 Soviet deportation files (*Cartea Memoriei*). | Official portal & formal requests; recent vital acts sit at *Agenția Servicii Publice* (ASP). |
| **Vienna *Hofkammerarchiv* (*Banater Akten*)** | `DOCUMENTED` | *Finanz- und Hofkammerarchiv* (Österreichisches Staatsarchiv, Vienna): **1718–1787 Banat & Batschka *Impopulationsakten* / *Ansiedlerlisten*** (published in Wilhelm & Kallbrunner *Quellen*). | Essential bridge linking 18th-century Danube Swabian colonists back to southwest German, Alsace & Lorraine origin parishes. |
| **AKdFF & *Siebenbürgische Familienforschung*** (`akdff.de`) | `DOCUMENTED` | *Arbeitskreis donauschwäbischer Familienforscher* (Sindelfingen): hundreds of multi-generation **Danube Swabian *Ortsfamilienbücher* (OFBs)**; *Arbeitskreis für Siebenbürgische Landeskunde* (Gundelsheim) for Saxon lineages. | Catalog & printed/CD village family books; some volumes digitized on Internet Archive. |
| ***Heimatortskartei* (Bayreuth) & *Slovak State Archives*** (`minv.sk`) | `DOCUMENTED` | **Heimatortskartei** / *Lastenausgleichsarchiv* Bayreuth (post-1944 German expulsion card files from Romania, Yugoslavia, Hungary & Slovakia); **Slovak State Archives** (*Štátne archívy*: Bratislava, Nitra, Levoča, Košice, Prešov, etc.). | Formal family inquiries for *Heimatortskartei*; Slovak parish books broadly accessible via FamilySearch login. |

---

## Core Methodology & Forensic Traps

### 1. Hungarian Eastern Name Order (`SURNAME Given`) & US Manifest Reversal
- In every Hungarian civil, church, military, and census register, **`SURNAME` comes FIRST and `Given` comes SECOND**:
  - `Kovács János` = surname **Kovács**, given name **János** (*John*).
  - `Nagy Erzsébet` = surname **Nagy**, given name **Erzsébet** (*Elizabeth*).
- **US Immigration & Naturalization Trap:** US passenger lists, draft cards, and censuses reverse the order to Western format (`János Kovács` → `John Kovacs`), often translating the given name (`István → Stephen`, `Béla → William/Albert`, `Ferenc → Frank`, `Lajos → Louis`, `György → George`, `Ilona → Helen`).
- **Prefixes & Predicates:** Watch `id.` (*idősebb* = Sr.), `ifj.` (*ifjabb* = Jr.), `özv.` (*özvegy* = widow), and geographic/noble predicates ending in `-i` or `-y` placed **before** the surname (e.g., *kolozsvári Szabó István*).

### 2. The `-né` Married-Woman Trap (`Kovács Jánosné`)
- Under 19th- and early-20th-century Hungarian naming law, a married woman was routinely indexed and buried **exclusively under her husband's full name with `-né` ("wife of") attached to his given name**:
  - **`Kovács Jánosné`** = *"Mrs. János Kovács"* — her own given name (e.g. *Mária*) and maiden surname (e.g. *Szabó*) **do not appear anywhere in that string!**
  - **`özv. Kovács Jánosné`** = *"widow of János Kovács"*.
  - Only when explicitly written **`Kovács Jánosné sz. Szabó Mária`** (*sz.* / *szül.* / *született* = *"born / née"*) is her birth identity stated.
- **Recovery Protocol:** Never attach a `-né` entry as a maiden surname! Retrieve:
  1. Her **marriage record** (post-1895 civil *házassági anyakönyv* or pre-1895 parish book),
  2. Any **child's post-1895 Hungarian civil birth record**, which has a dedicated field for **`anyja leánykori neve`** (mother's maiden name), or
  3. Her **civil death record**, which states her *születési / leánykori név* and parents' names.

### 3. 1815–1945 *Névváltoztatások* (Magyarization)
Between **1815 and 1945** (with massive waves in **1848**, **1881–1914**, and **1933–1944**), the Hungarian Ministry of the Interior approved over 100,000 official surname changes (*névváltoztatás*) by German, Jewish, Slovak, Romanian, and South Slavic citizens — either translating meaning or substituting a Hungarian-sounding name:
- **Classic Occupational/Adjectival Translations:** `Schneider ↔ Szabó` (tailor), `Schmidt ↔ Kovács` (smith), `Schwarz ↔ Fekete` (black), `Weiss ↔ Fehér / Fejér` (white), `Klein ↔ Kis / Kiss` (small), `Gross ↔ Nagy` (big), `Fischer ↔ Halász` (fisherman), `Müller ↔ Molnár` (miller), `Weber ↔ Takács` (weaver), `Schuster ↔ Varga` (cobbler), `Pop ↔ Papp` (priest), `Zimmermann ↔ Ács` (carpenter), `Richter ↔ Bíró` (judge), `Schäfer ↔ Juhász` (shepherd).
- **Verification Rule:** Check the **MNL / *Arcanum* *Névváltoztatások* indexes** (and *Budapesti Közlöny* decrees), AND always inspect the **margin of post-1895 Hungarian civil birth records**, where clerks recorded official ministerial decree numbers and dates for later surname changes. Run `decode-danube-names` to generate bidirectional candidates automatically.

### 4. Romanian 4-Jurisdiction Matrix & April 1/14, 1919 Calendar Shift
Romania united four distinct archival traditions in 1918–1920:

| Historical Region | Pre-1918 Sovereignty | Civil Registration Start | Calendar Shift & Script Trap |
| --- | --- | --- | --- |
| **Old Kingdom (*Regat*: Wallachia, Western Moldavia, N. Dobruja)** | Principalities / Kingdom of Romania (Ottoman until 1877/78) | **1865** (*Codul Civil Cuza*) | **Julian until 31 Mar / 14 Apr 1919** (+12d 1800s, +13d 1900–1919). Pre-1860 church books in **Romanian Cyrillic** (*grafia chirilică*), NOT Russian! |
| **Transylvania, Eastern Banat, Crișana, Maramureș** | Kingdom of Hungary (1940–44 N. Transylvania returned to Hungary) | **1 Oct 1895** (Hungarian civil; Romanian *Stare Civilă* 1919+) | Civilly **Gregorian since 1587**, **BUT** Romanian/Serbian Orthodox & some Greek-Catholic parishes kept **Julian or dual slash dates (`12/25 Martie`) until 1919/1924**. |
| **Bukovina** (*Czernowitz, Suceava, Rădăuți*) | Austrian Crownland (1775–1918) | Austrian parishes from **1784**; Austrian civil/denominational | Civilly Gregorian; multi-ethnic **German, Romanian, Ukrainian (Ruthenian), Polish & Jewish** registers. |
| **Southern Dobruja (*Cadrilater*)** | Ottoman (to 1878) → Bulgaria (1878–1913) → Romania (1913–1940) → Bulgaria | Bulgarian (1893+) / Romanian (1913–1940) | **1940 Treaty of Craiova** population exchange (~100k Romanians/Aromanians moved north; ~67k Bulgarians moved south). |

- Use `convert-carpathian-dates` for exact Julian ↔ Gregorian conversion across Romania (`romania-old-kingdom`), Moldova/Bessarabia (`moldova-bessarabia`, **1 Feb → 14 Feb 1918**), Serbia/Vojvodina/Banat (`serbia-vojvodina-banat`, **15 Jan → 28 Jan 1919**), and Hungary/Transylvania (`transylvania-banat-hungary`).

### 5. 1920 Treaty of Trianon Archive-Splitting & County Shifts
When Greater Hungary was partitioned in 1918–1920, **local civil (*állami anyakönyv*) and parish registers stayed in the successor states** (Romania, Czechoslovakia, Yugoslavia, Austria), while **central ministerial archives** (*Névváltoztatások*, *Királyi Könyvek*, central military/pension rolls) remained in **Budapest (MNL)** and **Habsburg colonization files** remained in **Vienna**:
- Always resolve **every** historical county (*vármegye* → *județ* / *okres* / *župa*) and town name via `wikidata-carpathian`:
  - *Kolozsvár* = *Cluj-Napoca* = *Klausenburg* (*Kolozs* → *Cluj*)
  - *Temesvár* = *Timișoara* = *Temeschwar* (*Temes* → *Timiș*)
  - *Brassó* = *Brașov* = *Kronstadt* (*Brassó* → *Brașov*)
  - *Nagyvárad* = *Oradea* = *Großwardein* (*Bihar* → *Bihor*)
  - *Szabadka* = *Subotica* = *Maria-Theresiopel* (*Bács-Bodrog* → *Vojvodina, Serbia* — **live on Matricula!**)
  - *Kassa* = *Košice* = *Kaschau* (*Abaúj-Torna* → *Slovakia*)
  - *Ungvár* = *Uzhhorod* (*Ung* → *Zakarpattia, Ukraine*)

### 6. Bessarabian (Moldovan) 4-Regime Shifts & 1941/1949 Deportations
Tracing a family in **Moldova / Bessarabia** (including **Budjak / Akkerman / Ismail** and **Khotyn** in modern Ukraine) requires crossing **four regimes and three scripts**:
1. **1812–1917 (Russian Empire — *Bessarabskaya Guberniya*):** Russian Cyrillic *Metricheskie knigi* (Orthodox, Catholic, Lutheran, Jewish), **Julian calendar**, **Revision Lists (*Revizskie skazki* 1835, 1850, 1858)**, and **1897 Census** fragments at ANRM. Romanian surnames were often Russified with `-ov/-ev` (`Cebotaru → Chebotarev`, `Moraru → Morarev`).
2. **1918–1940 & 1941–1944 (Kingdom of Romania):** Switched Julian → Gregorian **14 Feb 1918**; Latin-script Romanian *Stare Civilă*. In **1940**, ~93,000 **Bessarabian Germans (*Bessarabiendeutsche*)** were resettled under *Heim ins Reich*, generating rich **4-generation EWZ (*Einwandererzentralstelle*) *Sippenfragebogen*** pedigrees!
3. **1940–1941 & 1944–1991 (Moldavian SSR):** Moldovan Cyrillic (*grafia chirilică*, e.g., `Чеботару`). Two massive Stalinist deportations — **12–13 June 1941** and **5–6 July 1949 (*Operation South / Yug*)** — exiled tens of thousands to Siberia/Kazakhstan; check **ANRM *Cartea Memoriei*** and **OpenList/Memorial**.
4. **1991–present (Republic of Moldova):** Latin script restored (`Cebotaru`, `Chișinău`).

### 7. Danube Swabian (*Donauschwaben*) *Ulmer Schachtel* Colonization & 1944–1948 Displacement
- **18th-Century *Schwabenzüge*:** In three Habsburg colonization waves (**1722–1726**, **1763–1773**, **1782–1787**), settlers floated down the Danube on flat-bottomed ***Ulmer Schachteln*** from Swabia, the Palatinate, Alsace-Lorraine, Hesse, Baden, Bavaria, and Bohemia to **Banat, Batschka, *Schwäbische Türkei* (Tolna/Baranya/Somogy), Sathmar, and Syrmia**.
- **Origin-Village Bridge:** Trace the 18th-century immigrant couple backward through **AKdFF *Ortsfamilienbücher*** to **Vienna *Hofkammerarchiv* (*Banater Akten* / *Impopulations-Haupttabellen* 1764–1772, Wilhelm & Kallbrunner)**, which records the exact German/French departure parish.
- **1944–1948 Displacement:** Flight/evacuation, Yugoslav internment camps (1944–1948: *Rudolfsgnad/Kničanin, Gakovo, Jarek*), and 1945 Soviet *Malenkij Robot* forced labor in the Donbas are documented in **Heimatortskartei (Bayreuth)**, ***Lastenausgleichsarchiv***, **Arolsen Archives**, and **DRK Suchdienst**.

---

## Living-Privacy & Anti-Myth Firewalls

1. **Statutory Privacy Closures:** Respect privacy windows (**~90–100 years for births**, **~60–75 for marriages**, **~30–50 for deaths** across Hungary, Romania, Moldova, and Slovakia). Never publish or expose living individuals' private PII.
2. **The `-né` Maiden-Name Firewall:** Never record `Kovács Jánosné` as a woman's birth name. Always resolve *anyja leánykori neve* from civil birth/marriage/death acts.
3. **The "1895 Hungary = No Prior Records" Myth:** Pre-1895 vital events survive extensively in denominational registers (Catholic, Reformed, Lutheran, Greek-Catholic, Orthodox, Jewish), plus the **1869 Census**, **1828 *Conscriptio***, and **1715/1720 *Regnicolaris Conscriptio***.
4. **The "Hungarian `-y` / `-ffy` = Automatic Nobility" Myth:** Archaic `-y` / `-yi` / `-ffy` endings appear in both noble predicates and ordinary historical spelling; prove nobility only via **MNL *Királyi Könyvek* (*Libri Regii*)** or county noble *armális* rolls.
5. **The "One-Language Archive Search" Trap:** Searching Transylvania only in Romanian, Slovakia only in Slovak, or Bessarabia only in Russian misses entire record eras. Always resolve multi-language toponyms (`wikidata-carpathian`) and surname shifts (`decode-danube-names`) first.
6. **Rate Limiting & Access Rules:** All HTTP calls in [`scripts/carpathian_danube_cli.py`](file:///home/antigravity/ItIsCuthNotCup/genealogy-agent-skills/hungarian-romanian-moldovan-and-carpathian-genealogy/scripts/carpathian_danube_cli.py) enforce cross-process `1 req/s` rate limiting via `fcntl` on `/tmp/carpathian_danube_ratelimit.lock`. Never bypass logins, paywalls, or CAPTCHAs on third-party portals.
