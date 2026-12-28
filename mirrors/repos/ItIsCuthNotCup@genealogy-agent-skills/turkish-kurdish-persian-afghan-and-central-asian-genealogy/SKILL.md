---
name: turkish-kurdish-persian-afghan-and-central-asian-genealogy
description: >-
  Evidence-first genealogy and historical-archival workflow for Turkish &
  Ottoman Muhacir, Kurdish & Yazidi, Persian / Iranian (incl. Zoroastrian/Parsi
  & Bahá'í), Afghan (Pashtun, Tajik, Hazara, Uzbek), Central Asian (Kazakh,
  Kyrgyz, Uzbek, Turkmen, Tajik), and Crimean / Volga Tatar & Uyghur lineages.
  Bundles a 100% stdlib Python 3.10+ CLI querying live HTTP-200 APIs — Wikidata
  MediaWiki (14+ language place resolution + P625 coordinates), Internet Archive
  (Ottoman Salnames, Persian Qajar/Pahlavi chronicles, Russian Empire
  Turkestanskiy sbornik / Obzory & Tatar histories), Europeana v2, and NARA
  Catalog v3 — alongside an exact 4-calendar engine (Ottoman Rumi 1840–1925,
  Iranian Solar Hijri Shamsi, Islamic Lunar Hijri Qamari, Julian & Gregorian),
  Turkey 1934 / Iran 1925 surname-law decoders, and deep 6-group playbooks.
---

# Turkish, Kurdish, Persian, Afghan, Central Asian & Tatar Genealogy

## Overview & Why Genealogical Research Stalls Across These Six Corridors

Tracing ancestors across **Turkey / the Ottoman Empire, Kurdistan, Iran, Afghanistan, Central Asia (Kazakhstan, Kyrgyzstan, Uzbekistan, Turkmenistan, Tajikistan), and the Tatar / Uyghur worlds** breaks standard Western surname-and-parish workflows for **five structural reasons**:

1. **Late Mandatory Surname Laws (Turkey 1934 & Iran 1925):**
   - **Turkey's June 21, 1934 *Soyadı Kanunu* (Law No. 2525):** Muslim Turks and Ottoman subjects had **no fixed hereditary surnames** before 1934—records identify people by **Given Name + Father's Name + *Lakap* (clan/trade nickname like `-oğlu`, `-zade`) + *Mahalle*/Village**. Law No. 2525 also banned foreign/tribal endings (`-yan`, `-of`, `-viç`, `-pulos`), forcing Balkan/Caucasus *Muhacir*, Kurdish, Laz, and Circassian families to adopt new Turkish surnames in 1934.
   - **Iran's 1925 *Sajl-e Ahval* (*ثبت احوال*):** Before 1925 (1304 SH), Iranians used patronymics and city/trade *nisbas*. When registration became mandatory, **full biological brothers routinely picked completely different surnames** (e.g., *Shirazi* vs. *Hakimi* vs. *Mohammadi*).
2. **Non-Surname Patrilineal Systems (Afghanistan & Uyghurs):**
   - Paper Afghan *Tazkiras* traditionally record **Given Name + Father's Name (*walad-e*) + Grandfather's Name + District/Tribe**—with no fixed Western surname. Similarly, modern **Uyghur** naming pairs `[Given Name] + [Father's Given Name]`, changing every generation unless Russified in Kazakhstan/Kyrgyzstan.
3. **Soviet Surname Freezing & Alphabet Shifts (Central Asia & Volga/Crimean Tatars):**
   - In the 1920s–1930s, Soviet passportization froze a Kazakh/Kyrgyz/Uzbek/Tajik/Turkmen grandfather's given name into a Russified `-ov`/`-ev` surname—while **Kazakh *Shezhire* (*Zheti Ata* 7-generation rule & 3 *Zhuz*)** and **Kyrgyz *Sanzyra*** preserved deeper oral patrilineal truth, and **Volga/Crimean Tatars** left deep 1828–1917 Arabic-script Islamic metrical books (*Metricheskie knigi*) under the **Orenburg Mohammedan Spiritual Assembly (*OMDS*, Ufa)**.
