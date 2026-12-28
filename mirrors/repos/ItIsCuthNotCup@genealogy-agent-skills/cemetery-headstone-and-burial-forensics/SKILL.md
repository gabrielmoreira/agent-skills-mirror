---
name: cemetery-headstone-and-burial-forensics
description: >-
  Forensic cemetery, headstone, and burial-record workflow that goes far beyond
  crowdsourced Find a Grave bios. Queries live HTTP-200 verified burial APIs
  (HistoricGraves.com Irish GPS headstone surveys & full epitaphs, Wikidata
  MediaWiki API for cemetery coordinates/P2025 & burial claims P119/P535/P4359,
  and Internet Archive digitized cemetery transcriptions & municipal burial
  permits), computes exact calendar-accurate vs. 19th-century 8870 Formula
  birth dates from headstone ages, decodes 75+ Hebrew, Latin/English,
  fraternal/military emblems (GAR, IOOF, WOW, F&AM, OES, KofC, AOH, etc.), and
  executes the Beyond-Find-a-Grave Sextons & Lot-Card Escalation Protocol.
---

# Cemetery, Headstone & Burial Forensics

## Overview
A headstone photograph on a crowdsourced website is the **beginning** of burial research, not the end:
1. **Live Open Burial Archives (`VERIFIED`):** Search GPS-tagged Irish graveyard surveys (`historicgraves`), Wikidata cemetery/burial identifiers (`wikidata-cemetery`), and digitized town burial permits, sexton ledgers, and DAR/historical-society gravestone books on Internet Archive (`archive-cemetery`).
2. **Stonecutter Chronology Forensics (`tombstone-calc`):** Compute **both** real Gregorian calendar subtraction and the 19th-century **8870 Formula** (30-day-month stonecutter arithmetic) to bracket true birth dates within `±3` days for parish baptism searches.
3. **Epitaph, Hebrew & Fraternal Emblem Decoding (`decode-epitaph`):** Decode **75+** Hebrew inscriptions (`פ״נ`, `תנצב״ה`, `בן/בת`, `הכהן`, `הלוי`, `ר׳`, `הי״ד`), Latin/English legal terms (`Consort of` vs. `Relict of`, `Æt.`, `Ob.`, `H.I.S.`, `Párvulo`), fraternal/military emblems (`GAR`, `IOOF/FLT`, `WOW`, `F&AM/AF&AM`, `OES`, `KofC`, `AOH`, `OSIA`, `VFW`, `DAR`), and Victorian motifs — routing each directly to surviving lodge, insurance, or military archives.
4. **Beyond-Find-a-Grave Escalation (`cemetery-escalation`):** Obtain **Plot/Lot Ownership Cards**, **Full Lot Interment Lists** (exposing unmarked graves and married sisters buried under married surnames), funeral-home ledgers, and burial/transit permits.

## Dependencies
- `uv` (to run `scripts/cemetery_forensics_cli.py`, Python `>=3.10` stdlib-only)
- Pair with `ulster-scots-genealogy`, `jewish-holocaust-and-diaspora-genealogy`, `us-vital-census-bridge`, and `open-archives-and-books`.

