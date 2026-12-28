---
name: japanese-okinawan-and-korean-genealogy
description: >-
  Evidence-first genealogy and family-reunification workflow for Japanese,
  Okinawan (Uchinanchu / Ryukyuan), and Korean lineages (including Nikkei in
  Hawaii, US Mainland, Canada, Peru & Brazil; Korean overseas adoptees & war
  separated families; Koryo-saram Soviet Koreans; and Zainichi Koreans in
  Japan). Bundles a 100% stdlib Python 3.10+ CLI querying live HTTP-200 APIs —
  NARA Catalog v3 (RG 210 WRA Japanese-American Internment Form WRA-26 &
  Honolulu/Seattle/SF manifests), Internet Archive (Issei/Nisei/Nikkei,
  Okinawan-Hawaiian, Peruvian/Brazilian Nikkei & Korean-American directories),
  and Wikidata MediaWiki (Honseki & Bon-gwan resolution in ja, ko, ryu,
  Hanja/Kanji & en + P625 coordinates) — plus exact Japanese Imperial (Tenpo
  1830 through Reiwa) and Korean (Dangi, Gwangmu, Yunghee) era conversion,
  Okinawan vs Mainland Japanese surname detection (1945 Battle of Okinawa
  destroyed-Koseki protocol & Muko-yoshi alerts), Korean Bon-gwan / Hangryeol /
  Jokbo-forgery analysis, and deep playbooks across all 7 lineages including
  South Korea's July 19, 2025 NCRC unified adoption archive transfer.
---

# Japanese, Okinawan (*Uchinanchu*) & Korean Genealogy

## Overview & Core Anchors

Researching **Japanese, Okinawan (*Uchinanchu*), and Korean** families hinges on **registered legal domicile or ancestral clan seat** rather than surname-only searching:

1. **Mainland Japanese (*Naichi*):** Everything turns on the exact ***Honseki*** (本籍 — legal registered domicile: *ken* prefecture / *gun* county / *mura* village / *aza* hamlet) + Kanji name to access the ***Koseki*** / ***Joseki*** (household/closed family register, 1872/1886–present) and, before 1886, the family Buddhist temple's ***Kakocho*** (過去帳 — death register).
2. **Okinawan (*Uchinanchu* / Ryukyuan):** ~80–90% of pre-1945 Okinawan municipal *koseki* registers were destroyed in the **April–June 1945 Battle of Okinawa**. Researchers must pivot to pre-war Hawaii/Peru/Brazil *Nikkei* manifests, **US RG 210 Form WRA-26**, **JICA** emigration/passport rolls, ***Monchū*** (門中) patrilineal clan books (*Kafu*), and 1945–1946 postwar reconstructed *Kari-koseki*.
3. **Korean (Peninsula, Overseas Adoptees, *Koryo-saram*, *Zainichi*):** Because over half of Koreans share *Kim, Lee/Yi, Park, Choi, Jung*, a surname alone is non-identifying without the exact ***Bon-gwan*** (본관 / 本貫 — ancestral clan seat, e.g., *Gimhae Kim* vs. *Gyeongju Kim* vs. *Andong Kim*) + Hanja + sub-branch (*Pa* / 파), grounded in **1909 *Minjeokbu* / *Jejeok Deungbon*** rather than forged late-Joseon *Jokbo*!

> **Evidence Grading Standard:** Every source below is explicitly graded **`VERIFIED`** (live HTTP 200 API integrated into `scripts/japanese_korean_cli.py`) or **`DOCUMENTED`** (confirmed institutional, privacy-gated, interactive-browser, or offline archive; never fabricated as an open API).

---

## Dependencies

- `uv` (to run the 100% stdlib Python 3.10+ CLI [`scripts/japanese_korean_cli.py`](scripts/japanese_korean_cli.py), cross-process rate-limited at `1 req/s` via `/tmp/japanese_korean_ratelimit.lock`).
- Pair with `genealogy-gps-research` (proof standards), `family-reunification-and-tracing-bridge` (ICRC / humanitarian tracing), `east-and-southeast-asian-genealogy` (broader East/SE Asia), and `immigrant-name-change-forensics` (US manifests, naturalizations, AR-2).

---

## Quick Start (`uv run`)