4. **Four Interlocking Calendars (*Rumi*, *Shamsi*, *Qamari*, Julian/Gregorian):**
   - **Ottoman *Rumi* (1840–1925)** used on Ottoman *Nüfus* and Turkish civil extracts (`Rumi + 584 = Gregorian`; **Julian** day-alignment until Feb 15, 1917 / `1332` Rumi, then **Gregorian** day-alignment from March 1, 1917 / `1333` Rumi).
   - **Iranian Solar Hijri (*Shamsi* / Jalali)** used on *Shenasnameh* IDs from 1925 onward.
   - **Islamic Lunar Hijri (*Qamari*)** used on Qajar deeds, Ottoman religious entries, and *OMDS* Tatar mosque registers.
   - **Julian Old Style** in Tsarist Central Asia, Crimea & Volga archives until Feb 1918.
5. **Mass Border Redrawings & Forced Displacements:**
   - 1877–1924 Balkan & Caucasus ***Muhacir*** / 1923–1924 ***Mübadele*** resettlements into Anatolia; the **4-state split of Kurdistan** (Turkey, Iraq, Iran, Syria 1962 *Hasakah* statelessness); 1930–1933 Kazakh ***Asharshylyk*** famine; 1937–1938 Great Terror; and the **May 18, 1944 Crimean Tatar *Sürgünlük*** deportation to Uzbekistan, Kazakhstan, and the Urals.

> **Evidence Grading Standard:** Every source below is honestly graded **`VERIFIED`** (live HTTP 200 API integrated into [`scripts/turkic_iranian_ca_cli.py`](scripts/turkic_iranian_ca_cli.py)) or **`DOCUMENTED`** (confirmed government/login/onsite/offline archive; never claimed as an open API).

---

## Dependencies

- `uv` (to run the 100% stdlib Python 3.10+ CLI [`scripts/turkic_iranian_ca_cli.py`](scripts/turkic_iranian_ca_cli.py), cross-process rate-limited at `1 req/s` via `/tmp/turkic_iranian_ca_ratelimit.lock`).
- Pair with [`genealogy-gps-research`](../genealogy-gps-research/SKILL.md) (GPS proof standards), [`armenian-assyrian-and-caucasus-peoples-genealogy`](../armenian-assyrian-and-caucasus-peoples-genealogy/SKILL.md) (Armenian, Assyrian, Georgian, Azerbaijani & North Caucasus neighbors), [`persian-azerbaijani-caucasus-jewish-genealogy`](../persian-azerbaijani-caucasus-jewish-genealogy/SKILL.md) (Iranian & Mountain Jewish bridges), and [`greek-balkan-and-mediterranean-genealogy`](../greek-balkan-and-mediterranean-genealogy/SKILL.md) (Balkan/Anatolian Exchange overlap).

---

## Quick Start (`uv run`)

