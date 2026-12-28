---
name: amish-mennonite-quaker-huguenot-and-religious-minorities-genealogy
description: >-
  Evidence-first genealogy protocol for persecuted and tight-knit religious
  minorities whose denomination-specific archives bypass broken civil records:
  Quakers / Society of Friends (Monthly Meeting Minutes, Certificates of
  Removal, disownments for marrying out of unity `mou`/`mcd`, Hinshaw, UK TNA
  RG 6 & exact pre/post-1752 ordinal-month + First–Seventh Day dating), Amish &
  Swiss-South German Mennonites (Bern/Zurich Täuferkammern, Palatinate/Alsace
  Mennonitenlisten, Ausbund Bibles, Gingerich & Kreider AAMG),
  Dutch-Prussian-Russian Plautdietsch Mennonites (Friesland -> Vistula Delta ->
  Chortitza/Molotschna -> 1874 Kansas/Manitoba, Mexico/Paraguay, 1943 EWZ &
  GRANDMA), Moravians / Herrnhuter Brüdergemeine (autobiographical Lebensläufe
  memoirs at Bethlehem PA, Winston-Salem NC, Herrnhut, Zeist & Fulneck),
  Huguenots & Walloons (1685 Revocation of the Edict of Nantes corridors via
  Waalse Kerk / Fichier Wallon, Threadneedle St / Royal Bounty / Denizations,
  Berlin Potsdam, Switzerland, Portarlington, Franschhoek 1688 & Colonial
  America), Waldensians / Vaudois (Piedmont Torre Pellice -> Germany, Uruguay
  & Valdese NC), Church of the Brethren (Dunkards/Tunkers), Schwenkfelders &
  Ephrata Cloister, LDS / Mormon Pioneers (Perpetual Emigrating Fund, Overland
  Travel & ECIF), and Russian Sectarians (Doukhobors, Molokans, Old Believers)
  plus cross-links for Bahá'ís & Parsis. Bundles a 100% stdlib Python 3.10+ CLI
  with 4 live HTTP-200 APIs plus deterministic Quaker 1752 math, 70+ term
  decoding, and 9-denomination routing.
---

# Amish, Mennonite, Quaker, Huguenot & Religious Minorities Genealogy

## Overview

When civil registration or state-church parish registers are missing, burned, or legally closed to dissenters, **religious-minority archives frequently preserve richer biographical, migration, and kinship detail than any government record**:

