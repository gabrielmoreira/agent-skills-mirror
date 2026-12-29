---
name: historic-newspaper-ocr-and-obituary-mining
description: >-
  Evidence-first, Free-First historic newspaper OCR mining and obituary
  clue-extraction workflow. Queries 10 live HTTP-200 verified, 100% FREE open
  newspaper APIs across 8 subcommands — Library of Congress Chronicling America
  (20M+ US pages 1756–1963 with word-coordinate OCR snippet reconstruction,
  pinpoint IIIF article-crop JPEG downloads, official LOC_USER_AGENT allowlist
  onboarding via loc-access-guide, <=1 req/5s pacing & 1-hr 403/429 circuit
  breaker), Open-ONI Free State Newspaper Archives (PA Newspaper Archive PSU,
  Georgia Historic Newspapers GALILEO/UGA & Nebraska Newspapers UNL — full OCR +
  PDF/JP2 links!), Ohio Memory (204 open collections), National Library of
  Norway Newspapers (api.nb.no), Dutch Royal Library Delpher SRU (jsru.kb.nl
  DDD_artikel + OCR XML resolver), Internet Archive Historic Newspapers,
  Official UK Gazettes (1665–present), and Europeana Historic Texts — plus
  deterministic 19th-century OCR fuzzing, structured obituary clue extraction
  tagged CLUE_NEEDS_PRIMARY_VERIFICATION, and strict Dateline / Table-OCR /
  Column-Split / Coverture Traps Firewalls.
---

# Historic Newspaper OCR & Obituary Mining

## Overview
Historic newspapers often bridge brick walls that no census or vital index can solve alone — revealing **married sisters' surnames, exact Old-World villages, street addresses, estate heirs, lodge memberships, and migration timelines** decades before modern death certificates existed. Yet automated searches routinely fail because **19th-century newsprint OCR mangles letterforms (`rn↔m`, `cl↔d`, `u↔n`), splits hyphenated names across narrow columns, scrambles multi-column tables, and hides women under coverture (`Mrs. John Smith`)**.

This skill pairs **ten live HTTP-200 verified, 100% FREE historic-newspaper endpoints across 8 CLI subcommands** — including **Library of Congress Chronicling America (20M+ US pages with pinpoint IIIF column-crop JPEG downloads, official `LOC_USER_AGENT` allowlist flow, `<= 1 req/5s` pacing & 1-hour `403`/`429` circuit breaker)**, **Open-ONI Free State University Archives (Pennsylvania Newspaper Archive PSU, Georgia Historic Newspapers GALILEO/UGA, Nebraska Newspapers UNL)**, and **Ohio Memory** — with deterministic OCR-fuzz query generation, structured obituary clue extraction, and strict evidentiary traps firewalls.

## Dependencies
- `uv` (to run `scripts/newspaper_mining_cli.py`, 100% Python 3.10+ stdlib-only)
- Pair with `genealogy-gps-research` (proof standards), `surname-reverse-engineering` (dialect/Americanization drift), `open-archives-and-books` (reverse address, inside-book search & zero-Cloudflare `loc-sru`), `land-probate-and-fan-club-archaeology` (zero-Cloudflare `sanborn-s3`), `paleography-calendar-and-historical-currency` (`batch-htr-manifest` & `blind-htr-prep`), and `us-vital-census-bridge`.

