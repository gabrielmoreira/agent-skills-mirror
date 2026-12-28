---
name: sub-saharan-african-and-horn-of-africa-genealogy
description: >-
  Evidence-first genealogy and family-reunification workflow for Sub-Saharan
  Africa and the Horn of Africa (West, Central, East, Southern, and Lusophone
  Africa, plus Ethiopia, Eritrea, Somalia, Sierra Leone, and Liberia). Bridges
  oral lineage traditions (Ethiopian/Eritrean 7-generation patronymics, Somali
  Abtirsi, Akan day-names & matrilineal Abusua, Yoruba Oríkì, Igbo Umunna,
  Mande/Wolof Griot Jammu, Southern African Izithakazelo, and Swahili bin/binti)
  with mission and colonial archives (UK TNA CO/FO 84, Official UK Gazettes,
  French ANOM AOF/AEF, Portuguese AHU & Cabo Verde parishes, South Africa NAAIRS/
  eGGSA/FamilySearch DRC & MOOC Estates, Sierra Leone Liberated African
  registers, ACS Liberia rolls, and CMS/Basel/LMS/White Fathers missions).
  Bundles a 100% stdlib Python 3.10+ CLI querying live UK Gazettes, Internet
  Archive, Europeana v2, and Wikidata alongside an exact bijective Ethiopian
  (Ge'ez) <-> Gregorian calendar converter, African naming decoder, and
  7-region archival router.
---

# Sub-Saharan African & Horn of Africa Genealogy

## Overview

Tracing families across **Sub-Saharan Africa and the Horn of Africa** requires bridging **oral lineage systems** with **multi-imperial colonial, missionary, and independent national archives**. Unlike Western European patrilineal surname systems, many African societies transmit ancestry through **given + father + grandfather patronymic chains** (Ethiopia, Eritrea, Somalia, Swahili coast), **day-of-week birth names paired with matrilineal clans** (Akan *Abusua*), **hometown and praise-poetry lineages** (Yoruba *Oríkì Orílẹ̀*, Zulu/Xhosa *Izithakazelo*), **patrilineal village-kindreds** (Igbo *Umunna*), **hereditary griot/jeli clan names** (Mande/Wolof *Jammu*), or **emancipation and toponymic naming** (Freetown *Liberated African Registers*, Cape Colony *van de Kaap* / *van Bengalen* / *van Mozambique* names).

> **ETHICAL, ORAL-CUSTODIANSHIP & ANTI-MYTH FIREWALLS (NON-NEGOTIABLE):**
> 1. **Colonial Border-Split Firewall:** The 1884–1885 Berlin boundaries divided single peoples across multiple empires (e.g., Somali lineages across British, Italian, French, and Ethiopian archives; Ewe across Gold Coast and Togo; Yoruba across Nigeria and Benin/Dahomey; Bakongo across Belgian Congo, French Congo, and Angola). Always search *both* sides of colonial borders.
> 2. **DNA Ethnicity Anti-Myth Firewall:** Commercial autosomal DNA ethnicity percentages ("28% Nigerian / 14% Ethiopian / 9% Bantu") reflect statistical similarity to modern reference panels — **never** documentary proof of a specific historical village, *Abusua* stool, *Umunna* kindred, or clan membership without documentary + oral/Y-DNA/mtDNA triangulation.
> 3. **Living-Privacy & Conflict-Displacement Firewall:** Never scrape, publish, or output unredacted PII (dates of birth, national ID numbers, refugee/asylum case numbers, or medical/adoption records) for living individuals. Route living family separations caused by conflict (Horn of Africa, Biafra, Liberia/Sierra Leone, DRC, Rwanda, Sudan/South Sudan) to official humanitarian channels such as **ICRC Restoring Family Links** (`familylinks.icrc.org`) and UNHCR.
> 4. **Respect Oral Custodianship:** Treat *Abtirsi*, *Oríkì*, *Griot/Jeli* recitations, *Izithakazelo*, and church elders' testimonies as primary living heritage to be recorded with attribution and cross-checked against dated mission, probate, and colonial records.

---

## Dependencies & Sibling Crosswalks

- `uv` (to run `scripts/sub_saharan_african_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, protected by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/sub_saharan_african_ratelimit.lock`).
- Pair with sibling skills when crossing transoceanic or diaspora corridors:
  - `african-american-and-african-diaspora-genealogy` (transatlantic slave trade, US Freedmen's Bureau, UK TNA `T 71`, French `ANOM`, Dutch Suriname)
  - `uk-england-wales-scotland-genealogy` (UK TNA `CO`/`FO`/`WO` military, probate & civil records)
  - `french-belgian-francophone-genealogy` (`ANOM` & Belgian archives)
  - `iberian-spanish-portuguese-genealogy` (Portuguese paleography for Angola, Mozambique, Cabo Verde & São Tomé)
  - `dutch-flemish-benelux-genealogy` (VOC Cape Colony & Dutch Reformed naming)
  - `indian-south-asian-genealogy` (South Asian diaspora in Natal 1860–1911 & East Africa/Kenya/Uganda/Zanzibar)
  - `family-reunification-and-tracing-bridge` (ICRC & trauma-informed displacement tracing)

---

## Quick Start (`uv run`)

```bash
# 1. Live Official UK Gazettes scoped to British colonial Africa
uv run scripts/sub_saharan_african_cli.py uk-gazette-africa \
  --query "King's African Rifles" --region east-africa --limit 5 --output /tmp/gz_kar.json

# 2. Live Internet Archive (Blue Books, ACS Liberia rolls, CMS/Basel/LMS missions, Cape registers)
uv run scripts/sub_saharan_african_cli.py ia-african-archives \
  --query "American Colonization Society" --region west-africa --category liberia-acs \
  --limit 5 --output /tmp/ia_acs.json

# 3. Live Europeana v2 (French AOF/AEF, Portuguese Africa, Belgian Congo, German/Italian colonies)
uv run scripts/sub_saharan_african_cli.py europeana-africa \
  --query "Angola" --scope portuguese-africa --limit 5 --output /tmp/eu_angola.json

# 4. Live Wikidata MediaWiki API (colonial <-> Indigenous African place names & coordinates)
uv run scripts/sub_saharan_african_cli.py wikidata-africa-places \
  --query "Salisbury" --limit 5 --output /tmp/wd_salisbury.json

# 5. Exact bijective Ethiopian (Ge'ez / Amete Mihret) <-> Gregorian calendar conversion
uv run scripts/sub_saharan_african_cli.py ethiopian-calendar-convert \
  --from ethiopian --date 2016-01-01 --output /tmp/eth_2016.json

uv run scripts/sub_saharan_african_cli.py ethiopian-calendar-convert \
  --from gregorian --date 2024-09-11 --output /tmp/eth_2024.json

# 6. Deterministic African naming, clan, day-name, Krio & Cape toponymic decoder
uv run scripts/sub_saharan_african_cli.py decode-african-naming \
  --name "Kwame Nkrumah" --tradition akan-ghana --output /tmp/dec_kwame.json

uv run scripts/sub_saharan_african_cli.py decode-african-naming \
  --name "Ato Haile Selassie" --tradition ethiopian-eritrean --output /tmp/dec_eth.json

# 7. Deep archival & oral-lineage playbook across 7 African regions
uv run scripts/sub_saharan_african_cli.py route-african-region \
  --region sierra-leone-liberia-krio --output /tmp/route_sl.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Archive | Coverage | Status | Verified Behavior & Practical Notes |
|---|---|---|---|
| `uk-gazette-africa` (`thegazette.co.uk/all-notices/notice/data.json`) | Nigeria, Gold Coast/Ghana, Sierra Leone, Gambia, Kenya, Uganda, Tanganyika, Zanzibar, Rhodesia, Nyasaland, South Africa/Cape/Natal, Sudan | `VERIFIED` | Live HTTP 200 JSON API; surfaces colonial appointments, naturalisations, statutory estates, and **King's African Rifles (KAR)** / **RWAFF** notices. |
| `ia-african-archives` (`archive.org/advancedsearch.php`) | British Colonial Blue Books, **1820–1867 ACS Liberia rolls & *African Repository***, CMS/Basel/LMS/White Fathers reports, Cape Almanacs, clan histories | `VERIFIED` | Live HTTP 200 JSON API; returns identifiers, dates, creators, and direct `djvu.txt` OCR download URLs. |
| `europeana-africa` (`api.europeana.eu/record/v2/search.json`) | French AOF/AEF, Portuguese Angola/Mozambique/Cabo Verde, German East/SW Africa, Belgian Congo, Italian Eritrea/Somalia | `VERIFIED` | Live HTTP 200 JSON API (`wskey=api2demo` default or `EUROPEANA_API_KEY`); surfaces European archival & museum holdings. |
| `wikidata-africa-places` (`wikidata.org/w/api.php`) | Colonial ↔ Indigenous place resolution (`Salisbury`→`Harare`, `Léopoldville`→`Kinshasa`, `Lourenço Marques`→`Maputo`, `Bathurst`→`Banjul`, `Fort-Lamy`→`N'Djamena`) | `VERIFIED` | Live HTTP 200 JSON API + built-in colonial crosswalk; returns multilingual labels, `P17`/`P131` hierarchy, `P1566` GeoNames, and `P625` coordinates. |
| **South Africa NAAIRS**, **eGGSA**, & **FamilySearch SA** | `MOOC 6/9/x` Master of the Supreme Court Death Notices (`1834+`), Dutch Reformed Church (`NGK` `1660–1970`), civil BDM, **1816–1834 Cape *Slavenregisters* (`SO 6`)** | `DOCUMENTED` | Interactive archival portals (`national.archives.gov.za`, `eggsa.org`, `familysearch.org`); Estate Death Notices routinely name parents, spouse, birthplaces, and *all* children. |
| **Sierra Leone Public Archives** & **UK TNA `CO`/`FO 84` (`african-origins.org`)** | **1808–1863 Registers of Liberated Africans** (~100,000+ Africans rescued from slave ships & registered at Freetown with original name, ethnicity, marks & English name) | `DOCUMENTED` | UK National Archives Kew (`FO 84`, `CO 267`), Fourah Bay College (Freetown), and `african-origins.org` / `slavevoyages.org`. |
| **French ANOM (Aix-en-Provence)** | French West Africa (`AOF`), French Equatorial Africa (`AEF`), Djibouti & Madagascar — incl. Senegal Four Communes *état civil* (`1830s–1960`) | `DOCUMENTED` | Interactive portal (`anom.archivesnationales.culture.gouv.fr`) & Aix-en-Provence reading room. |
| **Portuguese AHU** & **Cabo Verde / Angola / Mozambique Parishes** | *Arquivo Histórico Ultramarino* (*Conselho Ultramarino* / *Projeto Resgate*), Cabo Verde Catholic parishes (`1600s+`), *Mapas da População* | `DOCUMENTED` | Lisbon (`ahu.dglab.gov.pt`), Praia (`ancv.gov.cv`), Luanda & Maputo archives + New England whaling manifests for Cape Verdeans. |
| **Mission Society Archives** | **CMS** (Birmingham), **Basel Mission** (`bmarchives.org` — Ghana/Cameroon), **LMS** (SOAS London), **White Fathers** (*Pères Blancs*, Rome), **Moravian** (Genadendal `1738+`), **Swiss Romande** (Mozambique) | `DOCUMENTED` | High-yield baptism, confirmation, marriage, and school rolls that predate civil registration by 30–100+ years. |
| **Ethiopian Orthodox *Tewahedo*** & **Italian *ASMAI*** | *Ge'ez* church marginalia (*Gult/Rist* charters, vHMML) & Italian colonial Eritrea/Somalia (*Ascari* & civil files in Rome) | `DOCUMENTED` | Monastic manuscript collections (`vhmml.org`) and Italian Ministry of Foreign Affairs / *ASMAI* archives. |

---

## Core Workflows

### 1. Ethiopian (*Ge'ez* / *Amete Mihret*) Calendar & Patronymic Chains
- **Never** treat an Ethiopian or Eritrean year as a Gregorian year without running `ethiopian-calendar-convert`.
  - The Ethiopian calendar (*Amete Mihret*) has **12 months of 30 days** (*Meskerem* through *Nehase*) plus a 13th month, ***Pagume***, of **5 days** (or **6 days** in an Ethiopian leap year, when `ethiopian_year % 4 == 3`).
  - *Meskerem 1* falls on **September 11** (or **September 12** right after an Ethiopian leap year — e.g., `2016-01-01` EC = `2023-09-12` Greg; `2017-01-01` EC = `2024-09-11` Greg; `1900-01-01` EC = `1907-09-12` Greg).
  - Dates are **7 years behind** Gregorian from *Meskerem 1* to *Tahsas 22* (Sep 11/12–Dec 31) and **8 years behind** from *Tahsas 23* to *Pagume* (Jan 1–Sep 10/11).
- **Patronymic Rule:** Traditional Ethiopian and Eritrean (Amhara, Tigrinya, and many Oromo/Gurage) names follow **`Given Name + Father's Given Name + Grandfather's Given Name`** with **no Western family surname**. Women do **not** change their names at marriage. Strip titles (`Ato`, `Woizero`, `Ras`, `Dejazmach`, `Fitawrari`, `Abba`) before indexing, and watch for Western immigration forms splitting compound names like `Haile Selassie` or `Gebre Mariam`.

### 2. Decoding Oral & Regional Naming Traditions (`decode-african-naming`)
- **Somali *Abtirsi*:** Reciting 10–25+ paternal ancestors back to a founding clan (*Darod*, *Hawiye*, *Dir*, *Isaaq*, *Rahanweyn*) is the primary genealogical key. Watch the **1972 Somali Latin orthography shift** (`c` = Arabic *'ayn* `ع`, `x` = *ḥāʾ* `ح`, doubled vowels = length) versus pre-1972 British and Italian colonial spellings.
- **Akan (Ghana / Côte d'Ivoire):** Every child receives a **day-of-week soul name (*Kra-din*)**: Sunday `Kwasi`/`Akosua`, Monday `Kwadwo`/`Adwoa`, Tuesday `Kwabena`/`Abena`, Wednesday `Kwaku`/`Akua`, Thursday `Yaw`/`Yaa`, Friday `Kofi`/`Afia`, Saturday `Kwame`/`Ama`. Day-names are **not** inherited surnames; clan and stool inheritance pass **matrilineally** through the mother's ***Abusua***.
- **Yoruba, Igbo & Senegambian/Mande:** Trace Yoruba families through ***Oríkì*** (lineage poetry) and ***Oríkì Orílẹ̀*** (ancestral town lineages); Igbo families through ***Umunna*** (patrilineal village-kindreds) and 4-market-day names (`Eke`, `Orie`, `Afor`, `Nkwo`); and Senegambian/Mande families through ***Griot/Jeli* *Jammu*** clan names — accounting for **Francophone vs. Anglophone colonial spelling splits** (`Diallo`/`Jalloh`, `Diop`/`Job`, `Ndiaye`/`Njie`, `Camara`/`Kamara`, `Touré`/`Turay`, `Cissé`/`Sesay`, `Traoré`/`Tarawally`).
- **Sierra Leone *Krio* & Liberia *Americo-Liberians*:** Cross-reference Freetown **1808–1863 Liberated African Registers** (`FO 84` / `african-origins.org`) for original African names, ethnic descriptors (*Aku*, *Igbo*, *Kongo*), and scarification marks, alongside **1820–1867 American Colonization Society (ACS)** emigrant ship rolls (`ia-african-archives`).
- **South Africa / Cape Colony:** Trace enslaved and Cape Malay forebears through **1816–1834 Cape *Slavenregisters* (`SO 6`)** using toponymic designations (`van de Kaap`, `van Bengalen`, `van Malabar`, `van Macassar`, `van Bougies`, `van Madagascar`, `van Mosambiek`), Cape Dutch/Huguenot *Stamvader* lines via `MOOC 6/9` Estate Death Notices, and Nguni/Sotho/Tswana lineages via ***Izithakazelo*** clan praise names.
- **East Africa & Swahili Coast:** Trace Swahili/Hadrami lines via `bin`/`binti` *nasab* chains, Buganda via *ekika* totemic clans + twin names (`Wasswa`/`Kato`, `Babirye`/`Nakato`), Luo via `O-`/`A-` time-of-day names, and Kikuyu via alternating-grandparent naming.

### 3. Colonial Toponym Changes & Archival Routing (`wikidata-africa-places` & `route-african-region`)
- Colonial archives index events under historical imperial names rather than modern city names. Always run `wikidata-africa-places` to resolve both forms (`Salisbury` ↔ `Harare`, `Léopoldville` ↔ `Kinshasa`, `Élisabethville` ↔ `Lubumbashi`, `Lourenço Marques` ↔ `Maputo`, `Nova Lisboa` ↔ `Huambo`, `Bathurst` ↔ `Banjul`, `Fort-Lamy` ↔ `N'Djamena`, `Usumbura` ↔ `Bujumbura`, `Astrida` ↔ `Butare/Huye`, `Port Elizabeth` ↔ `Gqeberha`).
- Run `route-african-region` for exact archival series codes, mission societies, civil-registration start dates, and war/displacement gaps across all 7 African regions.

---

## Proof & Citation Checklist

1. **Tag every claim's evidence tier** (direct colonial/mission entry vs. indirect oral *Abtirsi*/*Oríkì* triangulation) and state calendar conversions explicitly (`Yekatit 23, 1888 E.C. = 1896-03-01 Gregorian`).
2. **Never invent or extrapolate** missing generations in an oral chain, never conflate shared Akan day-names or Ethiopian father-names as hereditary surnames, and never cite commercial DNA percentages as documentary lineage proof.
3. **Redact living individuals** in any exported research summary or family tree.

## Open Bulk Southern African Historical Demography Dataset (`DOCUMENTED`)

- **Cape Historical Data Repository (`https://zenodo.org/records/23935169`, CC-BY-4.0, 31.3 MB, Stellenbosch University LEAP Lab):** Standardized historical demographic tables covering Cape Colony Dutch settlers, 1688 Huguenot refugees, enslaved people, free blacks, and Khoesan records — downloadable directly from Zenodo (discoverable via `open_archives_cli.py zenodo-datasets --query "Cape Historical Data Repository"`).