1. **Quakers (Society of Friends)** tracked every member step-by-step across colonies and oceans via **Monthly Meeting Minutes** and **Certificates of Removal** (`gct` / `rocf`), while recording marriages (`ltm`/`rmt`) and non-Quaker marriages (`mou` disownments).
2. **Moravians (*Herrnhuter Brüdergemeine*)** left first-person autobiographical death memoirs (***Lebensläufe***) naming exact European birth villages, parents, trades, and voyages.
3. **Swiss/Palatine Amish & Mennonites** and **Plautdietsch Russian Mennonites** left *Täuferkammer* expulsion rolls, noble *Hof* leases, *Ausbund* family Bibles, *Chortitza*/*Molotschna* colony censuses, and 1943 *EWZ* dossiers—even though believer's baptism (`Bejaardendoop`) leaves **no infant baptismal records**.
4. **Huguenots & Walloons** fleeing before and after the **1685 Revocation of the Edict of Nantes** (*Fontainebleau*) left *reconnaissances*, *témoignages*, denizations, and *Royal Bounty* lists across the Netherlands (*Waalse Kerk* / *Fichier Wallon*), England, Ireland, Prussia, Switzerland, South Africa (*Franschhoek*), and Colonial America.
5. **Waldensians, Schwarzenau Brethren (*Tunkers*), Schwenkfelders, Ephrata Cloister, LDS Pioneers, and Russian Sectarians (Doukhobors, Molokans, Old Believers)** created self-contained congregational, emigration-fund, and conscientious-objector archives bridging multiple continents.

> **Companion Skills:** Pair with [`paleography-calendar-and-historical-currency`](../paleography-calendar-and-historical-currency/SKILL.md), [`german-austrian-swiss-dach-genealogy`](../german-austrian-swiss-dach-genealogy/SKILL.md), [`dutch-flemish-benelux-genealogy`](../dutch-flemish-benelux-genealogy/SKILL.md), [`french-belgian-francophone-genealogy`](../french-belgian-francophone-genealogy/SKILL.md), [`russian-ukrainian-belarusian-and-baltic-genealogy`](../russian-ukrainian-belarusian-and-baltic-genealogy/SKILL.md), [`turkish-kurdish-persian-afghan-and-central-asian-genealogy`](../turkish-kurdish-persian-afghan-and-central-asian-genealogy/SKILL.md) (Bahá'ís), [`south-asian-subgroups-sikh-pakistani-bangladeshi-nepali-srilankan-genealogy`](../south-asian-subgroups-sikh-pakistani-bangladeshi-nepali-srilankan-genealogy/SKILL.md) (Parsis/Zoroastrians), [`dna-genetic-genealogy-methodology`](../dna-genetic-genealogy-methodology/SKILL.md), and [`evidence-citation-and-gps-proof-writer`](../evidence-citation-and-gps-proof-writer/SKILL.md).

---

## Dependencies

- `uv` (to run `scripts/religious_minorities_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, guarded by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/religious_minorities_ratelimit.lock`).

---

## Quick Start (`uv run`)

```bash
# 1. Live Official UK Gazettes (Huguenot naturalisations/denizations, Quaker/Moravian trusts & estates)
uv run scripts/religious_minorities_cli.py uk-gazette-minorities \
  --query "Society of Friends" --scope quaker-friends --limit 5 --output /tmp/gaz_quaker.json

# 2. Live Dutch KB Delpher SRU (Doopsgezinden/Mennonites, Waalse Kerk/Walloons & Hernhutters + :ocr full text)
uv run scripts/religious_minorities_cli.py delpher-mennonite-walloon \
  --query "Doopsgezind" --region doopsgezind-mennonite --year-min 1850 --year-max 1940 \
  --fetch-ocr 1 --limit 5 --output /tmp/delpher_mennonite.json

# 3. Live Internet Archive (Hinshaw Quaker, Huguenot Society of London, Strassburger-Hinke, Moravian, Doukhobor)
uv run scripts/religious_minorities_cli.py ia-religious-minorities \
  --query "Hinshaw" --scope quaker-hinshaw --limit 5 --output /tmp/ia_hinshaw.json

# 4. Live NARA Catalog v3 (WWI/WWII Conscientious Objectors, Mennonite/Molokan/Quaker/LDS files)
uv run scripts/religious_minorities_cli.py nara-minorities \
  --query "Conscientious Objector" --scope conscientious-objector --limit 5 --output /tmp/nara_co.json

# 5. Exact Pre/Post-1752 Quaker Ordinal Date & Weekday Converter + Monthly Meeting Checklist
uv run scripts/religious_minorities_cli.py quaker-date-and-meeting \
  --day 15 --month 11 --year 1720 --action removal --output /tmp/quaker_1720.json

# 6. Deterministic 70+ Term Sectarian Glossary & Minute-Book Snippet Decoder
uv run scripts/religious_minorities_cli.py decode-sectarian-records \
  --term "rocf mou" --denomination quaker --output /tmp/decode_quaker.json

# 7. Deep 9-Denomination Archival Router
uv run scripts/religious_minorities_cli.py route-denomination \
  --denomination moravian-lebenslaufe --output /tmp/route_moravian.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

Every source below is strictly labeled as either `VERIFIED` (live HTTP 200 JSON/XML API in this skill's CLI) or `DOCUMENTED` (authoritative physical, microfilmed, or browser-interactive repositories—never fabricated as live CLI output).

| Source / CLI Subcommand | Coverage & Record Classes | Status | Access & Verification Notes |
|---|---|---|---|
| `uk-gazette-minorities` (`thegazette.co.uk/all-notices/notice/data.json`) | **Official UK Gazettes** (London, Edinburgh, Belfast `1665–present`) — Huguenot/Walloon naturalisations & denizations, Quaker/Moravian/Dissenting Meeting House charity trusts, nonconformist estates | `VERIFIED` | Live HTTP 200 JSON API (no key). Historical pre-1950 notices commonly report `category: null`. |
| `delpher-mennonite-walloon` (`jsru.kb.nl/sru/sru`, `DDD_artikel`) | **Dutch KB Delpher SRU** — *Doopsgezinden* (Mennonites), *Waalse Kerk* / *Église Wallonne* (Walloons/Huguenots), *Hernhutters* (Zeist/Suriname Moravians) & *Kwakers* | `VERIFIED` | Live HTTP 200 XML SRU API (no key). Uses CQL `date >= YYYY AND date <= YYYY` (**never** `date within`). Pass `--fetch-ocr N` for `:ocr` full text. |
| `ia-religious-minorities` (`archive.org/advancedsearch.php`) | **Internet Archive** — Hinshaw's *Encyclopedia of American Quaker Genealogy*, *Huguenot Society of London* Quarto Series, Strassburger-Hinke *Pennsylvania German Pioneers*, Moravian diaries, *Millennial Star*, Waldensian & Doukhobor reports | `VERIFIED` | Live HTTP 200 JSON API (no key); returns item metadata and `_djvu.txt` full-text links. |
| `nara-minorities` (`catalog.archives.gov/proxy/v3/records/search`) | **US NARA Catalog v3** — WWI/WWII Conscientious Objectors (`RG 163`, `RG 147` CPS, `RG 153` JAG), Grant's Quaker BIA Peace Policy (`RG 75`), Mennonite/Molokan/Doukhobor INS & Customs manifests (`RG 85`, `RG 36`), Utah Territory (`RG 29`/`48`/`21`) | `VERIFIED` | Live HTTP 200 JSON API (no key). CLI strips Boolean punctuation for WAF safety and rejects HTML SPA fallbacks. |
| **Swarthmore, Haverford & Friends House London (`RG 6`)** | Original US & UK Quaker Monthly Meeting minutes (Men's & Women's!), marriage certificates with witness columns, `RG 6` pre-1837 UK registers | `DOCUMENTED` | Many digitized on FamilySearch / Ancestry (*U.S. Quaker Meeting Records*) & TNA Discovery (`RG 4`/`5`/`6`/`8`). Always read original minutes beyond Hinshaw abstracts! |
| **Bern *Staatsarchiv* (*Täuferkammern*), Lancaster/Goshen/Bluffton MHL** | Swiss *Täufer* expulsion/confiscation rolls, Palatinate/Alsace *Mennonitenlisten*, *Ausbund* Bibles, Gingerich & Kreider (*AAMG*) | `DOCUMENTED` | Core primary/compiled repositories for Amish & Swiss-South German Mennonites; consult regional German/Swiss/PA archival catalogs. |
| **West Prussia *Kirchenbücher*, Odessa *Fond 6*, `EWZ` (NARA `T81`) & `GRANDMA`** | *Plautdietsch* Mennonite Vistula Delta church books, *Chortitza*/*Molotschna* censuses (`1835`+), 1943 *EWZ* dossiers & `GRANDMA` (`GM#`) | `DOCUMENTED` | Mennonite Heritage Archives (Winnipeg), Bethel College MLA (KS), FamilySearch films & Bundesarchiv/NARA `T81`. Verify `GRANDMA` links with primary citations! |
| **Moravian Archives (Bethlehem PA, Winston-Salem NC, Herrnhut, Zeist, Fulneck)** | Autobiographical ***Lebensläufe*** (death memoirs), Choir (*Chor*) diaries, *Gemeinrat* & *Gottesacker* burial maps | `DOCUMENTED` | Unmatched first-person primary biographies (18th c. mostly German *Kurrentschrift*); Bethlehem & Herrnhut host searchable memoir catalogs online. |
| **SHPF Paris, *Fichier Wallon* (CBG/Leiden) & *Archives Nationales* Series `TT`** | Pre-1685 French *Registres Pastoraux*, *Désert* registers, 2M-card *Fichier Wallon*, *Bourses Françaises* (Geneva/Lausanne) & *Franschhoek* VOC rolls | `DOCUMENTED` | Essential for bridging 1685 Huguenot refugees from England/Netherlands/Germany/US/SA back to exact French *provinces* and *temples*. |
| ***Tavola Valdese* (Torre Pellice), Brethren (Elgin IL), Schwenkfelder (Pennsburg PA)** | Piedmont Waldensian French/Italian registers, *Colonia Valdense* (Uruguay), Valdese NC, Brethren *Gospel Messenger*, 1734 *St. Andrew* Schwenkfelder records | `DOCUMENTED` | Consult denominational historical libraries and Italian *Antenati* / FamilySearch microfilms. |
| **LDS Church History Library, *Overland Travel*, *Saints by Sea*, LAC Doukhobor & Mexico *Registro Civil*** | *Perpetual Emigrating Fund* (PEF), *ECIF*, 1899 Canadian Doukhobor ship lists (`SS Lake Huron` etc.), Boyle Heights/Guadalupe Valley Molokan books | `DOCUMENTED` | Cross-link Library and Archives Canada (LAC), Utah State Archives, and Baja California *Registro Civil* (FamilySearch). |

