---
name: irish-catholic-and-all-ireland-32-county-genealogy
description: >-
  Evidence-first genealogy protocol for All-Ireland 32-county and Irish Catholic
  research across Munster, Leinster, Connacht, and Ulster's Catholic/mixed
  parishes (complementing ulster-scots-genealogy). Covers pre-1864 Catholic
  parish reconstruction (registers.nli.ie), post-1864 civil registration
  (IrishGenealogy.ie, GRO Roscommon & GRONI Belfast), 1922 Four Courts fire
  substitutes (1901/1911 censuses, Griffith's Valuation, Valuation Revision
  Books, Tithe Applotment, Petty Sessions & Registry of Deeds), 1908 Old Age
  Pension Census Search Forms recovering destroyed 1841/1851 households, and
  Famine/19th-century diaspora townland-recovery bridges (Emigrant Savings
  Bank NYC & Boston Pilot Missing Friends). Bundles a 100% stdlib Python 3.10+
  CLI querying live HistoricGraves.com headstones, Official UK Gazettes,
  Internet Archive Irish holdings, and Wikidata (ga/en + P625 + P5097 Logainm
  ID), alongside a 32-county 6-level jurisdiction analyzer and 40-cluster Irish
  given-name/surname & Latin parish register decoder.
---

# Irish Catholic & All-Ireland 32-County Genealogy

## Overview & Complementary Scope (vs. `ulster-scots-genealogy`)

While [`ulster-scots-genealogy`](../ulster-scots-genealogy/SKILL.md) focuses on **Ulster-Scots, Presbyterian, Church of Ireland, PRONI Will Calendars, and Scottish Lowland Plantation bridges**, this skill provides the dedicated workflow for **All-Ireland 32-county and Irish Catholic genealogy** across **Munster (6 counties), Leinster (12 counties), Connacht (5 counties), and Ulster (9 counties — 6 in Northern Ireland plus Cavan, Donegal, and Monaghan in the Republic of Ireland)**.

Irish Catholic and All-Ireland research revolves around **five core archival realities**:

1. **Statutory Registration Timeline (`1845` vs. `1864`):** Non-Catholic marriages were civilly registered from **1 April 1845**, whereas **Roman Catholic births, marriages, and deaths were NOT civilly registered until 1 January 1864**. Before 1864, Catholic families must be reconstructed from **National Library of Ireland (NLI) Catholic parish microfilms** (`registers.nli.ie`, ~1,086 parishes, 1740s–1880s), **headstones** (`HistoricGraves.com`), and **land/tax substitutes**.
2. **What Actually Burned in 1922 vs. What Survived:** The June 1922 Public Record Office of Ireland (Four Courts) fire destroyed most pre-1900 censuses and pre-1858 probate originals—**NOT** Catholic parish registers (kept locally), **NOT** the 1901 & 1911 censuses, **NOT** post-1864 civil registers, **NOT** Griffith's Valuation or Valuation Revision Books, **NOT** Tithe Applotment Books, **NOT** Petty Sessions, and **NOT** the Registry of Deeds (1708+).
3. **1908 Old Age Pension Census Search Forms:** When applicants born before ~1843 applied for the 1908 Old Age Pension, clerks extracted their childhood households from the **1841 and 1851 censuses before those returns burned in 1922**, preserving parents' names, townlands, and siblings.
4. **Townland Anchoring & Boundary Mismatches:** Irish surnames repeat heavily within a single parish. You must anchor every family to its exact **Townland** and remember that **Civil Parish ≠ Catholic Parish ≠ Poor Law Union / Superintendent Registrar's District (SRD) ≠ Barony**.
5. **Diaspora Townland-Recovery Bridges:** When US, Canadian, British, or Australian records only state `"Ireland"`, institutional diaspora records—especially **Emigrant Savings Bank NYC Test Books (1850–1883)** and the ***Boston Pilot* "Missing Friends" (1831–1920)**—routinely name the exact Irish **county, parish, and townland**.