## Quick Start
```bash
# 1. Search HistoricGraves.com (and extract full verbatim epitaph + GPS from /grave pages)
uv run scripts/cemetery_forensics_cli.py historicgraves \
  --query "Sullivan" --fetch-details --max-details 2 --limit 5 --output /tmp/hg_sullivan.json

# 2. Query Wikidata for cemetery GPS, official website & Find a Grave ID (P2025) or person burial (P119/P535)
uv run scripts/cemetery_forensics_cli.py wikidata-cemetery \
  --query "Green-Wood Cemetery" --mode cemetery --limit 5 --output /tmp/wd_greenwood.json

uv run scripts/cemetery_forensics_cli.py wikidata-cemetery \
  --query "Leonard Bernstein" --mode person --limit 5 --output /tmp/wd_bernstein.json

# 3. Search Internet Archive for digitized burial permits, sexton logs & gravestone books
uv run scripts/cemetery_forensics_cli.py archive-cemetery \
  --place "Boston" --limit 10 --output /tmp/ia_boston_burials.json

# 4. Calculate birth date using BOTH Exact Calendar subtraction & the 19th-Century 8870 Formula
uv run scripts/cemetery_forensics_cli.py tombstone-calc \
  --death-date 1888-04-01 --years 42 --months 5 --days 5 --output /tmp/birth_calc.json

# 5. Decode Hebrew, Latin, fraternal & Victorian gravestone inscriptions
uv run scripts/cemetery_forensics_cli.py decode-epitaph \
  --text "פ״נ הרב משה בן יצחק הכהן ז״ל תנצב״ה | Relict of John Smith, WOW Tree Stump, GAR Post 12, Æt. 64" \
  --output /tmp/epitaph_decoded.json

# 6. Generate Beyond-Find-a-Grave Sexton & Burial Escalation Plan
uv run scripts/cemetery_forensics_cli.py cemetery-escalation \
  --country US --has-stone no --cemetery-name "Mount Moriah" --deceased-name "John Doe" --death-year 1894 \
  --output /tmp/escalation.json
```

## Burial Archives Playbook (`VERIFIED` vs. `DOCUMENTED`)

| Source / Portal | Status | Coverage & CLI / Access Pattern | Evidentiary Notes |
|---|---|---|---|
| **HistoricGraves.com** | `VERIFIED` (HTTP 200) | Irish community graveyard surveys, verbatim multi-line epitaphs, stonemasons & GPS (`historicgraves`) | Primary stone transcription + GPS coordinates on `/grave` pages. |
| **Wikidata MediaWiki API** | `VERIFIED` (HTTP 200) | Cemeteries (`P625` GPS, `P856` sexton URL, `P2025` Find a Grave cemetery ID) & buried figures (`P119`, `P535`, `P4359`) (`wikidata-cemetery`) | Rapidly resolves cemetery coordinates, official sites, and cross-IDs. |
| **Internet Archive** | `VERIFIED` (HTTP 200) | Town burial permits, sexton registers, DAR/historical gravestone transcription volumes (`archive-cemetery`) | Captures pre-erosion 1890s–1940s stone readings before marble weathered flat. |
| **US VA Nationwide Gravesite Locator** | `DOCUMENTED` (JS/Dynatrace portal) | National Cemeteries, state veterans cemeteries & VA markers in private cemeteries (`https://gravelocator.cem.va.gov/ngl/`) | Query interactively in browser; raw HTTP clients receive a system-busy JS page. |
| **Find a Grave** | `DOCUMENTED` (Portal only) | Global crowdsourced memorials (`https://www.findagrave.com/`) | Stone **photos** = secondary evidence; user-typed bios **without** photos/citations = unproven Grade C/D leads. |
| **BillionGraves** | `DOCUMENTED` (Portal only) | GPS-pinned gravestone photos (`https://billiongraves.com/`) | Strong GPS pins; verify dates against sexton & civil records. |
| **JOWBR (JewishGen)** | `DOCUMENTED` (Login required) | Global Jewish cemeteries + Chevra Kadisha indexes (`https://www.jewishgen.org/databases/cemetery/`) | Essential for Eastern European, Holocaust-era & landsmanshaft plots. |
| **Interment.net** | `DOCUMENTED` (Portal only) | Volunteer cemetery transcriptions worldwide (`https://www.interment.net/`) | Cross-check original sexton ledgers for omitted/unmarked graves. |

