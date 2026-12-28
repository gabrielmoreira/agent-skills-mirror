---
name: caribbean-west-indian-and-creole-genealogy
description: >-
  Evidence-first genealogy and diaspora-bridge protocol for all Caribbean,
  West Indian, and Creole lineages: British West Indies (Jamaica, Barbados,
  Trinidad & Tobago, Guyana, Bahamas, Belize, Bermuda, Leeward & Windward
  Islands, Cayman, Turks & Caicos — incl. the 1948–1971 Windrush Generation),
  Danish / US Virgin Islands (St. Thomas, St. Croix, St. John via free Danish
  Rigsarkivet sa.dk 1835–1911 censuses & NARA RG 55), French Antilles & Haiti /
  Saint-Domingue (Martinique, Guadeloupe, Haiti, French Guiana — ANOM 1848
  Registres d'Individualité & the 1791–1809 Saint-Domingue Creole diaspora to
  Cuba, New Orleans, Charleston & Baltimore), Dutch Caribbean & Suriname
  (Curaçao, Aruba, Bonaire, Sint Maarten, Statia, Saba, Suriname — Sephardic
  Mikvé Israel-Emanuel, 1863 Emancipation & live KB Delpher press), Hispanic
  Caribbean inter-island bridges (Cuba, Puerto Rico, Dominican Republic +
  Cocolo British West Indian sugar migrants), and the circum-Caribbean labor
  corridors of the Panama Canal Zone (1880s French & 1904–1914 US Silver Roll)
  and Puerto Limón, Costa Rica. Bundles a 100% stdlib Python 3.10+ CLI with
  5 verified live HTTP-200 APIs plus deterministic naming/emancipation decoding
  and 30-territory archival routing.
---

# Caribbean, West Indian & Creole Genealogy

## Overview

Caribbean genealogy spans **six colonial empires** (British, French, Spanish, Dutch, Danish, and Swedish on Saint-Barthélemy), **multi-layered emancipation timelines (1793–1886)**, **Afro-Caribbean, Indigenous (Kalinago/Taíno/Garifuna), European, Sephardic Jewish, Indo-Caribbean (*Girmitiya*), and Chinese-Caribbean (Hakka/Cantonese)** communities, and **circum-Caribbean labor migrations** across the Panama Canal Zone, Costa Rica (*Limón*), Cuba, the Dominican Republic (*Cocolos*), the United States, Canada, and the United Kingdom (*Windrush Generation*).

Standard surname-only searches routinely fail in the Caribbean because:
1. Families crossed imperial borders (e.g., Barbadian/Jamaican workers on the US Panama Canal *Silver Roll*; Leeward Islanders migrating to St. Thomas/St. Croix or San Pedro de Macorís; Saint-Domingue refugees fleeing to Santiago de Cuba in 1791–1803 and New Orleans in 1809).
2. Post-emancipation naming followed sharply different rules across British, French, Danish, Dutch, Spanish, and Haitian regimes.
3. Everyday West Indian *yard/pet names* or Akan day names often differ from legal civil (*RGD*) and church baptismal names.

> **Companion Skills:** Pair with [`african-american-and-african-diaspora-genealogy`](../african-american-and-african-diaspora-genealogy/SKILL.md), [`latin-american-caribbean-and-hispanic-genealogy`](../latin-american-caribbean-and-hispanic-genealogy/SKILL.md), [`indian-south-asian-genealogy`](../indian-south-asian-genealogy/SKILL.md), [`uk-england-wales-scotland-genealogy`](../uk-england-wales-scotland-genealogy/SKILL.md), [`genealogy-gps-research`](../genealogy-gps-research/SKILL.md), and [`evidence-citation-and-gps-proof-writer`](../evidence-citation-and-gps-proof-writer/SKILL.md).

---

## Dependencies

- `uv` (to run `scripts/caribbean_creole_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, guarded by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/caribbean_creole_ratelimit.lock`).

---

## Quick Start (`uv run`)

