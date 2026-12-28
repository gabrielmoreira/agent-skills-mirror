---
name: german-austrian-swiss-dach-genealogy
description: >-
  Evidence-first genealogy workflow for Germany, Austria, Switzerland (DACH),
  Former German Eastern Territories, Bohemia/Sudetenland, and Alsace-Lorraine.
  Queries live Matricula Online parish registers and book inventories, German
  Wikisource (ADB & BLKÖ biographies), DNB GND via lobid.org + Swiss GeoAdmin
  BFS municipalities, and Deutsche Nationalbibliothek SRU for Ortssippenbücher;
  bundles deterministic Kurrentschrift/Fraktur + feminine -in surname variant
  generation, DACH jurisdiction routing (Prussia Oct 1874, Imperial Germany Jan
  1876, PStG 110/80/30 privacy closures, Swiss Bürgerort, Alsace 1792+), and a
  WWII Destruction Anti-Myth Firewall.
---

# German, Austrian & Swiss (DACH) Genealogy

## Overview
DACH genealogy spans shifting empires, principalities, and confessions, yet follows **remarkably structured civil and ecclesiastical rules** once you stop searching under modern borders or anglicized US spellings:
1. **Civil Registration Dates Vary Sharply by Territory:** **Alsace-Lorraine & left-bank Rhineland** began civil registration in **1792/1798** (French *État Civil*), **Prussia** began **1 October 1874**, **Imperial Germany** nationwide **1 January 1876**, **Switzerland** federally **1 January 1876**, while **Austria & Bohemia** kept **parish registers (*Matriken*)** as legal state vital records until **1938/1949**.
2. **German *Personenstandsgesetz* (PStG § 5) Privacy Windows:** Public archive release in Germany occurs strictly after **110 years for births**, **80 years for marriages**, and **30 years for deaths** (in 2026: births ≤1915, marriages ≤1945, deaths ≤1995). Newer records sit at the local *Standesamt* and remain accessible to **direct descendants** with lineage proof (PStG § 62).
3. **Pre-1918 "Germany" or "Austria" on US Records Is Only a Starting Clue:** A manifest saying *"Austria"* routinely means **Bohemia, Moravia, Galicia, Bukovina, or Tyrol**; *"Prussia"* spans everything from **Cologne** to **Silesia, Pomerania, Posen, and East Prussia**.

> **Evidence Grading Standard:** Every archive and endpoint below is graded **`VERIFIED`** (queried live during build/verification with HTTP 200 structured records) or **`DOCUMENTED`** (confirmed via authoritative archival guides). Never fabricate dates, parish links, or record holdings.

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/dach_archives_cli.py`)
- Pair with `surname-reverse-engineering`, `immigrant-name-change-forensics`, `jewish-holocaust-and-diaspora-genealogy` (for German/Austrian Jewish *Matriken*, DÖW, BEG restitution, and Shoah tracing), `open-archives-and-books`, and `interactive-family-tree-builder`.

## Quick Start
```bash
# 1. Search Matricula Online for free digitized Catholic/parish books & extract book inventories
uv run scripts/dach_archives_cli.py matricula \
  --place "Salzburg" --fetch-books 3 --limit 15 --output /tmp/matricula_salzburg.json

# 2. Search German Wikisource ADB (Allgemeine Deutsche Biographie) & BLKÖ (Habsburg biographies)
uv run scripts/dach_archives_cli.py wikisource-bio \
  --query "Mozart" --collection adb-blko --fetch-extracts 3 --limit 10 --output /tmp/ws_mozart.json

# 3. Query DNB GND Gazetteer (lobid.org) + verify Swiss Bürgerort BFS municipality numbers
uv run scripts/dach_archives_cli.py gnd-gazetteer \
  --name "Grindelwald" --entity-type place --include-swiss-bfs --limit 5 --output /tmp/gnd_grindelwald.json

