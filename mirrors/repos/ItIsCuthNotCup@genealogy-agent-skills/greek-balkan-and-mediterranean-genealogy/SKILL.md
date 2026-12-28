---
name: greek-balkan-and-mediterranean-genealogy
description: >-
  Evidence-first genealogy workflow for Greece, Asia Minor/Pontus, Cyprus,
  Malta, Croatia/Dalmatia, Serbia/Montenegro, Bosnia-Herzegovina, Romania,
  Bulgaria, and Albania. Bundles a Python 3.10+ stdlib-only CLI querying
  verified HTTP-200 live APIs — Wikidata Action API (multilingual
  Greek/Turkish/Slavic/Italian/Maltese village names, coordinates & hierarchy),
  Europeana v2 Mediterranean & Balkan archives, and Internet Archive
  directories/Ottoman gazetteers/Asia Minor refugee works — paired with
  deterministic tools for country-by-country Balkan Julian-to-Gregorian JDN
  conversion (Greece 16 Feb -> 1 Mar 1923, Bulgaria 1916, Romania 1919,
  Serbia/Montenegro 1919, Russia/Bessarabia 1918, Ottoman Rumi notes), Greek &
  Balkan surname decoding (-akis, -opoulos, -idis/-iadis, -oglou, -atos,
  -akos, -elis, -ou Cyprus-vs-mainland trap, feminine genitives, Greek
  patronymic middle-name rule & Americanizations), and regional archival
  routing (Mitroo Arrenon, Dimotologio, 1923 EAP Refugee Dossiers, Malta 1539+
  parishes, Stanje Dusa & Ottoman nufus).
---

# Greek, Balkan & Central/Eastern Mediterranean Genealogy

## Overview

Tracing ancestors across Greece, Anatolia, Cyprus, Malta, and the Balkans requires navigating **rapid 19th–20th century border shifts**, **overlapping calendar regimes**, and **inflected patronymic naming traditions**:

1. **The 1912–1923 Ottoman-to-Nation-State Border Shift:** Before the 1912–1913 Balkan Wars, **Macedonia, Epirus, Western Thrace, Crete, the Eastern Aegean Islands, Albania, and parts of Bulgaria/Serbia** were inside the **Ottoman Empire** — so US ship manifests and censuses routinely record immigrants from Thessaloniki, Ioannina, Chania, Mytilene, or Smyrna as **"Turkey"** (or *"Turkey in Europe"* / *"Turkey in Asia"*). Likewise, **Dodecanese** islands (Rhodes, Kos, Karpathos, Kalymnos) were Italian from 1912 to 1947, **Croatia-Slavonia & Transylvania** were under **Hungary**, and **Dalmatia & Bukovina** were under **Austria**.
2. **The 1923 Greece Civil Calendar Trap (`16 Feb -> 1 Mar 1923`):** Greece was the **last country in Europe** to adopt the civil Gregorian calendar. For any Greek birth, baptism, or marriage recorded between **1900 and February 1923**, expect a **13-day discrepancy** against US naturalization/Social Security dates (**12 days** for 1800–1899). Moreover, **Eastern Orthodox Pascha (Easter)** and Serbian/Russian Orthodox parish calendars remain Julian!
3. **Greek Patronymic Middle Names & Feminine Genitive Surnames:** In `Georgios Dimitriou Papadopoulos`, **`Dimitriou` is the father's given name in the genitive case ("son of Dimitrios") — NOT a middle name!** Women's surnames also shift into the feminine genitive (`Papadopoulos` -> `Papadopoulou`, `Nikolaidis` -> `Nikolaidou`, `Kazantzakis` -> `Kazantzaki`), while **Cyprus** uses `-ou` as a hereditary surname for **both** men and women.
4. **The 1923 Population Exchange & *Mitroo Arrenon* Leverage:** Even when tracing **women** in Greece, pull their **brothers' *Mitroo Arrenon* (Male Registers, 1833+)** and **1923 Asia Minor Refugee Compensation Dossiers (EAP)** at GAK Athens, which pinpoint exact pre-exchange villages and household members.

> **Evidence Grading Standard:** Every endpoint and portal below is explicitly tagged **`VERIFIED`** (probed live on HTTP 200 during build/verification) or **`DOCUMENTED`** (authoritative portal requiring login, subscription, or interactive browser session). Never bypass logins, paywalls, or CAPTCHAs.

---

## Dependencies