---

## Nine Religious-Minority Playbooks

### 1. Quakers (Religious Society of Friends)
- **Migration Spine:** 1650s UK/Ireland/Barbados → Pennsylvania/West NJ/Maryland/Rhode Island/Long Island → Shenandoah Valley (Hopewell VA) → Piedmont NC (Cane Creek, New Garden) → Ohio/Indiana (Whitewater)/Iowa/Kansas.
- **Signature Workflow (`quaker-date-and-meeting` & `decode-sectarian-records`):**
  - Follow **Certificates of Removal** (`gct` outgoing → `rocf`/`prcf` incoming) in **both** Men's and Women's Monthly Meeting minutes.
  - Decode **`mou`** (Married Out of Unity — non-Quaker spouse) vs **`mcd`** (Married Contrary to Discipline — two Quakers without oversight). A `mou` disownment (`dis`) is a **lead, not a dead end**: search county marriage bonds and neighboring churches within 12 months prior!
  - Check **both Hicksite and Orthodox** minute books after the **1827–1828 Separation**, and spot hidden Quakers in secular county courts via **"solemnly affirmed"** (refusal to swear oaths).
- **Pre/Post-1752 Quaker Ordinal-Month Trap (`quaker-date-and-meeting`):**
  - **Pre-1752 (Julian Old Style):** Year began **25 March (Lady Day)** = **1st Month (March)**; 10th Month = December; **11th Month = January**; **12th Month = February**. Thus `15th of 11th mo 1720` = **`15 January 1720/21 OS`** = **`26 January 1721 NS`** (NOT November 1720!).
  - **1751 Short Year:** 1751 ran only from 25 March (1st Month) to 31 December (10th Month). **1 January 1752** became **1st of 1st Month 1752**, and **3–13 September 1752** were skipped when Britain adopted the Gregorian calendar.
  - Always cross-verify Quaker weekdays (`First Day` = Sunday through `Seventh Day` = Saturday) using `quaker-date-and-meeting --weekday`.

