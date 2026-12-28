---
name: pacific-islander-polynesian-micronesian-melanesian-genealogy
description: >-
  Evidence-first, sovereignty-respecting genealogy workflow for Pacific Islander
  peoples across Polynesia, Micronesia, and Melanesia: Hawaiʻi (1848 Māhele,
  1860 Name Law, hānai, Papakilo, Ulukau Nupepa), Sāmoa (Matai titles vs. birth
  names, Land & Titles Court Gafa, American Samoa 1920–1950 censuses), Tonga
  (Tohi Hohoko & mission books), Aotearoa Māori (Whakapapa, Māori Land Court
  Minute Books, DigitalNZ/Papers Past), Fiji (Vola ni Kawa Bula & 60,965
  Girmitiya passes), Guam & Northern Marianas (CHamoru Familian nicknames,
  1897 Spanish Census at MARC, 1920–1950 US censuses), Tahiti/French Polynesia
  (ANOM État Civil & Tomite), Micronesia (matrilineal Kebliil/Bwij/Einang
  clans & TTPI archives), and Melanesia (Queensland South Sea Islander
  Blackbirding registers, PAMBU & ANOM). Bundles a stdlib-only Python 3.10+
  CLI querying NARA Catalog v3, Internet Archive, Wikidata, Queensland State
  Archives South Sea Islanders, and DigitalNZ v3 alongside deterministic naming
  and regional archival routing tools.
---

# Pacific Islander (Polynesian, Micronesian & Melanesian) Genealogy

## Overview

Tracing families across **Polynesia, Micronesia, and Melanesia** requires fundamentally different evidentiary rules than Western European patrilineal genealogy. Across Oceania, researchers encounter pre-surname single-name traditions, **chiefly titles that replace birth names and shift between relatives** (*Matai*, *Aliʻi*, *Ratu*, *Houʻeiki*), **matrilineal land and clan inheritance** across Micronesia (*Kebliil*, *Bwij*, *Einang*), **traditional open adoption** (*hānai*, *whāngai*, *ohi*, *poksai*, *tama fai*), **Spanish-era clan nicknames** (*Familian*), and **multi-imperial archival layers** (Spanish, British, German, French, Japanese *Nanʻyō Chō*, Australian, New Zealand, and United States).

> **ORAL GENEALOGY SOVEREIGNTY & SACRED-KNOWLEDGE PROTOCOL (NON-NEGOTIABLE):**
> 1. ***Whakapapa* (Māori), *Moʻokūʻauhau* (Hawaiian), *Gafa* (Samoan), and *Tohi Hohoko* (Tongan) are living *taonga* and sacred family/communal heritage** — NOT public-domain data to be scraped or republished carelessly.
> 2. **Respect Elder Custodianship:** Approach *kaumātua*, *kūpuna*, *matai*, and *marae*/clan custodians with humility, permission, and attribution before sharing sensitive lineages or restricted clan texts.
> 3. **Never Scrape Restricted Clan Registries:** Never bypass logins or scrape restricted registers such as Fiji's *Vola ni Kawa Bula* (VKB), Samoan Land & Titles Court dossiers, or OHA/DHHL applicant files.
> 4. **Anti-DNA-Land-Claim Firewall:** Commercial autosomal DNA ethnicity percentages ("Polynesian / Melanesian / Micronesian %") **NEVER** establish Native Hawaiian Homestead eligibility (HHCA 1921), Māori Land Court succession, Samoan *Matai* title rights, Fijian *VKB* registration, or Micronesian clan membership — primary documentary and community-recognized descent govern.

---

## Dependencies

- `uv` (to run `scripts/pacific_islander_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, protected by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/pacific_islander_ratelimit.lock`).
- Pair with sibling skills when crossing migration or archival corridors:
  - `canadian-australian-nz-commonwealth-genealogy` (NZ BDM Printout windows & Queensland State Archives)
  - `us-vital-census-bridge` & `migration-ship-manifests-and-border-crossings` (1900–1950 US Territories & Honolulu/San Francisco arrival manifests)
  - `indian-south-asian-genealogy` (Indo-Fijian *Girmitiya* origins in Uttar Pradesh / Bihar / South India)
  - `east-and-southeast-asian-genealogy` (Chinese, Japanese, Okinawan, Korean & Filipino plantation-laborer migrations to Hawaiʻi, Tahiti, Fiji & Micronesia)
  - `iberian-spanish-portuguese-genealogy` & `french-belgian-francophone-genealogy` (Spanish Marianas *AGI/AHN* & French Polynesia/New Caledonia *ANOM*)

