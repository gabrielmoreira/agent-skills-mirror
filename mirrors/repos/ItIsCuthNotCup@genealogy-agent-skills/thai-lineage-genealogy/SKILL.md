---
name: thai-lineage-genealogy
description: Evidence-first genealogy protocol for Thai and Chinese-Thai lineages, built around Thailand's real access, naming, and calendar constraints (1913 Surname Act, 1962 Person Name Act, district amphoe/khet civil registration, tabien baan Tor Ror 14 / 14-1 / 12 house and registration history, Buddhist Era & pre-1941 April-1 / Rattanakosin Era calendar conversions, cremation memorial volumes at Wat Bowonniwet/Thammasat/National Library, Chinese-Thai sae clan decoding & Teochew Cemetery/zupu bridges, National Archives of Thailand, and Royal Gazette). Bundles a stdlib-only Python CLI for exact Thai era conversions, surname/sae pattern analysis, and district research checklists — with explicit myth & access firewalls.
---
# Thai & Chinese-Thai Lineage Genealogy

## Overview
Thai genealogy is **NOT a web-search problem — it is an access, script, and naming problem**.
20th-century civil and household records are real and detailed, but they sit inside district offices (*amphoe* in provinces, 50 *khet* offices in Bangkok) in **Thai script**, behind privacy rules that release copies only to the named person or a documented relative/authorized representative — and **hereditary surnames did not exist before 1 July 1913**.

Work backwards from a **living eligible Thai relative** in the exact **district of registration**, using **Thai script**, pairing official district extracts (`Tor Ror 14/1`, `Tor Ror 12`) with **cremation volumes (*nangsue anuson ngan sop*)** and — for Chinese-Thai lines — **clan *sae* & Chinese cemetery/genealogy (*zupu*) bridges**.

## Dependencies
- `uv` (to run `scripts/thai_genealogy_cli.py`)
- Pair with `genealogy-gps-research`.

## Quick Start
```bash
# 1. Exact Buddhist Era (B.E.) / Rattanakosin Era (R.E.) <-> Western C.E. conversion (handles pre-1941 Apr 1 shift!)
uv run scripts/thai_genealogy_cli.py convert-date \
  --era BE --year 2473 --month 2 --output /tmp/thai_date.json

# 2. Analyze Thai surname / Chinese sae structure & registration rules
uv run scripts/thai_genealogy_cli.py analyze-surname \
  --romanized "Saelim" --thai "แซ่ลิ้ม" --output /tmp/thai_surname.json

# 3. Build an actionable Thai district-office, tabien baan & cremation-volume research plan
uv run scripts/thai_genealogy_cli.py plan-district \
  --province "Nakhon Sawan" --bangkok-death --chinese-thai \
  --output /tmp/thai_plan.json
```

---