```bash
# 1. Resolve historical Ottoman, Persian, Central Asian & Tatar place names + coordinates
uv run scripts/turkic_iranian_ca_cli.py wikidata-turkic-iranian-places \
  --query "Diyarbakir" --limit 5 --output /tmp/wd_diyarbakir.json

uv run scripts/turkic_iranian_ca_cli.py wikidata-turkic-iranian-places \
  --query "Samarkand" --limit 5 --output /tmp/wd_samarkand.json

# 2. Search Internet Archive for Ottoman Salnames, Turkestan Obzory, Qajar & Tatar works
uv run scripts/turkic_iranian_ca_cli.py ia-ottoman-persian-ca \
  --query "Salname" --scope ottoman-salnames --limit 10 --output /tmp/ia_salname.json

uv run scripts/turkic_iranian_ca_cli.py ia-ottoman-persian-ca \
  --query "Samarkand" --scope turkestan-obzory --limit 10 --output /tmp/ia_turkestan.json

# 3. Search Europeana v2 for Ottoman, Kurdish, Persian, Afghan, Central Asian & Tatar records
uv run scripts/turkic_iranian_ca_cli.py europeana-ottoman-ca \
  --query "Bakhchisarai" --group tatar-crimean --limit 10 --output /tmp/eu_crimea.json

# 4. Search US NARA Catalog v3 for consular, diplomatic & immigration files
uv run scripts/turkic_iranian_ca_cli.py nara-turkic-iranian \
  --query "Smyrna" --scope ottoman-consular --limit 10 --output /tmp/nara_smyrna.json

# 5. Exact deterministic 4-calendar conversion (Rumi, Shamsi, Qamari, Julian, Gregorian)
uv run scripts/turkic_iranian_ca_cli.py convert-four-calendars \
  --from rumi --date 1320-03-01 --output /tmp/cal_rumi_1320.json

uv run scripts/turkic_iranian_ca_cli.py convert-four-calendars \
  --from rumi --date 1338-03-01 --output /tmp/cal_rumi_1338.json

uv run scripts/turkic_iranian_ca_cli.py convert-four-calendars \
  --from shamsi --date 1357-11-22 --output /tmp/cal_shamsi_1357.json

uv run scripts/turkic_iranian_ca_cli.py convert-four-calendars \
  --from qamari --date 1314-01-01 --output /tmp/cal_qamari_1314.json

# 6. Decode 1934/1925 surname laws, Kurdish/Afghan tribes & Central Asian/Tatar lineages
uv run scripts/turkic_iranian_ca_cli.py decode-naming-systems \
  --name "Demiroğlu" --group turkish --output /tmp/name_turkish.json

uv run scripts/turkic_iranian_ca_cli.py decode-naming-systems \
  --name "Shirazi" --group persian-iranian --output /tmp/name_persian.json

uv run scripts/turkic_iranian_ca_cli.py decode-naming-systems \
  --name "Barakzai" --group afghan --output /tmp/name_afghan.json

# 7. Get full VERIFIED vs DOCUMENTED escalation playbooks across all 6 groups
uv run scripts/turkic_iranian_ca_cli.py route-group \
  --group turkish-ottoman-muhacir --year 1912 --output /tmp/route_turkish.json

uv run scripts/turkic_iranian_ca_cli.py route-group \
  --group crimean-volga-tatar-uyghur --year 1944 --output /tmp/route_tatar.json
```

---

## Verified vs Documented Source Status Matrix

