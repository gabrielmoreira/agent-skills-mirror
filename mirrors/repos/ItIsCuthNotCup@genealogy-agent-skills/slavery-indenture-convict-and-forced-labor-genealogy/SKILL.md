---
name: slavery-indenture-convict-and-forced-labor-genealogy
description: >-
  Dignity-centered, evidence-first cross-system genealogy protocol for tracing
  ancestors across 8 historical coerced-labor and unfree-migration systems:
  (1) Trans-Atlantic & Intra-American Chattel Slavery (NARA RG 36 Coastwise
  Slave Manifests, RG 105 Freedmen's Bureau, Freedman's Bank, USCT, FamilySearch
  Full-Text probate/deeds, Last Seen, SlaveVoyages, Enslaved.org, UK TNA T 71 /
  UCL LBS, French ANOM 1848, Dutch Slavenregisters, Brazilian Cartas de
  Alforria & Inventários); (2) British Convict Transportation to Colonial
  America & Caribbean (1615-1775, Old Bailey, Coldham, T 53, MD/VA courts);
  (3) British Convict Transportation to Australia (1788-1868, live QLD CKAN
  HO 11 & Moreton Bay, Convict Indents, Tasmanian Conduct Registers, Tickets of
  Leave, Founders & Survivors, Digital Panopticon); (4) Colonial European
  Indentured Servants, German Redemptioners & 17th/18th-c. Scottish/Irish Penal
  Transports (Bristol 1654-1686, Strassburger-Hinke, Dunbar/Jacobite rolls —
  with an explicit Anti-Myth Firewall debunking the "Irish Slaves" meme);
  (5) Asian Indentured Labor (Girmitiya Emigration Passes, Fiji NLA, Suriname,
  Mauritius, Trinidad, Guyana, Cuba/Peru Coolie & Hawaii contracts); (6) Pacific
  Blackbirding (1863-1904, live QLD CKAN South Sea Islander Registers); (7) WWII
  Nazi Forced Labor (Ostarbeiter, Zwangsarbeiter, Arolsen Ausländerkarten &
  Krankenkassenkarten, Bundesarchiv, EVZ); and (8) Imperial Russian Serfdom &
  Soviet Gulag / Spetsposelentsy (Revizskie skazki, OpenList, GARF/MVD
  rehabilitation files).
---

# Slavery, Indenture, Convict & Forced-Labor Genealogy

## Overview
Unfree migration and coerced labor created an archival paradox: **the very bureaucracies built to control, price, insure, or punish human beings often recorded far deeper genealogical proof than existed for ordinary free migrants**. While free 18th- or 19th-century passengers frequently crossed borders with nothing more than a name and an age, coerced laborers generated **convict indents** naming parents and tattoos, **coastwise manifests** recording exact height and complexion, **emigration passes** listing Indian *tehsils* and villages, **police foreigner cards** bearing photographs, and **estate revision lists** linking generations by landowner.

Use `scripts/forced_labor_genealogy_cli.py` to:
1. Query **4 verified live HTTP 200 JSON APIs** (`qld-convicts-indenture`, `uk-gazette-transportation`, `nara-coerced-labor`, `ia-forced-labor`) — zero API keys required and protected by cross-process `1 req/s` `fcntl` rate limiting.
2. Decode **75+ coerced-labor legal, naval, plantation, convict, and archival terms** (`decode-coerced-labor-terms`).
3. Run the **Paper-Trail Pivot Engine** (`pivot-paper-trail`) to turn a minimal starting clue (a ship name, an 1870 census household, a factory town, or a surname) into an exact step-by-step path to deep primary proof.
4. Route research across all **8 historical systems** (`route-forced-labor`) with explicit `VERIFIED` vs `DOCUMENTED` source status, Anti-Myth Firewalls, and Human Dignity / Living-Privacy rules.

---