## Quick Start
```bash
# 0. Official Library of Congress LOC_USER_AGENT allowlist guide, .env status & 1-hr breaker check
uv run scripts/newspaper_mining_cli.py loc-access-guide

# 1. LIVE Library of Congress Chronicling America (20M+ US pages, 1756-1963) + OCR snippet + pinpoint IIIF crop JPEG!
#    Honors LOC_USER_AGENT env var, <= 1 req/5s pacing, and shared 1-hr 403/429 circuit breaker
uv run scripts/newspaper_mining_cli.py loc-chronam \
  --query "Cuthbertson" --limit 5 --download-crops /tmp/crops --max-downloads 2 \
  --output /tmp/loc_chronam.json

# 2. LIVE Open-ONI Free State Newspaper Archives (PA Penn State, GA GALILEO, NE UNL — ZERO Cloudflare, full OCR + PDF/JP2!)
uv run scripts/newspaper_mining_cli.py open-oni-news \
  --state all --query "Cuthbertson" --year-min 1880 --year-max 1930 --limit 5

# 3. LIVE Ohio Memory (204 open CONTENTdm collections incl. 20+ Ohio historic newspapers & IIIF scans)
uv run scripts/newspaper_mining_cli.py ohio-memory-news \
  --query "Cuthbertson" --limit 5 --output /tmp/ohio_memory.json

# 4. Search National Library of Norway digitized newspapers (api.nb.no, 3.9M+ items)
uv run scripts/newspaper_mining_cli.py nb-no-newspapers \
  --query "Olsen" --digital-only --year-min 1890 --year-max 1930 --limit 10 \
  --output /tmp/nb_newspapers.json

# 5. Search Dutch Royal Library Delpher Historic Newspapers SRU (1618-1995)
uv run scripts/newspaper_mining_cli.py nl-delpher-sru \
  --query "Jansen" --article-type familiebericht --year-min 1890 --year-max 1925 \
  --fetch-ocr --limit 5 --output /tmp/delpher_hits.json

# 6. Search Internet Archive Historic Newspapers & Periodicals
uv run scripts/newspaper_mining_cli.py ia-newspapers \
  --query '"Smith" AND "died"' --scope newspapers --year-min 1880 --year-max 1930 \
  --limit 10 --output /tmp/ia_newspapers.json

# 7. Search Official UK Gazettes (London, Edinburgh & Belfast 1665-present)
uv run scripts/newspaper_mining_cli.py uk-gazette \
  --query "Cuthbertson" --edition all --start-year 1900 --end-year 1950 \
  --limit 10 --output /tmp/uk_gazette.json

# 8. Search Europeana Historic Texts & Newspapers
uv run scripts/newspaper_mining_cli.py europeana-newspapers \
  --query "Olsen" --country sweden --limit 10 --output /tmp/europeana_news.json

# 9. Generate 19th-c. OCR corruption variants + obituary/estate/social/address queries
uv run scripts/newspaper_mining_cli.py ocr-fuzz-query \
  --surname "Cuthbertson" --given "William" --spouse-given "John" \
  --town "Pittsburgh" --street-number "437" --street-name "Woodlawn Ave" \
  --output /tmp/ocr_queries.json

# 10. Extract structured clues & traps from raw obituary text (CLUE_NEEDS_PRIMARY_VERIFICATION)
uv run scripts/newspaper_mining_cli.py extract-obituary-clues \
  --text "DIED YESTERDAY — Mrs. John Smith, aged 74, in her 75th year, formerly of Belfast, survived by her sister Mrs. Mary Brown of 437 Woodlawn Ave. Interment at Homewood Cemetery. I.O.O.F. Lodge No. 12." \
  --publication-date "1914-03-12" --output /tmp/obit_clues.json
```

---

## Global Free vs. Paywalled Newspaper Portals (`VERIFIED` vs `DOCUMENTED`)

> Status tags reflect live probing from this environment: **`VERIFIED`** = directly tested HTTP 200 API returning live newspaper/notice results; **`DOCUMENTED`** = authoritative newspaper portal that is paywalled, API-key-gated, or Cloudflare/Turnstile/Altcha/Anubis/CAPTCHA-protected (use interactively in a browser or with a user-supplied key; never bypass).

