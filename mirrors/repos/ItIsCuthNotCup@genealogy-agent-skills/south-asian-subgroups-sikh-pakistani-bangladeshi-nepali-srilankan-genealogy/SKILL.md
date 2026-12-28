---
name: south-asian-subgroups-sikh-pakistani-bangladeshi-nepali-srilankan-genealogy
description: >-
  Evidence-first genealogy companion to indian-south-asian-genealogy covering
  deep South Asian subgroups and diaspora corridors that British-India-Office-only
  guides miss: Sikh & Punjabi (Singh/Kaur + Gotra + Pind + 1947 West-to-East
  Punjab Chak resettlements & Angel Island/Bellingham/Stockton/Thind US files),
  Pakistani & Azad Kashmiri (Biraderi/Zaat, Mangla Dam Mirpur->UK bridge & 1947
  Muhajir RL-2), Bangladeshi & Bengali (Sylheti Lascar BT 350/BT 364 maritime
  bridge, pre-1947 Assam & Baris), Sri Lankan (Sinhalese Ge/Vasagama house
  names, Tamil patronymic initials & Dutch/Portuguese Burghers via VOC Thombos
  and KB Delpher), Nepali & Tibetan (Thar/Gotra, 1947 Gurkha split, Bikram Sambat
  & CTA Green Book), Parsi/Zoroastrian (-walla suffixes, Parsi Prakash & Atash
  Behram), Goan/Mangalorean Catholic (Portuguese baptismal surnames + Comunidade
  clans), and Gujarati East African (Patel/Lohana/Khoja/Bohra & 1972 Ugandan
  Asian expulsion). Bundles a 100% stdlib Python 3.10+ CLI with live UK Gazette,
  NARA Catalog v3, Dutch KB Delpher SRU & Internet Archive APIs plus multi-calendar
  conversion (Vikrami, Saka, Nanakshahi, Bangabda, Hijri, Gregorian).
---

# South Asian Subgroups & Diaspora Genealogy (Sikh, Pakistani, Bangladeshi, Nepali, Tibetan, Sri Lankan, Parsi, Goan & East African)

## Overview

British India Office ecclesiastical returns (`IOR/N`) cover primarily European and Anglo-Indian Christians — leaving out the vast majority of **Sikh, Pakistani/Kashmiri Muslim, Bangladeshi/Sylheti, Sri Lankan (Sinhalese, Tamil, Burgher), Nepali/Gurkha, Tibetan, Parsi/Zoroastrian, Goan/Mangalorean Catholic, and East African Gujarati** families.

Each subgroup operates under distinct naming rules, calendars, colonial record silos, and 20th-century displacement corridors (1947 Punjab/Bengal/Assam Partition, 1959 Tibetan exile, 1961–66 Mirpur Mangla Dam displacement, 1971 Bangladesh Liberation War, and 1972 Idi Amin 90-day Ugandan Asian expulsion). Success requires pairing the exact **subgroup anchor key** (*Pind*, *Chak*, *Biraderi*, *Bari*, *Ge/Vasagama*, *Thar*, *Comunidade*, *Gam*, or *Khang-ming*) with the right archive layer.

> **Companion Skill:** Use [`indian-south-asian-genealogy`](../indian-south-asian-genealogy/SKILL.md) for general FIBIS searches, `IOR/N` returns, *Panda Bahi* pilgrimage ledgers, and Fiji/Suriname indenture passes, and pair with `genealogy-gps-research` and `evidence-citation-and-gps-proof-writer`.

---

## Dependencies

- `uv` (to run `scripts/south_asian_subgroups_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, protected by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/south_asian_subgroups_ratelimit.lock`).

---

## Quick Start (`uv run`)