### 2. Amish & Swiss-South German Mennonites
- **Migration Spine:** Canton Bern (Emmental, Thun) & Zurich → Palatinate (*Kurpfalz*, *Zweibrücken*), Kraichgau, Alsace (*Ste-Marie-aux-Mines/Markirch* 1693 Amish split), Montbéliard → Lancaster/Berks/Somerset/Mifflin PA → Ohio/Indiana/Iowa/Ontario.
- **Key Records:** Swiss *Täuferkammern* (expulsion/confiscation tribunals), Palatine/Alsace *Mennonitenlisten* (*Schutzgeld* tax & noble *Hof* leases), Strassburger-Hinke *Pennsylvania German Pioneers* (affirmation lists via `ia-religious-minorities`), *Ausbund* & *Martyrs Mirror* German *Fraktur* flyleaves, and Gingerich & Kreider's *Amish and Amish Mennonite Genealogies* (AAMG).
- **Crucial Rule:** Practicing Amish/Mennonites practiced **adult believer's baptism (`Bejaardendoop`)**—never expect infant baptismal entries in parish books! Disambiguate identical names (*Jacob Yoder*, *Christian Miller*) via township deeds, Orphans' Court partitions, and spouse's family.

### 3. Dutch-Prussian-Russian (*Plautdietsch*) Mennonites (and Hutterites)
- **Migration Spine:** Netherlands (Friesland, Groningen, *Doopsgezinden*) & Flanders → Vistula Delta / West Prussia (Danzig, Tiegenhagen, Elbing, Heubuden, Rosenort) → Imperial Russia (*Chortitza* 1789 & *Molotschna* 1804 colonies, Ukraine) → **1874 *Kanadier* Exodus** (Manitoba East/West Reserves, Kansas/Nebraska/Dakotas) → **1920s *Russländer* & Mexico (*Cuauhtémoc*)/Paraguay (*Menno*, *Fernheim*)/Brazil** + **1943 *EWZ*** WWII resettlement.
- **Key Records:** Live **`delpher-mennonite-walloon --region doopsgezind-mennonite`**, West Prussian *Kirchenbücher*, Odessa State Archive *Fond 6*, 1835 *Molotschna* Census, NARA `RG 85`/`RG 36` (`nara-minorities --scope mennonite-amish`), NARA `T81` *EWZ* dossiers, and the *GRANDMA* database (`GM#`—use strictly as a finding aid to verify primary records!).
- **Distinction Alert:** Do **not** conflate Swiss-South German *Pennsylvania Dutch* Amish/Mennonites with *Plautdietsch* Dutch-Prussian-Russian Mennonites (*Friesen*, *Penner*, *Dyck*, *Wiebe*, *Klassen*, *Reimer*) or with **Hutterites** (Tyrolean/Moravian communal Anabaptists → Ukraine → 1874 Dakotas → Alberta/Manitoba).