| Portal / Archive | Coverage & Dates | Status | Access Notes & Genealogical Strength |
|---|---|---|---|
| **Chronicling America / Library of Congress (`loc.gov/collections/chronicling-america/?fo=json`)** | **US historic newspapers (1756–1963, 20M+ pages)** | `VERIFIED` | **FREE public-domain alternative to Newspapers.com for pre-1964 US press!** Live JSON search + `tile.loc.gov/text-services/word-coordinates-service` OCR snippet reconstruction + **pinpoint IIIF article-crop JPEG downloads (`pct:x,y,w,h`)**. Honors official **`LOC_USER_AGENT`** (`loc-access-guide`), `<= 1 req/5s` pacing & 1-hr `403`/`429` circuit breaker! |
| **Open-ONI Free State Archives (`open-oni-news`: `panewsarchive.psu.edu`, `gahistoricnewspapers.galileo.usg.edu`, `nebnewspapers.unl.edu`)** | **Pennsylvania, Georgia & Nebraska historic newspapers (1700s–2000s, millions of pages)** | `VERIFIED` | **100% FREE, ZERO-Cloudflare Open-ONI JSON APIs** (zero key, zero paywall) returning centered `ocr_eng` snippets + direct page, PDF & JP2 scan links! |
| **Ohio Memory (`ohiomemory.org`)** | **Ohio historic newspapers & local archives (204 open CONTENTdm collections)** | `VERIFIED` | Live HTTP 200 ZERO-Cloudflare CONTENTdm JSON + IIIF scans; strong Midwest obituary & small-town coverage. |
| **National Library of Norway (`api.nb.no`)** | Norway & Norwegian-American press (~3.9M+ `mediatype:aviser` items) | `VERIFIED` | Free HAL+JSON API; returns `accessAllowedFrom` (`EVERYWHERE` vs `NORWAY` IP Bokhylla) & IIIF manifests. |
| **KB Delpher SRU (`jsru.kb.nl`)** | Netherlands & Dutch East Indies/Suriname (**1618–1995**, 100M+ articles) | `VERIFIED` | Free SRU XML API (`x-collection=DDD_artikel`); supports `dc.type="familiebericht"` + live `:ocr` XML fetch! |
| **Internet Archive (`archive.org`)** | Global & US historical newspapers, city directories, serials | `VERIFIED` | Free `advancedsearch.php` JSON API across `collection:(newspapers OR newsstand)` + `_djvu.txt` OCR downloads. |
| **The Gazette (`thegazette.co.uk`)** | London, Edinburgh & Belfast Official Gazettes (**1665–present**) | `VERIFIED` | Free JSON API; statutory probate creditor notices, bankruptcies, military commissions, legal name changes. |
| **Europeana (`api.europeana.eu`)** | Pan-European historic newspapers & digitized texts | `VERIFIED` | Free JSON API (`wskey=api2demo` or `EUROPEANA_API_KEY`); aggregates European national libraries. |
| **Harvard `AmericanStories` & LC Labs Packages (`data.labs.loc.gov/packages/`)** | Bulk Chronicling America (`1774–1963`) & LoC research datasets | `DOCUMENTED` | **Zero-Cloudflare bulk downloads:** HuggingFace `dell-research-harvard/AmericanStories` (full-article layouts & OCR) and LC Labs bulk datasets (`data.labs.loc.gov/packages/`). |
| **Trove (`trove.nla.gov.au`)** | Australia historic newspapers (1803–1950s+) | `DOCUMENTED` | Free web UI; v3 API requires registered API key (`HTTP 401` without key). |
| **Papers Past (`paperspast.natlib.govt.nz`)** | New Zealand & Pacific newspapers (1839–1950s) | `DOCUMENTED` | Free web UI; Incapsula/bot challenge blocks automated CLI fetches. |
| **Austrian ANNO (`anno.onb.ac.at`)** | Austria-Hungary & Central Europe (1568–1950s) | `DOCUMENTED` | Free web UI; protected by Cloudflare Turnstile (`Sicherheitsüberprüfung`). |
| **California CDNC / NYS Historic Newspapers / Virginia Chronicle / Colorado / Illinois IDNC / Washington / Welsh Newspapers Online** | State/regional US & Wales free newspapers | `DOCUMENTED` | Free in interactive browser; protected by Cloudflare (`HTTP 403`) against automated requests. |
| **Portal to Texas History (`texashistory.unt.edu`) & ExploreUK (`exploreuk.uky.edu`)** | Texas & Kentucky newspapers | `DOCUMENTED` | Free in interactive browser; protected by Altcha / Anubis proof-of-work challenges. |
| **Swedish KB Svenska Tidningar (`tidningar.kb.se`)** | Sweden historic newspapers (1645–present) | `DOCUMENTED` | Interactive Nuxt/SSR portal; full online access limited to out-of-copyright issues (>115 years old). |
| **Hemeroteca Digital BNE (Spain) & BN Brazil** | Spanish & Brazilian historic press | `DOCUMENTED` | Free in browser; CAPTCHA / anti-bot gated (`DOCUMENTED`). |
| **Newspapers.com / GenealogyBank / NewspaperArchive / British Newspaper Archive** | Massive US, UK & Ireland commercial archives | `DOCUMENTED` | Commercial subscription paywalls — **always check FREE public library cards first** (most US/UK/AU/CA libraries provide free in-branch/remote NewsBank, ProQuest Historical Newspapers, Newspapers.com Library, or BNA!). |

