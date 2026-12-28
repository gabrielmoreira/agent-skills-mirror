---
name: middle-eastern-armenian-romani-and-post-soviet-genealogy
description: >-
  Evidence-first genealogy and family-reunification workflow for severely
  persecuted, stateless, and border-displaced communities across Eurasia and
  the Middle East: Armenian, Assyrian & Anatolian/Pontic Greek survivors of
  the 1915–1923 Genocide & Population Exchange (Houshamadyan, League of Nations
  Nansen Passports / French OFPRA, Near East Relief orphan rolls, Ottoman
  Nüfus, 1923 Greek GAK refugee compensation dossiers); Romani & Sinti victims
  of the Nazi Porajmos (Auschwitz-Birkenau Zigeunerfamilienlager Hauptbücher,
  live Austria DÖW JSON CLI, Arolsen Archives, Bundesarchiv RHF files,
  Heidelberg Documentation Centre, Brno Museum of Romani Culture); Arab,
  Levantine, Palestinian & North African Muslim/Christian lineages (Israel
  State Archives & FamilySearch 4496121 Ottoman Nüfus 1876–1917, UNRWA ~30M
  refugee family files, Mahjar pre-1920 "Turkey/Syria" manifest trap, Eastern
  Christian registers); and Post-Soviet, Slavic, Baltic, Caucasus &
  Volksdeutsche deportees (International Memorial / OpenList 3M+ Soviet
  repression biographies, Pamyat Naroda, Arolsen Ostarbeiter, EWZ 4-generation
  Sippenfragebogen pedigrees).
---

# Armenian, Assyrian, Pontic Greek, Romani/Sinti (*Porajmos*), Levantine/Arab & Post-Soviet Displaced Genealogy

## Overview
Millions of families across the former Ottoman, Habsburg, and Russian/Soviet empires experienced **genocide, statelessness, mass ethnic deportation, forced labor, or population exchange** in the 20th century — leaving almost no continuity in a single modern state's civil registry. This skill routes four of the hardest global record landscapes directly to the exact surviving primary collections and mediated reunification agencies.

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/global_displaced_cli.py`)
- Pair with `family-reunification-and-tracing-bridge`, `jewish-holocaust-and-diaspora-genealogy`, and `immigrant-name-change-forensics`.

## Quick Start
```bash
# 1. Live query of Austria's DÖW Opferdatenbank JSON API (documents Austrian Romani & Sinti Porajmos victims too!)
uv run scripts/global_displaced_cli.py doew-romani \
  --lastname "Stojka" --limit 15 --output /tmp/doew_romani.json

# 2. Route Armenian/Assyrian/Pontic Greek, Romani/Sinti Porajmos, Arab/Levantine/Mahjar, or Post-Soviet/Volksdeutsche research
uv run scripts/global_displaced_cli.py route-community \
  --community armenian-assyrian-pontic-greek --region "Harput / Aleppo" --output /tmp/route_armenian.json
```

---

## Part A — Armenian, Assyrian & Anatolian/Pontic Greek Survivors (1915–1923)

1. **Pre-1915 Ottoman Village Reconstruction (*Houshamadyan* — `https://www.houshamadyan.org/home.html`, `VERIFIED`):**
   - Reconstructs Ottoman Armenian life vilayet-by-vilayet (*Harput/Mamuretülaziz, Van, Erzurum, Bitlis, Diyarbakır, Sivas, Adana/Cilicia*) using family memory books (*houshamadyans*), 1840s–1914 Ottoman population lists, and diaspora photographs.
   - **Ottoman *Nüfus* Registers (1830s–1914):** Surviving Ottoman state household registers held in the **Ottoman Archives (BOA, Istanbul)** and Turkish *e-Devlet* (for descendants with Turkish citizenship) list households by *mahalle* (quarter) and *millet* (religious community).
