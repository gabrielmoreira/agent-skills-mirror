---
name: armenian-assyrian-and-caucasus-peoples-genealogy
description: >-
  Evidence-first genealogy and displacement-bridge workflow for Armenian
  (Western Ottoman & Eastern Caucasus/Iranian), Assyrian / Syriac / Chaldean,
  Georgian, Azerbaijani & North Caucasus (Chechen, Ingush, Circassian /
  Adyghe, Ossetian, Dagestani) lineages. Bundles a 100% stdlib Python 3.10+
  CLI querying live HTTP-200 APIs — Wikidata MediaWiki (multilingual
  hy/hyw/ka/az/ru/tr/ar/ku/fa/ce/os/arc village & historical name resolution
  + P625 coordinates), NARA Catalog v3 (Near East Relief, 1915–1930 US
  consular dispatches, INS manifests & Caucasus diplomatic files), Internet
  Archive (Kavkazskiy kalendar, Near East Relief reports, diaspora
  directories & Ottoman vilayet works), and Europeana v2 — plus
  deterministic onomastic decoding (Ter-/Der-, -ian/-yan/-yants/-uni,
  Bet-/Bar-/Mar-/Qasha-/Malik-, Georgian -shvili/-dze/-ia/-ava/-ua/-iani/-uri,
  Azerbaijani -ov/-zade/-li/oglu, Chechen Teip/Vird, Circassian 1864/1934
  Soyadı & Ossetian -ty/-ov) and deep archival routing across the 1864
  Circassian Exile, 1915–1923 Genocide & Sayfo, 1937–1938 Great Terror,
  and 1944 Operation Lentil (Chechevitsa) corridors.
---

# Armenian, Assyrian/Syriac & Caucasus Peoples Genealogy

## Overview & Why Records Fracture Across Three Empires

Researching **Armenian, Assyrian/Syriac/Chaldean, Georgian, Azerbaijani, and North Caucasus** families requires navigating the collapse of **three multi-ethnic empires**—the **Ottoman Empire**, the **Russian/Soviet Empire**, and **Qajar/Pahlavi Iran**—alongside four massive forced displacements:

1. **1864 Circassian Exile (*Tsitsekun* / *Muhacir*):** Over 600,000+ Circassians (*Adyghe*), Abkhaz, and Ubykh peoples were expelled across the Black Sea into Ottoman Anatolia, Jordan, Syria, and the Balkans, splitting clans across Tsarist Kuban/Terek records, Ottoman *Muhacirin Komisyonu* ledgers, and Turkey's 1934 *Soyadı Kanunu* (which erased Adyghe clan names on Turkish civil IDs).
2. **1915–1923 Armenian Genocide & Assyrian *Sayfo*:** Destroyed or scattered parish registers across the Six Eastern Vilayets (*Erzurum, Van, Bitlis, Mamuretülaziz/Harput, Diyarbakır, Sivas*), Cilicia, Hakkari, and Urmia. Survival trails run through **Near East Relief** orphanages (132,000+ children across Aleppo, Beirut, Antelias, Jerusalem, Syros, Alexandropol/Gyumri), **Baqubah/Mindan** refugee camps in Iraq, **OFPRA France *Nansen Passport*** dossiers, and pre-1923 US/Americas *Mahjar* manifests labeled `"Turkey in Asia"`, `"Persia"`, or `"Syria"`.
3. **1937–1938 Great Terror & 1949 Deportations:** Cross-border families in Soviet Armenia, Georgia, Azerbaijan, and Krasnodar (including Soviet Assyrians recorded as **`Айсор`** / *Aisor* and Iranian Azerbaijanis/Armenians) were arrested or exiled to Kazakhstan, Siberia, and Altai Krai.
4. **1944 Operation Lentil (*Chechevitsa*):** Nearly 500,000 Chechens and Ingush (following Karachays and Balkars in 1943–44) were deported by rail to Kazakhstan and Kyrgyzstan, where survival and 3-generation kinship sit in special-settlement (*spetskomendatura*) lists alongside oral **Teip** (clan) and **Vird** (Sufi brotherhood) lineages.