---

## Official Library of Congress `LOC_USER_AGENT` Allowlist & Circuit Breaker Protocol

`www.loc.gov` occasionally returns HTTP `403` (Cloudflare) or `429` (rate limit) to automated clients — especially from cloud/shared IPs. **Never attempt to evade Cloudflare or rotate fingerprints!** Instead, use the **official Library of Congress Computational Data Services allowlist channel** (`loc-access-guide`):
1. **Request a Free Allowlisted User-Agent:** Submit a polite request at `https://ask.loc.gov/dataservices` (or email `compdataservices@ask.loc.gov`, subject `"loc.gov JSON/YAML API"`, describing your personal genealogy research and `<= 1 req/5s` pacing — typically approved overnight!). Run `uv run scripts/newspaper_mining_cli.py loc-access-guide` for a ready-to-paste request template.
2. **Secret Hygiene (`.env` Only):** Treat the LoC-issued User-Agent string as a per-user secret token — store it **only** in a git-ignored `.env` (`chmod 600 .env`, exported as `LOC_USER_AGENT`), **never** commit it, **never** pass it on a shared shell command line, and **always** keep it redacted in logs/outputs (handled automatically by `_mask_loc_ua`).
3. **Polite Pacing + Shared 1-Hour Circuit Breaker:** All `www.loc.gov` requests (`loc-chronam` and `sanborn-maps`) are serialized at **`<= 1 req/5s`** (`/tmp/loc_gov_5s_ratelimit.lock`) and share a persistent **1-hour circuit breaker** (`/tmp/loc_gov_circuit_breaker.json`). If `403` or `429` occurs, further requests halt automatically for 1 hour so you stay respectful and immediately pivot to **Zero-Cloudflare channels**: `open-oni-news`, `ohio-memory-news`, `ia-newspapers`, `open_archives_cli.py loc-sru` (`lx2.loc.gov/sru/lcdb`), `land_probate_cli.py sanborn-s3` (AWS Open Data S3), `data.labs.loc.gov/packages/`, and HuggingFace `dell-research-harvard/AmericanStories`.

---

## The 12 Highest-Yield Newspaper Columns for Brick-Wall Genealogy

