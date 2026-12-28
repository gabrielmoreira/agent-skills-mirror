---
name: finnish-sami-baltic-finnic-and-arctic-indigenous-genealogy
description: >-
  Evidence-first, sovereignty-respecting genealogy protocol for Finnish (incl.
  Ceded Karelia Siirtokarjalaiset, Savonian/Forest Finns, Tornedalians, and
  Ingrian Finns), Sámi across all four countries of Sápmi (Norway, Sweden,
  Finland, Kola Peninsula Russia), Kven, Greenlandic Inuit (Kalaallit),
  Canadian Inuit, and Alaska Native (Inupiat, Yup'ik, Unangax̂/Aleut, Alutiiq,
  Tlingit/Haida/Tsimshian, Athabascan) lineages. Covers 1940/1944 Ceded Karelia
  420k evacuee parish recovery (Katiha/Mikkeli & Siirtokarjalaisten tie),
  1906 & 1935 Swedish-to-Finnish Sukunimenmuutos Fennicization, Western
  talonnimi farm names vs Eastern hereditary -nen surnames, Ingrian Lutheran
  parish & deportation records, Sámi siida & Fornorsking surname suppression,
  Danish Rigsarkivet Greenlandic kirkebøger & censuses, Library of Congress
  Alaskan Russian Church Archives & WWII Unangax̂/Aleut evacuation, Canadian
  Inuit Disc Numbers & Project Surname, and strict Indigenous Sovereignty,
  Living-Privacy & Anti-Commercial-DNA firewalls. Bundles a 100% stdlib
  Python 3.10+ CLI with 4 verified live HTTP-200 APIs and 3 deterministic
  forensic/routing subcommands.
---

# Finnish, Sámi, Baltic-Finnic & Arctic Indigenous Genealogy

## Overview

Circumpolar Fenno-Scandian and Arctic genealogy spans overlapping empires, forced border closures, wartime evacuations, state assimilation campaigns, and deeply documented parish/mission/federal archives. Researchers consistently hit brick walls unless they navigate **seven structural realities**:

1. **1940/1944 Ceded Karelia (*Luovutettu Karjala*) Evacuations:** Over **420,000 Karelian evacuees (*siirtokarjalaiset*)** fled the Karelian Isthmus, Ladoga Karelia, Petsamo, and eastern Salla/Kuusamo. Their evacuated Lutheran and Orthodox church books sit in Finland (**Kansallisarkisto Mikkeli Branch** & **Katiha**), while the **1945 Land Acquisition Act (*Maanhankintalaki*)** resettled each parish into specific recipient municipalities across southern, western, and central Finland.
2. **Finnish West-vs-East Surname Divide & 1906/1935 Fennicization:** Western Finland used patronymics + shifting residence farm names (*talonnimi*), whereas Eastern Finland (Savonia & Karelia) held hereditary `-nen` surnames since the 1500s. Meanwhile, the **1906 Snellman Centenary** and **1935 Kalevala Centenary** campaigns Fennicized tens of thousands of Swedish surnames (`Forsman → Koskinen`, `Lindholm → Lehtonen`, `Stenberg → Kivimäki`), and pre-1900 church books recorded Finnish given names in **Swedish** (`Juho → Johan`, `Heikki → Henrik`).
3. **Ingrian Finns (*Inkeriläiset*):** Descendants of 17th-century Finnish Lutherans around St. Petersburg (*Inkeri*) were never part of interwar Finland; they endured 1929–1942 Soviet deportations, 1943–1944 evacuation via Klooga (Estonia) to Finland, post-war Soviet return, and 1990 *paluumuuttaja* repatriation.
4. **Sámi Across Four Countries (*Sápmi*) & *Fornorsking*:** Traditional *siida* seasonal territories were fractured by the **1751 Lapp Codicil**, **1852 Norway–Russia/Finland border closure**, and **1889 Sweden–Finland border closure**, while **Norwegianization (*Fornorsking*)** and boarding schools suppressed Sámi names (`Biera → Peder`, `Máret → Marit`) beneath Nordic patronymics or farm addresses.
5. **Kven, Tornedalians (*Meänmaa*) & Forest Finns (*Metsäsuomalaiset*):** Three distinct Baltic-Finnic migration corridors sit inside Swedish *Riksarkivet* and Norwegian *Digitalarkivet / NB.no* — requiring careful separation of 19th-century Norwegian clerical `"Fin"` labels (used ambiguously for both Sámi and Kven).
6. **Greenlandic *Kalaallit* & Canadian Inuit:** Greenland's *Rigsarkivet* preserves continuous Lutheran and Moravian *kirkebøger* back to 1721/1733 alongside 1834–1921 censuses and 1973 orthography shifts (`Godthåb → Nuuk`), whereas Canadian Inuit pre-1970 records require bridging **Disc Numbers (`E-` / `W-` numbers, 1941–1971)** and **Project Surname (1969–1972)** alongside Labrador Moravian registers (1771+).
7. **Alaska Native Peoples:** Bridging 19th–20th century **Library of Congress Alaskan Russian Church Archives (1816–1936)** metrical books, **NARA RG 75** BIA School/Reindeer/Allotment files, **1900–1950 Special Indian Census Schedules**, and **WWII *Unangax̂* (Aleut) Evacuation & Internment (1942–1945)** records at Funter Bay, Southeast Alaska, and the Pribilof Islands.

