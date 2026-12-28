---
name: jewish-holocaust-and-diaspora-genealogy
description: >-
  Global, evidence-first Jewish genealogy and Nazi-persecution family
  reunification workflow covering Jews EVERYWHERE: all Nazi-occupied & Axis
  Europe (Germany/Bundesarchiv/Kindertransport/BEG restitution, Austria live
  DÖW JSON CLI, Poland/Galicia/Lithuania/USSR Soviet evacuation & ChGK,
  Czechia/Slovakia live Holocaust.cz Terezín CLI, Hungary DEGOB, Romania
  4-jurisdiction & 1942 Tabele Barbatilor, Netherlands/Belgium live
  OpenArchieven CLI & Joods Monument/Kazerne Dossin, France Mémorial de la
  Shoah & hidden children/OSE, Italy live CDEC CLI, Greece/Rhodes/Balkans,
  Denmark/Norway/Sweden), global Mizrahi/Sephardi/Maghrebi/Ethiopian/Indian
  communities (Libya 1938–51 nationality matrix, Tunisia/Algeria ANOM Crémieux/
  Morocco, Egypt Cairo Rabbinate, Iraq, Yemen, Iran, Syria/Turkey, Beta Israel,
  Bene Israel/Cochin/Baghdadi, Western Sephardim), and Holocaust escape
  corridors (Americas, Shanghai Ghetto, Australia, South Africa), plus a
  dedicated Holocaust family reunification protocol (Yad Vashem submitter
  tracing, Arolsen 64k+ Child Search Branch & CZA, Magen David Adom, ICRC,
  DRK Suchdienst, JDC, HIAS, Aufbau).
---

# Global Jewish Genealogy, Nazi-Persecution Tracing & Family Reunification