# 4. Discover published Ortssippenbücher / Ortsfamilienbücher via Deutsche Nationalbibliothek SRU
uv run scripts/dach_archives_cli.py dnb-ofb \
  --place "Eppingen" --limit 10 --output /tmp/dnb_eppingen.json

# 5. Generate Kurrentschrift/Fraktur orthographic variants + strip/add feminine -in suffix + warnings
uv run scripts/dach_archives_cli.py kurrent-variants \
  --surname "Müllerin" --output /tmp/kurrent_mullerin.json

# 6. Route any DACH jurisdiction & compute exact PStG privacy-release status
uv run scripts/dach_archives_cli.py route-dach \
  --region imperial-germany --town "Heidelberg" --event-year 1918 --event-type birth \
  --output /tmp/route_de.json
```

---

## Regional & Jurisdictional Playbook

| Region / Historical State | Civil Start & Privacy Rules | Primary Archives & Verification Status | Critical Traps & Breakthroughs |
| --- | --- | --- | --- |
| **Prussia (*Preußen*)** (Brandenburg, Berlin, Rhineland, Westphalia, Hanover, Schleswig-Holstein, Hesse-Nassau, Saxony Prov.) | **1 Oct 1874** (*Standesamt*); Rhineland left bank **1798** (French *État Civil*).<br>PStG: **110 / 80 / 30 yrs**. | **Matricula Online** (`matricula` CLI — `VERIFIED` FREE Catholic scans: Münster, Paderborn, Hildesheim, Cologne, Osnabrück); **Archion** (`archion.de`, `DOCUMENTED` paid Protestant); **Landesarchiv NRW** (`archive.nrw.de`, `DOCUMENTED` free *Standesamt* & 1798 *Zivilstandsregister*); **Landesarchiv Berlin** (*P Rep.*); **Arcinsys Hessen/Niedersachsen** (`DOCUMENTED`). | **Duplicate *Zweitregister*:** 1874–1938 Prussian registrars sent duplicate books (*Zweitregister / Nebenregister*) to district courts/archives — if the local *Standesamt* burned, the duplicate often survives in the *Landesarchiv* or *Kreisarchiv*! |
| **Imperial Germany** (Bavaria, Württemberg, Baden, Hesse, Saxony, Thuringia, Mecklenburg, Hamburg/Bremen) | **1 Jan 1876** (*Reichsgesetz*).<br>Earlier: **Baden** 1810 church-state *Standesbücher*, **Hamburg** Dec 1865, **Frankfurt** 1850, **Palatinate** 1798.<br>PStG: **110 / 80 / 30 yrs**. | **Matricula Online** (`matricula` CLI — `VERIFIED` FREE Catholic: Passau, Augsburg, Regensburg, Würzburg, Bamberg, Eichstätt, Speyer, Fulda, Mainz); **DNB SRU** (`dnb-ofb` CLI — `VERIFIED` *Ortssippenbücher*); **Archion** (`DOCUMENTED` paid Protestant); **Landesarchiv Baden-Württemberg** (`landesarchiv-bw.de`, `DOCUMENTED` FREE 1810–1870 *Standesbücher* & *Auswanderer*); **Staatsarchiv Hamburg** (`DOCUMENTED` passenger lists 1850–1934). | **Bavarian *Heimatrecht* & *Auswanderungskonsens*:** Bavarian/Württemberg emigrants had to obtain official emigration permission (*Entlassung*) — state archive *Auswanderer* files name exact village, debts, and family members! **Bremen** pre-1907 lists were largely pulped; pivot to Hamburg or home-state *Auswanderer* files. |
| **Former Eastern Territories** (Silesia, Pomerania, East & West Prussia, Posen, Neumark) | **1 Oct 1874** (Prussian *Standesamt*).<br>Poland privacy: **100 yrs birth, 80 yrs marriage, 80 yrs death**; Berlin *Standesamt I*: **110 / 80 / 30**. | **Matricula Online** (`matricula` CLI — `VERIFIED` select Silesian/Breslau registers); **Szukaj w Archiwach** (`szukajwarchiwach.gov.pl`, `DOCUMENTED` FREE Polish State Archive scans — Incapsula bot-gated, use browser); **Standesamt I in Berlin** (`DOCUMENTED`); **BaSiS / Pommerscher Greif** (`DOCUMENTED`); **Geneteka** (`geneteka.genealodzy.pl`, `DOCUMENTED`); **Poznan Project** (`poznan-project.org`, `DOCUMENTED` 1800–99); **EZAB Berlin** (`DOCUMENTED`); **Bundesarchiv *Lastenausgleich* / HOK Bayreuth** (`DOCUMENTED`). | **Anti-Loss Rule:** Most eastern *Standesamt* and parish books did **NOT** vanish — they survive in Polish State Archives (*Archiwum Państwowe*) OR at *Standesamt I in Berlin*! Search **both German and Polish/Russian town names** (e.g., *Breslau / Wrocław*, *Stettin / Szczecin*, *Danzig / Gdańsk*, *Königsberg / Kaliningrad*). Check **Heimatortskarteien (HOK)** (17M+ post-1945 expellee cards filed by prewar street!). |
| **Austria, Bohemia, Moravia & Sudetenland** | **Parish *Matriken* WERE state vital records until 1938** (Austria/Sudetenland) or **1949** (Czechoslovakia)!<br>Austria PStG: **100 / 75 / 30 yrs**. | **Matricula Online** (`matricula` CLI — `VERIFIED` FREE Austrian *Matriken*; note Tirol links out to `matriken.tirol.gv.at`); **German Wikisource BLKÖ** (`wikisource-bio` CLI — `VERIFIED`); **ANNO** (`anno.onb.ac.at`, `DOCUMENTED` historic newspapers & *Todesanzeigen*); **GenTeam.at** (`DOCUMENTED` FREE Vienna & Austrian/Bohemian indices); **Czech Free Regional Archives** (`DOCUMENTED`: *Porta Fontium* Plzeň, *SOA Litoměřice*, *Acta Publica* Brno, *DigiArchiv* Třeboň, *eBadatelna* Prague, *Vademecum* Opava, *Zámrsk*). | **No Pre-1938 Secular *Standesamt*:** For Catholic/Protestant ancestors in Austria or Bohemia, go straight to *Matricula* or the Czech regional archive! Track families across generations using **house numbers (*Hausnummer / Konskriptionsnummer*)** recorded in every baptism, marriage, and burial. |
| **Switzerland (*Schweiz / Suisse / Svizzera*)** | **1 Jan 1876** (Federal *Zivilstandsamt*); earlier cantonal *Rodel* (Bern from **1528**!).<br>ZGB/ZStV: typically **100–120 / 100 / 30–70 yrs**. | **Swisstopo / GeoAdmin BFS** (`gnd-gazetteer --include-swiss-bfs` CLI — `VERIFIED` official municipality BFS numbers); **Historisches Lexikon der Schweiz (HLS)** (`hls-dhs-dss.ch`, `DOCUMENTED` — HTTP 403 to bots, open in browser); ***Familiennamenbuch der Schweiz*** (`hls-dhs-dss.ch/famn/`, `DOCUMENTED`); **Cantonal *Staatsarchive*** (`DOCUMENTED` — e.g., *Staatsarchiv Bern* free *Kirchenbücher*, *Zürich*, *Basel-Stadt*). | **The *Bürgerort* (Place of Origin) Superpower:** See dedicated section below! Never confuse *Geburtsort* (birthplace) with *Bürgerort / Heimatort*. |
| **Alsace-Lorraine (*Elsass-Lothringen*)** | **20 Sep 1792** (French *État Civil* — continuous through 1871–1918 German rule!).<br>French law: **75 yrs birth/marriage, deaths immediate**. | **Archives d'Alsace — Bas-Rhin (*Adeloch*)** (`archives.bas-rhin.fr`, `DOCUMENTED` FREE *État Civil* 1792–1912 + parish); **Haut-Rhin** (`archives.haut-rhin.fr`, `DOCUMENTED`); **Moselle** (`archives57.com`, `DOCUMENTED`); **INSEE Deaths 1970+** (`DOCUMENTED`). | **Language Flip Trap:** Pre-1871 and post-1918 registers are in **French** (plus **French Republican Calendar** dates 1792–1805: *Vendémiaire–Fructidor*); **1871–1918** books are in **German *Kurrentschrift*** under Imperial *Standesamt* forms! Check **1871–1872 *Optants*** lists for Alsatians who chose French citizenship. |

---

## WWII Destruction Anti-Myth Firewall

**"All German records burned in World War II" is a myth.** Destruction was heavily localized (specific bombed city centers or 1945 combat zones) — and German bureaucracy built multiple redundant paper trails. When a local archive claims loss or returns a gap, check **all seven** surviving backup layers before conceding a brick wall:

1. **Duplicate Civil Registers (*Zweitregister / Nebenregister*):** From 1874/1876 onward, *Standesämter* sent an exact contemporary duplicate of every birth, marriage, and death register to the supervising court (*Amtsgericht*) or state archive. When a town hall's *Erstregister* burned, the *Zweitregister* frequently survived untouched at the *Landesarchiv* or *Kreisarchiv*.
2. **Parallel Church Books (*Kirchenbücher*):** Even after civil registration began (1874/1876), Catholic and Protestant parishes kept their own baptism, marriage, and burial books — plus diocesan **duplicate transcripts (*Kirchenbuchduplikate*)**. Check **Matricula Online** (free Catholic) and **Archion** (Protestant), and remember **LDS microfilms / FamilySearch** filmed thousands of German/eastern registers *before* or shortly after WWII.
3. **Village Family Books (*Ortssippenbücher* / *Ortsfamilienbücher* — OSB/OFB):** Hundreds of German towns (especially Baden, Württemberg, Hesse, Palatinate, and Lower Saxony) had complete multi-century village family reconstitutions compiled from parish and civil records — many compiled before WWII loss! Query `dnb-ofb` (`services.dnb.de/sru/dnb`) and browse `online-ofb.de` (note: Anubis bot-check in automated tools; open in browser).
4. **Police Resident Registration Cards (*Melderegister / Meldekarten / Einwohnermeldekarten*):** German and Austrian cities required every resident (including servants, boarders, and apprentices) to register with the police upon moving in or out, recording **birth date, exact birthplace, religion, parents/spouse, previous address, and next destination**! Famous surviving sets include **Munich**, **Vienna (*Wiener Meldezettel*)**, **Hamburg**, and **Berlin (*Einwohnermeldekartei* — partially reconstructed via *Adressbücher* & *Lastenausgleich*)**.
5. **City & Business Directories (*Adressbücher*):** Annual *Adressbücher* survive for nearly every German and Austrian city (18th–20th c.) at municipal digital libraries (e.g., *Lehmann's Wiener Adressbuch*, Bavarian State Library *MDZ*, Berlin ZLB) — proving exact residence years, occupations, and when a husband died (switching to *"Müller, Anna, Wwe."* = widow!).
6. **Port & Emigration Records (*Auswandererlisten* & *Auswanderungsakten*):**
   - **Hamburg Passenger Lists (1850–1934):** Survived WWII virtually intact (note **1915–1919 WWI gap**); include both direct and indirect sailings and name exact German/Austrian *Geburtsort / Herkunftsort*.
   - **Bremen Passenger Lists:** Pre-1907 lists were largely destroyed by deliberate space-saving pulping (NOT just bombing) and WWII bombing, though **1920–1939** partial lists (*Passagierlisten Bremen / Die Maus*) and **Bremerhaven / US arrival manifests** survive.
   - **Home-State Emigration Petitions (*Auswandererakten / Entlassungsurkunden*):** In Württemberg, Baden, Bavaria, Hesse, and Prussian provinces, emigrants had to apply for formal release from citizenship and military duty, generating dossiers naming wife, minor children, property sales, and destination!
7. **Postwar Expellee & Tracing Archives (*Heimatortskarteien* & *Lastenausgleich*):** For families from Silesia, Pomerania, East/West Prussia, Posen, or the Sudetenland, **Bundesarchiv *Lastenausgleichsarchiv* (Bayreuth)** holds property-loss claims with sworn prewar pedigrees, and the **17+ million *Heimatortskarteien* (HOK)** cards (organized by pre-1945 town and street address!) reunite neighbors and confirm survival/death after 1945.

---

## The Swiss *Bürgerort* (Place of Origin) Superpower

Switzerland's civil registration system works differently from almost anywhere else in the world — **understanding *Bürgerort* unlocks centuries of records in one move:**
1. **Citizenship Is Municipal and Hereditary:** Every Swiss citizen holds legal citizenship in an ancestral municipality called the ***Bürgerort*** (or ***Heimatort*** / French *lieu d'origine* / Italian *luogo d'attinenza*), **NOT** necessarily where they were born (*Geburtsort*) or lived (*Wohnort*).
2. **All Vital Events Report Back to the *Bürgerort*:** Under federal law (1876+) and earlier cantonal rules, if a family from Grindelwald (BE) moved to Zurich, Basel, or even emigrated to Ohio and registered births/marriages at a Swiss consulate, those events were transmitted back to the ***Familienregister*** (multi-generation linked family sheets) at their *Bürgerort*!
3. **Three-Step Swiss Workflow:**
   - **Step 1 — Find the *Bürgerort*:** Check US naturalization papers, Swiss passports (*Heimatschein*), passenger lists (*"from Bern / Canton Aargau"*), OR look up the surname in the ***Familiennamenbuch der Schweiz*** (`https://hls-dhs-dss.ch/famn/`), which lists every Swiss municipality where a surname held citizenship before 1962.
   - **Step 2 — Check Municipal Mergers (*Gemeindefusionen*):** Run `uv run scripts/dach_archives_cli.py gnd-gazetteer --name "<Place>" --include-swiss-bfs` to verify the official Swiss BFS municipality number and canton.
   - **Step 3 — Query Cantonal *Staatsarchive* & HLS:** Read historical parish/municipal context in the ***Historisches Lexikon der Schweiz (HLS)*** (`https://hls-dhs-dss.ch/`, browser) and pull pre-1876 *Kirchenbücher / Taufrodel* from the canton's *Staatsarchiv* (e.g., Bern's *Rodel* back to 1528 are free online!).

