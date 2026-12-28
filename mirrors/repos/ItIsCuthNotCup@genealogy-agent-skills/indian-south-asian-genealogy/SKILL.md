---
name: indian-south-asian-genealogy
description: Evidence-first genealogy protocol for families with roots in the Indian subcontinent (India, Pakistan, Bangladesh) and the indentured diaspora (Fiji, Suriname, Mauritius, Trinidad, Guyana, Natal). Bundles a live stdlib CLI querying FIBIS (2M+ British India Office records) and the Nationaal Archief Suriname Hindostani Contract Laborer Index (34,000+ British India emigrants, 1873–1916 via OpenArchieven), plus verified playbooks for India Office ecclesiastical returns (IOR/N), military service files (IOR/L/MIL/14), in-person & FamilySearch panda bahi pilgrimage ledgers, state revenue records & Punjab shajra nasab pedigrees, NLA Fiji emigration passes (60,965 travelers), 1947 Partition evacuee/RL-2 records, electoral rolls, and Portuguese Goa / French Pondicherry archives — with explicit cyber-attack/access warnings and myth firewalls.
---
# Indian & South Asian Genealogy (Subcontinent, Partition & Indenture Diaspora)

## Overview
There is no single Indian family-history archive, no single hereditary surname system, and no single country holding the whole paper trail. General civil registration was voluntary across most of British India (compulsory nationwide only from **1 April 1970** under India's 1969 Act), historical census schedules are **not** name-searchable, and records were split twice — first by empire (London vs. South Asia) and again by **1947 Partition** and **1971**.

Success depends entirely on identifying the **subgroup** and **anchor key** (ancestral village + tehsil/district as it was then, community/jati/gotra, regiment/department, or diaspora pass/contract number) and chaining place-based records together.

## Dependencies
- `uv` (to run `scripts/indian_archives_cli.py`)
- Pair with `genealogy-gps-research` and `open-archives-and-books`.

## Quick Start
```bash
# 1. Live query of FIBIS (2M+ India Office ecclesiastical, military, cadet & directory records)
uv run scripts/indian_archives_cli.py fibis \
  --surname "Pennell" --output /tmp/fibis_pennell.json

# 2. Live JSON query of Nationaal Archief Suriname Hindostani Contract Laborers (1873–1916)
uv run scripts/indian_archives_cli.py suriname \
  --name "Narain" --limit 15 --output /tmp/suriname_narain.json

# 3. Route a family subgroup to exact verified portals, online-access realities & next steps
uv run scripts/indian_archives_cli.py route-subgroup \
  --subgroup indenture-fiji --region "Azamgarh" --output /tmp/fiji_route.json
```

---

## Ten Verified Methods by Subgroup

### 1. India Office Ecclesiastical Returns (`IOR/N`) — European, Anglo-Indian & Christian Lines
- **Archives:** Copies of Anglican & Roman Catholic baptisms, marriages, and burials sent to London (`IOR/N/1` Bengal from 1713, `IOR/N/2` Madras from 1698, `IOR/N/3` Bombay from 1709; ~1,103 volumes, 1698–1968; roughly 70–80% survival, dropping sharply after 1930). **British Library catalogue caveat:** Relate almost entirely to European and Eurasian Christians, with few local converts.
- **Workflow:**
  1. Start free with **FIBIS** (`https://search.fibis.org/bin/index.php`, `VERIFIED`, live CLI `fibis`, 2M+ names) and record the exact `IOR` and `LDS film` references.
  2. Cross-check free on **FamilySearch** (India births/baptisms, marriages, burials) — FIBIwiki documents specific volumes missing from Findmypast that exist on FamilySearch!
  3. Pull scans via **Findmypast** (`British India Office` ~2.5M records: 736k births/baptisms, 606k deaths/burials, 458k marriages). Recent decades (births after ~1915–1922, marriages after ~1930–1937) omit online images and require British Library Reading Room or FamilySearch Centre viewing.
- **CRITICAL OUTAGE WARNING (`VERIFIED`):** The old **British Library India Office Family History Search (`indiafamily.bl.uk`)** only ever indexed <10% (~300k cards) AND is **currently unavailable** following the October 2023 British Library cyber attack! Search the rebuilt British Library catalogue (`searcharchives.bl.uk`) or **The National Archives Discovery** platform (where India Office descriptions were loaded in May 2024).

### 2. British Indian Army, Civil Service, Railway & Pension Records
- **Officers & Civil Servants:** Search **FIBIS** categories (military, civil service, railways, maritime, wills/probate, pensions), British Library `IOR/L/MIL/14` (**30,767 Indian Army Records of Service**, ~1901–1947 — mostly European officers with some Indian officers), *Indian Army List*, and *India Office List*.
- **Indian Other Ranks Gap (`VERIFIED` UK Parliament 2021 answer):** The UK National Archives at Kew does **NOT** hold British Indian Army service files. Ordinary sepoys/sowars rarely have individual service files — look instead in muster rolls, medal rolls, casualty lists, and pension rolls.

### 3. *Panda Bahi* Pilgrimage Ledgers — In Person (Deepest North Indian Hindu Male-Line Source)
- **What it is:** Hereditary pilgrimage priests (*pandas* / *tirth purohits*) keep cloth-bound ledgers (*bahis* / *vahis* / *pothis*) organized **first by ancestral village/district, then by jati/caste section** at 25+ pilgrimage centers (Haridwar, Varanasi, Prayagraj, Gaya, Ujjain, Nashik/Trimbakeshwar, Kurukshetra, Pehowa, Pushkar, Puri, Dwarka, Mathura, Ayodhya, Chintpurni, Jwalamukhi, Rameswaram).
- **Mandatory prerequisites:** Bring (1) ancestral village & historical district, (2) community/caste & *gotra*, and (3) oldest known male ancestor + father's name. Go in person (or send a trusted relative); negotiate fees upfront; photograph pages first (often written in rapid *Landi/Mundi*, Devanagari, Gurmukhi, or older Urdu) and translate later; record the panda's name, contact, book, and page.
- **Dating & Limits (`VERIFIED` scholarly review):** Most surviving ledgers begin in the **1700s** (Haridwar examined ledgers from the 1770s; earliest verified Varanasi ledger 1665) — treat "1,000-year unbroken lineage" claims as folklore until dated pages are seen. Weak on women; Sikh visits declined after the late-1800s Singh Sabha movement; Muslim families are absent.

### 4. Online Pilgrimage & Religious Registers on FamilySearch (With Access Reality Check)
- **Collection:** `India, Hindu Pilgrimage Records, 1194–2015` (microfilmed by GSU 1981–1990 at Haridwar, Kurukshetra, Pehowa, Chintpurni, Jwalamukhi).
- **Source Reality Warning (`DOCUMENTED`):** **NOT a free name-searchable index of all Haridwar ledgers!** It is **browse-only** by pilgrimage town → pandit → volume → caste, many images are restricted to Church members or FamilySearch Centres, published counts conflict widely, and filming halted in 1990. (Also note: a Feb 2025 National Archives of India plan to digitize panda records is only an announced plan, not a verified live database.)
- **Parallel Specialized Collections:** FamilySearch also holds **Maithil Brahmin *panji* records** (Bihar/Mithila, 1750–1990 — true continuous pre-marital kinship registers kept by *panjikars*), Catholic/Protestant diocese sets, **Goa Archdiocese** Portuguese records (`1724–1996`), and **French Overseas Pondicherry/Chandernagore** civil & parish registers (`1676–1914`).

### 5. Land & Revenue Records + *Shajra Nasab* Pedigree Tables (Cross-Religion Deep Source!)
- **Works for Hindu, Muslim & Sikh landowning families alike!** Record-of-rights names by state: *khatauni* (UP), *jamabandi* (Punjab, Haryana, Himachal, Rajasthan), *7/12 extract* (Maharashtra), *RTC/pahani* (Karnataka), *patta/chitta* (Tamil Nadu), *khatian* (West Bengal, Odisha) + plot *khasra* and inheritance **mutation registers** (which name widows, daughters, and siblings!).
- **Workflow:** Pull current holder on state Bhulekh/Jamabandi portal → trace backwards generation-by-generation through older *jamabandis* and mutations at the **tehsil record room** (*muhafiz khana* in Pakistan) with the village *patwari*/*talathi* → request the settlement **shajra nasab / kursi nama** pedigree table (e.g., FamilySearch digitized `India, Punjab, Moga Land Ownership Pedigrees, 1887–1958` in Urdu Nastaliq & Gurmukhi — covers Moga/part of Ferozepur only; do not generalize to all Punjab!).
- **Pakistan & Muslim supplement:** Pair revenue *missal-e-bandobast* at tehsil record rooms with *nikah nama* marriage contracts, Union Council vital records, and NADRA Family Registration Certificates (modern household snapshot).

### 6. Indentured Emigration Passes — Fiji (Best Online Diaspora Bridge)
- **National Library of Australia** (`https://www.library.gov.au/research/family-history/family-history-research-guide/indian-emigration-passes-fiji-1879-1916`, `VERIFIED`): **60,965 digitized passes** (1879–1916, originals in 344 volumes at National Archives of Fiji, UNESCO Memory of the World) freely online!
- **Method:** Start from the **Fiji side** to get the **Pass Number** (appears on General Register, plantation, death, repatriation 1916–1947, and Fijian vital certificates). The pass gives **father's name, caste, zilla (district), pargana, village, ship, depot, and bodily marks** — bridge straight back to Indian district gazetteers, revenue records (Method 5), and *panda bahis* (Method 3)!

### 7. Indentured Diaspora — Suriname, Mauritius, Trinidad, Guyana & Natal (Honest Online Status)
- **Suriname (OPEN LIVE API — `suriname` CLI!):** Dutch National Archives (`https://www.nationaalarchief.nl/onderzoeken/zoekhulpen/hindostaanse-contractarbeiders-in-suriname-1873-1916`, `VERIFIED`, indexed live via OpenArchieven.nl!) covers **34,000+ British India contract workers (1873–1916)** with contract number, father's name, Calcutta ship muster number (key for Indian archives!), district/thana/pargana/village, family contract links, and Suriname life-event memos. **Naming trap:** Original given names routinely became family surnames abroad!
- **Mauritius, Trinidad, Guyana & Natal (`DOCUMENTED` — NO verified free online name catalogue!):**
  - **Mauritius:** Mahatma Gandhi Institute (Moka) holds 450,000+ immigrants (1834–1924) & 200,000+ Aapravasi Ghat depot photos (~1868–1890) — pull the first Mauritius-born civil record in Port Louis for the immigrant number, then enquire in writing/in person at Moka.
  - **Trinidad & Tobago** (1845–1917, ~147,596 — National Archives, Port of Spain), **Guyana** (1838+ — Walter Rodney National Archives, Georgetown), **Natal** (1860–1911, ~152,184 — UKZN Gandhi-Luthuli Documentation Centre, Durban): plan on archive correspondence or a local researcher.
- **Geography Trap:** Personal indenture passes sit at the **destination colony**, NOT in New Delhi (the National Archives of India holds depot policy files, rarely individual passes!).

### 8. 1947 Partition Evacuee Property & Rehabilitation Files
- Displaced ~10–15 million people across Punjab, Bengal, Sindh, Kashmir, Assam, and Tripura.
- **India:** State rehabilitation department & district record-room claim/allotment files + transferred West Punjab *jamabandi* / *shajra nasab* copies; **Abhilekh Patal** (`https://abhilekh-patal.in/Shared/Home/Faq`, `DOCUMENTED`, free basic registration, paid Digitize-on-Demand) for central NAI rehabilitation files.
- **Pakistan:** **RL-2 Rehabilitation Land Register** (1958 Act) at district record rooms/Board of Revenue + **National Archives of Pakistan** (Islamabad) refugee claim files.
- **Oral History:** *1947 Partition Archive* provides survivor leads (label strictly as oral testimony, not government proof).

### 9. Electoral Rolls (1951–Present), Gazetteers & Modern Civil Records
- **Electoral Rolls (ECI / State CEO PDFs):** Lists voter name, **father's or husband's name**, age, sex, and house number — South Asia's closest public equivalent to a late-20th-century household census! Cluster neighbors by house number, or search ancestral villages in reverse to trace descendants of an emigrant's brother (handle living people with strict privacy & consent!).
- Pair with *Imperial Gazetteer*, District Gazetteers, and *Thacker's Indian Directory* to decode obsolete *pargana*/*zilla* names.

### 10. DNA (Strict Supporting-Evidence Limits)
- South Asian consumer reference panels are small relative to thousands of endogamous communities — **ethnicity tests cannot identify a village, caste, or gotra**, and long endogamy inflates shared cM. Use DNA strictly to test targeted cousin matches (oldest living relatives first) alongside documentary proof.

## Rate Limiting
Cross-process file-locked `1 req/s` ceiling (`/tmp/indian_archives_ratelimit.lock`).

## Open British India Medical & Mortality Archives (`DOCUMENTED` + Live Wellcome Cross-Link)

- **National Library of Scotland Data Foundry — *Medical History of British India (1850–1920)* (`https://data.nls.uk/`, CC0 / Public Domain):** Digitized official reports covering sanitation, vaccination, hospitals, lunatic asylums, famine mortality, and cantonment medical officers across Bengal, Madras, Bombay, Punjab, and Burma (download via browser as datacenter GET returns HTTP 405).
- **Wellcome Collection Live API (`open_archives_cli.py wellcome`):** Zero-key JSON API indexing colonial Indian medical/epidemiological reports and hospital records alongside British Library IOR/N ecclesiastical returns.
