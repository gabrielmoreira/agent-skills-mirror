---
name: ashkenazi-pale-galicia-litvak-jewish-genealogy
description: >-
  Evidence-first genealogy protocol for Ashkenazi Jews across the Russian Pale
  of Settlement (Lithuania/Litvak, Belarus, Ukraine, Bessarabia, Latvia),
  Austrian Galicia & Bukovina, Congress Poland, Greater Hungary & Carpathian
  Ruthenia, and the Yekke core (Germany, Bohemia/Moravia, Vienna). Queries live
  HTTP 200 APIs for Austria DÖW Opferdatenbank (doew-vienna), Holocaust.cz
  Bohemia/Moravia/Terezín victims (holocaust-cz), Czech National Library
  Kramerius 5 OCR (kramerius-cz), Wikidata 12-language shtetl exonyms &
  coordinates (shtetl-exonyms), and Internet Archive Yizkor books, Pale
  directories (Vsya Rossiya) & Landsmanshaftn (ia-yizkor-pale); bundles a 65+
  Ashkenazi Shem HaKodesh <-> Kinnui <-> Slavic/English name mapper with
  official 6-digit multi-branch Daitch-Mokotoff Soundex and Deceased-Grandparent
  Naming Rule analyzer (kinnui-and-dm), plus a 7-region archive, surname-law,
  Revision List (1795–1858), 1897 Census, Soviet evacuation paradox & anti-myth
  router (route-ashkenazi-region).
---

# Ashkenazi, Pale of Settlement, Galicia & Litvak Jewish Genealogy

## Overview
Ashkenazi genealogy across Central and Eastern Europe does not fail because *"everything burned"* — it breaks because researchers look in the wrong **imperial jurisdiction, script, surname law, or given-name layer**:
1. **Late & Uneven Hereditary Surnames:** Unlike Western Sephardim, most Ashkenazi families had **no fixed hereditary surnames** until imperial mandates: **1787** (Austrian Galicia, Bukovina, Bohemia, Moravia, Hungary), **1804 / 1835 / 1844–45** (Russian Pale of Settlement), **1812** (Prussia; German states 1809–1828), **1821** (Congress Poland), **1834–35** (Courland), and **1870s** (Old Kingdom Romania).
2. **Every Ancestor Had Three or Four Names:** A single man might be circumcised as **Zvi** (*Shem HaKodesh*), called **Hirsch / Hershel** in Yiddish (*kinnui*), inscribed as **Grigory / Gersh** in Russian Revision Lists, and naturalized in New York as **Harry** or **Herman**.
3. **Every Shtetl Changed Borders and Alphabets:** One town (*Lwów / Lemberg / Lviv / Львів / לעמבערג*; *Wilno / Vilna / Vilnius / Вильнюс / ווילנע*) has surviving records split across Warsaw (**AGAD Fond 300**), Kyiv/Lviv (**TsDIAL**), Vilnius (**LVIA**), and New York (**YIVO *Landsmanshaftn***).
4. **Always Inventory Survival Before Searching:** Never guess where records live — consult **Routes to Roots Foundation** (`DOCUMENTED`) and resolve all 12 historical place-name spellings via `shtetl-exonyms` (`VERIFIED`) first.

> **Evidence Grading Standard:** Every source below is explicitly tagged **`VERIFIED`** (probed live on HTTP 200 and executed via `scripts/ashkenazi_pale_cli.py`) or **`DOCUMENTED`** (authoritative archive/index requiring interactive browser access, WAF session, or registration). Never script around Incapsula/Cloudflare/CAPTCHAs or fabricate unverified holdings.

## Dependencies
- `uv` (runs the stdlib-only Python 3.10+ CLI `scripts/ashkenazi_pale_cli.py`, zero third-party packages).
- Pair with `jewish-holocaust-and-diaspora-genealogy` (for global Sephardi/Mizrahi/Western Europe & mediated Holocaust family reunification), `polish-ukrainian-czech-central-european-genealogy` (for Catholic/Greek Catholic/civil partition rules), `surname-reverse-engineering`, and `immigrant-name-change-forensics`.

---

## Quick Start (`uv run` Examples)