> **Evidence Grading Standard:** Every archive below is explicitly labeled **`VERIFIED`** (live HTTP 200 API integrated in [`scripts/irish_all32_cli.py`](scripts/irish_all32_cli.py)) or **`DOCUMENTED`** (confirmed official, portal-hosted, or offline institutional collection; never fabricated as a live CLI API).

---

## Dependencies

- `uv` (executes the 100% stdlib Python 3.10+ CLI [`scripts/irish_all32_cli.py`](scripts/irish_all32_cli.py), cross-process rate-limited at `1 req/s` via `/tmp/irish_all32_ratelimit.lock`).
- Pair with [`ulster-scots-genealogy`](../ulster-scots-genealogy/SKILL.md) (PRONI Will Calendars & Registry of Deeds `irishdeedsindex.net`), [`cemetery-headstone-and-burial-forensics`](../cemetery-headstone-and-burial-forensics/SKILL.md), [`genealogy-gps-research`](../genealogy-gps-research/SKILL.md), [`surname-reverse-engineering`](../surname-reverse-engineering/SKILL.md), [`immigrant-name-change-forensics`](../immigrant-name-change-forensics/SKILL.md), [`migration-ship-manifests-and-border-crossings`](../migration-ship-manifests-and-border-crossings/SKILL.md), [`us-vital-census-bridge`](../us-vital-census-bridge/SKILL.md), [`land-probate-and-fan-club-archaeology`](../land-probate-and-fan-club-archaeology/SKILL.md), and [`open-archives-and-books`](../open-archives-and-books/SKILL.md).

---

## Quick Start (`uv run`)

```bash
# 1. Search HistoricGraves.com for Irish GPS headstone surveys & full epitaphs (live HTTP 200)
uv run scripts/irish_all32_cli.py historicgraves \
  --query "O'Dwyer Emly" --limit 5 --fetch-details --max-details 2 --output /tmp/hg_odwyer.json

# 2. Search Official UK Gazettes (London/Edinburgh/Belfast) for Irish probate, Land Commission & RIC notices
uv run scripts/irish_all32_cli.py uk-gazette-ireland \
  --query "Tipperary" --topic land-commission --limit 5 --output /tmp/gaz_tipp.json

uv run scripts/irish_all32_cli.py uk-gazette-ireland \
  --query "Belfast" --edition belfast --topic probate-estate --limit 5 --output /tmp/gaz_belfast.json

# 3. Search Internet Archive for Irish parish histories, Boston Pilot, Griffith's & ESB guides
uv run scripts/irish_all32_cli.py ia-irish \
  --query "Cork" --scope boston-pilot-famine --limit 5 --output /tmp/ia_cork_pilot.json

# 4. Resolve Irish townlands, parishes, baronies & counties in ga/en + P625 coords + P5097 Logainm ID
uv run scripts/irish_all32_cli.py wikidata-irish-places \
  --query "Ballyvourney" --ireland-only --limit 5 --output /tmp/wd_ballyvourney.json

# 5. Analyze Ireland's 6-level hierarchy across all 32 counties (RoI 26 vs NI 6, Dioceses, Revisions)
uv run scripts/irish_all32_cli.py decode-irish-hierarchy \
  --county "Donegal" --civil-parish "Conwal" --year 1885 --output /tmp/hier_donegal.json

# 6. Expand Irish surnames (O'/Mc/Mac/Fitz-/prefix-dropping) & 40 given-name interchangeability clusters
uv run scripts/irish_all32_cli.py expand-irish-names \
  --name "Bridget O'Sullivan" --output /tmp/names_bridget.json

uv run scripts/irish_all32_cli.py expand-irish-names \
  --name "Diarmuid McGowan" --output /tmp/names_diarmuid.json

# 7. Get VERIFIED vs DOCUMENTED All-Ireland archival routing playbooks
uv run scripts/irish_all32_cli.py route-all32 \
  --topic old-age-pension-1841-1851 --county "Cavan" --year 1911 --output /tmp/route_oap.json
```

---

## Verified vs. Documented Source Status Matrix