## Overview
Jewish genealogy spans every continent and breaks for **specific, solvable historical reasons** — not because *"nothing survived"*:
1. **Nazi Persecution, Murder, Forced Labor, Hidden Identities & Mass Displacement (1933–1951):** Millions were murdered, uprooted, evacuated into the Soviet interior, hidden under false Christian/non-Jewish names (*enfants cachés*), sent on *Kindertransports*, or fled to Shanghai, Latin America, Palestine/Israel, Britain, or North America — leaving parallel trails in perpetrator archives, postwar Allied DP/tracing offices, restitution files, and escape-corridor manifests.
2. **Shifting Borders & Multi-Empire Records:** A single Eastern or Central European town can have surviving records split across three modern countries and five languages/scripts (Polish, Russian, German, Hungarian, Romanian, Hebrew, Yiddish, Ladino, Judeo-Arabic, French, Italian).
3. **Radically Different Naming & Registration Traditions:**
   - **Ashkenazi Europe:** Fixed hereditary surnames arrived late (**Austria 1787**, **Russian Pale 1804/1835/1845**, **France 1808**, **German states 1807–1834**, **Poland 1821**, **Romania 1870s**). Ashkenazi custom names children after **deceased** relatives (a child bearing a grandparent's name is strong evidence that grandparent had already died).
   - **Sephardi & Western Sephardi:** Hereditary surnames often predate 1492 Iberia/Livorno/Amsterdam; **custom names the firstborn son and daughter after the LIVING paternal grandparents** (then maternal) — an immediate two-generation pedigree clue!
   - **Mizrahi, Maghrebi, Yemenite & Ethiopian (*Beta Israel*):** Often follow **patronymic chains (`X ben Y ben Z`)** or **7-generation oral `Abba` lineages** (Ethiopia) alongside clan/town surnames, with civil registration starting only under colonial or 20th-century states.

> **Evidence Grading Standard:** Every archive below is graded **`VERIFIED`** (opened or queried live during build/verification) or **`DOCUMENTED`** (confirmed via authoritative archival guides/publications), with explicit **Not What People Claim** myth firewalls.

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/jewish_archives_cli.py`)
- Pair with `family-reunification-and-tracing-bridge` (for mediated living-family reconnection & trauma-informed ethics), `surname-reverse-engineering`, `immigrant-name-change-forensics`, and `open-archives-and-books`.

## Quick Start
```bash
# 1. Live query of Austria's DÖW Victims Database (64,630+ Shoah, 6,535+ Gestapo, 8,232+ political)
uv run scripts/jewish_archives_cli.py doew \
  --lastname "Goldstein" --birthplace "Jassy" --limit 15 --output /tmp/doew_goldstein.json

# 2. Live query of Italy's CDEC Digital Library (Italian, Rhodes & Libyan Jews — Giado/Bergen-Belsen/Fossoli)
uv run scripts/jewish_archives_cli.py cdec \
  --query "Labi" --fetch-details 3 --limit 15 --output /tmp/cdec_labi.json

# 3. Live query of Czech/Slovak/Terezín Holocaust.cz Victims Database (birth, address, transports, fate)
uv run scripts/jewish_archives_cli.py holocaust-cz \
  --surname "Kafka" --fetch-details 3 --limit 15 --output /tmp/holocaust_cz.json

# 4. Live query of OpenArchieven.nl Dutch Jewish & Sephardi archives (Amsterdam Archiefkaarten/Gezinskaarten/Westerbork)
uv run scripts/jewish_archives_cli.py openarch-nl \
  --name "Cohen" --place "Amsterdam" --limit 15 --output /tmp/openarch_cohen.json

# 5. Compute official 6-digit multi-branch Daitch-Mokotoff Soundex codes
uv run scripts/jewish_archives_cli.py dm-soundex \
  --surnames "Kohnovalsky,Goldstein,Chaimovici,Halfon,Shapira" --output /tmp/dm_codes.json

# 6. Route ANY of 18 global Jewish regions to verified archives, border shifts & survival traps
uv run scripts/jewish_archives_cli.py route-region \
  --region germany --town "Breslau" --output /tmp/route_germany.json

# 7. Generate a step-by-step Holocaust / displacement Family Reunification Plan
uv run scripts/jewish_archives_cli.py reunify-plan \
  --scenario hidden-child --region france --surname "Levi" --output /tmp/reunify_plan.json
```

---

## Part A — Core Global Holocaust & Nazi-Persecution Tracing Spine

Always run these **universal Nazi-era nets** first regardless of which European or North African country the family lived in:

1. **Yad Vashem Central Database of Shoah Victims' Names** (`https://www.yadvashem.org/remembrance/names-recovery-project/why-collect-names.html`, `VERIFIED`): ~**5 million names**, including ~**2.8 million** from scanned *Pages of Testimony* (collected since 1955) plus wartime archival lists.
   - **Reunification Goldmine:** Always inspect the **Submitter's name, relationship, address, and submission date** on every Page of Testimony — submitters are frequently unknown surviving cousins or siblings!
   - **Reality Check:** A Page of Testimony is **commemorative memory**, NOT an official death certificate. Dates/places frequently err and duplicate Pages conflict. Absence proves nothing.
2. **Arolsen Archives (formerly ITS)** (`https://collections.arolsen-archives.org/en/search/`, `VERIFIED` portal; holdings `DOCUMENTED`): ~**17.5 million people** across 26M+ digitized documents (concentration camps, Gestapo, forced labor, death marches, postwar DP/CM-1/IRO cards, Central Name Index, **64,000+ Child Search Branch files 1945–1951** — enhanced in Aug–Sep 2026 via digital reconnection with the Central Zionist Archives for Palestine-evacuated orphans!).
   - **Reality Check:** Arolsen is **NOT fully online or fully name-indexed**. Turn on *Synonyms*, AND if online search returns zero, **submit a free formal tracing inquiry** — millions of cards are only searchable by Arolsen staff.
3. **JDC Archives Names Database** (`https://search.archives.jdc.org/`, `DOCUMENTED` — HTTP 403 to automated bots; browse interactively): **700,000+ individuals** who received relief, rescue, emigration, or transit aid across Europe, North Africa, Shanghai, and Latin America (plus the newly processed *"Hidden Collection"*).
4. **JewishGen Ecosystem** (`https://www.jewishgen.org/databases/`, `VERIFIED`): Free registration unlocks Unified Search (*Phonetically Like* Beider-Morse), Country Databases (Poland 2.7M+, Lithuania 2.3M+, Ukraine 2M+, Hungary 1.7M+, Romania 1.2M+, Belarus 1M+), **Holocaust Database** (2.75M+), **JOWBR** burials (counts vary by page/date from 3M+ to 7M+; always cite page & date; read Hebrew headstones for `X ben/bat [Father]`!), **Yizkor Book Necrology** (350,000+ entries) & **Master Name Index** (100,000+), **Communities Database & KehilaLinks** (6,000+ communities), **Given Names Database**, and **JewishGen Family Finder** (600,000+ researcher entries — opt-in cousin matching!). **Reality checks:** The *Family Tree of the Jewish People* (8M+ names) is user-submitted & unsourced (clues only), and on some free forms extra search filters lock for non-donors — always verify which fields actually filtered before trusting a zero!
5. **Sideways Emigrant Bridge — Landsmanshaftn, YIVO & JGSNY (`DOCUMENTED`):** Follow prewar emigrant relatives sideways through hometown burial/mutual-aid societies (*landsmanshaftn*) in New York and other destination cities: check **JOWBR** & the **JGSNY Burial Society Database** for society plot names (recovering a forgotten shtetl) and **YIVO / Center for Jewish History** (records of 1,000–2,000 societies 1859–1984 & ~1,000 *yizkor* books). **Reality check:** **YIVO generally does NOT hold vital records** — its strength is *landsmanshaftn* minutes/burial lists, *yizkor* books, and aid case files.
6. **USHMM Holocaust Survivors & Victims Database** (`DOCUMENTED`): Thousands of ghetto, camp, and survivor registers (*Pinkas HaNitzolim*, etc.). **Migration warning:** Legacy `ushmm.org/online/hsv/...` URLs are retiring in **Fall 2026**; check USHMM's new portal URL.
7. **USC Shoah Foundation Visual History Archive** (`DOCUMENTED` ~61,006 testimonies, 2.1M+ indexed names): Search both interviewees AND **people mentioned in passing** by name and shtetl (full video viewing depends on partner access or family copy request).

---

## Part B — Complete Coverage of Nazi-Occupied & Axis Europe (Region by Region)

| Region / Country | Primary Holocaust, Vital & Displacement Archives | Critical Traps & Special Nazi-Era Issues |
| --- | --- | --- |
| **Germany & 1937 Reich** (incl. Silesia/Breslau, East Prussia, Pomerania, Posen) | **Bundesarchiv Gedenkbuch** (`bundesarchiv.de/gedenkbuch/`, `DOCUMENTED` ~176,475 murdered Jews); **Mapping the Lives** (`mappingthelives.org`, `VERIFIED` — 1939 German Minority Census); **Standesamt** civil registers (1874+); **BEG *Wiedergutmachung* restitution files** (State Compensation Offices — *Entschädigungsbehörden* in Berlin, Munich, Düsseldorf, etc.); **Leo Baeck Institute *DigiBaeck***; **World Jewish Relief / Central British Fund** & **UK TNA `HO 294`** (*Kindertransport*, ~10,000 children 1938–39). | **BEG Restitution Goldmine:** Postwar German compensation claims contain sworn multi-generation pedigrees, lost-property inventories, and living-witness affidavits! Forced middle names **`Israel` / `Sara`** (Aug 1938) appear in Nazi-era documents — strip them when searching pre-1938 records. Pre-1945 eastern provinces (Silesia, Pomerania, Posen) now sit largely in **Polish State Archives** (`Szukaj w Archiwach`). |
| **Austria & Habsburg Crownlands** | **DÖW Opferdatenbank** (live CLI `doew` — `VERIFIED`, 64,630+ Shoah / 6,535+ Gestapo / 8,232+ political); **ANNO** (`anno.onb.ac.at`, `VERIFIED` — *Neue Freie Presse Todesanzeigen* family-tree obituaries); **Lehmann's *Wiener Adressbuch*** (`digital.wienbibliothek.at`, `VERIFIED`); **IKG Wien** (`secure.ikg-wien.at`, `VERIFIED` burials ≤1945; *Matriken* 1784–1938 via `GenTeam.at`); **Findbuch / ÖStA** 1938 *Vermögensanmeldungen* (`findbuch.at`, `VERIFIED`) & **WStLA *Meldezettel***. | Pre-1918 "Austria" on US manifests frequently means **Galicia, Bukovina, Bohemia/Moravia, or Hungary** — pin down the exact town first! |
| **Poland & Former Galicia** | **Routes to Roots** (`rtrfoundation.org`, `VERIFIED` — town survival inventory FIRST! e.g. Berezhany splits across Lviv fond 701, AGAD fond 300 & Warsaw USC); **JRI-Poland Legacy** (`legacy.jri-poland.org`, `VERIFIED` 6.1M+ index across 550+ towns); **Szukaj w Archiwach** (`DOCUMENTED` free scans, denomination `mojżeszowe`); **AGAD Fond 300** (`DOCUMENTED` 4,065 units east of Bug River, 1789–1945); **Gesher Galicia** (`search.geshergalicia.org` 982k+) & **Cadastral Map Room** (`maps.geshergalicia.org/datamap/`, `VERIFIED` — 1820s–60s house numbers match vital records!). | **JRI-Poland Legacy trap:** Index only (not a record archive), and the new site search is a limited test set — use Legacy! Galician religious-only marriages mean children were registered under the **mother's surname** as "illegitimate." **Batch registrations:** delayed birth registrations mean siblings registered in one year are rarely twins! **Cadastre limit:** Josephine/Franciscan cadastres list property *owners*, not poor tenants (zero = weak evidence). Poland closes births **100 yrs**, marriages/deaths **80 yrs**. |
| **Lithuania, Latvia, Estonia, Belarus, Ukraine & USSR** | **LitvakSIG** (`litvaksig.org`, `VERIFIED` 2.8M+, quarterly updates; note many linked FamilySearch images are access-locked, requiring Lithuanian archive orders); **Routes to Roots** (`fond/opis/delo`); **JewishGen Ukraine / Belarus / Latvia**; **ChGK (Soviet Extraordinary State Commission 1943–45)** massacre lists (indexed in Yad Vashem); **1941–42 Soviet Evacuation Lists** (Tashkent/Uzbekistan, Kazakhstan, Urals — Yad Vashem & USHMM); **OpenList** (`openlist.wiki` — Soviet political/NKVD deportees, incl. Polish Jews deported to Siberia 1940–41 who paradoxically survived!). | Many Soviet/Polish Jews survived *only* because they were **evacuated east in 1941** or **deported to Siberia/Kazakhstan by the NKVD in 1940** (Anders' Army & *Tehran Children* route!). Search Cyrillic patronymics (`Ivanovich/Moiseyevich`) and Soviet *Voenkomat* / *Pamyat Naroda* Red Army casualty records (hundreds of thousands of Jewish Red Army soldiers!). |
| **Czechia & Slovakia** | **Holocaust.cz Victims Database** (live CLI `holocaust-cz`, `VERIFIED` — Terezín / Protectorate victims with birth date, Prague/Bohemian address, exact transport codes & dates, fate); **Prague Police Registration Cards** (*Národní archiv* digitized); **JewishGen Czech/Slovakia**; **Slovak 1942 Jewish Census & Deportation Lists** (*ÚPN* / Yad Vashem). | Czech female surnames take `-ová` (`Kafka` → `Kafková`); check German, Czech, and Hungarian town names (e.g., *Pressburg / Bratislava / Pozsony*). |
| **Hungary & Carpathian Ruthenia** | **DEGOB Protocols** (`https://degob.org/`, `DOCUMENTED` — 3,500+ digitized 1945–46 survivor interviews of ~5,000 Hungarian survivors!); **JewishGen Hungary** (1.7M+); ***Munkaszolgálat*** (Hungarian Jewish forced-labor battalions on the Eastern Front); **1944 Budapest Yellow-Star Houses** (*Csillagos Házak*); **Hungarian Jewish Museum & Archives (MZSML)**. | Remember **Magyarization** (19th/early 20th c. voluntary/pressured surname changes from German/Yiddish to Hungarian, e.g., *Klein* → *Kis*, *Weiss* → *Fehér* — indexed in official *Névváltoztatások* lists!). Pre-1918 Hungary included Slovakia, Transylvania, Carpathian Ruthenia (Ukraine), and Vojvodina (Serbia). |
| **Romania (4 Jurisdictions)** | **JewishGen Romania** (1.2M+ — **1942 *Tabele Bărbaților*** 20,296 men, Arad/Tecuci/Bucharest censuses, Bessarabia 124k+ births); **Transnistria Deportation Lists**; **Czernowitz-L** (`czernowitz.ehpes.com`, `VERIFIED`); **ANNO** (*Czernowitzer Tagblatt*); **GenealogyIndexer** (`genealogyindexer.org`, `VERIFIED`); **ANR** (*Stare Civilă* 100-yr closure) & *Monitorul Oficial*. | **4-Jurisdiction Border-Jump:** Old Kingdom/*Regat* (civil reg 1865+, pre-1919 stateless/foreign protégés), Bukovina (Austrian ≤1918), Transylvania/Banat (Hungarian ≤1918), Bessarabia (Russian ≤1918). |
| **Netherlands & Belgium** | **OpenArchieven.nl** (live CLI `openarch-nl`, `VERIFIED` — *Stadsarchief Amsterdam Archiefkaarten*, *Gezinskaarten*, *Paspoortaanvragen*, *Vreemdelingendossiers*, *Westerbork*, Dutch Sephardi *PIG*); **Joods Monument** (`joodsmonument.nl`, `VERIFIED` HTTP 200 — Dutch Shoah memorial reconstructing entire households & street addresses); **Netherlands Red Cross War Archive** (*Nationaal Archief*); **Kazerne Dossin** (`kazernedossin.eu`, `VERIFIED` HTTP 200 — Belgian Mechelen transports); **Belgian *Police des Étrangers*** (alien files at *Archives Générales du Royaume*, Brussels — rich files on prewar Polish/German Jewish immigrants!). | In Belgium, most deported Jews were **foreign nationals** (Polish, German, Austrian) who moved to Antwerp/Brussels in the 1920s–30s — *Police des Étrangers* dossiers often contain photographs, parents' names, and exact Eastern European birthplaces! |
| **France (Occupied & Vichy)** | **Mémorial de la Shoah** (`ressources.memorialdelashoah.org`, `VERIFIED` HTTP 200 — Drancy, Pithiviers, Beaune-la-Rolande, Gurs, Rivesaltes, *Fichier Juif*, *Wall of Names*); **OSE (*Œuvre de Secours aux Enfants*)** archives & **Hidden Children (*enfants cachés*)** files; **Archives Départementales** (*État Civil* 1792+ online free); **Serge Klarsfeld *Mémorial de la Déportation***. | **Hidden Children & False Identity Bridging:** Thousands of Jewish children in France survived under fabricated non-Jewish names in convents, rural farms, or Swiss-border rescues. Bridge via **OSE case files**, postwar *Tribunal Civil* identity-restoration judgments, and **Arolsen Child Search Branch** files! |
| **Italy & Aegean/Libyan Colonies** | **CDEC Digital Library** (live CLI `cdec`, `VERIFIED` — Italian, Rhodes & Libyan Jewish authority files, *Libro della Memoria*, Fossoli, Risiera di San Sabba); **1938 *Censimento degli Ebrei***; **Antenati / *Stato Civile***; **Comunità Ebraiche** (Rome, Milan, Venice, Livorno, Trieste, Turin). | Trieste/Fiume/Gorizia were **Austrian until 1918** (check DÖW & Habsburg records too!). Rhodes & Cos were Italian-ruled until 1943 → deported July 1944 to Auschwitz (check both CDEC and Greek archives!). |
| **Greece, Yugoslavia & Balkans** | **Jewish Museum of Greece** & **KIS** (Salonika 1943 deportations — ~95% murdered; Corfu, Ioannina Romaniote Jews, Athens); **Yad Vashem / Arolsen** (Jasenovac camp in Croatia, Sajmište/Belgrade, Sarajevo, Monastir/Bitola & Skopje deported by Bulgarian authorities to Treblinka in March 1943). | Distinguish **Sephardi (Ladino)** communities (Salonika, Rhodes, Sarajevo, Monastir) from **ancient Greek-speaking Romaniote** communities (Ioannina, Arta, Chalkis) — different naming & liturgical traditions! |
| **Denmark, Norway & Sweden** | **Danish Oct 1943 Rescue:** **Riksarkivet (Swedish National Archives)** Aliens Commission (*Statens utlänningskommission*) refugee registration cards (~7,200 Danish Jews + 700 non-Jewish relatives rescued to Sweden!); **Norway:** *S/S Donau* (Nov 1942) deportation lists & **HL-senteret** (Oslo); **Spring 1945 Swedish Red Cross *White Buses*** camp-liberation lists. | Swedish refugee cards from Oct 1943–1945 are extraordinarily detailed (birthplace, parents, Danish address, exact crossing boat/port, relatives in Sweden!). |

---

## Part C — Global Mizrahi, Sephardi, Maghrebi, Ethiopian, Indian & Escape-Corridor Jewry

Jewish families outside Europe have completely distinct record ecosystems — **do not run Ashkenazi assumptions here**:

1. **Libya (Tripoli *Hara*, Benghazi, Jebel Nafusa — Gharyan, Yafran, Tigrinna):**
   - **Golden Rule (`DOCUMENTED`):** Research happens in **Rome, London, New York, Jerusalem, and Paris — NOT Libya**, routed by **1938–1951 Nationality**:
     - *Libyan/Italian nationals* → 1938 Racial Laws & 1942 desert deportation to **Giado** → **CDEC** (live CLI `cdec`), **JDC Archives**, **Arolsen**, **NLI CAHJP URO BEG reparation files**, and **Livorno/Antenati** for *Grana* merchant lines.
     - *British passports/protégés* → Interned in Italy Jan 1942 → deported to **Bergen-Belsen** & Austria → **Arolsen**, **CDEC**, **UK TNA `FO 160` / `FO 1015`**.
     - *French/Tunisian nationals* → Trucked to Tunisia/Algeria → French/Tunisian archives & **AIU Paris**.
   - **Critical Traps:** Watch for **1948–1951 IRO Italian DP Camp false European birthplaces** (e.g., *Sofia, Bulgaria* claimed to bypass IRO North-African exclusion!), use **Israeli moshav origin-village clustering** (Gharyan → *Porat/Alma*, Zliten → *Zetan/Shalva*, Khoms → *Ben Zakai*, Tripoli/Benghazi → *Netanya/Bat Yam/Or Yehuda*), and **NLI *Ketubbot*** + **Or Shalom** Bat Yam for pre-1911 depth.
2. **Tunisia, Algeria & Morocco (Maghreb):**
   - **Algeria (HUGE ADVANTAGE):** The **1870 Crémieux Decree** granted French citizenship to Algerian Jews → civil births, marriages, and deaths (1830s–1920s) are **digitized free on French ANOM** (`anom.archivesnationales.culture.gouv.fr` — note occasional TLS timeouts to automated bots; use browser!). During **1940–1942 Vichy France abrogated the Crémieux Decree** and interned Algerian/foreign Jews in labor camps (*Bedeau*, *Djelfa*, *Hadjerat M'Guil*) → check **Arolsen** & **Mémorial de la Shoah**!
   - **Tunisia:** **German occupation Nov 1942 – May 1943** forced ~5,000 Tunisian Jews into labor camps (*Bizerte*, *Sfax*, *Nabeul* — check **Yad Vashem**, **Arolsen**, and postwar German *BEG* claims!). Pre-1956 records sit in **ANOM** (French Protectorate citizens), **Ben Zvi Institute** (e.g., Tunis Portuguese Jewish *Grana* marriage register 1843–1854), **AIU Paris**, and community *Ketubbot*.
   - **Morocco:** 1940–42 Vichy labor camps (*Bou Arfa*, *Berguent*), **AIU Paris** school rolls (huge coverage across Tangier, Tetouan, Casablanca, Fes, Marrakesh, Meknes, Mogador/Essaouira), **JDC Archives** & **CZA** (*Operation Yachin* 1961–64 emigration), *Ketubbot*, and Spanish civil records for Northern Morocco/Melilla/Ceuta.
3. **Egypt, Iraq, Yemen/Aden, Syria, Lebanon, Iran & Ottoman Turkey:**
   - **Egypt:** **Yeshiva University *Jamie Lehmann Memorial Collection*** (`DOCUMENTED` via CJH guide — Cairo Jewish community vital registers **1886–1961**!), **Bassatine Cemetery** Cairo, **AIU Paris**, **UK TNA consular registers** (many Alexandrian/Cairene Jews held British, French, Italian, or Greek nationality!), and **JDC / HIAS / CZA** files for the 1948–1956 expulsions.
   - **Iraq:** 1941 *Farhud* pogrom, **1950–51 *Operation Ezra & Nehemiah*** (~120,000 airlifted after denaturalization), **Babylonian Jewry Heritage Center** (Or Yehuda, Israel), **AIU Paris** (Baghdad/Basra/Mosul schools), **Israel State Archives** & **CZA** immigration lists, **Baghdadi diaspora bridges** in Mumbai/Kolkata/Singapore/Shanghai/London!
   - **Yemen & Aden:** **1949–50 *Operation Magic Carpet*** (~49,000 airlifted via Aden Hashed camp), **JDC Archives** (financed camp & airlift), **CZA / Israel State Archives** (including **declassified Yemenite, Mizrahi & Balkan Children Affair files** opened online by the Israel State Archives!).
   - **Syria, Lebanon, Palestine & Ottoman Empire:** **Ottoman *Nüfus* Population Registers** (for Palestine 1876–1917 digitized at **Israel State Archives** & **FamilySearch Collection `4496121`**, `VERIFIED` + **IGRA** `genealogy.org.il/ottoman/`); **SephardicGen** (`sephardicgen.com`), **AIU Paris** (Aleppo, Damascus, Beirut, Izmir, Istanbul), **NLI *Ketubbot***, and **Syrian Jewish diaspora** registers in Brooklyn, Mexico City, Buenos Aires, and São Paulo.
   - **Iran:** *AIU Paris* schools (Tehran, Isfahan, Shiraz, Hamadan), post-1979 diaspora naturalization/emigration records, plus the **1942–43 *Tehran Children*** transit route (Polish Jewish child refugees evacuated via USSR → Iran → Palestine; documented in CZA & JDC!).
4. **Ethiopia (*Beta Israel*), Central Asia (Bukharan, Georgian, Mountain *Kavkazi*), India & Western Sephardim:**
   - **Ethiopia (*Beta Israel*):** Traditional 7-generation oral patronymic naming (*Given Name + Father + Grandfather...* — no Western hereditary surname prior to Israeli absorption!); **1984 *Operation Moses*** (Sudan refugee camps) & **1991 *Operation Solomon*** → **Jewish Agency / CZA**, **JDC**, and **Israeli Ministry of Aliyah** absorption records.
   - **India (*Bene Israel* Konkan/Mumbai, *Cochin* Kerala, *Baghdadi* Kolkata/Mumbai):** Pair directly with **`indian-south-asian-genealogy`** (live `fibis` CLI for British-era military/civil rolls + synagogue registers in Mumbai/Kolkata/Cochin + *Bene Israel* `-kar` village surnames!).
   - **Western Sephardim (Amsterdam, London, Hamburg, Suriname, Curaçao, Jamaica, Barbados, Early America):** Live **`openarch-nl`** CLI for **Amsterdam Portuguese Jewish (*PIG*)** & **Suriname/Curaçao (*Jodensavanne*)** registers; **Bevis Marks Synagogue** (London) & **JCR-UK** (`jewishgen.org/jcr-uk/`).
5. **Holocaust-Escape Corridors (Americas, Shanghai, Australia, South Africa):**
   - **Shanghai Ghetto (1938–1949):** ~18,000–20,000 German, Austrian, and Polish Jewish refugees (visa-free entry!). Search **JDC Archives Shanghai Lists**, **1944 Japanese-era *Emigranten Adressbuch***, **USHMM Shanghai Refugee Lists**, and **Arolsen / IRO** postwar resettlement files (to US, Israel, Australia, Canada).
   - **Latin America:** **Argentina** (*CEMLA* 4M+ arrivals — CAPTCHA-gated browser search; *AMIA* burials; Baron Hirsch *JCA* colonies like Moisés Ville); **Brazil** (*Arquivo Nacional SIAN* & *Museu da Imigração de São Paulo*); **Dominican Republic** (*Sosúa* agricultural settlement, 1940+ JDC/DORSA files); **Cuba** (Havana JDC transit files & *MS St. Louis*); **Bolivia, Uruguay, Chile, Mexico**.
   - **South Africa & Australia:** **JewishGen SA-SIG** (Litvak-heavy migration!); **National Archives of Australia (NAA)** (*Dunera Boys* 1940 internment & postwar DP immigration files).

---

## Part D — Dedicated Holocaust & Displaced Jewish Family Reunification Workflow

Use `uv run scripts/jewish_archives_cli.py reunify-plan` AND pair with **`family-reunification-and-tracing-bridge`** whenever trying to **locate lost branches or reunite separated families**:

1. **Reverse-Trace Yad Vashem *Pages of Testimony* Submitters:** Search every surname + town variant, pull **all** Pages of Testimony, and build a table of `(Submitter Name, Relationship to Victim, Year Submitted, City/Country)`. Many living branches discovered each other decades after the Shoah solely because two cousins independently filed Pages for the same murdered grandmother!
2. **Arolsen Archives Child Search Branch (*Kinder-Suchdienst*) & Formal Tracing Request:** Over **64,000 tracing files (1945–1951)** document unaccompanied, orphaned, hidden, and *Lebensborn*-abducted children — including the **August–September 2026 digital reconnection with the Central Zionist Archives** restoring tracing files of orphaned children evacuated to Palestine. Submit a **free formal tracing request** to Arolsen (`arolsen-archives.org`) even if online search returns zero.
3. **Contact Official Mediated Humanitarian Tracing Bureaus (NEVER dox or cold-ambush living individuals!):**
   - **Magen David Adom International Tracing Unit** (`https://www.mdais.org/en/redcross/tracing-services`, `VERIFIED`) — legal successor to Israel's Jewish Agency *Search Bureau for Missing Relatives* (*HaMador LeChipus Krovim*); still actively locates living relatives in Israel & worldwide and mediates first contact!
   - **ICRC Central Tracing Agency / Restoring Family Links** (`https://familylinks.icrc.org/`, `DOCUMENTED`) — still resolves WWII & modern conflict tracing requests from its Geneva archives.
   - **German Red Cross Tracing Service (*DRK Suchdienst*)** (`https://www.drk-suchdienst.de/`, `VERIFIED` HTTP 200) — WWII displacement, POW, and forced-separation tracing.
   - **Central Zionist Archives (*CZA*)** (`zionistarchives.org.il`) — original *Search Bureau for Missing Relatives* & *Aliyah* lists.
   - **HIAS & JDC Central Location Index (CLI)** — WWII/postwar joint tracing registry linking seekers in America/Palestine with survivors in Europe.
4. **Search Historical Missing-Relatives Classifieds & Opt-In Registries:**
   - ***Aufbau* ("Gesucht Wird" columns, New York, 1934–2004):** Digitized via the German National Library (*Exilpresse*) and Leo Baeck Institute (*DigiBaeck*) — thousands of German/Austrian/Central European refugees placed classified ads looking for missing siblings and parents!
   - **JewishGen Family Finder (`JGFF`)** & **Tracing the Tribe / regional SIGs:** Opt-in researcher matching where living descendants explicitly consent to contact.
5. **Hidden Children (*Enfants Cachés*), False-Name Conversions & *Kindertransport* Bridge:**
   - Never search only the current surname — reconstruct the **wartime alias**, the **convent/orphanage/foster town**, and the **rescue network** (OSE in France, *Comité de Défense des Juifs* in Belgium, *Żegota* in Poland, *Kindertransport* UK TNA `HO 294` + World Jewish Relief).
   - Pair documentary clues with **opt-in autosomal DNA** (remembering endogamy: filter by **longest shared segment ≥ 15–20 cM** first!).

---

## Traps & Myths Firewall (Global)
1. **"All records were destroyed in the Holocaust":** False — state-held metrical books, *Meldezettel*, *Archiefkaarten*, restitution files, DP cards, and Soviet evacuation lists survived unevenly by town. Always check **Routes to Roots** and Arolsen/Yad Vashem first.
2. **"Ellis Island officials changed our surname":** False — use `immigrant-name-change-forensics`.
3. **"Pretty surnames were bought / ugly ones forced":** Folk myth unsupported by archival research (Alexander Beider, Johannes Czakai).
4. **Ashkenazi vs. Sephardi naming mix-up:** Do NOT assume a grandparent was deceased if the family is Sephardi/Mizrahi (they regularly name after *living* grandparents!).
5. **Endogamy DNA Inflation:** Ashkenazi and small Sephardi/Mizrahi communities share many tiny distant segments; total cM wildly overstates closeness. Sort by **longest segment** and require documentary convergence.
6. **Living-Privacy & Trauma Ethics:** Never publish or scrape living contact information. Route living family reunification through mediated agencies (**MDA, ICRC, Arolsen, DRK**) or opt-in registries.

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/jewish_archives_ratelimit.lock`). Never bypass CAPTCHAs, Cloudflare gates, or logins.

## Spatio-Temporal Diaspora & Uncertainty Mapping (3,000-Year Context)

When mapping a Jewish family's multi-generation journey across shifting empires, expulsions, Shoah deportations, and postwar refuge (e.g., Galicia/Pale → Vienna/Antwerp → New York/Israel, or Iraq/Yemen/Libya/Iran → Israel/Americas), pair this skill with `interactive-family-tree-builder` (`build-migration-map`):
- **Encode Event Causality Honestly:** Separate voluntary economic migration (`migration`, blue), asylum/Aliyah/resettlement (`refuge`, green), pogroms/expulsions/Shoah deportations (`persecution`, red), wartime dislocation (`war`, orange), communal institution building (`community`, teal), and stationary families whose town changed countries (`sovereignty_shift`, gold).
- **Never Fake Missing Precision or Counts:** Use `precision: "region"` (dashed hollow ring) when only a gubernia/region is known, `uncertain: true` (`✦` starburst) for memory-only leads (e.g., single Page of Testimony or Yizkor recollection), and `precision: "estimated_border"` for shifting Pale/Galician/Bessarabian borders.
