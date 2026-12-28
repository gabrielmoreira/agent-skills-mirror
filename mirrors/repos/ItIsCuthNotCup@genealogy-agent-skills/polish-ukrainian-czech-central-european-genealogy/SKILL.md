---
name: polish-ukrainian-czech-central-european-genealogy
description: >-
  Evidence-first genealogy protocol for Poland, Ukraine, Czechia, Slovakia,
  Hungary, Croatia-Slavonia, Transylvania, Bukovina, Subcarpathian Rus,
  Lithuania, and Belarus across the Austrian, Prussian/German, and Russian
  empires. Queries live Matricula Online parish books (Silesia/Teschen/borderlands),
  Wikidata multilingual historical town names (Lwów/Lemberg/Lviv,
  Pressburg/Pozsony/Bratislava, Breslau/Wrocław), Czech National Library
  Kramerius 5 public directories & full-text OCR, and Internet Archive Central
  European gazetteers/schematismuses; bundles a deterministic 11-region
  partition-router (sovereignty, scripts, 1868 Cyrillic switch, privacy
  windows, Zabużański transfers) and an 85-term multilingual vital decoder +
  feminine suffix un-inflector (-ska/-owa/-ówna/-ová/-né).
---

# Polish, Ukrainian, Czech, Slovak, Hungarian & Central European Genealogy

## Overview
Before 1918, Central and Eastern Europe was governed by three overlapping empires (**Austro-Hungarian**, **Prussian/German**, and **Russian**), and single villages routinely changed country, official language, and alphabet three or four times within one ancestor's lifetime:
1. **Empire Determines Record Regime, Script & Survival:** A family from **Kraków/Lviv** (*Austrian Galicia*) has Latin/Polish/German parish *Metryki* indexed by **Austrian *Hausnummer*** house numbers; a family 30 km north in **Kielce/Lublin** (*Congress Poland*) has Napoleonic prose civil-parish acts in Polish (1808–1867) that suddenly flip to **handwritten Russian Cyrillic in 1868**; a family in **Poznań/Wrocław** (*Prussia*) enters universal secular *Standesamt* civil registration on **1 October 1874**; and a family in **Košice/Ungvár/Cluj** (*Kingdom of Hungary*) enters universal Hungarian civil registration on **1 October 1895**.
2. **Never Search Under One Language or Modern Border:** Every town, surname, and column header shifted with imperial rule (*Lwów / Lemberg / Lviv / Львів*; *Pressburg / Pozsony / Prešporok / Bratislava*; *Breslau / Wrocław*).
3. **Post-WWII Evacuation & Border Transfers:** Millions of parish and civil registers east of the Bug/San rivers (*Zabużański* collections) and east of the Oder-Neisse line were evacuated rather than destroyed — sitting today in **AGAD Warsaw (Fond 301)**, **USC Warszawa-Śródmieście**, **Standesamt I in Berlin**, or **TsDIAL Lviv / LVIA Vilnius / NIAB Minsk**.

> **Evidence Grading Standard:** Every endpoint and archive below is explicitly tagged **`VERIFIED`** (probed and tested live on HTTP 200 during build/verification) or **`DOCUMENTED`** (authoritative portal requiring interactive browser access, login, or API key). Never bypass Incapsula/WAF/CAPTCHA/login walls or fabricate holdings.

## Dependencies
- `uv` (runs the stdlib-only Python 3.10+ CLI `scripts/central_euro_cli.py`)
- Pair with `german-austrian-swiss-dach-genealogy` (for German/Austrian *Kurrentschrift*, HOK, and Standesamt I), `jewish-holocaust-and-diaspora-genealogy` (for Galician/Polish/Hungarian/Czech Jewish *Metryki*, JRI-Poland, CDEC, DÖW, Holocaust.cz), `middle-eastern-armenian-romani-and-post-soviet-genealogy` (for Soviet repressions, OpenList, Ostarbeiter, EWZ), `surname-reverse-engineering`, and `immigrant-name-change-forensics`.