### 4. Moravians (*Herrnhuter Brüdergemeine* / *Unitas Fratrum*)
- **Gold-Standard Record — *Lebensläufe*:** Moravians wrote first-person spiritual autobiographies read at their funeral (*Heimgang*), frequently naming exact European birth villages, parents, trades, and transatlantic voyages—archived at **Bethlehem PA, Winston-Salem NC (Wachovia), Herrnhut (Saxony), Zeist (Netherlands), and Fulneck (Yorkshire UK)**.
- **Additional Structure:** Trace **Choir (*Chor*)** diaries (Single Brethren, Single Sisters, Married), *Gemeinrat* / *das Los* (marriage/transfer by lot), and **Gottesacker** cemeteries—where graves are ordered chronologically by **Choir**, **not** husband-wife family plots! Early PA/NC/Caribbean Moravian registers are written in German *Kurrentschrift*, including 1732+ Caribbean/Suriname mission books naming enslaved converts.

### 5. Huguenots & Walloons
- **Two Distinct Waves:**
  1. **1560s–1670s Walloons** from Spanish Netherlands (Hainaut, Artois, Flanders) settling England (Canterbury, Norwich, Threadneedle St.), Leiden/Amsterdam (*Waalse Kerk*), Mannheim (Palatinate), and New Netherland / **New Paltz NY (`1677 Douze Patentees`)**.
  2. **1685 Revocation of the Edict of Nantes (*Fontainebleau*)** (~200,000+ French refugees) fleeing *dragonnades* & *galères* into Netherlands (*Fichier Wallon* / `delpher-mennonite-walloon`), England (`uk-gazette-minorities`, *Huguenot Society of London* Quarto Series via `ia-religious-minorities`, *Denizations*, *Royal Bounty*), Ireland (**Portarlington**, Dublin), Brandenburg-Prussia (**1685 Edict of Potsdam** / Berlin *Französische Kolonie*), Switzerland (*Bourses Françaises*), South Africa (**1688 *Franschhoek***), and Colonial America (**New Rochelle NY**, **Manakintown VA 1700**, **Charleston / French Santee SC**).