```bash
# 1. Live Official UK Gazettes (BWI estates, probate, colonial service & Windrush naturalisations)
uv run scripts/caribbean_creole_cli.py uk-gazette-caribbean \
  --query "Jamaica" --scope jamaica-cayman --limit 5 --output /tmp/gaz_jamaica.json

# 2. Live Dutch KB Delpher SRU (Curacao, Aruba, Bonaire, SSS Islands & Suriname + :ocr full text)
uv run scripts/caribbean_creole_cli.py delpher-dutch-caribbean \
  --query "Willemstad" --region curacao-abc --year-min 1870 --year-max 1940 \
  --fetch-ocr 1 --limit 5 --output /tmp/delpher_curacao.json

# 3. Live NARA Catalog v3 (Panama Canal Silver Roll / ICC, USVI 1917+ RG 55, Key West/NY/NOLA)
uv run scripts/caribbean_creole_cli.py nara-caribbean-panama \
  --query "Isthmian Canal" --scope panama-canal-silver-roll --limit 5 --output /tmp/nara_panama.json

uv run scripts/caribbean_creole_cli.py nara-caribbean-panama \
  --query "Virgin Islands" --scope us-virgin-islands --record-group 55 --limit 5 --output /tmp/nara_usvi.json

# 4. Live Internet Archive (Caribbeana, Handbook of Jamaica, Monumental Inscriptions, almanacs)
uv run scripts/caribbean_creole_cli.py ia-caribbean \
  --query "Caribbeana" --scope caribbeana-bwi-almanacs --limit 5 --output /tmp/ia_caribbeana.json

# 5. Live Wikidata MediaWiki API (multilingual colonial <-> modern places + P625 coordinates)
uv run scripts/caribbean_creole_cli.py wikidata-caribbean-places \
  --query "Saint-Domingue" --limit 3 --output /tmp/wd_saint_domingue.json

# 6. Deterministic naming & emancipation decoder (day/pet names, 6 empires, Girmitiya, Hakka, Creole, Sephardic)
uv run scripts/caribbean_creole_cli.py decode-caribbean-naming \
  --name "Quashie Campbell" --heritage british-west-indies --output /tmp/dec_quashie.json

uv run scripts/caribbean_creole_cli.py decode-caribbean-naming \
  --name "Jean-Baptiste Toussaint dit LaFortune f.m.c." --heritage french-haiti-creole --output /tmp/dec_creole.json

# 7. Comprehensive 30-territory archive, civil-start, emancipation & diaspora router
uv run scripts/caribbean_creole_cli.py route-island \
  --island usvi-danish-vi --output /tmp/route_usvi.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

Every portal below is strictly labeled as either `VERIFIED` (queried live with HTTP 200 by this skill's CLI) or `DOCUMENTED` (authoritative primary/archival repositories consulted in a browser, via partner indexes, or through physical/FOIA requests — never hallucinated as live CLI output).

| Source / CLI Subcommand | Coverage & Record Classes | Status | Practical Access & Verification Notes |
|---|---|---|---|
| `uk-gazette-caribbean` (`thegazette.co.uk/all-notices/notice/data.json`) | **Official UK Gazettes** (London, Edinburgh, Belfast `1665–present`) — BWI plantation chancery/creditor notices, colonial appointments, West India Regiment & Windrush naturalisations | `VERIFIED` | Live HTTP 200 JSON API (no key). Historical pre-1950 notices commonly report `category: null`. |
| `delpher-dutch-caribbean` (`jsru.kb.nl/sru/sru`, `DDD_artikel`) | **Dutch KB Delpher SRU** — *Amigoe di Curaçao*, *De Curaçaosche Courant*, Aruba, Bonaire, Sint Maarten/Statia/Saba & Suriname (*De West*, *Suriname*) | `VERIFIED` | Live HTTP 200 XML SRU API (no key). Uses CQL `date >= YYYY AND date <= YYYY` (**not** `date within`). Pass `--fetch-ocr N` to pull `:ocr` full-text excerpts. |
| `nara-caribbean-panama` (`catalog.archives.gov/proxy/v3/records/search`) | **US NARA Catalog v3** — Panama Canal (`RG 185` ICC *Silver Roll*, `RG 29` Canal Zone censuses), USVI (`RG 55`/`126`/`29`), Key West/Miami/NY/New Orleans manifests (`RG 36`/`85`), Cuba/PR (`RG 350`/`140`), Haiti (`RG 59`/`127`) | `VERIFIED` | Live HTTP 200 JSON API (no key). CLI strips Boolean punctuation for WAF safety and rejects HTML SPA fallbacks. |
| `ia-caribbean` (`archive.org/advancedsearch.php`) | **Internet Archive** — Vere Langford Oliver's *Caribbeana*, *Monumental Inscriptions of the British West Indies*, *Handbook of Jamaica*, Barbados/Bermuda/Antigua/Haiti/Canal Zone histories & almanacs | `VERIFIED` | Live HTTP 200 JSON API (no key); returns item metadata and `_djvu.txt` OCR links. |
| `wikidata-caribbean-places` (`wikidata.org/w/api.php`) | **Wikidata MediaWiki API** — Islands, parishes, quarters & historical place names (`en/fr/es/nl/da/ht/pap/pt/de`) + `P625` coordinates & curated crosswalk notes | `VERIFIED` | Live HTTP 200 JSON API (no key; uses `wbsearchentities`/`wbgetentities`, not SPARQL). |
| **UK TNA `T 71` & UCL *Legacies of British Slavery*** | 1813–1834 triennial British West Indies Slave Registers (name, age, sex, color, origin/mother's name!) & 1834–38 Compensation Claims (`ucl.ac.uk/lbs`) | `DOCUMENTED` | `T 71` sits in Kew/Ancestry/FamilySearch; UCL LBS blocks automated bots (`HTTP 403`) — inspect interactively in browser. |
| **UK TNA `BT 26` / `BT 27` Windrush Manifests** | 1948–1960 Board of Trade UK Incoming Passenger Lists (incl. *Empire Windrush* 22 June 1948) & Home Office Windrush naturalisation/CUKC files | `DOCUMENTED` | Searchable via UK TNA Discovery & commercial partners; post-1960 Home Office citizenship files follow UK 100-year living-privacy rules. |
| **Jamaica RGD (Spanish Town) & Barbados BDA (Black Rock)** | Jamaica civil BDM (`1878+`) & Anglican parishes (`1660s+`); Barbados Anglican parishes (`1637+`!) & civil BDM (`1885–91+`) | `DOCUMENTED` | Substantial pre-1930s civil/parish microfilms digitized on FamilySearch; modern certified copies via RGD Twickenham Park / Bridgetown Registration Office. |
| **Danish *Rigsarkivet* (`sa.dk` / Arkivalieronline)** | **FREE** high-resolution 1835–1911 Danish West Indies censuses (*1841, 1846, 1850, 1855, 1860, 1870, 1880, 1901, 1911*), St. Thomas/St. Croix/St. John church books & *Matrikler* | `DOCUMENTED` | Completely free public online portal in Denmark (`sa.dk`); always check here before paying any commercial index for pre-1917 USVI records! |
| **French *ANOM* (`anom.archivesnationales.culture.gouv.fr`)** | Martinique, Guadeloupe, French Guiana & pre-1804 Saint-Domingue *État Civil*, **1848 *Registres d'Individualité***, Saint-Domingue 1825 Indemnity & *Bagnes de Guyane* | `DOCUMENTED` | Digitized online by French *Archives Nationales d'Outre-Mer*; automated CLI/TLS clients are often rejected, so open interactively in browser. |
| **Nationaal Archief Curaçao & OpenArchieven.nl** | Suriname *Slavenregisters* (`1830–1863`), **1 July 1863 *Emancipatieregister***, *Hindostaanse* (`1873–1916`) & *Javaanse* (`1890–1939`) *Immigranten*, *Volkstelling* (`1921/1950`), Curaçao *Burgerlijke Stand* & *Mikvé Israel-Emanuel* | `DOCUMENTED` | OpenArchieven.nl provides structured search in browser (or via `african-american-and-african-diaspora-genealogy` `openarch-suriname`); Curaçao civil/synagogue archives at Willemstad & The Hague. |
| **SlaveVoyages & Enslaved.org** | 36,000+ transatlantic voyages, 90,000+ Liberated Africans (*African Names Database*, `1808–1862`), and linked enslaved-peoples datasets across the Americas | `DOCUMENTED` | Essential for maritime/Liberated African context (e.g., Bahamas/Trinidad/Cuba/Sierra Leone), though rarely a standalone bridge to a specific 1700s voyage without estate records. |

---

## Six Imperial & Circum-Caribbean Research Playbooks

### 1. British West Indies & the Windrush Generation
- **Islands Covered (`route-island`):** `jamaica`, `barbados`, `trinidad`, `tobago`, `guyana`, `bahamas`, `belize`, `bermuda`, `antigua-barbuda`, `st-kitts-nevis`, `montserrat`, `dominica`, `st-lucia`, `st-vincent`, `grenada`, `cayman-islands`, `turks-and-caicos`.
- **Workflow:** Start with 20th-century destination records (**Windrush `BT 26` UK incoming manifests 1948–1960**, US `RG 85` NYC/Miami/Key West, Canadian arrivals) to lock **exact island + parish + parents' names**, then work back through island civil registration (`Trinidad 1848`, `Bahamas 1850`, `Antigua 1856`, `St. Kitts 1859`, `Dominica 1860`, `Grenada/Bermuda 1866`, `St. Vincent 1867`, `Tobago 1868`, `Guyana/St. Lucia 1869`, `Jamaica 1878`, `Barbados/Belize 1885`), Anglican/Moravian/Baptist/Catholic parishes, and **UK TNA `T 71` Slave Registers (1813–1834) + UCL *Legacies of British Slavery***.
- **Critical Jurisdiction Traps:**
  - **Cayman Islands** were administered under **Jamaica** until 1962 (`T 71` & colonial records sit with Jamaica).
  - **Turks & Caicos** belonged to **Bahamas (1799–1848)** and **Jamaica (1848–1962)**.
  - **Tobago** kept separate civil/parish/`T 71` records before its **1889–1899 union with Trinidad**.
  - **Bermuda & Antigua** rejected the 1834–1838 Apprenticeship system and enacted **immediate emancipation on 1 August 1834**.
  - **Guyana (Berbice vs. Demerara-Essequibo)** and **Trinidad** hold 1838–1917 **Indo-Caribbean (*Girmitiya*)**, **Madeiran Portuguese**, and **Hakka Chinese** immigration registers.

### 2. Danish / US Virgin Islands (`usvi-danish-vi`)
- **St. Thomas, St. Croix, St. John** belonged to **Denmark until 31 March 1917** (with slavery abolished **3 July 1848** by Governor Peter von Scholten at Frederiksted, St. Croix).
- **Primary Breakthrough:** Denmark's **free *Rigsarkivet* (`sa.dk`)** hosts digitized **1835–1911 censuses** (`1841, 1846, 1850, 1855, 1860, 1870, 1880, 1901, 1911`), *Matrikler* estate tax rolls, and **Lutheran, Moravian (*Friedensthal*, *Friedensfeld*, *New Herrnhut*, *Emmaus*), Anglican, Catholic, Dutch Reformed, and St. Thomas Jewish** church books.
- **1917+ US Era:** Bridge forward into **`nara-caribbean-panama --scope us-virgin-islands --record-group 55`** (`RG 55` Govt of the Virgin Islands, `RG 126`, and `1920–1950` US Censuses `RG 29`) and Harlem/NYC migration.

### 3. French Antilles, Haiti / Saint-Domingue & the 1791–1809 Creole Diaspora
- **Territories (`route-island`):** `martinique`, `guadeloupe`, `haiti-saint-domingue`, `french-guiana`.
- **1848 *Registres d'Individualité* (ANOM):** In Martinique, Guadeloupe, and French Guiana, post-April 1848 commissioners recorded fixed legal surnames alongside former single slave names, mothers, and plantations. French officials frequently discouraged copying the enslaver's exact surname.
- **Special Regional Traps:**
  - **1902 Mount Pelée Eruption (Martinique):** Destroyed Saint-Pierre municipal originals, **but duplicate *greffes* deposited in France survived in ANOM**.
  - **Saint-Barthélemy (1784–1878):** Ruled by **Sweden** (emancipated Oct 1847!) — check **Swedish *Riksarkivet*** alongside French ANOM.
  - **1791–1809 Saint-Domingue Diaspora:** Families fleeing the Haitian Revolution frequently moved in **two steps**: first to **Santiago de Cuba / Baracoa (1791–1808)** and then in **1809 (~10,000 refugees)** to **New Orleans**, Charleston, Savannah, Baltimore, Philadelphia, and New York — often tagged **`f.m.c.`** (*free man of color*), **`f.w.c.`** (*free woman of color*), or with **`dit` aliases** in Louisiana sacramental & notarial records.

### 4. Dutch Caribbean & Suriname (`curacao-aruba-bonaire`, `sint-maarten-statia-saba`, `suriname`)
- **Emancipation (1 July 1863, *Keti Koti*):** Paired with ***Slavenregisters*** (`1830–1863` in Suriname; Curaçao registers) and ***Emancipatieregisters* / *Borderellen*** explicitly linking enslaved single names + plantations to post-1863 legal surnames (`OpenArchieven.nl` & *Nationaal Archief Curaçao* / The Hague).
- **Sephardic & Multi-Ethnic Hubs:** Curaçao's ***Mikvé Israel-Emanuel*** (`1732+`) and ***Bet Haim*** cemetery (plus St. Eustatius *Honen Dalim* and Suriname *Jodensavanne*) anchor Western Sephardic lineages (`Maduro`, `Senior`, `Henriquez`, `Capriles`, `Jesurun`, `Curiel`, `Monsanto`) across Coro (Venezuela), St. Thomas, Dominican Republic, and Panama.
- **20th-Century Oil Boom:** Shell (Curaçao) and Lago/Standard Oil (Aruba) drew thousands of English- and French-speaking West Indian workers (Grenada, St. Vincent, Barbados, Saba, Statia, Suriname) — query live **`delpher-dutch-caribbean`** (`Amigoe di Curaçao`, `De West`, `Suriname`) with `--fetch-ocr`!

### 5. Hispanic Caribbean Inter-Island Bridges (`cuba`, `puerto-rico`, `dominican-republic`)
- **Dual-Surname & *Libros de Pardos y Morenos*:** Use Spanish *apellido paterno + materno* (often dropped or inverted on US mainland manifests), pre-1885 Catholic parish books (checking separate *pardos y morenos* / *esclavos* registers), and **1870 *Moret Law* / 1873 PR / 1886 Cuba** slave registries alongside **1885+ *Registro Civil*** (Puerto Rico and Dominican Republic sets are heavily digitized on FamilySearch).
- ***Cocolo* British West Indian Sugar Migrants:** Late 19th–early 20th c. English-speaking migrants from **St. Kitts, Nevis, Anguilla, Tortola (BVI), Antigua, Montserrat, and Barbados** settled **San Pedro de Macorís & La Romana** (Dominican Republic) and **Guantánamo / Camagüey / Oriente** (Cuba) — expect British West Indian surnames inside Spanish *Estado Civil* books alongside local Anglican/Moravian/AME church registers (and the 1824 African-American settler community at **Samaná**, DR).

### 6. Panama Canal Zone (`panama-canal-zone`) & Costa Rica *Limón* (`limon-costa-rica`)
- **Panama Canal (`1880s` & `1904–1914+`):** Tens of thousands of Barbadians (~20,000+ contracted!), Jamaicans, St. Lucians, Martinicans, Guadeloupeans, Trinidadians, and Grenadians built both the 1880s French Canal and the US **Isthmian Canal Commission (ICC) *Silver Roll*** (racially segregated from the white US *Gold Roll*). Query **`nara-caribbean-panama --scope panama-canal-silver-roll`** (`RG 185` ICC personnel cards, Brass Check numbers, Ancon/Gorgas/Colon hospital logs, 1912–1940 Canal Zone censuses, and 1904–1979 Canal Zone vital records).
- **Puerto Limón, Costa Rica (`1872–1940s`):** Minor Keith's Northern Railway and the **United Fruit Company (UFCO)** recruited primarily **Jamaican** (plus Barbadian and Kittitian) workers. Pair **Costa Rica *Registro Civil* (`1888+`, FamilySearch)** and **Limón Anglican/Methodist/Baptist registers** with **UK Consular birth registrations** (many Costa Rican-born children held British subject status prior to **1949 Costa Rican naturalization reforms**!).

---

## Naming & Emancipation Decoder (`decode-caribbean-naming`)

Run `decode-caribbean-naming` whenever encountering:
- **Akan / West Indian Day Names:** `Quashie`/`Kwasi` (Sun), `Cudjoe`/`Kwadwo` (Mon), `Cubbenah`/`Kwabena` (Tue), `Quaco`/`Kwaku` (Wed), `Quao`/`Yaw` (Thu), `Cuffee`/`Kofi` (Fri), `Quamin`/`Kwame` (Sat) and female pairs (`Quasheba`, `Juba`, `Beneba`, `Cuba` [= Akua, Wednesday-born female, NOT the island!], `Abba`, `Phibba`, `Mimba`).
- **West Indian Yard / Pet Names:** *Sonny*, *Boysie*, *Boycie*, *Girlie*, *Son-Son*, *Tantie*, *Busha*, *Macca*, *Baboo* — civil *RGD* birth certificates almost always record a formal baptismal name instead, so search civil indexes by **parents' names, parish, and birth window**.
- **Indo-Caribbean (*Girmitiya*) & Chinese-Caribbean (*Hakka*):** Phonetic divergence across British (`Persaud`, `Ramnarine`, `Bissessar`) vs. Dutch Suriname (`Sardjoe`, `Soekdeo`, `Bisseswar`, `Maharadj`) vs. French Tamil *engagés* (`Moutou`), plus Hakka **"Whole-Name-as-Surname" hyphenated compounds** (`Ho-A-Shoo`, `Tjon-A-Tjoe`, `Chin Loy`, `Lee Wah`).
- **Haitian / Saint-Domingue / Louisiana Creole:** `f.m.c.` / `f.w.c.`, `dit`/`dite` aliases, and compound saint-name order swaps (`Jean-Baptiste`, `Pierre-Louis`).

---

## Mandatory Firewalls (Privacy, Anti-Myth & DNA)

1. **ENSLAVER-SURNAME ANTI-MYTH FIREWALL (`FALSE`):**
   - **Never** assume a freedperson's post-emancipation surname proves they were enslaved by a person of that surname. Across the Caribbean, formerly enslaved people chose **earlier** enslavers' surnames, fathers' surnames, plantation/parish names, biblical/historical figures, occupations, or (in 1848 French and 1863 Dutch registers) **state-assigned surnames explicitly distinct from the owner's surname**. Prove enslaver/plantation linkage strictly via **primary estate, parish, *T 71*, *Registre d'Individualité*, or *Emancipatieregister* records**.
2. **DNA-ETHNICITY ANTI-MYTH FIREWALL:**
   - Commercial autosomal ethnicity percentages (e.g., `"42% Nigerian"`, `"12% Ghanaian"`, `"5% Indigenous Americas"`) **cannot** identify a specific village, tribe, or Caribbean parish on their own. Use autosomal **shared-cM cousin clusters** anchored to documented paper trees (`dna-genetic-genealogy-methodology`) rather than standalone admixture charts.
3. **STRICT LIVING-PRIVACY FIREWALL:**
   - Never expose living individuals' full birthdates, UK Windrush/Home Office reference numbers, modern civil registration details (`<100` years), passport/A-File numbers, or unredacted personal contact data in public outputs or GEDCOM/HTML trees.
4. **NO FABRICATION OR BYPASS:**
   - Never fabricate archival identifiers (`naId`, `T 71` folio, RGD entry, Delpher URN) and never bypass login, paywall, or CAPTCHA walls (`ucl.ac.uk/lbs`, `anom.archivesnationales.culture.gouv.fr`, `sa.dk`).

---

## Rate Limiting & Attribution

- Cross-process file-locked `1 req/s` polite HTTP ceiling (`/tmp/caribbean_creole_ratelimit.lock`) with explicit `User-Agent`.
- Developed under the Apache License, Version 2.0 (`LICENSE` and `NOTICE`).