> **Evidence Grading Standard:** Every source below is honestly graded **`VERIFIED`** (live HTTP 200 API integrated into `scripts/caucasus_armenian_cli.py`) or **`DOCUMENTED`** (confirmed institutional/offline/login/onsite archive; never fabricated as an open API).

---

## Dependencies

- `uv` (to run the 100% stdlib Python 3.10+ CLI [`scripts/caucasus_armenian_cli.py`](scripts/caucasus_armenian_cli.py), cross-process rate-limited at `1 req/s` via `/tmp/caucasus_armenian_ratelimit.lock`).
- Pair with `genealogy-gps-research` (proof standards), `family-reunification-and-tracing-bridge` (ICRC / humanitarian tracing), `middle-eastern-armenian-romani-and-post-soviet-genealogy` (OpenList / Pamyat Naroda / broader displacement), `persian-azerbaijani-caucasus-jewish-genealogy` (Juhuro & Iranian Jewish bridges), and `immigrant-name-change-forensics` (US C-Files, AR-2, ship manifests).

---

## Quick Start (`uv run`)

```bash
# 1. Resolve multilingual historical/modern place names & coordinates (Wikidata Action API)
uv run scripts/caucasus_armenian_cli.py wikidata-caucasus-places \
  --query "Harput" --limit 5 --output /tmp/wd_harput.json

uv run scripts/caucasus_armenian_cli.py wikidata-caucasus-places \
  --query "Urmia" --limit 5 --output /tmp/wd_urmia.json

# 2. Search US NARA Catalog v3 for Near East Relief, consular dispatches & manifests
uv run scripts/caucasus_armenian_cli.py nara-caucasus-near-east \
  --query "Harput" --scope near-east-relief --limit 10 --output /tmp/nara_ner.json

# 3. Search Internet Archive for Kavkazskiy Kalendar, Near East Relief & diaspora directories
uv run scripts/caucasus_armenian_cli.py ia-caucasus-levant \
  --query "Kavkazskiy kalendar" --scope kavkazskiy-kalendar --limit 10 --output /tmp/ia_kavkaz.json

# 4. Search Europeana v2 for Armenian, Georgian, Assyrian & Circassian European holdings
uv run scripts/caucasus_armenian_cli.py europeana-caucasus \
  --query "Tiflis" --group georgian --limit 10 --output /tmp/eu_tiflis.json

# 5. Deterministic surname & onomastic forensics (prefixes, suffixes, regional origins & traps)
uv run scripts/caucasus_armenian_cli.py decode-caucasus-names \
  --surname "Kuyumjian" --group armenian --output /tmp/name_kuyumjian.json

uv run scripts/caucasus_armenian_cli.py decode-caucasus-names \
  --surname "Beridze" --group georgian --output /tmp/name_beridze.json

uv run scripts/caucasus_armenian_cli.py decode-caucasus-names \
  --surname "Mammadzade" --group azerbaijani --output /tmp/name_mammadzade.json

uv run scripts/caucasus_armenian_cli.py decode-caucasus-names \
  --surname "Odisho" --group assyrian-syriac --output /tmp/name_odisho.json

# 6. Get complete archival escalation playbooks across all 6 groups
uv run scripts/caucasus_armenian_cli.py route-group \
  --group western-armenian-ottoman --year 1919 --output /tmp/route_wa.json

uv run scripts/caucasus_armenian_cli.py route-group \
  --group assyrian-syriac-chaldean --year 1918 --output /tmp/route_assyrian.json

uv run scripts/caucasus_armenian_cli.py route-group \
  --group chechen-ingush-circassian-dagestan --year 1944 --output /tmp/route_nc.json
```

---

## Verified vs Documented Source Status Matrix

