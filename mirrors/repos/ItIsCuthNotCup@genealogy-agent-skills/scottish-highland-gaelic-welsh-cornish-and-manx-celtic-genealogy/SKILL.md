---
name: scottish-highland-gaelic-welsh-cornish-and-manx-celtic-genealogy
description: >-
  Deep evidence-first genealogy protocol for Celtic Britain and Brittany,
  complementing uk-england-wales-scotland-genealogy across the Scottish
  Highlands & Hebrides (Gaidhealtachd), Wales (Cymru), Cornwall (Kernow),
  Isle of Man (Ellan Vannin), and Brittany (Breizh). Covers Highland Clearances
  (1750-1860), National Records of Scotland GD estate rentals & HD4 HIES
  emigration lists, Gaelic sloinneadh & given-name equivalents, and Highland
  diaspora to Cape Breton, Pictou NS, PEI, Glengarry ON, Cape Fear NC, Waipu
  & Otago NZ, and Australia; Welsh ap/ab/ferch patronymics, tyddyn/Capel
  triangulation, Non-Conformist (RG 4 & NLW) gaps after 1780, free NLW pre-1858
  probates, PA/OH/UT coal-slate migration & Y Wladfa (Chubut Patagonia);
  Cornish Tre/Pol/Pen names, Cornish OPC (cornwall-opc-database.org), Kresen
  Kernow, Stannary courts & the global "Cousin Jack" mining diaspora; Manx
  Qu/K/C Mac-drop surnames & iMuseum (imuseum.im); and Breton Archives
  departementales. Bundles a 100% stdlib Python 3.10+ CLI with 4 live HTTP-200
  APIs and strict Clan/Sept/Tartan & Coat-of-Arms anti-myth firewalls.
---

# Scottish Highland Gaelic, Welsh, Cornish, Manx & Breton Celtic Genealogy

## Overview & Complementary Scope (vs. `uk-england-wales-scotland-genealogy`)

