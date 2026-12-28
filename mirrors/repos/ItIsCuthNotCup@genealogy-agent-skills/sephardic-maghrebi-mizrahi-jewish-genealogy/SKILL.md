---
name: sephardic-maghrebi-mizrahi-jewish-genealogy
description: >-
  Evidence-first genealogy protocol for Sephardic, Maghrebi, Mizrahi, Bukharan,
  Georgian (Gurji), Ethiopian (Beta Israel), Indian (Bene Israel, Cochin &
  Baghdadi), and Western Sephardi Jewish families — built specifically to replace
  Ashkenazi assumptions (Eastern European Pale metrical books, dead-relative
  naming, Daitch-Mokotoff Soundex, 1787–1845 Habsburg/Russian surname edicts)
  with authentic non-Ashkenazi record ecosystems. Bundles a stdlib-only Python
  3.10+ CLI querying live Paris Alliance Israélite Universelle Digital Library
  (aiu-search across Morocco, Tunisia, Algeria, Egypt, Iraq, Syria, Lebanon,
  Turkey & Libya), Italy CDEC Digital Library (cdec-mediterranean for Libyan
  Giado/Bergen-Belsen, Rhodes July 1944 & Livorno Grana), Internet Archive
  primary directories & Ladino works (ia-sephardic-mizrahi), and Wikidata
  MediaWiki API quarters/synagogues (wikidata-communities), plus deterministic
  cross-script surname expansion (expand-sephardic-names with Sephardi
  living-grandparent naming, Ethiopian 7-generation Abba chains, Yemenite ben
  chains & Fake Sephardic Surname List Anti-Myth Firewall) and deep 14-community
  archive routing (route-heritage).
---

# Sephardic, Maghrebi, Mizrahi, Bukharan, Georgian, Ethiopian & Indian Jewish Genealogy

## Overview — Why Ashkenazi Genealogy Playbooks Fail Here

Most mainstream Jewish genealogy tutorials assume an Eastern or Central European Ashkenazi workflow (late 18th/19th-century Pale of Settlement *metrical* books, Yiddish/Slavic Daitch-Mokotoff Soundex, and strict avoidance of naming children after living relatives). Applying those assumptions to **Sephardic, Maghrebi, Mizrahi, Bukharan, Georgian, Ethiopian, or Indian Jewish** families stalls research immediately. Eight structural differences govern this ecosystem:

1. **Sephardi Living-Grandparent Naming Pattern (Exact Opposite of Ashkenazi Custom):**
   - In Sephardi, Maghrebi, Ottoman-Ladino, and many Mizrahi families, the **firstborn son and daughter are named after the LIVING paternal grandfather and grandmother**, and the **second son and daughter after the maternal grandparents**.
   - **Research consequence:** Never assume a grandparent died before a grandchild was born just because they share a full given name — and expect multiple living first cousins to carry identical `Given Name + Surname` pairs!
2. **Pre-1492 Hereditary Surnames vs. Multi-Generation Patronymic & Clan Systems:**
   - **Iberian / Western Sephardi & Megorashim:** Fixed hereditary surnames (`Toledano`, `Benveniste`, `Abecassis`, `Da Costa`, `Cardozo`) often predate 1492, alongside *Converso* Christian-vs-Hebrew double names.
   - **Yemenite & Iraqi (`ben` chains):** Long Hebrew patronymics (`X ben Y ben Z ben W`) paired with regional/trade epithets (`Sharabi`, `Madmoni`, `Sassoon`, `Kadoorie`).
   - **Ethiopian (*Beta Israel*):** **7-generation oral `Abba` patronymics** (`[Given] + [Father] + [Grandfather]...`) with NO fixed Western hereditary surname prior to Israeli absorption (often splitting full cousins across different Israeli surnames!).
   - **Bukharan (`-ov/-ayev`) & Georgian (`-shvili`):** Late Tsarist/Soviet endings attached onto Hebrew/Judeo-Tajik or Georgian stems (`Pinkhasov`, `Borukhov`, `Kalantarov`, `Mirilashvili`, `Janashvili`, `Krikheli`).
   - **Indian *Bene Israel* (`-kar`):** Konkan village surnames (`Penkar`, `Kehimkar`, `Awaskar`) completely distinct from **Cochin/Paradesi** (Kerala) and **Baghdadi** (Bombay/Calcutta) families.