```bash
# 1. Live Official UK Gazettes (Gurkha regiments, Sikh/Indian Army, Ceylon, East African Asians, naturalisations)
uv run scripts/south_asian_subgroups_cli.py uk-gazette-south-asia \
  --query "Gurkha" --scope gurkha --limit 5 --output /tmp/gaz_gurkha.json

# 2. Live NARA Catalog v3 (Angel Island, Stockton/Yuba City, Bellingham, Thind 1923, Bengali Lascars)
uv run scripts/south_asian_subgroups_cli.py nara-south-asian-pacific \
  --query "Bhagat Singh Thind" --scope thind-naturalization --limit 5 --output /tmp/nara_thind.json

# 3. Live Dutch KB Delpher SRU (Dutch Ceylon Burgher, VOC Colombo/Galle/Jaffna & Cochin/Malabar)
uv run scripts/south_asian_subgroups_cli.py delpher-ceylon-malabar \
  --query "Anthonisz" --region ceylon-sri-lanka --year-min 1800 --year-max 1920 \
  --limit 5 --output /tmp/delpher_ceylon.json

# 4. Live Internet Archive (Parsi Prakash, Punjab District Gazetteers, Ceylon Thombos, Gurkhas, Goan, Partition)
uv run scripts/south_asian_subgroups_cli.py ia-south-asian-subgroups \
  --query "Parsi Prakash" --collection-scope parsi-prakash --limit 5 --output /tmp/ia_parsi.json

# 5. Deterministic South Asian calendar converter (exact spring-new-year split windows!)
uv run scripts/south_asian_subgroups_cli.py convert-south-asian-calendars \
  --from vikrami --year 1980 --month 11 --output /tmp/cal_vs1980.json

uv run scripts/south_asian_subgroups_cli.py convert-south-asian-calendars \
  --from nanakshahi --year 555 --output /tmp/cal_ns555.json

# 6. Deterministic subgroup naming, clan/gotra/biraderi/ge/thar decoder
uv run scripts/south_asian_subgroups_cli.py decode-subgroup-names \
  --name "Harbans Singh Sandhu" --subgroup sikh-punjabi --output /tmp/dec_sandhu.json

# 7. Deep archival & diaspora routing across all 8 subgroups
uv run scripts/south_asian_subgroups_cli.py route-subgroup \
  --subgroup sri-lankan-thombos-burgher --output /tmp/route_srilanka.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Archive | Coverage | Status | Verified Behavior & Practical Notes |
|---|---|---|---|
| `uk-gazette-south-asia` (`thegazette.co.uk/all-notices/notice/data.json`) | **Official UK Gazettes** (London, Edinburgh, Belfast `1665–present`) — Gurkha regiments, Indian Army / Sikh / Punjabi / Ceylon / East African Asian colonial notices & UK naturalisations | `VERIFIED` | Live HTTP 200 JSON API (no key). Supports `--scope`, `--edition`, `--start-year`/`--end-year`, and `--awards-only`. Historical pre-1950 notices often carry `category=null`. |
| `nara-south-asian-pacific` (`catalog.archives.gov/proxy/v3/records/search`) | **US NARA Catalog v3** — Angel Island CA (`RG 85`), Stockton/Yuba City Punjabi settlers, Bellingham WA 1907 corridor, *United States v. Bhagat Singh Thind* (`1923`, `RG 21`/`RG 60`), Bengali *Lascar* crews (`RG 36`/`RG 85`) | `VERIFIED` | Live HTTP 200 JSON API (no key). Pre-1946 US records routinely mislabeled Sikhs, Muslims, and Bengalis as `"Hindu"` or `"East Indian"`. |
| `delpher-ceylon-malabar` (`jsru.kb.nl/sru/sru`, `DDD_artikel`) | **Dutch KB Delpher SRU** — Dutch Ceylon (*Colombo, Galle, Jaffna*), Burgher *familieberichten*, VOC shipping & Cochin/Malabar notices | `VERIFIED` | Live HTTP 200 XML SRU API (no key). Uses CQL `date >= YYYY AND date <= YYYY`; pass `--fetch-ocr N` to pull `:ocr` full-text excerpts. |
| `ia-south-asian-subgroups` (`archive.org/advancedsearch.php`) | **Internet Archive** — *Parsi Prakash*, Punjab District Gazetteers, *Castes and Tribes*, *Dutch Burgher Union Journal*, Ceylon *Thombos*, Gurkha histories, Goan studies & 1947 Partition reports | `VERIFIED` | Live HTTP 200 JSON API (no key). Returns item identifiers and direct `_djvu.txt` OCR URLs. |
| **British Library India Office (`indiafamily.bl.uk`)** | Old BL India Office Family History card index | `DOCUMENTED` (OUTAGE) | **Unavailable** following the October 2023 British Library cyber attack; use **FIBIS**, **TNA Discovery**, and rebuilt `searcharchives.bl.uk` instead. |
| **Punjab *Patwari* *Shajra Nasab* & *Jamabandi*** | Indian & Pakistani Punjab village land pedigrees (`Urdu Nastaliq` / `Gurmukhi`) & mutation registers | `DOCUMENTED` | Held offline at Tehsil Record Rooms (*Muhafiz Khana*); FamilySearch's `Moga Land Ownership Pedigrees (1887–1958)` covers Moga/part of Ferozepur only. |
| **Pakistan NADRA & Union Councils / RL-2** | NADRA Family Registration Certificates (FRC), post-1961 *Nikah Namas*, and 1947 *RL-2* refugee land registers | `DOCUMENTED` | Restricted/local civil & Board of Revenue offices (FRCs are privacy-restricted to applicants/family). |
| **UK TNA `BT 350` / `BT 364` *Lascar* Rolls** | 1920s–50s Sylheti, Chittagong & Indian merchant seamen discharge pouches & crew lists | `DOCUMENTED` | Physical/cataloged records at The National Archives (Kew) — pair with Kew Discovery & `HO` naturalisations. |
| **UK TNA `FCO` / `HO` 1972 Ugandan Asian Files** | Idi Amin Aug–Nov 1972 expulsion airlift, Uganda Resettlement Board (`HO 289`) & `FCO 31` / `HO 394` files | `DOCUMENTED` | Held at UK TNA Kew (subject to 30/100-year privacy rules on living persons). |
| **Sri Lanka National Archives *Thombos*** | 18th-century Dutch VOC *Hoofd-thombos* & *Land-thombos* (Colombo, Galle, Matara, Jaffna) + 1867+ Civil Registry | `DOCUMENTED` | Colombo archives & Nationaal Archief (The Hague, VOC `1.04.02`), paired with *Dutch Burgher Union* journals. |
| **Goa Directorate of Archives & Goa Archdiocese** | Portuguese *Assentos de Baptismo / Casamento / Óbito*, *Comunidade* (*Gaunkari*) records & *Passaportes* | `DOCUMENTED` | Panaji Archives, Goa Archdiocese parishes, and FamilySearch microfilms (`1724–1996`). |
| **CTA Dharamsala Green Book & Gurkha Museum / UK MoD** | Post-1959 Tibetan *Rangzen Lagdeb* + Indian FRRO RC; 1947 split Gurkha regiment service files | `DOCUMENTED` | Custodial/next-of-kin-restricted records in Dharamsala, Winchester (2nd/6th/7th/10th GR), and Indian Army record offices. |

---

## South Asian Calendars & Spring New-Year Split Windows (`convert-south-asian-calendars`)

Most South Asian genealogy off-by-one-year errors occur because local calendars start in **March or April** (not January 1) or drift by lunar months:

1. **Vikrami Samvat (`VS ≈ CE + 57`)**:
   - **North Indian *Chaitradi* (Lunar):** Starts *Chaitra Shukla 1* (mid-March to mid-April). **Jan–Mar/Apr** uses `CE = VS - 56`; **Mar/Apr–Dec** uses `CE = VS - 57`.
   - **Nepali & Punjabi Solar *Bikram Sambat*:** Starts *1 Baisakh* (`~April 13/14`). Months 1–8 (*Baisakh–Mangsir*) fall in `BS - 57`; *Poush* spans Dec/Jan; months 10–12 (*Magh–Chaitra*) fall in `BS - 56`.
   - **Gujarati / Western *Kartikadi*:** Starts *Kartika Shukla 1* (**Oct/Nov**), six months later — Nov/Dec dates are already `VS + 1` relative to Chaitradi!
2. **Indian National Saka (`CE - 78`)**: Fixed solar calendar starting **1 Chaitra = March 22** (or **March 21** in Gregorian leap years). Jan 1–Mar 20/21 is `CE - 79`.
3. **Nanakshahi Sikh Calendar (Epoch `1469 CE`)**: 2003 SGPC solar calendar starts **1 Chet = March 14** (`NS = CE - 1468` from Mar 14–Dec 31; `NS = CE - 1469` from Jan 1–Mar 13). Note pre-2003 and post-2010 Bikrami-linked SGPC variants can shift *Sangrand* by ±1–2 days.
4. **Bengali *Bangabda* (`CE - 593`)**: Starts **Pohela Boishakh = April 14** (Bangladesh Bangla Academy) or **April 14/15** (West Bengal *Panjika*). Jan 1–Apr 13/14 is `CE - 594`.
5. **Islamic Lunar Hijri (*Qamari*)**: 354/355-day lunar year drifting ~11 days earlier every Gregorian year (expect ±1–2 day local *Hilal* sighting variation vs. tabular arithmetic).

---

## Naming Firewalls Across the Eight Subgroups (`decode-subgroup-names`)

1. **Sikh & Punjabi (`Singh` / `Kaur` + *Gotra* + *Pind*):**
   - `Singh` and `Kaur` are shared religious identifiers, **NOT** hereditary surnames. Real linkage requires **Ancestral Village (*Pind*) + Tehsil/Pre-1947 District + *Gotra*** (`Gill`, `Sandhu`, `Dhillon`, `Sidhu`, `Grewal`, `Brar`, `Virk`, `Bains`, `Randhawa`, `Bhatti`, `Bajwa`, `Ahluwalia`, `Arora`, `Khatri`, `Ramgarhia`, `Thind`).
   - **1947 *Chak* Canal Colony Trap:** Families displaced from West Punjab *Chaks* (Lyallpur/Faisalabad, Montgomery/Sahiwal, Sargodha, Sheikhupura) had typically migrated there in the 1890s–1920s from older East/Central Punjab districts (Amritsar, Jullundur, Ludhiana, Hoshiarpur, Gurdaspur, Sialkot).
   - **Early US Immigration Trap:** Pre-1946 US INS (`RG 85` Angel Island, Bellingham, Stockton/Yuba City) and Census records classified Sikh, Muslim, and Bengali arrivals as `"Hindu"`.
2. **Pakistani & Azad Kashmiri (*Biraderi* / *Zaat* & Mirpur → UK Bridge):**
   - `Chaudhry`, `Malik`, `Raja`, `Mirza`, `Syed`, `Qureshi`, `Butt`, `Dar`, `Lone`, `Sheikh`, `Awan`, `Rajput`, `Arain`, `Jatt`, `Gakhar`, `Niazi`, `Afridi`, `Yusufzai` are shared titles or *biraderis* — never assume kinship without matching *Mauza* + Tehsil + *Biraderi*.
   - **Mirpur → UK Corridor:** The **1961–66 Mangla Dam Displacement** flooded hundreds of Mirpur (Azad Kashmir) villages and propelled migration to Bradford, Birmingham, Luton, and Rochdale.
   - **Muhajir Corridor:** Trace Karachi/Hyderabad Sindh Muhajir families back via **1947–58 `RL-2` Rehabilitation Land Registers** to origin cities in UP, Bihar, Delhi, or Hyderabad Deccan.
3. **Bangladeshi & Bengali (Sylheti *Lascar* Maritime Bridge & *Baris*):**
   - Shared titles (`Chowdhury`, `Miah`, `Uddin`, `Haque`, `Rahman`, `Ahmed`, `Begum`, `Talukder`, `Bhuiyan`) and anglicized Hindu surnames (`Bandyopadhyay→Banerjee`, `Chattopadhyay→Chatterjee`, `Mukhopadhyay→Mukherjee`, `Gangopadhyay→Ganguly`, `Basu→Bose`) require anchoring to the ancestral ***Bari*** (homestead), *Gram*, *Union*, and *Upazila/Zila*.
   - **Assam Split:** Pre-1947 **Sylhet** sat inside **Assam Province** (moving to East Bengal via the July 1947 Sylhet Referendum).
   - **Maritime Bridge:** 1920s–50s Sylheti/Chittagong seamen sit in **UK TNA `BT 350` / `BT 364` *Lascar* rolls** and US `RG 36`/`RG 85` (*Bengali Harlem*).
4. **Sri Lankan (*Ge* / *Vasagama*, Tamil Patronymics & Dutch Burghers):**
   - **Sinhalese:** Hereditary ***Ge* (house) names** precede the given name in official deeds and parish registers; coastal Sinhalese also carry Portuguese baptismal names (`Perera`, `Fernando`, `De Silva`).
   - **Sri Lankan Tamils:** Traditional naming uses **father's initial + given name** with **no hereditary surname** (`K. Sivakumar` → son `S. Rajendran`).
   - **Dutch & Portuguese Burghers:** (`Van Dort`, `Anthonisz`, `Loos`, `Foenander`, `De Zilwa`, `Jansz`, `Speldewinde`, `De Silva`, `Fernando`, `Perera`) — trace via **Dutch Burgher Union Journal**, **VOC *Thombos***, and live **`delpher-ceylon-malabar`**.
5. **Parsi & Irani Zoroastrian:**
   - Occupational/place `-walla/-wala` surnames (`Daruwala`, `Palkhivala`, `Contractor`, `Mistry`, `Doctor`, `Engineer`) and early patronymic `-ji` names (`Framji`, `Hormusji`, `Rustomji`) trace through ***Parsi Prakash*** (`ia-south-asian-subgroups`), Mumbai/Navsari/Surat/Udvada *Atash Behram* registers, and Yazd/Kerman Irani roots.
6. **Goan & Mangalorean Catholic:**
   - 16th–17th c. Portuguese baptismal surnames (`D'Souza`, `Fernandes`, `Rodrigues`, `Pereira`, `Lobo`, `D'Costa`, `Pinto`) are shared across unrelated clans — require exact Goan ***Aldeia*** (village) + ***Comunidade* / *Gaunkari* (*Vangodd*)** + Catholic parish (*Igreja*), and check Bombay/Karachi/East Africa diaspora parishes.
7. **Nepali / Gurkha & Tibetan:**
   - **Nepali:** *Thar* / *Gotra* (`Gurung`, `Magar`, `Pun`, `Thapa`, `Rai`, `Limbu`, `Tamang`, `Sherpa`, `Shrestha`, `Adhikari`) + Bikram Sambat dates + Army Number + post-1947 Regiment split (2nd/6th/7th/10th GR → British Army; 1st/3rd/4th/5th/8th/9th/11th GR → Indian Army).
   - **Tibetan:** **No hereditary surnames!** Two-part personal names (`Tenzin Dorje`, `Pema Dolma`) must be paired with **region (*Cholka-sum*: U-Tsang, Kham, Amdo), monastery, house name (*Khang-ming*), and post-1959 Indian RC / CTA Green Book**.
8. **Gujarati & Punjabi East African (`1972` Ugandan Asian Expulsion):**
   - Trace Charotar/Kheda Patidar (*Gam*/*Gol*), Kutch/Kathiawar Lohana (`Thakkar`, `Madhvani`), Ismaili Khoja (`Kassam`, `Jaffer`, `Lalji`, `Virani`), Bohra, and Sikh Ramgarhia *Fundi* lines from Gujarat/Punjab → Uganda Railway (`1896–1901`) / Zanzibar / Kenya / Tanganyika → **Aug–Nov 1972 Idi Amin Expulsion** (`UK TNA FCO 31`, `HO 289` Uganda Resettlement Board, `uk-gazette-south-asia`).

---

## Eight Subgroup Playbooks (`route-subgroup`)

Run `uv run scripts/south_asian_subgroups_cli.py route-subgroup --subgroup <slug>` for full live CLI commands, archive access notes, and traps:

| `--subgroup` Slug | Primary Corridor & Key Archives |
|---|---|
| `sikh-punjabi-partition` | *Pind* + *Gotra* + *Jamabandi*/*Shajra Nasab* + 1947 West→East Punjab *Chak* claims + NARA Angel Island / Stockton / Bellingham / *Thind* (`RG 85`/`21`) |
| `pakistani-kashmiri-muhajir` | *Biraderi* + *Muhafiz Khana* + `RL-2` 1947 Muhajir register + 1961–66 Mirpur Mangla Dam → UK + NADRA/Union Council (*Documented*) |
| `bangladeshi-sylheti-lascar` | *Bari* + CS/RS *Khatian* + pre-1947 Assam/Sylhet + UK TNA `BT 350`/`BT 364` *Lascar* rolls + NARA *Bengali Harlem* (`RG 36`/`85`) |
| `sri-lankan-thombos-burgher` | Sinhalese *Ge*/*Vasagama* + Tamil patronymic initials + Sri Lanka National Archives VOC *Thombos* + DBU Journal + KB Delpher SRU |
| `nepali-gurkha-tibetan` | Nepali *Thar* + Bikram Sambat + 1947 Gurkha split (UK Gazette / Gurkha Museum / MoD) + Tibetan *Cholka-sum* / *Khang-ming* / CTA Green Book |
| `parsi-zoroastrian` | *Parsi Prakash* (IA) + Navsari/Surat/Udvada/Mumbai *Atash Behram* & BPP + Yazd/Kerman Irani + Gujarati *Kartikadi* VS |
| `goan-mangalorean-catholic` | Goan *Aldeia* + *Comunidade* (*Gaunkari*) + Panaji Archives & Goa Archdiocese Portuguese *Assentos* + Mangalorean & East African parishes |
| `gujarati-east-african-1972` | Gujarat *Gam* + *Lohana*/*Khoja*/*Patidar*/*Ramgarhia* + Kenya/Uganda/Zanzibar + 1972 Uganda Resettlement Board (`UK TNA FCO 31`/`HO 289`) |

---

## Rate Limiting & Privacy Safeguards

- Cross-process `fcntl` `1 req/s` polite ceiling (`/tmp/south_asian_subgroups_ratelimit.lock`) with explicit `User-Agent`.
- Strictly protect living individuals in post-1947 Partition, 1971 Liberation War, 1972 Ugandan Asian expulsion, NADRA FRC, and CTA Green Book records; never fabricate archival identifiers or bypass login/WAF walls.
