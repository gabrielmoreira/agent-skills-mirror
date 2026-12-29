---
name: nordic-scandinavian-genealogy
description: >-
  Evidence-first, Free-First genealogy protocol for Sweden, Norway, Denmark,
  Finland, and Iceland. Queries 5 live HTTP-200 verified, 100% FREE Nordic open
  APIs — National Archives of Norway Digitalarkivet (digitalarkivet-no for
  1801–1920 censuses, church books & emigration lists), National Library of
  Norway (api.nb.no for digitized bygdebøker, newspapers & books), Swedish
  National Archives Riksarkivet CC0 Search API (data.riksarkivet.se for
  births, marriages, deeds & archival sets), Swedish National Heritage Board
  K-samsök (ksamsok-se for churches, gravestones & portraits), and LIBRIS
  Sweden (libris.kb.se for släktböcker & parish histories) — plus deterministic
  patronymic/matronymic generation-shifting, Nordic orthographic/Americanization
  expansion, and country archival routing with strict Patronymic, Farm-Name
  (gårdsnavn), Soldier-Name (soldatnamn), and Finnish firewalls.
---

# Nordic & Scandinavian Genealogy (Sweden, Norway, Denmark, Finland & Iceland)

## Overview
Nordic countries hold some of the best-preserved, freely digitized primary population records in the world — **continuous Swedish *husförhörslängder* household books, free Norwegian censuses & duplicate parish registers, Danish *lægdsruller* military rolls, Finnish *rippikirjat* communion books, and Iceland's 1703 complete national census** — yet North American and diaspora researchers routinely hit brick walls because **Nordic "surnames" before the late 19th/early 20th century were NOT hereditary family names**.

This skill pairs **five live HTTP-200 verified, 100% FREE Nordic open APIs** — including **National Archives of Norway Digitalarkivet (`digitalarkivet-no`)**, **Swedish National Archives Riksarkivet CC0 (`riksarkivet-se`)**, **National Library of Norway (`nb-no`)**, **LIBRIS Sweden (`libris-se`)**, and **Swedish K-samsök (`ksamsok-se`)** — with deterministic patronymic/orthographic expansion and country-specific archive routing.

## Dependencies
- `uv` (to run `scripts/nordic_archives_cli.py`, 100% Python 3.10+ stdlib-only)
- Pair with `genealogy-gps-research` and `us-vital-census-bridge` (for tracing Nordic emigrants in US/Canadian Midwest & Pacific Northwest records).

## Quick Start
```bash
# 1. LIVE National Archives of Norway (Digitalarkivet — 100% FREE censuses 1801-1920, church books & emigration!)
uv run scripts/nordic_archives_cli.py digitalarkivet-no \
  --first-name "Ole" --last-name "Olsen" --birth-year-from 1855 --birth-year-to 1860 --limit 10

# 2. Search National Library of Norway (bygdebøker farm histories, newspapers & books)
uv run scripts/nordic_archives_cli.py nb-no \
  --query "Olsen bygdebok" --media-type "bøker" --limit 10 --output /tmp/nb_olsen.json

# 3. Search Swedish National Archives (Riksarkivet CC0 Open Search API — births, marriages, deeds, general)
uv run scripts/nordic_archives_cli.py riksarkivet-se \
  --mode births --first-name "Anders" --place "Värmland" --year-min 1840 --year-max 1870 \
  --limit 10 --output /tmp/ra_births.json

# 4. Search LIBRIS Sweden (published släktböcker genealogies & parish histories)
uv run scripts/nordic_archives_cli.py libris-se \
  --query "släktbok Andersson" --limit 10 --output /tmp/libris_andersson.json

# 5. Compute patronymic shifts, orthographic/Americanization variants & naming warnings
uv run scripts/nordic_archives_cli.py nordic-name-shift \
  --father-given "Ole" --mother-given "Anne" --farm-name "Bakken" \
  --country norway --output /tmp/norway_names.json

# 6. Route country-specific primary archives, record classes & era traps
uv run scripts/nordic_archives_cli.py route-nordic \
  --country finland --era 1800-1900 --output /tmp/finland_route.json
```

---

## Country Playbook (`VERIFIED` vs `DOCUMENTED`)

> Status tags reflect live verification: **`VERIFIED`** = directly tested HTTP 200 endpoint/landing page; **`DOCUMENTED`** = authoritative archive portal that is paywalled, Cloudflare/bot-gated to scripts, or timed out from the sandbox (use interactively in a browser).

