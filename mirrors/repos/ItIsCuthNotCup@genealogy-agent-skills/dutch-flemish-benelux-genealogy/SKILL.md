---
name: dutch-flemish-benelux-genealogy
description: >-
  Evidence-first genealogy workflow for the Netherlands, Belgium (Flanders &
  Wallonia), Luxembourg, and Dutch Colonial Corridors (Dutch East Indies /
  Indonesia, Suriname & Dutch Caribbean, Cape Colony, and New Netherland).
  Bundles a live stdlib-only CLI querying verified HTTP-200 Benelux APIs — KB
  Delpher SRU (100M+ historic Dutch & Indies/Suriname newspapers,
  familieberichten & GGC books), PDOK Locatieserver (NL), Vlaanderen Geopunt
  (Flanders), Wikidata SPARQL (voormalige gemeenten), Europeana Benelux, and
  Internet Archive — alongside deterministic tussenvoegsel splitting, pre-1811
  Dutch/Flemish patronymic & regional spelling expansion, 1811 Naamsaanneming
  routing, the 100/75/50 privacy-window calculator, Huwelijksbijlagen &
  Bevolkingsregister workflows, Antwerp Red Star Line Vreemdelingendossiers, and
  the 1811 Napoleonic Protest-Surname Anti-Myth Firewall.
---

# Dutch, Flemish & Benelux Genealogy

## Overview
Benelux civil and population archives are extraordinarily rich **if** you exploit their cross-linked primary bundles and avoid four classic indexing traps:
1. **The *Huwelijksbijlagen* & *Bevolkingsregister* Chain:** Dutch marriage supplements (*Huwelijksbijlagen*, 1811–1932) bundle 4–8 primary enclosures per wedding — often including **grandparents' death certificates** and **military conscription clearances** — while *Bevolkingsregisters* (1850–1939 NL / 1846+ BE) track every household member's exact moves across towns and overseas departures.
2. **Prefix (*Tussenvoegsel*) & Patronymic Traps:** Dutch archives index *Jan van Leeuwen* under **`Leeuwen, van`** (never `V`), whereas Belgian archives freeze **`Van Leeuwen`** under `V` and US clerks fused it into **`VanLeeuwen` / `Van Liew`**. Before 1811 (NL) / 1796 (BE), patronymics (`Jansz`, `Pietersdr`) shifted every generation.
3. **100 / 75 / 50 Privacy Closures & Delpher Bridge:** Dutch/Belgian civil acts open after **100 years (birth)**, **75 years (marriage)**, and **50 years (death)**; KB **Delpher *familieberichten*** (live via `delpher-sru`) and **CBG *Persoonskaarten*** bridge modern privacy gaps and WWII/Bersiap losses in the Dutch East Indies.

> **Evidence Grading Standard:** **`VERIFIED`** = directly tested live HTTP 200 API during verification; **`DOCUMENTED`** = authoritative archive portal that requires a browser due to Anubis/anti-bot checks, free login, HTTP 403 to scripts, or sandbox network timeout. Never fabricate records or bypass access gates.

## Dependencies
- `uv` (to run the 100% Python 3.10+ stdlib-only CLI `scripts/benelux_cli.py`)
- Pair with `french-belgian-francophone-genealogy` (for Wallonia/Republican Calendar `An I–XIV` dates), `german-austrian-swiss-dach-genealogy` (for Eupen-Malmedy / Rhineland border overlaps), `indian-south-asian-genealogy` (for Suriname Hindostani contract laborers 1873–1916), `surname-reverse-engineering`, and `interactive-family-tree-builder`.