| Source / Archive | Status | Coverage & Access Reality |
| --- | --- | --- |
| **HistoricGraves.com** (`historicgraves.com/search/node/`) | `VERIFIED` (`historicgraves`) | Community-led GPS-tagged Irish headstone surveys & full multi-generation epitaphs across all 32 counties; routinely supplies maiden names, townlands, and pre-1864 death dates. |
| **Official UK Gazettes** (`thegazette.co.uk/all-notices/notice/data.json`) | `VERIFIED` (`uk-gazette-ireland`) | Live JSON API for **Belfast Gazette** (1921–present statutory estates/probate), **London Gazette** (1665+ military, RIC honours/pensions, UK-Irish probates), and **Edinburgh Gazette** (1699+). *Note: pre-1921 Dublin Gazette is not on this API.* |
| **Internet Archive** (`archive.org/advancedsearch.php`) | `VERIFIED` (`ia-irish`) | Digitized Irish county & diocesan histories, *Boston Pilot* Missing Friends compilations, *Thom's* & *Slater's* directories, Lewis's *Topographical Dictionary* (1837), Betham/Vicars probate abstracts, and Famine reports. |
| **Wikidata MediaWiki Action API** (`wikidata.org/w/api.php`) | `VERIFIED` (`wikidata-irish-places`) | Multilingual Irish (`ga`) / English (`en`) place-name resolution, administrative hierarchy (`P131`), coordinates (`P625`), and **Logainm ID (`P5097`)** linking directly to `logainm.ie`. |
| **NLI Catholic Parish Registers** (`registers.nli.ie`) | `DOCUMENTED` | Free high-resolution microfilm scans for **~1,086 Catholic parishes** across all 32 counties (1740s–1880s). Unindexed on NLI itself—pair with free indexes on Ancestry/Findmypast, RootsIreland.ie (paid), or IrishGenealogy.ie (Dublin, Kerry, Cork & Ross). |
| **IrishGenealogy.ie Civil & Church Records** (`irishgenealogy.ie`) | `DOCUMENTED` | Official free civil B/M/D index + register **images** for all 32 counties up to 1921 and Republic of Ireland 26 counties up to rolling privacy cutoffs (Births 100 yrs, Marriages 75 yrs, Deaths 50 yrs), plus free transcribed church records for **Dublin, Kerry, and Cork & Ross**. |
| **1901 & 1911 All-Ireland Censuses & 1821–1851 Fragments** (`census.nationalarchives.ie`) | `DOCUMENTED` | Complete household returns for all 32 counties (1901 & 1911), plus surviving 1821 fragments (Cavan, Fermanagh, Galway, King's/Offaly, Meath), 1831 Co. Londonderry census, 1841 Killeshandra (Cavan), and 1851 Antrim/Drumbo fragments. |
| **Griffith's Valuation (1847–1864)** (`askaboutireland.ie`) | `DOCUMENTED` | Primary printed property/land tax survey across all 32 counties (only surviving island-wide mid-19th-century substitute for destroyed 1841/1851 censuses). Maps every occupier & immediate lessor to exact townland & Ordnance Survey plot number. |
| **Valuation Revision / Cancelled Books (1860s–1970s)** (Valuation Office Dublin & PRONI `VAL/12/B`) | `DOCUMENTED` | Year-by-year annotated updates to Griffith's Valuation using **color-coded dated ink** showing when a tenant died, a widow succeeded, a son inherited, or a family emigrated. (PRONI `VAL/12/B` digitized free online for NI 6 counties; Dublin Valuation Office onsite/Irish Genealogy Hub/Findmypast for RoI 26 counties). |
| **Tithe Applotment Books (1823–1837)** (`titheapplotmentbooks.nationalarchives.ie` / PRONI) | `DOCUMENTED` | Pre-Famine agricultural landholder lists arranged by **Civil Parish** and townland (covers titheable agricultural land, excluding towns and landless cottiers). |
| **Petty Sessions Court Registers (1851–1914)** (NAI / Findmypast) | `DOCUMENTED` | Millions of local Magistrate court entries (trespass, dog/cart licenses, licensing, assault, family maintenance, debt) naming exact townlands & ordinary rural Catholics. |
| **Registry of Deeds Ireland (1708–present)** (Henrietta St, Dublin / `irishdeedsindex.net` / FamilySearch) | `DOCUMENTED` | Escaped the 1922 Four Courts fire completely! Leases, mortgages, land assignments, and Catholic middle-class/tenant **marriage settlements** back to 1708. |
| **1908 Old Age Pension Census Search Forms** (NAI Green Series & PRONI `MIC5A`) | `DOCUMENTED` | Surviving 1908–1921 age-verification transcripts extracted from the **1841 & 1851 censuses before 1922**—recovering exact townland, parents, and siblings. |
| **Emigrant Savings Bank NYC Test Books (1850–1883)** (NYPL / Ancestry) | `DOCUMENTED` | Signature/Test Books recording Irish depositors' exact **townland, parish, county, arrival ship/year, parents, and siblings**—the single richest NYC Famine-era townland bridge. |
| ***Boston Pilot* "Missing Friends" (1831–1920)** (`infowanted.bc.edu` / NEHGS) | `DOCUMENTED` | 40,000+ newspaper notices placed by separated Irish emigrants naming exact home parish, townland, ship, and US/Canadian whereabouts. |
| **GRO Roscommon (RoI) & GRONI Belfast (NI, `nidirect.gov.uk`)** | `DOCUMENTED` | Official statutory vital certificates and post-1922 Northern Ireland civil B/M/D digital access (within 100/75/50 privacy rules). |

---

## Ireland's 6-Level Administrative Hierarchy (`decode-irish-hierarchy`)

Never search Irish records using only `"County Cork"` or `"County Galway"`. Every search must resolve all six overlapping layers:

| Level | Count | Primary Records Using It | Critical Boundary Warning |
| --- | --- | --- | --- |
| **1. Townland** (*Baile Fearainn*) | ~60,462 | Parish registers (*de* townland), Griffith's Valuation, Revision Books, Registry of Deeds, 1901/1911 censuses | Same townland names repeat dozens of times (*Ballybeg*, *Kilmore*). Always pair with Civil Parish + Barony. |
| **2A. Civil Parish** (*Paróiste Sibhialta*) | ~2,508 | Tithe Applotment (1823–1837), Griffith's Valuation (1847–1864), Church of Ireland registers, Registry of Deeds | **NEVER assume Civil Parish == Catholic Parish!** Boundaries and names frequently differ completely. |
| **2B. Catholic Parish** (*Paróiste Caitliceach*) | ~1,087 | NLI Catholic baptismal & marriage registers (`registers.nli.ie`), RootsIreland, IrishGenealogy church transcripts | Often merges 2–4 civil parishes (or splits across county/civil lines) and operates under **26 Catholic Dioceses** that ignore the 1922 NI/RoI border. |
| **3. Poor Law Union (PLU) / SRD** | 163 | Post-1845/1864 Civil Birth/Marriage/Death Indexes, Workhouse records, Griffith's volumes, 1901/1911 DED browse | **PLUs/SRDs cross county lines!** Border-parish births/deaths are indexed under the neighboring county's SRD (e.g. Ballinasloe, Athlone, Newry, Carrick-on-Suir). |
| **4. Barony** (*Barúntacht*) | 331 | Griffith's Valuation maps, 17th-c. Down/Civil Survey, Registry of Deeds county-barony indexes | Historic feudal/tax divisions; do not align with PLUs/SRDs. |
| **5. County** (*Contae*) | 32 | RoI (26) vs. NI (6) civil/valuation split, surviving 1821–1851 census fragments, Heritage Centres | **Ulster has 9 counties, NOT 6:** Cavan, Donegal & Monaghan belong to the **Republic of Ireland** (GRO Roscommon & Valuation Office Dublin, NOT GRONI/PRONI!). Laois = *Queen's County*; Offaly = *King's County*. |
| **6. Province** (*Cúige*) | 4 | Munster (6), Leinster (12), Connacht (5), Ulster (9) | Catholic Ecclesiastical Provinces (Armagh, Dublin, Cashel & Emly, Tuam) differ slightly from civil provinces. |

---

## Irish Given-Name Interchangeability, Surnames & Latin Register Formulas (`expand-irish-names`)

### 1. Surname Prefixes & Gaelic Calques
- **19th-Century Prefix Dropping:** In 1800–1900 US, British, Canadian, and Irish civil indexes, `O'` and `Mac/Mc` were routinely dropped or re-attached: `O'Brien` ↔ `Brien` / `Bryan`, `O'Sullivan` ↔ `Sullivan`, `O'Connor` ↔ `Connor` / `Connors`, `O'Neill` ↔ `Neill` / `Neal`, `McCarthy` ↔ `Carthy`, `MacNamara` ↔ `Namara`.
- **Gaelic Feminine Prefixes:** Irish-language sources use **`Ní`** (daughter of an *Ó* family, with lenition: *Ó Briain* → *Ní Bhriain*) and **`Nic`** (for *Mac* families).
- **Translation Calques:** `Mac Gabhann` ("son of the smith") was frequently translated literally into **`Smith`/`Smyth`** in Cavan, Leitrim, and Monaghan while remaining **`McGowan`** in adjacent parishes; `Breathnach` ↔ **`Walsh`**; `de Búrca` ↔ **`Burke`/`Bourke`**.

### 2. High-Trap Given-Name Interchangeability Clusters (40 Built Into CLI)
Irish priests recorded baptisms in **Latin**, while civil registrars and US census takers wrote **English equivalents**—often creating seemingly unrelated names for the exact same person:
- **`Bridget` / `Brigid` / `Bríd`** ↔ **`Delia` / `Bedelia` / `Biddy` / `Bride`** (Latin *Brigida*)
- **`Honora` / `Honor` / `Onóra`** ↔ **`Nora` / `Norah` / `Hannah` / `Anna`** (Latin *Honoria*)
- **`Tadhg` / `Teague` / `Thady`** ↔ **`Timothy` / `Thaddeus`** (Latin *Thaddaeus / Timotheus*)
- **`Diarmuid` / `Dermot`** ↔ **`Jeremiah` / `Jerry` / `Darby` / `Jerome`** (Latin *Dermitius / Jeremias*)
- **`Siobhán`** ↔ **`Joan` / `Johanna` / `Joanna` / `Hannah` / `Judith` / `Judy` / `Julia`** (Latin *Joanna / Susanna*)
- **`Eoghan`** ↔ **`Owen` / `Eugene`** (Latin *Eugenius*)
- **`Aodh`** ↔ **`Hugh` / `Aidan`** (Latin *Hugo*)
- **`Domhnall` / `Dónal`** ↔ **`Daniel` / `Donald`**
- **`Cormac` / `Cathal`** ↔ **`Charles`** (Latin *Carolus*)
- **`Sinéad`** ↔ **`Jane` / `Jean` / `Janet` / `Jenny`**
- **`Gráinne`** ↔ **`Grace` / `Gertrude`**
- **`Ruaidhrí` / `Rory`** ↔ **`Roger` / `Roderick`** (Latin *Rodericus*)
- **`Toirdhealbhach` / `Turlough`** ↔ **`Terence` / `Charles`** (Latin *Terentius*)
- **`Conchobhar` / `Conor`** ↔ **`Cornelius` / `Con`** (Munster standard!)
- **`Donnchadh`** ↔ **`Denis` / `Dennis` / `Duncan`** (Latin *Dionysius*)
- **`Gobnait`** ↔ **`Abigail` / `Abbey` / `Deborah`** (West Cork/Kerry!)
- **`Úna`** ↔ **`Oonagh` / `Winifred` / `Agnes`** (Connacht/Ulster!)

### 3. Traditional Irish Child-Naming Pattern & Latin Register Formulas
- **Traditional Pattern (Tier B/C Clue):** 1st son → paternal grandfather; 2nd son → maternal grandfather; 3rd son → father; 1st daughter → maternal grandmother; 2nd daughter → paternal grandmother; 3rd daughter → mother. **Reuse Trap:** If the 1st child died in infancy, the next same-sex child almost always reused the exact same name.
- **Core Latin Catholic Register Phrases:**
  - *filius legitimus / filia legitima* (`fil. leg.`) = legitimate son/daughter; *illegitimus / spurius* = outside canonical marriage.
  - *sponsores / patrini / susceptores* (`Sp. / Pat.`) = baptismal godparents (critical FAN-club relatives!).
  - *de [Townland]* = resident of [Townland] (essential to separate homonymous couples).
  - *dispensatio in 3º / 4º gradu consanguinitatis (vel affinitatis)* = marriage dispensation for 2nd/3rd cousins or in-laws.
  - *sub conditione* = conditional baptism (prior lay/midwife home baptism or convert); *in articulo mortis* = emergency rite at point of death; *vidua / relictus* = widow/widower; *olim / alias* = former/maiden surname.

---

## Recovering Destroyed 1841 & 1851 Census Data via 1908 Old Age Pension Forms

When the Old Age Pensions Act took effect on **1 January 1909** (passed 1908), Irish applicants aged 70+ (born ≤ 1839) had **no civil birth certificates** (civil registration began in 1864). Pension officers submitted **Census Search Forms** to the Public Record Office in Dublin, where clerks searched the **then-intact 1841 and 1851 Census returns** and copied the entire household onto green (NAI) or microfilm (`PRONI MIC5A`) forms:
1. Check **1901 vs. 1911 censuses** (`census.nationalarchives.ie`) for Irish siblings/aunts/uncles born before ~1851—a sudden **5–12 year age jump** between 1901 and 1911 (e.g., age 56 in 1901 → age 71 in 1911) is the hallmark of a 1908 Pension claimant.
2. Search **NAI Census Search Forms (26 counties)** and **PRONI `MIC5A` (6 counties)** by townland, civil parish, and **parents' names** (often recovering an emigrant's childhood 1841/1851 household via a sibling who stayed in Ireland!).