## Quick Start
```bash
# 1. Search Matricula Online (live HTTP 200) for Catholic parish books in Silesia / Teschen / borderlands
uv run scripts/central_euro_cli.py matricula \
  --place "Breslau" --fetch-books 2 --limit 10 --output /tmp/matricula_breslau.json

# 2. Resolve multilingual historical town names & coordinates via Wikidata MediaWiki API (live HTTP 200)
uv run scripts/central_euro_cli.py wikidata-placenames \
  --place "Lviv" --limit 3 --output /tmp/wd_lviv.json

# 3. Search Czech National Library Kramerius 5 public directories & full-text OCR (live HTTP 200)
uv run scripts/central_euro_cli.py kramerius-cz \
  --query "Novák" --mode ocr --title-filter "Adresář" --limit 5 --output /tmp/kramerius_novak.json

# 4. Search Internet Archive for Central European gazetteers, Schematismus & Skorowidz (live HTTP 200)
uv run scripts/central_euro_cli.py archive-gazetteers \
  --query "Schematismus OR Skorowidz" --region galicia --limit 5 --output /tmp/ia_galicia.json

# 5. Route any of the 11 historical regions by year for sovereignty, script, privacy & archives
uv run scripts/central_euro_cli.py partition-router \
  --region congress-poland --year 1875 --event-type birth --output /tmp/route_cp_1875.json

# 6. Decode 85 multilingual vital terms & un-inflect Polish/Czech/Ukrainian/Hungarian feminine surnames
uv run scripts/central_euro_cli.py decode-vital-terms \
  --term "urodzony" --surname "Kowalczykówna" --output /tmp/decode_kowalczyk.json
```

---

## Three-Empires & Interwar Playbook (`VERIFIED` vs. `DOCUMENTED`)