## Quick Start
```bash
# 1. Search Delpher Historic Newspapers & Familieberichten (live HTTP 200, incl. OCR fetch)
uv run scripts/benelux_cli.py delpher-sru \
  --query "Van Leeuwen" --type familiebericht --year-min 1920 --year-max 1950 \
  --fetch-ocr 2 --limit 5 --output /tmp/delpher_van_leeuwen.json

# 2. Search Delpher Dutch East Indies Colonial Press (Batavia/Soerabaja/Semarang)
uv run scripts/benelux_cli.py delpher-sru \
  --query "Van Leeuwen" --type familiebericht --region indies \
  --fetch-ocr 1 --limit 5 --output /tmp/delpher_indies.json

# 3. Resolve NL/BE/LU places & former municipalities (PDOK + Geopunt + Wikidata SPARQL)
uv run scripts/benelux_cli.py benelux-places \
  --place "Dinteloord" --country nl --include-wikidata \
  --limit 5 --output /tmp/places_dinteloord.json

# 4. Query Europeana across Netherlands, Belgium & Luxembourg
uv run scripts/benelux_cli.py europeana-benelux \
  --query "Antwerpen Red Star Line" --country belgium \
  --limit 10 --output /tmp/europeana_be.json

# 5. Search Internet Archive for Nederland's Patriciaat, Adelsboek & New Netherland books
uv run scripts/benelux_cli.py ia-benelux \
  --query "Nederland's Patriciaat" --scope genealogy \
  --limit 10 --output /tmp/ia_patriciaat.json

# 6. Split tussenvoegsels, expand pre-1811 patronymics/spelling & check Protest-Surname Firewall
uv run scripts/benelux_cli.py dutch-name-analyze \
  --name "Jan van Leeuwen" --father-given "Pieter" --region auto \
  --output /tmp/name_van_leeuwen.json

# 7. Route NL/BE/LU/Colonial archives & calculate 100/75/50 privacy status
uv run scripts/benelux_cli.py route-benelux \
  --region netherlands --province Zeeland --year 1920 --event-type marriage \
  --output /tmp/route_nl.json
```

---

## Regional & Colonial Archive Playbook (`VERIFIED` vs `DOCUMENTED`)

| Region / Portal | Civil Start & Privacy Rules | Status & Access | Primary Record Classes & High-Yield Breakthroughs |
|---|---|---|---|
| **KB Delpher SRU (`jsru.kb.nl`)** | 1618–1995 newspapers, books (`GGC`), ANP bulletins (`ANP`) | `VERIFIED` (`delpher-sru` CLI HTTP 200) | **100M+ newspaper articles** including ***familieberichten*** (birth, wedding, anniversary & death notices naming children/spouses/addresses) and **Dutch East Indies / Suriname / Antilles** papers. Fetches live OCR text via `:ocr` resolver! |
| **PDOK (`api.pdok.nl`), Vlaanderen Geopunt (`geo.api.vlaanderen.be`) & Wikidata SPARQL** | Modern & historical Benelux administrative geography | `VERIFIED` (`benelux-places` CLI HTTP 200) | Resolves Dutch *woonplaatsen/gemeenten/provincies*, Flemish municipalities/postcodes, and historical **merged municipalities (*voormalige gemeenten*)** via Wikidata. |
| **Europeana Benelux (`api.europeana.eu`) & Internet Archive (`archive.org`)** | Pan-European & digitized genealogical monographs | `VERIFIED` (`europeana-benelux`, `ia-benelux` CLI HTTP 200) | Searches Dutch/Belgian/Luxembourgish archival collections plus *Nederland's Patriciaat*, *Adelsboek*, *Algemeen Nederlandsch Familieblad*, New Netherland DRC volumes, and colonial almanacs. |
| **Netherlands (*Burgerlijke Stand*, RHCs, CBG, *WieWasWie*, *OpenArchieven*)** | **1811+** nationwide (1796+ Limburg / Zeeland-Flanders).<br>**100 / 75 / 50 yrs** (in 2026: births ≤1925, marriages ≤1950, deaths ≤1975) | `DOCUMENTED` (`wiewaswie.nl` Anubis bot-check; `api.openarch.nl` timed out from sandbox — use in browser) | ***Huwelijksbijlagen*** (1811–1932), ***Bevolkingsregisters*** (1850–1939), **CBG *Persoonskaarten / Persoonslijsten*** (1939+, `cbg.nl`), pre-1811 **DTB** (*Doop/Trouw/Begraaf*), *Schepenbanken*, *Notariële Akten*, *Memories van Successie* (1818–1927), and **1811 *Naamsaanneming*** (Tresoar/AlleFriezen). |
| **Belgium — Flanders, Wallonia & Brussels (`agatha.arch.be`, FelixArchief)** | **1796+** (*État Civil / Burgerlijke Stand*, **An IV–XIV Republican Calendar 1796–1805**).<br>**100 / 75 / 50 yrs** | `DOCUMENTED` (`agatha.arch.be` free login for scans; `felixarchief.antwerpen.be` HTTP 403 to scripts — use browser) | **Rijksarchief (`agatha.arch.be`)**: Civil acts, *Tables Décennales*, *Huwelijksbijlagen*, Latin parish books. ***Bevolkingsregisters*** (1846+). **Antwerp Police Immigration Files (*Vreemdelingendossiers*, ~1840–1930)**: Essential for Red Star Line European emigrants! Watch French (1796–1814) vs. Dutch (1815–30) shifts, 1839 partition, and pre-1920 Eupen-Malmedy German *Standesamt*. |
| **Grand Duchy of Luxembourg** | **1796+** (*État Civil / Zivilstand*, Dept. of Forêts; Republican Calendar 1796–1805).<br>100 / 75–100 yrs | `DOCUMENTED` (FamilySearch, Matricula Online `data.matricula-online.eu`, ANLux `query.anlux.lu`) | Trilingual acts (**French 1796–1814, French/German 1815+**, Latin parish books on Matricula). Watch **1839 Partition** (western half = Belgian Province of Luxembourg) and heavy 19th-c. migration to **US Midwest** (WI/IA/MN/IL) & **Argentina/Brazil** (often mislabeled "Germany/Belgium/France" in US censuses!). |
| **Dutch Colonial Corridors (East Indies, Suriname/Caribbean, Cape Colony, New Netherland)** | East Indies BS **1828–1949**; Suriname **1826/1863**; Cape **1652**; NY/NJ **1624/1639** | `VERIFIED` (`delpher-sru --region indies\|suriname-antilles`) + `DOCUMENTED` (`roosjeroos.nl`, Nationaal Archief) | **East Indies:** *Roosje Roos* (IGV), Delpher Indies press (*Bataviaasch Nieuwsblad*, *Java-Bode*, *Soerabaijasch Handelsblad*), *Regeeringsalmanak*, VOC *Opvarenden*, KNIL *stamboeken*, 1942–45 Japanese internment cards.<br>**Suriname/Caribbean:** 1826–63 *Slavenregisters*, **1863 Emancipation**, Hindostani/Javanese contracts.<br>**Cape/New Netherland:** NGK/DRC registers + Amsterdam Notarial contracts. |