| Source / Archive | Status | Coverage & Access Reality |
| --- | --- | --- |
| **Wikidata MediaWiki Action API** (`wbsearchentities` + `wbgetentities`) | `VERIFIED` (`wikidata-caucasus-places`) | Resolves historical & modern village/city names across `hy`, `hyw`, `ka`, `az`, `ru`, `tr`, `ar`, `ku`, `fa`, `ce`, `os`, `arc` (Syriac/Aramaic), and `en`, plus `P625` coordinates & administrative hierarchies (`P131`). |
| **US National Archives Catalog v3** (`catalog.archives.gov/proxy/v3/records/search`) | `VERIFIED` (`nara-caucasus-near-east`) | RG 59 State Dept consular files (`Harput`, `Tiflis`, `Constantinople`, `Aleppo`, `Tabriz`, `Urmia`), Near East Relief correspondence, 1918–1924 Caucasus Republics dispatches, and RG 85 INS manifests/naturalizations. |
| **Internet Archive** (`archive.org/advancedsearch.php`) | `VERIFIED` (`ia-caucasus-levant`) | 26+ digitized volumes of *Кавказский календарь* (*Kavkazskiy Kalendar*, 1845–1917), Near East Relief annual reports, Ottoman vilayet studies, Caucasus ethnographic series (*SMOMPK*), and Armenian/Assyrian-American directories. |
| **Europeana Search API v2** (`api.europeana.eu/record/v2/search.json`) | `VERIFIED` (`europeana-caucasus`) | European library, museum, manuscript & photo holdings across Armenian, Georgian, Assyrian/Syriac, Circassian & Caucasus diaspora collections. |
| **Houshamadyan** (`houshamadyan.org`) | `DOCUMENTED` | Browse portal for Ottoman Armenian village reconstruction by vilayet (*Harput, Van, Erzurum, Bitlis, Sivas, Diyarbakır, Adana*), family memory books, photos & 1840s–1914 population lists. |
| **OFPRA France (*Nansen Passport* Dossiers)** (`ofpra.gouv.fr`) | `DOCUMENTED` | ~65,000+ stateless Armenian & 1921 Georgian refugee files in France; frequently include hand-drawn family trees, Nansen photos, parents' names & exact Ottoman/Caucasus birth villages (descendant/formal request required). |
| **Near East Relief (NER) Orphanage Logs (1915–1930)** | `DOCUMENTED` | 132,000+ Armenian, Greek & Assyrian orphan records across Aleppo, Beirut, Antelias, Jerusalem, Athens/Syros & Alexandropol/Gyumri (Rockefeller Archive Center, NARA, Armenian Catholicosate of Cilicia). |
| **Ottoman Archives (BOA, Istanbul) & *Nüfus Defterleri*** | `DOCUMENTED` | 1830s–1914 Ottoman household registers by *kaza*, *mahalle*/village & *millet* (*Ermeni*, *Süryani*, *Keldani*, *İslam*), plus 1864 *Muhacirin Komisyonu* Circassian resettlement books (onsite/researcher or Turkish *e-Devlet* for citizens). |
| **National Archives of Armenia (`armarchive.am`), Georgia (`archive.gov.ge`) & Azerbaijan ARDTA (`milliarxiv.gov.az`)** | `DOCUMENTED` | **1886 Transcaucasian Family Lists (*Posemeynye spiski*)**, 1831–1873 *Kameralnye opisaniya*, Armenian Apostolic/Georgian Orthodox/Catholic/Lutheran/Muslim metrical books (1820s–1921), and opened Georgian KGB files (formal request / paid lookup / onsite). |
| **Patriarchate, Diocese & Syriac/Assyrian Parish Archives** | `DOCUMENTED` | Armenian Patriarchates (Constantinople/Jerusalem), Mekhitarist Venice/Vienna, US Dioceses/Prelacies; Syriac Orthodox (Tur Abdin/Mor Gabriel/Deyrulzafaran), Chaldean (Alqosh/Tel Keppe/Mosul) & Church of the East (Chicago/Turlock/Detroit/Södertälje) parish books; Urmia mission rolls (Presbyterian Historical Society / Lazarist Paris). |
| **1918–1921 Baqubah & Mindan Refugee Camp Rolls (Iraq)** | `DOCUMENTED` | UK National Archives (`FO`/`CO`) & British India Office (`IOR`) nominal/tribal rosters for ~40,000–50,000 Assyrian & Armenian survivors from Urmia and Hakkari. |
| **CGARD Dagestan, Chechen/Ingush 1944 *Chechevitsa* Files & *OpenList* / *Pamyat Naroda*** | `DOCUMENTED` | 1886 Dagestan/Terek family lists, mountain *aul* registers, 1944–1957 Kazakh/Kyrgyz special-settlement (*spetskomendatura*) rosters, WWII Red Army files, and Stalinist repression biographies. |