- **French Recovery Trick:** Many forced converts stayed in France as ***Nouveaux Convertis* (`NC`)** in Catholic parish registers or married secretly in the ***Église du Désert*** (1685–1787, legalized by the **1787 Edict of Tolerance**). Refugees who escaped signed a ***reconnaissance*** in London/*Waalse Kerk* consistories—often stating their exact French hometown!

### 6. Waldensians (*Vaudois* / *Valdesi*)
- Rooted in Piedmont Alpine valleys (**Torre Pellice**, *Valli Valdesi*, *Archivio della Tavola Valdese*). Track the 1686 expulsion & **1689 *Glorieuse Rentrée*** → Württemberg/Hesse *Waldenserorte* (Pinache, Perouse, Walldorf) → **1858 *Colonia Valdense* (Uruguay)** / Argentina → **1893 Valdese, Burke County, North Carolina**. Watch the **French-to-Italian** language shift in Piedmont books prior to 1866!

### 7. Church of the Brethren (*Dunkards/Tunkers*), Schwenkfelders & Ephrata Cloister
- **Schwarzenau Brethren (1708):** Alexander Mack → Krefeld → Germantown PA (1719/1729) → PA/MD/VA/OH/IN (*Gospel Messenger* obituaries, Brethren Historical Library Elgin IL; adult immersion = no infant baptisms).
- **Ephrata Cloister (1732, Lancaster Co. PA):** Distinguish celibate monastic *Solitary* members from married *Householders* (*Chronicon Ephratense*).
- **Schwenkfelders:** Lower Silesia → Berthelsdorf/Herrnhut (1726–1734) → Philadelphia *St. Andrew* (Sep 1734) → Montgomery/Berks PA (Schwenkfelder Library Pennsburg PA; Brecht 1923 *Genealogical Record*).

### 8. LDS / Mormon Pioneers
- Trace European converts via **Saints by Sea** (Liverpool/Hamburg/Copenhagen ship lists), **Perpetual Emigrating Fund (PEF, 1849–1887)** ledgers, **Millennial Star** (`ia-religious-minorities --scope lds-pioneer`), **Mormon Pioneer Overland Travel (1847–1868)** wagon/handcart companies, Nauvoo/Winter Quarters/Utah Territory censuses & BLM homesteads (`nara-minorities --scope lds-pioneer-territories`), and pre-1890 plural-marriage court files (`RG 21` Edmunds-Tucker).

### 9. Doukhobors, Molokans, Old Believers, Bahá'ís & Parsis
- **Russian Sectarians:** Excluded from standard Russian Orthodox *Metricheskie Knigi*! Trace Imperial Russian exile to Transcaucasia (*Molochnye Vody* → Georgia/Azerbaijan/**Kars Oblast**, 1841–1878) → **1899 Saskatchewan/BC Canada** (Doukhobors, *SS Lake Huron*/*Lake Superior*) and **1904–1911 Los Angeles / Boyle Heights & Guadalupe Valley, Baja California, Mexico** (*Molokans* via `nara-minorities --scope doukhobor-molokan`). Watch the **Kars Oblast** border-shift trap (`"Russia"` vs `"Armenia"` vs `"Turkey"` on US manifests!) and Harbin/IRO paths for **Old Believers** (*Starovery* → Oregon/Alaska/Brazil).
- **Bahá'ís & Parsis:** Cross-link to `turkish-kurdish-persian-afghan-and-central-asian-genealogy` / `persian-azerbaijani-caucasus-jewish-genealogy` (Iranian Bahá'ís, Solar Hijri/Badíʻ dates) and `south-asian-subgroups-sikh-pakistani-bangladeshi-nepali-srilankan-genealogy` (Parsis/Iranis, `-walla`, *Parsi Prakash*, *Atash Behram*).

