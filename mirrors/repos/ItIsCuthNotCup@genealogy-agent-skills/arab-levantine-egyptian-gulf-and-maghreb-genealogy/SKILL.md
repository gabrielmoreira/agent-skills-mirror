---
name: arab-levantine-egyptian-gulf-and-maghreb-genealogy
description: >-
  Evidence-first genealogy and diaspora-bridge protocol for Arab, Levantine
  (Lebanon, Syria, Palestine, Jordan), Egyptian (Muslim & Coptic Orthodox),
  Iraqi, Yemeni/Gulf/Omani, Maghrebi (Algeria, Morocco, Tunisia, Libya — Arab
  & Amazigh), and Druze/Maronite/Eastern Christian lineages. Bundles a 100%
  stdlib Python 3.10+ CLI querying live HTTP-200 APIs — NARA Catalog v3
  (Mahjar immigration, naturalization & Beirut/Jerusalem/Cairo/Aden consular
  records), Europeana v2 (French Maghreb, Ottoman Levant & Egyptian holdings),
  Internet Archive (Syrian-American/Al-Hoda directories, Egypt/Sudan/Aden/Gulf
  gazetteers, Ottoman Salnames & Maghreb annals), and Wikidata MediaWiki API
  (multilingual ar/fr/tr/ber/zgh/en place resolution + P625 coordinates) — plus
  exact Islamic Hijri (Qamari) <-> Gregorian <-> Julian <-> Coptic (13-month AM)
  <-> Ottoman Rumi calendar conversion, Arabic Nasab patronymic chain & Mahjar
  surname-shift decoding, and 7 regional archive playbooks.
---

# Arab, Levantine, Egyptian, Gulf & Maghreb Genealogy

## Overview & How MENA Records Fracture Across Empires & Confessions

Tracing families across the **Levant (Lebanon, Syria, Palestine, Jordan), Egypt, Iraq, Yemen/the Arabian Gulf, and the Maghreb (Algeria, Morocco, Tunisia, Libya)** requires navigating **four overlapping administrative layers**:

