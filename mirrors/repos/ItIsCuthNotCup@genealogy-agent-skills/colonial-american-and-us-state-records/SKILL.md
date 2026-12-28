---
name: colonial-american-and-us-state-records
description: >-
  Evidence-first genealogy workflow for Colonial America (1607–1783) and all 50
  US states plus the District of Columbia. Queries live HTTP 200 APIs for the
  US National Archives Catalog (/proxy/v3/records/search — Rev War, 1798 Direct
  Tax, Territorial Papers, bounty-land warrants, Freedmen, Indian & census
  records) and Internet Archive (state/county histories, Pennsylvania Archives,
  NEHGR, Massachusetts Tan Books, Virginia order books & 1890 substitutes),
  paired with a deterministic 51-jurisdiction database of statewide vital start
  dates, full-compliance timelines, Virginia's 1896–1912 gap, state &
  territorial censuses (incl. 1925 Iowa & 1855/1865/1875 NY goldmines), 1890
  census fire survival, State-Land vs. Federal-Land (PLSS) workflows, and exact
  NARA Soundex, 1910 Miracode, NYSIIS & Daitch-Mokotoff coding—enforcing a strict
  DAR/Mayflower Lineage-Society Paper-Trail Anti-Myth Firewall.
---

# Colonial American & US State/Territorial Records

## Overview
US genealogical research shifts dramatically across time and geography. A strategy that works in 1920s Massachusetts fails completely in 1898 Virginia, 1850s Georgia, or 1770s Pennsylvania:
1. **Statewide vital registration began unevenly:** Massachusetts started in **1841**, New Jersey in **1848**, and New York in **1880** (outside NYC/Albany/Buffalo/Yonkers), whereas Pennsylvania began in **1906**, Illinois in **1916**, Georgia in **1919**, and Virginia had a **16-year statutory gap (1896–1912)** when it repealed statewide birth/death registration.
2. **Every region stores land, probate, and vital proof differently:** New England relies on **Town Clerks** and published *Tan Books*; the Mid-Atlantic relies on **county Orphans' Courts**, **1798 Direct Tax** lists, and centralized colonial probate; the South relies on **County Court Order Books**, **Chancery equity suits**, **tithables**, **processioning**, and **vestry books**; and the 30 **Federal-Land (PLSS)** states hinge on **BLM Homestead/Patent files** rather than state grants.
3. **1890 Federal Census Fire & State Census Goldmines:** Over 99% of the 1890 US population census burned in the 1921 Commerce Building fire, while **state censuses** (such as **1925 Iowa** naming both parents + mother's maiden name + parents' marriage place, **1855/1865/1875 New York** naming exact NY county of birth, and **1885/1895 KS/MN/NJ/RI/WI/FL/SD**) bridge missing generations directly.

Use `scripts/us_colonial_states_cli.py` to:
1. Query **live HTTP 200 APIs** (`nara-colonial-states`, `ia-us-local`).
2. Audit **any of the 50 US states + DC** by year (`state-vital-and-census`).
3. Compute **exact NARA Soundex, 1910 Miracode, NYSIIS, and Daitch-Mokotoff codes** (`soundex-and-miracode`).

## Dependencies
- `uv` (runs `scripts/us_colonial_states_cli.py`, 100% Python 3.10+ stdlib-only, zero external packages).
- Pair with `us-vital-census-bridge` (1950 Census IIIF & O(log N) PHMC PDF binary search), `land-probate-and-fan-club-archaeology` (PLSS geometry, Sanborn maps & FAN-matrix), `military-service-and-pension-forensics` (Rev War/War of 1812/Civil War pensions & draft windows), `genealogy-gps-research`, and `evidence-citation-and-gps-proof-writer`.

---

## Quick Start

