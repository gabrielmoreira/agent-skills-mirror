---
name: canadian-australian-nz-commonwealth-genealogy
description: >-
  Evidence-first genealogy protocol for Canada, Australia, and New Zealand.
  Queries verified live HTTP 200 JSON APIs for DigitalNZ (6.39M+ records incl.
  5.51M Papers Past newspapers and Auckland Museum Online Cenotaph), Queensland
  State Archives Open Data (Wills 1857-1940, Immigrants, Inquests, Convicts,
  Naturalisations), Internet Archive Commonwealth directories & rolls, Official
  UK Gazettes, and Wikidata (DCB/ADB/DNZB/Trove/CWGC IDs), paired with
  deterministic routing for Canadian censuses (1901/1911 exact birthdates & 1931
  release), British Home Children, St. Albans M1464, CEF RG 150, Australian
  colony BDM start dates (TAS 1838 to NSW/QLD 1856), Convict Indents, NAA B2455,
  Electoral Rolls, NZ BDM, and statutory privacy-window calculators.
---

# Canadian, Australian & New Zealand (Commonwealth) Genealogy

## Overview
Canada, Australia, and New Zealand form the single highest-yield **emigrant-sibling bridge** for breaking British, Irish, Scottish, Continental European, and Asian brick walls — because 19th- and early-20th-century Commonwealth vital registrations, military dossiers, and censuses recorded far richer kinship and origin fields than England & Wales GRO or US federal censuses.

Use `scripts/commonwealth_cli.py` to:
1. Query **5 verified live HTTP 200 JSON APIs** (`digitalnz`, `qld-archives`, `ia-commonwealth`, `uk-gazette-commonwealth`, `wikidata-commonwealth`) — all zero-API-key and protected by cross-process `1 req/s` rate limiting.
2. Route multi-archive research deterministically across **Canada, Australia, and New Zealand** (`commonwealth-route`).
3. Compute **exact statutory public index & open-certificate availability** across every Canadian province, Australian state, and New Zealand (`privacy-window` / alias `aus-bdm-eligibility`).

## Dependencies
- `uv` (to run `scripts/commonwealth_cli.py`, 100% Python 3.10+ stdlib-only, zero third-party packages)
- Pair with `genealogy-gps-research` (proof standards & living-person privacy), `uk-england-wales-scotland-genealogy` (GRO / Scotland / UK Gazette), `ulster-scots-genealogy` (Irish / Ulster migration), `french-belgian-francophone-genealogy` (Quebec/Acadia & *dit* names), `us-vital-census-bridge` (emigrant-sibling bridges & St. Albans crossings), and `military-service-and-pension-forensics` (WWI/WWII service cohorts).

