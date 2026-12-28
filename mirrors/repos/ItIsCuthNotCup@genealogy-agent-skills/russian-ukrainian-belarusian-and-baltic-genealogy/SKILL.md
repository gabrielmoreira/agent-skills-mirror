---
name: russian-ukrainian-belarusian-and-baltic-genealogy
description: >-
  Evidence-first genealogy and archival-routing protocol for Russian, Ukrainian,
  Belarusian, Carpatho-Rusyn (Lemko/Boyko/Hutsul), Lithuanian, Latvian, and
  Estonian lineages across Imperial Russian, Habsburg, Polish-Lithuanian,
  interwar, and Soviet eras. Bundles a 100% stdlib Python 3.10+ CLI querying
  live HTTP-200 APIs — Wikidata MediaWiki (ru, uk, be, lt, lv, et, pl, de, en
  historical place resolution + P625 coordinates), Europeana v2, Internet Archive
  (Pamyatnye knizhki, Vsya Rossiya, Baltic Adreßbücher & diaspora directories),
  and NARA Catalog v3 — plus deterministic decoders for pre-1918 Old Russian
  orthography (ѣ/і/ъ/ѳ/ѵ), Soslovie estates, Lithuanian gendered surnames
  (-as/-is/-us vs -aitė/-ytė/-utė vs -ienė), Latvian Germanized spellings,
  Estonian 1816–1835 / 1935–1940 Eestistamine shifts, Carpatho-Rusyn manifest
  drift, bijective Julian <-> Gregorian conversion, and 7 regional playbooks.
---

# Russian, Ukrainian, Belarusian, Carpatho-Rusyn & Baltic Genealogy

## Overview & Why Research Stalls Across These Seven Corridors

Tracing ancestors across **Russia, Ukraine, Belarus, Carpatho-Rusyn borderlands, Lithuania, Latvia, and Estonia** breaks standard Western surname-and-census searches for **six structural reasons**:

1. **Multi-Empire Border Shifts & Multilingual Place Renames:**
   - **Pre-1918 Ukraine** spanned **three empires**: Russian Empire (Right-Bank, Left-Bank Cossack Hetmanate, Sloboda, New Russia), Austrian Crownlands (Galicia & Bukovina), and the Kingdom of Hungary (Subcarpathian Rus / Zakarpattia).
   - **Vilna Governorate** spanned modern **Lithuania AND Belarus**; **Latgale** (*Daugavpils / Dvinsk*) belonged to **Vitebsk Governorate** (Belarusian/Russian sphere), NOT Lutheran Courland or Livonia; **Klaipėda (*Memel*)** belonged to **East Prussia/Germany** until 1923.
   - Major hubs changed official names repeatedly: *Tartu ↔ Dorpat ↔ Derpt ↔ Yuryev*, *Tallinn ↔ Reval*, *Lviv ↔ Lwów ↔ Lemberg*, *Vilnius ↔ Wilno ↔ Vilna*, *Daugavpils ↔ Dünaburg ↔ Dvinsk*, *Uzhhorod ↔ Ungvár*, *Kaliningrad ↔ Königsberg*.
