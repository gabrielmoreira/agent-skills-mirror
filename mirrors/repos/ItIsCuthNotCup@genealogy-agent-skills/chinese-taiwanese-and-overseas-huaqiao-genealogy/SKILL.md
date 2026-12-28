---
name: chinese-taiwanese-and-overseas-huaqiao-genealogy
description: >-
  Evidence-first genealogy protocol for Chinese, Taiwanese, and Overseas Chinese
  (Huaqiao) lineages across North America, Nanyang (Singapore, Malaysia,
  Indonesia, Philippines, Thailand), Australia/New Zealand, Latin America, and
  Mainland China/Taiwan. Queries live HTTP 200 APIs for NARA Catalog RG 85
  Chinese Exclusion Act Case Files (1882-1943), Internet Archive diaspora
  directories & Jiapu guides, Wikidata multilingual ancestral counties/villages
  (zh-hant/zh-hans/yue/nan/hak + P625), and DigitalNZ (with graceful anonymous
  quota handling). Bundles deterministic tools for 65+ multi-dialect surname
  reverse-engineering (Mandarin, Wade-Giles, Cantonese/Taishanese, Hokkien,
  Teochew, Hakka, Filipino-Chinese -co compounds & Indonesian 1966 Decree
  127/U/Kep/12/1966 surname shifts), Qing/Minguo/Ganzhi calendar conversion,
  and 6 regional archival corridors including 1905-1945 Taiwanese Hukou
  registers and Paper Son Confession recovery.
---

# Chinese, Taiwanese & Overseas Chinese (*Huaqiao*) Genealogy

## Overview
Chinese and *Huaqiao* genealogy is **an ancestral-village (*Zuji* 祖籍 / *Heung Ha* 鄉下), script, and dialect-romanization problem**, NOT a Western surname search. A single English spelling like `Ng`, `Tan`, `Wong`, or `Chan` collides across multiple distinct Chinese characters (*Hanzi*) and millions of unrelated lineages—while a single clan surname (`陳`) appears in overseas archives as `Chen`, `Chan`, `Chin`, `Tan`, `Ding`, `Tanh`, `Tanjuatco`, or `Tanuwijaya`/`Santoso`.

Work strictly in this order:
1. **Reverse-engineer the dialect romanization** (`dialect-romanize`) and recover the **exact Chinese characters** for surname + ancestral county (*xian* 縣) + township (*zhen* 鎮) + village (*cun* 村) from **Exclusion files, tombstones, *qiaopi* remittance letters, *Huiguan* ledgers, or Taiwan *Hukou* registers**.
2. **Convert every imperial/era/stem-branch date** (`chinese-era-convert`) with the lunisolar boundary warning before cross-referencing Western manifests.
3. **Only after proving the exact village + surname characters**, bridge into **Mainland *Jiapu/Zupu*** clan books.

## Dependencies
- `uv` (to run `scripts/chinese_huaqiao_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`)
- Pair with `genealogy-gps-research`, `immigrant-name-change-forensics`, `canadian-australian-nz-commonwealth-genealogy`, `thai-lineage-genealogy`, and `east-and-southeast-asian-genealogy`.

