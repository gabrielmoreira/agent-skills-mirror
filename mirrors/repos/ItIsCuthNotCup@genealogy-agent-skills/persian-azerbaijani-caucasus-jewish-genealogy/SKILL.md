---
name: persian-azerbaijani-caucasus-jewish-genealogy
description: >-
  Evidence-first genealogy protocol for Azerbaijani/Mountain Jews (Juhuro —
  Baku, Quba / Krasnaya Sloboda / Qırmızı Qəsəbə, Oğuz/Vartashen, Şamaxı,
  Derbent, Aglobi, Madzhalis, Nalchik), Baku Ashkenazi oil-boom migrants, and
  Persian / Iranian Jews (Tehran, Isfahan, Shiraz, Kashan, Yazd, Hamadan,
  Kermanshah, Mashhad Anusim / Jadid al-Islam, Urmia Nash Didan) — built
  specifically for researchers who ALREADY ran Soviet databases (Pamyat
  Naroda, OBD Memorial, OpenList) and hit a brick wall. Bundles a stdlib-only
  Python 3.10+ CLI querying live 7Dorim Iranian Jewish Cemetery Memorial
  (9,307+ graves & photos), SEFER SFIRA Caucasus epigraphy, Paris Alliance
  Israélite Universelle (AIU) Digital Library, and Internet Archive Caucasus /
  Persian primary works, plus exact 5-calendar conversion (Solar Hijri
  Shamsi, Lunar Hijri Qamari, Hebrew, Julian Old Style, Gregorian), Soviet
  "Tat" / "Iranian" vs "Jew" nationality-trap expansion, Iran 1925 Reza Shah
  split-brother surname decoding, and Mashhadi double-name routing.
---

# Persian, Azerbaijani & Caucasus Jewish Genealogy

## Overview & Why You Got Stuck After the Soviet Databases

If you already searched `Pamyat Naroda`, `OBD Memorial`, and `OpenList` for an **Azerbaijani Jewish** (Mountain Jewish / *Juhuro* or Baku Ashkenazi) or **Persian / Iranian Jewish** family and came up empty—or got stuck at ~1900–1925—the records usually **do** exist. Searches stall for **five exact historical & archival reasons**:

1. **The Soviet `"Tat"` (*тат*) & `"Iranian"` (*иранец* / *перс*) Nationality Trap:**
   - Between the 1920s and 1980s, Soviet census takers, passport clerks, military *voenkomats*, and NKVD arrest forms routinely entered Mountain Jews (*Juhuro*) from Azerbaijan and Dagestan under nationality **`Тат`** (*Tat*) or **`Горский еврей`** (*Mountain Jew*) instead of **`Еврей`** (*Jew*).
   - Meanwhile, tens of thousands of Iranian-born Jews living in Baku, Lankaran, Astara, Nakhchivan, and Turkmenistan (Mary/Merv, Ashgabat) held Iranian subjecthood (*persidskiy poddannyy*) and were arrested, deported to Kazakhstan/Siberia, or expelled back to Iran in the **1937–38 Stalinist "Iranian Operation"** under nationality **`Иранец`** or **`Перс`**. Filtering Soviet databases by `"Еврей"` erases them!