2. **Post-1915 Orphanages, Statelessness & Diaspora Corridors (Reunification Spine):**
   - **Near East Relief (NER) Orphanage Files (1915–1930):** Over 132,000 Armenian, Greek, and Assyrian orphans passed through NER orphanages in **Aleppo, Beirut, Antelias, Jerusalem, Athens/Syros, and Alexandropol (Gyumri)**; admission logs often record the child's pre-1915 village and surviving/murdered parents!
   - **League of Nations *Nansen Passports* & French OFPRA (`ofpra.gouv.fr`, `DOCUMENTED`):** For the ~65,000+ stateless Armenian refugees who settled in **France** (Marseille, Lyon, Paris), OFPRA stateless refugee dossiers (*dossiers de réfugiés arméniens*) contain **hand-drawn family histories, Nansen passport photos, parents' names, and exact Ottoman birth villages**!
   - **1923 Greek–Turkish Population Exchange (*GAK* — General State Archives of Greece, `DOCUMENTED`):** Over **1.2 million Anatolian & Pontic Greek refugees** filed **Refugee Compensation Dossiers (*Fakeli Prosfygon* / Exchangeable Property Claims)** naming their exact Asia Minor/Pontus village, parents, real estate, and resettlement town in Greece!
   - **US/Americas *Mahjar* Trap:** Pre-1923 Armenian, Assyrian, and Greek immigrants frequently appear on US/Argentine/Brazilian manifests under `"Turkey in Asia"` or with Turkish-suffix surnames (`-ian/-yan`, `-oglu`, `-idis/-iadis`) shortened or altered on arrival.

---

## Part B — Romani & Sinti Victims of the Nazi *Porajmos* (1933–1945)

1. **Auschwitz-Birkenau *Zigeunerfamilienlager* Original *Hauptbücher* (`VERIFIED` via `auschwitz.org/en/museum/about-the-available-data/sinti-and-roma`):**
   - Prisoners risked their lives to **bury and preserve two original SS "Main Books" (*Hauptbücher*)** of the Gypsy Family Camp (Section `B-IIe`, Feb 1943 – Aug 2, 1944), documenting **~20,946 Romani and Sinti men, women, and children** (with Z-tattoo numbers, birth dates, birthplaces, transport origins, and death dates — plus the 2,897 murdered on the night of August 2, 1944!).
   - Query directly via the **Auschwitz-Birkenau State Museum Archives** (`auschwitz.org`).
2. **Austria DÖW Opferdatenbank (Live JSON CLI `doew-romani`, `VERIFIED`):**
   - Documents Austrian **Romani & Sinti victims** from Vienna, Burgenland (*Lackenbach* camp), and Styria deported to Łódź (*Litzmannstadt*) and Auschwitz-Birkenau!
3. **Arolsen Archives, Bundesarchiv RHF & Specialist Centres (`DOCUMENTED`):**
   - **Arolsen Archives** (`arolsen-archives.org`): Camp cards, forced-labor lists, and postwar tracing files — submit a **free formal inquiry**!
   - **German *Bundesarchiv* (R 165 — *Rassenhygienische Forschungsstelle* / RHF):** Paradoxically, Nazi racial bureaucrats compiled massive multi-generation Sinti/Romani family charts to enforce persecution; today those archival files are **strictly access-controlled for privacy** and can be requested by direct descendants or via the **Documentation and Cultural Centre of German Sinti and Roma (Heidelberg)**.
   - **Museum of Romani Culture (Brno, Czechia)** & **Holocaust.cz**: Document Czech/Moravian Romani victims interned at **Lety u Písku** and **Hodonín u Kunštátu** before deportation to Auschwitz!
4. **Critical Naming Trap:** Romani/Sinti families often used an internal **Romani name** alongside a civil surname (sometimes alternating between mother's and father's surnames if marriages were customary rather than civil). Always cross-check exact birth dates + home districts!

---

## Part C — Arab, Levantine, Palestinian & North African Muslim/Christian Lineages

1. **Ottoman *Nüfus* Population Registers (1876–1917 — Digitized!):**
   - For **Historic Palestine (and overlapping Levantine districts)**, the **Israel State Archives (ISA)** Ottoman *Nüfus* books (**1876–1917**) are digitized free on **FamilySearch Collection `4496121`** (`https://www.familysearch.org/en/search/collection/4496121`, `VERIFIED`) and indexed in part via **IGRA** (`genealogy.org.il/ottoman/`, `VERIFIED`) — recording **Muslim, Christian, and Jewish households** by town, house number, father's name, birth year, and *millet*!
2. **UNRWA Refugee Family Archives (`VERIFIED` via `un.org/unispal/en/document/unrwa-press-release-05sep25`):**
   - **Nearly 30 million digitized historical files** document **~6 million registered Palestine refugees** across generations (1948–present), linking multi-generation family registration cards directly back to **pre-1948 villages and towns**! Access to personal family files is restricted to registered family members through UNRWA family-file requests.
