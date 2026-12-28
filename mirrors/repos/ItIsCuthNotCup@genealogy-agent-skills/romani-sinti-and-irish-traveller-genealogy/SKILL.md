---
name: romani-sinti-and-irish-traveller-genealogy
description: >-
  Evidence-first, zero-stigma genealogy and archival-routing protocol for Romani
  and Sinti (Burgenland, German/Austrian Sinti, Czech/Moravian, Vlax Kalderash/Lovari,
  Romanian robie emancipation), British Romanichal and Welsh Kale, Irish Travellers
  (Mincéirs/Pavees) and Scottish Travellers (Nawken), French Manouches and Voyageurs
  (1912 Carnet Anthropométrique & 1940–1946 internment camps), Spanish Gitanos
  (1749 Gran Redada & 1783 Pragmática Sanction), and Americas Romani/Traveller
  diasporas. Bundles a stdlib-only Python 3.10+ CLI querying live Austria DÖW,
  Holocaust.cz (Lety u Písku), Official UK Gazettes, Internet Archive (JGLS 1888+),
  and Europeana v2, plus deterministic naming-pattern expansion (dual internal/civil
  names, customary-marriage surname switching, census occupation/abode pivots) and
  7-community archive routing with a strict Zero-Stigma & Living-Privacy Firewall.
---

# Romani, Sinti, Romanichal, Irish/Scottish Traveller, Manouche & Gitano Genealogy

## Overview
Conventional surname-and-single-parish genealogy routinely fails Romani, Sinti, and Traveller families for four structural reasons:
1. **Distinct Origins & Historical Trajectories:** Romani/Sinti/Manouche/Gitano/Romanichal/Kale peoples share Indo-Aryan roots from Northern India, whereas **Irish Travellers (*Mincéirs / Pavees*)** and **Scottish Travellers (*Nawken*)** are distinct indigenous nomadic peoples of Ireland and Scotland. Never conflate them or rely on romanticized myths.
2. **Seasonal & Multi-Parish Circuits:** Families traveled along predictable hop-picking, berry-picking, horse-fair, and trade circuits — baptizing one child in Kent, the next in Herefordshire, and a third in Worcestershire (or across Galway, Roscommon, and Ballinasloe).
3. **Dual Naming & Customary-Marriage Surname Switching:** Families often held an internal community name (*Romano nav*, *sobriquet*, or Cant nickname) distinct from civil baptismal/passport names, and when marriages were customary rather than civilly registered, **children frequently alternated between mother's and father's surnames** across consecutive censuses and baptisms.
4. **Surveillance & Persecution Archives:** Tragically, some of the richest multi-generation records survive inside **emancipation rolls** (1855–1856 Romania), **police nomad booklets** (France's 1912 *Carnet Anthropométrique*), **Bourbon roundups** (Spain's 1749 *Gran Redada*), and **Nazi *Porajmos* camp ledgers** (Auschwitz `B-IIe`, Lackenbach, Lety u Písku). Extract verifiable vital facts strictly while rejecting historic racist framing.

> **Evidence Grading Standard:** Every endpoint and repository below is explicitly tagged **`VERIFIED`** (live HTTP 200 tested in `scripts/romani_traveller_cli.py`) or **`DOCUMENTED`** (authoritative archive requiring formal descendant/researcher inquiry, interactive browser search, or physical/microfilm access). Never bypass access restrictions or fabricate holdings.

## Dependencies
- `uv` (runs the 100% Python 3.10+ stdlib-only CLI `scripts/romani_traveller_cli.py`, `dependencies = []`)
- Pair with `family-reunification-and-tracing-bridge` (for mediated living-relative contact via ICRC/Arolsen), `uk-england-wales-scotland-genealogy`, `polish-ukrainian-czech-central-european-genealogy`, `german-austrian-swiss-dach-genealogy`, `french-belgian-francophone-genealogy`, and `iberian-spanish-portuguese-genealogy`.

