---
name: vietnamese-filipino-indonesian-and-se-asian-genealogy
description: >-
  Evidence-first genealogy and family-reunification workflow for Vietnamese,
  Filipino, Indonesian/Malay, Hmong, Lao, Cambodian (Khmer), and Burmese/Karen/
  Shan/Rohingya lineages. Bundles a 100% Python 3.10+ stdlib-only CLI querying
  live HTTP-200 verified APIs — Dutch KB Delpher SRU (jsru.kb.nl DDD_artikel
  scoped to Dutch East Indies newspapers & familieberichten 1815–1960 with :ocr
  full-text fetch), US National Archives Catalog v3 (US Philippines 1898–1946,
  Hawaii Sakada, and 1975–1995 Indochina refugees), Internet Archive (Spanish
  Guías Oficiales, Dutch Regeringsalmanakken, French Indochina Annuaires &
  Burma/Malaya directories), and Wikidata MediaWiki API (colonial <-> modern SE
  Asian place resolution with coordinates) — paired with deterministic
  forensic decoders for the Nov 21, 1849 Filipino Clavería Decree firewall &
  Hokkien -co/-ko compounds, Vietnamese Quê quán / Tên đệm / Gia Phả &
  Hoàng↔Huỳnh/Vũ↔Võ shifts, Hmong 18-Clan (Xeem) exogamy & RPA/White/Green/
  Lao/Thai/French/US spellings, Indonesian/Javanese/Balinese/Burmese mononyms,
  Batak Marga/Tarombo, Malay bin/binti, Ejaan Lama <-> EYD, and regional
  lineage routing across all 6 Southeast Asian corridors.
---

# Vietnamese, Filipino, Indonesian & Southeast Asian Genealogy

## Overview
Southeast Asian family-history research fails when Western surname-only assumptions are applied to colonial decrees, non-hereditary mononyms, tonal romanizations, and war-displacement corridors. Success requires matching each community's **authentic naming system** to its **surviving colonial, ecclesiastical, and refugee record spine**:
1. **Philippines (Nov 21, 1849 *Clavería Decree* Firewall):** Unrelated families adopted identical Spanish religious/exempt surnames (`Dela Cruz`, `Santos`, `Reyes`, `Bautista`, `Garcia`), while pre-1850 ancestors carried completely different indigenous or saint names. Rare *Catálogo* surnames cluster by 1849 town/province, and FamilySearch's digitized Spanish Catholic parish registers (`1600s–1900s`) routinely name **all four grandparents**.
2. **Vietnam & 1975–1995 Indochina Refugees:** ~38–40% of ethnic Vietnamese share `Nguyễn`, making surname-only search futile without **ancestral village (*Quê quán*)**, **middle name (*Tên đệm*)**, and clan ***Gia Phả*** chronicles. For 1975–1995 diaspora families (Vietnamese, Hmong, Lao, Cambodian), **pull the destination-country immigration file (USCIS A-File / FOIA) FIRST** to capture boat numbers, first-asylum camps (**Pulau Bidong, Galang, Phanat Nikhom, Ban Vinai, Khao-I-Dang, Bataan PRPC, Songkhla, Hong Kong Whitehead**), and exact original hometowns.
3. **Indonesia, Malaysia & Myanmar (Mononyms, *Marga*, Honorifics & *Delpher Indies*):** Javanese, Sundanese, Balinese, and Burmese ancestors traditionally have **no hereditary surnames** (`U`, `Daw`, `Ko`, `Ma`, `Maung`, `Saw`, `Naw` in Myanmar and `Raden`/`Mas` in Java are honorifics/titles, NEVER surnames!), whereas **Batak *Marga*** clans (`Siregar`, `Nasution`, `Lubis`, `Simanjuntak`) preserve deep patrilineal ***Tarombo*** pedigrees and **KB Delpher** (`delpher-indies`) preserves 1815–1960 Dutch East Indies *familieberichten* (births, marriages, deaths) online!

> **Evidence Grading Standard:** **`VERIFIED`** = directly tested live HTTP 200 API in this skill; **`DOCUMENTED`** = authoritative archive portal requiring interactive browser access, login, FOIA/fee request, or physical/mediated ICRC outreach (never fabricate records or bypass access controls).

---

## Dependencies
- `uv` (to run the 100% Python 3.10+ stdlib-only CLI `scripts/se_asian_cli.py`)
- Pair with `thai-lineage-genealogy` (for Thailand & Chinese-Thai *sae* / *tabien baan* / cremation volumes), `indian-south-asian-genealogy` (for British India Office `IOR` overlap with pre-1937 Burma and Malaya), `dutch-flemish-benelux-genealogy` (for Netherlands civil repatriations & Suriname Javanese contract laborers), `family-reunification-and-tracing-bridge`, and `interactive-family-tree-builder`.