1. **Obituaries & Paid Death Notices:** Distinguish editorial obituaries (biographical narrative, former towns, military/church service) from paid death notices (exact hour of death, street address, funeral home, cemetery, and exact names of siblings/in-laws).
2. ***Card of Thanks* Notices:** Placed 3–14 days after the funeral by the grieving family thanking neighbors, doctors, clergy, and pallbearers — frequently the **only** place naming married daughters, brothers-in-law, and out-of-town relatives together.
3. **Orphans' Court / Probate Citations & Estate Notices:** Statutory notices to *"heirs-at-law and next of kin"* often print exact current married names and distant cities/states of estranged siblings, plus executor/administrator names and death dates.
4. **Delinquent Tax, Sheriff Sales & Partition Suits:** When an intestate landowner's property was sold or partitioned, county weeklies printed every co-heir's name, widow's dower interest, and exact tract acreage.
5. ***"Personal / Local Briefs"*** (*"Locals"* / *"Town Topics"*):** 19th- and early-20th-century small-town papers printed 1-sentence social visits (*"Mrs. John Smith of Altoona is visiting her sister, Mrs. William Brown"*). These casually solve maiden-name and sibling brick walls decades before death certificates.
6. **Golden / Silver Wedding Anniversaries & Family Reunions:** 25th, 50th, and 60th anniversary write-ups routinely list the marriage year, officiant, bride's maiden surname, and all living children and grandchildren.
7. **Marriage Licenses, Banns & Wedding Reports:** Name the bride's parents' street address, best man/maid of honor (often siblings), and exact church/minister when civil marriage returns are missing.
8. **US Ethnic-Press & Foreign-Language Newspapers:** German (*Staats-Zeitung*), Norwegian (*Decorah-Posten*), Swedish (*Svenska Amerikanaren*), Polish (*Dziennik Związkowy*), Italian (*Il Progresso*), and Yiddish (*Forverts*) papers routinely preserved exact Old-World parish/village names and untranslated maiden surnames stripped out of English dailies.
9. **Fraternal Lodge, G.A.R. & Union *Resolutions of Respect*:** Published by Masons (`F. & A. M.`), Odd Fellows (`I.O.O.F.`), Knights of Pythias, `G.A.R.`, `W.R.C.`, Orange Lodges (`L.O.L.`), and Woodmen — pointing directly to fraternal death-benefit claims and pension files.
10. **Unclaimed Letter Lists & Hotel Arrivals:** Early-1800s post-office *"List of Letters Remaining Unclaimed"* proves an ancestor's presence in a frontier county between decennial censuses.
11. **Coroner's Inquests & Accident / Industrial Reports:** Testimony of neighbors, foremen, and boarding-house keepers provides exact street addresses and next-of-kin clues when no obituary was printed.
12. **Real Estate Transfers, Building Permits & Partnership Dissolutions:** Track exact move-in/move-out dates, father-son business ties, and legal name changes (e.g., *The Gazette* partnership notices).

---

## Historic Newspaper Traps Firewall

1. **The Dateline *"Died Yesterday"* Off-by-Weeks Trap:**
   - Weekly county newspapers and syndicated *"State News"* columns frequently reprinted items verbatim from earlier dailies or neighboring counties without updating relative time words.
   - *"Died yesterday"*, *"Thursday last"*, or *"the 12th inst."* in a Thursday weekly can refer to a death **2 to 14+ days earlier** (or last month if *"ult."* was misread). Always inspect the dateline (`SCRANTON, Pa., May 4.—`), publication frequency, and corroborate against civil/parish death records.
2. **Table-OCR Scrambling:**
   - Automated 1990s–2000s OCR engines routinely read **across** multi-column vital-statistics tables, ship lists, and tax rolls — merging Surname A with Age B or Street Address C. Never treat a search snippet as proof without inspecting the scanned column image (use `loc-chronam --download-crops` to pull the exact column!).
3. **Line-Break Hyphenation & Column-Edge Name Splits:**
   - Narrow 19th-century columns (~2 inches wide) frequently hyphenated surnames across lines (`Cuth- / bertson`). Full-word search queries miss these completely; always search split halves (`"Cuth"` `"bertson"`) or use `ocr-fuzz-query`.
4. **The Coverture (*"Mrs. John Smith"*) Firewall:**
   - Married women were routinely indexed under their husband's given name through the mid-20th century. Always query `"Mrs. <HusbandGiven> <Surname>"` and `"Mrs. <Initial>. <Surname>"` alongside the woman's own given name.
5. **The *"In His Nth Year"* Age Off-by-One Trap:**
   - *"In the 75th year of his age"* means **74 completed years old** (74 years + months/days into year 75), NOT age 75.
6. **Epistemic Rule (`CLUE_NEEDS_PRIMARY_VERIFICATION`):**
   - Newspaper notices are **secondary/hearsay** reports compiled from relatives, funeral directors, or reporters under deadline. Every extracted date, age, birthplace, and relationship MUST be tagged `CLUE_NEEDS_PRIMARY_VERIFICATION` until confirmed by civil vital records, probate files, church registers, or passenger manifests.