```bash
# 1. Search NARA Catalog v3 RG 210 WRA Japanese-American Internment (1942-1946) & Honolulu/Seattle/SF manifests
uv run scripts/japanese_korean_cli.py nara-wra-internment \
  --query "Manzanar" --camp manzanar --limit 10 --output /tmp/nara_wra.json

uv run scripts/japanese_korean_cli.py nara-wra-internment \
  --query "Honolulu" --scope manifests-honolulu-seattle-sf --limit 10 --output /tmp/nara_honolulu.json

# 2. Search Internet Archive for Nikkei, Okinawan-Hawaiian, Peruvian/Brazilian Nikkei & Korean diaspora texts
uv run scripts/japanese_korean_cli.py ia-jp-kr-diaspora \
  --query "Okinawa" --scope okinawan-hawaiian --limit 10 --output /tmp/ia_okinawa.json

# 3. Resolve Japanese Honseki prefectures/han & Korean Bon-gwan clan seats (ja, ko, ryu, Hanja/Kanji, en + P625)
uv run scripts/japanese_korean_cli.py wikidata-jp-kr-places \
  --query "Gimhae" --limit 5 --output /tmp/wd_gimhae.json

uv run scripts/japanese_korean_cli.py wikidata-jp-kr-places \
  --query "Okinawa" --limit 5 --output /tmp/wd_okinawa.json

# 4. Convert Japanese Imperial Eras (Tenpo 1830 through Reiwa) & Korean Eras (Dangi, Gwangmu, Yunghee)
uv run scripts/japanese_korean_cli.py convert-jp-kr-era \
  --era showa --year 17 --output /tmp/era_showa17.json

uv run scripts/japanese_korean_cli.py convert-jp-kr-era \
  --era dangi --year 4278 --output /tmp/era_dangi4278.json

# 5. Analyze Okinawan vs Mainland Japanese surnames (1945 Koseki loss & Muko-yoshi) & Korean Bon-gwan / Jokbo traps
uv run scripts/japanese_korean_cli.py analyze-jp-okinawan-kr-name \
  --surname "Shimabukuro" --group okinawan --output /tmp/name_shimabukuro.json

uv run scripts/japanese_korean_cli.py analyze-jp-okinawan-kr-name \
  --surname "Rhee" --group korean --given-name "Seung-man" --output /tmp/name_rhee.json

# 6. Get complete archival escalation playbooks across all 7 lineages
uv run scripts/japanese_korean_cli.py route-lineage \
  --lineage okinawan-ryukyuan --year 1945 --output /tmp/route_okinawa.json

uv run scripts/japanese_korean_cli.py route-lineage \
  --lineage korean-adoptee-ncrc-separated --output /tmp/route_adoptee.json

uv run scripts/japanese_korean_cli.py route-lineage \
  --lineage koryo-saram-soviet-korean --year 1937 --output /tmp/route_koryo.json
```

---

## Verified vs Documented Source Status Matrix