> **NON-NEGOTIABLE INDIGENOUS SOVEREIGNTY & ANTI-COMMERCIAL-DNA FIREWALL:**
> 1. **Citizenship & belonging are determined EXCLUSIVELY by sovereign Nations and communities:** Sámi Parliament (*Sametinget*) electoral-roll criteria (Norway/Sweden/Finland), Federally Recognized Alaska Native Tribes & ANCSA Corporations, Inuit Land Claims Organizations (*Nunavut Tunngavik*, *Makivik*, *Inuvialuit*, *Nunatsiavut*), and Greenlandic *Folkeregister* / community kinship — **NEVER** by an AI agent, online tree, or commercial DNA percentage!
> 2. **Commercial autosomal DNA ethnicity ("Finnish/Scandinavian/Indigenous Americas %") CANNOT establish Sámi, Kven, Inuit, or Alaska Native enrollment or legal status.**
> 3. **Trauma-Informed Care:** Research in Ceded Karelia, Ingria, Sámi *Fornorsking* boarding schools, WWII *Unangax̂* internment camps, and Canadian Inuit relocations/sanatorium removals frequently surfaces forced displacement and child mortality. Handle all records with respect and strict living-privacy protection.

> **Companion Skills:** Pair with [`nordic-scandinavian-genealogy`](../nordic-scandinavian-genealogy/SKILL.md), [`indigenous-native-american-and-first-nations-genealogy`](../indigenous-native-american-and-first-nations-genealogy/SKILL.md), [`russian-ukrainian-belarusian-and-baltic-genealogy`](../russian-ukrainian-belarusian-and-baltic-genealogy/SKILL.md), [`us-vital-census-bridge`](../us-vital-census-bridge/SKILL.md), [`canadian-australian-nz-commonwealth-genealogy`](../canadian-australian-nz-commonwealth-genealogy/SKILL.md), and [`evidence-citation-and-gps-proof-writer`](../evidence-citation-and-gps-proof-writer/SKILL.md).

---

## Dependencies

- `uv` (to run `scripts/arctic_finnic_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, guarded by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/arctic_finnic_ratelimit.lock`).

---

## Quick Start (`uv run`)