---

## *Kurrentschrift* & *Fraktur* Paleography Tips

Before 1941, German, Austrian, and German-Swiss parish and civil clerks wrote in ***Kurrentschrift*** (handwritten pointed script) and printed books in ***Fraktur*** (blackletter type):
1. **The Feminine `-in / -inn` Suffix Trap (17th–19th c.):** In parish registers, married and unmarried women routinely had `-in` or `-inn` appended to their father's or husband's surname — often **with an added umlaut**!
   - *Anna Maria Müllerin* → surname is **Müller**, NOT *Müllerin*.
   - *Catharina Bäuerin* → surname is **Bauer** (or *Bäuer*).
   - *Magdalena Schmidin* → surname is **Schmid / Schmidt**.
   - Always run `uv run scripts/dach_archives_cli.py kurrent-variants --surname "<name>"` so you search **both** bare and `-in` forms plus ASCII transliterations (`ä→ae/a`, `ö→oe/o`, `ü→ue/u`, `ß→ss/sz`).
2. **The Classic *Kurrent* Letter-Confusion Traps:**
   - **`n / u / e / r`:** Share almost identical zig-zag downstrokes (*Grundstriche*). Only a tiny overhead arc (***u-Bogen***) marks **`u`** — without checking for the *u-Bogen*, *Braun* reads as *Brann* and *Bauer* as *Baner*!
   - **`B / L` & `C / E` & `K / R` (Capitals):** Nearly identical loop skeletons; compare capitals against known words on the same page (e.g., *Berlin*, *Carl*, *Richter*).
   - **`f / long-s (ſ) / h`:** All three extend above and below the line; medial `ſz / ſs` (`ß`) frequently misreads as `fh`, `ff`, or `hs`.
   - **`k / t / l` & `-dt / -tt / -t`:** Final `-dt/-tt/-t` collapse visually; always check sibling records.