| Source / Archive | Status | Coverage & Access Reality |
| --- | --- | --- |
| **US National Archives Catalog v3 (RG 210 WRA & RG 85 INS)** (`catalog.archives.gov/proxy/v3/records/search`) | `VERIFIED` (`nara-wra-internment`) | Live HTTP 200 API for RG 210 War Relocation Authority (1942–1946) across all 10 camps (Manzanar, Tule Lake, Heart Mountain, Poston, Rohwer, Gila River, Minidoka, Topaz, Jerome, Amache), Form WRA-26 Evacuee Case Files, and RG 85 Honolulu/Seattle/SF manifests. |
| **Internet Archive** (`archive.org/advancedsearch.php`) | `VERIFIED` (`ia-jp-kr-diaspora`) | Live HTTP 200 API for WRA camp newspapers/reports, *Issei/Nisei/Nikkei* directories, Okinawan-Hawaiian plantation publications, Peruvian/Brazilian *Nikkei* works, and Korean-American historical texts. |
| **Wikidata MediaWiki Action API** (`wbsearchentities` + `wbgetentities`) | `VERIFIED` (`wikidata-jp-kr-places`) | Live HTTP 200 API resolving Japanese *Honseki* prefectures/historic *han*/municipalities and Korean *Bon-gwan* seats across `ja`, `ko`, `ryu`, `zh-hant`, and `en` + `P625` coordinates & `P131` hierarchies. |
| **Densho Digital Repository & Koseki Service** (`ddr.densho.org`, `densho.org/koseki/`) | `DOCUMENTED` | Essential Japanese-American WWII oral histories, camp rosters & *Koseki* retrieval guides (`ddr.densho.org` blocks automated HTTP bots with 403; search interactively in browser). |
| **JACAR — Japan Center for Asian Historical Records** (`jacar.go.jp`) | `DOCUMENTED` | Interactive national portal for pre-1945 Japanese diplomatic, passport, military, and colonial records across Japan, Okinawa, Korea, and Sakhalin. |
| **Japan Municipal *Koseki* / *Joseki* / *Kaisei-gen-koseki* Offices** | `DOCUMENTED` | Strict privacy firewall: issued ONLY to direct lineal ascendants/descendants with unbroken certified proof of descent (150-year statutory retention since 2010; 1945 Okinawa & 1923 Kanto/WWII losses limit survival). |
| **South Korea *Jejeok Deungbon* (1909–2007) & *Gajok Gwangye Jeungmyeongseo* (2008+)** | `DOCUMENTED` | Restricted municipal/consular civil registers tracing 4–5 generations back to the **1909 *Minjeokbu*** and 1923 colonial *Joseon Hojeok* (note: 1910–1945 entries use Japanese Taishō/Shōwa eras!). |
| **South Korea NCRC Unified Adoption Archive** (`ncrc.or.kr`, `kadoption.or.kr/en/`) | `DOCUMENTED` | **Major July 19, 2025 Reform:** Private agencies transferred historical adoption files to the public **National Center for the Rights of the Child (NCRC)**; unified portal for Adoption Information Disclosure Petitions & mediated consent outreach. |
| **Korean Red Cross & Ministry of Unification Separated Families** (`unikorea.go.kr`) | `DOCUMENTED` | Official 1950–1953 Korean War separated-family registry, video-letter archive, and DNA/humanitarian tracing interface. |
| **Japan ISA *Gaikokujin Tōrokugenpyō* (Alien Registration, 1947–2012)** | `DOCUMENTED` | Deceased *Zainichi* Korean registration cards held by Japan's Immigration Services Agency; obtainable by kin via disclosure request — records exact Korean *bon-jeok*, Japanese *tsūmei*, arrival date, and photo. |
| **RGIA DV Vladivostok, Kazakhstan/Uzbekistan State Archives & OpenList** | `DOCUMENTED` | 1863–1922 Primorye settlement & Orthodox metrical books; 1937 NKVD Order No. 00593 *Koryo-saram* deportation & MVD rehabilitation files; 1937–1938 Great Terror dossiers. |

---

## The Seven Lineages & Critical Archival Playbooks

### 1. Mainland Japanese (*Naichi*) — *Koseki*, *Joseki* & Pre-1886 *Kakocho* (`--lineage mainland-japanese-koseki`)
- **Statutory Timeline:** Modern *Jinshin Koseki* began in **1872 (Meiji 5)**; surviving municipal registers generally begin with **1886 (Meiji 19)** or **1898 (Meiji 31)** formats. Since 2010, closed *Joseki* and *Kaisei-gen-koseki* carry a **150-year retention period** (extended from 80 years), though records destroyed before 2010 or in WWII/1923 Tokyo earthquakes cannot be recreated.
- **Pre-1886 Bridge:** Locate the family's Buddhist temple (*danna-dera*) for ***Kakocho*** (death registers), gravestone ***kaimyo*** (posthumous Buddhist names), and surviving Edo-period ***Shūmon Ninbetsu Aratamechō*** (1660s–1871 temple censuses).
- **Pre-1875 Commoner Surname Rule:** Before **Meiji 8 (1875) *Myōji Hisshō Gimu-rei***, commoners rarely used official surnames in public records — look for *yagō* (house names) or village identifiers in temple/tax books.

### 2. Okinawan (*Uchinanchu* / Ryukyuan) (`--lineage okinawan-ryukyuan`)
- **1945 Battle of Okinawa Destroyed-*Koseki* Reconstruction Protocol:** Approximately **80–90% of pre-1945 Okinawan municipal *koseki* books were destroyed** during April–June 1945 (especially central/southern Okinawa: Naha, Shuri, Itoman, Ginowan, Chatan; some northern Yanbaru and outer-island books survived).
- **Four-Step Workaround:**
  1. Recover the pre-1945 *Honseki* (*son* / *aza*) from overseas diaspora files FIRST (**NARA RG 210 Form WRA-26**, **Honolulu/Seattle/SF manifests**, Peru/Brazil landing cards).
  2. Query **Okinawa Prefectural Archives** & **JICA Yokohama Overseas Migration Museum** pre-war passport/emigrant ledgers (1899–1939).
  3. Trace ***Monchū*** (門中) patrilineal clan associations, surviving *Kafu* lineage rolls, and ancestral turtle-back tomb (*kamekokobaka*) inscriptions.
  4. Pull the 1945–1946 postwar reconstructed *Kari-koseki* (USCAR era), keeping in mind survivor-affidavit omissions of pre-war emigrants.