---

## Mandatory Firewalls (Privacy, Endogamy & Anti-Myth)

1. **STRICT LIVING-PRIVACY FIREWALL (ESPECIALLY OLD ORDER COMMUNITIES):**
   - **Never** publish living individuals' names, exact birthdates, Social Security/A-Files, church-district rosters, addresses, or photographs for contemporary **Old Order Amish, Old Order Mennonite, Hutterite, Doukhobor, Old Believer, or persecuted modern minorities (e.g., Iranian Bahá'ís)**. Redact living persons (`<100` years without verified death) in all public outputs.
2. **ENDOGAMY & PEDIGREE-COLLAPSE FIREWALL:**
   - Multi-century intermarriage inside Lancaster/Holmes Amish, *Chortitza*/*Molotschna* Mennonites, Piedmont Waldensians, and Colonial Quakers creates **pedigree collapse** and inflates autosomal DNA cM totals (a 3rd/4th cousin may share 1st/2nd-cousin cM across multiple shared ancestors!). Always triangulate with `dna-genetic-genealogy-methodology`.
3. **ANTI-MYTH FIREWALLS:**
   - **"Three Brothers" Myth (`FALSE`):** Reject unsourced legends of "three Huguenot/Amish/Quaker brothers arriving together" unless proven by passenger manifests, wills, and European origin records.
   - **Fake Huguenot Noble `de` Prefix (`FALSE`):** Do not invent aristocratic châteaux or `de` particles for French artisan/weaver refugees without primary *Registre Pastoral* or *reconnaissance* evidence.
   - **Pre-1752 Quaker Month Off-by-Two Error:** Never read `11th Month 1720` as November 1720—always run `quaker-date-and-meeting`.
   - **"Quakers Never Served in Wars" (`FALSE`):** Many Quakers fought in the American Revolution ("Fighting Quakers" / Free Quakers) or Civil War—getting disowned (`dis`), which appears directly in Monthly Meeting minutes!
   - **Compiled Database Trap (`GRANDMA` / `ECIF` / `AAMG`):** Treat `GRANDMA` (`GM#`), `ECIF`, and unsourced online trees as **hypotheses/finding aids** until each link is verified against primary church, census, land, probate, or ship records.

---

## Rate Limiting & Attribution

- Cross-process file-locked `1 req/s` polite HTTP ceiling (`/tmp/religious_minorities_ratelimit.lock`) with explicit `User-Agent`.
- Developed under the Apache License, Version 2.0 (`LICENSE` and `NOTICE`).

## Open Bulk Cape Huguenot Historical Dataset (`DOCUMENTED`)

- **Cape Historical Data Repository (`https://zenodo.org/records/23935169`, CC-BY-4.0, 31.3 MB, Stellenbosch LEAP Lab):** Open demographic tables bridging 1688 French Huguenot refugees at Franschhoek/Drakenstein with Cape Colony church and tax rolls.