## Tombstone Arithmetic: Exact Calendar vs. 8870 Formula (`tombstone-calc`)
When a 19th-century headstone states `"Died April 1, 1888, aged 42 yrs, 5 mos, 5 days"`:
- **Exact Calendar Subtraction:** Steps backward using real Gregorian month lengths (`28/29/30/31` days) and leap years → `1845-10-27`.
- **19th-Century 8870 Formula:** Treats every month as **30 days** (`YYYYMMDD - YYMMDD`, subtracting `8800` when borrowing a year of 12 months instead of 100, and `70` when borrowing a month of 30 days instead of 100 — combined constant `8870`):
  `18880401 - 420505 = 18459896; 18459896 - 8870 = 18451026` → `1845-10-26`.
- **Why they differ by 1–3 days:** Stonecutters and parish clerks routinely calculated ages assuming 30-day months, or rounded partial days/months across February (`28`/`29` days) and `31`-day months. Always search baptismal registers `±3` days around **both** dates!

## Epitaph, Hebrew & Fraternal Emblem Cheat-Sheet (`decode-epitaph`)

### Hebrew / Jewish Gravestone Markers
| Marker | Meaning | Genealogical & Archival Action |
|---|---|---|
| `פ״נ` / `פ״ט` | *Po Nikbar* ("Here lies buried") / *Po Tamun* | Opening marker; immediately precedes deceased's Hebrew given name. |
| `תנצב״ה` | *Tehi Nishmato/ah Tzerurah BiTzror HaChaim* (1 Sam 25:29) | Closing blessing; Hebrew death date sits immediately **above** it. |
| `בן` / `בת` | *Son of* / *Daughter of* | **Patronymic goldmine:** reveals father's Hebrew given name (cuts through married & Americanized surnames!). |
| `הכהן` / `כ״ץ` | *HaKohen* (Priestly line; **Blessing Hands** carving) | Inherited strictly along Y-DNA patrilineal line; distinguishes unrelated families sharing a surname. |
| `הלוי` / `סג״ל` | *HaLevi* (Levite line; **Pitcher & Basin** carving) | Strict patrilineal Levite inheritance. |
| `ר׳` | *Reb* ("Mr." / respected layman) | **NOT necessarily an ordained rabbi!** Check for `הרב` or `מוהר״ר` before claiming rabbinic ancestry. |
| `ז״ל` / `ע״ה` | *Of blessed memory* / *Peace be upon them* | If attached to the **father's** name, proves the father was already dead when this stone was cut! |
| `הי״ד` | *Hashem Yikom Damo/Damah* ("May God avenge their blood") | **Murder, pogrom, or Holocaust victim** — check Yad Vashem, Arolsen, and Yizkor books (often a cenotaph!). |
| Broken Candle | Jewish woman's grave (Shabbat candles / life cut short) | Check Chevra Kadisha women's burial rolls by plot coordinates. |