3. **The *Mahjar* (Syrian, Lebanese & Palestinian Diaspora 1880–1930) Manifest Trap:**
   - Before 1920, emigrants from Mount Lebanon, Syria, and Palestine arrived in the US, Brazil (*Museu da Imigração*), Argentina (*CEMLA*), Mexico, and Australia listed as **`"Turkey"`, `"Turkey in Asia"`, or `"Syria"`** (even if from modern Lebanon, Palestine, or Jordan!).
   - **Naming Shift:** Traditional Arabic naming (`Given + Father's Given + Family/Clan`) often caused US clerks to turn the **father's given name** into the family's new American surname (`Boutros`, `Hanna`, `Mansour`, `Elias`, `Joseph`, `Abraham`) — trace both the original clan name (*`Al-` / `El-` / `Abi-` / `Abu-`*) and the patronymic!
   - **Christian Levantine Registers:** **Maronite, Melkite Greek Catholic, Greek Orthodox, and Syriac** parish baptism/marriage registers (Mount Lebanon, Damascus, Aleppo, Bethlehem, Nazareth, Ramallah, Jerusalem) often survive back into the 18th–19th centuries and preserve exact village ties!

---

## Part D — Post-Soviet, Slavic, Baltic, Caucasus & *Volksdeutsche* Deportees

1. **Soviet Political Repression & Mass Deportations (1917–1991):**
   - **International Memorial Society / *OpenList* (`DOCUMENTED` via 2026 Taylor & Francis audit):** Over **3 million short biographies** of victims arrested, executed, or exiled to Siberia/Kazakhstan (covering ~1/4 of the estimated 10–11.5M victims — including Ukrainians, Russians, Poles, Balts, Crimean Tatars, Chechens, Ingush, Volga Germans, Kalmyks, Koreans/*Koryo-saram*, and Jews!). *(Note: `openlist.wiki` may return HTTP 403/DNS errors from some cloud IPs — check interactively via browser or mirror archives.)*
   - **Ukrainian, Baltic & Polish Open State Archives:** Unlike Russia's increasingly restricted FSB archives, **Ukraine (SBU Archive), Lithuania (LYA), Latvia (LNA), Estonia (Rahvusarhiiv), and Poland (IPN)** have opened vast NKVD/KGB repression and deportation files to descendants worldwide!
2. **WWII Red Army & Nazi Forced Laborers (*Ostarbeiter*):**
   - ***Pamyat Naroda* & *OBD Memorial*** (Russian Ministry of Defense WWII databases — millions of Red Army soldier award citations, casualty reports, and next-of-kin addresses across all 15 Soviet republics!).
   - **Arolsen Archives:** Millions of Soviet, Ukrainian, Belarusian, Polish, and Yugoslav ***Ostarbeiter*** forced-labor registration cards and postwar DP resettlement cards (CM-1/IRO).
3. **Ethnic Germans in Eastern Europe (*Volksdeutsche* — Black Sea, Volga, Bessarabia, Volhynia, Banat):**
   - **EWZ (*Einwandererzentralstelle*) Files (NARA & Bundesarchiv):** During 1939–1945 resettlement, Nazi bureaucrats forced ~2.9 million ethnic Germans from Russia, Ukraine, Bessarabia, Bukovina, Poland, and the Baltics to complete ***Sippenfragebogen* (4-generation pedigree questionnaires)** with birthdates, villages, and photographs! Pair with **GRHS** (*Germans from Russia Heritage Society*) and **Black Sea German Research**.

## Traps & Myths Firewall
1. **Never assume `"Turkey"` on a pre-1920 manifest means ethnic Turkish:** It routinely denotes Armenian, Assyrian, Pontic Greek, Lebanese, Syrian, Palestinian, or Sephardic Ottoman subjects!
2. **Never treat Nazi racial charts (RHF/EWZ) uncritically:** They contain genuine vital dates/pedigrees extracted under coercion, mixed with pseudoscientific racial ideology — extract only verifiable vital/geographic facts and corroborate independently.
3. **Respect privacy of living Romani/Sinti, Palestinian refugee, and repression-survivor families:** Never expose living personal files; route living reunification through **ICRC Restoring Family Links** and official agencies.

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/global_displaced_ratelimit.lock`).