```bash
# 1. Live Austria DÖW Opferdatenbank (Vienna, Galicia, Bukovina, Bohemia victims)
uv run scripts/ashkenazi_pale_cli.py doew-vienna \
  --lastname "Goldstein" --birthplace "Brody" --limit 10 --output /tmp/doew_brody.json

# 2. Live Holocaust.cz Victims Database (Bohemia, Moravia, Protectorate & Terezín transports)
uv run scripts/ashkenazi_pale_cli.py holocaust-cz \
  --surname "Kafka" --fetch-details 3 --limit 10 --output /tmp/holocaust_cz.json

# 3. Live Czech National Library Kramerius 5 OCR (Bohemian/Moravian Jewish directories & press)
uv run scripts/ashkenazi_pale_cli.py kramerius-cz \
  --query "Israelitische" --mode ocr --limit 10 --output /tmp/kramerius_cz.json

# 4. Live Wikidata 12-language shtetl exonyms (yi, he, pl, ru, uk, be, lt, de, hu, ro, cs, sk) + P625 coords
uv run scripts/ashkenazi_pale_cli.py shtetl-exonyms \
  --place "Berdychiv" --limit 3 --output /tmp/shtetl_berdychiv.json

# 5. Live Internet Archive search scoped to Yizkor books, Pale directories (Vsya Rossiya) & Landsmanshaftn
uv run scripts/ashkenazi_pale_cli.py ia-yizkor-pale \
  --query "Vilna OR Wilno" --scope yizkor --limit 10 --output /tmp/ia_vilna.json

# 6. Deterministic 65+ Kinnui mapper + 6-digit Daitch-Mokotoff Soundex + Deceased-Grandparent analyzer
uv run scripts/ashkenazi_pale_cli.py kinnui-and-dm \
  --given "Hershel" --surname "Schwartz" --grandparent-name "Zvi" --output /tmp/kinnui_hershel.json

# 7. Deterministic 7-region Ashkenazi archive, surname-law, Revision List & trap router
uv run scripts/ashkenazi_pale_cli.py route-ashkenazi-region \
  --region galicia-austria --town "Brody" --year 1892 --output /tmp/route_galicia.json
```

---

## Part A — Verified Live CLI vs. Documented Interactive Archives

| Portal / Tool | Coverage | CLI / URL | Verification Status |
| --- | --- | --- | --- |
| **Austria DÖW Opferdatenbank** | 64,630+ Shoah / 6,535+ Gestapo / 8,232+ political victims; heavy Vienna, Galician & Bukovinan refugee presence | `doew-vienna` (`doew.at`) | `VERIFIED` (Live HTTP 200 JSON) |
| **Holocaust.cz Victims Database** | Bohemian, Moravian & Terezín victims with exact Protectorate address, transport code & fate | `holocaust-cz` (`holocaust.cz`) | `VERIFIED` (Live HTTP 200 HTML) |
| **Czech National Library Kramerius 5** | Public Bohemian/Moravian/Sudeten directories (*Chytilův adresář*) & full-text OCR | `kramerius-cz` (`kramerius5.nkp.cz`) | `VERIFIED` (Live HTTP 200 JSON) |
| **Wikidata Shtetl Exonyms** | Shtetl names across `yi, he, pl, ru, uk, be, lt, de, hu, ro, cs, sk` + `P625` coordinates | `shtetl-exonyms` (`wikidata.org`) | `VERIFIED` (Live HTTP 200 JSON) |
| **Internet Archive (*Yizkor* / Pale / *Landsmanshaftn*)** | Digitized *Yizkor* memorial books, *Vsya Rossiya* directories, *Landsmanshaftn* volumes | `ia-yizkor-pale` (`archive.org`) | `VERIFIED` (Live HTTP 200 JSON) |
| **JRI-Poland Legacy Search** | 6.1M+ indexed Jewish vital entries across 550+ Polish & Galician towns (**index only** — use Legacy, not new partial search!) | `https://legacy.jri-poland.org/jriplfaq.htm` | `DOCUMENTED` (Browser interactive) |
| **AGAD Warsaw (Fond 300)** | 4,065 units of Eastern Galician Jewish *Metryki* (1789–1945) evacuated east of the Bug/San rivers | `https://agad.gov.pl/` | `DOCUMENTED` (Browser / scans via Szukaj) |
| **Szukaj w Archiwach** | Free Polish State Archive scans (Congress Poland *Akta Stanu Cywilnego*, *Księgi Ludności Stałej*, AGAD) | `https://www.szukajwarchiwach.gov.pl/` | `DOCUMENTED` (Incapsula WAF — browser only) |
| **Routes to Roots Foundation** | Authoritative town-by-town archival survival map (`fond/opis/delo` & `zespół/sygnatura`) across Eastern Europe | `https://www.rtrfoundation.org/archdta1b.shtml` | `DOCUMENTED` (Browser interactive) |
| **LitvakSIG** | 2.8M+ Lithuanian/Belarusian Revision Lists, tax/voter lists, 1897 Census, 1919–40 Internal Passports | `https://www.litvaksig.org/` | `DOCUMENTED` (Browser / registration; many linked FS scans restricted) |
| **Gesher Galicia** | 982k+ All Galicia DB entries + **Cadastral Map Room** (1820s–1860s *Hausnummer* overlays) | `https://maps.geshergalicia.org/datamap/` | `DOCUMENTED` (Browser interactive) |
| **Yad Vashem Central DB** | ~5M Shoah names, *Pages of Testimony* (inspect **Submitter**!), ChGK lists & 1941–42 Soviet Evacuation cards | `https://www.yadvashem.org/` | `DOCUMENTED` (Browser interactive) |
| **Arolsen Archives** | 17.5M+ individuals (camps, Gestapo, DP/CM-1/IRO cards, 64k+ Child Search files — submit formal inquiry if 0 online) | `https://collections.arolsen-archives.org/` | `DOCUMENTED` (Browser / formal inquiry) |
| **DEGOB Protocols** | ~5,000 Hungarian-Jewish survivor testimonies (1945–46, 3,500+ digitized) | `https://degob.org/` | `DOCUMENTED` (Browser interactive) |
| **YIVO *Landsmanshaftn* & JOWBR** | ~1,000–2,000 NYC *landsmanshaftn* society archives & ~1,000 *Yizkor* books (NO vital records at YIVO) + JewishGen burials | `https://www.jewishgen.org/` | `DOCUMENTED` (Browser / registration) |