---

## Surname Morphology & Naming Traps Across All Six Groups

1. **Armenian (`decode-caucasus-names --group armenian`):**
   - **Suffix Geography:** `-ian` (Western Armenian / Ottoman / US-French diaspora) vs. `-yan` (Eastern Armenian / Soviet / modern Armenia passport); `-yants` / `-iants` / `-ents` / `-unts` (Karabakh/Artsakh, Syunik/Zangezur, Baku, Tiflis, Iranian-Armenian); `-uni` / `-ouni` (ancient *nakharar* noble houses); Russified `-ov`/`-ev` (e.g., *Arutyunov*, *Ter-Oganesov*, *Melikov*).
   - **Prefixes:** `Ter-` (Eastern) / `Der-` (Western) marks descent from a married Armenian Apostolic priest (*kahanay*), **not nobility**—and was routinely dropped in US immigration (`Der Stepanian → Stepanian / Stephens`). `Haji-`/`Khadzhi-` marks a Jerusalem pilgrim; `Melik-` marks Karabakh/Syunik district lords.
   - **Ottoman Trade & Nickname Stems:** *Kuyumjian* (goldsmith), *Demirjian* (blacksmith), *Boyajian* (dyer), *Terzian* (tailor), *Kazanjian* (coppersmith), *Nalbantian* (farrier), *Papazian* (priest's son), *Cholakian* (one-armed), *Topalian* (lame).
   - **Consonant Shift:** Western `b/d/g/j/dz` ↔ Eastern `p/t/k/ch/ts` (*Bedrosian/Petrosyan*, *Garabedian/Karapetyan*, *Krikorian/Grigoryan*, *Hagopian/Hakobyan*, *Boghosian/Poghosyan*).

2. **Assyrian / Syriac / Chaldean (`decode-caucasus-names --group assyrian-syriac`):**
   - **Prefixes & Titles:** `Bet-`/`Beth-`/`Beit-` ("House of"), `Bar-` ("Son of"), `Mar-` ("Lord/Saint/Bishop"), `Qasha-`/`Kasha-` (priest), `Malik-` (Hakkari *Ashirat* tribal chieftain: *Tyari, Tkhuma, Baz, Jilu, Diz*).
   - **Core Stems & Russification:** *Shamon/Shimun*, *Yonan/Younan*, *Gorgis/Giwargis*, *Sargis*, *Odisho/Awdisho*, *Tamraz*, *Dinkha*, *Sliwa*, and *Babayev/Baba* (Iranian Urmia Assyrians who fled to Tbilisi/Armenia/Krasnodar took `-ov`/`-ev` endings).
   - **Soviet & US Traps:** Pre-1930s Russian/Soviet censuses label Assyrians **`Айсор`** (*Aisor*); US manifests list them as `"Persian"`, `"Syrian"`, `"Turkish"`, or `"Chaldean"`.

3. **Georgian (`decode-caucasus-names --group georgian`):**
   - **Regional Suffix GPS:** `-shvili` (Kartli/Kakheti — East Georgia), `-dze` (Imereti/Guria/Adjara — West Georgia), `-ia`/`-ava`/`-ua` (Samegrelo/Mingrelia), `-iani` (Svaneti highlands), `-uri`/`-uli` (Khevsureti/Tusheti/Pshavi mountain clans), `-eli`/`-teli` (toponymic/noble). Russified 19th-c. noble variants appear as `-ov`/`-ev` (*Bagrationov*, *Tsitsianov*).

4. **Azerbaijani & South Caucasus Turkic (`decode-caucasus-names --group azerbaijani`):**
   - **Soviet vs. Traditional Forms:** Soviet `-ov`/`-ev` (*Mammadov*, *Aliyev*) ↔ `-zade`/`-zadeh`, `-li`/`-lu`, `-beyli`, `-khanli`, `-soy`. Pre-1920 Tsarist & 1886 lists use patronymics **`oğlu`** (*ogly*) and **`qızı`** (*kyzy*) plus pilgrimage titles (*Karbalai*, *Mashadi*, *Haji*).
   - **Four-Alphabet Shift & Nationality Trap:** Arabic (pre-1929) → Yanalif Latin (1929–39) → Cyrillic (1939–91) → Modern Latin (1991+) shifts `ə/a/e`, `ğ/gh`, `ş/sh`, `ç/ch`, `q/g`. Pre-1936 Russian records frequently classify Azerbaijanis as **`Татарин`** (*Caucasian Tatar*)! Iranian Azerbaijanis follow Iran's 1925 *Sajl-e Ahval* law (`-i`, `-pour`, `-zadeh`), not Soviet `-ov`.

5. **North Caucasus (`decode-caucasus-names --group north-caucasus`):**
   - **Chechen & Ingush:** Soviet `-ov`/`-ev` surnames sit on recent fathers' names and collide heavily; always document the **Teip** (patrilineal clan), **Vird** (Sufi brotherhood), and pre-1944 village.
   - **Circassian (*Adyghe*):** Diverged three ways post-1864: Caucasus USSR (`-ov`/`-ev` on Adyghe clan + *tamga*), Turkey (1934 *Soyadı Kanunu* Turkish surnames masking clan identity), and Jordan/Syria (`Shishani`, `Sharkasi`, `Qabartay`, `Abaza`).
   - **Ossetian:** Traditional clan plural `-ty` / `-tæ` (*Khetagkaty*, *Dzagoyty*, *Plity*) ↔ Russified `-ov`/`-ev` (*Khetagurov*, *Dzagoev*, *Pliev*).
   - **Dagestani:** High-frequency Arabic-stem `-ov`/`-ev` (*Magomedov*, *Aliev*, *Gadzhiev*) requires exact **aul** (mountain village), *otchestvo*, and **tukhum**.

---

## Anti-Myth & Living-Privacy Firewalls

1. **Pre-1923 US Manifest `"Turkey"` / `"Persia"` / `"Russia"` Myth:** Country-of-birth/last-residence fields reflect imperial sovereignty, never ethnic identity. Pair manifests with parish/language/neighborhood clues (`Fresno/Watertown` Armenian, `Chicago/Turlock` Assyrian, `New York/San Francisco` Georgian/Circassian).
2. **`Ter-` / `Der-` Nobility Myth:** *Ter-/Der-* in Armenian surnames means clerical (married priest) ancestry, not feudal aristocracy.
3. **Julian Old Style vs. Gregorian Calendar:** All Russian Empire metrical books and 1886 Family Lists across Armenia, Georgia, Azerbaijan, and the North Caucasus used Julian dates until early 1918 (`+12` days 1800–1899; `+13` days 1900–1918).
4. **Strict Living-Privacy & Conflict-Safety Guardrail:** Never expose personal files of living refugees, OFPRA/UNHCR/ZAGS protected records, or 1944/1949 survivors without explicit descendant consent. Route living family reunification through **ICRC Restoring Family Links** and official national archives.
