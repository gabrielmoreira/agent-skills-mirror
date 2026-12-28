---
name: appalachian-melungeon-scots-borderer-and-southern-us-genealogy
description: >-
  Evidence-first genealogy protocol for Appalachian, Scots-Irish / Anglo-Scottish
  Borderer, Southern US Burned-County, and Tri-Racial Isolate (Melungeon, Lumbee,
  Brass Ankles, Redbones, Carmel/Magoffin, Chestnut Ridge) lineages across VA, WV,
  NC, SC, GA, TN, KY, AL, MS, AR, and southern OH/IN/MO. Replaces "the courthouse
  burned in 1865" brick walls with the 10-Layer Burned-County Survival Stack and
  67-county recovery database, and replaces romantic 19th-century folklore
  ("Portuguese sailors / shipwrecked Turks / Lost Colony / Cherokee Princess")
  with primary-source colonial VA/NC/SC court orders, tithables, Free Negro
  registers, Paul Heinegg reconstructions, Guion Miller Eastern Cherokee M1104
  depositions, and Tribal Sovereignty rules. Bundles a 100% stdlib Python 3.10+
  CLI querying 4 live HTTP-200 APIs (NARA Catalog v3, Internet Archive, Library
  of Congress Sanborn Maps, Wikidata MediaWiki) plus 3 deterministic forensic
  and routing subcommands.
---

# Appalachian, Melungeon, Scots-Irish Borderer & Southern US Genealogy

## Overview

Researching families across Appalachia and the American South (**VA, WV, NC, SC, GA, TN, KY, AL, MS, AR**, and the Ohio/Indiana/Missouri borderlands) confronts four classic challenges that defeat standard census-and-surname searches:

1. **Courthouse Fires & Civil War Loss ("Burned Counties"):** Dozens of Southern counties suffered fires or war damage (1861–1865, 1870s–1930s), yet **state-held tax digests, chancery/equity suits, state & federal land grants, legislative petitions, and parent-county books** routinely survived intact.
2. **Tri-Racial Isolates & Romantic Folklore:** Communities historically labeled **Melungeon** (Newman's Ridge/Hancock Co. TN, Wise/Lee VA, Eastern KY), **Lumbee** (Robeson Co. NC), **Brass Ankles** (SC Lowcountry/Midlands), **Redbones** (SW Louisiana/East Texas), **Carmel/Magoffin** (OH/KY), and **Chestnut Ridge** (Barbour Co. WV) were obscured by 19th-century myths (*"Portuguese sailors," "shipwrecked Turks," "Lost Colony,"* or *"Cherokee Princess grandmother"*). Primary colonial court orders, tithables, and censuses prove concrete Tidewater VA/NC/SC origins.
3. **Rapid Trans-Appalachian & Industrial Migrations:** Families moved down the **Great Wagon Road**, through the **Cumberland Gap (Wilderness Road)**, across the **Federal Road** and **Natchez Trace**, and later hopped rapidly between **1880–1940 Appalachian coal camps and Piedmont textile-mill villages**.
4. **Appalachian Hollow Endogamy & Same-Name Cousins:** Repeated intermarriage in isolated valleys creates **pedigree collapse** (inflating autosomal DNA cM proximity by 1–2 generations) and multiple contemporary cousins with identical names distinguished only by **creek/hollow location** in tax lists and deeds.

> **Companion Skills:** Pair with [`colonial-american-and-us-state-records`](../colonial-american-and-us-state-records/SKILL.md), [`indigenous-native-american-and-first-nations-genealogy`](../indigenous-native-american-and-first-nations-genealogy/SKILL.md), [`african-american-and-african-diaspora-genealogy`](../african-american-and-african-diaspora-genealogy/SKILL.md), [`land-probate-and-fan-club-archaeology`](../land-probate-and-fan-club-archaeology/SKILL.md), [`dna-genetic-genealogy-methodology`](../dna-genetic-genealogy-methodology/SKILL.md), and [`evidence-citation-and-gps-proof-writer`](../evidence-citation-and-gps-proof-writer/SKILL.md).

---

## Dependencies

- `uv` (to run `scripts/appalachian_southern_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, guarded by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/appalachian_southern_ratelimit.lock`).

---

## Quick Start (`uv run`)

```bash
# 1. Live NARA Catalog v3 (Guion Miller Eastern Cherokee M1104, Southern Claims Commission, Rev/1812/Civil War)
uv run scripts/appalachian_southern_cli.py nara-appalachia-south \
  --query "Guion Miller" --scope guion-miller-cherokee --limit 5 --output /tmp/nara_guion_miller.json

uv run scripts/appalachian_southern_cli.py nara-appalachia-south \
  --query "Southern Claims Commission" --scope southern-claims-commission --limit 5 --output /tmp/nara_scc.json

# 2. Live Internet Archive (Chalkley's Chronicles, Draper Manuscripts, VA/NC Colonial Records, KY Land Grants)
uv run scripts/appalachian_southern_cli.py ia-southern-appalachia \
  --query "Chalkley" --scope chalkley-scots-irish --limit 5 --output /tmp/ia_chalkley.json

# 3. Live Library of Congress Sanborn Fire Insurance Maps (Appalachian coal camps, mill towns & county seats)
uv run scripts/appalachian_southern_cli.py sanborn-southern \
  --city "Bluefield" --state "West Virginia" --limit 5 --output /tmp/sanborn_bluefield.json

# 4. Live Wikidata MediaWiki API (counties, extinct Fincastle/Dobbs mother counties & P625 coordinates)
uv run scripts/appalachian_southern_cli.py wikidata-appalachia-counties \
  --query "Hancock County, Tennessee" --limit 3 --output /tmp/wd_hancock.json

# 5. Deterministic 67-County Southern Burned-County Recovery Database & 10-Layer Stack
uv run scripts/appalachian_southern_cli.py burned-county-recovery \
  --county "Buckingham" --state VA --output /tmp/burned_buckingham.json

uv run scripts/appalachian_southern_cli.py burned-county-recovery \
  --county "Hancock" --state TN --output /tmp/burned_hancock_tn.json

# 6. Deterministic Melungeon / Tri-Racial Isolate & "Cherokee Princess" Anti-Myth Firewall
uv run scripts/appalachian_southern_cli.py melungeon-firewall \
  --surname "Goins" --claim "Portuguese sailors and Cherokee Princess grandmother" \
  --output /tmp/melungeon_goins.json

# 7. Deterministic Migration & Record Corridor Router (7 corridors)
uv run scripts/appalachian_southern_cli.py route-corridor \
  --corridor great-wagon-road --output /tmp/route_gwr.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

Every portal below is strictly labeled as either `VERIFIED` (queried live with HTTP 200 by this skill's CLI) or `DOCUMENTED` (authoritative primary/archival repositories consulted in a browser, via partner indexes, or through physical/archive requests — never hallucinated as live CLI output).

| Source / CLI Subcommand | Coverage & Record Classes | Status | Practical Access & Verification Notes |
|---|---|---|---|
| `nara-appalachia-south` (`catalog.archives.gov/proxy/v3/records/search`) | **US NARA Catalog v3** — Guion Miller Eastern Cherokee Applications (`RG 75`, `M1104`, 45,000+ claims!), Southern Claims Commission (`RG 217`/`233`/`56`, 1871–1880), Rev/1812/Civil War pensions (`RG 15`/`94`/`109`), Freedmen (`RG 105`) | `VERIFIED` | Live HTTP 200 JSON API (no key). CLI strips Boolean punctuation for WAF safety and rejects HTML SPA fallbacks. |
| `ia-southern-appalachia` (`archive.org/advancedsearch.php`) | **Internet Archive** — *Chalkley's Chronicles of the Scotch-Irish Settlement in Virginia*, *Draper Manuscripts* calendars, *Virginia Magazine of History*, *NC Colonial/State Records*, *Jillson's Kentucky Land Grants*, *Annals of Southwest Virginia*, county histories | `VERIFIED` | Live HTTP 200 JSON API (no key); returns item metadata and `_djvu.txt` OCR links. |
| `sanborn-southern` (`loc.gov/collections/sanborn-maps/?fo=json`) | **Library of Congress Sanborn Maps (`1867–1970`)** — Appalachian coal camps (`Bluefield`, `Welch`, `Harlan`, `Middlesboro`), Piedmont textile-mill villages (`Gastonia`, `Spartanburg`, `Danville`), and Southern county seats | `VERIFIED` | Live HTTP 200 JSON API (no key). Sheet 1 of each volume is the Key/Index Map. |
| `wikidata-appalachia-counties` (`wikidata.org/w/api.php`) | **Wikidata MediaWiki API** — Appalachian & Southern counties, extinct mother counties (`Fincastle`, `Dobbs`), parent/daughter links (`P1365`/`P1366`), FIPS (`P882`), GNIS (`P590`) & `P625` coordinates | `VERIFIED` | Live HTTP 200 JSON API (no key; uses `wbsearchentities`/`wbgetentities`, not SPARQL). |
| **Library of Virginia (LVA) Chancery Records Index & `1782+` Tax Lists** | **Virginia (`1782–1863+`)** Personal Property & Land Tax Lists (state auditor copies survived almost EVERY VA/WV county fire!) + Statewide Chancery Causes (`lva.virginia.gov`) & Legislative Petitions | `DOCUMENTED` | Authoritative state portal consulted in browser; single highest-yield bridge across burned VA and pre-1863 WV counties. |
| **NC State Archives, SCDAH & Georgia Virtual Vault** | **NC Land Grants & Mars/NCLandGrants**, **SCDAH** State Plats/Memorials/Equity/Audited Accounts, **GA Virtual Vault** (`1805–1832` Land Lotteries, Headright Plats, Tax Digests, Confederate Pensions) | `DOCUMENTED` | State-held land, tax, equity, and military files preserved in Raleigh, Columbia, and Morrow/Atlanta regardless of local courthouse fires. |
| **Kentucky Secretary of State Land Office & KDLA Tax Lists** | **KY Land Office (`sos.ky.gov`)** (Virginia Grants, Old KY Grants, Tellico, South of Green River) + **KDLA/FamilySearch `1787–1875+` Annual Tax Lists** (survive for burned KY counties like Breathitt, Rockcastle, Wolfe) | `DOCUMENTED` | Online land patent indexes + microfilmed annual county tax rolls tracking men, land, horses, and creek locations every single year. |
| **WV Culture Vital Research Records Project (`archive.wvculture.org/vrr`)** | **FREE** digitized images of West Virginia **births, marriages, and deaths (`1853–1970s`)** — state copies survive even where courthouses burned (`Logan 1872`, `Lincoln 1909`, `Boone 1865`, `Webster 1888`) | `DOCUMENTED` | Completely free public image archive; remember pre-20 June 1863 WV counties sit in **Virginia** tax & chancery records! |
| **Paul Heinegg, *Free African Americans of North Carolina, Virginia, and South Carolina*** | Primary-source abstracts (`1640–1810+`) from Tidewater VA/NC/SC court orders, tithables, deeds & manumissions (`freeafricanamericans.com`) | `DOCUMENTED` | Essential primary-source benchmark for tracing colonial free-people-of-color and Melungeon/Lumbee/Brass Ankle ancestors. |
| **FamilySearch Full-Text Search & Guion Miller Roll (`M1104`)** | 2B+ unindexed Southern county deed books, probate packets, order books & Chancery bundles via AI full-text search + NARA `M1104` `45,000+` Eastern Cherokee applications | `DOCUMENTED` | FamilySearch Full-Text Search requires interactive browser login; Guion Miller series metadata & catalog descriptions can be queried live via `nara-appalachia-south`. |

---

## The 10-Layer Burned-County Survival Stack (`burned-county-recovery`)

A claim that *"the courthouse burned in 1865"* **never** ends a Southern or Appalachian family line. First verify **which exact record series actually burned** (e.g., **Richland County, SC** Probate survived from 1787 while Conveyances burned in 1865; **Buncombe County, NC** Deeds survived from 1792 while court/marriage books suffered fire damage; **Caroline County, VA** Order Books survived 1732–1865 while deeds/wills burned), then work systematically down the 10-Layer Survival Stack:

1. **State-Held Annual Tax Digests & Lists:** State auditor copies sent to Richmond (`LVA 1782+` VA & pre-1863 WV), Frankfort (`KDLA 1787+` KY), Atlanta (`GA Archives`), Raleigh (`NC Archives`), and Nashville (`TSLA`) survived courthouse fires and track men year-by-year, age-21 transitions, estates (`"widow"`/`"estate of"`), and exact creek/watercourse locations.
2. **State Chancery / Equity & Appellate Supreme Court Suits:** Estate disputes appealed to district/state equity courts (LVA Chancery, SCDAH Equity Rolls, MS Superior Court of Chancery in Jackson, TN Supreme Court Historical Records) frequently attach **copies of burned wills, deeds, and three-generation heir lists**.
3. **State & Federal Land Grants / Patents:** In **Federal Public Land States** (`AL, MS, AR, LA, FL, MO, OH, IN`), **BLM GLO Land Patents and State Tract Books** survived in Washington and state capitals. In **State-Land States** (`VA, WV, NC, SC, GA, TN, KY`), central Land Offices (VA Patents, NC Land Grants, SCDAH Plats/Memorials, **GA 1805–1832 Land Lotteries**, TSLA Grants, **KY Land Office**) hold original surveys and grants.
4. **State Legislative Petitions:** Citizens petitioned state assemblies (`1776–1865`) for divorces, road crews, ferry rights, militia relief, and estate settlements — preserved in Richmond, Raleigh, Columbia, and Nashville.
5. **Neighbor FAN-Club Deeds & Re-Recorded Deed Books:** Post-fire courts opened **"Re-recorded Deed Books"** where landowners brought original family parchments back to the clerk, and neighboring unburned counties recorded borderland tracts and multi-county estates.
6. **Federal Direct Tax (`1798`), Mortality, Agricultural, Slave (`1850/1860`) & State Censuses:** Crucially check **Alabama (`1820, 1850, 1855, 1866`)** and **Mississippi (`1805–1866`)** territorial/state censuses.
7. **Federal & Confederate Pensions / Southern Claims Commission:** Revolutionary War (`1818/1832`), War of 1812, Confederate state pensions (GA, AL, MS, TN, NC, VA, SC), and **Southern Claims Commission (`1871–1880`, NARA `RG 217`/`233`)** contain multi-page witness depositions replacing burned property deeds.
8. **Church Minutes & Colonial Parish Vestries:** Virginia Anglican parish registers/vestry books (*St. Peter's New Kent, St. Paul's Hanover, Stratton Major, Overwharton, Bristol*), Baptist/Methodist/Presbyterian session books, and Quaker Monthly Meetings (*Chuckatuck, Cane Creek, New Garden*).
9. **Historic Newspapers:** Sheriff's land-sale notices, chancery non-resident heir summonses, estate creditor notices, and runaway/missing-relative ads (`GALILEO` GA, `Chronicling America` / `Library of Virginia` newspapers).
10. **Parent & Daughter County Splits:** If a county formed in `1844` (e.g., **Hancock County, TN**, burned `1930`), **pre-1844 deeds, wills, and marriages sit in the intact parent counties** (**Hawkins `1786+`** and **Claiborne `1801+`**).

Run `uv run scripts/appalachian_southern_cli.py burned-county-recovery --county "<County>" --state <ST>` to query all **67 cataloged Southern burned counties** across VA, NC, SC, GA, AL, MS, TN, KY, and WV.

---

## The Melungeon & "Cherokee Princess" Anti-Myth Firewall (`melungeon-firewall`)

19th- and 20th-century journalism and family lore produced persistent romantic myths around **Melungeon** (Newman's Ridge, Hancock Co. TN; Wise/Lee VA; Eastern KY), **Lumbee** (Robeson Co. NC), **Brass Ankles** (Colleton/Orangeburg/Marion SC), **Redbones** (SW Louisiana / East Texas), **Carmel/Magoffin** (OH/KY), and **Chestnut Ridge** (Barbour Co. WV) families, as well as widespread *"Cherokee Princess great-grandmother"* stories across Appalachia.

### Strict Evidence Rules & Myth Firewalls
1. **NO ROMANTIC SHIPWRECK / LOST COLONY LEAPS:** Reject unverified folklore claiming *"shipwrecked Portuguese sailors," "Ottoman Turks," "Carthaginians,"* or unbroken *1587 Roanoke Lost Colony* descent. Primary colonial Virginia and North Carolina court records, tithables, and Paul Heinegg's *Free African Americans* consistently trace core Tidewater/Piedmont tri-racial clusters (`Goins/Gowen`, `Collins`, `Gibson`, `Bunch`, `Chavis`, `Sweat`, `Oxendine`, `Locklear`, `Cumbo`, `Driggers`, `Nickens`, `Bass`, `Pettiford`, `Haithcock`) to 17th- and early 18th-century Tidewater Virginia (`York`, `Surry`, `Northampton`, `Charles City`, `Louisa`, `Goochland`) and North Carolina (`Granville`, `Bute`, `Bertie`, `Hertford`, `Bladen`, `Robeson`).
2. **THE "CHEROKEE PRINCESS" AUDIT RULE:** Cherokee society was matrilineal and had no European-style "princesses." In Appalachia and the Upper South, this oral tradition frequently reflects one of three realities: (a) unverified frontier pioneer lore, (b) non-Cherokee Siouan/Algonquian/tri-racial ancestry, or (c) African/mixed-race ancestry re-explained during Jim Crow racial polarization. **Test every claim against NARA primary records:**
   - **1906–1909 Guion Miller Eastern Cherokee Applications (`RG 75`, `M1104`):** Over **45,000 Southern & Appalachian claims** (including huge `Sizemore`, `Bowling`, `Goins`, `Collins`, `Gibson`, `Vann` clusters). **CRITICAL NUANCE:** Miller rejected ~90%+ of Appalachian non-Cherokee claims (because applicants could not tie to the 1835 Henderson or 1851 Siler/Chapman/Drennan Cherokee rolls), **YET the sworn 3-generation family affidavits inside rejected packets remain genealogical goldmines** naming parents, grandparents, aunts/uncles, and birthplaces!
3. **1790–1870 CENSUS RACIAL-COLUMN DRIFT:** Do **not** assume two records belong to different families solely because a household shifted between `"All Other Free Persons"` / `"FPC"` / `"Mulatto"` / `"Indian"` / `"White"` across `1790–1870` censuses or across county lines (e.g., `Louisa VA -> Granville NC -> Hawkins/Hancock TN -> Floyd KY`).
4. **TRIBAL SOVEREIGNTY & DNA ANTI-MYTH RULE:** Federally recognized tribes (**Cherokee Nation, Eastern Band of Cherokee Indians, United Keetoowah Band**, etc.) determine citizenship **exclusively** by documented lineal descent from official base rolls (**Baker Roll 1924, Dawes Roll 1898–1906, Guion Miller Roll 1909**)—**never** by commercial autosomal DNA ethnicity percentages (`"2% Indigenous Americas"`) or oral stories.

---

## Migration Corridors & Appalachian Endogamy (`route-corridor`)

- **`great-wagon-road` (`1730s–1810s`):** Philadelphia/Lancaster/York PA -> Shenandoah Valley (**Frederick VA `1743+`**, **Augusta VA `1745+` intact!**) -> **Rowan/Mecklenburg NC** -> SC Waxhaws & GA. Use **Lyman Chalkley's *Chronicles of the Scotch-Irish Settlement in Virginia*** via `ia-southern-appalachia --scope chalkley-scots-irish`.
- **`wilderness-road-kentucky` (`1775–1840s`):** SW Virginia / East TN -> Cumberland Gap -> Central/Eastern KY. Remember Kentucky's jurisdiction sequence: **Fincastle Co. VA (`1772–1776`, records in Montgomery Co. VA)** -> **Kentucky Co. VA (`1777–1780`)** -> **Lincoln/Fayette/Jefferson VA (`1780–1792`)** -> **KY Statehood (1 June 1792)**.
- **`federal-road-deep-south` (`1805–1840s`):** Milledgeville GA -> Creek Territory -> Mobile/AL/MS. Use **Georgia Governor's Passports (`1785–1820`)**, **GA Land Lotteries (`1805–1832`)**, and **BLM GLO Patents**.
- **`natchez-trace` (`1790s–1830s`):** Nashville TN -> Muscle Shoals AL -> Natchez MS (**Adams Co. MS `1798+` intact!** & **Spanish Natchez District `1779–1798`**).
- **`coal-camp-textile-mill` (`1880–1940`):** Pocahontas/New River/Harlan coalfields (`McDowell/Mercer/Logan WV`, `Wise VA`, `Harlan/Letcher/Pike KY`) and Piedmont textile mill towns (`Gastonia`, `Kannapolis`, `Spartanburg`, `Danville`). Pair **`sanborn-southern`** maps with WWI/WWII Draft Cards (`employer` line!) and **WV Culture free vitals**.
- **`west-virginia-free-vitals` (`1853–1970s`):** Free digitized birth/marriage/death images at **WV Culture Vital Research Records Project**; bridge pre-20 June 1863 lines back into **Library of Virginia** tax & chancery files.
- **`borderer-scots-irish-naming`:** Apply the **Scottish/Ulster naming pattern**, track **creek/branch names** to separate same-name valley cousins (`"John Mullins of Holly Creek"`), remember pre-1850 **`"Sr."/"Jr."`** meant elder/younger neighbor (not guaranteed father/son), and adjust autosomal DNA clustering (`dna-genetic-genealogy-methodology`) for **hollow pedigree collapse**.

---

## Mandatory Firewalls (Privacy, Anti-Myth & No Bypass)

1. **STRICT LIVING-PRIVACY FIREWALL:** Never expose living individuals' SSNs, modern birthdates, or unredacted personal contact details in outputs, GEDCOMs, or HTML trees (`<100` years rule where applicable).
2. **NO FABRICATED CITATIONS OR MYTH PROPAGATION:** Never invent `naId` numbers, Guion Miller application numbers, courthouse fire dates, or tribal enrollments; always tag state/partner portals honestly as `DOCUMENTED` unless queried live by CLI.
3. **NO BYPASS:** Never bypass logins, CAPTCHAs, or paywalls (`FamilySearch Full-Text`, commercial sites).

---

## Rate Limiting & Attribution

- Cross-process file-locked `1 req/s` polite HTTP ceiling (`/tmp/appalachian_southern_ratelimit.lock`) with explicit `User-Agent`.
- Developed under the Apache License, Version 2.0 (`LICENSE` and `NOTICE`).
