---
name: indigenous-native-american-and-first-nations-genealogy
description: >-
  Sovereignty-first, evidence-based genealogy and reunification workflow for
  Indigenous peoples worldwide: Native American & Alaska Native nations (US BIA
  Indian Census Rolls 1885–1940, Dawes Rolls & Freedmen/Rejected files, Guion
  Miller/Baker/Durant rolls, RG 75 allotment/heirship probate, Federal Indian
  Boarding Schools incl. live Carlisle Digital Resource Center CLI), Canadian
  First Nations, Métis (LAC Métis Scrip 1870–1924, RG 10 Treaty Paylists, HBCA)
  & Inuit (Disc Numbers E-Numbers & Project Surname), Australia's Stolen
  Generations (AIATSIS, Link-Up Services, live Find & Connect institutional
  locator CLI), Aotearoa New Zealand Māori Whakapapa & Māori Land Court Minute
  Books, and Latin American Indigenous padrones/tributos/libros de indios —
  enforcing Tribal Sovereignty and an absolute firewall against commercial DNA
  enrollment myths.
---

# Indigenous, Native American, First Nations, Stolen Generations & Māori Genealogy

## Overview
Indigenous family-history research sits inside a unique legal, archival, and ethical landscape shaped by **sovereignty, forced assimilation (boarding/residential schools, Stolen Generations), colonial land/treaty registries, and imposed English/Spanish/French naming systems**.

> **NON-NEGOTIABLE TRIBAL SOVEREIGNTY & ANTI-DNA-ENROLLMENT FIREWALL:**
> 1. **Tribal / First Nations citizenship is determined EXCLUSIVELY by each sovereign Nation's own enrollment office and constitution** — NEVER by an AI agent, an online tree, or a commercial DNA test!
> 2. **Commercial autosomal DNA ethnicity estimates ("3% Indigenous Americas") CANNOT prove tribal affiliation or qualify anyone for enrollment.** Only primary documentary descent from recognized base rolls, community kinship, and the Nation's own enrollment criteria count.
> 3. **Trauma & Cultural Care:** Boarding/residential school and Stolen Generations records often document forced removals, abuse, and unmarked child burials. Approach research with trauma-informed care and engage Indigenous-led services (**Link-Up**, **AIATSIS**, **Tribal Historic Preservation Offices**, **NABS**, **NCTR**).

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/indigenous_archives_cli.py`)
- Pair with `family-reunification-and-tracing-bridge` and `us-vital-census-bridge`.

## Quick Start
```bash
# 1. Live query of Carlisle Indian School Digital Resource Center (NARA RG 75 Entries 1327–1330)
uv run scripts/indigenous_archives_cli.py carlisle \
  --query "Thorpe" --limit 10 --output /tmp/carlisle_thorpe.json

# 2. Live query of Australia's Find & Connect (Stolen Generations missions, homes & record custodians)
uv run scripts/indigenous_archives_cli.py find-and-connect \
  --query "Moore River" --fetch-details 2 --limit 10 --output /tmp/fc_moore_river.json

# 3. Route research across US Native/Alaska Native, Canada First Nations/Métis/Inuit, Australia, NZ Māori, or Latin America
uv run scripts/indigenous_archives_cli.py route-nation \
  --region canada-first-nations-metis-inuit --nation "Métis" --output /tmp/route_metis.json