| Country | Surname Law / Cutoff | Primary Archives & Status | Essential Record Classes | Critical Brick-Wall Traps |
|---|---|---|---|---|
| **Sweden** (*Sverige*) | **1901** (*Släktnamnsförordningen*) | **Riksarkivet** (`sok.riksarkivet.se` & `data.riksarkivet.se` API — `VERIFIED`, free CC0); **LIBRIS** (`libris.kb.se/xsearch` — `VERIFIED`); **K-samsök** (`VERIFIED`); **ArkivDigital** (`arkivdigital.se` — `DOCUMENTED`, optional paid); **EMIWEB** (`emiweb.eu` — `DOCUMENTED`) | *Husförhörslängder* (~1686–1894) & *Församlingsböcker* (1895+), *Flyttningslängder*, *Födelse/Vigsel/Dödböcker*, *Bouppteckningar* (probate), *Generalmönsterrullor* | **Patronymic shift** every generation; **Soldatnamn** tied to croft, not kinship! |
| **Norway** (*Norge*) | **1923** (*Lov om personnavn*) | **Digitalarkivet** (`digitalarkivet.no` — **`VERIFIED` LIVE CLI `digitalarkivet-no`**, 100% free!); **National Library of Norway** (`api.nb.no` / `nb.no` — `VERIFIED`, 15k+ *bygdebøker*; page scans often `NORWAY`-IP Bokhylla) | Censuses (**1801, 1865, 1875, 1891, 1900, 1910, 1920** + 1701/1664–66), *Ministerialbøker* & duplicate *Klokkerbøker*, *Bygdebøker*, *Skifteprotokoller*, *Emigrantprotokoller* | **Gårdsnavn** is a farm ADDRESS, not a family surname! Siblings took different surnames in the US. |
| **Denmark** (*Danmark*) | **1828** Decree (rural enforcement to **1856/1904**) | **Rigsarkivet / Arkivalieronline** (`arkivalieronline.rigsarkivet.dk` / `sa.dk` — `DOCUMENTED`, free in browser, timed out in VM); **Politiets Registerblade** (`kbharkiv.dk` — `DOCUMENTED`); **DDD** (`ddd.dda.dk` — `DOCUMENTED`) | *Kirkebøger* (Amt → Herred → Sogn), *Folketællinger* (1787, 1801, 1834–1940), *Lægdsruller* (military rolls 1789–1930s), *Politiets Registerblade* (Copenhagen 1890–1923) | High homonymy (*Jensen/Nielsen/Hansen*); **Sønderjylland** (1864–1920) used German *Standesämter*! |
| **Finland** (*Suomi*) | **1920** (*Sukunimilaki*); **1906/1935** Fennicizations | **Kansallisarkisto Astia** (`astia.narc.fi` — `VERIFIED`, free high-res scans); **HisKi** (`hiski.genealogia.fi` — `DOCUMENTED`, Cloudflare-gated); **Finna.fi** (`finna.fi` — `DOCUMENTED`, Cloudflare-gated); **SSHY / Katiha** (`sukuhistoria.fi` — `DOCUMENTED`) | *Rippikirjat* (communion books), *Henkikirjat* (poll tax), SAY (1539–1809), **1939–1944 Karelian Evacuee Archives** (*Siirtokarjalaisten tie*, Katiha, Mikkeli) | **West vs. East Divide** (West patronymics vs. East Savonia/Karelia `-nen` hereditary surnames); **Pre-1900 books written in Swedish!** |
| **Iceland** (*Ísland*) | **Living Patronymics** (1925 & 1996 Name Acts) | **Manntalsvefur** (`manntal.is` — `VERIFIED`, free national censuses); **Íslendingabók** (`islendingabok.is` — `DOCUMENTED`, Kennitala required); **Tímarit.is** (`timarit.is` — `DOCUMENTED`, HTTP 403 to scripts) | **1703 Census** (world's first complete nominal national census!), 1801–1920 *Manntöl*, *Kirkjubækur*, *Minningargreinar* obituaries, *Vesturfaraskrá* (1870–1914) | **NEVER index by patronymic** — always search by **first given name**! |

---

## Patronymic, Farm-Name, Soldier-Name & Language Firewalls

1. **The Patronymic Generation-Shift Firewall:**
   - Before the national surname laws (Denmark 1828–1856, Sweden 1901, Finland 1920, Norway 1923; never in Iceland), **a surname changed every generation**.
   - If *Anders Johansson* had a son *Karl* and daughter *Anna*, their names in Sweden were **Karl Andersson** and **Anna Andersdotter** — and Karl's son *Johan* became **Johan Karlsson**. Searching for a static "Johansson" family line in 1820s rural Sweden will completely miss the parents and children!
   - When Danish/Norwegian/Swedish/Finnish families froze a patronymic in the late 19th century (or upon US arrival), **married women and daughters frequently switched from `-datter`/`-dotter` to their father's or husband's `-sen`/`-sson`**.

2. **The Norwegian *Gårdsnavn* (Farm-Name) Firewall:**
   - In Norway (and western Finland's *talonnimi*), the third name in church and census records (e.g., *Ole Hansen Bakken*) is the **farm or croft where the person currently lived — an address, NOT a hereditary surname**.
   - A tenant farmer (*husmann* or *leilending*) who moved from *Bakken* to *Haugen* to *Solberg* appears in records successively as *Ole Hansen Bakken*, *Ole Hansen Haugen*, and *Ole Hansen Solberg*.
   - **Emigrant Sibling Split:** Four siblings born to *Hans Olsen* and *Anne* on farm *Bakken* who later moved to *Li* can appear in Minnesota/North Dakota records as **Olsen** (father's patronymic), **Hansen** (own patronymic), **Bakken** (birth farm), and **Lee/Lie** (last farm)!

3. **The Swedish *Soldatnamn* (Soldier-Name) Firewall:**
   - Under Sweden's *Indelningsverket* allotment system (~1682–1901), each rural soldier's croft (*soldattorp*) carried a short martial, animal, or nature name (*Käck*, *Svärd*, *Ståhl*, *Lång*, *Frisk*, *Modig*, *Rask*, *Storm*).
   - **A shared *soldatnamn* does NOT prove biological kinship.** When Soldier #1 (*Per Nilsson Käck*) retired or died, the unrelated recruit who moved into croft #12 also became *Käck* — while Per's brothers who stayed civilians remained *Nilsson*! Always confirm via regimental muster rolls (*Generalmönsterrullor*) and *Husförhörslängder*.

4. **The Finnish West-vs-East & Swedish-Church-Book Firewall:**
   - **West vs. East:** Western Finland followed Swedish patronymic + shifting farm-name customs; **Eastern Finland (Savonia & Karelia)** used true hereditary surnames (`-nen` like *Korhonen*, *Virtanen*, *Mäkinen*, and early female `-tar`/`-tär`) back to the 16th century!
   - **Swedish Language Trap:** Pre-1900 Finnish church books (*rippikirjat*, *syntyneet*, *vihityt*, *haudatut*) were kept in **Swedish** even in purely Finnish-speaking parishes: *Juho* appears as **Johan**, *Heikki* as **Henrik**, *Matti* as **Matts**, *Pekka* as **Petter**, *Liisa* as **Lisa**, and *Kaisa* as **Carin/Katarina**. Plus the 1906 & 1935 Fennicization campaigns translated thousands of Swedish surnames into new Finnish nature names!

5. **Orthographic & Americanization Drift:**
   - Always expand diacritics and classic consonant shifts: `å ↔ aa / a / o` (note pre-1948 Danish/Norwegian `aa = å`), `ä / æ ↔ ae / a / e`, `ö / ø ↔ oe / o / e`, `j ↔ y` (*Jöns/Yons*), `k ↔ c` (*Karl/Carl*), `v ↔ w` (*Sven/Swen*), `qv ↔ kv ↔ qu` (*Lindqvist/Lindkvist/Lindquist*), `ck ↔ k`, `th ↔ t`, `-gaard ↔ -gard`, and double-consonant simplification (`Bakken → Baken`, `Mattsson → Matson`, `Andersson → Anderson`).

---

## Subcommands Reference (`scripts/nordic_archives_cli.py`)

- **`digitalarkivet-no`**: Queries `https://www.digitalarkivet.no/en/search/persons/advanced` (`VERIFIED` HTTP 200, 100% FREE National Archives of Norway / *Arkivverket*). Searches 1801–1920 censuses, transcribed church books (*ministerialbøker*/*klokkerbøker*), emigration protocols, and probates, returning permanent `person_url` & `source_url` links straight to the free original scanned pages!
- **`nb-no`**: Queries `https://api.nb.no/catalog/v1/items` (`VERIFIED` HTTP 200). Returns digitized Norwegian *bygdebøker*, historical newspapers, and books with `nb_url`, `iiif_manifest`, `is_public_domain`, and `access_allowed_from` (`ALL` vs `NORWAY` Bokhylla IP restriction).
- **`riksarkivet-se`**: Queries `https://data.riksarkivet.se/api/records` (`VERIFIED` HTTP 200, CC0 1.0). Supports `--mode general`, `births` (`/birthrecords`), `marriages` (`/marriagerecords`), and `deeds` (`/indexoftitledeeds`).
- **`libris-se`**: Queries `https://libris.kb.se/xsearch` (`VERIFIED` HTTP 200). Finds Swedish *släktböcker*, *herdaminnen*, and digitized monographs.
- **`ksamsok-se`**: Queries **K-samsök** (`https://kulturarvsdata.se/ksamsok/api`, `VERIFIED` HTTP 200), aggregating Swedish churches, historic gravestones, farmsteads, portraits, and regional museum archives:
  ```bash
  uv run scripts/nordic_archives_cli.py ksamsok-se --query "Svensson" --limit 10 --output /tmp/ksamsok_svensson.json
  ```
- **`nordic-name-shift`**: Deterministic patronymic/matronymic generator, orthographic/Americanization expander, and country naming-law firewall for `sweden`, `norway`, `denmark`, `finland`, and `iceland`.
- **`route-nordic`**: Deterministic archive & era router for all five Nordic countries (`sweden`, `norway`, `denmark`, `finland`, `iceland`, or `all`).

---

## Rate Limiting & Ethics
- **Cross-process rate limit:** All HTTP requests go through `fcntl.flock` on `/tmp/nordic_archives_ratelimit.lock` enforcing a strict `1 req/s` ceiling.
- **No anti-bot bypassing:** Portals behind Cloudflare, login walls, or Kennitala restrictions (`api.finna.fi`, `hiski.genealogia.fi`, `timarit.is`, `islendingabok.is`) are documented honestly as `DOCUMENTED` and never scraped or bypassed.