## Dependencies
- `uv` (runs `scripts/forced_labor_genealogy_cli.py`, 100% Python 3.10+ stdlib-only, zero third-party packages).
- Pair with domain-specific companion skills when bridging deeper into regional vital records:
  - `african-american-and-african-diaspora-genealogy` (Last Seen Omeka API & OpenArchieven Suriname)
  - `uk-england-wales-scotland-genealogy` & `irish-catholic-and-all-ireland-32-county-genealogy`
  - `canadian-australian-nz-commonwealth-genealogy` & `pacific-islander-polynesian-micronesian-melanesian-genealogy`
  - `indian-south-asian-genealogy` & `chinese-taiwanese-and-overseas-huaqiao-genealogy`
  - `russian-ukrainian-belarusian-and-baltic-genealogy` & `middle-eastern-armenian-romani-and-post-soviet-genealogy`
  - `genealogy-gps-research` & `evidence-citation-and-gps-proof-writer`

---

## Quick Start (`uv run`)
```bash
# 1. Live QLD State Archives / SLQ Open Data CKAN: British Convicts (HO 11, 123,890 rows) & Moreton Bay
uv run scripts/forced_labor_genealogy_cli.py qld-convicts-indenture \
  --query "Smith" --category convicts --limit 5 --output /tmp/qld_convicts.json

# 2. Live QLD State Archives Open Data CKAN: South Sea Islanders (Blackbirding 1867-1948)
uv run scripts/forced_labor_genealogy_cli.py qld-convicts-indenture \
  --query "Malaita" --category south-sea-islanders --limit 5 --output /tmp/qld_ssi.json

# 3. Live Official UK Gazettes: Transportation pardons, Tickets of Leave & colonial emancipation
uv run scripts/forced_labor_genealogy_cli.py uk-gazette-transportation \
  --query "Smith" --focus transportation-pardons --limit 5 --output /tmp/uk_gazette.json

# 4. Live NARA Catalog v3 (WAF-safe keywords): Freedmen's Bureau, Coastwise Manifests, DC Emancipation, WWII
uv run scripts/forced_labor_genealogy_cli.py nara-coerced-labor \
  --query "New Orleans" --scope coastwise-manifests --limit 5 --output /tmp/nara_coastwise.json
uv run scripts/forced_labor_genealogy_cli.py nara-coerced-labor \
  --query "Freedmen" --scope freedmens-bureau --limit 5 --output /tmp/nara_freedmen.json

# 5. Live Internet Archive: Convict rolls, Bristol servants, Slave Narratives, Girmit, Ostarbeiter & Gulag
uv run scripts/forced_labor_genealogy_cli.py ia-forced-labor \
  --query '"Slave Narratives"' --topic slave-narratives --limit 5 --output /tmp/ia_slave_narratives.json

# 6. Decode 75+ coerced-labor legal & archival terms
uv run scripts/forced_labor_genealogy_cli.py decode-coerced-labor-terms \
  --term "Ticket of Leave" --output /tmp/term_tol.json

# 7. Paper-Trail Pivot Engine: Minimal clue -> Deep primary proof
uv run scripts/forced_labor_genealogy_cli.py pivot-paper-trail \
  --system uk-convict-australia --starting-clue surname-only --output /tmp/pivot_aus.json

# 8. Global 8-system archival router + Anti-Myth & Dignity Firewalls
uv run scripts/forced_labor_genealogy_cli.py route-forced-labor \
  --system all --output /tmp/route_all.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Source / Subcommand | Coverage | Status | Practical Access & Verification Notes |
|---|---|---|---|
| `qld-convicts-indenture` (`data.qld.gov.au`) | **British Convict Registers (`HO 11`, 1787–1867, 123,890 rows)**, **Moreton Bay Convicts (`1824–1839`)**, **South Sea Islanders (`1867–1948` / `71,440+` & `11,500` rows)**, **QLD Immigrants (`1864–1945`)** | `VERIFIED` | Live HTTP 200 CKAN JSON API, zero key required. Returns aliases, trial court, sentence, vessel, departure date, island of origin, and QSA/HO 11 source citations. |
| `uk-gazette-transportation` (`thegazette.co.uk`) | Official **London, Edinburgh & Belfast Gazettes (`1665–present`)** | `VERIFIED` | Live HTTP 200 JSON API; captures transportation notices, free/conditional pardons, Tickets of Leave, colonial emancipation, and indenture/apprenticeship notices. |
| `nara-coerced-labor` (`catalog.archives.gov/proxy/v3/records/search`) | **Freedmen's Bureau (`RG 105`)**, **Coastwise Slave Manifests (`RG 36`, 1808–1860)**, **DC Emancipation (`RG 217`)**, **Southern Claims**, **USCT (`RG 94/15`)**, **WWII Forced Labor (`RG 242/260/389`)** | `VERIFIED` | Live HTTP 200 JSON API when using clean WAF-safe keywords (CLI automatically strips quotes/boolean operators unless `--raw` is passed). |
| `ia-forced-labor` (`archive.org/advancedsearch.php`) | Digitized convict rolls (*Coldham*), *Bristol Servants*, *Strassburger-Hinke*, *WPA Slave Narratives*, Protector of Emigrants, Royal Commissions, *Gulag* & *Ostarbeiter* texts | `VERIFIED` | Live HTTP 200 JSON API returning item IDs and direct `_djvu.txt` OCR download links. |
| **Last Seen** (`informationwanted.org`) & **OpenArchieven.nl** | Post-slavery US newspaper reunion ads (`5,000+`); Suriname/Dutch Antilles `1863` Emancipation & *Slavenregisters* | `VERIFIED` | Live APIs available via companion skill `african-american-and-african-diaspora-genealogy`. |
| **SlaveVoyages.org** & **Enslaved.org** | `36,000+` trans-Atlantic/intra-American slave voyages, `90,000+` African Names Database & linked enslaved biographies | `VERIFIED` | Open research portals for vessel, port, ethnonym, and biographical linkage. |
| **FamilySearch Full-Text Search** (`familysearch.org/en/search/full-text`) | `2B+` AI-indexed unindexed county deeds, wills, probate inventories, dower divisions, chattel mortgages & Freedmen's Bureau | `DOCUMENTED` | Requires free browser login; indispensable for breaking pre-1870 US slavery brick walls. |
| **UK TNA (`T 71`, `T 53`, `HO 8–11`, `HO 17–18`)** & **UCL *Legacies of British Slavery*** | British Caribbean slave registers (`1813–1834`), Treasury transport contracts, Australian musters/hulks/petitions | `DOCUMENTED` | `ucl.ac.uk/lbs` returns HTTP 403 to CLI bots; browse interactively. Old Bailey Online & *Digital Panopticon* also open in browser. |
| **Libraries Tasmania Names Index** (`libraries.tas.gov.au`) | Free digitized **Convict Indents (`CON 14/15`)**, **Conduct Registers (`CON 31/32/33`)**, permissions to marry, tickets of leave | `DOCUMENTED` | Extraordinary free primary scans in browser (plus *Founders & Survivors* linked life-course project). |
| **PROV** (`prov.vic.gov.au`), **NAA** (`recordsearch.naa.gov.au`), **ANOM** (`anom.archivesnationales.culture.gouv.fr`) | Victorian/Australian immigration & 1901–1908 South Sea Islander exemption/deportation; French `1848` *Registres d'Individualité* | `DOCUMENTED` | Protected by WAF/TLS rules against CLI scraping; open in standard browser. |
| **NLA Fiji Emigration Passes**, **Cuba/Peru Coolie**, **Hawaii HSPA** | `60,965` Fiji Indian passes; Cuba *Registro de Asiáticos*; Peru AGN; Univ. of Hawaii HSPA Plantation Contracts | `DOCUMENTED` | Web/archival collections requiring browser or archival request. |
| **Arolsen Archives** (`collections.arolsen-archives.org`), **Bundesarchiv**, **EVZ** | `30M+` Nazi persecution & WWII forced-labor documents (*Ausländerkarten*, *Krankenkassenkarten*, `CM/1`) | `DOCUMENTED` | Search interactively online or submit free Arolsen inquiry; Bundesarchiv/EVZ subject to privacy laws. |
| **OpenList** (`ru.openlist.wiki`), **Memorial**, **GARF**, **Regional MVD/SBU** | `3M+` Soviet repression victims, *Spetsposelentsy* settlement cards, *Revizskie skazki* (`1719–1858`) | `DOCUMENTED` | Interactive lookup (OpenList/Memorial) + kinship-verified written requests to regional MVD/FSB/SBU/state archives. |

---

## The 8 Coerced-Labor & Unfree-Migration Systems

### 1. Trans-Atlantic & Intra-American Chattel Slavery (`1500s–1888`)
- **Core Trap:** The 1850 and 1860 US Federal Slave Schedules almost never record given names, creating the perceived "1870 Census Brick Wall."
- **Paper-Trail Pivot:**
  1. **1870–1880 Neighborhood Cluster:** Extract the entire 10-page neighborhood (Black and white households) to map candidate enslavers geographically—**never assume a freedperson's 1870 surname was their last enslaver's surname**.
  2. **Post-Emancipation Named Bridges:** Search **Freedmen's Bureau** (`NARA RG 105` labor contracts, marriage/cohabitation registers), **Freedman's Bank Signature Books** (`480,000+` depositors/relatives naming former enslaver, plantation, parents, siblings, complexion), **USCT Civil War pensions** (`RG 94/15`), **Southern Claims Commission** (`1871–1880`), **DC Compensated Emancipation (`1862`)**, and **Last Seen** reunion ads (`informationwanted.org`).
  3. **Enslaver Probate & Unindexed County Records:** Run **FamilySearch Full-Text Search** on candidate enslaver surnames + county + ancestor's given name to surface **wills, probate inventories, dower divisions** (mapping enslaved people across inheriting daughters' married surnames), **chattel mortgages**, and **bills of sale**.
  4. **Coastwise Slave Manifests (`NARA RG 36`, `1808–1860`):** Required for domestic US sea transport (e.g., VA/MD/NC/SC → New Orleans/Mobile/Savannah); lists **given name, age, sex, complexion, exact height, shipper, and consignee**.
  5. **Caribbean, French, Dutch & Iberian Corridors:**
     - **British Caribbean:** UK TNA **`T 71` Slave Registers (`1813–1834`)** (naming every enslaved individual, age, birthplace, and **mother's name**) cross-linked to UCL *Legacies of British Slavery*.
     - **Dutch Caribbean & Suriname:** `1830–1863` *Slavenregisters* and **`1863` *Emancipatieregister*** (OpenArchieven.nl) linking enslaved single names + plantations directly to post-1863 legal surnames.
     - **French Colonies:** ANOM **`1848` *Registres d'Individualité*** assigning legal surnames alongside former single names and maternal groups.
     - **Brazil & Spanish Americas:** Local *cartório* ***Cartas de Alforria*** (*forro*/*liberto*/*coartação*), ***Inventários***, ***Ações de Liberdade***, Catholic *batismos de escravos*, and surviving **`1872`/`1887` *Matrículas de Escravos***.

### 2. British Convict Transportation to Colonial America & the Caribbean (`1615–1775`)
- **Scale & Law:** ~**50,000+** convicts transported from England, Wales, Scotland, and Ireland—chiefly to **Maryland, Virginia, and Barbados/Jamaica** under the **Transportation Act of 1718** (`4 Geo. 1 c. 11`) until halted by the American Revolution in 1775.
- **Paper-Trail Pivot:**
  - **British Side:** Search **Old Bailey Proceedings (`1674–1913`)**, London/Middlesex Gaol Delivery rolls, county **Quarter Sessions** (7-year larceny sentences) & circuit **Assizes** (14-year/life capital reprieves), Home Office criminal petitions, and UK TNA **`T 53` Treasury Money Books** (listing transportation contractors Jonathan Forward, Andrew Reid, John Stewart + ship + convict rosters).
  - **Published Master Compendia:** Peter Wilson Coldham's *The Complete Book of Emigrants in Bondage, 1614–1775* (query via `ia-forced-labor --topic convict-rolls`).
  - **Colonial Side:** Search Maryland (Anne Arundel, Baltimore, Charles, Prince George's, Queen Anne's) & Virginia county court order books (importation & servant-sale entries) and *Maryland Gazette* / *Virginia Gazette* **runaway convict ads** (recording accent, trade, scars, and ship!).

### 3. British Convict Transportation to Australia (`1788–1868`)
- **Scale:** ~**162,000+** convicts transported to **New South Wales (`1788–1840`)**, **Van Diemen's Land / Tasmania (`1803–1853`)**, **Moreton Bay / Queensland (`1824–1839`)**, **Norfolk Island**, and **Western Australia (`1850–1868`)**.
- **Paper-Trail Pivot (World's Richest Biometric Paper Trail):**
  1. **`qld-convicts-indenture --category convicts` (`VERIFIED`):** Queries **123,890** State Library of Queensland / UK TNA **`HO 11` British Convict Transportation Registers (`1787–1867`)** plus **Moreton Bay (`1824–1839`)**—recovering exact **Ship, Departure Date, Trial Court, Sentence, Colony of Arrival, and up to 7 Aliases**.
  2. **Convict Indents (`NSW` / `CON 14–15` Tasmania / `WA`):** Capture **native parish/town, parents' and siblings' names, marital status, children, religion, literacy, height, hair/eye color, scars, and verbatim tattoo descriptions**.
  3. **Tasmanian Conduct Registers (`CON 31/32/33`, free digitized at Libraries Tasmania):** Track every offense, master, pass, permission to marry, Ticket of Leave, and death—often transcribing the convict's own arrival statement about family back home!
  4. **Musters, Hulks & Pardons:** Cross-check UK TNA **`HO 10` Musters**, **`HO 8/9` Prison Hulks** (for convicts who died at Woolwich/Portsmouth/Bermuda before sailing), **`ADM 101` Surgeon Journals**, **`uk-gazette-transportation`** (Tickets of Leave, Conditional & Absolute Pardons), ***Founders & Survivors***, and ***Digital Panopticon***.

### 4. Colonial European Indentured Servants, German Redemptioners & 17th/18th-Century Scottish/Irish Penal Transports
- **Contract Servants (`1607–1820s`):**
  - **British/Irish Free-Willers & Spirited Servants:** *Bristol Servants to Foreign Plantations (`1654–1686`, `~10,000+`)*, London/Guildhall & Middlesex Sessions (`1682–1692`, `1718–1759`), Liverpool (`1697–1707`), English parish **Pauper Apprenticeships**, and **Virginia Headright Land Patents** (Nugent *Cavaliers & Pioneers*—awarding 50 acres per passage paid!).
  - **German/Swiss/Alsatian Redemptioners:** *Strassburger–Hinke Pennsylvania German Pioneers* (`1727–1808` oaths), **Philadelphia Mayor's Indenture Books (`1745–46`, `1771–73`)**, Baltimore redemptioner ledgers, and Rhine village *Manumission* (emigration-tax release) books.
- **17th/18th-Century Scottish & Irish Penal/POW Transports (`1650–1745`):**
  - Real historical forced labor: **1650 Dunbar & 1651 Worcester** Scottish POWs sent to New England ironworks (*Suffolk Deeds* MA), Virginia, and Barbados; **1650s Cromwellian Irish transports** to Barbados and Montserrat; **1685 Covenanter/Monmouth** transports; and **1715 & 1745 Jacobite** rebel transports (*Prisoners of the '45*, TNA `SP`, `uk-gazette-transportation`).

> **ANTI-MYTH FIREWALL — The Viral "Irish Slaves" Meme (`FALSE_HISTORICAL_CONFLATION`):**
> **Never conflate 17th-century Irish or Scottish indenture/penal transportation with hereditary racialized chattel slavery.** Historians (Liam Hogan, Jerome Handler, Matthew Reilly, Hilary Beckles) have proven that viral "Irish Slaves" claims distort real history: Cromwellian Irish and Dunbar/Jacobite prisoners suffered harsh **time-limited penal servitude or fixed-term indenture** (typically 4–10 years), NOT lifelong, hereditary, racialized chattel slavery. Indentured servants retained legal personhood, could petition courts over *freedom dues* or abuse, could not have their children born into permanent chattel property, and became free upon term completion. Document real 1650s–1745 Irish/Scottish penal transports accurately—without false equivalence.

### 5. Asian Indentured Labor (*Girmitiya* Indian, Chinese *Coolie*, Javanese & Japanese Contract Labor, `1834–1920`)
- **Indian *Girmitiyas* (`1834–1920`, `~1.2M+`):**
  - **Core Rule:** Do NOT search by modern hereditary surname first—most arrived with single names plus father's name. Locate the **colonial Pass/Registration Number** on a colonial marriage, death, or land-commutation grant.
  - **Breakthrough Records:** **Fiji NLA (`60,965` digitized Emigration Passes)**, **Suriname *Nationaal Archief* (`34,000+` via OpenArchieven)**, **Mauritius Mahatma Gandhi Institute (`MGI`)**, **Trinidad, Guyana & Natal** registers, and UK **India Office Records (`IOR/L/PJ`, `IOR/V` Protector of Emigrants)**. Each Emigration Pass names **father, caste, zillah (district), tehsil/thana, village, next of kin, and marks**.
  - **Contrast *Kangani* / *Maistry* (`1880s–1930s`):** Debt-bound labor to Ceylon, Malaya, and Burma generated plantation check-rolls and remittances rather than central Crown Emigration Passes.
- **Chinese *Coolie*, Javanese & Japanese Contract Labor:**
  - **Cuba & Peru (`1847–1874`):** Cuba's *Registro de Asiáticos* & 1874 *Chinese Commission* testimonies; Peru's *Archivo General de la Nación* contracts.
  - **Suriname Javanese (`1890–1939`):** OpenArchieven / *Nationaal Archief* contract registers (`33,000+` Javanese workers).
  - **Hawaii (`1852–1946`):** University of Hawaii Hamilton Library **HSPA Plantation Archive** (Chinese, Japanese, Okinawan, Korean, Portuguese, Puerto Rican, and Filipino Sakada contracts).

### 6. Pacific / Melanesian *Blackbirding* (`1863–1904`)
- **Scale:** ~**62,000+** Melanesian & Pacific Islanders (chiefly from **New Hebrides / Vanuatu, Solomon Islands, Loyalty Islands, and PNG**) recruited—often through deception or kidnapping (*blackbirding*)—to Queensland and Fiji sugar plantations, followed by mass **1904–1908 deportations** under the *Pacific Island Labourers Act 1901*.
- **Paper-Trail Pivot:**
  1. Run **`qld-convicts-indenture --category south-sea-islanders`** (`VERIFIED`, querying **71,440** + **11,500** QSA CKAN records) by Islander name, ship, or island (e.g., `Malaita`, `Tanna`, `Epi`, `Ambrym`).
  2. Pull **QSA Inspector of Pacific Islanders** registers, savings-bank ledgers, and **Government Agent ship journals** (pinpointing the exact anchorage bay where an ancestor boarded).
  3. Check **NAA & QSA 1901–1908 Exemption ("Ticket-Holder") vs. Deportation files** to bridge Australian South Sea Islander families and Ni-Vanuatu / Solomon Islander lineages.

### 7. WWII Nazi Forced Labor (*Ostarbeiter* / *Zwangsarbeiter* / POWs, `1939–1945`)
- **Scale:** **13M+** non-German civilians and POWs forced to work across Nazi Germany and occupied Europe (*Ostarbeiter* wearing `OST`, Polish `P` workers, Western *Zivilarbeiter*, Italian Military Internees `IMI`, Soviet POWs).
- **Paper-Trail Pivot:**
  1. **Arolsen Archives (`collections.arolsen-archives.org`, `30M+` documents):** Search phonetic German transliterations (`tsch/ch`, `sch/sh`, `w/v`) AND search by **German town or employer firm** for:
     - ***Ausländerkarten* (Foreigner Registration Cards):** Often preserve **photographs, fingerprints, parents' names, and exact home village**.
     - ***Krankenkassenkarten* (Sickness Insurance Cards):** Frequently survive even when police cards burned!
     - **Allied DP Care & Maintenance (`CM/1`)** files & ***Arbeitserziehungslager* (`AEL`)** punishment-camp lists.
  2. **German Municipal & National Archives:** Local *Stadtarchive* (*Meldekarten*, burials), corporate archives (Krupp, Siemens, IG Farben, VW), **Bundesarchiv Abteilung PA (former WASt)**, and **EVZ Foundation** compensation files (`2000–2007`, strict privacy rules).
  3. **Soviet Repatriation & POWs:** Query **`nara-coerced-labor --scope wwii-forced-labor`** (`RG 242/260/389`), **OBD Memorial** (*Personalkarte I* green/white POW cards), and **regional Ukrainian/Belarusian/Russian post-war *filtration files***.

### 8. Imperial Russian Serfdom (*Krepostnye*) & Soviet *Gulag / Spetsposelentsy*
- **Pre-1861 Serfdom (`Krepostnye`):**
  - **Core Rule:** Serfs rarely carried fixed hereditary surnames before the **1861 Emancipation Manifesto**. Trace backward from 1917 → 1861 via Orthodox ***Metricheskie knigi*** (which label serfs by landowner: *"pomeshchika [Name]'s krestyanin"* or post-1861 *"vremennoobyazanny"*).
  - **Breakthrough:** Once you identify the village AND landowner, pull that estate's ***Revizskie skazki* (Revision Lists, 1st 1719 – 10th 1858)** in provincial *Kazennaya palata* archives—tracking *dvorovye lyudi* (household serfs), *obrok* (*otkhod* passport workers), conscripts, and transfers between landowners!
- **Soviet *Gulag* (`ITL`) & *Spetsposelentsy* (Special Settlers, `1920s–1956`):**
  - **Online Screening:** Search **OpenList (`3M+`)**, **Memorial *Lists of Victims***, and regional ***Knigi Pamyati*** (*Trudarmiya* & kulak/nationality deportations).
  - **Regional Pivot:** Individual arrest/investigative files (*sledstvennye dela*) and *spetsposelentsy* **family settlement cards (*posemeynye kartochki*)** normally reside in the **regional MVD Information Center, FSB/SBU, or oblast archive** of arrest or exile—not only Moscow's `GARF`—and require kinship-verified **Rehabilitation** documentation.

---

## Mandatory Dignity, Anti-Myth & Living-Privacy Firewalls
1. **Person-First Dignity:** Use respectful, person-first terminology (*enslaved person*, *convict transport*, *indentured laborer*, *forced laborer*) in analysis and reports. Preserve archaic or dehumanizing terminology **strictly inside verbatim source citations or search queries** when necessary to locate historical records.
2. **Evidence Integrity (`A/B/C/D`):** Never treat an unlabelled 1850/1860 Slave Schedule tick mark, a family myth ("Irish Slaves", "all Brazilian/Gulag/Ostarbeiter records burned"), or a surname coincidence as genealogical proof without corroborating primary records.
3. **Living-Privacy & Trauma Safeguard:** Never expose PII (dates of birth, addresses, medical/criminal details, ID numbers) of living individuals or likely-living 20th-century survivors (WWII forced laborers, EVZ claimants, Gulag/deportation survivors, or living descendants). Respect statutory closure periods and kinship-access rules.

## Live Old Bailey Transportation API & SlaveVoyages Open Data

### 1. Live Old Bailey Convict Transportation Search (`old-bailey-transportation`, 1674–1913)
Directly queries the 203,163-record Old Bailey JSON API (`https://www.dhi.ac.uk/api/data/oldbailey_record`, HTTP 200 zero-key) for convict trials sentenced to transportation to Colonial America, the Caribbean, or Australia:
```bash
uv run scripts/forced_labor_genealogy_cli.py old-bailey-transportation --query "Cuthbertson" --limit 10 --output /tmp/ob_convicts.json
```
Pivot from trial session dates into Peter Wilson Coldham / TNA `T 53` (pre-1776 America) or `HO 11` / QLD CKAN (`qld-convicts-indenture`) / Tasmanian Conduct Registers (1788–1868 Australia).

### 2. SlaveVoyages Open Data (`DOCUMENTED`, Open GitHub)
- **SlaveVoyages API & Dataset Repository (`https://github.com/rice-crc/voyages-api`):** Open-source backend and voyage-level data tables covering 36,000+ Trans-Atlantic and Intra-American voyages (note: legacy `/api/voyages` paths return 404; consult the repository's current v2 schema or official portal exports at `https://www.slavevoyages.org/`).