While [`uk-england-wales-scotland-genealogy`](../uk-england-wales-scotland-genealogy/SKILL.md) handles the British statutory framework (GRO birth/marriage/death index rules, Scotland's 1855 Golden Year, pre-1752 Lady Day double-dating, regnal years, and 1841–1939 census mechanics), this skill goes deep into the **Celtic linguistic, patronymic, non-conformist, estate-rental, and clearance/mining diaspora ecosystems** across five regions:

1. **Scottish Highlands & Hebrides (*Gàidhealtachd*)**: Highland Clearances (1750–1860), estate factor rentals & croft rolls (`NRS GD` Gifts & Deposits and `HD4` Highland and Island Emigration Society), Gaelic *sloinneadh* patronymic chains, Gaelic↔English given-name mapping, Kirk Session & Old Parish Register (OPR) gaps, Roman Catholic Hebridean/Lochaber registers (`RH21`), and the Gaelic diaspora to **Cape Breton & Pictou (Nova Scotia), Prince Edward Island, Glengarry (Ontario), Cape Fear (North Carolina), Waipu & Otago (New Zealand), and Victoria/NSW (Australia)**.
2. **Wales (*Cymru*) & *Y Wladfa* (Patagonia)**: Late stabilization of hereditary surnames from `ap`/`ab`/`ferch` patronymics (1600s–1830s), mandatory *tyddyn* (farm/cottage) + occupation + Non-Conformist *Capel* triangulation for common surnames (`Jones`, `Williams`, `Davies`, `Evans`), **Welsh Non-Conformist (*Capel*) Registers** (`TNA RG 4` & National Library of Wales *NLW*) explaining post-1780 Anglican gaps, free **Welsh Pre-1858 Probate** & Tithe Maps at NLW, industrial coal/slate migration to **Pennsylvania, Ohio, New York & Utah**, and **1865+ Chubut, Patagonia**.
3. **Cornwall (*Kernow*) & the "Cousin Jack" Diaspora**: `Tre`/`Pol`/`Pen` toponymic surnames, **Cornish Online Parish Clerks (`cornwall-opc-database.org`)**, **Kresen Kernow** (Redruth), Wesleyan & Bible Christian Methodist circuits, Stannary mining courts, and the multi-continent **"Cousin Jack" Cornish Mining Diaspora** (**Keweenaw Michigan, Mineral Point WI, Grass Valley CA, Moonta/Burra South Australia, Bendigo/Ballarat VIC, Pachuca/Real del Monte Mexico, Witwatersrand South Africa**).
4. **Isle of Man (*Ellan Vannin*)**: Crown Dependency **excluded from England & Wales GRO and the 1939 `RG 101` Register**, Manx Gaelic `Qu`/`K`/`C` *Mac*-drop surnames (`Qualtrough`, `Quilliam`, `Quirk`, `Quayle`, `Kermode`, `Kneale`, `Clucas`), ***iMuseum* (`imuseum.im`)** free Manx newspapers & Wills indexes, and Manx emigration to **Cleveland/Lake County Ohio, Galena IL, Utah & Australia**.
5. **Brittany (*Breizh*)**: Online *Archives départementales* for **Finistère (29), Morbihan (56), Côtes-d'Armor (22), Ille-et-Vilaine (35), and historic Loire-Atlantique (44, Nantes)**, plus Breton `Ker-`/`Plou-`/`Lan-`/`Trev-` toponymics and *Terre-Neuvas* maritime rolls.

> **Evidence Grading Standard:** Every archive and tool below is explicitly labeled **`VERIFIED`** (live HTTP 200 JSON API integrated in [`scripts/celtic_britain_cli.py`](scripts/celtic_britain_cli.py)) or **`DOCUMENTED`** (official web portal or physical archival series; never fabricated as a live API, and **no unkeyed `api.digitalnz.org` calls**).

---

## Dependencies

- `uv` (runs 100% stdlib Python 3.10+ CLI [`scripts/celtic_britain_cli.py`](scripts/celtic_britain_cli.py), cross-process rate-limited at `1 req/s` via `/tmp/celtic_britain_ratelimit.lock` with explicit `User-Agent`).
- Pair with [`uk-england-wales-scotland-genealogy`](../uk-england-wales-scotland-genealogy/SKILL.md), [`irish-catholic-and-all-ireland-32-county-genealogy`](../irish-catholic-and-all-ireland-32-county-genealogy/SKILL.md), [`ulster-scots-genealogy`](../ulster-scots-genealogy/SKILL.md), [`french-belgian-francophone-genealogy`](../french-belgian-francophone-genealogy/SKILL.md), [`canadian-australian-nz-commonwealth-genealogy`](../canadian-australian-nz-commonwealth-genealogy/SKILL.md), [`latin-american-caribbean-and-hispanic-genealogy`](../latin-american-caribbean-and-hispanic-genealogy/SKILL.md), and [`genealogy-gps-research`](../genealogy-gps-research/SKILL.md).

---

## Quick Start (`uv run`)

```bash
# 1. Search Official UK Gazettes (Edinburgh & London, 1665-present) — LIVE HTTP 200
uv run scripts/celtic_britain_cli.py uk-gazette-celtic \
  --query "MacLeod" --edition edinburgh --region highlands --limit 10 \
  --output /tmp/gaz_highlands.json

uv run scripts/celtic_britain_cli.py uk-gazette-celtic \
  --query "Camborne" --edition london --region cornwall --topic mining-stannary \
  --limit 10 --output /tmp/gaz_cornwall.json

# 2. Search Dictionary of National Biography (Wikisource API) — LIVE HTTP 200
uv run scripts/celtic_britain_cli.py dnb-celtic \
  --query "Flora Macdonald" --fetch-extract --limit 5 --output /tmp/dnb_flora.json

# 3. Resolve Celtic places across gd / cy / kw / gv / br / en + P625 coordinates — LIVE HTTP 200
uv run scripts/celtic_britain_cli.py wikidata-celtic \
  --query "Skye" --celtic-only --limit 5 --output /tmp/wd_skye.json

uv run scripts/celtic_britain_cli.py wikidata-celtic \
  --query "Aberystwyth" --celtic-only --limit 5 --output /tmp/wd_aberystwyth.json

# 4. Search Internet Archive primary volumes for clearances, Patagonia & Cornish mining — LIVE HTTP 200
uv run scripts/celtic_britain_cli.py ia-celtic-diaspora \
  --query "Cape Breton" --scope cape-breton-nova-scotia-diaspora --limit 5 \
  --output /tmp/ia_capebreton.json

# 5. Decode Welsh ap/ab mutations, Gaelic given names, Manx Qu/K/C, Cornish & Breton names
uv run scripts/celtic_britain_cli.py decode-celtic-names \
  --name "Gilleasbaig MacLeod" --output /tmp/dec_gaelic.json

uv run scripts/celtic_britain_cli.py decode-celtic-names \
  --name "Evan Price" --output /tmp/dec_welsh.json

uv run scripts/celtic_britain_cli.py decode-celtic-names \
  --name "Qualtrough" --output /tmp/dec_manx.json

# 6. Map Highland estates, Welsh coal/slate counties & Cornish parishes to diaspora hubs
uv run scripts/celtic_britain_cli.py highland-clearance-and-mining-bridge \
  --origin "skye" --output /tmp/bridge_skye.json

uv run scripts/celtic_britain_cli.py highland-clearance-and-mining-bridge \
  --origin "redruth" --corridor cornish-mining --output /tmp/bridge_redruth.json

# 7. Deep 6-nation & anti-myth archival routing
uv run scripts/celtic_britain_cli.py route-celtic \
  --topic wales-cymru-capel-patagonia --year-from 1760 --year-to 1890 \
  --surname "Davies" --place "Aberdare" --output /tmp/route_wales.json
```

---

## Verified vs. Documented Source Status Matrix

| Source / Archive | Status | Coverage & Access Reality |
| --- | --- | --- |
| **Official UK Gazettes** (`thegazette.co.uk/all-notices/notice/data.json`) | `VERIFIED` (`uk-gazette-celtic`) | Live HTTP 200 JSON API. **Edinburgh Gazette (1699+)** covers Scottish sequestrations, Highland estates, croft commissions & Scottish regiments; **London Gazette (1665+)** covers Wales, Cornwall Stannary windings-up, Isle of Man appointments & British Army commissions. |
| **Dictionary of National Biography** (`en.wikisource.org/w/api.php`) | `VERIFIED` (`dnb-celtic`) | Live HTTP 200 MediaWiki JSON API covering 1885–1900 DNB & Supplements for Scottish, Welsh, Cornish, Manx & Breton notables and clan/industrial anchors. |
| **Wikidata MediaWiki Action API** (`www.wikidata.org/w/api.php`) | `VERIFIED` (`wikidata-celtic`) | Live HTTP 200 JSON API resolving parishes, islands, glens & towns across **`gd`** (Scottish Gaelic), **`cy`** (Welsh), **`kw`** (Cornish), **`gv`** (Manx), **`br`** (Breton), and **`en`** + **`P625`** coordinates, `P131` hierarchy, and `P374` French INSEE codes. |
| **Internet Archive** (`archive.org/advancedsearch.php`) | `VERIFIED` (`ia-celtic-diaspora`) | Live HTTP 200 JSON API for Napier Commission volumes, Highland clearance histories, Cape Breton/Pictou/Glengarry local pioneers, Welsh *Y Wladfa* books, Cornish mining directories & Manx/Breton historical texts. |
| **National Records of Scotland (NRS) — `GD` Estate Papers & `HD4` HIES** | `DOCUMENTED` (`catalogue.nrscotland.gov.uk`) | Essential pre-1841 Highland evidence: factor rentals, croft rolls, tacksmen leases (e.g. `GD221` Clanranald/Sleat, `GD46` Seaforth, `GD174` Lochbuie, `GD112` Breadalbane, `NLS Dep. 313` Sutherland), and `HD4` Highland & Island Emigration Society 1852–1857 passenger lists. |
| **ScotlandsPeople** (`scotlandspeople.gov.uk`) | `DOCUMENTED` | Statutory B/M/D (1855+ incl. **1855 Golden Year**), Church of Scotland OPRs (1553–1854), **Roman Catholic Registers (`RH21`)** crucial for Barra/South Uist/Lochaber/Morar, Kirk Sessions (`CH2`), and 1841–1921 Censuses. |
| **National Library of Wales (NLW)** (`library.wales`, `newspapers.library.wales`, `places.library.wales`) | `DOCUMENTED` | **Free online Pre-1858 Welsh Probate Indexes & Scans** (Bangor, St Asaph, St Davids, Llandaff, Brecon, Hawarden), Great Sessions (1542–1830), Welsh Tithe Maps, and free Welsh Newspapers (1804–1919). |
| **Welsh Non-Conformist (*Capel*) Registers** (`TNA RG 4` & NLW / County Archives) | `DOCUMENTED` | Surrendered chapels in `TNA RG 4` (mostly pre-1837) plus NLW/county-held Calvinistic Methodist, Independent & Baptist registers. Mandatory when post-1780 Welsh Anglican registers go silent! |
| **Cornish Online Parish Clerks (`cornwall-opc-database.org`)** | `DOCUMENTED` | Free volunteer-transcribed parish, non-conformist, will, census, militia, and bastardy records across Cornwall's parishes. |
| **Kresen Kernow** (`kresenkernow.org`, Redruth) | `DOCUMENTED` | Unified Cornwall Archives & Cornish Studies Library: parish registers, Wesleyan & Bible Christian Methodist circuits, mine cost-books, and estate papers. |
| **Manx National Heritage — *iMuseum*** (`imuseum.im`) | `DOCUMENTED` | Free digitized Manx newspapers (1790s+), Manx Wills indexes (Archdeaconry & Episcopal courts), monumental inscriptions & photo archive. Civil B/D started 1878 (`gov.im`). |
| **Breton *Archives départementales*** (`Finistère 29`, `Morbihan 56`, `Côtes-d'Armor 22`, `Ille-et-Vilaine 35`, `Loire-Atlantique 44`) | `DOCUMENTED` | Free high-resolution *État civil* (1792+), *Tables décennales*, pre-1792 parish books, *Recensements*, and *Matricules militaires*. Remember Loire-Atlantique (44, Nantes) is administered outside modern *Région Bretagne*. |

---

## Regional Evidence Protocols

### 1. Scottish Highlands & Hebrides (*Gàidhealtachd*)
- **Why OPRs Fail Before 1820:** Many Highland and Hebridean Church of Scotland Old Parish Registers begin late (1790–1825) or suffer multi-year gaps, and **burials were seldom recorded**. Moreover, **Barra, South Uist, Benbecula, Eigg, Moidart, Morar, and parts of Lochaber** were heavily **Roman Catholic** (`ScotlandsPeople RH21` registers, 1805+), which will never appear in Church of Scotland OPRs.
- **Bridge via Estate Rentals (`NRS GD`) & `HD4`:** When parishes are blank before 1841, check **factor rent rolls, tacksmen lists, and removal petitions** (`NRS GD` Gifts & Deposits, `NLS Dep. 313` Sutherland), the **1776 & 1792 Tiree censuses**, and the **1852–1857 Highland & Island Emigration Society (`HD4`)** lists (which record exact parish, *baile*/township, age, parents, and Australian ship).
- **Gaelic *Sloinneadh* & Name-Shifting (`decode-celtic-names`):**
  - Highlanders identified orally by 2–4 generations of *sloinneadh* (*Iain mac Dhòmhnaill mhic Alasdair* = John, son of Donald, son of Alexander) plus descriptive epithets (*Ruadh* = red, *Bàn* = fair, *Dubh* = dark, *Mòr* = big, *Òg* = young).
  - Always test Gaelic↔English equivalents across censuses and Atlantic crossings: `Alasdair`↔Alexander, `Aonghas`↔Angus/Aeneas, `Coinneach`↔Kenneth, `Dòmhnall`↔Donald/Daniel, `Gilleasbaig`↔Archibald, `Mòrag`↔Marion/Sarah, `Oighrig`↔Effie/Euphemia, `Tormod`↔Norman, `Tearlach`↔Charles, `Fionnghal`↔Flora.
- **Clearance Diaspora Chain-Migration (`highland-clearance-and-mining-bridge`):**
  - **Skye / Barra / Uist / Mull** → **Cape Breton (Mabou, Judique, Iona, Christmas Island, Barra Strait) & Pictou/Antigonish, Nova Scotia**; **Prince Edward Island** (1772 Glenaladale, 1803 Selkirk).
  - **St Ann's, Cape Breton (ex-Assynt/Harris/Skye/Lewis)** → **Waipu, Northland, New Zealand** (1851–1860 six-ship migration under Rev. Norman McLeod!).
  - **Sutherland (Kildonan)** → **Red River (Manitoba, 1811–1815)** & **Zorra (Ontario)**.
  - **Lochaber / Glengarry** → **Glengarry County, Ontario** (1784–1804) & **Cape Fear, North Carolina** (1739–1775).

### 2. Wales (*Cymru*) & *Y Wladfa* (Patagonia)
- **The `ap`/`ab`/`ferch` Patronymic Shift:** Rural Welsh families retained fluid patronymics into **1750–1830**. An `Evan ap Rhys` could father `John Evans` or `John Price` (`ap Rhys` → *Prys/Price*), whose son could become `David Jones`! When a surname stabilizes around 1800, common pools (`Jones`, `Williams`, `Davies`, `Evans`, `Thomas`, `Roberts`) explode.
- **The 3-Point Welsh Triangulation Rule:** NEVER merge two Welsh `John Jones` or `David Davies` entries by name + approximate birth year alone. Always require agreement across:
  1. **Exact *Tyddyn* / Farm / Cottage Name** (preserved on parish registers, censuses, and NLW Tithe Maps `places.library.wales`),
  2. **Occupation** (collier, slate quarryman, copper smelter, agricultural labourer), and
  3. **Non-Conformist *Capel* Congregation** (`TNA RG 4` & NLW/county chapel books — critical after 1780 when up to 75–80% of Welsh families baptized outside the Anglican Church!).
- **Free NLW Pre-1858 Probate:** Always query **NLW (`library.wales`)** for Bangor, St Asaph, St Davids, Llandaff, Brecon, and Hawarden wills before assuming a farmer or quarryman left no probate.
- ***Y Wladfa* & Industrial Migration:** Track Glamorgan/Monmouthshire colliers and Gwynedd/Ceredigion quarrymen via **Capel transfer letters (*llythyrau cymundeb*)** to **Scranton/Wilkes-Barre PA, Jackson/Gallia Counties OH, Utica/Granville NY, Poultney VT, Spanish Fork UT**, and **Chubut Valley, Patagonia, Argentina** (starting with the *Mimosa* landing at Puerto Madryn on 28 July 1865).

### 3. Cornwall (*Kernow*) & the "Cousin Jack" Mining Diaspora
- **Toponymic Surnames:** *"By Tre, Pol, and Pen / You shall know the Cornishmen"* — plus `Ros-` (moor), `Lan-` (church enclosure), `Car-`/`Ker-` (fort), `Bos-`/`Bod-` (dwelling), `Chy-` (house), `Nans-` (valley), `Porth-` (cove).
- **Methodist Split & Free Transcriptions:** Check **Cornwall OPC (`cornwall-opc-database.org`)** first, then **Kresen Kernow** (Redruth). Because Cornwall was overwhelmingly **Wesleyan & Bible Christian Methodist**, 1790–1850 miners frequently married in the Anglican parish (legally required until 1837) while baptizing every child solely in Methodist circuit registers!
- **Multi-Continent "Cousin Jack" Mobility:** A single miner from Redruth, Camborne, Gwennap, or St Just often worked sequentially in **Mineral Point WI** (1830s–40s lead), **Keweenaw Peninsula MI** (copper), **Grass Valley CA** (quartz gold), **Moonta/Burra SA** (copper), **Pachuca/Real del Monte Mexico** (silver), and **Johannesburg/Witwatersrand** (gold) — returning home or retiring in Cornwall with children born on three continents.

### 4. Isle of Man (*Ellan Vannin*)
- **Crown Dependency Exclusion:** Isle of Man vital events are **NOT** in England & Wales GRO (`FreeBMD` / `gro.gov.uk`) and **NOT** in the 1939 `RG 101` Register. Civil births/deaths begin **1878**; civil marriages begin **1849** (non-Anglican) / **1884** (general); parish registers start **1598**.
- **Manx `Qu`/`K`/`C` *Mac*-Drop Surnames (`decode-celtic-names`):** Manx Gaelic elided *Ma-* from *Mac*, fusing *-c* onto the father's name (`Mac Walter` → `Qualtrough`, `Mac William` → `Quilliam`, `Mac Paul` → `Quayle`, `Mac Corc` → `Quirk`, `Mac Diarmada` → `Kermode`, `Mac Néill` → `Kneale`, `Mac Lúcáis` → `Clucas`, `Mac an tSaoir` → `Teare`).
- **Use *iMuseum* (`imuseum.im`):** Free Manx newspapers routinely published detailed obituaries of **"Manxmen abroad"** in **Cleveland / Lake County Ohio**, Galena IL, Utah, and Victoria Australia.

### 5. Brittany (*Breizh*)
- Search the five historic Breton departments separately: **Finistère (29)**, **Morbihan (56)**, **Côtes-d'Armor (22)**, **Ille-et-Vilaine (35)**, and **Loire-Atlantique (44, Nantes)**.
- Use `wikidata-celtic` to retrieve French **INSEE commune codes (`P374`)** and Breton (`br`) vs French (`fr`) parish names, then pull *État civil* (1792+, always recording women under maiden names!) and 1792–1805 French Republican dates via [`french-belgian-francophone-genealogy`](../french-belgian-francophone-genealogy/SKILL.md).

---

## Anti-Myth & Living-Privacy Firewalls

1. **Scottish Clan, "Sept," Tartan & "Coat of Arms" Anti-Myth Firewall:**
   - **Sharing a surname ≠ shared bloodline:** Clan territories were feudal/social coalitions. Unrelated tenants routinely adopted a chief's or landlord's surname (`Campbell`, `MacDonald`, `MacLeod`, `MacKenzie`, `Stewart`) for protection and tenancy (*manrent*), not biological kinship.
   - **"Sept" lists are commercial generalizations:** Modern sept tables group dozens of unrelated Highland and Lowland names together; never assign an ancestor to a clan chief based on a tourist sept chart.
   - **Victorian "Clan Tartans":** Fixed hereditary clan tartans are predominantly a **19th-century invention** (1815 Highland Society of London, 1822 George IV Edinburgh pageant, 1842 *Vestiarium Scoticum*), not medieval genealogical proof.
   - **"Family Coat of Arms" Myth:** In Scotland (and England/Wales), **arms belong to one individual and specific legal heirs** under the Court of the Lord Lyon (`courtofthelordlyon.scot`). Commercial "surname crests" prove zero ancestry.
2. **Welsh "Royal Princes" & Cornish "Norman Pedigree" Firewall:** Reject printed 19th-century pedigrees claiming unbroken descent from Llywelyn, Owain Glyndŵr, or medieval Cornish knights unless every post-1538 link is independently proved by parish registers, probates, and deeds.
3. **Living-Person Privacy Rule:** Never publish PII (exact birth dates, addresses, living parents/spouses, or unverified post-1925 vital details) for living persons in public trees, reports, or GEDCOM exports. Observe ScotlandsPeople (100y/75y/50y) and UK/Manx/French statutory closures.

## Rate Limiting
All live HTTP requests in [`scripts/celtic_britain_cli.py`](scripts/celtic_britain_cli.py) use a cross-process `fcntl` file lock (`/tmp/celtic_britain_ratelimit.lock`) enforcing a polite **1 request/second** ceiling with an explicit `User-Agent` header and exponential backoff on `429`/`5xx`.