---

## Quick Start
```bash
# 1. Search KB Delpher Dutch East Indies Newspapers & Familieberichten (live HTTP 200 + :ocr text)
uv run scripts/se_asian_cli.py delpher-indies \
  --query "Batavia" --type familiebericht --year-min 1900 --year-max 1950 \
  --fetch-ocr 1 --limit 5 --output /tmp/delpher_indies.json

# 2. Search US National Archives Catalog v3 (Philippines 1898-1946, Hawaii Sakada, Indochina refugees)
uv run scripts/se_asian_cli.py nara-se-asia \
  --query "Manila" --scope philippines-colonial --limit 5 --output /tmp/nara_ph.json

# 3. Search Internet Archive for Colonial Almanacs, Newspapers, Filipiniana & Indochina Directories
uv run scripts/se_asian_cli.py ia-se-asia \
  --query "Batavia" --scope dutch-east-indies --limit 5 --output /tmp/ia_indies.json

# 4. Resolve historical/colonial <-> modern SE Asian places & coordinates via Wikidata
uv run scripts/se_asian_cli.py wikidata-se-asia \
  --query "Buitenzorg" --limit 3 --output /tmp/wd_buitenzorg.json

# 5. Decode Filipino, Vietnamese, Hmong, Indonesian/Malay, or Burmese/Khmer/Lao names
uv run scripts/se_asian_cli.py decode-se-asian-names \
  --surname "Dela Cruz" --group filipino --output /tmp/name_filipino.json

uv run scripts/se_asian_cli.py decode-se-asian-names \
  --surname "Xiong" --group hmong --output /tmp/name_hmong.json

uv run scripts/se_asian_cli.py decode-se-asian-names \
  --surname "Siregar" --group indonesian-malay --output /tmp/name_batak.json

uv run scripts/se_asian_cli.py decode-se-asian-names \
  --surname "U Thant" --group cambodian-lao-burmese --output /tmp/name_burmese.json

uv run scripts/se_asian_cli.py decode-se-asian-names \
  --surname "Nguyễn" --group vietnamese --output /tmp/name_vietnamese.json

# 6. Generate a deep regional research & tracing playbook across any of the 6 SE Asian corridors
uv run scripts/se_asian_cli.py route-se-asian-lineage \
  --region vietnamese-indochina-boat-people --output /tmp/route_vn.json
```

---

## Archive Coverage Matrix (`VERIFIED` vs `DOCUMENTED`)