3. **Latinized & Numbered Months (`7bris`–`Xbris`):** Early parish books use Latin dates — **`7bris` / `Septembris` = September**, **`8bris` = October**, **`9bris` = November**, **`Xbris` / `10bris` = December** (NEVER July–October!). Watch **`†`** = died/buried, **`oo`** = married, **`*`** = born, **`~`** = baptized, **`cop.` (*copulati*)** = married, **`rel.` (*relicta*)** = widow, **`Juv.` (*juvenis*)** = bachelor/unmarried young man.

---

## Rate Limiting & Portal Access Notes
- `scripts/dach_archives_cli.py` enforces a strict cross-process `fcntl` lock at `1 req/s` (`/tmp/dach_archives_ratelimit.lock`) with exponential backoff on HTTP 429/5xx.
- **Anti-Bot / Browser-Only Portals (Never Bypass):** CompGen GOV (`gov.genealogy.net`), `online-ofb.de`, and `deutsche-digitale-bibliothek.de` currently enforce Anubis proof-of-work checks, `szukajwarchiwach.gov.pl` uses Incapsula, and `hls-dhs-dss.ch` returns HTTP 403 to automated HTTP clients. Open those interactively in a browser rather than scripting around them; use `matricula`, `wikisource-bio`, `gnd-gazetteer`, and `dnb-ofb` for live automated queries.