## Quick Start
```bash
# 1. Live query of Austria DÖW Opferdatenbank (Austrian Romani/Sinti Porajmos — Lackenbach, Burgenland, Vienna)
uv run scripts/romani_traveller_cli.py doew-porajmos \
  --lastname "Stojka" --fetch-details 2 --limit 10 --output /tmp/doew_stojka.json

# 2. Live query of Holocaust.cz Victims Database filtered to CT I Lety u Písku Romani camp
uv run scripts/romani_traveller_cli.py holocaust-cz-romani \
  --surname "Růžička" --camp lety --fetch-details 2 --limit 10 --output /tmp/holocaust_cz_lety.json

# 3. Live query of Official UK Gazettes (London, Edinburgh & Belfast, 1665-present) for hawkers/fairgrounds/estates
uv run scripts/romani_traveller_cli.py uk-gazette-traveller \
  --query "Boswell" --topic hawker-fairground --limit 10 --output /tmp/uk_gazette_boswell.json

# 4. Live query of Internet Archive (Journal of the Gypsy Lore Society 1888+, robie abolition, fairgrounds)
uv run scripts/romani_traveller_cli.py ia-romani-traveller \
  --scope jgls --limit 10 --output /tmp/ia_jgls.json

# 5. Live query of Europeana v2 API for European Romani, Sinti, Manouche & Gitano archival items
uv run scripts/romani_traveller_cli.py europeana-romani \
  --query "Sinti OR Manouche" --country france --limit 10 --output /tmp/europeana_sinti.json

# 6. Expand naming patterns, customary surname switching & census occupation/abode pivots
uv run scripts/romani_traveller_cli.py decode-naming-patterns \
  --surname "Loveridge" --group uk-romanichal-kale --output /tmp/decode_loveridge.json

# 7. Route research across any of the 7 communities
uv run scripts/romani_traveller_cli.py route-community \
  --community porajmos-dach-czech --region "Burgenland / Lety" --output /tmp/route_porajmos.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs. `DOCUMENTED`)

| Source / CLI Subcommand | Scope & Holdings | Status | Access & Methodological Notes |
|---|---|---|---|
| `doew-porajmos` (`doew.at`) | Austrian *Porajmos* victims (Burgenland, *Lackenbach* camp, Vienna, Styria, Łódź, Auschwitz) | `VERIFIED` | Live HTTP 200 cookie-initialized JSON API (`--fetch-details` pulls death dates & camps like Mauthausen/Auschwitz). |
| `holocaust-cz-romani` (`holocaust.cz`) | Protectorate of Bohemia & Moravia victims incl. **CT I Lety u Písku** (`--camp lety`, id `8`) | `VERIFIED` | Live HTTP 200 HTML/GET search; covers murdered Czech/Moravian Romani & Sinti victims, **not** survivors or Hodonín-only files. |
| `uk-gazette-traveller` (`thegazette.co.uk`) | Official London, Edinburgh & Belfast Gazettes (`1665–present`) | `VERIFIED` | Live HTTP 200 JSON API (`--topic hawker-fairground`, `deceased-estates`, `military`, `insolvency`). |
| `ia-romani-traveller` (`archive.org`) | *Journal of the Gypsy Lore Society* (`1888+`), 19th-c. ethnography, Romanian *robie* abolition, fairgrounds | `VERIFIED` | Live HTTP 200 JSON API (`--scope jgls`, `ethnography`, `robie-romania`, `fairground-showmen`). |
| `europeana-romani` (`api.europeana.eu`) | Pan-European Romani, Sinti, Manouche & Gitano records, photographs & sound | `VERIFIED` | Live HTTP 200 JSON API (`EUROPEANA_API_KEY` optional; defaults to `api2demo`). |
| **Auschwitz-Birkenau State Museum** (`auschwitz.org`) | Two original buried SS *Hauptbücher* of Section `B-IIe` (*Zigeunerfamilienlager*, ~20,946 names) | `DOCUMENTED` | Submit archival inquiry via `auschwitz.org`; records Z-tattoo numbers, birthdates, birthplaces, transports & death dates. |
| **Bundesarchiv `R 165` (RHF) & Heidelberg Centre** (`dokuzentrum.sintiundroma.de`) | Nazi *Rassenhygienische Forschungsstelle* coerced genealogies | `DOCUMENTED` | **Strictly privacy-restricted** for direct descendants & vetted researchers; coordinate via the Documentation & Cultural Centre of German Sinti and Roma (Heidelberg). |
| **Arolsen Archives** (`arolsen-archives.org`) | Nazi camp cards, transport rolls & postwar DP tracing files | `DOCUMENTED` | Online portal shows only a subset; submit a **free formal inquiry** (especially for living/postwar tracing). |
| **Museum of Romani Culture (Brno)** (`rommuz.cz`) | Lety u Písku & Hodonín u Kunštátu camp reconstructions, testimonies & Moravian Romani genealogies | `DOCUMENTED` | Essential complement to `holocaust-cz-romani` for survivors and Moravian families. |
| **Romanian National Archives (`ANR`)** (`arhivelenationale.ro`) | Wallachia & Moldavia *catagrafii* (1831–1856), 1855–56 *Robie* emancipation rolls, 1865+ civil registers | `DOCUMENTED` | Physical/regional county archive research; 100-year civil privacy rule. |
| **Romany & Traveller Family History Society (`RTFHS`)** (`rtfhs.org.uk`) | Indexed UK Romanichal, Welsh Kale & showmen baptisms, census tent/van schedules & Quarter Sessions | `DOCUMENTED` | Specialist society publications & member indexes; pair with 1841–1921 UK census occupation/abode pivots. |
| **`IrishGenealogy.ie` & NAI 1901/1911 Censuses** (`irishgenealogy.ie`, `census.nationalarchives.ie`) | Irish civil B/M/D (`1845/1864+`), 1901/1911 Censuses, NLI Catholic registers & Petty Sessions | `DOCUMENTED` | Free interactive portals; search 1901/1911 censuses by **occupation (`tinman`, `tinsmith`, `pedlar`, `chimney sweep`) + dwelling (`tent`, `van`, `encampment`)**. |
| **School of Scottish Studies & `ScotlandsPeople`** (`tobarandualchais.co.uk`, `scotlandspeople.gov.uk`) | Scottish Traveller (*Nawken*) oral pedigrees (`Williamson`, `Stewart`, `MacPhee`) & 1855+ statutory records | `DOCUMENTED` | Scottish death certs (`1855+`) name both parents (including mother's maiden surname), breaking customary-marriage surname swaps. |
| **French *Archives Départementales* Series `M` (`4 M`)** (`francearchives.gouv.fr`) | 1912 *Carnet Anthropométrique des Nomades* & 1940–1946 internment camps (*Montreuil-Bellay*, *Jargeau*, *Saliers*, *Rivesaltes*) | `DOCUMENTED` | Photos, exact birthplaces, parents' names, nicknames & stamped commune itineraries; camps held families until **1946**. |
| **Spanish `PARES`** (`pares.mcu.es`) | 1749 *Gran Redada* prison/arsenal rolls & 1783 *Pragmática Sanction* censuses (*AHN* / *Simancas*) | `DOCUMENTED` | Interactive Spanish state archive portal; pair with local Catholic parish books and dual *apellidos*. |

---

## Naming Patterns & Census Search Strategy (`decode-naming-patterns`)

1. **Dual Internal vs. Civil Naming:**
   - Vlax Romani (*Romano nav*), German/Alsatian Sinti & French Manouches (*sobriquets* / `"genannt"`), Romanichal pet names, and Irish/Scottish Traveller Cant nicknames frequently differed from the Christian given name written by a parish priest or civil clerk. Never discard a record solely because a given name shifts between family oral tradition and state paper.
2. **Customary Marriage Surname Switching:**
   - When marriages followed community custom (*kris*, broomstick/jumping-the-broom, or unrecorded religious rites) rather than civil marriage law, clerks recorded children as illegitimate or entered the **mother's maiden surname** on birth/baptism acts while later censuses or marriages used the **father's surname** — or vice versa! Always search **both parents' surnames** for every child.
3. **High-Frequency Surname Collision & the Occupation/Abode Pivot:**
   - Surnames like `Lee`, `Smith`, `Cooper`, `Gray`, `Wood`, `Price`, `Ward`, `Reilly`, `Stewart`, `Horvath`, and `Kovács` match tens of thousands of non-Romani/non-Traveller households.
   - **Solution:** On 1841–1921 UK and 1901/1911 Irish censuses, search by **Occupation + County** (`licensed hawker`, `tinman`, `tinker`, `tinsmith`, `chair bottomer`, `basket maker`, `peg maker`, `horse dealer`, `chimney sweep`, `traveller`) AND check **end-of-enumeration-district special schedules** (*"Persons in Barns, Sheds, Tents, Vans, Caravans, or Open Air"* / *"Encampment"*).
4. **Vlax *Vitsa* & Central European Inflections:**
   - Understand *vitsa* occupational/clan structures (*Kalderash* = coppersmiths, *Lovari* = horse-traders, *Churari* = sieve-makers, *Machvaya*, *Ursari*) alongside *Kwiek*-style dynastic names, and strip Czech `-ová` (`Růžičková` → `Růžička`, `Danielová` → `Daniel`) and Hungarian `-né` (`Horváthné` → *"Mrs. Horváth"*) when querying indexes.

---

## Seven-Community Archival Playbooks (`route-community`)

1. **`porajmos-dach-czech` (Nazi *Porajmos*, 1933–1945):** Run `doew-porajmos` (Austria/Lackenbach/Burgenland) + `holocaust-cz-romani --camp lety` (Lety u Písku), then escalate to Auschwitz-Birkenau `B-IIe` *Hauptbücher*, Museum of Romani Culture (Brno), Arolsen Archives formal inquiry, and ethically controlled descendant requests to Bundesarchiv `R 165` / Heidelberg Documentation Centre.
2. **`romanian-emancipation-balkans` (Wallachia & Moldavia *Robie* Abolished 1855–1856):** Trace pre-1856 enslaved Romani families through monastery (*mănăstirești*), crown (*domnești*), and boyar (*boierești*) estate ***catagrafii*** and 1855–1856 emancipation lists at `ANR`, plus the 1893 Hungarian Gypsy Census for Transylvania/Banat and `ia-romani-traveller --scope robie-romania`.
3. **`uk-romanichal-kale` (England & Wales):** Combine **RTFHS** indexes, `ia-romani-traveller --scope jgls`, `uk-gazette-traveller`, 1841–1921 census occupation/tent schedules, and parish baptisms along hop-picking (Kent/Herefordshire) and horse-fair circuits (*Appleby, Stow, Epsom, Bampton*); for Welsh Kale (`Wood`, `Lovell`, `Price`), check National Library of Wales (`library.wales`).
4. **`irish-scottish-travellers` (*Mincéirs/Pavees* & *Nawken*):** Query 1901/1911 National Archives of Ireland censuses by occupation (`tinman`, `tinsmith`, `pedlar`, `chimney sweep`) and dwelling (`tent`, `van`, `encampment`), cross-check `IrishGenealogy.ie`, Irish Petty Sessions, and Ballinasloe-circuit parishes; in Scotland, pair `ScotlandsPeople` (`1855+` death certs naming both parents!) with **School of Scottish Studies Archives** (*Tobar an Dualchais*).
5. **`french-manouche-voyageurs` (France):** Locate the 1912 *Carnet Anthropométrique d'Identité des Nomades* in *Archives Départementales* **Series `M` (`4 M`)** (photos, parents, aliases, commune visa stamps) and 1940–1946 internment camp registers (*Montreuil-Bellay*, *Jargeau*, *Saliers*, *Rivesaltes*, held until **1946**).
6. **`spanish-gitano` (Spain):** Query **PARES** for 1749 *Gran Redada* prison/arsenal rolls and 1783 *Pragmática Sanction* censuses, then trace dual *apellidos* and *apodos* in local Catholic parish registers.
7. **`americas-romani-diaspora` (US, Canada, Brazil, Argentina):** Separate British Romanichal arrivals (1850s–1910s), Southern US Irish Travellers (Murphy Village SC / GA / TX — `Carroll`, `Sherlock`, `Riley`, `McNamara`), and Vlax *Kalderash/Lovari/Machvaya* arrivals (1880s–1920s — coppersmiths/horse-traders moving via France/UK/Argentina/Brazil); check `ia-romani-traveller --scope jgls`, NARA manifests, `AR-2` alien files, and WWII draft cards.

---

## Zero-Stigma, Anti-Myth & Living-Privacy Firewall (Mandatory)
1. **Zero-Stigma Language Rule:** Historical police, census, and Nazi `R 165` RHF records use derogatory or racialized classifications (*"Zigeuner"*, *"vagrant"*, *"nomade"*, *"tinker"*, *"gypsy"*). Reference exact historic labels **only in quoted citation brackets** when needed to retrieve an archival file — **never** adopt racist or pseudoscientific racial terminology as analytical fact.
2. **Anti-Myth Firewall:** Reject fabricated 19th-century newspaper tropes of *"Gypsy Kings/Queens"* or *"Egyptian royalty"* pedigrees. Romani historical origins trace to medieval Northern India (linguistically proven), while Irish and Scottish Travellers hold distinct indigenous Irish and Scottish ancestry.
3. **Living-Privacy Firewall:** Romani, Sinti, and Traveller communities continue to face discrimination and surveillance. **Never** publish or expose names, exact birthdates, addresses, or caravan sites of living individuals; redact living generations and route living-family reunification strictly through **mediated agencies** (ICRC Restoring Family Links, Arolsen Archives, Heidelberg Documentation Centre, RTFHS/community intermediaries).

## Rate Limiting
All live HTTP requests in `scripts/romani_traveller_cli.py` enforce a strict cross-process `fcntl` file lock (`/tmp/romani_traveller_ratelimit.lock`) at **1 request/second** with descriptive `User-Agent` headers and exponential backoff on HTTP `429`/`5xx`.