### 3. *Nikkei* Diaspora — US Mainland, Hawaii, Canada, Peru & Brazil (`--lineage nikkei-americas-hawaii`)
- **US & Hawaii:** Run `nara-wra-internment` for RG 210 WRA Form 26 Evacuee Case Files across all 10 camps (120,000+ incarcerees) and RG 85 Honolulu/Seattle/SF manifests; pair with **HSPA Hawaii Sugar Planters' Association** archives (`DOCUMENTED`), DOJ Enemy Alien files (Crystal City TX, Santa Fe, Fort Missoula), and interactive **Densho** searches (`DOCUMENTED`).
- **Canada:** 1942 BC coastal expulsion & **Library and Archives Canada RG 117** Custodian of Enemy Property / 1947 Bird Commission claims (`DOCUMENTED`).
- **Brazil & Peru:** 1908 *Kasato Maru* to Brazil (*Arquivo Público do Estado de São Paulo* / *Museu Histórico da Imigração Japonesa* landing family cards) and 1899 *Sakura Maru* to Peru (Callao manifests + **WWII deportation of ~1,800 Peruvian Japanese to Crystal City, TX** in NARA RG 85/389!).

### 4. Korean Peninsula — *Hojeok / Jejeok Deungbon* & *Jokbo* (`--lineage korean-hojeok-jokbo`)
- **Three Documentary Tiers:** (1) **2008–present *Gajok Gwangye Jeungmyeongseo*** (individual-centered after *Hoju* abolition); (2) **1909–2007 *Jejeok Deungbon*** (municipal/consular closed family registers reaching back to the **1909 *Minjeokbu*** and 1923 colonial *Joseon Hojeok*); (3) **17th–19th c. Joseon *Hogu Danja* / *Hojeok Daejang*** (Kyujanggak / Jangseogak).
- ***Hangryeol* (Generation Syllable) & Maternal Retention:** Traditional two-syllable Korean given names share a generational syllable (*hangryeolja*) across brothers and paternal cousins; **Korean women retained their natal surname and *Bon-gwan* after marriage** in *Hojeok* and *Jokbo*.

### 5. Korean Overseas Adoptees & War-Separated Families (`--lineage korean-adoptee-ncrc-separated`)
- **July 19, 2025 NCRC Unified Archive Reform (`DOCUMENTED`):** Effective **July 19, 2025**, South Korea transferred historical domestic and intercountry adoption files from private agencies (*Holt, KSS, ESWS, SWS*) to the public **National Center for the Rights of the Child (NCRC)** (`ncrc.or.kr` / `kadoption.or.kr/en/`). Adoptees file **Adoption Information Disclosure Petitions** through this single government hub, which conducts mediated birth-family consent outreach.
- **Dual-Side Pull:** Always pair NCRC petitions with receiving-country immigration files (**USCIS FOIA / A-File** or **N-560 Certificate of Citizenship**), which often retain unredacted Korean passport numbers, orphanage intake summaries, and court decrees.
- **Korean War Separated Families (1950–1953):** Register/query through the **Korean Red Cross** & **Ministry of Unification (`unikorea.go.kr`)** and the 1983 KBS *Finding Dispersed Families* UNESCO archive.

### 6. *Koryo-saram* (Soviet Koreans) — 1863–1937 Far East & Central Asia (`--lineage koryo-saram-soviet-korean`)
- **1863–1937 Primorye & 1937 Stalin Deportation:** Settlers from northern Hamgyong provinces colonized the Russian Far East (*Posyet, Vladivostok, Ussuriysk*) from 1863 (often baptizing into Russian Orthodoxy with Russian given names). In **Sept–Oct 1937 (NKVD Order No. 00593)**, ~172,000 *Koryo-saram* were deported by train to **Uzbekistan** and **Kazakhstan**.
- **Cyrillic Surname Shift:** Search **RGIA DV (Vladivostok)**, Kazakhstan/Uzbekistan MVD rehabilitation files, and **OpenList** (`lists.memo.ru`) under Cyrillic forms: `최` → `Цой` (*Tsoi/Tsoy*), `정` → `Тен` (*Ten*), `임` → `Лим` (*Lim*), `조` → `Дё` (*Dyo*), `오` → `Огай` (*Ogai*), `이` → `Ли` (*Li*), `박` → `Пак` (*Pak*). Keep **1905–1945 South Sakhalin (*Karafuto*) Koreans** on a separate Japanese/Sakhalin archival track!