### Latin & Historic English Terms
- **`Relict of [Name]`** vs. **`Consort of [Name]`**: **`Relict`** = surviving **widow** (husband died FIRST); **`Consort`** = wife who died **BEFORE** her husband (husband was still living — look for his remarriage!).
- **`Æt.` / `Aetatis suae`**: *"in the [X]th year of his/her age"* often meant `X - 1` completed years!
- **`H.I.S.` / `H.S.E.`** (*Here lies buried*), **`Ob.`** (*Died*), **`Nat.`** (*Born*), **`Sep.`** (*Buried* — burial date, not death date!), **`S.M.`** (*Sacred to the Memory* — verify body is actually buried there and not a cenotaph!), **`Párvulo/a`** (child under ~7 in Hispanic Catholic registers), **`Fecit`** (stonecarver's signature).

### Fraternal & Military Emblems -> Surviving Membership Archives
| Emblem | Organization | Surviving Primary Archive to Pull |
|---|---|---|
| `GAR` | Grand Army of the Republic (Union Civil War) | GAR Post Descriptive Books (birthplace & unit!), state Encampment Death Rolls, NARA Civil War Pensions. |
| `UCV` / `SCV` / `UDC` | United Confederate Veterans / Sons / Daughters | State Confederate Pension Applications (State Archives, NOT NARA!) & UDC lineage files. |
| `DAR` / `SAR` | Daughters / Sons of the American Revolution | DAR Genealogical Research System (GRS) & SAR Patriot Research System lineage papers. |
| `IOOF` / `FLT` | Odd Fellows (*Friendship, Love, Truth* — Three Links) | State Grand Lodge minute books, initiation ledgers (record birthplace/age!) & Odd Fellows Home files. |
| `WOW` / `MWA` | Woodmen of the World (carved tree stump!) / Modern Woodmen | **Life-insurance death claim files** & beneficiary applications (WoodmenLife Omaha / MWA Rock Island). |
| `F&AM` / `AF&AM` / `OES` | Freemasons / Order of the Eastern Star | **State/National Grand Lodge card indexes** (initiation, birth date, occupation, death/dimit!). |
| `KofC` / `AOH` / `OSIA` | Knights of Columbus / Hibernians / Sons of Italy | Local council/division death-benefit ledgers & Supreme/Grand Lodge heritage archives. |
| `VFW` / `AL` | Veterans of Foreign Wars / American Legion | VA Form `40-1330` Headstone Applications, OMPF, & state WPA Veterans Grave Surveys. |

## Beyond-Find-a-Grave Escalation Protocol (`cemetery-escalation`)
When a burial is missing from online portals—or even when a headstone *is* found—escalate through four primary layers:
1. **Cemetery Sexton / Superintendent Office:** Never ask only for one ancestor's date! Request:
   - **Plot / Lot Ownership Card** (names the lot purchaser & heirs who inherited burial rights).
   - **Complete Lot Interment List** (exposes **unmarked infant/adult graves** and **married sisters** buried beside parents under married surnames!).
   - **Chronological Burial Register** (exact interment date, funeral home, last residence, cause of death, payer).
2. **Funeral Home / Undertaker Ledgers:** Trace via the death certificate's undertaker line or State Funeral Directors Association to find who paid the bill, exact parents, and out-of-town shipping records.
3. **Municipal Burial, Transit & Disinterment Permits:** Essential when someone died away from home, arrived by rail/ship, or was later moved when an old churchyard closed.
4. **Newspaper Undertaker Notices & Sextons' Weekly Reports:** Often published even when families did not pay for an obituary.

## Traps & Anti-Hallucination Firewall
1. **"Consort of" vs. "Relict of" Trap:** Confusing these flips which spouse died first and ruins remarriage/probate searches.
2. **Carved Stone Dates Are Secondary Evidence:** Tombstones were routinely carved months, years, or decades after death (often from a child's faulty memory or eroded during re-carving). Never override a contemporary civil/parish/sexton record with a carved stone date without corroboration.
3. **Find a Grave User Bios Without Photos = Unproven Leads (`Grade C/D`):** Volunteer-typed parent links, maiden names, and birthplaces without a gravestone photo or primary citation are often copied from unsourced Ancestry trees.
4. **Hebrew `ר׳` (*Reb*) != Rabbi:** *Reb* was standard polite address ("Mr.") for ordinary laymen; only `הרב` or `מוהר״ר` indicates an ordained rabbi.
5. **German `Ruhefrist` (20–30 Year Grave Reuse):** Absence of a stone in Germany/Austria/Italy often means the grave lease expired and the stone was cleared—the historical *Belegungsbuch* / *Registro dei Seppellimenti* still survives in the cemetery office!
6. **Improved Order of Red Men (`IORM` / `T.O.T.E.`):** A non-Indigenous American fraternal lodge; do **not** misinterpret this emblem as Native American ancestry.

## Rate Limiting
All HTTP calls in `scripts/cemetery_forensics_cli.py` use a cross-process `fcntl` file lock (`/tmp/cemetery_forensics_ratelimit.lock`) enforcing a polite `1 req/s` ceiling.
