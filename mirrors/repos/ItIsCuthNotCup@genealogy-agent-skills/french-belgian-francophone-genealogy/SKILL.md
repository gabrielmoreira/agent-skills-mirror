---
name: french-belgian-francophone-genealogy
description: >-
  Evidence-first genealogy workflow for France, Belgium (Wallonia & Flanders),
  Quebec & Acadia, Romandy (French-speaking Switzerland), and post-1685 Huguenot
  refugee corridors. Bundles a live stdlib CLI querying the MatchID INSEE French
  Death Index API (1970–present, 27M+ official records with exact birth date and
  birth INSEE commune code) and the French Government GeoAPI (official communes,
  INSEE codes, and historical merged communes), plus an exact bidirectional
  French Republican Calendar converter (An I–An XIV, 1792–1805, with historical
  Années sextiles An III, An VII, An XI) and regional archive routing covering
  Archives Départementales, Tables Décennales, Mentions Marginales (1897/1945),
  Registres Matricules Militaires, ANOM, Rijksarchief/agatha.arch.be,
  BAnQ/PRDH/Drouin, Quebec dit-names, and Swiss Bourgeoisie (Lieu d'origine).
---

# French, Belgian & Francophone Diaspora Genealogy

## Overview
Francophone civil and ecclesiastical archives rank among the most structured and genealogically generous record systems in the world — **if** you exploit their built-in cross-reference shortcuts rather than paging blindly through unindexed registers:
1. **INSEE 1970+ → *Acte de Naissance* → *Mentions Marginales* Chain:** France's open INSEE death index (`insee-deaths` via MatchID) returns an individual's **exact birth date and exact birth commune INSEE code**, letting you pinpoint their birth certificate (*acte de naissance intégral*). On that birth act, **margin annotations (*mentions marginales*)** automatically link forward to **marriages (since 17 Aug 1897)** and **death date/place (since 29 Mar 1945)**!
2. ***Tables Décennales* & *Registres Matricules Militaires*:** 10-year alphabetical indexes (*Tables Décennales*, starting 1802 / An XI) eliminate manual scanning, while military conscription registers (*Registres Matricules*, age 20–46) trace every residential move of a male ancestor across 26 years.
3. **French Republican Calendar (1792–1805):** Civil registers in France, Belgium, Geneva, and annexed Rhineland territories switched to the Republican Calendar from **22 Sep 1792 (`1 Vendémiaire An I`)** through **31 Dec 1805 (`10 Nivôse An XIV`)**. Converting *An III / VII / XI* leap years accurately prevents off-by-one-day and off-by-one-year indexing errors.

## Dependencies
- `uv` (to run the bundled Python 3.10+ stdlib-only CLI `scripts/francophone_cli.py`)
- Pair with `genealogy-gps-research`, `surname-reverse-engineering`, and `open-archives-and-books` (especially `OpenArchieven.nl` for Dutch/Flemish/Walloon church overlaps).

## Quick Start
```bash
# 1. Query live MatchID INSEE French Death Index (1970-present, 27M+ records)
uv run scripts/francophone_cli.py insee-deaths \
  --last-name "Mitterrand" --first-name "Francois" --birth-date "1916" \
  --limit 5 --output /tmp/insee_mitterrand.json

# 2. Resolve French communes, INSEE codes & merged/associated communes (geo.api.gouv.fr)
uv run scripts/francophone_cli.py communes \
  --name "Lille" --limit 5 --output /tmp/communes_lille.json

# 3. Convert French Republican Calendar <-> Gregorian (An I to An XIV)
uv run scripts/francophone_cli.py republican-date \
  --republican "14 Thermidor An VII" --output /tmp/rep_thermidor.json
uv run scripts/francophone_cli.py republican-date \
  --gregorian "1799-11-09" --output /tmp/rep_brumaire.json
uv run scripts/francophone_cli.py republican-date \
  --benchmark --output /tmp/rep_benchmark.json

# 4. Route Francophone archives (france, belgium, quebec-acadia, switzerland, huguenot, all)
uv run scripts/francophone_cli.py route-francophone \
  --region quebec-acadia --surname "Roy dit Desjardins" --year 1798 \
  --output /tmp/route_qc.json

# 5. Query LIVE French IdRef/ABES Authority Solr JSON API (returns PPN, dates, BnF ARK & VIAF cross-links)
uv run scripts/francophone_cli.py idref-authorities \
  --surname "Pasteur" --first-name "Louis" --limit 5 --output /tmp/idref_pasteur.json
```

---

## Live Endpoints & Regional Archive Playbook

| Resource / Region | Status | Primary Archives & High-Yield Record Classes | Critical Traps & Breakthroughs |
| --- | --- | --- | --- |
| **MatchID INSEE Death Index (`deces.matchid.io`)** | `VERIFIED` (Live HTTP 200) | **27M+ official French death records (1970–present)** via `insee-deaths`. Returns exact birth date, birth commune + INSEE code, death date/place, certificate ID, and INSEE source line. | **Does NOT list parents' names** and omits pre-1970 deaths. Use `birth_date_iso` + `birth_insee_code` to request the *acte de naissance intégral* (which names both parents). |
| **French GeoAPI (`geo.api.gouv.fr`)** | `VERIFIED` (Live HTTP 200) | Official communes, 5-digit **INSEE codes**, postal codes, departments, regions, AND **`communes_associees_deleguees`** via `communes`. | **Merged Commune Trap:** Pre-merger *État Civil* & *BMS* registers remain filed under the **former commune name**, not only the modern *commune nouvelle*! |
| **IdRef / ABES French Authority File (`idref.fr/Sru/Solr`)** | `VERIFIED` (Live HTTP 200) | French national academic/library person authority index via `idref-authorities`. Returns exact life dates, professions, `PPN` URL, AND direct **BnF ARK (`catalogue.bnf.fr/ark:/12148/...`)** and **VIAF** cross-IDs! | Treat authority dates as a `B`/`B-` secondary lead until verified against primary *État Civil*. (Direct `data.bnf.fr`/`catalogue.bnf.fr` SRU calls may fail from restricted networks — IdRef bridges straight to BnF ARKs cleanly!) |
| **Metropolitan France & Overseas (*ANOM*)** | `DOCUMENTED` | Free **Archives Départementales (AD)** portals: *État Civil* (20 Sep 1792+), *Tables Décennales* (1802+), *BMS* parish registers (pre-1792, Ordonnance de Villers-Cotterêts 1539 / Code Louis 1667), *Recensements* (1836–1936, incl. **Archives de Paris** indexed 1926–1936 censuses), *Registres Matricules Militaires* (1 R, age 20–46 via *Grand Mémorial*), **Léonore** (*Légion d'honneur* files), **Mémoire des Hommes** (WWI/WWII), *Tables des successions et absences* (3 Q), *Hypothèques*, municipal *Convois funèbres* (e.g., Lyon), Notaries (3 E), and **ANOM** (Algeria 1830–1962, DOM-TOM, Pondicherry, Indochina, *Bagne*). | **Paris (`75`):** 1871 fire destroyed pre-1860 *État Civil* — check *Actes reconstitués* & *Minutier Central*. **Alsace-Moselle (`57/67/68`):** 1871–1918 *Standesamt* acts are in **German** (often Kurrent script); check 1871 *Optants* lists. Note: *Léonore* (Angular SPA), *Mémoire des Hommes* (TLS quirks), and *FranceArchives* (JS redirect) are browser/manual portals rather than headless JSON APIs. |
| **Belgium (Wallonia, Flanders & Brussels)** | `DOCUMENTED` | **Rijksarchief / Archives de l'État en Belgique** (`agatha.arch.be`, free account for scans): French-introduced *État Civil* (1796+) + *Tables Décennales*, pre-1796 Latin parish books, and **1846+ *Registres de population / Bevolkingsregisters*** (continuous household move-in/move-out tracking!). Cross-check border areas via `OpenArchieven.nl`. | **1796–1805 Republican Calendar** used in Belgian departments (*Dyle, Escaut, Jemappes, Lys, Ourthe, Sambre-et-Meuse*). Watch **1839 partition** of Luxembourg/Limburg and French vs. Dutch language shifts in Flanders. |
| **Quebec & Acadia** | `DOCUMENTED` | **BAnQ Numérique** (`numerique.banq.qc.ca`, free civil/notarial/census), **PRDH-IGD** (reconstituted St. Lawrence Valley 1621–1849), **Collection Drouin** (1621–1967), and **CEA Moncton / Stephen A. White** for Acadia & 1755 *Grand Dérangement* (Louisiana, France — *Belle-Île-en-Mer, Poitou, Nantes, La Rochelle*, *Miquelon*). | **Quebec *dit* Names Firewall:** Pioneers & Carignan-Salières soldiers bore aliases (`Roy dit Desjardins`, `Gauthier dit Landreville`). Later branches dropped half — **always search BOTH halves** and pull notarial *contrats de mariage*! |
| **Switzerland (Romandy)** | `DOCUMENTED` | Cantonal archives (*Archives d'État de Genève*, *Archives cantonales vaudoises*, Valais, Fribourg, Neuchâtel, Jura) + *Registres des familles* + Swiss Surname Register (*Répertoire des noms de famille suisses*). | **Bourgeoisie (*Lieu d'origine* / *Heimatort*) Principle:** Records track ancestral **commune d'origine**, NOT birthplace! Extract `originaire de [commune]` before searching cantonal registers. Geneva (`Dept du Léman`) used the Republican Calendar 1798–1805. |
| **Huguenot Refugees (Post-1685)** | `DOCUMENTED` | Pre-1685 Protestant registers & *Registres du Désert* (AD / SHPF Paris / AN Series TT). **Escape Corridors:** Netherlands (*Waalse Kerken* / *Bibliothèque Wallonne* card index on `OpenArchieven.nl` & FamilySearch), England/Ireland (*Threadneedle St.*, *Spitalfields*, *Portarlington*, TNA Denizations), Prussia (*1685 Édit de Potsdam*, *Französischer Dom* Berlin), Switzerland (*Bourses françaises*), and Americas/Cape Colony. | **Transited Generations & Translations:** Refugees often spent 5–20 years in the Netherlands, England, or Geneva before sailing to NY/SC/VA/Cape Colony. Watch surname translations (`Le Blanc` → `White`, `Charpentier` → `Carpenter`, `D'Aubigné` → `Dabney`, `De la Noye` → `Delano`). |

---

## High-Yield French Shortcuts: *Mentions Marginales*, *Tables Décennales*, *Matricules* & *Généalogie Successorale*

1. ***Tables Décennales* (1802 / An XI onward):** Before browsing hundreds of pages of annual *État Civil* books, open the commune's 10-year alphabetical index (*Naissances, Mariages, Décès*). It gives the **exact date** of the act so you jump straight to the entry.
2. ***Mentions Marginales* (Built-in Forward Pointers on Birth Acts):**
   - **Since 17 August 1897:** Marriages (date, place, spouse) are annotated in the margin of each spouse's **birth certificate**.
   - **Since 29 March 1945:** Death date and death commune are annotated in the margin of the **birth certificate** (and divorce/PACS/adoption decrees are similarly annotated).
   - **Workflow:** Find one birth date via `insee-deaths` → request the *acte de naissance intégral* → harvest spouse, parents, and marriage date/place in a single document!
3. ***Registres Matricules Militaires* (Series `1 R` / `R`, classes ~1867–1940) & National Military/Honor Portals:**
   - Every 20-year-old French male was registered in his canton's military roll and tracked until age 46 — recording **parents' names, occupation, physical description, WWI/colonial service**, AND **every change of residence for 26 years**.
   - Pair with **Mémoire des Hommes** (WWI *Morts pour la France*, WWII, Napoleonic officers) and **Base Léonore** (*Légion d'honneur* dossiers often include original *extraits de naissance* and signatures!).
4. ***Recensements de Population* (1836–1936):** Quinquennial household censuses (every 5 years except `1872` instead of `1871`, and `1916` skipped during WWI). From **1921–1936**, they frequently list exact birthplace and foreign nationality (**Archives de Paris** provides indexed 1926, 1931, and 1936 Parisian censuses online!).
5. ***Tables des successions et absences* (Series `3 Q`), *Hypothèques*, *Convois funèbres* & *Généalogie successorale*:**
   - Fiscal estate indexes (**Series `3 Q`**), land-mortgage registers (***Hypothèques***), and municipal burial/funeral convoy ledgers (***Convois funèbres***, e.g., Archives municipales de Lyon) trace heirs, married daughters, and street addresses even when civil certificates are restricted.
   - For intestate heir share estimation under French Civil Code art. 731–758-5 (*représentation par souches*, *fente successorale*) and mandatory **Heir-Contact Ethics & *Contrat de révélation* Anti-Scam** guardrails, pair with `land-probate-and-fan-club-archaeology/scripts/land_probate_cli.py heir-devolution` (indicative genealogical scoping only — a licensed *notaire* validates legal devolution; French civil-status privacy windows are **75 years** for births/marriages with full filiation and **0 years** for deaths).

---

## French Republican Calendar Quick Reference (`An I` – `An XIV`)

Used officially from **22 September 1792 (`1 Vendémiaire An I`)** through **31 December 1805 (`10 Nivôse An XIV`)**, before the Gregorian Calendar resumed on **1 January 1806**. Every year has **12 months of 30 days** plus **5 *Jours Complémentaires* (*Sansculottides*)** — or **6** in the three historical leap years (*Années sextiles*): **`An III`**, **`An VII`**, and **`An XI`**.

| # | Month | Season | Typical Gregorian Span | Historical Benchmarks (CLI-Verified) |
| --- | --- | --- | --- | --- |
| 1 | **Vendémiaire** | Autumn (Vintage) | ~22 Sep – 21 Oct | `1 Vendémiaire An I` = **`1792-09-22`** |
| 2 | **Brumaire** | Autumn (Fog) | ~22 Oct – 20 Nov | `18 Brumaire An VIII` = **`1799-11-09`** |
| 3 | **Frimaire** | Autumn (Frost) | ~21 Nov – 20 Dec | |
| 4 | **Nivôse** | Winter (Snow) | ~21 Dec – 19 Jan | `10 Nivôse An XIV` = **`1805-12-31`** |
| 5 | **Pluviôse** | Winter (Rain) | ~20 Jan – 18 Feb | |
| 6 | **Ventôse** | Winter (Wind) | ~19 Feb – 20 Mar | |
| 7 | **Germinal** | Spring (Seed) | ~21 Mar – 19 Apr | |
| 8 | **Floréal** | Spring (Flower) | ~20 Apr – 19 May | |
| 9 | **Prairial** | Spring (Meadow) | ~20 May – 18 Jun | |
| 10 | **Messidor** | Summer (Harvest) | ~19 Jun – 18 Jul | |
| 11 | **Thermidor** | Summer (Heat) | ~19 Jul – 17 Aug | `14 Thermidor An VII` = **`1799-08-01`** |
| 12 | **Fructidor** | Summer (Fruit) | ~18 Aug – 16 Sep | |
| 13 | **Jours Complémentaires** | Epagomenal (5–6d) | ~17 Sep – 21/23 Sep | Day 6 (*Jour de la Révolution*) only in **An III, VII, XI** |

---

## Mandatory Anti-Myth Firewall
1. **Quebec *dit* Names Trap:** Never treat `Roy` and `Desjardins` (or `Gauthier` and `Landreville`) as unrelated families without checking whether early Canadian ancestors used a `dit` alias and split into separate branches using one half each.
2. **The "All Pre-1860 Paris Records Were Permanently Lost" Myth:** While the May 1871 Paris Commune fires destroyed the *Hôtel de Ville* and *Palais de Justice* civil registers, roughly **one-third (~2.6 million *Actes reconstitués*)** were rebuilt from family copies, alongside surviving Catholic parish reconstructions, *Minutier Central* notarial files, *Tables des successions*, and military/hospital rolls.
3. **The "French Particle `de` Means Nobility" Myth:** Prefixes such as `de`, `du`, `des`, `la`, or `le` in French, Belgian, and Quebec names overwhelmingly indicate **geographic origin** (e.g., *Dupont* = "of the bridge", *de Lille* = "from Lille") — NOT aristocracy.
4. **The "Automatic Huguenot Descent from a French Surname" Myth:** A French-sounding surname in England, the Netherlands, Germany, or the US does NOT prove Huguenot refugee ancestry (many migrants were Walloon Catholics, Napoleonic POWs, Acadians, or 19th-century economic migrants). Require linkage to a documented Protestant temple, *Walloon témoignage*, *denization* roll, or *Édit de Potsdam* colony list.
5. **The "1871–1918 Alsace-Moselle Records Are Missing from French Portals" Trap:** Births, marriages, and deaths in Moselle (`57`), Bas-Rhin (`67`), and Haut-Rhin (`68`) during 1871–1918 were recorded by German *Standesamt* clerks in **German** (often Kurrent script) — and many opted to retain French nationality in the 1871–1872 *Optants* declarations.
6. **Living Privacy & Rate-Limiting Guardrails:** MatchID INSEE records apply exclusively to **deceased** persons (1970–present). Never publish unredacted living individuals' civil acts or bypass login/CAPTCHA walls on third-party portals (`agatha.arch.be`, paid indexes). All HTTP calls in `scripts/francophone_cli.py` enforce cross-process `1 req/s` rate limiting via `/tmp/francophone_ratelimit.lock`.