### 7. *Zainichi* Koreans in Japan (`--lineage zainichi-korean`)
- **Alien Registration Goldmine (`DOCUMENTED`):** Request a deceased ancestor's **Closed Alien Registration Card (*Heisa Gaikokujin Tōrokugenpyō*, 1947–2012)** from Japan's **Immigration Services Agency (ISA)** — it records exact Korean *bon-jeok*, Japanese *tsūmei*, arrival date in Japan, family members, and photo! Pair with South Korean *Jejeok Deungbon* (especially Jeju, Gyeongsang, and Jeolla origins) and *Kanpō* naturalization (*kika*) notices.

---

## Anti-Myth & Privacy Firewalls

1. **Japanese *Muko-Yoshi* (婿養子 — Adult Son-in-Law Adoption) Alert:** If a Japanese man's surname changed at marriage in a *Koseki*, he was almost certainly legally adopted into his wife's household (*ie*) to continue the family name and ancestral graves. Read the *mibun jikō* adoption note (*yōshi engumi*) to trace his **biological parents' original *Koseki*** (*jikka*).
2. **1945 Battle of Okinawa *Koseki* Destruction:** Never assume a missing Okinawan *Koseki* means the family wasn't there — pivot immediately to overseas manifests, WRA-26, JICA emigration ledgers, and *Monchū* clan records.
3. **Korean *Bon-gwan* Imperative:** Shared surnames (`Kim`, `Lee/Yi`, `Park`, `Choi`, `Jung`) do NOT indicate kinship unless the exact ***Bon-gwan*** (clan seat) and sub-branch (*Pa*) match.
4. **Late-Joseon *Jokbo* Forgery Firewall:** 18th–19th century commoners and freed *nobi* frequently purchased or forged entries in prestigious *Yangban* *Jokbo* (*Gimhae Kim*, *Jeonju Yi*, *Miryang Park*). Never accept pre-1909 *Jokbo* claims without independent *Minjeokbu* / *Hojeok* / *Hogu Danja* corroboration.
5. **1940 *Sōshi-kaimei* (創氏改名) Trap:** Koreans in colonial Korea and Japan (*Zainichi*) adopted Japanese-style surnames (1940–1945) and often retained *tsūmei* aliases postwar — always cross-search both Japanese and Korean forms.
6. **Japanese & Korean Era Transition Traps:** Transition years (`1912`, `1926`, `1989`, `2019`) span two Japanese eras (e.g., *Shōwa 1* is ONLY **Dec 25–31, 1926**; *Taishō 1* starts **July 30, 1912**); pre-1873 Japanese dates follow lunisolar calendars; and **1910–1945 Korean *Hojeok* records used Japanese Meiji/Taishō/Shōwa eras**, while 1948–1961 South Korean documents used **Dangi (`Gregorian + 2333`)**.
7. **Living-Privacy & Adoption Ethics:** Respect Japanese municipal *Koseki* restrictions, Korean *Jejeok* privacy, and **NCRC mediated-consent rules** for adoptees and birth families; never expose private records of living individuals.

## Live Japan Search 30M+ Cross-Archive API (`japan-search`)

Queries Japan's official national cross-archive aggregator (**Japan Search**, `https://jpsearch.go.jp/api/item/search/jps-cross`, HTTP 200 zero-key), spanning **30+ million** items across the National Diet Library, National Archives of Japan, Okinawa Prefectural Archives, and municipal/university collections — complete with coordinates, contributors, and direct image URLs:
```bash
uv run scripts/japanese_korean_cli.py japan-search --query "沖縄 移民" --limit 10 --output /tmp/jps_okinawa.json
uv run scripts/japanese_korean_cli.py japan-search --query "広島 名簿" --limit 10 --output /tmp/jps_hiroshima.json
```
*Tip:* Query in Kanji (prefecture, han, village, or `移民` / `名簿` / `系図` / `戸籍`) for highest recall; combine with `nara-wra-internment` for Nikkei families in Hawaii and the US Mainland.