| Archive / Portal | Region & Era | Status & Access | Primary Yield & Usage Notes |
|---|---|---|---|
| **KB Delpher SRU (`jsru.kb.nl`, `DDD_artikel`)** | Dutch East Indies / Indonesia (1815–1960) | `VERIFIED` (`delpher-indies` CLI HTTP 200) | Searches *Bataviaasch Nieuwsblad*, *Java-Bode*, *Soerabaijasch Handelsblad*, *De Locomotief*, *Sumatra Post* & *familieberichten* (birth, wedding, death notices). Fetches full `:ocr` text! Uses `date >= YYYY AND date <= YYYY`. |
| **US National Archives Catalog v3 (`catalog.archives.gov`)** | US Philippines (1898–1946), Hawaii *Sakada*, 1975–1995 Indochina Refugees | `VERIFIED` (`nara-se-asia` CLI HTTP 200) | Covers RG 350 (Bureau of Insular Affairs), RG 395/407 (Philippines military/scouts), RG 85 (INS/Hawaii arrivals), RG 59 (State Dept evacuation/ODP), and RG 472 (Vietnam). |
| **Internet Archive (`archive.org`)** | Pan-SE Asia colonial & refugee publications | `VERIFIED` (`ia-se-asia` CLI HTTP 200) | Spanish *Guías Oficiales de Filipinas*, Dutch *Regeringsalmanakken*, French *Annuaires généraux de l'Indochine*, *Burma Gazette*, *Straits Directories*, and Hmong/refugee histories. |
| **Wikidata MediaWiki API (`wikidata.org`)** | Historical ↔ modern SE Asian places | `VERIFIED` (`wikidata-se-asia` CLI HTTP 200) | Resolves `Batavia/Jakarta`, `Buitenzorg/Bogor`, `Saigon/Ho Chi Minh City`, `Rangoon/Yangon`, `Intramuros/Manila`, `Phnom Penh`, `Vientiane`, `Luang Prabang` with P625 coordinates & multilingual names. |
| **FamilySearch Philippines Catholic Parish Registers** | Philippines (1600s–1980s) | `DOCUMENTED` (Browser / free FamilySearch login) | Massive digitized *bautismos*, *matrimonios*, *defunciones* in Spanish — marriages routinely list **all 4 grandparents**, crucial for surviving the 1849 Clavería surname shift & 1945 Manila losses. |
| **Philippine Statistics Authority (PSA) & National Archives of the Philippines (NAP)** | Philippines (18th c.–present) | `DOCUMENTED` (PSA request / Manila archive) | PSA holds 1930s+ civil registry & late registrations; NAP holds *Vecindarios*, *Padrones*, *Protocolos* & Chinese *Sangley* registers. |
| **French ANOM (*Archives nationales d'outre-mer*)** | Vietnam, Cambodia & Laos (1862–1954) | `DOCUMENTED` (Browser portal) | Colonial *État Civil* for French citizens, Eurasian families, civil servants, soldiers & urban concessions (*Saïgon*, *Hanoï*, *Tourane*, *Phnom-Penh*, *Vientiane*). |
| **USCIS FOIA / Genealogy A-Files & UNHCR / ICRC** | Vietnam, Cambodia, Laos, Hmong, Karen/Shan/Rohingya (1975–present) | `DOCUMENTED` (FOIA / mediated humanitarian tracing) | **First step for 1975–1995 refugee lines:** A-Files preserve UNHCR camp cards, boat IDs, ODP applications & exact home villages. Use ICRC Restoring Family Links for living conflict separations. |
| **Roosje Roos (IGV) & *Nationaal Archief* Internment Cards** | Dutch East Indies (1828–1949; WWII 1942–45) | `DOCUMENTED` (Web portals) | *Roosje Roos* indexes Indies civil registry & *Regeeringsalmanak* vital notices; *Nationaal Archief* / Dutch Red Cross hold 1942–45 Japanese *Indische interneringskaarten* and KNIL *stamboeken*. |

---

## Regional Playbooks & Mandatory Naming Firewalls

### 1. Philippines: Nov 21, 1849 *Clavería Decree* & Hawaii *Sakada* Bridge
- **The 1849 *Clavería Decree* (*Catálogo Alfabético de Apellidos*) Firewall:**
  - Governor-General Narciso Clavería ordered standardized hereditary surnames distributed town-by-town from a ~61,000-entry catalog for tax and civil tracking.
  - **Ultra-common religious/exempt surnames (`Dela Cruz`, `Santos`, `Reyes`, `Bautista`, `Garcia`, `Mendoza`, `Ramos`, `Aquino`, `Villanueva`, `Torres`, `Flores`, `Rivera`, `Gonzales`, `Castillo`, `Lopez`) are NON-MONOPHYLETIC:** unrelated indigenous families across the archipelago adopted them, and **a Spanish surname does NOT prove Spanish ancestry**.
  - **Geographic Pinpoint Bonus:** Colonial governors assigned contiguous alphabetical sections of the *Catálogo* to specific municipalities (e.g., clustered initial letters in Albay, Bohol, Ilocos, or Cavite). Unusual *Catálogo* surnames can point straight back to a single 1849 town!
  - **Pre-1850 Surname Break:** When tracing parish records backward across **1849–1852**, expect the ancestor's surname to vanish into single saint names or indigenous Tagalog/Visayan/Ilocano names; verify kinship via **sponsors (*padrinos*), parents, and all four grandparents** on marriage acts.
- **Filipino-Chinese (*Mestizo de Sangley*):** Hokkien `-co` / `-ko` compounds (`Cojuangco`, `Yuchengco`, `Tanco`, `Ongpin`, `Licauco`) blend a Chinese personal/courtesy name with the Hokkien honorific *ko* (older brother/sir). Search *Gremio de Mestizos* parish books alongside NAP *Sangley* tax rolls.
- **Hawaii *Sakada* & US Colonial Era (1898–1946):** For 1906–1946 laborers (heavily Ilocano & Visayan), pull **HSPA plantation cards**, Honolulu passenger manifests (NARA RG 85), and US Bureau of Insular Affairs files (`nara-se-asia --scope hawaii-sakada` / `philippines-colonial`) for the exact Philippine *barrio*, municipality, and province.

### 2. Vietnam: *Quê quán*, *Tên đệm*, *Gia Phả* & 1975–1995 Refugee Camps
- **Why Surname-Only Search Fails:** ~38–40% of Vietnamese share `Nguyễn`, and the top ~12 surnames (`Nguyễn`, `Trần`, `Lê`, `Phạm`, `Hoàng`/`Huỳnh`, `Phan`, `Vũ`/`Võ`, `Đặng`, `Bùi`, `Đỗ`, `Hồ`, `Ngô`) cover the vast majority of the population. Always lock **all three anchors**:
  1. **Exact *Quê quán*** (ancestral village: *Thôn/Làng*, *Xã*, *Huyện*, *Tỉnh*).
  2. **Middle name (*Tên đệm*) & full *Quốc ngữ* diacritics:** Note `Thị` (female marker) vs `Văn` (male marker) vs patrilineal clan/generation middle names (`Đình`, `Công`, `Hữu`, `Ngọc`, `Quang`, `Minh`).
  3. **Dialect/Taboo Equivalents:** **`Hoàng` ↔ `Huỳnh`** (southern Nguyễn-lord naming taboo *kỵ húy*) and **`Vũ` ↔ `Võ`** (Northern vs Central/Southern pronunciation of the same character 武) — always search both!
- **1975–1995 Boat People, ODP & Amerasians:** Start with the **USCIS A-File (FOIA / Genealogy)** or destination-country immigration file before searching overseas. It preserves boat numbers, **Orderly Departure Program (ODP)** dossiers, and camp files from **Pulau Bidong** (Malaysia), **Galang** (Indonesia), **Phanat Nikhom** (Thailand), **Bataan PRPC** (Philippines), **Songkhla**, and **Hong Kong Whitehead / Kai Tak**.

### 3. Hmong & Lao Highlanders: 18 *Xeem* Clans, Exogamy & *Ban Vinai*
- **All 18 Traditional Hmong Clans (*Xeem*):** `Vang/Vaaj`, `Xiong/Xyooj`, `Yang/Yaaj`, `Lee/Lis/Ly`, `Her/Hawj/Heu`, `Moua/Muas`, `Vue/Vwj`, `Thao/Thoj`, `Khang/Khaab`, `Lor/Lauj/Lo`, `Cha/Tsab/Chang`, `Chue/Tswb`, `Fang/Faj`, `Hang/Haam`, `Kong/Koo`, `Kue/Kwm`, `Pha/Phab`, `Cheng/Tsheej`.
- **Three Non-Negotiable Hmong Rules:**
  1. **Strict Clan Exogamy (*Txwv sib yuav koom xeem*):** Spouses are never from the same *xeem*; if a US marriage record shows two people with the same clan surname, check whether the wife adopted her husband's surname on US civil paperwork while keeping her natal *xeem* in Hmong ritual/camp records!
  2. **RPA Final Letters Are Tones, Not Consonants:** Final `-b, -j, -v, -s, -g, -m, -d` in RPA mark pitch contour (`Xyooj` = `Xiong`, `Vaaj` = `Vang`, `Muas` = `Moua`). Run `decode-se-asian-names --group hmong` to generate White Hmong, Green/Mong Leng, Lao, Thai, French, and US spellings.
  3. **Camp & Oral Preservation:** Target **Ban Vinai, Chiang Kham, Nong Khai, Phanat Nikhom, Wat Tham Krabok** camp records via USCIS A-Files/VolAg dossiers, and record elder **Qeej / Txiv Xaiv** funeral chants, which recite village-by-village migration routes back into Laos and China.
- **Lao:** Fixed surnames were only mandated by the **1943 French/Lao Royal Ordinance** (reaching rural highland areas in the 1950s–1960s); `Chao`, `Thao`, and `Nang` are royal/gender prefixes, not hereditary surnames.

### 4. Cambodia (Khmer): 1910 Decree, *Khao-I-Dang* & 1975–1979 Recovery
- Fixed surnames were mandated in **1910** under French protectorate rule (many families adopted the father's or grandfather's personal name). Traditional Khmer order is **Surname + Given Name**.
- Because the **1975–1979 Khmer Rouge regime** destroyed civil registries and forced alias/survival identities, combine **USCIS A-Files / Khao-I-Dang / Site 2 / Bataan PRPC** camp dossiers with **Documentation Center of Cambodia (DC-Cam)** archives, surviving Buddhist *wat* records, French ANOM (*Cambodge*), and separate living-elder interviews.

### 5. Indonesia (Dutch East Indies), Malaysia & Singapore
- **Mononyms vs Patronymics vs *Marga*:**
  - **Javanese, Sundanese, Madurese & Balinese:** Traditionally use **mononyms** (no hereditary surname!). Watch for artificial Western form duplicates (`Sukarno Sukarno`, `FNU/LNU`), Javanese titles (`Raden`, `Mas`, `Ki`, `Kyai` — NOT surnames!), and Balinese birth-order/caste prefixes (`Wayan/Putu/Gede` 1st, `Made/Kadek/Nengah` 2nd, `Nyoman/Komang` 3rd, `Ketut` 4th; `Ida Bagus`, `Anak Agung`, `I Gusti`, `I`/`Ni`).
  - **Malay & Muslim Lines:** `bin` (son of) / `binti` (`bte`, daughter of) shifts every generation; `Haji`/`Hajah` is a pilgrimage honorific, not a surname.
  - **Batak *Marga* Clans (`Siregar`, `Nasution`, `Lubis`, `Harahap`, `Simanjuntak`, `Hutabarat`, `Siahaan`, `Panjaitan`, `Sitompul`, `Tampubolon`):** True hereditary patrilineal clans with strict exogamy and deep ***Tarombo*** genealogies! (Manado/Minahasa and Maluku/Ambon Christian *fam* names are also hereditary.)
  - ***Tionghoa* 1966 Assimilation:** Post-1966 Indonesian-Chinese surnames (`Salim` < `Lim`, `Widjaja` < `Oei`, `Tanoto` < `Tan`, `Soeryadjaya` < `Tjia`) mask Hokkien clans under Cabinet Presidium Decision 127/U/Kep/12/1966.
  - ***Ejaan Lama* (`oe`/`dj`/`tj`/`j`) Spelling Trap:** Always search Delpher and *Roosje Roos* using Dutch-era orthography (`Soekarno`, `Soerabaja`, `Bandoeng`, `Djokjakarta`, `Tjandra`).
- **Colonial & WWII Internment Spine:** Query live `delpher-indies` (`--type familiebericht --fetch-ocr 2`) and `ia-se-asia --scope dutch-east-indies` (*Regeringsalmanakken*), then check ***Roosje Roos* (IGV)** for 1828–1949 civil indexes and **Nationaal Archief / Dutch Red Cross 1942–1945 *Indische* Japanese internment cards** and KNIL *stamboeken*.

### 6. Myanmar (Burma), Karen, Shan & Rohingya
- **Burmese Honorifics Firewall:** `U`, `Daw`, `Ko`, `Ma`, `Maung`, `Bo`, `Saya`, `Saw`/`Naw` (Karen), `Nang`/`Sai` (Shan), `Salai`/`Mai` (Chin) are age/gender/status honorifics — **Myanmar has NO traditional hereditary surnames!** Never file `U Thant` under surname `Thant` as a multi-generation family name.
- **Colonial vs Humanitarian Tracing:** Pre-1948 colonial/Anglo-Burmese/Indian-Burmese lines sit in British Library **India Office / Burma Office (`IOR/M`)**, **UK TNA (`CO`, `WO`)**, **FIBIS**, and Internet Archive *Burma Gazette* (`ia-se-asia --scope burma-malaya`). For **Karen, Shan, and Rohingya** separations (Mae La, Tham Hin, Cox's Bazar), pull destination UNHCR/USCIS files and route living tracing confidentially via **ICRC Restoring Family Links** with **zero public PII or camp-ID exposure**.

---

## Rate Limiting & Common Mistakes
- `scripts/se_asian_cli.py` enforces a cross-process `fcntl` `1 req/s` lock (`/tmp/se_asian_ratelimit.lock`) with exponential backoff on HTTP 429/5xx.
1. **Passing `date within` to Delpher SRU:** Returns `0` hits — `delpher-indies` uses `date >= YYYY AND date <= YYYY`.
2. **Treating a Filipino Spanish surname as Spanish ancestry or proof of kinship:** Always run `decode-se-asian-names --group filipino` against the Nov 21, 1849 *Clavería* firewall.
3. **Indexing Burmese `U`/`Daw`/`Maung` or Javanese `Raden`/Balinese `Wayan` as surnames:** Strip honorifics and birth-order prefixes first.
4. **Assuming Vietnamese `Hoàng`/`Huỳnh` or `Vũ`/`Võ` are unrelated clans:** Search both regional variants plus ancestral *Quê quán* and *Tên đệm*.
5. **Overlooking Hmong clan exogamy:** A married Hmong woman's natal *xeem* differs from her husband's surname on Western civil records.