---

## Superpower Workflows: *Huwelijksbijlagen*, *Bevolkingsregisters* & Antwerp *Vreemdelingendossiers*

1. ***Huwelijksbijlagen* (Marriage Supplements, Netherlands 1811–1932 & Belgium):**
   - Never stop at the two-page civil marriage act (*huwelijksakte*). Pull the corresponding ***Huwelijksbijlagen*** packet (filed by year and marriage act number on FamilySearch / municipal archives).
   - A single packet routinely contains **4 to 8 primary documents**: (a) certified birth extracts of bride and groom, (b) death certificates of deceased parents, (c) **death certificates of ALL FOUR grandparents** if both parents had already died (skipping two generations of legwork in one envelope!), (d) prior spouse's death act for remarriages, and (e) the groom's ***Nationale Militie* military certificate** giving his exact height, hair/eye color, face shape, and regiment/exemption!
2. ***Bevolkingsregisters* (Netherlands 1850–1939 & Belgium 1846+):**
   - Continuous ten-year municipal household ledgers (precursor to *Gezinskaarten* ~1900–1939 and CBG *Persoonskaarten* 1939+).
   - Every entry lists exact birth date, exact birth municipality, religion, occupation, **`van waar gekomen`** (previous town/address), and **`waarheen vertrokken`** (next town OR `"Noord-Amerika"` / `"Nederlands-Indië"` with exact departure date!).
3. **Antwerp Police Immigration Files (*Vreemdelingendossiers*, 1840–1930):**
   - If an ancestor from Germany, Poland, Galicia, Russia, Austria-Hungary, or Belgium sailed via **Antwerp / Red Star Line** (1873–1934) or resided briefly in Antwerp, search the **Antwerp Police Immigration Index** (FamilySearch / FelixArchief / Rijksarchief Beveren). Foreign nationals had to complete police intake questionnaires naming exact birthplace, parents' names, occupations, and prior residences — often with attached passports or photographs!

---

## *Tussenvoegsels*, Pre-1811 Patronymics & Mandatory Anti-Myth Firewall

1. ***Tussenvoegsel* Sorting Split (NL vs. BE vs. US):**
   - **Netherlands:** Always strip lowercase prefixes when alphabetizing — *Jan van Leeuwen* is indexed under **`L` (`Leeuwen, Jan van`)**; *Pieter op den Graeff* under **`G` (`Graeff, Pieter op den`)**.
   - **Belgium / Flanders:** Prefixes are capitalized and frozen at the start — **`Van Leeuwen, Jan`**, **`De Smet, Pieter`**, or fused into one word (**`Vandeputte`**, **`Vanderlinden`**, **`Vermeulen`** where `Ver-` = `van der`).
   - **US / New Netherland:** Expect combined or mutated forms (`VanLeeuwen`, `Van Liew`, `Vanderbilt`, `Updegraff`, `Conover` < *Van Kouwenhoven*). Run `dutch-name-analyze` before searching!