| Region (`--region`) | Imperial Sovereignty & Civil Start | Expected Languages & Scripts | Privacy Closure Rules | Primary Archives & Verification Status |
| --- | --- | --- | --- | --- |
| **Galicia** (`galicia`) | Polish-Lithuanian Commonwealth -> **Austria (1772–1918)** -> II RP Poland (1918–39) -> Split Poland / Ukraine (1945+) | **Latin** (RC) + German/Polish headings; **Greek Catholic** (Latin/Polish/Church Slavonic); Jewish (German/Polish); Austrian ***Hausnummer***. | Poland: **100 / 80 / 80 yrs** (birth/marriage/death); Ukraine: **75 yrs**. | `archive-gazetteers` (`VERIFIED`), `wikidata-placenames` (`VERIFIED`); **AGAD Warsaw Fond 301** (`agad.gov.pl`, `DOCUMENTED` *Zabużański*), **Szukaj w Archiwach** (`szukajwarchiwach.gov.pl`, `DOCUMENTED` Incapsula WAF), **Geneteka** (`geneteka.genealodzy.pl`, `DOCUMENTED`), **TsDIAL Lviv** (`tsdial.archives.gov.ua`, `DOCUMENTED`). |
| **Congress Poland** (`congress-poland`) | Commonwealth -> Duchy of Warsaw (**1808** Napoleonic Code civil-parish hybrid) -> **Russian Empire (1815–1918)** -> Poland (1918+); universal USC **1 Jan 1946**. | **Polish** prose paragraphs (1808–1867) -> **RUSSIAN CYRILLIC ONLY (1868–1917)** -> Polish (1918+). | Poland: **100 / 80 / 80 yrs**. | `wikidata-placenames` (`VERIFIED`); **Geneteka** (`geneteka.genealodzy.pl`, `DOCUMENTED` huge 1868–1917 Cyrillic indexing), **Szukaj w Archiwach** (`szukajwarchiwach.gov.pl`, `DOCUMENTED` Incapsula WAF), **Metryki Genealodzy** (`metryki.genealodzy.pl`, `DOCUMENTED`). |
| **Prussian Posen & Silesia** (`prussian-posen-silesia`) | **Prussia (1742/1772/1793–1918)** -> **1 Oct 1874 *Standesamt*** civil start -> Split Poland / Weimar Germany -> Poland (1945+). | Latin/Polish (Catholic) & German *Kurrent* (Protestant) pre-1874; **German *Kurrent* *Standesamt*** (1874–1918/45). | Poland: **100 / 80 / 80 yrs**; Berlin *Standesamt I*: **110 / 80 / 30 yrs**. | `matricula` (`VERIFIED` `/en/polen/breslau/` & Teschen), `wikidata-placenames` (`VERIFIED`); **BaSIA** (`basia.famula.pl`, `DOCUMENTED` Wielkopolska), **Szukaj w Archiwach** (`DOCUMENTED`), **Standesamt I Berlin / HOK Bayreuth** (`DOCUMENTED`). |
| **Bohemia, Moravia & Czech Silesia** (`bohemia-moravia`) | **Habsburg / Austria (to 1918)** -> Czechoslovakia (1918–38, 1945–92) -> Czechia (1993+). Parish *matriky* were state records until **1 Jan 1950** (Sudetenland 1938). | **Latin**, **German *Kurrent***, or **Czech**; mandatory Josephinian ***čísla popisná / Hausnummern***. | Czechia: **100 yrs birth / 75 yrs marriage / 75 yrs death** (*whole-book* rule!). | `kramerius-cz` (`VERIFIED` *Chytilův adresář/místopis* & full-text OCR), `matricula` (`VERIFIED` Teschen/borders), `wikidata-placenames` (`VERIFIED`); **MZA ActaPublica** (`mza.cz/actapublica/`, `DOCUMENTED`), **Porta Fontium** (`portafontium.eu`, `DOCUMENTED` SSL/browser), **eBadatelna** (`ebadatelna.soapraha.cz`, `DOCUMENTED`), **DigiArchiv / Litoměřice / Opava / Zámrsk** (`DOCUMENTED`). |
| **Slovakia / Upper Hungary** (`slovakia-upper-hungary`) | **Kingdom of Hungary (to 1918)** -> **1 Oct 1895** Hungarian civil start -> Czechoslovakia (1918+). | **Latin** (to ~1840s) -> **Hungarian** (~1840s–1918, surname FIRST) -> **Slovak** (1918+). | Slovakia: **100 yrs** across civil/vital books. | `wikidata-placenames` (`VERIFIED`), `kramerius-cz` (`VERIFIED` *Chytilův adresář Slovenska*); **Slovakiana** (`slovakiana.sk`, `DOCUMENTED`), **RadixIndex** (`radixindex.com`, `DOCUMENTED`), **FamilySearch Slovakia Church Books** (`DOCUMENTED` login). |
| **Subcarpathian Rus** (`subcarpathian-rus`) | **Hungary (to 1918)** (**1 Oct 1895** civil start) -> Czechoslovakia (1919–38) -> Hungary (1939–44) -> Soviet/Ukraine (1945+). | Latin / Church Slavonic / Hungarian -> **Hungarian (1895–1918)** -> Czech/Rusyn -> Ukrainian/Russian Cyrillic. | Ukraine: **75 yrs**. | `wikidata-placenames` (`VERIFIED`); **DAZO Uzhhorod & Berehove** (`dazo.gov.ua`, `DOCUMENTED`), **FamilySearch** (`DOCUMENTED` login). |
| **Volhynia & Podolia** (`volhynia-podolia`) | Commonwealth (to 1793) -> **Russian Empire (1793–1917)** -> Interwar split (Poland/USSR 1921) -> Ukraine (1940/91+). | **Russian Cyrillic** Orthodox *metricheskie knigi* (Julian calendar!); Latin/Polish pre-1848 Catholic -> Russian 1848–1917. | Ukraine: **75 yrs**; AGAD Fond 301: **100 / 80 / 80 yrs**. | `wikidata-placenames` (`VERIFIED`); **TsDIAK Kyiv / DAZhO Zhytomyr / DAVO Lutsk / DAVnO Vinnytsia** (`DOCUMENTED`), **AGAD Warsaw Fond 301** (`DOCUMENTED`). |
| **Hungary** (`hungary`) | **Kingdom of Hungary (to 1918)** (**1 Oct 1895** *állami anyakönyvek* civil start) -> Hungary (1920+). | **Latin** (pre-1840s) -> **Hungarian** (1840s+, surname FIRST, `-né` married forms). | Hungary: **90 / 60 / 30 yrs** (130 yrs if DOB unknown). | `wikidata-placenames` (`VERIFIED`), `archive-gazetteers` (`VERIFIED`); **Hungaricana** (`archives.hungaricana.hu`, `DOCUMENTED`), **RadixIndex** (`radixindex.com`, `DOCUMENTED`), **MACSE** (`macse.hu`, `DOCUMENTED`). |
| **Croatia-Slavonia & Dalmatia** (`croatia-slavonia`) | Hungarian Crown (Croatia-Slavonia) / Austria (Dalmatia) / Military Frontier (to 1881) -> Yugoslavia -> Croatia; universal civil **1946** (**1895** only in Međimurje/Baranja). | Latin, Croatian, Serbian Cyrillic, Italian (Dalmatia), Hungarian (Međimurje/Baranja), German. | Croatia: **100 yrs** (or 70 yrs post-death). | `matricula` (`VERIFIED` borderlands), `wikidata-placenames` (`VERIFIED`); **ARHiNET** (`arhinet.arhiv.hr`, `DOCUMENTED`), **FamilySearch** (`DOCUMENTED`). |
| **Transylvania & Bukovina** (`transylvania-bukovina`) | **SPLIT:** Transylvania/Banat = **Hungary** (**1 Oct 1895** civil) -> Romania (1918+); Bukovina = **Austria** (1775–1918 parish + *Hausnummer*) -> Romania (1918) -> Split Ukraine/Romania (1940/45+). | Transylvania: Hungarian/German/Romanian/Latin; Bukovina: German/Romanian/Ukrainian/Polish/Yiddish. | Romania: **100 yrs**; Ukraine (Chernivtsi): **75 yrs**. | `wikidata-placenames` (`VERIFIED`), `archive-gazetteers` (`VERIFIED`); **Arhivele Naționale ale României** (`DOCUMENTED`), **DACO Chernivtsi** (`DOCUMENTED`). |
| **Lithuania & Belarus** (`lithuania-belarus`) | Grand Duchy (to 1795) -> **Russian Empire NW Krai (1795–1917)** -> Interwar Lithuania / II RP Poland / BSSR -> Lithuania & Belarus (1991+). | Latin/Polish pre-1848 -> **Russian Cyrillic (1848/64–1917)**; 1839 Uniate abolition; 1897 Census survives heavily! | Lithuania: **100 yrs**; Belarus: **75 yrs**. | `wikidata-placenames` (`VERIFIED`); **ePaveldas / LVIA Vilnius** (`epaveldas.lt`, `DOCUMENTED`), **NIAB Minsk & Grodno** (`niab.by`, `DOCUMENTED`), **AGAD Warsaw** (`DOCUMENTED`). |