1. **Ottoman & Khedivial Personal-Status / Household Registers (1516–1918):**
   - **Ottoman *Nüfus Defterleri* & *Salnames*:** Household censuses arranged by *vilayet*, *sanjak*, *kaza*, *mahalle*/village, and *millet* (confessional community), dated in **Islamic Hijri (*Qamari*)** or **Ottoman *Rumi*** years.
   - **Khedivial Egypt (*Dar al-Watha'iq*):** Individual-level 1848, 1868, and 1882 national censuses plus Sharia *sijills* and military/pension rolls.
2. **Ecclesiastical & Confessional Registries (Christian & Druze Communities):**
   - **Egypt Coptic Orthodox:** Parish baptism, marriage (*iklil*), and burial ledgers dated in the **13-month Coptic *Anno Martyrum* (AM) calendar** (Epoch 1 Tout 1 AM = 29 August 284 CE Julian).
   - **Levant & Iraq Eastern Christians (Maronite, Melkite Greek Catholic, Antiochian Greek Orthodox, Syriac, Chaldean):** Parish books in **Arabic**, **Latin**, or ***Karshuni*** (Arabic written in Syriac script), often bridging directly to US/Latin American *Mahjar* diaspora parishes.
   - **Druze Community:** Endogamous clan (*Bayt* / *A'ila*) lineages documented in *Mashyakhat al-Aql* / Druze personal-status courts, 1932 Lebanese *Sijill*, and mountain village genealogies.
3. **French, British & Italian Colonial Records (1830–1967):**
   - **Algeria (ANOM 1830–1962):** French *état civil* alongside the **1882 *Loi sur l'état civil indigène***, which imposed fixed French-spelled surnames—sometimes splitting brothers into completely different surnames.
   - **Tunisia & Morocco:** Beylical *Medjba* tax rolls (1856+), *adoul* notarial deeds (*rusum*), Sharia *qadi* records, and French/Spanish Protectorate civil acts (plus Amazigh *Aït* tribal genealogies).
   - **British Aden, Gulf & Palestine/Iraq (`IOR/R/15`, `IOR/R/20`, `qdl.qa`, TNA):** Persian Gulf Residency & Aden correspondence, dhow/seafarer pouches, passport registers, and manumission certificates.
4. **The Global *Mahjar* Diaspora (1880–1950+):**
   - Massive waves from Mount Lebanon, Syria, Palestine, Egypt, and Yemen settled in **New York ("Little Syria"), Boston, Detroit/Dearborn, Lackawanna, São Paulo, Buenos Aires, Veracruz, and Sydney**, where Arabic patronymic chains (`ism + ibn + father + laqab`) froze into Western surnames (`Joseph Hanna`, `José Curi`, `Jorge Mansur`).

> **Evidence Grading Standard:** Every source below is explicitly labeled **`VERIFIED`** (live HTTP 200 API integrated in [`scripts/arab_mena_cli.py`](scripts/arab_mena_cli.py)) or **`DOCUMENTED`** (confirmed institutional, portal-protected, offline, or descendant-restricted archive; never fabricated as an open JSON endpoint).

---

## Dependencies

- `uv` (executes the 100% stdlib Python 3.10+ CLI [`scripts/arab_mena_cli.py`](scripts/arab_mena_cli.py), cross-process rate-limited at `1 req/s` via `/tmp/arab_mena_ratelimit.lock`).
- Pair with [`genealogy-gps-research`](../genealogy-gps-research/SKILL.md) (GPS proof standards), [`immigrant-name-change-forensics`](../immigrant-name-change-forensics/SKILL.md) (US C-Files, AR-2, ship manifests), [`migration-ship-manifests-and-border-crossings`](../migration-ship-manifests-and-border-crossings/SKILL.md), [`armenian-assyrian-and-caucasus-peoples-genealogy`](../armenian-assyrian-and-caucasus-peoples-genealogy/SKILL.md) (Assyrian/Syriac/Chaldean & Levant 1915 overlaps), and [`sephardic-maghrebi-mizrahi-jewish-genealogy`](../sephardic-maghrebi-mizrahi-jewish-genealogy/SKILL.md) (North African & Mizrahi Jewish communities).

---

## Quick Start (`uv run`)

```bash
# 1. Search NARA Catalog v3 for Mahjar immigration, naturalization & consular records
uv run scripts/arab_mena_cli.py nara-mahjar \
  --query "Beirut consulate" --scope consular-levant-egypt --limit 10 --output /tmp/nara_beirut.json

uv run scripts/arab_mena_cli.py nara-mahjar \
  --query "Syrian immigration" --scope immigration-naturalization --limit 10 --output /tmp/nara_syrian.json

# 2. Search Europeana v2 for Maghreb, Ottoman Levant & Egyptian archival holdings
uv run scripts/arab_mena_cli.py europeana-mena \
  --query "Alger" --region maghreb --limit 10 --output /tmp/eu_maghreb.json

# 3. Search Internet Archive for Mahjar/Al-Hoda directories, Salnames & Gulf/Egypt gazetteers
uv run scripts/arab_mena_cli.py ia-arab-mena \
  --query "Syrian directory" --scope mahjar-al-hoda --limit 10 --output /tmp/ia_mahjar.json

# 4. Resolve historical & multilingual MENA place names + P625 coordinates (Wikidata API)
uv run scripts/arab_mena_cli.py wikidata-mena-places \
  --query "Beirut" --limit 5 --output /tmp/wd_beirut.json

uv run scripts/arab_mena_cli.py wikidata-mena-places \
  --query "Alexandria" --mena-only --limit 5 --output /tmp/wd_alexandria.json

# 5. Deterministic Hijri (Qamari) <-> Gregorian <-> Julian <-> Coptic AM <-> Ottoman Rumi conversion
uv run scripts/arab_mena_cli.py hijri-date-convert \
  --date 1314-01-01 --from hijri --output /tmp/conv_1314.json

uv run scripts/arab_mena_cli.py hijri-date-convert \
  --date 1630-01-01 --from coptic --output /tmp/conv_coptic.json

# 6. Arabic Nasab patronymic chain & Mahjar surname-shift decoder
uv run scripts/arab_mena_cli.py decode-arab-names \
  --name "Yusuf ibn Hanna Al-Khoury" --region levant --output /tmp/name_khoury.json

uv run scripts/arab_mena_cli.py decode-arab-names \
  --name "Bouazizi" --region maghreb --output /tmp/name_bouazizi.json

uv run scripts/arab_mena_cli.py decode-arab-names \
  --name "Girgis Mikhail" --region egypt --output /tmp/name_girgis.json

# 7. Deep VERIFIED vs DOCUMENTED regional archival playbooks (7 communities)
uv run scripts/arab_mena_cli.py route-mena-region \
  --region lebanon-syria-levant --year 1912 --output /tmp/route_levant.json

uv run scripts/arab_mena_cli.py route-mena-region \
  --region egypt-muslim-coptic --year 1898 --output /tmp/route_egypt.json
```

---

## Verified vs Documented Source Status Matrix

| Source / Archive | Status | Coverage & Access Reality |
| --- | --- | --- |
| **US National Archives Catalog v3** (`catalog.archives.gov/proxy/v3/records/search`) | `VERIFIED` (`nara-mahjar`) | RG 85 INS manifests & naturalizations; RG 59/84 consular dispatches (Beirut, Damascus, Aleppo, Jerusalem, Cairo, Alexandria, Aden, Tangier). Use clean keywords to avoid WAF rejections. |
| **Europeana Search API v2** (`api.europeana.eu/record/v2/search.json`) | `VERIFIED` (`europeana-mena`) | French Maghreb (Algeria, Tunisia, Morocco), Ottoman Levant, and Egyptian colonial photographs, maps, and archival holdings across European libraries. |
| **Internet Archive** (`archive.org/advancedsearch.php`) | `VERIFIED` (`ia-arab-mena`) | *Syrian-American* / *Al-Hoda* diaspora directories, Ottoman provincial *Salnames*, British Egypt/Sudan almanacs, Lorimer's *Gazetteer of the Persian Gulf, Oman and Central Arabia*, and French Maghreb *Annuaires*. |
| **Wikidata MediaWiki Action API** (`wbsearchentities` + `wbgetentities`) | `VERIFIED` (`wikidata-mena-places`) | Multilingual resolution (`ar`, `fr`, `tr`, `ber`, `zgh`, `arz`, `ary`, `apc`, `en`), administrative hierarchy (`P131`), sovereignty (`P17`), and coordinates (`P625`). |
| **FamilySearch Catalog `4496121` (Ottoman *Nüfus* of Palestine, 1876–1917)** | `DOCUMENTED` | Digitized Ottoman household registers from Israel State Archives covering Jerusalem, Jaffa, Gaza, Hebron, Nablus, Acre, Nazareth & Safed (Arabic/Ottoman Turkish script, dated in Hijri & Rumi; FamilySearch sign-in/affiliated access). |
| **UNRWA Refugee Family Files (~30M+ digitized records)** | `DOCUMENTED` | Multi-generational 1948 Palestinian family-composition cards, Ex-Codes & origin villages across Jordan, Lebanon, Syria, West Bank & Gaza (strictly restricted to registered descendants/UNRWA channels). |
| **French ANOM Algeria (`anom.archivesnationales.culture.gouv.fr`)** | `DOCUMENTED` | 1830–1962 French Algeria *état civil* (European, Muslim & Jewish acts digitized up to ~1904; post-1904 in Algerian APC communes/Nantes) + **1882 *état civil indigène*** surname *Registres Matrices*. |
| **Egypt *Dar al-Watha'iq al-Qawmiyya* (1848, 1868 & 1882 Censuses)** | `DOCUMENTED` | Individual-level 19th-century Egyptian household census ledgers (*Ta'dad al-Nufus*), Sharia court *sijills*, and pension files (Cairo onsite/researcher permit). |
| **Ottoman Archives (BOA Istanbul)** | `DOCUMENTED` | Imperial 1830s–1914 *Nüfus Defterleri*, *Tapu Tahrir*, and provincial registers for Syria, Lebanon, Iraq, Hijaz, and Libya (onsite/researcher or Turkish *e-Devlet* for citizens). |
| **UK TNA & British Library `IOR/R/15` (Gulf) / `IOR/R/20` (Aden) & `qdl.qa`** | `DOCUMENTED` | Qatar Digital Library (`qdl.qa`) hosts huge digitized Gulf/Arabia records from `IOR/R/15` (passport registers, pearl merchants, manumissions, ruling trees), but blocks non-browser CLI access (`HTTP 403`) — inspect interactively via browser. |
| **CEMLA (Argentina) & Museu da Imigração (São Paulo, Brazil)** | `DOCUMENTED` | Core South American *Mahjar* landing books (note: CEMLA enforces interactive CAPTCHA; São Paulo Hospedaria index searches pre-1920 Syrian/Lebanese arrivals often indexed as `"Turco"` / `"Sírio"`). |
| **Eastern Christian, Coptic & Druze Registries** | `DOCUMENTED` | Coptic Orthodox Patriarchate/diocesan books (dated in **Coptic AM**), Maronite *Bkerke*/village *Karshuni* registers, Melkite (*Ain Traz*), Antiochian Orthodox, Iraqi Chaldean/Syriac books, and Druze *Mashyakhat al-Aql* genealogies. |

---

## Calendar Forensics (`hijri-date-convert`)

Genealogical dates across MENA require handling **three non-Gregorian calendars** simultaneously:

1. **Islamic Lunar Hijri (*Qamari*):** 12 lunar months (~354.37 days/year; 11 days shorter than Gregorian). `hijri-date-convert` implements the exact **Fatimid/Misri Civil Tabular** 30-year cycle (`1314-01-01 AH == 1896-06-12` Gregorian; `1448-01-01 AH == 2026-06-16` Gregorian). **Always allow ±1–2 days** for local crescent-moon (*hilal*) sighting in historical Sharia and *Nüfus* entries.
2. **Coptic Calendar (*Anno Martyrum* / AM):** Used on Egyptian Coptic Orthodox baptism, marriage (*iklil*), and burial registers. Has **13 months** (`Tout` through `Mesra` = 30 days each + `Pi Kogi Enavot`/`El-Nesi` = 5 or 6 epagomenal days), anchored at **1 Tout 1 AM = 29 August 284 CE (Julian)** (~284 years behind Gregorian).
3. **Ottoman *Rumi* (*Maliye*) Calendar:** Used on Ottoman *Nüfus* and fiscal/state registers from 1840–1925. Solar Julian-based with year starting **1 Mart** (March 1 Julian; `Rumi = Julian − 584` for Mar–Dec, `− 585` for Jan–Feb), until **1 Mart 1333 Rumi = 1 March 1917 Gregorian**, when the Empire switched to Gregorian dates (skipping 13 days).

---

## Arabic *Nasab*, Amazigh/Coptic Stems & *Mahjar* Surname Shifts (`decode-arab-names`)

1. **The Classic Four-Part Arabic Name:**
   - **Ism** (personal given name: *Yusuf*, *Muhammad*, *Girgis*) + **Nasab** (`ibn`/`bin`/`ben` = son of, `bint` = daughter of) + **Kunya** (`Abu`/`Abi`/`Bou-` = father/possessor of; `Umm` = mother of) + **Laqab / Nisba** (trade/clan nickname or origin adjective ending in `-i`, e.g., *Al-Khoury*, *Al-Haddad*, *Al-Masri*).
2. **The *Mahjar* Patronymic-to-Surname Shift:**
   - Rural immigrants entering the Americas and Australia rarely arrived with fixed hereditary surnames. Clerks routinely froze the **father's given name** (the *nasab*) or changed transliteration by destination language:
     - `Yusuf ibn Hanna Al-Khoury` → **`Joseph Hanna`** (Brooklyn/Boston), **`José Curi` / `Cury`** (São Paulo/Buenos Aires), or **`George Corey`** (Detroit).
     - `Mansour ibn Yusuf Haddad` → **`Jorge Mansur`** (Argentina) or **`Mansour Joseph`** (Massachusetts).
3. **Maghrebi, Coptic & Compound Traps:**
   - **Amazigh (`Aït` / `Ath`) & Maghrebi (`Bou-` / `Ben` / `Ould`):** `Aït` denotes tribal/village clan confederations (Kabylia, Rif, Atlas); `Ould` is Hassaniya/Western Maghrebi "son of"; `Bou-` fuses with stems (*Bouazizi*).
   - **French Orthography vs. English/Spanish:** French North Africa & Mandate Lebanon/Syria write `ou` (`Mansour`), `ch` (`Bechara`), `dj` (`Djelloul`), and `gu` before `e/i` (**Coptic `Girgis` → `Guirguis`**).
   - **Theophoric `Abd al-` Splits:** Never split `Abd al-Rahman` / `Abdel-Nour` / `Abdallah` into separate first/last names without re-checking unsplit and `Abdo`/`Abed` truncations.
   - **Two-Root Collisions:** Latin `Assad` collapses both **As'ad** (أسعد, "more fortunate") and **Asad** (أسد, "lion"); `Nassar` (نصار) collapses near `Nasr`/`Nasser` (نصر).

---

## Anti-Myth & Living-Privacy Firewalls

1. **Pre-1920 `"Turkey in Asia"` / `"Syria"` / `"Turco"` Manifest Firewall:** Before 1920–1924, US, Canadian, Brazilian, and Argentine ship manifests routinely recorded Lebanese, Syrian, Palestinian, Jordanian, and Iraqi emigrants as `"Turkey in Asia"`, `"Turkey"`, `"Syria"`, or `"Turco"`. Never read those labels as ethnic Turkish ancestry; always check the **"Last Permanent Residence"** and **"Nearest Relative in Home Country"** village columns.
2. **1882 Algerian *État Civil Indigène* Surname Trap:** French colonial registrars assigned fixed surnames in Algeria starting in 1882—frequently giving full brothers completely unrelated surnames. Always trace back to the *Registre Matrice* and pre-1882 Arabic patronymics (`X ben Y ben Z`).
3. **Coptic vs. Hijri Year Trap:** A year like `1630` in an Egyptian church ledger is **1630 AM (1913–1914 CE)**, not 1630 CE and not Hijri! Conversely, `1314` in a Muslim Egyptian or Ottoman *Nüfus* register is **1314 AH (1896–1897 CE)** or **1314 Rumi (1898–1899 CE)**. Always confirm which calendar the header uses.
4. **Strict Living-Privacy & Conflict-Safety Guardrail:** Never publish or scrape personal civil records, UNRWA family files, post-1904 Algerian *état civil*, or post-1926 Middle Eastern civil registry extracts of living individuals or recent refugees without explicit descendant authorization.