2. **Estate (*Soslovie*) Stratification & Late Peasant Surnames:**
   - Imperial Russian society was legally divided into *Sosloviya* (*Dvoryanstvo*, *Dukhovenstvo*, *Kupchestvo*, *Meshchanstvo*, *Krestyanstvo*, *Odnodvortsy*, *Kazachestvo*, *Inorodtsy*). Records were filed **by estate**, not just geography.
   - **Serfs and peasants** in Russia, Belarus, and Ukraine often appear **without fixed surnames** in 18th–early-19th c. *Revizskie skazki* (using given name + father's name + landowner). **Estonian** peasants received surnames only in **1816–1835** (and **Setomaa** in **1921**); **Latvian** peasants in **1822–1835** (*Kurland/Livland*) vs **1861+** (*Latgale*).
3. **Gendered, Germanized, Polonized & Estonianized Surname Shifts:**
   - **Lithuanian** surnames change endings for every family role: male **`-as/-is/-ys/-us`** (*Kazlauskas*), unmarried daughter **`-aitė/-ytė/-utė/-iūtė`** (*Kazlauskaitė*), married wife **`-ienė/-uvienė`** (*Kazlauskienė*), plus post-2003 neutral **`-ė`**—and appear Polonized (*Kozłowski*) or Russified (*Козловский*) in pre-1918 church books.
   - **Latvian** church books written by Baltic German pastors use German orthography (`ee`=`ie`, `eh`=`ē`, `sch`=`š`, `z`=`c`, `w`=`v`, `-neek`=`-nieks`, `-ing`=`-iņš`).
   - **Estonia (1935–1940 *Eestistamine*):** ~200,000 Estonians replaced German/Russian surnames with Estonian ones via *Riigi Teataja Lisa*.
   - **Pre-1918 Russian Orthography:** Old Cyrillic letters **`ѣ`** (→ `е`), **`і`/`ѵ`** (→ `и`), word-final **`ъ`** (dropped), **`ѳ`** (→ `ф`), and genitive/plural **`-аго/-яго`/`-ыя/-ія`**.
4. **Carpatho-Rusyn & Old Believer Record Traps:**
   - **Carpatho-Rusyn / Lemko / Boyko / Hutsul** immigrants appear on US manifests under up to seven different nationalities (*Ruthenian, Austrian, Hungarian, Slovak, Russian, Polish, Galician, Slavish*).
   - **Old Believers (*Staroobryadtsy*)** had **no state-recognized parish metrical books before April 19, 1874**—researchers must pivot to *Revizskie skazki*, *Raskolnik* fiscal rolls, and 1874–1905 police/volost registers.
5. **1897 Census Destruction vs. Surviving Pockets:**
   - Most sheets of the **1897 First All-Russian Census** were destroyed after statistical tabulation—but massive local pockets survive (e.g., *Tobolsk/Tyumen, Perm, Arkhangelsk, Kiev, Chernihiv, Kharkov, Courland/Livonia/Estland pockets, Kaunas/Vilna pockets, Samara, Kursk, Baku*).
6. **Staggered Julian → Gregorian Calendar Transitions (1582–1918):**
   - Polish-Lithuanian lands / Galicia switched in **1582** (yet Greek Catholic churches kept Julian dates); **Lithuania/Courland** switched in **1915** under German *Ober Ost*; **RSFSR / Belarus / Estonia** jumped **Jan 31 → Feb 14, 1918** (`+13` days); **Ukrainian People's Republic (UNR)** jumped **Feb 15 → Mar 1, 1918**.

> **Evidence Grading Standard:** Every resource below is graded **`VERIFIED`** (live HTTP 200 API integrated into [`scripts/east_slavic_baltic_cli.py`](scripts/east_slavic_baltic_cli.py)) or **`DOCUMENTED`** (confirmed national archive, login/browse portal, or physical/microfilm repository; never presented as an automated live API).

---

## Dependencies

- `uv` (to run the 100% stdlib Python 3.10+ CLI [`scripts/east_slavic_baltic_cli.py`](scripts/east_slavic_baltic_cli.py), cross-process rate-limited at `1 req/s` via `/tmp/east_slavic_baltic_ratelimit.lock`).
- Pair with [`genealogy-gps-research`](../genealogy-gps-research/SKILL.md) (GPS proof standards), [`polish-ukrainian-czech-central-european-genealogy`](../polish-ukrainian-czech-central-european-genealogy/SKILL.md) (Polish/Habsburg/Hungarian crossover), [`ashkenazi-pale-galicia-litvak-jewish-genealogy`](../ashkenazi-pale-galicia-litvak-jewish-genealogy/SKILL.md) (Pale & Baltic Jewish *kahal*/*revizskie skazki*), and [`nordic-scandinavian-genealogy`](../nordic-scandinavian-genealogy/SKILL.md) (Swedish/Finnish Baltic overlap).

---

## Quick Start (`uv run`)

```bash
# 1. Resolve historical guberniya/uezd/town names across 9+ languages + P625 coordinates
uv run scripts/east_slavic_baltic_cli.py wikidata-slavic-baltic \
  --query "Vilnius" --limit 5 --output /tmp/wd_vilnius.json

uv run scripts/east_slavic_baltic_cli.py wikidata-slavic-baltic \
  --query "Lviv" --limit 5 --output /tmp/wd_lviv.json

uv run scripts/east_slavic_baltic_cli.py wikidata-slavic-baltic \
  --query "Tartu" --limit 5 --output /tmp/wd_tartu.json

# 2. Search Europeana v2 for Baltic & East Slavic records, portraits & newspapers
uv run scripts/east_slavic_baltic_cli.py europeana-baltic-slavic \
  --query "Riga" --group latvia --limit 10 --output /tmp/eu_riga.json

uv run scripts/east_slavic_baltic_cli.py europeana-baltic-slavic \
  --query "Tallinn" --group estonia --limit 10 --output /tmp/eu_tallinn.json

# 3. Search Internet Archive for Pamyatnye knizhki, Vsya Rossiya & Baltic Adreßbücher
uv run scripts/east_slavic_baltic_cli.py ia-east-slavic \
  --query "Vsya Rossiya" --scope pamyatnye-vsya-rossiya --limit 10 --output /tmp/ia_vsya.json

uv run scripts/east_slavic_baltic_cli.py ia-east-slavic \
  --query "Riga" --scope baltic-adressbuch --limit 10 --output /tmp/ia_riga.json

# 4. Search NARA Catalog v3 for Russian, Ukrainian & Baltic consular, INS & WWII DP records
uv run scripts/east_slavic_baltic_cli.py nara-slavic-baltic \
  --query "Ukraine" --scope ukraine-galicia --limit 10 --output /tmp/nara_ukraine.json

uv run scripts/east_slavic_baltic_cli.py nara-slavic-baltic \
  --query "Latvia" --scope baltic-states --limit 10 --output /tmp/nara_latvia.json

# 5. Decode Lithuanian gendered suffixes, Latvian Germanisms, Old Russian ѣ/і/ъ/ѳ & Soslovie
uv run scripts/east_slavic_baltic_cli.py decode-slavic-baltic-names \
  --name "Kazlauskienė" --group lithuanian --output /tmp/dec_lt.json

uv run scripts/east_slavic_baltic_cli.py decode-slavic-baltic-names \
  --name "Бѣлозерскій мѣщанинъ" --group east-slavic --output /tmp/dec_ru.json

uv run scripts/east_slavic_baltic_cli.py decode-slavic-baltic-names \
  --name "Bērziņš" --group latvian --output /tmp/dec_lv.json

# 6. Exact bijective Julian Old Style <-> Gregorian New Style conversion by territory
uv run scripts/east_slavic_baltic_cli.py convert-julian-east-slavic \
  --from julian --date 1918-01-31 --territory russia-rsfsr --output /tmp/cal_1918.json

uv run scripts/east_slavic_baltic_cli.py convert-julian-east-slavic \
  --from julian --date 1698-10-12 --territory russia-rsfsr --output /tmp/cal_1698.json

# 7. Get VERIFIED vs DOCUMENTED escalation playbooks across all 7 corridors
uv run scripts/east_slavic_baltic_cli.py route-east-slavic-baltic \
  --corridor ukraine-all-regions --year 1897 --output /tmp/route_ua.json

uv run scripts/east_slavic_baltic_cli.py route-east-slavic-baltic \
  --corridor estonia-saaga --year 1936 --output /tmp/route_ee.json
```

---

## Verified vs Documented Source Status Matrix

| Source / Archive | Status | Coverage & Access Reality |
| --- | --- | --- |
| **Wikidata MediaWiki Action API** (`wbsearchentities` + `wbgetentities`) | `VERIFIED` (`wikidata-slavic-baltic`) | Resolves historical *guberniya*/*uezd*/town renames across `ru`, `uk`, `be`, `lt`, `lv`, `et`, `pl`, `de`, `en` (plus `rue`, `sk`, `hu`, `yi`) + `P625` coordinates & `P485` archive links. |
| **Europeana Search API v2** (`api.europeana.eu/record/v2/search.json`) | `VERIFIED` (`europeana-baltic-slavic`) | Digitized Baltic & East Slavic archival documents, historical newspapers, maps, and portraits from Estonian, Latvian, Lithuanian, Polish, German, and Ukrainian institutions. |
| **Internet Archive** (`archive.org/advancedsearch.php`) | `VERIFIED` (`ia-east-slavic`) | *Pamyatnye knizhki* (provincial yearbooks), *Vsya Rossiya*, *Ves Peterburg*/*Moskva*, Baltic German *Adreßbücher* (Riga/Reval/Dorpat), Galician schematismuses & diaspora directories. |
| **US National Archives Catalog v3** (`catalog.archives.gov/proxy/v3/records/search`) | `VERIFIED` (`nara-slavic-baltic`) | RG 59 State Dept consular dispatches (*Petrograd, Moscow, Odessa, Kiev, Riga, Tallinn, Kaunas, Harbin*), RG 85 INS manifests & naturalizations, plus WWII DP / IRO / UNRRA files. |
| **Estonia *Saaga*** (`ra.ee` / *Rahvusarhiiv*) | `DOCUMENTED` | Free registration portal: Lutheran *Personaalraamatud* (multi-generation family books), Orthodox *meetrikaraamatud*, *Hinge-loendused* (Soul Revisions), *Onomastika* (1816–35 manors), and *Nimede eestistamine* (1935–40). |
| **Latvia *Raduraksti*** (`raduraksti.arhivi.lv` / *LVVA*) | `DOCUMENTED` | Free registration portal: Lutheran, Catholic, Orthodox, Old Believer & Jewish metrical books, *Dvēseļu revīzijas* (1782–1858), surviving 1897 Census pockets, and Riga passport/house books. |
| **Lithuania *ePaveldas* / *LVIA*** (`epaveldas.lt`, Vilnius) | `DOCUMENTED` | Free browse portals & Lithuanian State Historical Archives: Kovno/Vilna/Suwałki metrical books, *Revizskie skazki*, 1919–40 passport cards; pair *Klaipėda/Memel* with German *Standesamt*/Lutheran archives. |
| **Ukraine State Archives / FamilySearch Digitization Wave & Open SBU Archives** | `DOCUMENTED` | Rapidly expanding online scans at *TsDIAK* (Kiev), *TsDIAL* (Lviv), *DAKO* (1897 Census), *DAKhO*, *DAChO*, *DAOO*, *DACO*; open declassified *SBU* (ex-KGB) repression dossiers; Warsaw *AGAD Zabuzhanski* for E. Galicia. |
| **Belarus *NIAB* (Minsk & Grodno) & *Radzima.net*** | `DOCUMENTED` | National Historical Archive of Belarus (*Minsk/Vitebsk/Mogilev* & *Grodno* governorates): *Revizskie skazki*, *Szlachta* files, Orthodox/Catholic/Uniate/Jewish metrical books; *Radzima.net* parish indexes. |
| **Russia *Pamyat Naroda* / *OBD Memorial* / *OpenList* / *GARF* / *RGIA* / *RGADA*** | `DOCUMENTED` | *Pamyat Naroda* & *OBD Memorial* (WWII Red Army); *OpenList* (3M+ Stalinist repressions); *RGADA* (pre-1800 / 1st–3rd revisions); *RGIA* (F. 1343 Heraldry / Synod); *GARF* (Soviet state / émigré); regional archives. |
| **Harbin *BREM* White Émigré Files** (*GAKhK* Khabarovsk Fond R-830) | `DOCUMENTED` | Bureau of Russian Emigrants in Manchuria (1934–1945): 90,000+ detailed questionnaires with pre-1917 birthplaces, autobiographies, family lists, and photos of White Russian/Ukrainian/Baltic/Jewish refugees. |

---

## Core Primary Record Classes (Imperial Russian & Borderlands)

### 1. The 10 *Revizskie Skazki* (Taxable Soul Revisions, 1719–1858)
Conducted by male (and from 3rd revision, female) household (*skazki*) listing ages, relationships, social estate (*soslovie*), and transfers/deaths/recruits since the previous revision:

| Rev. | Years | Key Genealogical Scope & Regional Notes |
| --- | --- | --- |
| **1st** | 1719–1727 | Males only (taxable peasants & townspeople); stored in **RGADA** (Moscow, Fond 350). |
| **2nd** | 1743–1747 | Males only; stored in **RGADA** (Fond 350). |
| **3rd** | 1762–1764 | **First to include women** (non-taxable, but enumerated); stored in **RGADA** (Fond 350). |
| **4th** | 1781–1783 | Expands into **Eastern Belarus** (1st Partition 1772), **Estland/Livland** (*Hinge-loendused* / *Dvēseļu revīzijas* 1782), and **Sloboda/Left-Bank Ukraine**; moves mainly to regional *guberniya* archives. |
| **5th** | 1794–1795 | **Crucial expansion:** covers **Right-Bank Ukraine, Western Belarus, Lithuania, and Courland** (2nd/3rd Polish Partitions 1793/1795)! |
| **6th** | 1811 | **Males only** (rush military/fiscal census on eve of 1812 Napoleonic War). |
| **7th** | 1815–1816 | Full male+female households; **Estonia** (1816) & **Courland** (1817) emancipation begins immediately afterward. |
| **8th** | 1833–1835 | Captures newly imposed peasant surnames in **Estonia & Latvia**; post-1831 *Szlachta* declassification wave in Ukraine/Belarus/Lithuania. |
| **9th** | 1850–1851 | Major pre-Emancipation household baseline across European Russia, Ukraine, Belarus, and Baltics. |
| **10th** | 1857–1858 | Final Imperial Soul Revision right before the **1861 Emancipation of the Serfs**; often lists future hereditary surnames or landowner estates. |

### 2. *Metricheskie Knigi* & *Ispovednye Vedomosti*
- ***Metricheskie knigi*** (1722–1918): Three-part annual vital books (Births/Baptisms, Marriages, Deaths/Burials) maintained by **Orthodox**, **Greek Catholic/Uniate** (note **1839 Polotsk Synod** forced Uniate→Orthodox merger in Belarus/Lithuania/Right-Bank!), **Roman Catholic** (switched from Polish/Latin to **Russian Cyrillic in 1868** in Western Krai), **Lutheran** (German/Estonian/Latvian/Swedish), **Old Believer** (post-1874), **Jewish** (crown rabbis 1835–1918), and **Muslim/Karaite** congregations.
- ***Ispovednye vedomosti / rospisi*** (1737–1917): Annual Orthodox parish confession/communion registers listing **entire households together by estate (*Dvoryane, Dukhovenstvo, Voennie, Kupcy, Meshchane, Krestyane*) with exact ages**—often surviving where metrical books burned!

### 3. Surviving 1897 All-Russian Census Pockets
The January 28 (OS) / February 9 (NS), 1897 census was largely destroyed centrally after tabulation—**never assume a uniform survival**. Verify provincial pockets first: notable survivals include **Kiev (*DAKO*)**, **Chernihiv (*DAChO*)**, **Kharkiv (*DAKhO*)**, **Tobolsk/Tyumen**, **Perm**, **Arkhangelsk**, **Samara**, **Kursk**, **Baku**, and major **Courland/Livonia/Estland (*Raduraksti/Saaga*)** & **Kaunas/Vilna (*LVIA*)** pockets.

### 4. Cossack & Old Believer (*Staroobryadtsy*) Records
- **Cossacks:** Zaporozhian/Malorossian *Komputy*/*Reestry* (e.g., 1649 Zboriv Register, 1756, 1765–69 *Rumyantsev General Description*), Don/Kuban/Terek/Ural/Orenburg/Siberian *stanitsa* *posemeinye spiski* (family rolls) and military service lists.
- **Old Believers:** Split between priestly (*Popovtsy*) and priestless (*Bespopovtsy*, e.g., Pomorians in Latgale/Peipsi/Lithuania, Vetka/Starodub, Bukovina *Lipovans*). Before **April 19, 1874**, they kept **no legal state metrical books**—trace via *Revizskie skazki*, *Raskolnik* police lists, and post-1874 volost/police registers.

---

## Territory-by-Territory Julian → Gregorian Transitions (`convert-julian-east-slavic`)

| Territory | Cutover (Last OS → First NS) | Key Genealogical Traps |
| --- | --- | --- |
| **Russia (RSFSR)** | `1918-01-31` → `1918-02-14` (`+13d`) | White/Siberian regions & rural ZAGS lagged into 1919–20; pre-1700 used Byzantine *Anno Mundi* (`+5508/+5509`, Sept 1 New Year). |
| **Ukraine (UNR vs. Soviet vs. Galicia)** | UNR: `1918-02-15` → `1918-03-01`; Soviet E.: `1918-01-31` → `1918-02-14`; Galicia: `1582-10-04` → `1582-10-15` | Galician civil records used Gregorian from 1582, **but Greek Catholic parish books frequently kept Julian dates**! |
| **Belarus** | GDL: `1582-10-15` (until 1795); Ober Ost W.: `1915`; BSSR E.: `1918-01-31` → `1918-02-14` | Catholic parishes used Gregorian 1582–1795, reverted to Julian under Russia, then switched back 1915/1918. |
| **Lithuania** | Užnemunė: `1582/1808` (continuous); Kovno/Vilna: `1915` (*Ober Ost*) | *Ober Ost* German occupation switched Kovno & Vilna in **1915**; **Užnemunė/Suwałki** stayed Gregorian throughout! |
| **Latvia** | Courland `1617–1796` flip; Courland `1915` / Riga `1917` / Livonia & Latgale `1918` | Check whether the parish was under German occupation (1915–17) or Russian/Latvian rule (1918). |
| **Estonia** | Islands `1917-10`; Mainland `1918-01-31` → `1918-02-14` | Setomaa (*Petseri*) Orthodox parishes transitioned 1918–1920. |

---

## Mandatory Naming, Privacy & Nobility Firewalls (`decode-slavic-baltic-names`)

1. **Lithuanian Gendered Surname Firewall:** Always search all four forms—male (`-as/-is/-ys/-us`), unmarried daughter (`-aitė/-ytė/-utė/-iūtė`), married wife (`-ienė/-uvienė`), and post-2003 neutral (`-ė`)—plus Polonized (`-ski/-owicz`) and Russified equivalents (`Kazlauskienė` → `Kazlauskas` / `Kazlauskaitė` / `Kozłowski` / `Козловский`).
2. **Latvian & Estonian Serf-Surname Firewall:** Never look for peasant hereditary surnames in Estonian/Livonian/Courland parishes **before 1816–1835** (or **1921** in Setomaa, **1861** in Latgale)—link ancestors by **manor (*mõis/muiža*) + farmstead name (*talu/māja*)**; in Estonia, always screen post-1935 records for **1935–1940 *Eestistamine***.
3. **Pre-1918 Old Russian & *Soslovie* Firewall:** Modernize `ѣ→е`, `і/ѵ→и`, `ѳ→ф`, drop final `ъ`, and distinguish Russian **middle patronymics** (`-ovich/-ovna`) from Belarusian/Ukrainian **`-ovich/-ich` surnames**.
4. **Carpatho-Rusyn Manifest Identity Firewall:** Never filter out a ship manifest because it says *Austrian, Hungarian, Slovak, Polish,* or *Russian*—anchor on the exact Carpathian village and **Mukachevo or Prešov Greek Catholic Eparchy**.
5. **Living-Privacy & Nobility-Myth Firewalls:**
   - **Privacy:** Respect 75-year archival transfer rules / 100-year birth closures in Russia, Ukraine, and Belarus (ZAGS requires direct kinship proof) and strict EU GDPR rules in Lithuania, Latvia, and Estonia. Redact all living/unknown-death individuals in deliverables.
   - **Nobility Myth:** Never claim *Dvoryanstvo*, *Boyar*, *Rurikid*, or *Romanov* descent from surname similarity or commercial coat-of-arms sites—require primary confirmation in **RGIA Fond 1343** (Heroldiya), provincial *Dvoryanskoe Deputatskoe Sobranie* lineage books, or Polish-Lithuanian *Herbarz* / *NIAB* confirmations.