## Core Structural Constraints (Read Before Searching)
1. **Surnames begin 1 July 1913 (`VERIFIED`):** King Vajiravudh's (Rama VI) 1913 Surname Act required family names; no Thai surname line can be traced *as a surname* before 1913.
2. **Surnames are legally unique (~81% unique in sampled registries):** Under the current **Person Name Act B.E. 2505 (1962)**, new surnames cannot duplicate existing ones and are capped at 10 Thai consonants/letters (excluding vowel marks/diacritics). Exact Thai-script match on an unusual surname is a **very strong kinship clue** (with documented exceptions for pre-computer 1913–1941 duplicates and formally permitted shared use).
3. **Frequent legal given-name changes & nicknames (*chue len*):** Given names are routinely changed for luck/health at the district office; everyday nicknames bear zero resemblance to registered names; Latin romanizations are unstandardized (especially Sanskrit/Pali-rooted royal names). **Always acquire the Thai script spelling first.**
4. **Calendar Trap (The #1 Silent 1-Year Error!):**
   - Modern Buddhist Era (B.E., 1941+): `Western = B.E. - 543`
   - **Pre-1941 New Year was 1 April:** For **January, February, or March before 1941**, `Western = B.E. - 542`!
   - **Rattanakosin Era (R.E., 1889–1912):** `B.E. = R.E. + 2324` (then apply the April-1 rule!).
5. **Late Provincial Registration (`VERIFIED` US State Dept Reciprocity Schedule):** Birth certificate issuance began in Bangkok in **1917**, and birth records are **often lacking in Bangkok before WWII and in provinces up to the 1970s**. A missing 1930 provincial birth record is normal!
6. **Central BORA Database Is Private:** The Bureau of Registration Administration (`bora.dopa.go.th`, `VERIFIED` landing page) is **not** a public genealogy index. Self-service via **ThaID** covers only a Thai citizen's *own* records.

---

## Eight Verified Methods

### 1. District Civil Registration (`amphoe` / `khet`)
- **Authority:** US Department of State Thailand Reciprocity Schedule (`https://travel.state.gov/content/visas/en/fees/reciprocity-by-country/TH.html`, `VERIFIED`).
- **Documents:** Birth (*Sutibat*), Death (*Morana Bat*), Marriage (*Tabien Somros* / *Bai Samkhan Kan Somros*), Divorce (*Tabien Yah*), Adoption, ID records, and **Name Change Certificates (*Bai Plian Cheu*)**.
- **Steps:** Fix Thai-script name + event district (*amphoe/khet* where the event occurred, NOT current residence) → have an eligible relative (or POA holder with ID + house book + kinship proof) request the **full register entry**, **certified extract**, **`Tor Ror 14/1`** (house registration extract), and **`Tor Ror 12`** (registration history linking old and new names across addresses!). District offices can also issue English versions for entries in the central database.

### 2. House Registration (*Tabien Baan* — `Tor Ror 14`, `14/1`, `12`)
- **Blue Book (`Tor Ror 14`, citizens)** and **Yellow Book (`Tor Ror 13`, foreign residents)** list house master (*chao baan*), residents, 13-digit IDs, and move-in/move-out dates & destinations.
- Photograph every page of family-held books (including crossed-out superseded entries!), then request **`Tor Ror 12` / `12/2`** registration history at the district office to chain households and resolve given-name changes across 1940–1980!
- **Limit:** Proves registered residence, not biological parentage (servants, in-laws, and relatives by marriage share books).

### 3. Surname Reconstruction, BORA Checker & Royally Granted Names
- Break the Thai-script surname with a Thai reader for a **subdistrict/village (*tambon*/*amphoe*) suffix**, ancestor's given name, or Chinese clan *sae*.
- **BORA Surname Existence Checker** (`stat.bora.dopa.go.th/Wchecklname/#/CheckLname`, `DOCUMENTED`, Thai only): Checks only whether a name/sound is already taken for *new* registrations — **NOT a public directory of families!**
- **Royally Granted Names:** King Vajiravudh (Rama VI) granted ~6,000+ surnames (secondary counts vary: 6,432–6,464). The Fine Arts Dept 2020 catalogue covers **Rama VII onward** (missing Rama VI grants!). Note: a **long Thai surname is a normal artifact of the uniqueness rule**, NOT proof of nobility!

### 4. Cremation Memorial Volumes (*Nangsue Anuson Ngan Sop*)
- **The #1 substitute for parish registers + obituaries combined!** Printed from 1881 onward for funeral guests; frequently contain multi-generation biographies, photographs, birthplaces, migrations from China/provinces, maiden names, and full family-tree diagrams.
- **Where to search (`VERIFIED` via FamilySearch Thailand Cemeteries Wiki & Wikipedia):**
  1. **Ask every branch of the family first** (including distant funeral guests).
  2. **Wat Bowonniwet Vihara Collection** (Bangkok, est. 1972 — reported counts vary from 11,902 to 24,000+ volumes; cite range & source).
  3. **Thammasat University Library (Pridi Banomyong Library)** (digitized since 2015 — 6,400–7,656+ volumes online & on Internet Archive).
  4. **National Library of Thailand** (legal-deposit rare book holdings) + Chiang Mai, Chulalongkorn, Mahidol, Silpakorn, and Maejo University libraries.
- **Evidence grade:** Family-compiled memorial source (dates can be rounded, awkward marriages omitted) — corroborate links via Methods 1 & 2.

### 5. Chinese-Thai Lineages: *Sae* Decoding, Clan Associations, Cemeteries & *Zupu*
- **The ONLY common Thai route reaching centuries before 1913!** (Mostly Teochew from Chaozhou/Shantou, plus Hakka, Hainanese, Cantonese, Hokkien).
- **Steps:**
  1. Recover the exact **Chinese character** of the clan *sae* (from elders, ancestral tablets, shop signs, cremation volumes, or tombstones).
  2. Decode Thai-surname encoding: `Sae-` prefix (`Saetang`, `Saelim`), phonetic Thai match, semantic Thai/Sanskrit translation (e.g., *archa* = horse for *Ma*), or purely auspicious Pali/Sanskrit replacement (in which case only family/cemetery records preserve the *sae*).
  3. Approach dialect/clan associations in Thailand through a family introduction.
  4. Inspect Chinese tombstones (e.g., **Teochew Cemetery / Wat Don**, Sathon, Bangkok, est. 1899, ~7,000–10,000+ tombs managed by Tio Chew Assoc., Poh Teck Tung Foundation, and Hainan Dan Family Assoc. — `VERIFIED`) which carve the **exact ancestral county and village in China**!
  5. Bridge to the village **clan genealogy (*zupu* / *jiapu*)** in China or FamilySearch's Chinese genealogies catalog (note: Thai state registration forms never recorded the ancestral Chinese village).

### 6. Published Census Tables (Context Only — NOT Name-Searchable!)
- Early Thai censuses (`1909/1911`, `1919`, `1929`, `1937`, `1947`, decennial from `1960`) survive publicly **only as aggregate statistical tables** (National Statistical Office). No public name-searchable historical Thai census exists.

### 7. National Archives of Thailand (Officials, Military, Teachers & Titled Ancestors Only)
- Holds ~1M+ government files from Rama IV (1851–1868) onward (~30-year transfer rule; ~7% retention rate, `VERIFIED`). Arranged by ministry/department, NOT surname. Foreign researchers require a permission letter from the **National Research Council of Thailand (NRCT)**; branches close annually ~15–30 Dec (`DOCUMENTED`). Does **NOT** hold ordinary birth or house registers!

### 8. Royal Gazette (*Ratchakitchanubeksa*), Temples (*Wat*) / Churches & Structured Oral History
- **Royal Gazette (`ratchakitcha.soc.go.th`, `VERIFIED` via Wikipedia; browser challenge `DOCUMENTED`):** Since 1858 (online-only since 2023); Series B = royal/noble titles & decorations, Series C = company/partnership registrations. Does **NOT** list ordinary citizens' name changes!
- **Temples (*Wat*) & Churches:** *Wat* records (ordinations, cremations, ash-niche plaques) are local and unstandardized — never assume European-style parish books exist. Christian parishes keep congregation registers.
- **Structured Oral History:** Interview oldest relatives separately in Thai to capture the 3 keys the state never indexed: **nickname vs. registered Thai name**, **pre-1913 / Chinese *sae* & ancestral village**, and **exact registration district & *wat***.

---

## Critical Source-Reality & Myth Warnings
1. **FamilySearch / Maejo University Cremation Books (`VERIFIED` 1 Mar 2024 Church News):** Only a **digitization partnership announcement** (~100,000 records); **NO verified published name-searchable FamilySearch collection exists yet**, and FamilySearch has **NO Thailand civil registration collection**!
2. **Supposed "Official Directory of All Thai Family Names":** Unverified — only BORA's Thai yes/no existence checker and the Rama VII+ Fine Arts catalogue exist.
3. **Never promise online Thai vital searches:** Only self-service ThaID for a citizen's own documents exists online.