## Quick Start
```bash
# 1. Query NARA Catalog v3 scoped to RG 85 Chinese Exclusion Act Case Files (1882-1943)
uv run scripts/chinese_huaqiao_cli.py nara-chinese-exclusion \
  --query "Taishan" --limit 5 --output /tmp/nara_taishan.json

# 2. Query DigitalNZ for NZ Chinese poll-tax, goldfield & Papers Past hits (supports DIGITALNZ_API_KEY)
uv run scripts/chinese_huaqiao_cli.py digitalnz-chinese \
  --query "Chinese poll tax" --category Newspapers --limit 5 --output /tmp/dnz_chinese.json

# 3. Query Internet Archive for Chinese diaspora directories, Jiapu guides & histories
uv run scripts/chinese_huaqiao_cli.py ia-chinese-diaspora \
  --query "Chinatown directory" --topic directory --limit 5 --output /tmp/ia_chinese.json

# 4. Resolve ancestral counties/villages across zh-hant, zh-hans, yue, nan, hak, en + P625 coords
uv run scripts/chinese_huaqiao_cli.py wikidata-ancestral-villages \
  --query "Taishan" --limit 5 --output /tmp/wd_taishan.json

# 5. Reverse-engineer multi-dialect surnames, Filipino -co compounds & Indonesian 1966 shifts
uv run scripts/chinese_huaqiao_cli.py dialect-romanize --surname "Ng" --output /tmp/rom_ng.json
uv run scripts/chinese_huaqiao_cli.py dialect-romanize --surname "Cojuangco" --output /tmp/rom_cojuangco.json
uv run scripts/chinese_huaqiao_cli.py dialect-romanize --surname "Salim" --output /tmp/rom_salim.json

# 6. Convert Qing reign years, ROC Minguo, and 60-year Ganzhi cycle
uv run scripts/chinese_huaqiao_cli.py chinese-era-convert --era minguo --year 38 --output /tmp/minguo38.json
uv run scripts/chinese_huaqiao_cli.py chinese-era-convert --era guangxu --year 25 --output /tmp/gx25.json

# 7. Route regional research across 6 Chinese/Taiwanese/Huaqiao corridors
uv run scripts/chinese_huaqiao_cli.py route-chinese-lineage \
  --corridor siyi-cantonese-us-canada --output /tmp/route_siyi.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

| Subcommand / Portal | Coverage | Status | Verified Behavior & Practical Notes |
|---|---|---|---|
| `nara-chinese-exclusion` (`catalog.archives.gov/proxy/v3/records/search`) | **NARA RG 85 Chinese Exclusion Act Case Files (1882–1943)**, Angel Island interrogations, Return Certificates & arrival lists | `VERIFIED` | Live HTTP 200 JSON API. Returns `naId`, catalog URLs, ancestor hierarchy, and direct digital object JPG/PDF counts & URLs. |
| `ia-chinese-diaspora` (`archive.org/advancedsearch.php`) | Digitized Chinese diaspora directories, clan guides, Exclusion histories & Nanyang texts | `VERIFIED` | Live HTTP 200 JSON API with direct `archive.org/details/...` and `_djvu.txt` OCR links. |
| `wikidata-ancestral-villages` (`wikidata.org/w/api.php`) | Ancestral counties/villages (*Siyi*, *Zhongshan*, *Quanzhou*, *Zhangzhou*, *Chaozhou*, *Meizhou*, Taiwan) | `VERIFIED` | Live HTTP 200 JSON API resolving `zh-hant`, `zh-hans`, `zh`, `yue`, `nan`, `hak`, `en` labels, `P131` hierarchy & `P625` coordinates. |
| `digitalnz-chinese` (`api.digitalnz.org/v3/records.json`) | NZ Chinese poll-tax, goldfields, Archives NZ & **5.51M Papers Past** newspapers | `VERIFIED` (quota-gated) | Returned **HTTP 403** when shared anonymous daily quota was exhausted during live probe (`errors: anonymous key has reached the maximum number of API requests`). CLI handles 403 gracefully and accepts `--api-key` / `DIGITALNZ_API_KEY`. |
| **FamilySearch Chinese Genealogies (*Jiapu/Zupu*)** (`familysearch.org`) | **35,000+ digitized *Jiapu/Zupu*** clan books + Taiwan household/civil microfilms | `DOCUMENTED` | Requires free FamilySearch login (some microfilms restricted to FamilySearch Centers/Affiliate Libraries). |
| **Shanghai Library *Jiapu* Knowledge Service** (`jiapu.library.sh.cn`) | Global union catalog & digitized *Jiapu/Zupu* metadata | `DOCUMENTED` | Interactive Chinese portal; search using **exact Hanzi** for surname, county, and *Tanghao*. |
| **Library and Archives Canada (LAC) Chinese Head Tax** (`bac-lac.gc.ca`) | Register of Chinese Immigration (`1885–1923`, C.I. 5/45) & C.I. 9 / C.I. 28 certificates (`1885–1949`) | `DOCUMENTED` | Protected by Cloudflare / Security Check against CLI scraping; search interactively in a standard browser. |
| **National Archives of Australia (NAA) Chinese CEDT** (`recordsearch.naa.gov.au`) | Certificates Exempting from Dictation Test (`CEDT`, `1901–1958`), photos & handprints | `DOCUMENTED` | Protected by Cloudflare against CLI requests; search interactively in a browser. |
| **Taiwan Household Registration Offices (*Huzheng Shiwusuo*)** (`ris.gov.tw`) | **1905–1945 Japanese-era *Hukou*** & post-1945 ROC *Huji Tengben* | `DOCUMENTED` | In-person / POA retrieval by eligible lineal descendants with kinship proof. |
| **USCIS Genealogy Program / FOIA A-Files** (`uscis.gov/records/genealogy`) | **1956–1965 Chinese Confession Program** files & post-1943 A-Files | `DOCUMENTED` | Official FOIA / Genealogy Program request; essential bridge for Paper Son families. |

---

## Village (*Zuji* 祖籍) Recovery Protocol
Never jump to a Mainland *Jiapu* with only an English surname. Recover the **exact Hanzi for County (*Xian*) + Village (*Cun*)** through this 4-tier overseas stack:
1. **Overseas Chinese Tombstones:** Traditional Chinese headstones across San Francisco, Vancouver, Melbourne, Dunedin, Bukit Brown (Singapore), Wat Don (Bangkok), Manila, Lima, and Havana carve **the ancestral county and village characters** at the top-left/top-right of the tablet (e.g., `台山端芬` or `晉江`).
2. **NARA RG 85 Exclusion Interrogation Files (`1882–1943`):** Run `nara-chinese-exclusion`! Angel Island, San Bruno, Seattle, Boston, NY, Chicago, and Riverside files hold **verbatim coaching diagrams, village house layouts, neighbor names, witness affidavits, and photos** naming 3–4 generations in China.
3. ***Qiaopi* (僑批) Remittance Letters & *Huiguan* (會館) / Six Companies Ledgers:** Surviving remittance envelopes (UNESCO Memory of the World) carry exact village postal delivery routes; clan/county *Huiguan* associations preserved member registries, burial shipping ledgers (*bone-repatriation* / *Yizhuang*), and donated *Zupu*.
4. **LAC Head Tax (`1885–1923`) & NAA CEDT (`1901–1958`):** Canadian C.I. 5/C.I. 45 ledgers and Australian CEDT applications record exact village, age, port of departure, and arrival ship—often accompanied by portraits and handprints.

---

## Paper Son Ethics & 1956–1965 Chinese Confession Program
During the US Chinese Exclusion era (**1882–1943**; repealed by the 1943 Magnuson Act with a tiny quota until 1965), many Chinese immigrants entered using purchased identity "slots" ("Paper Sons" and "Paper Daughters") tied to families already holding US citizenship claims.
- **Trauma-Informed & Evidence-First Handling:**
  - Treat "paper" identities with complete dignity—they were survival responses to discriminatory exclusion laws.
  - **Never conflate a Paper Identity with biological kinship in a family tree!** Tag the purchased paper lineage separately (`Paper Identity / Legal Alias`) from the true biological clan (`True Clan Surname / Zuji`).
  - **Where the Bridge Lives:** Under the **1956–1965 INS Chinese Confession Program**, thousands of Chinese Americans voluntarily disclosed their true family surnames, biological parents, and ancestral villages in exchange for regularized legal status. Those signed statements survive in **USCIS A-Files / NARA RG 85** and cleanly connect the paper surname on 1910–1950 US censuses back to the true *Jiapu* clan!

---

## 1905–1945 Taiwanese *Hukou* (Japanese-Era Household Register) Goldmine
Taiwan preserves one of the richest continuous 20th-century genealogical record systems in Asia:
1. **1905–1945 Japanese-Era *Hukou* (*Riju Shiqi Hukou Diaocha Bu* 日據時期戶口調查簿):** Maintained continuously by Japanese colonial police/civil offices and preserved at Taiwan's **Household Registration Offices (*Huzheng Shiwusuo* 戶政事務所)**. Each register captures **3–5 generations in one household**, exact birth/marriage/death/adoption dates, biological vs. adoptive parents, matrilocal marriages (*Zhaozhui* 招贅), adopted daughters-in-law (*Sim-pua* / *Yangnu* 養女), bound-feet/opium-license notes, household moves, and **exact Mainland *Zuji* origin** (e.g., Quanzhou/Zhangzhou/Chaozhou/Meizhou).
2. **Two-Calendar Trap in Taiwan (`chinese-era-convert`):**
   - **1895–Oct 1945:** Japanese imperial eras (**Meiji** 1868+, **Taishō** 1912+, **Shōwa** 1926+ — note *Shōwa 20 = 1945*).
   - **Post-Oct 1945:** ROC **Minguo** calendar (`Minguo + 1911 = Gregorian`, e.g., `Minguo 38 = 1949`).
3. **1949 *Waishengren* (外省人) Migrations:** Post-1945/1949 registers record native province and county (*Ji-guan* 籍貫) on the Mainland, bridging into ROC military rosters and Taiwan Red Cross separated-family archives.

---

## Dialect Romanizations, Filipino `-co` & Indonesian 1966 Firewalls
1. **Multi-Dialect Collision Trap (`dialect-romanize`):**
   - `Ng` can be **吳** (Cantonese/Hakka), **黃** (Hokkien/Teochew), **伍** (Cantonese/Taishanese), or **阮**.
   - `Tan` can be **陳** (Hokkien/Teochew) or **譚/談** (Mandarin).
   - `Chan` can be **陳** (Cantonese) or **曾** (Hakka/Hokkien).
   - `Wong` can be **黃**, **王**, or **汪** (Cantonese).
   - Iconic **Taishanese (*Siyi*)** US Exclusion spellings differ sharply from Cantonese/Mandarin: `Chin` (陳), `Yee` (余), `Hom/Tom` (譚), `Der` (謝), `Eng` (吳/伍), `Moy` (梅), `Soo Hoo` (司徒), `Fong` (鄺/方).
2. **Filipino-Chinese Hokkien Compounded Surnames:**
   - Famous Philippine surnames such as **`Cojuangco`**, **`Tanjuatco`**, **`Gokongwei`**, **`SyCip`**, **`Yuico`**, **`Ongpin`**, **`Teehankee`**, **`Yuchengco`**, and **`Lichauco`** fused an ancestor's **Hokkien clan surname + full given name + `-co`/`-ko` (哥, elder brother)** into a hereditary Spanish-era surname. Never search a Mainland *Jiapu* for "Cojuangco"—extract the root clan (**許 Co**, **陳 Tan**, **吳 Go**, **施 Sy**, **王 Ong**)!
3. **Indonesian 1966 Cabinet Decree `127/U/Kep/12/1966` Firewall:**
   - Suharto's December 27, 1966 decree pressured Chinese Indonesians to adopt Indonesian-sounding names (`Lim` → `Salim`/`Halim`/`Sudono`; `Oei/Ng` → `Widjaja`/`Wibowo`/`Hartono`; `Tan` → `Tanuwijaya`/`Tanjung`/`Santoso`; `Go` → `Gunawan`; `Tjoa` → `Tjahjadi`; `Lie` → `Riady`). Because **unrelated families often picked identical Javanese surnames** (like `Santoso` or `Wijaya`), always confirm the original clan character via `Akte Kelahiran`, Dutch-era `Staatsblad` / `Weeskamer` / `Burgerlijke Stand` (1919+) spellings, or family cemetery tablets.

---

## Mainland *Jiapu* / *Zupu* & *Zibei* Protocol (`mainland-jiapu-zupu`)
- **Structure:** A *Jiapu/Zupu* is organized by **clan surname + *Tanghao* (堂號, ancestral hall) + branch village + *Zibei* (字輩, generation poem)**, where every male cousin of the same generation shares a fixed character in his given name.
- **Name-Slot Firewall:** Inside the *Jiapu*, an ancestor is often recorded under his formal *Hui-ming* (諱名, genealogical name), whereas overseas Exclusion files, headstones, and ship manifests may record his courtesy name (*Zi/Hao* 字/號), childhood name (*Ruming* 乳名), or a Paper Son alias.
- **Pre-Ming Aristocratic Claim Firewall:** Many late-Ming and Qing *Jiapu* attach local rural lineages to famous Tang/Song statesmen or imperial clans via unverified multi-century leaps. Treat pre-1400/pre-Ming ancestors in compiled clan books as **unverified tradition** unless independently corroborated by contemporary stone steles, local gazetteers (*Difangzhi* 地方志), or official histories.

---

## Rate Limiting & Responsible Use
- Every network subcommand in `scripts/chinese_huaqiao_cli.py` enforces a **cross-process `1 req/s` rate limit** via `fcntl.flock` on `/tmp/chinese_huaqiao_ratelimit.lock` with exponential backoff on HTTP 429/5xx.
- Never attempts to bypass Cloudflare, FamilySearch logins, or government privacy closures; clearly marks live HTTP 200 endpoints (`VERIFIED`) vs. interactive/authenticated portals (`DOCUMENTED`).