2. **Pre-1811 Dutch & Flemish Patronymics:**
   - Before the **18 August 1811 Napoleonic Decree** (*Naamsaanneming* in the northern Netherlands; 1795/1796 in Belgium), rural families (especially in Friesland, Groningen, Drenthe, Overijssel, and North Holland) used shifting patronymics:
     - **Male:** `-sz`, `-szoon`, `-zoon`, `-s`, `-sen` (*Pieter Jansz* = Pieter, son of Jan; his son *Jan* became *Jan Pietersz*).
     - **Female:** `-dr`, `-sdr`, `-dochter`, `-sdochter` (*Trijntje Pietersdr* = Trijntje, daughter of Pieter).
     - **Latinized:** `-i`, `-ii`, `-ius` (*Petri*, *Johannis*, *Gerardi*).
   - Watch **Flemish vs. Dutch spelling**: Flemish preserved `ae` (*Maes*), `ey` (*De Mey*), and `ckx` (*Hendrickx*), where modern Dutch standardized to `aa` (*Maas*), `ij` (*De Meij*), and `ks` (*Hendriks*).
3. **1811 Napoleonic "Silly Protest Surname" Anti-Myth Firewall:**
   - **Debunking the Myth:** Viral folklore claims Dutch citizens invented cheeky surnames in 1811 — such as *Naaktgeboren* ("born naked"), *Poepjes* ("little poops"), *Zondervan* ("without a 'van'"), *Springintveld* ("jump in the field"), *Suikerbuik* ("sugar belly"), *Pierewiet*, or *Rotzooi* — to mock Napoleon!
   - **Historical Proof (CBG & Meertens Instituut):** Almost every one of these names existed **centuries before 1811** in 16th–17th c. records with literal, biblical, occupational, or regional dialect meanings (*Poepjes* = West Frisian/Low German given name *Poppe* + diminutive `-je-s`, unrelated to modern Dutch slang; *Naaktgeboren* = German *Nacktgeboren* / Job 1:21 / foundling; *Springintveld* = 17th-c. runner/herald nickname). Moreover, rural *Naamsaanneming* registers were administered by local Dutch mayors (*maires*), not Napoleon, and frivolous entries could be rejected.

---

## Rate Limiting & Portal Access Notes
- `scripts/benelux_cli.py` enforces a strict cross-process `fcntl` lock at `1 req/s` (`/tmp/benelux_ratelimit.lock`) with exponential backoff on HTTP 429/5xx.
- **Browser-Only / Blocked Portals (Never Bypass):** `wiewaswie.nl` uses Anubis proof-of-work; `felixarchief.antwerpen.be` returns HTTP 403 to automated clients; `agatha.arch.be` requires a free user login for document scans; and `api.openarch.nl` / `openarchieven.nl` timed out from this sandbox VM. Use those interactively in a browser, and rely on `delpher-sru`, `benelux-places`, `europeana-benelux`, and `ia-benelux` for verified live HTTP-200 queries.

## Common Mistakes
1. **Indexing Dutch surnames under `V`, `D`, or `T`:** Searching *Van Dijk* under `V` in Dutch civil indexes misses *Dijk, van*.
2. **Passing `date within "1900 1950"` to Delpher SRU:** Delpher SRU returns `0` hits for `date within` with quoted ranges — use bare `date >= 1900 AND date <= 1950` (handled automatically by `delpher-sru --year-min / --year-max`) and quote multi-word phrases (`"Van Leeuwen"`).
3. **Stopping at a Dutch marriage act without checking *Huwelijksbijlagen*:** The supplement packet holds the grandparents' death acts and military physical descriptions.
4. **Assuming an 1811 surname was invented as an anti-Napoleon joke:** Check pre-1811 DTB/notarial records and CBG *Nederlandse Familienamenbank* etymologies first.
5. **Searching pre-1811 Frisian/Groningen families by a frozen surname:** Trace generation-by-generation using patronymics (`-sz` / `-dr`) until the 1811–1826 *Naamsaanneming* act locks the hereditary surname.

## Additional Open Dutch Colonial & OAI-PMH Interfaces

- **Cape Historical Data Repository (`https://zenodo.org/records/23935169`, CC-BY-4.0, 31.3 MB):** Stellenbosch LEAP Lab open dataset for Dutch Cape Colony (*Kaap de Goede Hoop*) settlers, VOC servants, 1688 Huguenots, and enslaved individuals.
- **Dutch Nationaal Archief OAI-PMH (`https://service.archief.nl/gaf/oai/!open_oai.OAIHandler?verb=Identify`, LIVE HTTP 200 XML):** Harvestable archival finding-aid metadata across Nationaal Archief collections (including VOC, West Indies, Suriname & Dutch East Indies inventories).