```

---

## Part A — United States: Native American & Alaska Native Archives

1. **Always Start Backwards from 1900–1950 US Censuses (Especially the 1900 & 1910 Special Indian Schedules!):**
   - The **1900** and **1910 Special Indian Population Schedules** record **tribal affiliation, father's & mother's tribe, degree of Indian/white/Black ancestry, native name alongside English name, and citizenship/allotment status**.
2. **BIA Annual Indian Census Rolls (1885–1940, NARA M595):**
   - Annual reservation/agency censuses listing English AND Indigenous names, roll numbers, relationships, birth years, and cross-references to prior year's roll number!
3. **Major Federal Enrollment & Claim Rolls (Check REJECTED Packets Too!):**
   - **Dawes Rolls (1898–1914 — Five Civilized Tribes: Cherokee, Chickasaw, Choctaw, Creek, Seminole — including *Freedmen* and *Intermarried Whites*):** Always pull the full **Enrollment Packet (interview transcripts!)**, not just the index card — and **check Doubtful & Rejected Applications**, which hold extraordinarily rich family testimony even when denied!
   - **Guion Miller Roll (1906–1909 Eastern Cherokee — 45,847+ applications, both approved & rejected!)**, **Baker Roll (1924 Eastern Band of Cherokee)**, **Durant Roll (1908 Ottawa & Chippewa of Michigan)**, **Roblin Roll (1919 Western Washington)**, **1928 California Indian Judgment Roll**, **Alaska Native Allotment & BIA Alaska School/Reindeer/Census Records (NARA Seattle)**.
4. **Allotment & Heirship Probate Files (NARA RG 75):**
   - Under the 1887 Dawes Act / allotment era, every deceased allottee triggered a **BIA Heirship Probate File** containing sworn multi-generation pedigree charts and witness testimony naming every living spouse, child, sibling, and parent!
5. **Federal Indian Boarding Schools (1879–1960s — Live CLI `carlisle`!):**
   - **Carlisle Indian School Digital Resource Center** (`https://carlisleindian.dickinson.edu/student_records`, `VERIFIED` live CLI `carlisle`): Digitized **NARA RG 75 Entries 1327–1330** student files, information cards, progress cards, outing ledgers, and cemetery records (pan-tribal students from Abenaki and Alaskans to Sioux, Kiowa, Cheyenne, Pueblo, and Zuni!).
   - **Search Tip (`VERIFIED` via CISDRC guide):** Many students enrolled under different names or spellings — search by **English name, Indigenous name, Nation, OR date of entry**, and also check **Agency files** (e.g., Kiowa/Pawnee files at Oklahoma Historical Society or NARA regional branches for Haskell, Chilocco, Chemawa, Sherman, Phoenix, Stewart, Albuquerque, Mt. Pleasant, Genoa, and Flandreau).
   - Coordinate with the **National Native American Boarding School Healing Coalition (NABS)** (`boardingschoolhealing.org`) for boarding-school tracing and repatriation.

---

## Part B — Canada: First Nations, Métis & Inuit

1. **First Nations (Status & Non-Status):**
   - **Library and Archives Canada (LAC) RG 10 (Indian Affairs):** **Treaty Annuity Paylists** (annual family-head counts, deaths, band transfers, births!), Band Membership lists, Enfranchisement records (women who lost status upon marrying non-Status men prior to Bill C-31 in 1985!), and the **1901 Canadian Census** (gives specific tribal/racial origin & reserve!).
   - **Indian Residential Schools:** **National Centre for Truth and Reconciliation (NCTR)** (`https://nctr.ca/`, `DOCUMENTED`), Diocesan Catholic/Anglican/United Church archives, and LAC RG 10 school admission/discharge registers.
2. **Métis:**
   - **LAC Métis Scrip Applications (1870–1924, RG 15 — Manitoba, Northwest Territories, Saskatchewan, Alberta):** Sworn affidavits by applicants and two witnesses naming **both parents, exact birthplace, date of birth, parish, spouse, and children**!
   - **Hudson's Bay Company Archives (HBCA, Winnipeg):** Servant contracts, post journals, and *country-marriage* family trails + **Red River Settlement Censuses (1827–1870)** + Catholic parish registers (*St-Boniface*, *St-François-Xavier*, *St-Norbert*, etc.).
3. **Inuit:**
   - **Inuit Disc Numbers (*E-Numbers* / *W-Numbers*, 1941–1971) & *Project Surname* (1969–1972):** Because Canadian bureaucrats imposed metal disc numbers (e.g., `E4-123`) before *Project Surname* assigned fixed hereditary surnames in the Eastern Arctic, bridging pre-1970 Inuit records requires matching the **Disc Number**, **traditional Inuit single name(s)**, **RCMP/Northern Affairs lists**, and **Anglican/Oblate mission baptisms**!