| Source / Archive | Status | Coverage & Access Reality |
| --- | --- | --- |
| **Wikidata MediaWiki Action API** (`wbsearchentities` + `wbgetentities`) | `VERIFIED` (`wikidata-turkic-iranian-places`) | Resolves historical & modern town renames across `tr`, `ota`, `ku`, `fa`, `ps`, `uz`, `kk`, `ky`, `tk`, `tg`, `tt`, `crh`, `ru`, `en` (*Smyrna/İzmir*, *Trebizond/Trabzon*, *Diyarbakır/Amid*, *Verny/Almaty*, *Pishpek/Frunze/Bishkek*, *Askhabad/Poltoratsk/Ashgabat*) + `P625` coordinates. |
| **Internet Archive** (`archive.org/advancedsearch.php`) | `VERIFIED` (`ia-ottoman-persian-ca`) | Ottoman *Salnames* (1847–1918), Persian Qajar/Pahlavi chronicles, *Turkestanskiy sbornik* & Tsarist *Obzory*, Crimean/Volga Tatar histories, *Parsi Prakash* / Zoroastrian texts & *Hayat-i Afghani*. |
| **Europeana Search API v2** (`api.europeana.eu/record/v2/search.json`) | `VERIFIED` (`europeana-ottoman-ca`) | European library, museum, manuscript & photo records across Ottoman, Anatolian, Persian, Kurdish, Afghan, Central Asian & Tatar collections. |
| **US National Archives Catalog v3** (`catalog.archives.gov/proxy/v3/records/search`) | `VERIFIED` (`nara-turkic-iranian`) | RG 59 State Dept consular files (*Constantinople, Smyrna, Trebizond, Tehran, Tabriz, Kabul*), RG 85 INS manifests & naturalizations, plus OSS/diplomatic files on Central Asia & Kurdistan. |
| **Turkey *e-Devlet* (*Alt-Üst Soy Bilgisi*)** (`turkiye.gov.tr`) | `DOCUMENTED` | Official Turkish citizen / *Mavi Kart* portal returning multi-generation pedigrees back to the **1830s–1880s** from Ottoman *Nüfus* ledgers (shows pre-1934 *lakap*, *kaza*, *mahalle/köy* & *Muhacir* annotations). |
| **Ottoman State Archives — BOA (*Devlet Arşivleri*, Istanbul)** | `DOCUMENTED` | 1830s–1914 *Nüfus Defterleri*, 1840–1845 *Temettuat Defterleri*, *Muhacirin Komisyonu* refugee ledgers (1860–1924), and 1923–1924 *Mübadele* property-liquidation files (*Tasfiye Talepnameleri*). |
| **Iran *Sabt-e Ahval* & *Shenasnameh* / *Women's Worlds in Qajar Iran*** | `DOCUMENTED` | Mandatory Iranian civil registration from 1925 (*1304 SH*) onward; *Shenasnameh* booklets trace father/grandfather & Shamsi birth dates; Harvard's `qajarwomen.org` holds Qajar marriage contracts (*aqdnameh*) & wills. |
| **Zoroastrian/Parsi & Bahá'í Archives** | `DOCUMENTED` | Yazd/Kerman *Anjoman* rolls bridged to Bombay/Mumbai *Parsi Punchayet* & *Parsi Prakash* (`Irani` vs `Parsi` surnames); Bahá'í World Centre Archives (Haifa) & national resettlement records. |
| **Kurdish 4-State & Iraq 1957 Census / UK TNA `CO 730` / Syria 1962** | `DOCUMENTED` | Iraq's **1957 General Census (*Sijil 1957*)** is the gold-standard civil anchor for Iraqi Kurdistan; UK TNA & India Office (`IOR`) hold pre-1932 tribal lists; Syria's 1962 Hasakah Census lists *Ajanib*/*Maktoumeen* Kurdish families; Yazidi lineages follow endogamous *Mir/Sheikh/Pir/Murid* castes. |
| **Afghan *Tazkira* & British India Office `IOR/L/PS`** | `DOCUMENTED` | Paper/e-*Tazkira* IDs (`walad-e` father + grandfather + district); British Library `IOR/L/PS` Political & Secret files and NWFP Gazetteers preserve 19th-century Pashtun *Shajara* & Hazara/Tajik district surveys. |
| **Russian/Soviet Central Asian State Archives, *OpenList* & *Pamyat Naroda*** | `DOCUMENTED` | Central State Archives of Kazakhstan, Uzbekistan, Kyrgyzstan, Tajikistan & Turkmenistan (1867–1917 *Podvornye spiski* & settler lists), WWII *Pamyat Naroda*, and Stalinist repression/1944 *Sürgünlük* rosters (*OpenList* / MVD). |
| **Kazakh *Shezhire* & Kyrgyz *Sanzyra* Portals** | `DOCUMENTED` | Oral & published patrilineal clan trees: Kazakh 7-generation ***Zheti Ata*** & 3 ***Zhuz*** (*Uly, Orta, Kishi* + *Töre/Kozha*); Kyrgyz ***Ong Kanat, Sol Kanat, Ichkilik***. |
| **Orenburg Mohammedan Spiritual Assembly (*OMDS*) *Metricheskie Knigi*** | `DOCUMENTED` | Surviving **1828–1917 Arabic-script Islamic birth, marriage, divorce & death registers** for Volga/Ural Tatars & Bashkirs in Kazan (National Archive of Tatarstan), Ufa, and Orenburg, plus Taurida (Simferopol) Crimean registers. |

---

## Four-Calendar Rules (`convert-four-calendars`)

1. **Ottoman *Rumi* Fiscal/Civil Calendar (1840–1925):**
   - **Rule:** `Rumi year + 584 = Gregorian year` (for March–December; pre-1917 January/February belong to fiscal year `Gregorian - 585`).
   - **1917 Reform Split:**
     - Until **15 Şubat 1332** (`1332-02-15` Rumi = `1917-02-15` Julian = `1917-02-28` Gregorian): **Julian day-alignment** (e.g., `1320-03-01` Rumi == `1904-03-14` Gregorian).
     - Days **16–28 Şubat 1332** were **skipped** by Ottoman law.
     - From **1 Mart 1333** (`1333-03-01` Rumi == `1917-03-01` Gregorian): **Gregorian day-alignment**. Year `1333` had only 10 months (March–December 1917); starting `1334-01-01` (`1918-01-01`), the Rumi year began on Jan 1 (e.g., `1338-03-01` Rumi == `1922-03-01` Gregorian) until Turkey adopted the Gregorian calendar on Jan 1, 1926.
   - **Handwritten Month-Order Trap:** Pre-1918 Ottoman *nüfus* ledgers often write month numbers in **fiscal order** (`1` = *Mart* / March, `11` = *Kânunusani* / January, `12` = *Şubat* / February), whereas `YYYY-MM-DD` ISO dates use `03` = *Mart*, `01` = *Kânunusani*, `02` = *Şubat*.
2. **Iranian Solar Hijri (*Shamsi* / Jalali):** Official in Iran since March 1925 (`1304 SH`); starts on Nowruz (~March 20–21). Example: `1357-11-22` Shamsi == `1979-02-11` Gregorian; `1319-01-24` Shamsi == `1940-04-13` Gregorian.
3. **Islamic Lunar Hijri (*Qamari*):** 354/355-day lunar year drifting ~11 days/year against the solar year. Example: `1314-01-01` Qamari == `1896-06-12` Gregorian (tabular; local moon-sighting records can differ by ±1–2 days).
4. **Julian Old Style:** Used in Russian Empire Central Asian, Volga Tatar & Crimean registers until Jan 31 / Feb 14, 1918 (`+12` days in the 19th century, `+13` days in the 20th century).

---

## Mandatory Surname & Patronymic Firewalls (`decode-naming-systems`)

- **Turkey 1934 *Soyadı Kanunu* Firewall:** Never search a pre-1934 Turkish Ottoman record by a modern Republican surname. Convert back to **Given Name + Father's Name + *Lakap* (nickname/trade/`-oğlu`) + Village/*Mahalle***.
- **Iran 1925 *Sajl-e Ahval* Split-Brother Firewall:** Brothers routinely chose unrelated surnames in 1925. Always verify linkage via father's given name on the *Shenasnameh* and expand `-i`, `-ian`, `-zadeh`, `-pour`, `-nezhad`, and city *nisbas*.
- **Kurdish 4-State & *Ashirat* Firewall:** Track the same family across Turkish 1934 surnames + Turkified village renames, Iraqi 1957 Arabic tribal registers, Iranian Persian suffixes, and Syrian 1962 *Hasakah* stateless registries; respect Yazidi *Mir/Sheikh/Pir/Murid* endogamy.
- **Afghan *Tazkira* & *Pashtun Shajara* Firewall:** Treat `-zai`/`-khel` as broad tribal confederations, not unique family surnames; link individuals via 3-generation `walad-e` chains and exact district (*wuluswali*) + village.
- **Central Asian & Tatar Firewall:** Strip Soviet `-ov`/`-ev` suffixes to recover the grandfather's given name; bridge into Kazakh *Shezhire* (*Zheti Ata* / 3 *Zhuz*) or Kyrgyz *Sanzyra*, and for Volga/Crimean Tatars escalate directly to **OMDS/Taurida 1828–1917 Islamic *Metricheskie knigi*** and **1944 *Sürgünlük*** deportation rosters.