```bash
# 1. Search NARA Catalog v3 (Rev War, 1798 Direct Tax, Territorial, Freedmen, Bounty Land) — LIVE HTTP 200
uv run scripts/us_colonial_states_cli.py nara-colonial-states \
  --query "1798 Direct Tax Pennsylvania" --scope direct-tax-1798 --limit 10 \
  --output /tmp/nara_1798.json

uv run scripts/us_colonial_states_cli.py nara-colonial-states \
  --query "Cuthbertson" --scope rev-war --online-only --limit 10 \
  --output /tmp/nara_revwar.json

# 2. Search Internet Archive for PA Archives, NEHGR, MA Tan Books & county histories — LIVE HTTP 200
uv run scripts/us_colonial_states_cli.py ia-us-local \
  --query "Pennsylvania Archives" --state PA --kind archives-journals --limit 10 \
  --output /tmp/ia_pa_archives.json

uv run scripts/us_colonial_states_cli.py ia-us-local \
  --query "Vital records of Hopkinton" --state MA --kind vital-tan-books --limit 10 \
  --output /tmp/ia_ma_tan.json

# 3. Audit state vital registration start dates, gaps, state censuses & 1890 substitutes
uv run scripts/us_colonial_states_cli.py state-vital-and-census \
  --list --output /tmp/all_51_states.json

uv run scripts/us_colonial_states_cli.py state-vital-and-census \
  --state VA --year 1902 --output /tmp/va_1902.json

uv run scripts/us_colonial_states_cli.py state-vital-and-census \
  --state IA --year 1925 --output /tmp/ia_1925.json

# 4. Compute exact NARA Soundex, 1910 Miracode, NYSIIS & Daitch-Mokotoff Soundex codes
uv run scripts/us_colonial_states_cli.py soundex-and-miracode \
  --surname "Cuthbertson" --output /tmp/sdx_cuthbertson.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Portal | Coverage | Status | Notes & Empirical Findings |
|---|---|---|---|
| `nara-colonial-states` (`catalog.archives.gov/proxy/v3/records/search`) | NARA Catalog (`RG 15` Rev War/Bounty Land, `RG 29` Census, `RG 49` GLO, `RG 59` Territorial Papers, `RG 75` BIA, `RG 93` Rev War CMSRs, `RG 105` Freedmen, `M372` 1798 Direct Tax) | `VERIFIED` | Live HTTP 200 JSON API returning `naId`, ancestors, microform publication IDs, and digitized object URLs. Rejects HTML SPA shell fallbacks. |
| `ia-us-local` (`archive.org/advancedsearch.php`) | *Pennsylvania Archives*, *NEHGR*, MA *Tan Books*, state/county histories, VA order books, colonial deeds, city directories | `VERIFIED` | Live HTTP 200 JSON API with optional `--state` resolution (accepts 2-letter codes or full names) and `--kind` scoping (`histories`, `vital-tan-books`, `archives-journals`, `deeds-order-books`, `census-tax`). |
| **FamilySearch & Full-Text Search** (`familysearch.org`) | 2B+ unindexed US county deeds, probate packets, order books, town vitals & church registers | `DOCUMENTED` | Login-gated interactive portal; inspect in a signed-in browser using `+surname` and `"phrase"` queries (`+Cuthbertson` + county). Never scrape or bypass authentication. |
| **Ancestry / Newspapers.com / Fold3** | Indexed state censuses, county vitals, mugbooks, Rev War pensions & US newspapers | `DOCUMENTED` | Subscription paywalled portals; always follow citations back to the original microfilm/archival book image. |
| **AmericanAncestors (NEHGS)** (`americanancestors.org`) | *NEHGR*, *Mayflower* Silver Books, Great Migration Study Project, MA vital records (`1841–1920+`) | `DOCUMENTED` | Member/subscription portal for New England scholarship and digitized early MA/CT/VT vital indexes. |
| **DAR Genealogical Research System (GRS)** (`services.dar.org`) | Patriot Index, Descendant/Ancestor Search, Bible & Cemetery GRC volumes | `DOCUMENTED` | Interactive web forms/session; use ONLY as finding-aid clues (see Anti-Myth Firewall below before citing any pre-1985 DAR application!). |
| **State Vital Ordering & Archive Portals** (PA PHMC, Library of Virginia Chancery Index, NY DORIS, Missouri Digital Heritage, WA Digital Archives, WV Culture) | Official state birth/death certificates, Chancery causes, pre-statehood grants | `DOCUMENTED` | Some portals require free registration, fee ordering (for restricted recent vitals), or interactive ASP.NET/JS searches; consult directly in a browser. |

---

## Core US & Colonial Genealogy Workflows

### 1. The State-Land vs. Federal-Land (PLSS) Divide
Before searching land patents, determine which land system governed the state:
- **20 State-Land States + DC (Metes-and-Bounds / Proprietor / State Grants):**
  - Original 13 colonies (`CT, DE, GA, MD, MA, NH, NJ, NY, NC, PA, RI, SC, VA`) + `KY` (from VA), `TN` (from NC), `ME` (from MA), `VT` (NH/NY grants & Republic), `WV` (from VA), `TX` (Spanish/Mexican & Republic of Texas), `HI` (Kingdom Great Mahele), and `DC`.
  - **Where grants live:** State Archives / State Land Offices (e.g., **PA Land Office** & *Pennsylvania Archives* Series 3; **Library of Virginia** Patents & Northern Neck Grants; **NC Land Grant Files**; **Texas GLO**; **GA Land Lotteries** 1805–1832). **BLM GLO (`glorecords.blm.gov`) has NO original patents for State-Land states!**
- **30 Federal-Land (PLSS) States (Section-Township-Range):**
  - `AL, AK, AZ, AR, CA, CO, FL, ID, IL, IN, IA, KS, LA, MI, MN, MS, MO, MT, NE, NV, NM, ND, OH, OK, OR, SD, UT, WA, WI, WY`.
  - **Exceptions inside PLSS states:**
    - **Ohio Hybrid:** Contains PLSS Congress Lands AND **State-Land pockets** (*Virginia Military District* metes-and-bounds warrants, *Connecticut Western Reserve*, *US Military District*, *Refugee Tract*).
    - **Spanish/French/Mexican/British Private Land Claims:** Pre-US titles in `LA, MO, AR, FL, AL, MS, MI, CA, NM, AZ, CO` (*American State Papers, Public Lands*).
    - **Oregon Donation Land Claims (1850–1855):** Covers early `OR` and `WA` settlers; packets prove birth dates, birthplaces, and marriage dates!

### 2. Regional & Colonial Record Stacks (Pre-Statewide Vital Era)
- **New England (`MA, CT, RI, NH, VT, ME`):**
  - **Town-level, not county-level** for vitals (all 6 states) and **deeds** (`CT, RI, VT`; whereas `MA, NH, ME` keep deeds by county!). Probate is **district-based** in `CT` and `VT`.
  - Anchor publications: **MA *Tan Books*** (`Vital Records of [Town], Massachusetts, to the Year 1850`), **Barbour Collection** (`CT` pre-1850) & **Hale Collection** (`CT` cemeteries/newspapers), **Arnold's *Vital Record of Rhode Island*** (`1636–1850`), **NH & VT State Card Indexes**, and **NEHGR** (`1847+`).
  - Remember: **Maine was part of Massachusetts until 15 Mar 1820**; **Vermont** was disputed between NY and NH before 1777.
- **Mid-Atlantic (`PA, NY, NJ, DE, MD, DC`):**
  - **Pennsylvania:** No statewide registration 1856–1892 outside **Philadelphia (1860+)** and **Pittsburgh (1870+)**; check **1885+ County Marriage Licenses**, **1893–1905 County Orphans' Court Birth/Death Registers**, **Orphans' Court partition dockets** (listing every heir), **1798 U.S. Direct Tax (`M372`)**, and ***Pennsylvania Archives***.
  - **New York:** **NYC 5 boroughs** (consolidated 1898) maintain separate Municipal Archives (`DORIS`) vitals from Albany (`NY State DOH`). Pre-1880: **Dutch Reformed baptisms (1639+)**, **Surrogate's Court Citations** (naming every living next-of-kin and their out-of-state address!), and **1855/1865/1875 NY State Censuses**.
  - **New Jersey & Maryland:** NJ **1848+** statewide vitals and pre-1901 wills centralized at **Trenton** (plus East/West Jersey Proprietors before 1785); MD **Prerogative Court (1635–1777)**, **Anglican parishes (1692+)**, **1776 Colonial Census**, and **Baltimore City vitals (1875+)**.
- **South (`VA, WV, KY, TN, NC, SC, GA, AL, MS, LA, AR, FL, TX, OK`):**
  - **Virginia's 1896–1912 Vital Gap:** Virginia recorded births/deaths statewide `1853–1896`, **repealed statewide birth/death registration `1896–1912`**, and resumed **14 Jun 1912** (marriages continued uninterrupted!). During 1896–1912, pivot to Independent Cities (Richmond/Norfolk), church baptisms, delayed births, and **Library of Virginia Chancery Causes**.
  - **Virginia / Carolinas Colonial & Burned-County Stack:** **County Court Order Books** (orphan bindings, road crews, estate admin, naturalizations/importations), **Annual Tithables / Personal Property & Land Tax Lists** (state copies at Richmond/Frankfort/Raleigh/Atlanta/Austin **survived courthouse fires**!), **Processioning** (every 4 years confirming land bounds), **Anglican Vestry Books**, **Dower Releases**, and **Chancery Equity Suits**.
  - **Key Southern Traps:** **South Carolina required NO marriage licenses before Jul 1911** (prove marriages via equity, probate, dower & church records); **Louisiana** uses Parishes + Civil Law *Successions* + forced heirship; **West Virginia** was Virginia until **20 Jun 1863**; **Oklahoma** was split into **Oklahoma Territory** vs. **Indian Territory** before 1907.
- **Midwest & West (`OH, IN, IL, MI, WI, MN, IA, MO, KS, NE, ND, SD` & Mountain/Pacific):**
  - **19th-Century County Health/Probate Ledgers:** Check `OH` Probate births/deaths (`1867–1908`), `IL` County Clerk (`1877–1915`), `IN` County Health/WPA (`1882–1920`), `WI` pre-1907 centralized index (`1852–1907`), and `WA` County Auditor (`1891–1907`).
  - **Great Registers of Voters (`CA, AZ, NV`)**: Late-19th-c. county voter books recording exact age, state/country of birth, occupation, and **naturalization court & date**!
  - **San Francisco 1906 Fire Workaround:** Use **McEnerney quiet-title actions**, **Catholic Archdiocese sacramental books**, and **1890+ Great Registers**.

### 3. State Census Goldmines & 1890 Federal Census Fire Recovery
Always check `--state` + `--year` in `state-vital-and-census`:
- **High-Value State Censuses:**
  - **Iowa 1925:** Names **both parents (incl. mother's maiden name)**, parents' birthplaces, and **parents' marriage place**! (**1915** cards give church, earnings & years in US/IA; **1885 & 1895** bracket 1890.)
  - **New York 1855, 1865, 1875:** Give **exact NY county of birth** and years in town; **1865** adds marriage/death schedules & Civil War service; **1892** (plus **1890 NYC Police Census**) replaces the lost 1890 federal census.
  - **South Dakota 1905–1945 & Kansas 1865–1925:** KS lists state/country moved *from*; SD cards give parents' birthplaces, church, military, and often mother's maiden name.
  - **Minnesota (1857–1905), New Jersey (1855–1915), Rhode Island (1865–1935), Wisconsin (1855–1905), Florida (1885/1895/1935/1945), Massachusetts (1855/1865), Washington (1871–1892), Colorado/Nebraska/New Mexico/Dakota (1885), California (1852).**
- **1890 Federal Census Recovery Rules:**
  - **Population Fragments (ONLY 11 locations survived):** `AL` (Perry Co.), `DC` (select streets), `GA` (Columbus), `IL` (McDonough Co. Mound Twp), `MN` (Wright Co. Rockford), `NJ` (Jersey City), `NY` (Westchester/Suffolk), `NC` (Gaston/Cleveland), `OH` (Hamilton/Clinton), `SD` (Union Co.), `TX` (Ellis Co.).
  - **1890 Veterans & Widows Schedule (`M123`):** **AL through KS (and half of KY) were DESTROYED** in the 1921 fire; **KY (partial) through WY + DC (partial) SURVIVED**!

---

## Phonetic Indexing (`soundex-and-miracode`)
- **NARA American Soundex:** Standard 1-letter + 3-digit code used across **1880** (**ONLY households with a child aged 10 or under!**), **1900** (all states), **1910** (21 states), **1920** (all states), and **1930** (10 Southern states + partial KY/WV). `H` and `W` are transparent (do not separate identical consonant codes: `Ashcraft` → `A261`), while vowels (`A,E,I,O,U,Y`) separate identical codes (`Tymczak` → `T522`).
- **1910 Miracode (`T1259–T1279`):** Uses the **exact same 4-character code**, indexing **ONLY 21 states** (`AL, AR, CA, FL, GA, IL, KS, KY, LA, MI, MS, MO, NC, OH, OK, PA, SC, TN, TX, VA, WV`) by visitation/family number instead of sheet/line. The other **29 states + DC + AK/HI** have NO 1910 NARA Soundex/Miracode.
- **NYSIIS & Daitch-Mokotoff Soundex:** Use **NYSIIS** for US vital/demographic indexes where trailing consonants/vowels matter, and **6-digit multi-branch Daitch-Mokotoff** (`C→5/4`, `CH→5/4`, `CK→5/45`, `J→1/4`, `RS/RZ→94/4`) for immigrant Slavic, Germanic, and Yiddish surnames across US manifests and naturalizations.

---

## DAR / Mayflower / Lineage-Society Paper-Trail Anti-Myth Firewall
1. **Never treat pre-1980s DAR, SAR, Colonial Dames, or *Mayflower* applications as primary proof:** Early "grandfathered" applications routinely conflated two men of the same name across adjacent counties, relied on undocumented 19th-century county "mugbooks" (subscription vanity histories), or copied family tradition.
2. **Never trust undocumented 19th-century county histories ("mugbooks") or unsourced *Find a Grave* / *Ancestry* trees:** Extract them strictly as `CLUE_NEEDS_PRIMARY_VERIFICATION`, then prove every generation link independently via **contemporary primary records**:
   - **Colonial/Revolutionary identity:** Match **deeds** (buying + selling same tract, metes & bounds, wife's dower release), **probate settlements** (loose estate receipts naming married daughters' husbands), **Revolutionary pension depositions** (`RG 15 M804`), and **tax lists** (tracking father-to-son polls/acreage handoffs).
   - **Same-name disambiguation:** When two `John Campbell` or `William Smith` individuals appear in the same county (e.g., Augusta Co., VA or Lancaster Co., PA), separate them strictly by watercourse/township, spouse's given name on dower releases, and signature vs. mark (`X`).
3. **Modern Lineage-Society Standards:** Today's DAR, GSMD (*Mayflower* "Silver Books"), and BCG Genealogical Proof Standard (GPS) require **direct or fully reasoned indirect primary-source citations** for every birth, marriage, death, and parent-child link—apply `evidence-citation-and-gps-proof-writer` before claiming any colonial or Revolutionary lineage.

---

## Rate Limiting & Ethics
- Every HTTP request in `scripts/us_colonial_states_cli.py` uses `fcntl` exclusive locking on `/tmp/us_colonial_states_ratelimit.lock` for a strict **cross-process `1 req/s` ceiling** with exponential backoff on HTTP 429/5xx.
- **No paywall, login, or WAF bypass:** Subscription/login portals (Ancestry, FamilySearch, AmericanAncestors, DAR GRS, paid state certificate portals) are documented as `DOCUMENTED` browser-only targets.
- **Living-Person Privacy:** Redact living individuals' vital dates and SSNs in all published trees and reports.