---

## Part C — Australia (Stolen Generations), Aotearoa New Zealand (Māori) & Latin America

1. **Australia — Aboriginal & Torres Strait Islander Peoples & Stolen Generations:**
   - **Find & Connect (`https://www.findandconnect.gov.au/`, `VERIFIED` live CLI `find-and-connect`):** Maps every Australian mission, native settlement (*Moore River*, *Carrolup*, *Kinchela*, *Cootamundra*, *Cherbourg*, *Palm Island*, *Colebrook*, etc.), orphanage, and children's home directly to the **exact state archive or church custodian** holding surviving admission/ward files!
   - **AIATSIS Family History Unit (`https://aiatsis.gov.au/family-history`, `DOCUMENTED`):** Free research guidance, Tindale genealogies (handle sensitively — colonial terminology!), and archive finding aids.
   - **Link-Up Services (State-by-State Free Mediated Reunification):** Culturally safe Indigenous-led tracing, archive retrieval, counseling, and supported family reunions (**Link-Up NSW, QLD, VIC, SA, Yorgum WA, Karu NT, Tas**).
   - **State Protection Board / Chief Protector Files:** Often restricted under privacy rules requiring proof of direct descent (supported by Link-Up / state Aboriginal History units).
2. **Aotearoa New Zealand — Māori *Whakapapa*:**
   - ***Whakapapa* (Oral & Marae Genealogical Traditions)** is primary — begin with living *kaumātua* (elders), *hapū*, and *iwi* offices.
   - **Māori Land Court Minute Books (1865–present, digitized via University of Auckland / Te Kooti Whenua Māori):** Sworn courtroom *whakapapa* recitations tracing ownership back 5–10+ generations to establish customary title!
   - **NZ BDM Historical Records** (note: separate Māori civil registration began in **1913**; earlier events sit in Anglican/Catholic/Wesleyan mission books and Native Land Court succession orders).
3. **Latin American Indigenous Lineages (Maya, Nahua, Zapotec, Mixtec, Quechua, Aymara, Mapuche, Guaraní, etc.):**
   - **Colonial Catholic Parish Books (*Libros de Indios / Naturales / Castas*)** (heavily digitized on FamilySearch): Recorded baptisms, marriages, and burials in separate caste/ethnic ledgers through ~1821!
   - ***Padrones* & *Matrículas de Tributos* (Spanish Colonial Tribute Censuses — AGN Mexico, AGN Peru, AGI Seville):** Household-by-household village rolls naming heads of household, spouses, ages, and *caciques*.
   - **Post-Independence Naming Trap:** Many Indigenous families adopted Catholic saints' names or Spanish surnames during the colonial era (or switched between Indigenous clan surnames and Spanish surnames) — follow the **exact village/*pueblo de indios* and *barrio*** continuously!

---

## Traps & Myths Firewall
1. **"My DNA test shows Indigenous ancestry so I can enroll in a tribe":** **FALSE.** Sovereignty belongs solely to each Nation; enrollment requires documented descent from specific base rolls or tribal kinship criteria, never commercial DNA percentages.
2. **"Family lore says our great-grandmother was a 'Cherokee Princess'":** Cherokees did not have European-style "princesses." Test the claim neutrally in primary records (1900/1910 Special Indian census, Dawes/Guion Miller/Baker rolls, county deeds) — genuine Native ancestry leaves paper trails, while many US family myths masked African-American, Melungeon, or poor-white origins.
3. **"One spelling/one name in boarding school records":** Boarding schools aggressively renamed Indigenous children with arbitrary English names. Search **English name, phonetic Indigenous name, Nation, agency, and entry date**!

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/indigenous_archives_ratelimit.lock`). Never bypass logins or restricted tribal/ward files.