---

## Subcommands Reference (`scripts/newspaper_mining_cli.py`)

- **`loc-access-guide`**: Displays redacted `LOC_USER_AGENT` status, shared 1-hour circuit breaker status (plus `--clear-breaker`), a ready-to-paste `ask.loc.gov/dataservices` allowlist request template, `.env` security policy, and all zero-Cloudflare LoC channels.
- **`loc-chronam`**: Queries `https://www.loc.gov/collections/chronicling-america/?fo=json` (`VERIFIED` HTTP 200, 20M+ US pages 1756–1963) under `<= 1 req/5s` pacing + shared 1-hr 403/429 breaker + `LOC_USER_AGENT` support. Reconstructs local OCR snippets around query hits via `tile.loc.gov/text-services/word-coordinates-service` and downloads pinpoint verified IIIF article-crop JPEGs (`--download-crops`).
- **`open-oni-news`**: Queries 3 free, zero-Cloudflare Open-ONI state university portals (`VERIFIED` HTTP 200 pure JSON): **PA Newspaper Archive** (`panewsarchive.psu.edu`), **Georgia Historic Newspapers** (`gahistoricnewspapers.galileo.usg.edu`), and **Nebraska Newspapers** (`nebnewspapers.unl.edu`), extracting centered OCR snippets and direct PDF/JP2 scan links!
- **`ohio-memory-news`**: Queries `https://ohiomemory.org` (`VERIFIED` HTTP 200 CONTENTdm JSON across 204 open collections) with direct IIIF scan URLs.
- **`nb-no-newspapers`**: Queries `https://api.nb.no/catalog/v1/items` (`VERIFIED` HTTP 200, `filter=mediatype:aviser`). Supports `--digital-only`, `--year-min`, `--year-max`.
- **`nl-delpher-sru`**: Queries `https://jsru.kb.nl/sru/sru` (`VERIFIED` HTTP 200, `x-collection=DDD_artikel`). Supports `--article-type` (`familiebericht`, `artikel`, `advertentie`, `illustratie`), `--year-min`/`--year-max`, and `--fetch-ocr` to pull rate-limited OCR XML excerpts from `resolver.kb.nl`.
- **`ia-newspapers`**: Queries `https://archive.org/advancedsearch.php` (`VERIFIED` HTTP 200) across Internet Archive historic newspaper/periodical collections with year bounds.
- **`uk-gazette`**: Queries `https://www.thegazette.co.uk/all-notices/notice/data.json` (`VERIFIED` HTTP 200) across London, Edinburgh, and Belfast Gazettes (1665–present).
- **`europeana-newspapers`**: Queries `https://api.europeana.eu/record/v2/search.json` (`VERIFIED` HTTP 200) across European historic digitized texts & newspapers.
- **`ocr-fuzz-query`**: Deterministic 19th-c. OCR confusion expander (`rn↔m`, `cl↔d`, `c↔e`, `l↔1↔I`, `h↔b`, `u↔n`, `f↔t`, `S↔5`, `B↔8`, `ii↔u`, `vv↔w`, line-break hyphenation splits) + obituary/estate/social/coverture/address-only boolean query generator.
- **`extract-obituary-clues`**: Deterministic obituary/notice clue extractor tagging all findings `CLUE_NEEDS_PRIMARY_VERIFICATION` and raising dateline, `inst./ult.`, `Nth year`, and coverture warnings.

---

## Rate Limiting & Ethics
- **Cross-process rate limits:** General HTTP calls serialize through `/tmp/newspaper_mining_ratelimit.lock` at `1 req/s`; `www.loc.gov` requests additionally enforce `<= 1 req/5s` (`/tmp/loc_gov_5s_ratelimit.lock`) and a persistent 1-hour circuit breaker (`/tmp/loc_gov_circuit_breaker.json`) on HTTP `403`/`429`.
- **No bypassing:** Paywalls, CAPTCHAs, Cloudflare Turnstile, Altcha, Anubis, API-key gates, and login walls are strictly respected and documented as `DOCUMENTED`.