*(Note on `DOCUMENTED` portals: `polona.pl` uses an Angular SPA with reCAPTCHA; `api.europeana.eu` requires a `wskey` API key; `szukajwarchiwach.gov.pl` sits behind Incapsula WAF; `portafontium.eu` has an incomplete SSL intermediate chain for strict Python clients; `geneteka`, `basia`, `mza.cz`, `ebadatelna`, `hungaricana`, `slovakiana`, and `radixindex` are interactive HTML/session portals. Inspect those interactively in a browser without attempting to bypass WAF/CAPTCHAs.)*

---

## Critical Traps Firewall

1. **The 1868 Russian Cyrillic Switch in Congress Poland:**
   - Following the 1863 January Uprising, Russian authorities banned Polish in civil-parish registers across Congress Poland starting **1868**. From **1868 to 1917**, every Roman Catholic, Lutheran, and Jewish birth, marriage, and death act in Warsaw, Łódź, Lublin, Kielce, Radom, and Kalisz was written in **handwritten Russian Cyrillic** (*гражданский/скоропись*), often with **Julian/Gregorian double-dates** (e.g., *10/22 мая* — +12 days in 1800–1899, +13 days in 1900–1917)!
   - Even earlier (1808–1867), Congress Poland used **Napoleonic narrative paragraphs** with numbers spelled out in words — never skip a line because you expect tabular columns.
2. **Polish `-owa`/`-ówna`/`-anka` & Czech/Slovak `-ová`/`-á` Feminine Suffixes:**
   - **Polish archaic suffixes** encode marital status directly in the surname: *Nowak**owa*** = married wife of *Nowak*; *Nowak**ówna*** = unmarried daughter of *Nowak*; *Zaręb**ianka*** = unmarried daughter of *Zaręba*; *Kowal**ska*** = feminine adjectival form of *Kowal**ski***.
   - **Czech & Slovak `-ová` / `-á`:** *Marie Novák**ová*** = masculine *Novák*; *Novotn**á*** = *Novotn**ý***; mobile `-e-` drops in inflected stems (*Horáčk**ová*** -> *Horá**ček***, *Moravc**ová*** -> *Morav**ec***).
   - Always run `uv run scripts/central_euro_cli.py decode-vital-terms --surname "<name>"` to strip feminine suffixes and expand orthographic search variants (`ł/l`, `rz/ř`, `cz/č`, `sz/š`, `w/v`).