---

## Strict Living-Privacy & Anti-Myth Firewalls

1. **Coat-of-Arms / "Family Crest" / Milesian Royal Pedigree Firewall:** In Irish heraldry (regulated by the Office of the Chief Herald of Ireland), coats of arms belong strictly to **individual armigers and their documented lineal descendants**—NEVER to a surname as a whole. Reject commercial "family crest" certificates and unverified medieval pedigrees claiming unbroken descent from Brian Boru, Niall of the Nine Hostages, or *Milesius*.
2. **1922 Four Courts Fire Myth Firewall:** Never tell a researcher that "all Irish records burned in 1922." Catholic parish registers (`registers.nli.ie`), 1901/1911 censuses, civil registration (1845/1864+), Griffith's Valuation, Revision Books, Tithe Applotment, Petty Sessions, and the Registry of Deeds (1708+) all survived.
3. **"Missing 1864–1880 Catholic Baptism" & Penal-Law Myth:** Penal Laws suppressed institutional recordkeeping in the 1700s, causing late register starts in poorer rural parishes (1820s–1850s), NOT post-1864 civil omissions—post-1864 civil births missing from indexes are usually due to **late registration, border-county SRD misfiling, prefix dropping (`O'`), or given-name Anglicization (`Diarmuid`/`Jeremiah`)**.
4. **Strict Living-Privacy Guardrail:** Never scrape, extract, or publish vital data for living individuals. Strictly enforce Irish statutory cutoffs (**100 years for births, 75 years for marriages, 50 years for deaths**).

## Open Bulk Irish Surname-Variant Benchmark (`DOCUMENTED`)

- **Historically Irish Surnames (`https://zenodo.org/records/20985`, CC-BY-4.0):** 492 root/variant Irish surname clusters validated against the 1841 London Census — useful for checking whether an Anglicized or `O'`/`Mac`-stripped emigrant surname in British/US records clusters with known 19th-century Irish migrant variants (always verify via `open_archives_cli.py zenodo-datasets` or direct Zenodo download).