## Common Mistakes
1. **Assuming *"all German records burned in WWII"*:** Always check *Zweitregister*, *Kirchenbücher* (Matricula/Archion), *Ortssippenbücher*, *Melderegister*, *Adressbücher*, and *Auswanderer* petitions.
2. **Searching Swiss ancestors by birthplace instead of *Bürgerort*:** Always identify the ancestral *Heimatort* first.
3. **Indexing women under `-in` surnames (*Müllerin*, *Bäuerin*):** Strip `-in/-inn` and restore umlauted stems before tracing male/patrilineal lines.
4. **Assuming pre-1874 records are always church-only:** Left-bank Rhineland (1798+), Alsace-Lorraine (1792+), Baden (1810 *Standesbücher*), Hamburg (1865), and Frankfurt (1850) have earlier civil/state registers.
5. **Treating *Ortssippenbücher* or ADB/BLKÖ entries as primary proof:** They are Grade B/C secondary compilations — always corroborate against the original *Kirchenbuch* or *Standesamt* entry.

## CompGen FOKO 1.28-Million German/Central European Surname–Town–Denomination Corpus (`foko-lookup`)

When US census or manifest records only state `"Germany"`, `"Prussia"`, `"Bavaria"`, or `"Austria"` with no village name, **DAGV / CompGen FOKO** (Zenodo record `61683`, CC-BY-SA-4.0, `foko.csv` ~96 MB) acts as a **German/Austrian/Swiss/Prussian/Silesian/Bohemian Cognomix** — indexing **1.28 million** genealogical surname occurrences linked to exact towns, time spans, and religious denominations (Catholic vs. Lutheran vs. Reformed vs. Jewish):
```bash
# 1. Fetch live Zenodo 61683 metadata & direct download URL for foko.csv
uv run scripts/dach_archives_cli.py foko-lookup --output /tmp/foko_meta.json

# 2. Once foko.csv is downloaded locally, triangulate town & denomination clusters for any surname
uv run scripts/dach_archives_cli.py foko-lookup --foko-csv /path/to/foko.csv --surname "Krämer" --limit 25 --output /tmp/foko_kramer.json
```
Pair FOKO surname clusters with `matricula` (Catholic parish books) or Archion (Protestant parish books) and `dnb-ofb` (*Ortssippenbücher*) to pinpoint the exact ancestral village!