3. **Colonial & Dual-Nationality Records Over Domestic Registers:**
   - In **Algeria**, the **1870 Crémieux Decree** made Jews French citizens (`ANOM` digitized *État Civil*!).
   - In **Egypt**, **Tunisia (*Grana*)**, **Libya**, and **Rhodes**, large shares of Jews held **British, French, Italian, Greek, or Spanish nationality/protégé status** — placing their vital records in **Rome (`CDEC`), London (`UK TNA`), Paris/Nantes, or Athens** rather than local state offices!
4. **French Historical Orthography in Primary Archives:**
   - Across the **Alliance Israélite Universelle (AIU)** and North African/Levantine schools, names and cities follow **French spelling** (`Tanger`, `Caire`, `Alexandrie`, `Bagdad`, `Bassorah`, `Mossoul`, `Alep`, `Damas`, `Beyrouth`, `Smyrne`, `Constantinople`, `Salonique`, `Choueka`, `Douek`, `Halfoun`) rather than English or Hebrew transliterations.
5. **1938–1951 North African & Aegean Shoah/Persecution Trails:**
   - **Libya:** 1942 desert deportation to **Giado** (Italian subjects) vs. **Bergen-Belsen** (British-Libyan protégés); **Rhodes & Cos:** Italian subjects deported **July 1944 to Auschwitz** (documented in **Italy's CDEC Digital Library**!); **Algeria (1940–42):** Vichy abrogation of Crémieux & Sahara labor camps (*Bedeau*, *Djelfa*); **Tunisia (Nov 1942–May 1943):** direct German forced-labor camps (*Bizerte*, *Sfax*, *Nabeul*).
6. **1948–1994 Mass Departures, Airlifts & Sideways Israeli Bridges:**
   - *Operation Magic Carpet* (Yemen/Aden 1949–50), *Operation Ezra & Nehemiah* (Iraq 1950–51), *Operation Yachin* (Morocco 1961–64), 1956–57 Suez expulsions (Egypt), 1962 Algerian exodus (France), 1969–70s Georgian/Bukharan Aliyah, and *Operations Moses (1984) & Solomon (1991)* (Ethiopia). When local Middle Eastern/North African archives are closed, sideways **Israel State Archives (`archives.gov.il`)**, **Central Zionist Archives (`CZA`)**, **JDC**, and **Ottoman *Nüfus* / Montefiore** bridges recover exact birthplaces and parents!
7. **Special Script & Calendar Traps:**
   - Watch **Solitreo** (Sephardi/Maghrebi cursive Hebrew), **Rashi script** (Ladino & Bukhori), **Bukhori** shifting Hebrew → 1929 Latin → 1940 Cyrillic, **Georgian Mkhedruli** (`ჯანაშვილი` ↔ Cyrillic `Джанашвили`), **13-month Ethiopian Ge'ez calendar** (~7–8 yrs behind Gregorian), and **Julian Old Style** in pre-1918 Bukhara/Georgia & pre-1923 Greece.

> **Evidence Grading Standard:** Every archive below is graded **`VERIFIED`** (tested live via HTTP 200 during build), **`HTTP_403_BROWSER_ONLY`** (confirmed HTTP 403 to automated bots — open interactively in a browser), or **`DOCUMENTED`** (confirmed via authoritative archival catalogs, registration-gated portals, or published guides). Never fabricate fond numbers, bypass CAPTCHAs/logins, or treat commercial surname lists as genealogical proof.

---

## Dependencies

- `uv` (to run the bundled 100% stdlib Python 3.10+ CLI `scripts/sephardic_mizrahi_cli.py`, rate-limited at `1 req/s` via cross-process `fcntl` lock `/tmp/sephardic_mizrahi_ratelimit.lock`).
- Pair with sibling skills when crossing corridors:
  - `jewish-holocaust-and-diaspora-genealogy` (for European Shoah/Arolsen/Yad Vashem/OpenArchieven NL Amsterdam *PIG* & Suriname/Curaçao)
  - `persian-azerbaijani-caucasus-jewish-genealogy` (for Iran/Shiraz/Isfahan/Mashhadi *Anusim* & Mountain Jews/*Juhuro* — live `7dorim-graves` & `sfira-epigraphy` CLIs!)
  - `indian-south-asian-genealogy` (for live `fibis` CLI on Bombay/Calcutta Baghdadi & Bene Israel British India records)
  - `greek-balkan-and-mediterranean-genealogy` (for Salonika/Balkans/Ottoman Julian dates)
  - `iberian-spanish-portuguese-genealogy` (for *PARES* / *Torre do Tombo* Inquisition & Iberian records)

---

## Quick Start (`uv run`)

```bash
# 1. Live search of Paris Alliance Israélite Universelle (AIU) Digital Library (auto-maps city names to French!)
uv run scripts/sephardic_mizrahi_cli.py aiu-search \
  --city tangier --limit 15 --output /tmp/aiu_tanger.json

uv run scripts/sephardic_mizrahi_cli.py aiu-search \
  --query "Choueka" --city cairo --limit 15 --output /tmp/aiu_caire_choueka.json

# 2. Live search of Italy CDEC Digital Library (Libya Giado/Bergen-Belsen, Rhodes July 1944 & Livorno Grana)
uv run scripts/sephardic_mizrahi_cli.py cdec-mediterranean \
  --query "Labi" --community-hint libya --fetch-details 3 --limit 15 --output /tmp/cdec_libya.json

uv run scripts/sephardic_mizrahi_cli.py cdec-mediterranean \
  --query "Roditi" --community-hint rhodes --fetch-details 3 --limit 15 --output /tmp/cdec_rhodes.json

# 3. Live Internet Archive primary works, Ladino imprints, Baghdadi & Bevis Marks directories
uv run scripts/sephardic_mizrahi_cli.py ia-sephardic-mizrahi \
  --query "bevis marks" --scope western-sephardi --limit 15 --output /tmp/ia_bevis_marks.json

# 4. Live Wikidata MediaWiki API for historic Jewish quarters, synagogues & towns
uv run scripts/sephardic_mizrahi_cli.py wikidata-communities \
  --query "Mellah of Fez" --region maghreb --limit 10 --output /tmp/wd_mellah_fez.json

# 5. Cross-script surname expansion + living-grandparent naming + Abba/ben chains + Fake-List Firewall
uv run scripts/sephardic_mizrahi_cli.py expand-sephardic-names \
  --surname "Abecassis" --tradition maghrebi --output /tmp/expand_abecassis.json

uv run scripts/sephardic_mizrahi_cli.py expand-sephardic-names \
  --surname "Pinkhasov" --tradition bukharan --output /tmp/expand_pinkhasov.json

# 6. Deep tailored archive playbook for any of 14 non-Ashkenazi Jewish communities
uv run scripts/sephardic_mizrahi_cli.py route-heritage \
  --community iraq-baghdadi --output /tmp/route_iraq.json
```

---

## Verified vs Restricted vs Documented Source Status Matrix

| Source / Portal | Status | Coverage & Exact Access Guidance |
| --- | --- | --- |
| **Paris AIU Digital Library** (`https://www.bibliotheque-numerique-aiu.org/records`) | `VERIFIED` (Live CLI `aiu-search`) | **1860s–1970s school rolls, student lists, teacher reports & relief files** across Morocco (`Tanger`, `Tetouan`, `Fes`, `Casablanca`, `Marrakech`, `Mogador`), Tunisia (`Tunis`, `Sfax`, `Sousse`), Algeria (`Alger`, `Oran`, `Constantine`), Egypt (`Caire`, `Alexandrie`), Iraq (`Bagdad`, `Bassorah`, `Mossoul`), Syria (`Alep`, `Damas`), Lebanon (`Beyrouth`), Turkey (`Smyrne`, `Constantinople`, `Salonique`), and Libya (`Tripoli`). |
| **Italy CDEC Digital Library** (`https://digital-library.cdec.it/cdec-opac/search/person`) | `VERIFIED` (Live CLI `cdec-mediterranean`) | **Libyan (*Giado* / *Bergen-Belsen*), Rhodes & Cos (*Auschwitz July 1944*), and Livorno (*Grana*)** Shoah victim dossiers, family relations (`figlio/coniuge/genitore`), arrest/deportation dates, and *Edoth*/*TRAME* testimonies. |
| **Internet Archive** (`https://archive.org/advancedsearch.php`) | `VERIFIED` (Live CLI `ia-sephardic-mizrahi`) | Digitized *Bevis Marks Records* (London), Ladino/*Me'am Lo'ez* imprints, Kehimkar's *History of the Bene Israel*, Baghdadi/Shanghai directories, *Kavkazskiy Kalendar*, and 19th-century Maghrebi/Ottoman travelogues. |
| **Wikidata MediaWiki Action API** (`https://www.wikidata.org/w/api.php`) | `VERIFIED` (Live CLI `wikidata-communities`) | Multilingual labels/aliases (`en/fr/es/pt/it/he/lad/ar/tr/el/ru/ka/uz/am/nl`), coordinates (`P625`), administrative hierarchies (`P131`), and archival pointers (`P485`) for *Mellahs*, *Haras*, synagogues & towns. |
| **OpenArchieven.nl** (via `jewish-holocaust-and-diaspora-genealogy` `openarch-nl`) | `VERIFIED` | Amsterdam Portuguese Jewish (*PIG*) marriage banns/burials (Ouderkerk) + Suriname (*Jodensavanne*) & Dutch Caribbean Sephardi records. |
| **FIBIS** (via `indian-south-asian-genealogy` `fibis`) | `VERIFIED` | 2M+ British India Office civil, military & cemetery entries covering Baghdadi & Bene Israel families in Bombay/Calcutta. |
| **National Library of Israel (NLI) — *Ktiv* & *Ketubot*** (`nli.org.il`) | `HTTP_403_BROWSER_ONLY` | Returns HTTP 403 to scripts; **open in interactive browser**. Digitized *ketubot* from Fez, Meknes, Marrakesh, Tangier, Tunis, Tripoli, Baghdad, Sana‘a, Cochin, Livorno, and Bukhara with full Hebrew patronymics & witness chains. |
| **JDC Archives Names Database** (`search.archives.jdc.org`) | `HTTP_403_BROWSER_ONLY` | Returns HTTP 403 to scripts; **open in interactive browser**. Covers Tripoli/Giado relief, Aden *Hashed* Camp (*Magic Carpet*), Iraqi *Ezra & Nehemiah*, Morocco *Yachin*, Shanghai, Egypt 1956–57, and Ethiopia. |
| **ANOM — French Algeria / Tunisia** (`anom.archivesnationales.culture.gouv.fr`) | `DOCUMENTED` (Interactive Browser) | Free digitized French Algeria *État Civil* (~1830–1920s, post-1870 Crémieux Decree citizens) & naturalization dossiers; use interactive browser. |
| **SephardicGen** (`sephardicgen.com`) | `DOCUMENTED` (Interactive Portal) | Specialized indexes for Tangier, Tetouan, Mogador, Casablanca, Salonika, Rhodes, Izmir, Ottoman & consolidated Sephardi surname compilations. |
| **IGRA (Israel Genealogy Research Assoc.)** (`genealogy.org.il`) & **FamilySearch `4496121`** | `DOCUMENTED` (Free Registration / Browser) | Ottoman *Nüfus* Population Registers (1876–1917), Montefiore Censuses (1839–1875), and British Mandate Palestine voter/immigration/naturalization lists. |
| **Yeshiva Univ. *Jamie Lehmann Memorial Collection*** | `DOCUMENTED` | Cairo Jewish community vital registers (**1886–1961**: births, marriages, divorces, circumcisions) + Bassatine cemetery logs. |
| **Israel State Archives (`archives.gov.il`) & Central Zionist Archives (`CZA`)** | `DOCUMENTED` | *Magic Carpet* (Yemen), *Ezra & Nehemiah* (Iraq), *Yachin* (Morocco), *Moses/Solomon* (Ethiopia), and **declassified 1948–54 Yemenite/Mizrahi/Balkan Children inquiry files**. |
| **Babylonian Jewry Heritage Center / Or Shalom / AskBobo / David Baazov Museum** | `DOCUMENTED` | Specialist community archives for Iraq (Or Yehuda), Libya (Bat Yam), Bukharan (Queens NY), and Georgia (Tbilisi). |

---

## 14 Community Heritage Playbooks (Summary Matrix)

Run `uv run scripts/sephardic_mizrahi_cli.py route-heritage --community <id> --output ...` for full live commands, archival status tags, and step-by-step workflows:

| `--community` ID | Region & Key Cities | Defining Traps & Breakthrough Archives |
| --- | --- | --- |
| `morocco` | Tangier, Tetouan (*Haketía*), Fez, Meknes, Marrakesh, Casablanca, Mogador | 1912–56 French vs Spanish vs International Tangier zones; 1940–42 Vichy camps (*Bou Arfa*, *Berguent*); 1961–64 *Operation Yachin*; **AIU** + **NLI *Ketubot*** + **SephardicGen**. |
| `algeria` | Algiers, Oran, Constantine, Tlemcen, Mzab | **1870 Crémieux Decree** -> French *État Civil* digitized free on **ANOM** (except Mzab until 1961!); 1940–42 Vichy abrogation/*Bedeau*/*Djelfa*; post-1920 acts at **Nantes**. |
| `tunisia` | Tunis (*Twansa* & *Grana*), Djerba, Sfax, Sousse | *Twansa* (Tunisian/French) vs *Grana* (Livornese/Italian -> **CDEC** & Ben Zvi 1843–54 marriage book); Nov 1942–May 1943 Nazi forced-labor camps -> **Arolsen** & German *BEG* claims. |
| `libya` | Tripoli, Benghazi, Zliten, Khoms, Gharyan, Yafran | **1938–51 Nationality Matrix**: Italian/Libyan -> *Giado* (**CDEC**, **JDC**) vs British protégés -> *Bergen-Belsen* (**Arolsen**, **UK TNA `FO 160/1015`**); watch 1949 IRO false European birthplaces; **Israeli moshav village clusters**. |
| `egypt` | Cairo, Alexandria, Tanta, Port Said (incl. Karaites) | Majority held **foreign passports/protégé status** (UK/FR/IT/GR) -> Consular registers; **Yeshiva Univ. *Jamie Lehmann* Cairo 1886–1961**; **AIU** (`Caire`/`Alexandrie`); 1956–57 Suez expulsions (**JDC/ICRC**). |
| `syria-lebanon` | Aleppo (*Halab*), Damascus (*Sham*), Qamishli, Beirut | Pre-1922 manifests say **"Turkey"**; Brooklyn/Mexico/São Paulo keep separate *Halabi* & *Shami* synagogue books; **AIU** (`Alep`/`Damas`/`Beyrouth`) + French/US spelling split (`Choueka`/`Shweka`, `Douek`/`Dwek`). |
| `iraq-baghdadi` | Baghdad, Basra, Mosul, Erbil -> Bombay, Calcutta, Shanghai, London | 1941 *Farhud*; 1950–51 *Operation Ezra & Nehemiah* (**Babylonian Jewry Heritage Center**, **CZA/ISA**); **Baghdadi Indian-Ocean bridge** (**FIBIS** + **UK TNA** + **AIU `Bagdad`**); Kurdistani Neo-Aramaic (*Lishana Deni*). |
| `yemen-aden` | Sana‘a, Dhamar, Rada‘a, Shar‘ab, Habban, Aden | 3–4+ gen Hebrew `ben` chains; 1882 *E'eleh BeTamar* Aliyah vs 1949–50 *Operation Magic Carpet* (**JDC** *Hashed* Camp + **ISA/CZA**); British Aden (**UK TNA `CO 725`** / **IOR**); **declassified ISA missing-children files**. |
| `ottoman-salonika-rhodes` | Salonika, Rhodes/Cos, Izmir, Istanbul, Edirne, Sarajevo, Monastir | **Salonika 29 *Kehalim*** point to pre-1492 Iberian/Italian towns; **Rhodes & Cos (Italian rule -> Auschwitz July 1944) sit in Italy's CDEC!**; 1917 Salonika fire; 1934 Turkish Surname Law; Sephardi vs Romaniote (*Ioannina*). |
| `bukharan-central-asia` | Bukhara, Samarkand, Tashkent, Kokand, Dushanbe, Merv | Bukhori script shifted Hebrew -> 1929 Latin -> 1940 Cyrillic; distinguish *tuzemnye evrei* from 1941–42 Ashkenazi evacuees; drop `-ov/-ayev` (`Pinkhasov`, `Kalantarov`) for **Montefiore/Ottoman *Nüfus* Bukharim Quarter** + **AskBobo**. |
| `georgian-gurji` | Tbilisi, Kutaisi, Kulashi, Oni, Akhaltsikhe, Gori | Triple script (Georgian Mkhedruli + Cyrillic `Джанашвили` + Latin); `-shvili` suffixes; **National Archives of Georgia** (Julian dates pre-1918); **Kavkazskiy Kalendar**; 1969 Aliyah & pre-1917 Jerusalem *Gurji* colony. |
| `ethiopian-beta-israel` | Gondar, Semien, Tigray, Wogera, Ambover | **7-generation oral `Abba` patronymics** (no fixed Western surnames prior to Israel!); 13-month Ge'ez calendar; 1984 *Operation Moses* (Sudan) & 1991 *Operation Solomon* (**CZA/ISA/JDC**); mediated tracing via **MDA/ICRC**. |
| `indian-bene-israel-cochin` | Konkan/Mumbai (*Bene Israel*), Kerala (*Cochin*), Kolkata/Mumbai (*Baghdadi*) | Separate all 3 distinct Indian Jewish streams! *Bene Israel* `-kar` village names + Bombay Native Infantry (**FIBIS** / **IOR**); Cochin Moshav Nevatim; **Internet Archive** (Kehimkar) & **NLI *Ketubot***. |
| `western-sephardi` | Amsterdam (*PIG*), London (*Bevis Marks*), Livorno, Hamburg, Bordeaux, Suriname, Curaçao, Americas | **OpenArchieven.nl** (*PIG* & *Jodensavanne* Suriname); **Internet Archive** (*Bevis Marks Records*); **CDEC** (Livorno); **PARES / Torre do Tombo** Inquisition *processos*; Converso baptismal-vs-synagogue aliases. |

---

## Critical Anti-Myth & Data-Integrity Firewalls

1. **The Fake Commercial "Sephardic Surname List" Anti-Myth Firewall:**
   - **Never** treat internet or commercial "5,000 Sephardic Surnames" lists (frequently marketed for DNA promos or Iberian nationality applications) as genealogical evidence. Surnames like *Silva*, *Pereira*, *Rodrigues*, *Mendes*, *Lopez*, *Garcia*, *Torres*, and *Nunes* were shared by millions of Old Christians and colonized/enslaved peoples across Iberia, Latin America, Goa, and Africa. Only continuous archival/communal documentation (synagogue registers, *ketubot*, circumcision books, Inquisition *processos*, or verified civil/consular records) proves Sephardi/Converso lineage.
2. **Ashkenazi Naming Inference Trap:**
   - Never infer a grandparent was deceased because a Sephardi, Maghrebi, or Mizrahi grandchild bears their name — Sephardi custom actively honors **living** grandparents!
3. **Endogamy DNA Inflation Firewall:**
   - Small, tightly endogamous communities (e.g., Djerba, Aleppo, Baghdad, Bukhara, Cochin, Mashhad, Rhodes, Curaçao) share extensive background IBD segments across unrelated cousins. Total shared cM inflates distant 4th–6th cousins to look like 2nd–3rd cousins. Always sort matches by **longest shared segment (≥ 15–20 cM)** and require documentary corroboration.
4. **Never Scrape or Fabricate Restricted Portals:**
   - **NLI *Ketubot*** and **JDC Archives** return `HTTP_403_BROWSER_ONLY` to automated scripts; instruct researchers to browse them interactively. **ANOM**, **IGRA**, and **SephardicGen** are interactive portals (`DOCUMENTED`).

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/sephardic_mizrahi_ratelimit.lock`) with explicit `User-Agent` header. Never bypass CAPTCHAs, Cloudflare gates, or logins.