```bash
# 1. Live Sweden Riksarkivet CC0 (Swedish Sámi, Tornedalians, Forest Finns, pre-1809 Finland)
uv run scripts/arctic_finnic_cli.py riksarkivet-finnic-sami \
  --scope swedish-sami --place "Jukkasjärvi" --limit 5 --output /tmp/ra_sami.json

uv run scripts/arctic_finnic_cli.py riksarkivet-finnic-sami \
  --scope forest-finns-varmland --place "Fryksände" --limit 5 --output /tmp/ra_forest_finns.json

# 2. Live National Library of Norway (Sámi, Kven, Finnmark/Troms bygdebøker & newspapers)
uv run scripts/arctic_finnic_cli.py nb-no-sami-kven \
  --query "Kautokeino" --scope sami-sapmi --media-type "bøker" --limit 5 --output /tmp/nb_sami.json

uv run scripts/arctic_finnic_cli.py nb-no-sami-kven \
  --query "Vadsø" --scope kven-ruija --limit 5 --output /tmp/nb_kven.json

# 3. Live NARA Catalog v3 (Alaska Territory censuses, BIA Alaska Native, Aleut WWII, Finnish-American)
uv run scripts/arctic_finnic_cli.py nara-alaska-arctic \
  --query "Pribilof" --scope russian-orthodox-aleut-wwii --limit 5 --output /tmp/nara_aleut.json

uv run scripts/arctic_finnic_cli.py nara-alaska-arctic \
  --query "Finnish Michigan" --scope finnish-american-upper-midwest --limit 5 --output /tmp/nara_finn.json

# 4. Live Internet Archive (Finnish/Karelian, Sámi/Kven, Greenlandic, Inuit & Alaska sources)
uv run scripts/arctic_finnic_cli.py ia-arctic-finnic \
  --query "Greenland" --scope greenland-kalaallit-inuit --limit 5 --output /tmp/ia_greenland.json

# 5. Deterministic Ceded Karelia, Petsamo & Salla Evacuee Parish Router (41 parish entries)
uv run scripts/arctic_finnic_cli.py karelian-evacuee-router \
  --parish "Sortavala" --output /tmp/karelia_sortavala.json

# 6. Deterministic 1906/1935 Fennicization, talonnimi/-nen, Anglicization & Sámi/Kven Decoder
uv run scripts/arctic_finnic_cli.py finnic-surname-fennicization \
  --name "Forsman" --output /tmp/fennic_forsman.json

uv run scripts/arctic_finnic_cli.py finnic-surname-fennicization \
  --name "Mackey" --region finnish-american --output /tmp/fennic_mackey.json

# 7. Deep 7-group Arctic & Baltic-Finnic Archival Router
uv run scripts/arctic_finnic_cli.py route-arctic \
  --group sami-sapmi-four-countries --output /tmp/route_sami.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

Every portal below is strictly marked **`VERIFIED`** (queried live over HTTP 200 by this skill's CLI) or **`DOCUMENTED`** (authoritative archive consulted interactively in a browser, via institutional/Cloudflare-gated portals, or via archival request — never fabricated as live CLI output).

| Archive / CLI Subcommand | Scope & Primary Record Classes | Status | Access & Verification Notes |
|---|---|---|---|
| `riksarkivet-finnic-sami` (`data.riksarkivet.se/api/records`) | **Swedish National Archives (Riksarkivet CC0)** — *Jukkasjärvi, Jokkmokk, Arjeplog, Gällivare, Karesuando* Sámi church books, *Torneå/Övertorneå/Pajala* Tornedalians, Värmland/Dalarna Forest Finns, & pre-1809 Finland Crown/military rolls | `VERIFIED` | Live HTTP 200 JSON API (CC0 1.0, no key). Supports `general`, `births`, `marriages`, and `deeds` modes. |
| `nb-no-sami-kven` (`api.nb.no/catalog/v1/items`) | **National Library of Norway (Nasjonalbiblioteket)** — Finnmark/Troms *bygdebøker*, Sámi periodicals (*Sámi Áigi*, *Nuorttanaste*), Kven books/press (*Ruijan Kaiku*), Qvigstad/Nielsen studies | `VERIFIED` | Live HTTP 200 JSON API (no key). Metadata is global; `NORWAY`-marked Bokhylla scans require Norwegian IP. |
| `nara-alaska-arctic` (`catalog.archives.gov/proxy/v3/records/search`) | **US National Archives Catalog v3** — Alaska Territory censuses (`RG 29`), BIA Alaska Native schools/reindeer/allotments (`RG 75`), WWII *Unangax̂*/Aleut evacuation (`RG 75/126/22` Pribilofs & Funter Bay), & Finnish-American Upper Peninsula/Mesabi (`RG 85/21`) | `VERIFIED` | Live HTTP 200 JSON API (no key). Strips Boolean punctuation for WAF safety and rejects HTML SPA fallbacks. |
| `ia-arctic-finnic` (`archive.org/advancedsearch.php`) | **Internet Archive** — *Meddelelser om Grønland*, Egede/Kleinschmidt, Labrador Moravian accounts, Alaskan Russian Church guides, Qvigstad Sámi works, & Finnish/Karelian local histories | `VERIFIED` | Live HTTP 200 JSON API (no key). Excludes `usfederalcourts` and returns `_djvu.txt` OCR URLs. |
| ***HisKi* (Genealogical Society of Finland)** (`hiski.genealogia.fi`) | Volunteer-transcribed Finnish Lutheran baptisms, marriages, burials & *muuttaneet* (~1600s–1860s/1900) across Finland and pre-war Karelia | `DOCUMENTED` | Authoritative finding-aid index (Cloudflare-gated to scripts). Always verify index hits against original *Astia* / *FFHA* register images! |
| ***FFHA / SSHY* (Suomen Sukuhistoriallinen Yhdistys)** (`sukuhistoria.fi`) | Digitized microfilmed Finnish parish *rippikirjat* (communion books), *lastenkirjat* (children's books), *syntyneet/vihityt/kuolleet*, & military rolls | `DOCUMENTED` | Free public pre-100-year scans + member area for newer microfilms (interactive browser portal). |
| **National Archives of Finland *Astia* & Mikkeli Branch *Katiha* Karelian Database** (`astia.narc.fi`, `katiha.kansallisarkisto.fi`) | **Astia:** High-res color *rippikirjat*, *henkikirjat* (poll tax), SAY (1539–1809), & *tuomiokirjat*. **Katiha (Mikkeli):** Free searchable index of evacuated Ceded Karelia Lutheran & Orthodox records + Ingria | `DOCUMENTED` | Interactive Finnish National Archives portals. Mikkeli holds the physical evacuated books of ~47 ceded Karelian parishes (`100-year` privacy lock on recent books). |
| ***Digitalarkivet* Norway (Finnmark & Troms)** (`digitalarkivet.no`) | 100% free 1865, 1875, 1891, 1900, 1910 & 1920 Norwegian censuses, *Kautokeino/Karasjok/Tana/Nesseby/Vadsø/Alta/Lyngen* ministerial & klokkerbøker, probate *skifter* | `DOCUMENTED` | Free interactive National Archives of Norway portal (respects 60/80/100-year privacy cutoffs). |
| ***Svenska Kyrkböcker* (Riksarkivet Web Viewer)** (`sok.riksarkivet.se/kyrkoarkiv`) | Digitized page images of Swedish *husförhörslängder*, *församlingsböcker*, *flyttningslängder*, & Lappförsamlingar church books | `DOCUMENTED` | Free interactive image viewer paired with the `VERIFIED` `riksarkivet-finnic-sami` search API. |
| **Danish *Rigsarkivet* Greenlandic Church Books & Censuses** (`arkivalieronline.rigsarkivet.dk`) | Digitized Greenlandic Lutheran & Moravian *kirkebøger* (1721/1733–present) and national Greenlandic censuses (`1834, 1840, 1845, 1850, 1855, 1860, 1870, 1901, 1911, 1921`) | `DOCUMENTED` | Free interactive Danish National Archives viewer (plus *Nunatta Katersugaasivia* / Greenland National Archives `nka.gl`). |
| **Library of Congress *Alaskan Russian Church Archives* (1816–1936)** (`loc.gov/collections/alaskan-russian-church-archives/`) | Digitized Russian Orthodox metrical books (baptisms, marriages, burials, confessional lists) for *Unalaska, Kodiak, Sitka, Belkofski, Nushagak, St. Michael, Kenai, Pribilofs & Kuskokwim* | `DOCUMENTED` | Free Library of Congress collection (401 reels; browse/view interactively — many metrical books are in Cyrillic Church Slavonic/Russian). |
| ***LAC Canadian Inuit Disc Numbers & Project Surname*** (`library-archives.canada.ca`, `RG 85`) | **Library and Archives Canada `RG 85`** Northern Affairs files, 1941–1971 Inuit Disc Number (`E-`/`W-`) rolls, *C.D. Howe* Eastern Arctic Patrol lists, & 1969–1972 *Project Surname* cross-references | `DOCUMENTED` | Authoritative Canadian federal records (access restricted for living individuals; coordinate with Inuit Land Claims Organizations & Labrador Moravian archives at MUN). |

---

## Deep Methodology by Lineage & Archive Class

### 1. 1940/1944 Ceded Karelia (*Luovutettu Karjala*) 420k Evacuee Recovery (`karelian-evacuee-router`)
1. **Separate the Two Evacuations:** Families from the Karelian Isthmus, Ladoga Karelia, Petsamo, and eastern Salla/Kuusamo evacuated during the **Winter War (March 1940 Treaty of Moscow)**, often returned home in **1941–1944**, and evacuated permanently in **June–September 1944 (Moscow Armistice)**.
2. **Trace the Evacuated Church Books in Mikkeli & *Katiha*:** Nearly all ~47 ceded Karelian Lutheran and Orthodox parishes successfully evacuated their original *rippikirjat* and vital registers before Soviet occupation. They are centralized at the **National Archives of Finland Mikkeli Branch** (`astia.narc.fi`) and indexed in **Katiha** (`katiha.kansallisarkisto.fi`, `DOCUMENTED`).
3. **Lutheran vs. Orthodox Border Karelia:** In **Salmi (~90% Orthodox)**, **Suistamo (~85% Orthodox)**, **Suojärvi**, **Impilahti**, **Sortavala**, and **Muolaa (Kyyrölä Russian-speaking Orthodox enclave)**, always check **Orthodox metrical books** (*ortodoksinen seurakunta*) alongside Lutheran registers!
4. **Follow the 1945 *Maanhankintalaki* Resettlement Map & *Siirtokarjalaisten tie*:** Under the 1945 Land Acquisition Act, each Karelian parish was assigned specific **recipient municipalities** in western, central, and southern Finland (e.g., *Koivisto → Turku/Varsinais-Suomi*; *Muolaa → Forssa/Lounais-Häme*; *Jaakkima → Seinäjoki/South Ostrobothnia*; *Sortavala → Jyväskylä/Kuopio*; *Salmi → Lapinlahti/Nilsiä*). Look up evacuated farming/resident families in the 4-volume **_Siirtokarjalaisten tie_ (1970–1971)** to bridge pre-war Karelian villages to post-1945 Finnish municipalities.

### 2. 1906 & 1935 *Sukunimenmuutos* Fennicization, Western *Talonnimi* vs. Eastern `-nen` & Anglicization (`finnic-surname-fennicization`)
- **Western vs. Eastern Divide:**
  - **Western Finland** (*Varsinais-Suomi, Satakunta, Häme, Uusimaa, Ostrobothnia*): Used **patronymics + shifting *talonnimi* (farm/croft address)** and military **soldier names (*sotilasnimi*)** until the **1920 *Sukunimilaki***. A tenant farmer (*torppari*) who moved from *Mäkelä* to *Koivula* changed his recorded last name; always anchor individuals by **patronymic + exact birth date + *muuttaneet* (moving-in/out certificates)**.
  - **Eastern Finland** (*Savonia, Karelia, Kainuu*): Used **true hereditary `-nen` surnames** back to the 1500s (`Korhonen, Laitinen, Pulkkinen, Väisänen, Karjalainen`). In 1600s–1800s registers, women frequently carried **`-tar`/`-tär`** female forms (`Korhotar` = daughter/wife of *Korhonen*).
- **1906 & 1935 Fennicization Campaigns (*Sukunimenmuutos*):**
  - On **12 May 1906** (J.V. Snellman centenary), tens of thousands of Finns replaced Swedish or Latinized surnames with Finnish nature/place names in *Suomen Virallinen Lehti* (`Forsman → Koskinen`, `Lindholm → Lehtonen`, `Stenberg → Kivimäki`, `Nyman → Uusitalo`, `Bergström → Vuorinen`, `Grönlund → Viitanen`, `Holm → Saari`). A second wave occurred in **1935** (Kalevala centenary). Search **Suomen Sukututkimusseura *Nimenmuutokset*** (`nimenmuutokset.genealogia.fi`, `DOCUMENTED`) whenever a Finnish line suddenly switches from a Swedish to a Finnish surname!
- **Pre-1900 Swedish-Language Church Books:** Even in 100% Finnish-speaking parishes, pre-1900 pastors wrote Finnish given names in Swedish (`Juho → Johan`, `Heikki → Henrik`, `Matti → Matts`, `Pekka → Petter`, `Yrjö → Jöran/Göran`, `Liisa → Lisa`, `Kaisa → Carin`).
- **Finnish-American & Canadian Shifts:** Strip `ä → a`, `ö → o`, watch `v ↔ w`, `j → y` (*Jokinen → Yoki*), clipped `-nen` endings, and phonetic shifts (*Mäki → Mackey*, *Järvi → Jarvis*, *Niemi → Neimi*, *Koski → Koskey*).

### 3. Ingrian Finns (*Inkeriläiset*)
- Historic **Ingria (*Inkeri*)** around St. Petersburg / the Neva Valley (*Keltto, Toksova, Valkeasaari, Skuoritsa, Kupanitsa, Tyrö, Kaprio, Venjoki, Tuutari, Liissilä, Markkova, Järvisaari, Kattila, Soikkola, Narvusi*) was settled by 17th-century Savonians and Äyrämöinen Karelians under Swedish rule, then remained inside the Russian Empire (1703–1917) and USSR.
- **Record Pipeline:** Trace pre-1917 vital events via **St. Petersburg Consistory Lutheran microfilms**, **Katiha / Astia *Inkeri* indexes** (`DOCUMENTED`), and Russian *revizskie skazki*; trace 1929–1938 collectivization/terror victims via **OpenList / International Memorial**; trace the **1943–1944 evacuation of ~63,000 Ingrians via Klooga/Paldiski (Estonia) to Finland** (and post-war return or 1990 *paluumuuttaja* files) in **Kansallisarkisto** (*Siirtoväen huollon keskus* & Valpo/Supo archives).

### 4. Sámi Across Four Countries (*Sápmi*), *Siida* Mobility & *Fornorsking*
- **Four-Country Archive Map:**
  - **Norway:** *Digitalarkivet* (`DOCUMENTED`) & *NB.no* (`VERIFIED` `nb-no-sami-kven`) + **Sámi Arkiiva (Kautokeino)** for *Kautokeino, Karasjok, Tana, Nesseby, Porsanger, Lyngen, Tysfjord, Hattfjelldal, Snåsa, Røros*.
  - **Sweden:** *Riksarkivet* (`VERIFIED` `riksarkivet-finnic-sami`) *Lappförsamlingar* & parish books (*Jukkasjärvi, Karesuando, Gällivare, Jokkmokk, Arjeplog, Arvidsjaur, Sorsele, Tärna, Vilhelmina, Åsele, Frostviken, Undersåker*).
  - **Finland:** *Astia / HisKi* (`DOCUMENTED`) + **Sámi Archives Finland (Inari Sajos)** for *Enontekiö, Utsjoki, Inari, Sodankylä*, plus **Skolt Sámi (*Kolttasaamelaiset*)** evacuated from **Petsamo (*Suonikylä / Paatsjoki*)** in 1944 to **Sevettijärvi / Nellim**!
  - **Kola Peninsula (Russia):** Murmansk / Arkhangelsk regional archives, Kola Orthodox metrical books (*Lovozero / Luujärvi, Tuloma, Notozero, Voronya*), and 1930s Soviet repression records.
- **Border Closures & *Fornorsking* Traps:**
  - The **1852 Norway–Russia/Finland** and **1889 Sweden–Finland** border closures forced northern *siidas* (especially *Kautokeino* and *Karesuando* families) to relocate south into *Troms, Jokkmokk, Arjeplog*, and *Sorsele*.
  - Under **Norwegianization (*Fornorsking*, 1850s–1960s)**, clerks suppressed Sámi names (`Biera → Peder`, `Ánde → Anders`, `Máret → Marit`) and forced Norwegian farm or `-sen` names while annotating censuses with `Lap`, `Fin`, `Fjeldfin`, or `Søfin`. Always recover both the **oral Sámi family name (*Gaup, Somby, Eira, Sara, Bongo, Hætta, Turi, Anti, Utsi, Magga*)** and the **Nordic clerical alias**.

### 5. Kven, Tornedalians (*Meänmaa*) & Forest Finns (*Metsäsuomalaiset*)
- **Forest Finns (1580s–1660s):** Savonians bearing hereditary `-inen` surnames (*Räisäinen, Lehmoinen, Suhoinen, Porkka, Karjalainen, Manninen*) settled **Värmland, Dalarna, Hälsingland, and Hedmark (*Finnskogen*)** — documented in Swedish *Riksarkivet* (`forest-finns-varmland`) and *Norsk Skogfinsk Museum*.
- **Tornedalians (*Meänmaa*):** The **1809 Treaty of Fredrikshamn** split Torne Valley parishes (*Torneå, Övertorneå, Nedertorneå, Pajala, Hietaniemi, Ylitornio*) down the river. Families routinely held records on **both** the Swedish (*Riksarkivet*) and Finnish (*Astia*) banks!
- **Kven (*Kvener* / *Ruija*):** 18th–19th-century Finnish-speaking migrants from Tornedalen, Finnish Lapland, and Oulu settled Finnmark and Troms (*Vadsø, Alta, Porsanger, Børselv, Lyngen, Nordreisa*). Beware Norwegian pre-1865 censuses where `"Fin"` meant Sámi OR Kven — confirm via birthplace (`Torneå, Pajala, Muonio, Kittilä, Sodankylä`) and Finnish surname!

### 6. Greenlandic Inuit (*Kalaallit*), Canadian Inuit & Alaska Native Peoples
- **Greenland (*Rigsarkivet* `DOCUMENTED` + `ia-arctic-finnic` `VERIFIED`):**
  - Search Danish *Arkivalieronline* Greenlandic Lutheran and Moravian (*New Herrnhut, Lichtenfels, Lichtenau, Frederiksdal*) church books (1721/1733+) and **1834–1921 censuses**.
  - Map pre-1973 Danish colonial place names (`Godthåb = Nuuk`, `Jakobshavn = Ilulissat`, `Holsteinsborg = Sisimiut`, `Julianehåb = Qaqortoq`, `Egedesminde = Aasiaat`, `Ammassalik = Tasiilaq`) and watch traditional *ateq* soul-naming across genders alongside Danish surnames (*Berthelsen, Lynge, Chemnitz, Kleist, Motzfeldt*).
- **Canadian Inuit (`LAC RG 85` `DOCUMENTED` + `ia-arctic-finnic` `VERIFIED`):**
  - Bridge pre-1970 single-name records through **Disc Numbers (`E1–E9` Eastern Arctic, `W1–W3` Western Arctic, 1941–1971)** and **Project Surname (1969–1972)**, plus *C.D. Howe* Eastern Arctic Patrol lists and **Labrador Moravian church books (1771+, Nain/Hopedale/Okak/Hebron)**.
- **Alaska Native (`nara-alaska-arctic` `VERIFIED` + `LoC Alaskan Russian Church Archives` `DOCUMENTED`):**
  - Pair **Library of Congress Alaskan Russian Church Archives (1816–1936)** metrical books and godparent networks (*Unalaska, Kodiak, Sitka, Belkofski, Nushagak, St. Michael, Kenai, Pribilofs, Kuskokwim*) with **NARA RG 75** (BIA school/reindeer/allotments), **RG 29** (1900 & 1910 Special Indian Schedules), and **WWII *Unangax̂* / Aleut Evacuation & Internment (1942–1945)** files (`RG 75 / RG 126 / RG 22` — *Pribilofs, Atka, Nikolski, Unalaska, Akutan → Funter Bay, Killisnoo, Burnett Inlet, Ward Lake, Wrangell*).

---

## Subcommands Reference (`scripts/arctic_finnic_cli.py`)

- **`riksarkivet-finnic-sami`** (`VERIFIED` HTTP 200): Queries `https://data.riksarkivet.se/api/records` (`general`, `births`, `marriages`, `deeds`) across `swedish-sami`, `tornedalian-norrbotten`, `forest-finns-varmland`, and `pre-1809-finland`.
- **`nb-no-sami-kven`** (`VERIFIED` HTTP 200): Queries `https://api.nb.no/catalog/v1/items` across Norwegian Sámi, Kven (*Ruija*), Finnmark/Troms *bygdebøker*, and historic newspapers.
- **`nara-alaska-arctic`** (`VERIFIED` HTTP 200): Queries `https://catalog.archives.gov/proxy/v3/records/search` with WAF-safe keywords across `alaska-native-bia`, `russian-orthodox-aleut-wwii`, `alaska-territory-census`, and `finnish-american-upper-midwest`.
- **`ia-arctic-finnic`** (`VERIFIED` HTTP 200): Queries `https://archive.org/advancedsearch.php` across Finnish/Karelian, Sámi/Kven, Greenlandic, Alaska Native, and Canadian Inuit public-domain works.
- **`karelian-evacuee-router`** (Deterministic): Maps **41 Ceded Karelia, Petsamo & Salla parish entries** between Finnish, Swedish, and Russian/modern names, 1940/1944 resettlement municipalities, *Katiha* / Mikkeli holdings, and *Siirtokarjalaisten tie*.
- **`finnic-surname-fennicization`** (Deterministic): Bidirectional decoder for **48 classic 1906 & 1935 Swedish→Finnish *Sukunimenmuutos* pairs**, Western *talonnimi* vs. Eastern `-nen`/`-tar` rules, **30 Finnish-American Anglicizations**, **26 Swedish→Finnish given-name mappings**, and **Sámi/Kven *Fornorsking*** patterns.
- **`route-arctic`** (Deterministic): Deep 7-group router (`finland-core-hiski-astia`, `ceded-karelia-and-ingria`, `sami-sapmi-four-countries`, `kven-tornedalian-forest-finns`, `greenland-kalaallit-inuit`, `alaska-native-russian-orthodox-bia`, `canadian-inuit-disc-numbers`) enforcing `VERIFIED`/`DOCUMENTED` tags, Indigenous Sovereignty, Anti-Commercial-DNA, and Living-Privacy firewalls.

---

## Rate Limiting & Ethics

- Cross-process `fcntl` `1 req/s` polite HTTP ceiling (`/tmp/arctic_finnic_ratelimit.lock`) with explicit `User-Agent`.
- Never bypass Cloudflare, logins, or statutory privacy closures (`Finland 100-year church books`, `Sweden 70-year secrecy`, `Norway 60/80/100-year rules`, `US 72-year census`, `Canada 92-year census`).
- Developed under the Apache License, Version 2.0 (`LICENSE` and `NOTICE`).