---

## Quick Start (`uv run`)

```bash
# 1. Live NARA Catalog v3 scoped to Territory of Hawaii, American Samoa, Guam, or TTPI Micronesia
uv run scripts/pacific_islander_cli.py nara-pacific \
  --territory guam --query "census" --limit 5 --output /tmp/nara_guam.json

uv run scripts/pacific_islander_cli.py nara-pacific \
  --territory ttpi-micronesia --query "Palau" --limit 5 --output /tmp/nara_ttpi.json

# 2. Live Internet Archive Pacific texts (19th-c. Māhele, Nupepa, Blue Books, Mission Registers)
uv run scripts/pacific_islander_cli.py ia-pacific \
  --query "Mahele" --region hawaii --doc-type mahele-nupepa \
  --limit 5 --output /tmp/ia_hawaii.json

# 3. Live Wikidata multilingual Pacific islands, ahupuaʻa, iwi, districts & coordinates
uv run scripts/pacific_islander_cli.py wikidata-pacific \
  --query "Hagåtña" --limit 3 --output /tmp/wd_hagatna.json

# 4. Live DigitalNZ v3 (Māori Whakapapa, Papers Past Pacific news, Māori Land Court, Online Cenotaph)
#    (Optional --api-key / DIGITALNZ_API_KEY supported if anonymous daily quota is full)
uv run scripts/pacific_islander_cli.py digitalnz-pacific \
  --query "Ngata" --region maori --limit 5 --output /tmp/dnz_ngata.json

# 5. Live Queensland State Archives Open Data — Australian South Sea Islanders (Melanesia 1867-1948)
uv run scripts/pacific_islander_cli.py qsa-south-sea-islanders \
  --query "Tanna" --limit 5 --output /tmp/qsa_tanna.json

# 6. Deterministic Pacific naming, 1860 Hawaiian Name Law, hānai, Matai, Familian & matrilineal analyzer
uv run scripts/pacific_islander_cli.py decode-pacific-naming \
  --name "Kamehameha" --culture hawaiian --output /tmp/dec_kamehameha.json

uv run scripts/pacific_islander_cli.py decode-pacific-naming \
  --name "Leon Guerrero" --culture chamoru --output /tmp/dec_chamoru.json

# 7. Deterministic deep archival playbooks across all 9 Pacific Islander regions
uv run scripts/pacific_islander_cli.py route-pacific-island \
  --island hawaii --output /tmp/route_hawaii.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Archive | Coverage | Status | Verified Behavior & Practical Notes |
|---|---|---|---|
| `nara-pacific` (`catalog.archives.gov/proxy/v3/records/search`) | **Territory of Hawaii (`1900–1950`)**, **American Samoa (`1920–1950`)**, **Guam (`1920–1950`)**, **Trust Territory of the Pacific Islands / Micronesia (`1947–1994`)** | `VERIFIED` | Live HTTP 200 JSON API (no key); scopes queries across RG 29 (Censuses), RG 38 (Naval Govts of Guam & Samoa), RG 126 (Office of Territories), RG 85 (INS) & RG 350. |
| `ia-pacific` (`archive.org/advancedsearch.php`) | 19th-c. Hawaiian *Māhele* / *Nupepa* / Kingdom books, Samoan/Tongan/Fijian/Māori colonial Blue Books, Spanish Marianas/Guam histories, LMS/Methodist/Catholic mission volumes | `VERIFIED` | Live HTTP 200 JSON API; returns item identifiers, publication dates, languages, and direct `djvu.txt` OCR URLs. |
| `wikidata-pacific` (`wikidata.org/w/api.php`) | Pacific islands, *ahupuaʻa*, *iwi*, districts, historical leaders, colonial vs. Indigenous names & coordinates | `VERIFIED` | Live HTTP 200 JSON API; resolves multilingual labels (`en/haw/mi/sm/to/ty/fj/ch/fr/es/de/ja`), `P625` coordinates, `P1566` GeoNames, `P2745` DNZB, `P1907` ADB & `P1908` CWGC. |
| `qsa-south-sea-islanders` (`data.qld.gov.au/api/3/action/datastore_search`) | **Australian South Sea Islanders (`1867–1948`)** — Melanesian *Blackbirding* (`1863–1904`) from Vanuatu, Solomon Islands, PNG & Loyalty Islands | `VERIFIED` | Live HTTP 200 JSON API (no key); returns home island, ship, employer, 1906 exemption/deportation notes & direct QSA archival scan download URLs. |
| `digitalnz-pacific` (`api.digitalnz.org/v3/records.json`) | Māori *Whakapapa*, Papers Past Pacific news (Samoa, Tonga, Fiji, Cook Islands, Tahiti, Hawaiʻi), Māori Land Court notices & Online Cenotaph Pacific servicemen | `VERIFIED` (quota-aware) | Live HTTP 200 JSON API when within DigitalNZ's shared anonymous daily quota; when the shared anonymous key hits HTTP 403 daily cap, pass `--api-key` / `DIGITALNZ_API_KEY` (CLI handles HTTP 403 quota gracefully without crashing). |
| **Papakilo Database** (`papakilodatabase.com` — OHA) | Hawaiian *Nupepa*, *Māhele Buke* records, Kingdom vital indexes & historic photos | `DOCUMENTED` | Interactive browser portal curated by the Office of Hawaiian Affairs. |
| **Ulukau Hawaiian Newspapers (*Nupepa*)** (`ulukau.org`, `1834–1948`) | 100+ Hawaiian-language newspapers containing *moʻokūʻauhau* & *kanikau* (obituaries) | `DOCUMENTED` | Interactive web library; read directly in a browser. |
| **Hawaii State Archives** (`ags.hawaii.gov`) & **Bishop Museum** (`bishopmuseum.org`) | Kingdom censuses (`1847–1896`), tax, probate, plantation labor manifests, *moʻokūʻauhau* manuscripts | `DOCUMENTED` | Digitized finding aids / physical & microfilm archives in Honolulu. |
| **OHA / DHHL** Genealogy Verification | Native Hawaiian Registry & HHCA 1921 50% blood-quantum primary documentation | `DOCUMENTED` | Custodial verification programs (never scrape applicant files). |
| **Samoan Land & Titles Court** (Apia & Pago Pago) | Sworn *Gafa* genealogies & *suafa* (*Matai* title) succession disputes (`1903+`) | `DOCUMENTED` | Restricted judicial/family-standing archives; consult via authorized family/court channels. |
| **NZ Māori Land Court Minute Books (`1865+`)** & **Te Kāhui Māngai** (`tkm.govt.nz`) | Verbatim courtroom *whakapapa* testimony, *hapū* succession orders & *iwi* directory | `DOCUMENTED` | Archives NZ / Univ. of Auckland Minute Books & Te Puni Kōkiri directory. |
| **Guam Spanish Archives (MARC — Univ. of Guam)** & **Archdiocese of Agaña** | **1897 Spanish Census of Guam**, `1727–1897` *Padrones* & Catholic parish books | `DOCUMENTED` | MARC microfilms/transcripts in Mangilao, AGI Seville & surviving Agaña/barrio parish registers. |
| **Fiji National Archives**, ***Vola ni Kawa Bula* (VKB)** & **NLA Fiji Indian Passes** | Official *iTaukei* clan registry (*yavusa/mataqali/tokatoka*) & **60,965 *Girmitiya*** passes (`1879–1916`) | `DOCUMENTED` | VKB is custodially restricted in Suva (never scrape); *Girmitiya* passes indexed at NLA/Trove & FamilySearch. |
| **French ANOM *État Civil***, **SPAA Papeete (*Tomite* `1852–1887`)**, **UH Mānoa TTPI**, **PAMBU** | Tahiti/New Caledonia civil status (`1840s–1910s`), Tahitian land genealogies, Micronesia TTPI & ANU Pacific mission microfilms | `DOCUMENTED` | Interactive browser portals & institutional microfilm/digital collections. |

---

## Cultural Naming, Adoption & Orthography Firewalls (`decode-pacific-naming`)

1. **Native Hawaiian (*Kānaka Maoli*) 1860 Name Law Firewall:**
   - Before **King Kamehameha IV's August 24, 1860 *Act to Regulate Names***, Hawaiians used **single personal names (*inoa*)** rather than hereditary family surnames.
   - After 1860, siblings frequently took **different surnames** — one adopting the father's personal name as a surname, another keeping their own personal name, or adopting a grandparent's/*aliʻi* name.
   - ***Hānai* (Customary Loving Adoption):** Children raised via *hānai* by grandparents, aunts/uncles, or close friends often appear under the *hānai* parents' surname in 1900–1950 censuses while retaining biological claims in *Māhele* or probate files. **Document BOTH biological (*mākua ponoʻī*) and *hānai* parents respectfully.**
   - **Diacritics & Mission Shifts:** Pre-1970s records omit the *ʻokina* (`ʻ` glottal stop — a consonant!) and *kahakō* (macron). Early 1800s missionary clerks wrote **`K↔T`** (`Kamehameha`/`Tamehameha`, `Kauaʻi`/`Tauai`), **`L↔R`** (`Honolulu`/`Honoruru`, `Liholiho`/`Rihoriho`), **`W↔V`** (`Hawaiʻi`/`Owhyhee`), and **`P↔B`**.

2. **Samoan *Matai* Title vs. Birth Name Trap:**
   - A Samoan chief's **Matai title** (*aliʻi* high chief or *tulāfale* orator — e.g., `Tui`, `Malietoa`, `Mataʻafa`, `Tupua`, `Tamasese`, `Savea`, `Faleomavaega`, `Leota`, `Pule`, `Fuataga`, `Mauga`, `Satele`, `Tufele`) precedes or replaces their birth name (*igoa tauleʻaleʻa*) in adult censuses, church books, and Land & Titles Court dossiers.
   - Upon death, a *Matai* title passes to an *ʻāiga*-selected successor (not necessarily eldest son!). **Never assume two holders of the same *Matai* title are parent and child without verifying the village (*nuʻu*) and *ʻāiga*.** Also note Samoan `g` = `ng` (`Pago Pago` = Pango Pango).

3. **Guam & Northern Marianas *CHamoru* (*Chamorro*) *Familian* Clan-Name System:**
   - Spanish parish registration assigned identical Catholic surnames (`Cruz`, `Santos`, `Leon Guerrero`, `Camacho`, `Flores`, `Sablan`, `Borja`, `Taitano`, `Mendiola`, `Babauta`, `Pangelinan`, `Chargualaf`, `Quinata`, `San Nicolas`) to hundreds of unrelated families.
   - Locally, distinct families are identified by their hereditary ***Familian* (clan nickname)** (e.g., *Familian Biha*, *Familian Kiko*, *Familian Titang*). Always record the *Familian* and *barrio*/*municipality*, and search split forms of Spanish compound surnames (`De Leon Guerrero` → `Leon Guerrero` / `Guerrero` / `Leon`).

4. **Māori *Ingoa*, Tongan *Tohi Hohoko*, Fijian *VKB* & Micronesian Matrilineal Clans:**
   - **Māori:** Track *iwi*, *hapū*, *whāngai* (customary adoption), and dialect spelling shifts (**Ngāi Tahu `ng↔k`**, **Taranaki/Whanganui `wh↔w`**, and **double vowels `aa` vs. macrons `ā`**). Separate Māori civil registration began in **1911 (marriages)** and **1913 (births/deaths)**.
   - **Tonga:** Noble titles (*houʻeiki*, e.g., `Tupou`, `Maʻafu`, `Vaea`, `Fielakepa`, `Ulukalala`) pass by constitutional succession; watch *ohi* customary adoption and *fakauʻa* (`ʻ`) omissions.
   - **Fiji:** Separate *iTaukei* patrilineal VKB registration (*yavusa → mataqali → tokatoka → koro*; `Ratu`/`Adi` titles) from Indo-Fijian *Girmitiya* passes — and always search **1835 Cargill/Cross phonetic equivalents** (`b=mb`, `c=th`, `d=nd`, `g=ng`, `q=ngg`: `Cakobau` = `Thakombau`, `Nadi` = `Nandi`).
   - **Micronesia (Matrilineal Firewall):** Across **Palau (*Kebliil* / *Blai*)**, **Marshall Islands (*Bwij* / *Jowi*)**, **Chuuk (*Einang*)**, and **Pohnpei (*Sou* / *Dipw*)**, land and clan titles descend through the **MOTHER's line** (not the father's Western surname!). Yap pairs patrilineal estates (*Tabinaw*) with matrilineal clans (*Genung*).

---

## Nine Island Region Playbooks (`route-pacific-island`)

Run `uv run scripts/pacific_islander_cli.py route-pacific-island --island <slug> --output ...` for full live-tool commands, colonial timelines, and traps:

| `--island` Slug | Core Colonial / Sovereign Layers | Breakthrough Primary Archives |
|---|---|---|
| `hawaii` | Kingdom (`pre-1893`) → Republic → US Territory (`1898–1959`, 1st US Census `1900`) → State | **1848 *Māhele* & *LCA*** (*Native Register* & *Testimony*), **Papakilo**, **Ulukau *Nupepa*** (`1834–1948`), **Hawaii State Archives**, **Bishop Museum**, **OHA/DHHL**, `1900–1950` US Censuses (`nara-pacific`). |
| `samoa` | German Samoa (`1900–14`) → NZ Mandate (`1914–62`) → Samoa; American Samoa US Navy (`1900–51`, 1st US Census `1920`) | **Samoan Land & Titles Court** (Apia & Pago Pago *Gafa*), **LMS/Catholic/Methodist/LDS** books, `1920–1950` American Samoa US Censuses (`nara-pacific`), `digitalnz-pacific`. |
| `tonga` | Unified Kingdom of Tonga (`1845+`; British Protected State `1900–70`) | **Royal *Tohi Hohoko***, **Free Wesleyan / Methodist / Catholic / LDS** registers, **Tonga Civil Registry** (Nukuʻalofa), `ia-pacific` & `digitalnz-pacific`. |
| `aotearoa-maori` | Treaty of Waitangi (`1840`), Native/Māori Land Court (`1865+`), Māori Civil BDM (`1911/1913+`) | **Māori Land Court Minute Books (`1865+`)**, ***DigitalNZ* / *Papers Past* / *Niupepa Māori*** (`digitalnz-pacific`), **NZ BDM Printouts**, ***Te Kāhui Māngai***. |
| `fiji` | British Crown Colony (`1874–1970`); *Girmit* era (`1879–1916`) | ***Vola ni Kawa Bula* (VKB)** (*iTaukei* Lands Commission, Suva), **NLA Fiji Indian Emigration Passes** (`60,965` *Girmitiyas*), **Fiji National Archives** / **WPHC**. |
| `guam-marianas` | Spanish (`1668–1898`) → Guam US Navy (`1898–1950`, 1st Census `1920`); CNMI German (`1899–1914`) → Japanese (`1914–44`) → TTPI | **1897 Spanish Census of Guam** & `1727–1897` *Padrones* (**MARC**, Univ. of Guam), **Archdiocese of Agaña**, `1920–1950` US Censuses (`nara-pacific`). |
| `tahiti-french-polynesia` | Tahiti Protectorate (`1842–80`) → French Colony (`1880+`) | **French ANOM *État Civil*** (`1840s–1910s`), **SPAA Papeete** & ***Tomite* Land Claims (`1852–1887`)**, Picpus Catholic & LMS registers. |
| `micronesia-palau-marshalls-fsm` | Spanish (`pre-1899`) → German (`1885/99–1914`) → Japanese *Nanʻyō Chō* (`1914–44`) → US TTPI (`1947–94`) | **UH Mānoa TTPI Archives**, **NARA TTPI & Micronesian Claims Commission** (`nara-pacific`), **ABCFM Boston** mission papers (`1852+`), Japanese/German colonial rolls. |
| `melanesia-png-solomons-vanuatu` | Qld Labor Trade (`1863–1904`); New Caledonia (`1853+`); German NG / Papua; BSIP (`1893+`); New Hebrides Condominium (`1906–80`) | **QSA South Sea Islanders (`1867–1948`)** (`qsa-south-sea-islanders`), **French ANOM** (New Caledonia/Vanuatu), **PAMBU** (ANU microfilms), **NAA** & Melanesian Mission rolls. |

---

## Rate Limiting & Integrity Rules
- Cross-process file-locked `1 req/s` polite ceiling (`/tmp/pacific_islander_ratelimit.lock`) with explicit `User-Agent` header.
- Never fabricate archival catalog IDs, bypass Cloudflare/WAF/login walls, or scrape restricted Indigenous clan registries.