---

## Part B — The 7-Region Ashkenazi Research Blueprint

Run `uv run scripts/ashkenazi_pale_cli.py route-ashkenazi-region --region <slug>` for full archival routing:

| Region Slug | Territory & Surname Law | Core Record Spine | Critical Regional Strategy |
| --- | --- | --- | --- |
| `litvak-lithuania-belarus` | Kovno, Vilna, Grodno, Minsk, Vitebsk, Mogilev, N. Suwałki (**1804/1835/1845**) | **10 Russian Revision Lists (1795–1858)**, **1897 Census** (strongest Pale survival!), Crown Rabbi metrical books, LitvakSIG | Pair **Routes to Roots** (`LVIA`/`NIAB`) + **LitvakSIG**; check **SA-SIG** for Litvak chain migration to South Africa; check 1941–42 Soviet evacuation lists. |
| `galicia-austria` | Western & Eastern Galicia, Bukovina (**1787** Joseph II Patent) | *Metryki izraelickie* (German/Polish w/ **Austrian *Hausnummer***), **AGAD Fond 300**, **TsDIAL Lviv**, **Gesher Galicia** Cadastres, **JRI-Poland Legacy** | Watch the **Galician Religious-Only Marriage Trap** (children listed under mother's surname!) & **batch birth registrations**; search `doew-vienna` for WWI refugees in Vienna. |
| `congress-poland` | Warsaw, Łódź, Lublin, Kielce, Radom, Kalisz (**1821** Decree; 1826 separate Jewish books) | Napoleonic *Akta Stanu Cywilnego* (1808–25 in Catholic books; 1826–67 Polish prose; **1868–1917 Russian Cyrillic**), *Księgi Ludności Stałej* | **1868 Cyrillic Switch:** Read handwritten Russian Cyrillic for 1868–1917 acts; verify **JRI-Poland Legacy** hits against **Szukaj w Archiwach** scans; check **YIVO *Landsmanshaftn***. |
| `pale-ukraine-bessarabia` | Kiev, Berdychiv, Volhynia, Podolia, Odessa, Poltava, Chernigov, Kishinev (**1804/1835/1845**) | Revision Lists (1795–1858), Crown Rabbi *metricheskie knigi* (parallel Hebrew + Russian), Bessarabia 1897 Census | Use **Routes to Roots** for `fond/opis/delo`; check **1941–42 Soviet evacuation** (Tashkent/Kazakhstan/Urals), **ChGK**, **OpenList**, and **Pamyat Naroda**. |
| `hungary-carpathia` | Greater Hungary, Slovakia, Carpathian Ruthenia (*Munkács*), Transylvania (**1787**; **Oct 1895** civil) | Pre-1895 *anyakönyvek*, 1848 Jewish Census, 1895+ Hungarian civil registers, **DEGOB**, *Munkaszolgálat* | **Magyarization (*Névváltoztatások*):** Search both original German/Yiddish & Magyarized surnames (*Klein→Kis, Weiss→Fehér, Schwartz→Fekete*); **surname comes FIRST**. |
| `yekke-germany-bohemia-vienna` | Germany/Prussia (**1812**), Bohemia/Moravia & Vienna (**1787**) | *Standesamt* (Prussia Oct 1874), *Familiantenbücher* (Bohemia 1726–1848), `doew-vienna`, `holocaust-cz`, `kramerius-cz`, **BEG Restitution**, **Mapping the Lives** | Strip Nazi-forced **`Israel` / `Sara`** (Aug 1938) for pre-1938 records; watch Bohemian *Familianten* secret marriages & Czech **`-ová`** female suffixes. |
| `baltic-latvia-estonia` | Courland (**1834–35**), Livonia/Riga, Latgale/Dvinsk (Vitebsk Gub. **1804–45**) | Courland/Riga Revision Lists (1799–1858), 1897 Census (high survival!), Riga Police & Passport files, **Raduraksti** | Separate German-acculturated **Courland/Riga** from Litvak **Latgale (Dvinsk)** (pre-1920 records sit in Vitebsk Gub. fonds!). |

---

## Part C — *Shem HaKodesh* ↔ *Kinnui* Naming, Daitch-Mokotoff & Revision List Strategy

### 1. The Four-Layer Ashkenazi Name Stack
Always map every given name across all four layers using `uv run scripts/ashkenazi_pale_cli.py kinnui-and-dm`:
- **Hebrew Sacred Name (*Shem HaKodesh*):** Used for Torah *aliyot*, *ketubbot*, and Hebrew headstones (`X ben/bat Y`).
- **Yiddish Vernacular (*Kinnui*):** Often a literal animal/meaning calque (*Dov* → *Ber* "bear"; *Aryeh* → *Leib* "lion"; *Zvi* → *Hirsch* "deer"; *Zeev* → *Wolf*; *Shraga* → *Feivel* "light"; *Tzipora* → *Feige* "bird"; *Shoshana* → *Reizel* "rose").
- **Russian / Polish / Hungarian Civil Name:** *Zvi Hirsch* → *Grigory / Gersh / Hersz*; *Moshe* → *Moisey / Mojżesz*; *Sarah* → *Sura / Szura*; *Rachel* → *Rukhlya*.
- **US / UK / South African English Name:** Preserved either meaning or **initial letter** (*Zvi Hirsch* → *Harry / Herman*; *Yitzchak* → *Isadore / Irving*; *Moshe* → *Morris / Maurice*; *Gittel* → *Gertrude / Augusta*; *Sarah* → *Sadie / Sally*; *Malka* → *Molly*; *Tzipora/Feige* → *Fanny / Celia / Sophie*).

### 2. Ashkenazi Deceased-Grandparent Naming Rule
- Unlike Sephardim (who honor **living** grandparents), Ashkenazi custom names children strictly after **deceased** relatives — **never** a living parent or grandparent.
- If a child born in 1882 bears the grandfather's *Shem HaKodesh* (or Yiddish/Americanized equivalent), that is **strong indirect evidence the grandfather died before 1882**.
- Use `--grandparent-name` and `--grandparent-alive` in `kinnui-and-dm` to flag conflicts or reconstruct missing death windows.

### 3. Official 6-Digit Multi-Branch Daitch-Mokotoff Soundex
- Standard American Soundex collapses Slavic/Yiddish consonant clusters (`Sz`, `Cz`, `Sch`, `Ch`, `W/V`, `Owicz/Ovich`). Always search archives with **6-digit Daitch-Mokotoff codes** via `kinnui-and-dm --surname "<surname>"`.

### 4. Russian Empire 10 Revision Lists (*Revizskie Skazki*, 1719–1858) & 1897 Census
- Pale Jews appear primarily from the **5th Revision (1795)** through the **10th Revision (1858)** (plus 1860s–70s *dopolnitelnye* supplementary revisions):
  - **1795 (5th):** Post-Partition baseline; many households still show patronymics without hereditary surnames.
  - **1811 (6th) TRAP:** **MALES ONLY** (pre-Napoleonic military/tax roll) — absence of women is structural, not an omission.
  - **1816 (7th), 1834 (8th), 1850 (9th), 1858 (10th):** Full household lists showing ages, relationships, conscription/death notes, and cross-references to the prior revision.
- **1897 All-Russian Census:** Strongest survival in **Lithuania (Kovno/Vilna), Belarus (Grodno/Minsk), Courland/Riga, and Bessarabia**; spotty/lost across much of central Ukraine and Congress Poland.

---

## Part D — Traps & Anti-Myth Firewalls

1. **"Pretty/Ugly Surnames Bought from Clerks" Anti-Myth Firewall (Alexander Beider / Johannes Czakai):** Folk stories claim Austrian (1787) or Russian clerks sold poetic names (*Goldberg, Rosenblum*) to the rich and forced degrading names (*Ochsenschwanz, Eselkopf*) onto the poor. Exhaustive onomastic and archival research proves this false: commissions drew from standardized German lexical pools, pre-existing *kinnuim*, occupations, patronymics, and town names; surviving rolls show poor tailors bearing *Gold-*/*Rosen-* names and wealthy merchants bearing ordinary or animal names.
2. **Galician Religious-Only Marriage ("Mother's Maiden Surname") Trap:** Because Austrian law required state-compliant civil prerequisites/marriage taxes, most traditional Galician couples married **only religiously** (*chuppah ve-kiddushin*). Austrian registrars recorded their children as *illegitimate* (*unehelich* / *nieślubne*) under the **mother's surname** — even though US manifests later show the **father's surname**! Always search Galician births under the **mother's maiden surname** and look for `recte` / `vel` marginal notes.
3. **Congress Poland 1868 Russian Cyrillic Switch:** Every Jewish vital act in Congress Poland from **1868 to 1917** is written in **handwritten Russian Cyrillic** with Julian/Gregorian double-dates (`10/22 мая`), and pre-1868 acts are dense Polish Napoleonic prose paragraphs (no tabular columns!).
4. **JRI-Poland Legacy vs. New Site & Index-Only Rule:** JRI-Poland is an **index**, not a primary record repository; its Legacy Search (`legacy.jri-poland.org`) holds the broadest 6.1M+ coverage whereas newer test interfaces may omit towns. Always inspect the underlying scan in **AGAD Fond 300** or **Szukaj w Archiwach** (`DOCUMENTED`, browser-interactive).
5. **Soviet 1941–42 Evacuation & 1940 NKVD Siberia Deportation Survival Paradox:** Hundreds of thousands of Soviet and eastern Polish Jews survived the Shoah *only* because they were evacuated east to Uzbekistan (Tashkent), Kazakhstan, or the Urals in 1941–42, OR deported to Siberia by the NKVD in 1940–41 (often joining Anders' Army / *Tehran Children*). Never stop at Holocaust death lists — check **Yad Vashem 1941–42 Soviet Evacuation Lists**, **OpenList**, and **Pamyat Naroda**.
6. **Endogamy DNA Inflation:** Ashkenazi endogamy inflates total shared centiMorgans (`cM`) via many tiny background segments; sort matches by **longest shared segment (≥ 15–20 cM)** and corroborate with documentary convergence.

## Rate Limiting & Portal Etiquette
- `scripts/ashkenazi_pale_cli.py` enforces a strict cross-process `fcntl` lock at `1 req/s` (`/tmp/ashkenazi_pale_ratelimit.lock`) with exponential backoff on HTTP 429/5xx.
- Never attempt to script around Incapsula (`szukajwarchiwach.gov.pl`), Cloudflare/CAPTCHA gates, or login walls; use the five `VERIFIED` CLI subcommands (`doew-vienna`, `holocaust-cz`, `kramerius-cz`, `shtetl-exonyms`, `ia-yizkor-pale`) for automated queries and open `DOCUMENTED` portals interactively in a browser.