- `uv` (runs the Python 3.10+ stdlib-only CLI [`scripts/greek_balkan_cli.py`](file:///home/antigravity/ItIsCuthNotCup/genealogy-agent-skills/greek-balkan-and-mediterranean-genealogy/scripts/greek_balkan_cli.py))
- Pair with `genealogy-gps-research`, `surname-reverse-engineering`, `migration-ship-manifests-and-border-crossings`, `italian-state-archives-genealogy` (for Ionian Venetian & Dodecanese Italian records or Arbëresh villages), `polish-ukrainian-czech-central-european-genealogy` (for Habsburg Transylvania/Bukovina/Croatia overlap), and `middle-eastern-armenian-romani-and-post-soviet-genealogy` (for Ottoman *nüfus* & Anatolian/Pontic/Greek exchange records).

---

## Quick Start

```bash
# 1. Resolve Greek/Balkan/Cypriot/Maltese places with multilingual names & coordinates (Wikidata API)
uv run scripts/greek_balkan_cli.py wikidata-balkans \
  --query "Smyrna" --kind place --limit 5 --output /tmp/wd_smyrna.json

# 2. Search digitized Mediterranean & Balkan collections (Europeana API v2)
uv run scripts/greek_balkan_cli.py europeana-mediterranean \
  --query "Valletta" --country malta --limit 10 --output /tmp/eu_malta.json

# 3. Search Internet Archive directories, Ottoman gazetteers & Asia Minor refugee texts
uv run scripts/greek_balkan_cli.py ia-balkans \
  --query "Smyrna" --scope asia-minor-refugees --limit 10 --output /tmp/ia_smyrna.json

# 4. Exact Julian <-> Gregorian JDN conversion with Balkan country adoption rules
uv run scripts/greek_balkan_cli.py balkan-julian-convert \
  --date 1923-02-16 --from julian --country greece --output /tmp/jul_greece.json

# 5. Decode Greek/Balkan surname regional origin, gender forms, transliterations & Americanizations
uv run scripts/greek_balkan_cli.py greek-surname-decode \
  --surname "Karamanoglou" --output /tmp/sur_karamanoglou.json

# 6. Route regional archives, record classes & pre-1923 border/manifest traps
uv run scripts/greek_balkan_cli.py balkan-route \
  --region greece --year 1910 --output /tmp/route_greece_1910.json
```

---

## Live Endpoints & Regional Archive Status (`VERIFIED` vs `DOCUMENTED`)

| Resource / Region | Status | Primary Archives & High-Yield Record Classes | Critical Traps & Notes |
| --- | --- | --- | --- |
| **Wikidata MediaWiki Action API** (`wikidata-balkans`) | `VERIFIED` (Live HTTP 200) | Resolves Greek, Anatolian, Cypriot, Maltese & Balkan villages/figures using `wbsearchentities` + `wbgetentities` (never WDQS SPARQL). Returns Greek/Turkish/Slavic/Italian/Maltese/English names, coordinates (`P625`), `P131` hierarchy & Wikipedia links. | Crucial for dual-name Ottoman/Balkan towns (*Smyrna/İzmir*, *Monastir/Bitola*, *Spalato/Split*, *Ragusa/Dubrovnik*). |
| **Europeana Search API v2** (`europeana-mediterranean`) | `VERIFIED` (Live HTTP 200) | Searches digitized collections scoped to `greece`, `cyprus`, `malta`, `croatia`, `serbia`, `romania`, `bulgaria`, `albania`, or `bosnia` (query-scoped across Habsburg/Balkan partners since `COUNTRY` has 0 direct Bosnia facet items). | Filter with `--media-type TEXT` or `IMAGE`. |
| **Internet Archive Texts** (`ia-balkans`) | `VERIFIED` (Live HTTP 200) | Searches digitized Greek-American directories, Ottoman/Balkan gazetteers, Asia Minor refugee reports, Cypriot & Maltese registers (`archive.org/advancedsearch.php`). | Use `--scope` (`greek-diaspora`, `ottoman-gazetteers`, `asia-minor-refugees`, `cyprus-malta`, `balkans`). |
| **Greek GAK *Arxeiomnimon*** (`arxeiomnimon.gak.gr`) | `DOCUMENTED` | General State Archives of Greece: **1923 Asia Minor Refugee Compensation Dossiers (EAP)**, Ionian Venetian/British records, notary deeds, regional *Mitroa Arrenon*. | Interactive web portal; search via browser using Greek script + regional archive branch. |
| **Greek Ancestry / MyHeritage** (`greekancestry.net`, `myheritage.com`) | `DOCUMENTED` | Indexed Greek *Mitroo Arrenon*, *Dimotologia*, parish marriages (*Adeia Gamou*), electoral rolls & diaspora directories. | Commercial paywalls / login required. Never scrape or bypass. |
| **FamilySearch Greece / Malta / Croatia** | `DOCUMENTED` | Microfilmed/digitized Greek Orthodox, Archdiocese of Malta, Croatian *Matice* & Serbian/Romanian church registers. | Login required; many collections restricted to FamilySearch Center / Affiliate Library viewing. |
| **Archdiocese of Malta & National Archives of Malta** | `DOCUMENTED` | **Archdiocese of Malta** Catholic parish books (**1539+!**); Public Registry civil acts (**1863+**); **Notarial Archives Valletta**; National Archives Rabat **Censuses (1842–1948)** & **Passports (1815–1939)**. | Malta adopted Gregorian in 1582 — no Julian shift! |
| **Romanian National Archives (ANR / DJAN)** | `DOCUMENTED` | *Stare Civilă* (**1865+** Old Kingdom, **1895+** Transylvania), parish registers across 4 historical regimes (~100-year privacy closure). | Interactive / official archive requests; search Transylvania under Hungarian, German & Romanian place names. |

---

## Calendar Transitions & the Ottoman Rumi Warning

Use `uv run scripts/greek_balkan_cli.py balkan-julian-convert` to convert any date via exact proleptic Julian Day Numbers (JDN) and check regional transitions:

| Jurisdiction (`--country`) | Last Julian Civil Date | First Gregorian Civil Date | Critical Regional & Church Exceptions |
| --- | --- | --- | --- |
| **Greece** (`greece`) | **15 Feb 1923** | **1 Mar 1923** | Last European country to switch civilly (`1923-02-16` Jul = `1923-03-01` Greg). Church of Greece moved fixed feasts to Revised Julian in Mar 1924; **Pascha (Easter) & Mount Athos remain Julian**. |
| **Bulgaria** (`bulgaria`) | **31 Mar 1916** | **14 Apr 1916** | Bulgarian Orthodox Church kept Julian fixed feasts until Dec 1968; Pascha remains Julian. |
| **Romania (Old Kingdom)** (`romania`) | **31 Mar 1919** | **14 Apr 1919** | **Transylvania, Banat & Bukovina** were already Gregorian under Austria-Hungary (1582–1590), though Orthodox church books often double-dated until 1919/1924. **Bessarabia** switched 14 Feb 1918. |
| **Serbia & Montenegro** (`serbia`, `montenegro`) | **14 Jan 1919** | **28 Jan 1919** | **Croatia, Slavonia, Dalmatia & Slovenia** were already Gregorian (1582–1587)! **Serbian Orthodox Church** still uses Julian for ALL feasts & parish usage. |
| **Russia / Bessarabia** (`russia`) | **31 Jan 1918** | **14 Feb 1918** | Russian Orthodox Church remains Julian for both fixed feasts and Pascha. |
| **Cyprus** (`cyprus`) | British civil **1878+** | Gregorian civil **1878+** | British administration used Gregorian from July 1878; Church of Cyprus used Julian until 1924 (Pascha remains Julian). |

**Ottoman Rumi Calendar Trap (1840–1925):** Ottoman civil, military, and *nüfus* population registers recorded years in the **Rumi** fiscal calendar: `Rumi year ≈ Gregorian year - 584` (or `- 585` in Jan–Feb before 1917, since Rumi New Year fell on 1 Mart / ~14 March). Until **1 March 1917**, Rumi days followed the **Julian** calendar; from **1 March 1917 (1 Mart 1333)** onward, the 13-day gap was dropped to match Gregorian days, before Turkey adopted Gregorian year numbering on 1 Jan 1926.

---

## Greek & Balkan Naming Rules + Regional Suffixes

Run `uv run scripts/greek_balkan_cli.py greek-surname-decode --surname "<NAME>"` on any Greek or Balkan surname:

1. **The Greek Patronymic Middle Name Rule:**
   - In `Georgios Dimitriou Papadopoulos` or `Maria Dimitriou Papadopoulou`, the middle token (`Dimitriou`) is **NOT** a Western middle name — it is the **father's given name in the genitive case ("of Dimitrios")**.
   - US immigrants routinely abbreviated it into a middle initial (`George D. Pappas`) or occasionally adopted the father's given name as a new American surname (`Dimitriou` / `Demetriou` / `Demos`).
2. **Feminine Genitive Inflection:**
   - Greek records decline women's surnames into the possessive genitive: `Papadopoulos` -> `Papadopoulou`, `Nikolaidis` -> `Nikolaidou`, `Kazantzakis` -> `Kazantzaki`, `Vlahos` -> `Vlahou`.
   - **Cyprus `-ou` Firewall:** In **Cyprus**, `-ou` (`Georgiou`, `Christodoulou`, `Ioannou`) is a hereditary genitive surname shared by **both men and women** — do not misread a Cypriot man's `-ou` surname as a feminine form!
3. **Regional Origin Suffixes (Diagnostic Clues, Never Sole Proof):**
   - `-akis` (`-aki`): **Crete** (primary; also Mani/Aegean).
   - `-opoulos` (`-opoulou`): **Peloponnese / Morea** (also widespread mainland).
   - `-idis` / `-iadis` (`-idou` / `-iadou`): **Pontus (Black Sea)**, **Asia Minor**, & **Thrace/Macedonia**.
   - `-oglou`: **Asia Minor / Anatolia** (Turkish `-oğlu` "son of" attached to Greek or Turkish roots).
   - `-atos` (`-atou`): **Cephalonia / Ionian Islands** (Venetian-influenced `-ato`).
   - `-akos` (`-akou`) & `-eas` (`-ea`): **Mani Peninsula / Laconia / Messinia**.
   - `-elis` / `-ellis`: **Lesbos (Mytilene)** & Northeast Aegean.
   - `-ić` / `-ović` / `-ević`: **Serbian / Croatian / Bosnian / Montenegrin**.
   - `-ov` / `-ev` / `-ski`: **Bulgarian / Macedonian** (watch 1945 `-ov` -> `-ski` shifts and Bulgarian patronymic generation shifts!).
   - `-escu` / `-eanu` / `-anu`: **Romanian** (`-escu` patronymic; `-eanu`/`-anu` village-origin).
   - `-aj`: **Albanian** tribal/clan patronymic plural.

---

## Mandatory Border, Exchange & Naming Firewalls

1. **1923 Asia Minor Population Exchange Firewall:**
   - Under the 1923 Treaty of Lausanne, ~1.2–1.5M Ottoman Orthodox Christians were resettled to Greece (and ~400k Muslims to Turkey). Never stop searching because an Anatolian or Pontic village parish ledger was lost in 1922 — pivot immediately to **GAK Athens 1923 EAP Refugee Compensation Dossiers**, the **Centre for Asia Minor Studies (KMS)** village archives, and Greek resettlement ***Dimotologia*** annotated *prosfyx ek [village]*.
   - Always cross-search **both** Greek and Turkish town names (via `wikidata-balkans`), e.g., *Smyrna / İzmir*, *Trebizond / Trabzon*, *Kerasounta / Giresun*, *Kydonies / Ayvalık*, *Caesarea / Kayseri*.
2. **Pre-1912/1918 US Ship Manifest "Country of Origin" Firewall:**
   - **Greece:** Pre-1912 immigrants from Thessaloniki, Kastoria, Kavala, Ioannina, Chania, Heraklion, or Lesbos appear as **"Turkey"** or **"Turkey in Europe"**; Dodecanese (1912–1947) as **"Italy"**.
   - **Balkans:** Pre-1918 Croatians from Dalmatia/Istria appear as **"Austria"**; from Croatia-Slavonia as **"Hungary"**; Transylvanians as **"Hungary"**; Bukovinians as **"Austria"**; Bessarabians as **"Russia"**.
3. **Trace Women via Brothers' *Mitroo Arrenon*:**
   - When 19th-century Greek female birth/marriage records are sparse, locate a brother in the municipal ***Mitroo Arrenon* (Male Register, 1833+)** to prove the father's given name, exact birth village, and family *dimos*, then trace forward into the ***Dimotologio*** family roll and Orthodox ***Adeia Gamou*** marriage licenses.
4. **Rate Limiting & Access Rules:**
   - All HTTP calls in [`scripts/greek_balkan_cli.py`](file:///home/antigravity/ItIsCuthNotCup/genealogy-agent-skills/greek-balkan-and-mediterranean-genealogy/scripts/greek_balkan_cli.py) enforce cross-process `1 req/s` rate limiting via `fcntl` on `/tmp/greek_balkan_ratelimit.lock`. Never bypass logins, paywalls, or CAPTCHAs on third-party portals.