3. **Hungarian Surname-First Order & `-né` Married Form:**
   - In every Hungarian civil (1895+) and Hungarian-language parish register (including pre-1918 **Slovakia**, **Transylvania**, **Subcarpathian Rus**, and **Vojvodina**), the **family name comes FIRST**: *Kovács István* = Surname *Kovács*, Given *István*.
   - A married woman recorded as *Kovács István**né*** literally reads **"Mrs. István Kovács"** — look for *született* (*szül.*) to recover her actual maiden surname and given name!
4. **Greek Catholic vs. Roman Catholic vs. Orthodox Split in Galicia & Carpatho-Rus:**
   - Never assume a village had only one church! Eastern Galicia and Subcarpathian Rus maintained parallel **Roman Catholic** (*rz.-kat.*, Polish/Latin), **Greek Catholic / Uniate** (*gr.-kat.*, Ukrainian/Rusyn/Latin/Polish), **Orthodox**, and **Jewish** registers.
   - Under Habsburg law in Galicia/Bukovina, children of mixed Roman Catholic / Greek Catholic marriages were baptized by **child's gender** (sons in the father's rite, daughters in the mother's rite)! And in Belarus/Lithuania, the **1839 Synod of Polotsk** forcibly absorbed Greek Catholic parishes into the **Russian Orthodox** Church — check Orthodox *metricheskie knigi* after 1839!
5. **Austrian *Hausnummer* (*čísla popisná*) House-Number Tracking & Czech Whole-Book Rule:**
   - Across **Galicia, Bohemia, Moravia, Austrian Silesia, and Bukovina** (1770s–1918+), Josephinian conscription house numbers (*Hausnummer / numer domu / číslo popisné*) appear on virtually every baptism, marriage, and burial. When five families in a village share the same surname (*Nowak*, *Dvořák*, *Kowalczyk*), the **house number** proves which family unit belongs together!
   - Remember Czechia's **whole-book closure trap**: a regional archive only puts a *matrika* online once the **newest** entry in that physical volume clears 100 yrs (births) / 75 yrs (marriages/deaths).
6. **Latin Numbered Months (`7bris`–`Xbris`) Trap:**
   - **`7bris` (*Septembris*) = September**, **`8bris` = October**, **`9bris` = November**, **`Xbris` / `10bris` = December** — NEVER July–October!

---

## Rate Limiting & Portal Access Notes
- `scripts/central_euro_cli.py` enforces a strict cross-process `fcntl` lock at `1 req/s` (`/tmp/central_euro_ratelimit.lock`) across all HTTP requests, with exponential backoff on HTTP 429/5xx.
- Never attempt to script around Incapsula (`szukajwarchiwach.gov.pl`), reCAPTCHA (`polona.pl`), broken SSL chains (`portafontium.eu`), or login-gated portals (`familysearch.org`); use the four `VERIFIED` CLI subcommands (`matricula`, `wikidata-placenames`, `kramerius-cz`, `archive-gazetteers`) for automated retrieval and open `DOCUMENTED` portals interactively in a browser.

## Common Mistakes
1. **Searching for secular civil certificates too early:** Pre-1874 Prussia, pre-1895 Hungary/Slovakia/Transylvania, pre-1918 Galicia/Bukovina, and pre-1950 Bohemia/Moravia relied on **church & rabbinical registers** (except 1808+ Congress Poland Napoleonic civil-parish books).
2. **Assuming Eastern Galician or Volhynian Polish records burned in WWII:** Always check **AGAD Warsaw (Fond 301)** and **USC Warszawa-Śródmieście (*Zabużańskie*)** for evacuated Roman Catholic/Jewish books, and **TsDIAL Lviv / DAZhO / DAVO** for Greek Catholic and Orthodox books.
3. **Treating *Skorowidz*, *Chytilův adresář*, or Wikidata as primary vital proof:** Directories and gazetteers are Grade B/C finding aids — always cite the underlying parish *matrika* or civil *akt* scan.