## Quick Start
```bash
# 1. Search DigitalNZ (5.51M Papers Past articles + Online Cenotaph + Archives NZ) — LIVE HTTP 200
uv run scripts/commonwealth_cli.py digitalnz \
  --query "Cuthbertson" --category Newspapers --century 1800 \
  --limit 5 --output /tmp/dnz_papers.json
uv run scripts/commonwealth_cli.py digitalnz \
  --query "Cuthbertson" --category Archives --limit 5 --output /tmp/dnz_cenotaph.json

# 2. Search Queensland State Archives Open Data (Wills, Immigrants, Inquests, Convicts) — LIVE HTTP 200
uv run scripts/commonwealth_cli.py qld-archives \
  --query "Cuthbertson" --category all --limit 5 --output /tmp/qsa_all.json

# 3. Search Internet Archive Commonwealth directories, electoral rolls & regimental lists — LIVE HTTP 200
uv run scripts/commonwealth_cli.py ia-commonwealth \
  --query "Cuthbertson" --country canada --doc-type directory \
  --limit 5 --output /tmp/ia_can_dir.json

# 4. Search Official UK Gazettes for colonial Australia/Canada/NZ notices — LIVE HTTP 200
uv run scripts/commonwealth_cli.py uk-gazette-commonwealth \
  --query "Cuthbertson" --country australia --start-year 1850 --end-year 1930 \
  --limit 5 --output /tmp/gaz_aus.json

# 5. Resolve Wikidata Commonwealth persons/places & DCB/ADB/DNZB/Trove/CWGC IDs — LIVE HTTP 200
uv run scripts/commonwealth_cli.py wikidata-commonwealth \
  --query "Ned Kelly" --persons-only --limit 3 --output /tmp/wd_kelly.json

# 6. Route research across Canada, Australia, or New Zealand
uv run scripts/commonwealth_cli.py commonwealth-route \
  --country all --year-from 1850 --year-to 1935 --record-type all \
  --surname "Cuthbertson" --output /tmp/cw_route.json

# 7. Compute exact statutory public index & open-certificate availability (either command name works)
uv run scripts/commonwealth_cli.py privacy-window \
  --country australia --region vic --event death --year 1988 --output /tmp/pw_vic.json
uv run scripts/commonwealth_cli.py aus-bdm-eligibility \
  --region nsw --event marriage --year 1978 --output /tmp/pw_nsw.json
uv run scripts/commonwealth_cli.py privacy-window \
  --country canada --region ontario --event birth --year 1924 --output /tmp/pw_on.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Portal | Coverage | Status | Verified Behavior & Practical Notes |
|---|---|---|---|
| `digitalnz` (`api.digitalnz.org/v3/records.json`) | **6.39M+ NZ records** incl. **5.51M Papers Past newspapers**, **Auckland Museum Online Cenotaph**, Archives NZ & Turnbull Library | `VERIFIED` | Live HTTP 200 JSON API **without an API key**. Filter via `--category Newspapers` (Papers Past) or `--category Archives` (Online Cenotaph WWI/WWII service numbers, ships, units, medals & deaths!). |
| `qld-archives` (`data.qld.gov.au/api/3/action/datastore_search`) | **Queensland State Archives Open Data** (`176` CKAN tables: Wills 1857–1940, Immigrants 1864–1932, Inquests 1859–1905, Naturalisations 1851–1908, Convicts 1824–1839, Orphanages, Hospital Deaths) | `VERIFIED` | Live HTTP 200 JSON API with **zero API key**; returns archival item IDs, notes, ships, dates, and direct `Digital Image ID Source` URLs for downloadable scans. |
| `ia-commonwealth` (`archive.org/advancedsearch.php`) | Digitized **Canadian, Australian & NZ** city directories, electoral rolls, regimental rosters, sessional papers & newspapers | `VERIFIED` | Live HTTP 200 JSON API; returns item identifiers, dates, creators, and direct `djvu.txt` OCR download links. |
| `uk-gazette-commonwealth` (`thegazette.co.uk`) | Official London, Edinburgh & Belfast Gazettes (`1665–present`) filtered to CA/AU/NZ | `VERIFIED` | Live HTTP 200 JSON API; captures colonial military commissions, awards, intestate estate lists, naturalizations, and imperial appointments. |
| `wikidata-commonwealth` (`wikidata.org/w/api.php`) | Commonwealth historical persons & places | `VERIFIED` | Live HTTP 200 JSON API; resolves parents/spouses/dates and national IDs: **DCB (`P2753`)**, **ADB (`P1907`)**, **DNZB (`P2745`)**, **NLA/Trove People (`P1315`)**, **CWGC (`P1908`)**, **ODNB (`P1415`)**, **Find a Grave (`P535`)**. |
| **Trove (National Library of Australia)** (`trove.nla.gov.au`) | Australian digitized historic newspapers (`1803–1954+`), gazettes & books | `DOCUMENTED` | `api.trove.nla.gov.au/v3` returns **HTTP 401 ("No API key found in request")** without a registered NLA API key; inspect interactively in browser or apply for an NLA key. |
| **Public Record Office Victoria (PROV)** (`prov.vic.gov.au`) | Victorian Wills & Probate (`1841–1925`), Assisted/Unassisted Shipping (`1839–1923`), Inquests | `DOCUMENTED` | Both `api.prov.vic.gov.au` (`HTTP 403`) and `prov.vic.gov.au` (`HTTP 405 Human Verification`) are gated by AWS WAF against CLI requests; search directly in a standard browser. |
| **Library and Archives Canada (LAC)** (`bac-lac.gc.ca`) | Federal Censuses (`1851–1931`), **WWI CEF (`RG 150`, 100% digitized)**, **British Home Children (`1869–1939`)**, Passenger Lists (`1865–1935`), Western Land Grants | `DOCUMENTED` | Protected by Security Check / Cloudflare WAF (`HTTP 403` to automated CLI); inspect in a standard browser. |
| **National Archives of Australia (NAA)** (`recordsearch.naa.gov.au`) | **WWI AIF (`B2455`, 376k+ 100% digitized)**, WWII (`B883`/`A9300`), Passenger & Naturalisation files | `DOCUMENTED` | Protected by Cloudflare (`HTTP 403` to CLI); browse in a standard browser. |
| **Papers Past** (`paperspast.natlib.govt.nz`) & **Archives NZ** (`collections.archives.govt.nz`) | NZ historic newspapers, probate files, Māori Land Court Minute Books, NZEF military files | `DOCUMENTED` | Protected by **Incapsula** JS challenge on direct web requests — **use `digitalnz` (`VERIFIED`)** to query Papers Past & Online Cenotaph cleanly via API, then open `landing_url` in a browser! |
| **Auckland Museum Online Cenotaph** (`aucklandmuseum.com`) | NZ WWI & WWII service personnel | `DOCUMENTED` | Direct API returns `HTTP 403`; **query cleanly via `digitalnz --category Archives` (`VERIFIED`)**! |
| **BAnQ Numérique** (`numerique.banq.qc.ca`) & **Provincial/State BDM Portals** | Quebec civil/notarial/censuses; NSW, VIC, QLD, SA, WA, TAS, NZ, ON, NS, BC, MB, NB vital indexes | `DOCUMENTED` | Interactive browser portals governed by statutory privacy windows (`privacy-window`). |

---

## Emigrant-Sibling Goldmine Strategy
When your direct ancestor stayed in England, Ireland, Scotland, or continental Europe and hit a brick wall (e.g., an 1840s English death certificate with no parents' names, or a pre-1864 Irish parish gap), **trace every brother, sister, aunt, uncle, or cousin who emigrated to Australia, New Zealand, or Canada**:
1. **Australian Civil Death & Marriage Certificates (`1856+`):** Unlike England & Wales GRO (which omits parents on death certificates and mother's maiden name on marriages), Australian certificates routinely capture:
   - **Both parents' full names, including mother's maiden surname** and father's occupation.
   - **Exact birthplace overseas** (parish/town and county, e.g., *"Enniskillen, Fermanagh, Ireland"* or *"Paisley, Renfrewshire"*).
   - **Exact years lived in each Australian colony** (pinpointing arrival year within ±1 year!).
   - **Age & place of marriage** and **all children living and deceased** with their ages.
2. **New Zealand Post-1876 BDM Printouts:** Post-1876 NZ birth and death registrations likewise list both parents, mother's maiden name, exact overseas birthplace, and duration in New Zealand — order the cheaper **Printout** rather than a legal Certificate.
3. **1901 & 1911 Canadian Censuses + WWI CEF (`RG 150`) / NAA (`B2455`):** Even if a sibling only passed through Canada or enlisted in Toronto/Melbourne, their attestation paper gives exact next-of-kin address back home, and the 1901/1911 Canadian censuses give their **exact day/month/year of birth** and **immigration year**.

---

## Country & Colony Playbooks (`commonwealth-route`)

### 1. Canada
- **Federal Censuses (`1851–1931`) + Prairie Censuses (`1906, 1916, 1926`):**
  - **1901 & 1911 Censuses:** Record **exact day, month, and year of birth**, **immigration year**, **naturalization year**, racial/tribal origin, and religion.
  - **1931 Census (Released June 2023):** Records exact street address, radio ownership, birthplace of individual **and both parents**, immigration year, and occupation/industry.
  - **Prairie Censuses (`1906, 1916, 1926`, MB/SK/AB only):** Include exact legal land description (**Section-Township-Range-Meridian**) to pull Dominion Homestead Files!
- **British Home Children (`1869–1939`):** Over **100,000+** British and Scottish children sent via Barnardo's, Quarrier's, Macpherson, Middlemore, Fegan, and Catholic agencies. Search LAC's Home Children database, UK care-agency archives, and incoming Quebec/Halifax/Saint John passenger manifests (`1865–1935`).
- **St. Albans US–Canada Border Crossings (`NARA M1464 / M1465`, `1895–1954`):** Captures Canadians crossing south into the US by rail/ferry **AND** European/UK immigrants who sailed into Montreal, Quebec, or Halifax bound for the US!
- **WWI Canadian Expeditionary Force (`RG 150`, `1914–1918`):** **620,000+ complete multi-page service files 100% digitized** on LAC (including many Americans and UK migrants who enlisted in Canada).
- **Quebec (*Drouin / PRDH / BAnQ*):** Civil status kept in duplicate (*church + judicial greffe*) from **1621**; BAnQ holds records **>100 years**. Watch **`dit` alias surnames** (e.g., `Roy dit Desjardins`) and pull notarial *contrats de mariage*.

### 2. Australia
- **Statutory BDM Start Dates (Colony by Colony):**
  - **Tasmania (TAS):** **1838** (commenced 1839; church 1803–1839; Libraries Tasmania Names Index has free digitized images `1803–1899`!).
  - **Western Australia (WA):** **1841** (Sep 1841; free WA Online Index).
  - **South Australia (SA):** **1842** (1 Jul 1842; founded 1836 as a free colony — no convicts; Genealogy SA indexes; NT `1863–1910` registered in SA).
  - **Victoria (VIC):** **1853** (1 Jul 1853; church `1836–1853`; pre-1853 Port Phillip District also in NSW; instant ~AUD \$20 historical PDF images).
  - **New South Wales (NSW):** **1856** (1 Mar 1856; Early Church Records `V1788–1856`; **use official NSW Transcription Agents** for ~AUD \$20–28 vs. ~AUD \$60+ registry certificates!).
  - **Queensland (QLD):** **1856** (1 Mar 1856; church back to `1829`; part of NSW until Dec 1859).
- **Convict Indents, Musters & Ticket-of-Leave (`1788–1868`):** NSW (`1788–1842`), Tasmania (`1803–1853`), Moreton Bay (`1824–1839` via `qld-archives`), WA (`1850–1868`). List native parish, trade, physical marks, trial court/sentence, and family left behind.
- **NAA WWI (`B2455`, 376k+ 100% digitized) & WWII (`B883`/`A9300`):** Full service files with exact birthplace, next-of-kin overseas, and post-war correspondence.
- **Australian Electoral Rolls (`1903–1980`):** Mandatory federal rolls (compulsory `1911/1924`) tracking adults by street address and occupation every election cycle.

### 3. New Zealand
- **NZ DIA Historical BDM (`1840+` / statutory `1848+`):** Births & deaths compulsory `1 Jan 1848`, marriages `1854`; Māori marriages `1911+`, Māori B/D `1913+`. Order **Printouts** (full register transcript/image, cheaper) instead of Certificates.
- **Papers Past (`1839–1950+`) & Auckland Museum Online Cenotaph:** Query cleanly via `digitalnz` (`--category Newspapers` or `--category Archives`)!
- **Electoral Rolls (`1853+`):** Universal **women's suffrage added women in 1893**; separate **Māori Electoral Rolls** began **1868**.
- **Māori Land Court Minute Books (`1865+`, Archives NZ):** Rich verbatim multi-generation *whakapapa* (genealogy) testimony when establishing land succession!

---

## Statutory Public Index & Open-Certificate Windows (`privacy-window` / `aus-bdm-eligibility`)

| Jurisdiction | Statutory Start | Birth Open | Marriage Open | Death Open | Free / Low-Cost Access Notes |
|---|---|---|---|---|---|
| **NSW (Australia)** | `1856` (`V1788+`) | `> 100 yrs` | `> 50 yrs` | `> 30 yrs` | Free index; use **NSW Transcription Agents** (~AUD \$20–28). |
| **VIC (Australia)** | `1853` (`1836+`) | `> 100 yrs` | `> 60 yrs` | `> 30 yrs` | Free index; instant downloadable PDF image (~AUD \$20). |
| **QLD (Australia)** | `1856` (`1829+`) | `> 100 yrs` | `> 75 yrs` | `> 30 yrs` | Free index; low-cost instant image PDF; `qld-archives` live Wills/Inquests/Immigrants. |
| **SA (Australia)** | `1842` (`1836+`) | `> 100 yrs` | `> 75 yrs` | `> 30 yrs` | Genealogy SA (`1842–1928` B, `1842–1937` M, `1842–1972/96` D); SA BDM images. |
| **WA (Australia)** | `1841` (`1829+`) | `> 100 yrs` | `> 75 yrs` | `> 30 yrs` | Free WA Online Index; Open Era uncertified copies AUD \$25. |
| **TAS (Australia)** | `1838` (`1803+`) | `> 100 yrs` | `> 75 yrs` | `> 25 yrs` | Libraries Tasmania Names Index: **free digitized images `1803–1899`**! |
| **New Zealand** | `1848` (`1840+`) | `>= 100 yrs`* | `>= 75 yrs` | `>= 50 yrs`* | Free index; *also opens if deceased died `>=50 yrs` or born `>=80 yrs`. Order **Printout**. |
| **Ontario (Canada)** | `1869` (`1780+`) | `>= 105 yrs` | `>= 80 yrs` | `>= 70 yrs` | Digitized on FamilySearch/Ancestry (+ Overseas Deaths `1939–1947`). |
| **Quebec (Canada)** | `1621` | `>= 100 yrs` | `>= 100 yrs` | `>= 100 yrs` | Transferred annually to **BAnQ** at 100 yrs; Drouin marriage indexes extend later. |
| **Nova Scotia (CA)** | `1864` / `1908` | `> 100 yrs` | `> 75 yrs` | `> 50 yrs` | **100% free online images** (`archives.novascotia.ca`); note `1878–1907` B/D gap! |
| **BC (Canada)** | `1872` | `> 120 yrs` | `> 75 yrs` | `> 20 yrs` | **100% free online index & images** (`royalbcmuseum.bc.ca`). |
| **Manitoba (CA)** | `1882` | `> 100 yrs` | `> 80 yrs` | `> 70 yrs` | **100% free online index** (click *Detail View* on births for mother's maiden name). |
| **New Brunswick (CA)** | `1888` | `> 100 yrs` | `> 75 yrs` | `> 50 yrs` | **100% free online RS141** index & images (`archives.gnb.ca`). |

---

## Traps & Verification Firewall
1. **Australian & New Zealand Census Destruction Firewall:** Nearly **all 19th- and 20th-century nominal Australian censuses** (save the 1828 NSW Census & scattered 1830s–1841 NSW/TAS musters) and **all pre-1966 New Zealand censuses** (save tiny 1840s–1850s fragments) were **destroyed after statistical tabulation**. Never waste effort looking for nominal 1901/1911 Australian or NZ censuses — substitute **Electoral Rolls (AU 1903–1980, NZ 1853+)**, **Post Office / Wise's / Sands Directories (`ia-commonwealth`)**, and **BDM certificates**!
2. **1901 & 1911 Canadian Census Exact Birthdates:** Always verify exact birthdates from 1901/1911 Canadian census schedules (the only North American/British Empire censuses of that era recording full `DD MMM YYYY` birthdates alongside exact immigration year!).
3. **British Home Children Name Changes & Age Drift (`1869–1939`):** Child migrants placed on Canadian farms frequently adopted their foster family's surname (or reverted as adults) and had misstated ages on ship/census lists. Cross-check **original UK agency departure lists + LAC Home Children index + 1901/1911 census immigration year**.
4. **Nova Scotia `1878–1907` Civil Gap:** Birth and death civil registration in Nova Scotia **stopped between 1877 and 1 Oct 1908** (though marriages continued!). Search Delayed Birth Registrations and church parish registers for that 30-year window.
5. **NZ BDM Registration Year vs. Event Year:** The first 4 digits of an NZ Historical BDM reference (`1892/...`) reflect the **registration year**, so December births/deaths often appear under January of the next year.

## Rate Limiting & Responsible Use
- Every network subcommand in `scripts/commonwealth_cli.py` enforces a **cross-process `1 req/s` rate limit** via `fcntl.flock` on `/tmp/commonwealth_ratelimit.lock` with exponential backoff on transient errors.
- Respects all government WAFs, API-key boundaries, and statutory privacy closures — never bypasses CAPTCHAs, Cloudflare/Incapsula/AWS WAF challenges, or logins.