2. **Mountain Jewish (*Juhuro*) Late Russification:**
   - Fixed `-ov`/`-ev`/`-ovich` surnames consolidated late (1880s–1920s). Pre-1900 Tsarist lists record Judeo-Tat/Hebrew patronymics (`Yusuf` / `Mordakhai` / `Avram` / `Ilyagu` / `Binyamin` + father's name) that later mutated unpredictably (`Yusufov` ↔ `Yusupov` ↔ `Iosifov`, `Ilyaguev` ↔ `Eliyahu`, `Agarunov` ↔ `Aharonov`).
3. **Iran's 1925 Reza Shah Mandatory Surname Law (*Sajl-e Ahval* / *ثبت احوال*) — The Split-Brother Trap:**
   - Before ~1925 (1304 SH), Persian Jews did not use fixed hereditary surnames—only patronymics (`Mousa ben Yaghoub Shirazi`). When civil registration required surnames in 1925, **two full brothers frequently chose completely different surnames** (e.g., one chose his profession *Hakimian*, another his city *Shirazi*, another his father *Yaghoubi*). Searching only one brother's surname misses the entire clan!
4. **The 1839 Mashhadi *Anusim* (*Jadid al-Islam*) Double-Name Firewall:**
   - Following the 1839 forced conversion of Mashhad (*Allahdad*), Mashhadi Jews carried **two parallel identities** for a century: a **public Muslim/Persian name** (`Haji` / `Agha` / Arabic-Persian given name on deeds and border passes) and a **secret Hebrew name** (on secret Mashhadi *ketubot* and post-escape tombstones across Herat, Merv/Ashgabat, Baku, Jerusalem, and London).
5. **The 5-Calendar Trap:**
   - **Iranian Solar Hijri (*Shamsi*)** on *7Dorim* graves and *Shenasnameh* IDs (e.g., `1319/1/24` = `1940-04-13` Gregorian).
   - **Islamic Lunar Hijri (*Qamari*)** in Qajar-era deeds and pre-1925 Iranian records (`1314` AH ≈ `1896–1897`).
   - **Hebrew Calendar** on all headstones & *ketubot* (`X ben/bat Y`).
   - **Julian Old Style** in Imperial Russian Baku/Quba/Derbent metrical books & 1886 Family Lists until Feb 1918 (`+12` days in 19th c., `+13` days in 20th c.).
   - **Gregorian** in Western/Israeli/post-1918 Soviet records.

> **Evidence Grading Standard:** Every archive below is graded **`VERIFIED`** (tested live via HTTP 200 or confirmed reachable during build), **`HTTP_403_BROWSER_ONLY`** (confirmed blocked to automated bots; open interactively in a browser), or **`DOCUMENTED`** (confirmed via authoritative archival catalogs & published guides). Never invent fond/delo numbers or unverified online coverage.

---

## Dependencies

- `uv` (to run the bundled 100% stdlib Python 3.10+ CLI `scripts/caucasus_persian_jewish_cli.py`, rate-limited at 1 req/sec via `fcntl` lock).
- Pair with `jewish-holocaust-and-diaspora-genealogy` (for USSR evacuations, Ashkenazi Pale origins & Yad Vashem/Arolsen), `middle-eastern-armenian-romani-and-post-soviet-genealogy` (for OpenList Soviet repression & post-Soviet Caucasus archives), and `surname-reverse-engineering`.

---

## Quick Start (`uv run`)

```bash
# 1. Live search of 7Dorim Iranian Jewish Cemetery Memorial (Persian OR Latin query!)
uv run scripts/caucasus_persian_jewish_cli.py 7dorim-graves \
  --query "کهن" --limit 15 --output /tmp/7dorim_cohen.json

uv run scripts/caucasus_persian_jewish_cli.py 7dorim-graves \
  --query "Shirazi" --city isfahan --limit 15 --output /tmp/7dorim_shirazi_isfahan.json

# 2. Live query of SEFER SFIRA Caucasus & Mountain Jewish cemetery epigraphy
uv run scripts/caucasus_persian_jewish_cli.py sfira-epigraphy \
  --cemetery aglobi --limit 20 --output /tmp/sfira_aglobi.json

# 3. Live query of Paris Alliance Israélite Universelle (AIU) Digital Library (use French spellings!)
uv run scripts/caucasus_persian_jewish_cli.py aiu-library \
  --query "Teheran" --limit 15 --output /tmp/aiu_teheran.json

# 4. Live Internet Archive search for Kavkazskiy Kalendar & Judeo-Persian primary texts
uv run scripts/caucasus_persian_jewish_cli.py ia-persian-caucasus \
  --query "Kavkazskiy kalendar" --scope caucasus --limit 15 --output /tmp/ia_kavkaz.json

# 5. Exact deterministic 5-calendar conversion (Shamsi, Qamari, Hebrew, Julian, Gregorian)
uv run scripts/caucasus_persian_jewish_cli.py convert-dates \
  --from shamsi --date 1319-01-24 --output /tmp/date_shamsi.json

uv run scripts/caucasus_persian_jewish_cli.py convert-dates \
  --from hebrew --date 5708-02-05 --output /tmp/date_hebrew.json

# 6. Expand Soviet Tat/Iranian nationality traps, Juhuro Russification & 1925 Iran surnames
uv run scripts/caucasus_persian_jewish_cli.py expand-names-traps \
  --name "Yusufov" --community mountain-jewish --output /tmp/trap_yusufov.json

uv run scripts/caucasus_persian_jewish_cli.py expand-names-traps \
  --name "Hakimian" --community persian --output /tmp/trap_hakimian.json

# 7. Get full VERIFIED vs DOCUMENTED escalation playbook for any of 6 sub-communities
uv run scripts/caucasus_persian_jewish_cli.py route-community \
  --community mountain-jews-quba-dagestan --output /tmp/route_mountain.json
```

---

## Verified vs Documented Source Status Matrix

| Source / Archive | Status | What It Holds & Exact Access Notes |
| --- | --- | --- |
| **7Dorim Memorial Database** (`https://www.7dorim.com/memorial`) | `VERIFIED` (Live CLI `7dorim-graves`) | **9,307+ graves & gravestone photos** across Tehran Beheshtiyeh (`Beheshtieh_pic`, `Parts_Beheshtieh_91`), Isfahan (`اصفهان`), Shiraz (`شیراز`), Kashan (`کاشان`), and Giliard/Damavand (`گیلیارد`), plus a historical city-by-city communal roll. Solar Hijri dates auto-convert to Gregorian. |
| **SEFER Center SFIRA** (`https://sfira.org/cemetery`, `/tombstone/find`) | `VERIFIED` (Live CLI `sfira-epigraphy`) | Surveys **9 Caucasus / Mountain Jewish cemeteries**: Aglobi (`id=21`, **76 published stones** with Russian/Hebrew inscriptions & photos), plus Abasava (`31`), Arag (`25`), Karchag (`30`), **Kuba / Qırmızı Qəsəbə (`37`, 2025 survey)**, Madzhalis (`32`), Mamrach (`29`), Nugdi (`27`), and Khoshmenzil (`24`) — the latter 8 show *"Каталог кладбища готовится к публикации"* (contact SEFER for unpublished field sheets). |
| **AIU Digital Library, Paris** (`https://www.bibliotheque-numerique-aiu.org/records`) | `VERIFIED` (Live CLI `aiu-library`) | **699+ hits for `Teheran`, 230+ for `Ispahan`**, plus `Chiraz`, `Hamadan`, `Kermanchah`, `Cachan`, `Yezd`, `Bakou` (1898–1978 school rolls, teacher reports, budgets, pogrom/famine relief & emigration letters). **Always search in French orthography!** |
| **Internet Archive** (`https://archive.org/advancedsearch.php`) | `VERIFIED` (Live CLI `ia-persian-caucasus`) | **26+ digitized volumes of *Кавказский календарь* (*Kavkazskiy Kalendar*, 1845–1917)** naming Tiflis/Baku/Quba/Derbent officials, doctors & merchants, plus 49+ Judeo-Persian & Iranian Jewish texts. |
| **STMEGI Library** (`https://stmegi.com`) | `VERIFIED` | Largest Mountain Jewish (*Juhuro*) digital portal: town histories (Quba, Derbent, Nalchik, Vartashen), WWII biographies, memoirs & Judeo-Tat sources. |
| **Museum of Mountain Jews** (`https://jewish-museum.az`) | `VERIFIED` | Krasnaya Sloboda (Qırmızı Qəsəbə) museum in the Six-Dome Synagogue; local family/communal heritage resource. |
| **`forum.j-roots.info` Caucasus Subforum (`f=130`)** | `VERIFIED` | Active Russian-language genealogy forum sharing ARDTA Baku & Dagestan archival *fond/opis/delo* citations and synagogue index extracts. |
| **National Library of Israel (NLI) — Ktiv & Ketubot** | `HTTP_403_BROWSER_ONLY` | Returns HTTP 403 to scripts; **open in interactive browser**. Holds Isfahan *ketubot* from **1711+**, Mashhad from **1831+**, Tehran from **1839+**, plus Shiraz & Hamadan marriage contracts with full Hebrew patronymics and witness lists. |
| **JDC Archives Names Database** (`https://search.archives.jdc.org`) | `HTTP_403_BROWSER_ONLY` | Returns HTTP 403 to scripts; **open in interactive browser**. Covers **1942–43 *Tehran Children*** (Polish Jewish orphans evacuated via USSR/Krasnovodsk), **1948–55 Tehran Aliyah**, and **1979–80s Vienna/Rome HIAS/JDC Iranian escape files**. |
| **ARDTA Baku (Azerbaijan State Historical Archive)** | `DOCUMENTED` (Offline / Onsite / Written Inquiry) | **Baku Synagogue Metrical Books**: exact surviving runs **Marriages 1888–1922, Births 1889–1922, Deaths 1889–1923**. Also **1886 Transcaucasian Family Lists (*Posemeynye spiski*)** & *Kameralnye opisaniya* for Baku, Quba, Shamakhi & Yelizavetpol uyezds. |
| **Baku & Quba 2025 Digital Cemetery Survey** | `DOCUMENTED` | **3,000+ Quba / Krasnaya Sloboda stones** documented in 2025 (linked to SFIRA `id=37`). |
| **CGARD Dagestan (Makhachkala)** | `DOCUMENTED` | Derbent, Temir-Khan-Shura (Buynaksk), Petrovsk-Port (Makhachkala), Kura & Kaitag-Tabasaran Tsarist family lists & municipal/synagogue records. |
| **CAHJP Jerusalem** | `DOCUMENTED` | AIU Iran microfilms, Tehran/Shiraz/Hamadan community records, and **Rabbi Ya'akov Yitzchaki (Derbent)** Mountain Jewish archival collection. |
| **Israel State Archives (`archives.gov.il`) & MyHeritage Free Israeli Immigration Lists (1919–1960s)** | `DOCUMENTED` | Ottoman/Mandate & 1948–1960s Aliyah manifests (sideways bridge for any cousin/sibling branch that reached Israel!). |
| **Montefiore Censuses (1839–1875), Ottoman *Nüfus* (FamilySearch `4496121`) & IGRA** | `DOCUMENTED` | Pre-1917 Mashhadi, Shirazi, Tehran, Bukharan, Dagestani & Georgian Jewish households settled in Ottoman Jerusalem. |
| **Gravez.me / BillionGraves Israel** | `DOCUMENTED` | Israeli cemetery stones engraving Hebrew `X ben Y` and exact Iranian/Caucasus origin town. |
| **HebrewBooks.org / CIJOH / JIMENA / Diarna / UK TNA `HO 144` / British India IOR** | `DOCUMENTED` | Rabbinic *prenumeranten* & eulogies (`HebrewBooks`), oral histories & photo archives (`CIJOH`/`JIMENA`/`Diarna`), and Bombay/Calcutta/London Mashhadi & Baghdadi merchant naturalizations (`TNA HO 144`). |

---

## Six Sub-Community Escalation Playbooks

### 1. Mountain Jews (*Juhuro*) — Quba / Krasnaya Sloboda, Baku & Dagestan
- **Step 1 (Break the Soviet Brick Wall):** Re-run `Pamyat Naroda`, `OBD Memorial`, and `OpenList` **without** the `"Еврей"` nationality filter, or explicitly test **`Тат`** and **`Горский еврей`** (use `expand-names-traps --community mountain-jewish`). Test both `-ov`/`-ev` and `-ovich` endings (`Yusufov` / `Yusupov` / `Iosifov`).
- **Step 2 (Cemetery Epigraphy):** Run `sfira-epigraphy --cemetery aglobi` for Dagestan (`Aglobi`, 76 stones) and check SFIRA's 8 Caucasus surveys in preparation (`Abasava`, `Arag`, `Karchag`, `Kuba/Qırmızı Qəsəbə` 2025 3,000+ stone survey, `Madzhalis`, `Mamrach`, `Nugdi`, `Khoshmenzil`).
- **Step 3 (Community & Forum Leads):** Search **STMEGI** (`stmegi.com`), **Museum of Mountain Jews** (`jewish-museum.az`), and **`forum.j-roots.info` (`f=130`)** for exact ARDTA/CGARD fond numbers.
- **Step 4 (Primary Tsarist Registers):** Request **1886 Transcaucasian Family Lists (*Posemeynye spiski*)** and *Kameralnye opisaniya* from **ARDTA Baku** (for Quba/Baku/Shamakhi/Oğuz-Vartashen) or **CGARD Makhachkala** (for Derbent/Southern Dagestan). Convert all pre-1918 Julian dates with `convert-dates --from julian`.

### 2. Baku & Caucasus Ashkenazi / Georgian / Crimean Oil-Boom Migrants (1870s–1920s)
- **Key Mechanism:** Ashkenazi oil engineers, physicians, artisans, and clerks who moved to Baku, Tiflis, or Batumi remained legally registered to their **Pale of Settlement *soslovie* hometown** (e.g., *"Minsk meshchanin"*, *"Vitebsk guild merchant"*).
- **Exact Baku Coverage (`DOCUMENTED`):** **ARDTA Baku Synagogue Metrical Books** cover **Marriages 1888–1922, Births 1889–1922, Deaths 1889–1923**. One marriage or birth entry in Baku typically unlocks the ancestor's exact town in Belarus, Ukraine, Lithuania, or Poland!
- **Directories:** Query `ia-persian-caucasus --query "Kavkazskiy kalendar" --scope caucasus` for annual Tsarist official/merchant listings and `aiu-library --query "Bakou"`.

### 3. Persian / Iranian Jews — Tehran, Isfahan, Shiraz, Kashan, Yazd, Hamadan, Kermanshah & Urmia (*Nash Didan*)
- **Step 1 (Decode the 1925 Surname):** Run `expand-names-traps --community persian`. Never assume two brothers shared a surname before 1925 (*Sajl-e Ahval*). Strip `-ian` / `-pour` / `-zadeh` / `-i` and search the father's given name, trade (*Hakim*, *Sarraf*, *Attar*, *Zargar*), or city *nisba* (*Shirazi*, *Isfahani*, *Kashani*, *Yazdi*, *Hamadani*, *Kermanshahi*). Note **Urmia / Salmas / Mahabad** Jews spoke **Neo-Aramaic (*Nash Didan*)** rather than Judeo-Persian!
- **Step 2 (Cemeteries & Photos):** Run `7dorim-graves` (supports Persian script and common Latin names/cities: `isfahan`, `shiraz`, `kashan`, `giliard`, plus Tehran Beheshtiyeh). Always open the `photo_url` on a match: the Hebrew epitaph (`X ben Y`) often gives the pre-1925 patronymic missing from Persian civil cards!
- **Step 3 (AIU School & Community Archives):** Run `aiu-library` using **French spellings**: `Teheran`, `Ispahan`, `Chiraz`, `Hamadan`, `Kermanchah`, `Cachan`, `Yezd`, `Tauris`.
- **Step 4 (Browser-Only Goldmines):** Open **NLI *Ketubot*** (Isfahan 1711+, Tehran 1839+) and **JDC Archives** (1948–55 Tehran Aliyah, 1979–80s Vienna/Rome HIAS/JDC files) interactively in a browser.

### 4. Mashhadi *Anusim* (*Jadid al-Islam*, post-1839 *Allahdad*)
- **Mandatory Double-Name Rule:** Search **BOTH** the public Muslim/Iranian name (often with `Haji` / `Agha` / `Jadid` / Arabic-Persian given names) **AND** the secret Hebrew name (`Ibrahim`↔`Avraham`, `Ismail`↔`Shmuel`/`Yishmael`, `Musa`↔`Moshe`, `Yaqub`↔`Yaakov`, `Yusuf`↔`Yosef`, `Rahim`↔`Rahamim`).
- **The 7-City Corridor:** Trace movements across **Mashhad → Herat (Afghanistan) → Merv/Mary & Ashgabat (Turkmenistan) → Bukhara → Baku → Jerusalem (Bukharim/Mashhadi quarter) → London (`TNA HO 144`) → Great Neck NY / Milan / Hamburg**.
- **Primary Sources:** NLI Mashhad *ketubot* (**1831+**, browser-only), **Montefiore Censuses (1839–1875)** & **Ottoman *Nüfus*** (Jerusalem), **British India (`IOR`) / `TNA HO 144`**, and the Mashhadi Jewish Community archives (Great Neck NY / Tel Aviv).

### 5. 1900–1945 Iran ↔ Baku / Lankaran / Astara ↔ Turkmenistan Corridor & 1937–38 *"Iranian Operation"*
- **Who Gets Missed:** Thousands of Iranian-born Jews worked in Baku, Lankaran, Astara, Nakhchivan, and Mary/Ashgabat while retaining Iranian citizenship (*persidskiy poddannyy*).
- **1937–38 Stalinist "Iranian Operation":** Arrested, deported to Kazakhstan/Siberia, or expelled south across Astara/Bajgiran to Iran under Soviet nationality **`Иранец`** or **`Перс`**. Re-search `OpenList` and Kazakh/Turkmen deportation indexes with **NO `"Еврей"` filter**!
- **1942–43 *Tehran Children*:** Conversely, ~1,000 Polish Jewish orphans evacuated from the USSR via Krasnovodsk → Bandar Pahlavi → Tehran appear in **JDC Archives** (browser-only) and **Yad Vashem / Central Zionist Archives**.

### 6. Sideways Diaspora Bridge: Israel Aliyah, Bombay/Calcutta & UK/US Escape Corridors
- When primary records inside Iran or Azerbaijan/Dagestan cannot be reached, follow any sibling, aunt/uncle, or cousin sideways:
  - **Israel:** **Israel State Archives (`archives.gov.il`)**, **MyHeritage Free Israeli Immigration Lists (1919–1960s)**, **Montefiore Censuses (1839–1875)**, **Ottoman *Nüfus* (FamilySearch `4496121`)**, **IGRA**, and **Gravez.me / BillionGraves Israel** (Israeli tombstones engraving `X ben Y` + Iranian/Caucasus origin town).
  - **1979–80s Iranian Revolution Escape:** **JDC Archives** (Vienna/Rome HIAS/JDC transit files, browser-only), **CIJOH**, **JIMENA**, and **Diarna**.
  - **Persian-Indian Commercial Bridge:** **FIBIS / British Library IOR** (Bombay/Calcutta) and **UK TNA `HO 144`** naturalizations.

---

## Critical Anti-Myth & Data-Integrity Firewalls

1. **Never Trust a Zero Under `"Еврей"` Alone:** In Soviet military (`Pamyat Naroda`) and NKVD (`OpenList`) databases, Mountain Jews frequently appear as `Тат` and Iranian-subject Jews as `Иранец`/`Перс`.
2. **Never Assume Pre-1925 Iranian Fixed Surnames:** An 1895 Iranian ancestor named *Yaghoub Shirazi* and his grandson *Dr. Parviz Hakimian* may be direct father-son-grandson despite having zero surname overlap.
3. **Always Note the Qamari ±1–2 Day Sighting Caveat:** Tabular Lunar Hijri (*Qamari*) conversion can differ by 1–2 days from historical Qajar lunar crescent sightings, whereas Solar Hijri (*Shamsi*), Hebrew, Julian, and Gregorian conversions are exact to the day.
4. **Never Claim Unpublished SFIRA Surveys Are Searchable Online:** Only Aglobi (`id=21`, 76 stones) is published in SFIRA's online tombstone search among the 9 Caucasus cemeteries; the other 8 (including Quba `id=37`, 2025) are cataloged at `/cemetery` as in preparation.
5. **Never Scrape or Fabricate `HTTP_403_BROWSER_ONLY` Portals:** Clearly instruct the researcher to inspect **NLI Ktiv/Ketubot** and **JDC Archives** in an interactive browser.
