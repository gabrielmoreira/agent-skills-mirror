---
name: east-and-southeast-asian-genealogy
description: >-
  Evidence-first genealogy and family-reunification workflow for East and
  Southeast Asian lineages (excluding Thailand, which has dedicated
  thai-lineage-genealogy): Chinese (Jiapu/Zupu clan books, NARA Chinese
  Exclusion Act Case Files, 1956–65 "Paper Son" Confession Program, Six
  Companies/gravestone/qiaopi village recovery), Korean (Bon-gwan clan seat,
  Hojeok/Jejeok Deungbon, Jokbo forgery warning, Korean War Separated Families
  Red Cross, and South Korea's unified NCRC adoption-records hub transferred
  July 19, 2025), Japanese (Koseki/Joseki & Honseki domicile, Kakocho temple
  books, WWII WRA incarceration & Densho archives, exact Meiji–Reiwa era
  converter), Vietnamese/Cambodian/Lao/Hmong (1975–95 Boat People & refugee
  camps — Pulau Bidong, Galang, Phanat Nikhom, Ban Vinai, Khao-I-Dang, Bataan
  PRPC — UNHCR, USCIS A-Files, ANOM Indochina, Gia Phả, Hmong Xeem clans), and
  Filipino (Nov 21, 1849 Clavería Decree Catálogo Alfabético de Apellidos
  firewall + FamilySearch Spanish parish registers).
---

# East & Southeast Asian Genealogy & Reunification

## Overview
East and Southeast Asian family-history research relies on **village/clan anchors (`Jiapu`, `Bon-gwan`, `Honseki`, `Gia Phả`, `Xeem`)**, **imperial/era calendars**, and **immigration/refugee exclusion & displacement archives** rather than Western surname-only searching. (For Thailand & Chinese-Thai lineages, use the dedicated `thai-lineage-genealogy` skill.)

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/east_se_asian_cli.py`)
- Pair with `family-reunification-and-tracing-bridge`, `thai-lineage-genealogy`, and `immigrant-name-change-forensics`.

## Quick Start
```bash
# 1. Exact Japanese Imperial Era <-> Western Year conversion (Meiji, Taishō, Shōwa, Heisei, Reiwa)
uv run scripts/east_se_asian_cli.py convert-jp-era \
  --era Showa --year 17 --output /tmp/jp_date.json

# 2. Audit a Chinese Exclusion / "Paper Son" identity & ancestral village recovery plan
uv run scripts/east_se_asian_cli.py paper-son-audit \
  --paper-surname "Wong" --true-surname "Chin" --port "San Francisco" --output /tmp/paper_son.json

# 3. Route research across Chinese, Korean, Japanese, Vietnamese/Cambodian/Lao/Hmong, or Filipino lines
uv run scripts/east_se_asian_cli.py route-heritage \
  --group korean-and-adoptees --subtopic "overseas-adoptee" --output /tmp/route_korea.json
```

---

## Part A — Chinese & Overseas Chinese (*Huaqiao*) Lineages

1. **The Ancestral Village (*Zuji* / *Heung Ha*) Is Everything:** Without the **exact Chinese characters** for the ancestral village (*cun*), township (*zhen*), and county (*xian* — e.g., *Taishan/Toishan*, *Kaiping*, *Enping*, *Xinhui*, *Zhongshan* in Guangdong; *Quanzhou/Zhangzhou* in Fujian), Western romanizations (`Chin/Chen/Chan/Tan`, `Wong/Huang`, `Ng/Wu/Eng`) collide across millions of unrelated people.
2. **Where Overseas Descendants Recover the Exact Village & Chinese Characters:**
   - **NARA Chinese Exclusion Act Case Files (1882–1943, `VERIFIED` via `archives.gov/research/chinese-americans/guide`):** Held at NARA San Bruno (Angel Island / San Francisco), Seattle, Boston, New York, Chicago, and Riverside! Files contain **verbatim interrogation transcripts, family diagrams, village maps, photographs, witness affidavits, and coaching-paper discrepancies** — often naming 3–4 generations in China!
   - **1956–1965 Chinese Confession Program (INS/USCIS):** Thousands of **"Paper Sons" and "Paper Daughters"** (who entered using purchased identity slots during Exclusion) confessed their **true family surname and true village** in exchange for regularized legal status. Confession files live inside **USCIS A-Files / NARA RG 85**!
   - **Chinese Cemeteries & Benevolent Associations (*Huiguan* / *Six Companies*):** Traditional overseas Chinese headstones are carved with **both the ancestral county and exact village characters**! Check association (*Kongsi / Huiguan*) ledgers and surviving remittance letters (*qiaopi*).
3. ***Jiapu* / *Zupu* (Clan Genealogy Books):** Once you have the exact village + clan surname characters + generation poem (*zibei*), query **FamilySearch's Chinese Genealogies Collection** (one of the largest collections of digitized *jiapu* outside China) and the **Shanghai Library Chinese Genealogy Knowledge Service Platform**.

---

## Part B — Korean Lineages, War Separations & Overseas Adoptees

1. ***Bon-gwan* (Ancestral Clan Seat) + Surname = Identity:** Over half of South Koreans share five surnames (*Kim, Lee/Yi, Park, Choi, Jung*). Two *Kims* are only from the same clan if they share the exact ***Bon-gwan*** (e.g., *Gimhae Kim* vs. *Gyeongju Kim* vs. *Andong Kim*).
2. **Primary Documentary Spine:**
   - ***Hojeok Deungbon* / *Jejeok Deungbon* (Closed Family Census Register, ~1909–2007):** Maintained by local Korean municipal offices (replaced in 2008 by the *Gajok Gwangye Jeungmyeongseo*). A living descendant can request certified copies showing 3–4 generations, birthplaces, marriages, and *bon-gwan*!
   - ***Jokbo* (Clan Genealogy Books):** Digitized across FamilySearch and Korean clan associations (*Jongchinhoe*). **CRITICAL ANTI-MYTH WARNING (`VERIFIED`):** During the late Joseon Dynasty (17th–19th centuries), commoner and *cheomin* families frequently **purchased or forged *jokbo* links** onto prestigious *yangban* noble clans — never accept pre-1800 aristocratic *jokbo* jumps without independent *hojeok* / local corroboration!
3. **Korean War Separated Families (1950–1953):** Register and update cases through the **Korean Red Cross** & **South Korean Ministry of Unification** (`unikorea.go.kr`, `VERIFIED` — maintains separated-family registries and recorded video letters for aging first-generation elders).
4. **Korean Overseas Adoptees — MAJOR JULY 2025 REFORM (`VERIFIED` via `ncrc.or.kr` & `kadoption.or.kr`):**
   - Beginning **July 19, 2025**, South Korea's private overseas adoption agencies transferred their historical adoption files to the public **National Center for the Rights of the Child (NCRC)** (`https://www.ncrc.or.kr/ncrc_en/main.do` & `https://www.kadoption.or.kr/en/`).
   - Adoptees now file **Adoption Information Disclosure Petitions** through **NCRC / KAdoption** as a unified government window, which handles mediated birth-family consent outreach cleanly!

---

## Part C — Japanese & *Nikkei* (Japanese Diaspora) Lineages

1. ***Koseki* & *Joseki* (Family & Closed Registers) + *Honseki* (Registered Domicile):**
   - Japan's *koseki* system (modernized **1872 *Jinshin Koseki***; surviving accessible registers typically from **1886 Meiji 19** onward) records an entire multi-generation household at its ***Honseki*** (legal domicile village/ward — NOT necessarily where the ancestor lived!).
   - **Access Firewall:** Only direct lineal descendants (or authorized representatives like **Densho's Koseki Retrieval Service**, `https://densho.org/koseki/`, `VERIFIED`) can request *koseki/joseki* extracts from the *Honseki* municipal hall (*shiyakusho*), with proof of continuous descent!
   - **Before 1886:** Go to the family's Buddhist temple (*danna-dera*) for ***Kakocho* (Temple Death Registers)** and posthumous Buddhist names (*kaimyo*) carved on gravestones!
2. **WWII Japanese-American / Canadian / Latin American Incarceration Archives:**
   - **120,000 Japanese Americans** were unjustly incarcerated (1942–1946). **NARA WRA (War Relocation Authority) Form 26** & **Individual Evacuee Case Files (RG 210)** list **exact Japanese prefecture, county (*gun*), village (*mura*), parents, occupations, and camp transfers** (Manzanar, Tule Lake, Heart Mountain, Poston, Gila River, Minidoka, Topaz, Amache, Jerome, Rohwer)!
   - **Densho (`https://densho.org/collections/family-history/`, `VERIFIED`):** Essential family-history hub, oral histories, and *koseki* retrieval guides (note: `ddr.densho.org` blocks automated bots with HTTP 403; search interactively in browser!).
3. **Exact Japanese Imperial Era Calendar:** Use `convert-jp-era` — records list **Meiji** (1868–1912), **Taishō** (1912–1926), **Shōwa** (1926–1989), **Heisei** (1989–2019), or **Reiwa** (2019–present), where year 1 (*Gannen*) overlaps the final year of the prior era!

---

## Part D — Vietnamese, Cambodian, Lao & Hmong (1975–1995 Refugees & Traditional Records)

1. **War & Boat-People Refugee Paper Trail (1975–1995):**
   - **Step 1 — Pull the Destination-Country Immigration File FIRST!** For US families, file a **USCIS FOIA / Genealogy A-File request** (for refugees arriving via **Orderly Departure Program (ODP)**, **Amerasian Homecoming Act**, or first-asylum camps). A-Files preserve **UNHCR refugee camp certificates, boat numbers, camp ID cards, sponsor affidavits, and original Vietnamese/Khmer/Lao/Hmong birthplaces**!
   - **Major First-Asylum Camps:** *Pulau Bidong* & *Sungai Besi* (Malaysia — 250,000+ boat people, `VERIFIED` UNHCR), *Galang* (Indonesia), *Phanat Nikhom*, *Khao-I-Dang* (Cambodian), *Ban Vinai* (Hmong/Lao) & *Nong Khai* (Thailand), *Bataan PRPC* & *Palawan* (Philippines), *Hong Kong* camps.
   - **Pre-1954 French Indochina:** **French ANOM** holds French colonial civil records (*État Civil*) for citizens, soldiers, and mixed-heritage families in Vietnam, Cambodia, and Laos.
2. **Traditional Lineage Systems:**
   - **Vietnamese ***Gia Phả* (Family Chronicles)** & ancestral village (*quê quán*) temple/grave records (remember: *Nguyễn* covers ~35–40% of Vietnam — middle name + exact commune/province are essential!).
   - **Hmong ***Xeem* (18 Traditional Clans):** Patrilineal clan identity (*Vang, Xiong, Lee/Ly, Yang, Vue, Her, Moua, Lor, Chang/Cha, Thao, Kue, Khang, Kong, Fang, Phang, Hang, Chue, Cheng*) + oral funeral chants (*Qeej* / *Txiv Xaiv*) guiding ancestors back through migration villages in Laos, Thailand, and China.
   - **Cambodian (Khmer):** Fixed surnames were only mandated in **1910** under French protectorate decrees, and the **1975–1979 Khmer Rouge genocide** destroyed vast civil registers — reconstruct through **living elders, surviving Buddhist *wat* records, Khao-I-Dang / UNHCR files, and Tuol Sleng / Documentation Center of Cambodia (DC-Cam)** archives.

---

## Part E — Filipino Lineages & The 1849 *Clavería Decree* Firewall

1. **THE 1849 *CLAVERÍA DECREE* ANTI-MYTH FIREWALL (`VERIFIED`):**
   - On **November 21, 1849**, Spanish Governor-General Narciso Clavería issued the ***Catálogo Alfabético de Apellidos***, assigning standardized surnames (mostly Spanish words/names, plus some indigenous words) town-by-town across the Philippines for taxation!
   - **CRITICAL CONSEQUENCE:** **A Spanish surname in the Philippines does NOT indicate Spanish ancestry**, AND **two Filipinos with the same surname from different towns are usually unrelated**, while **pre-1850 ancestors in the same family carried completely different indigenous or saint names**!
   - **Geographic Bonus:** Because colonial officials distributed specific alphabetical pages of the *Catálogo* to specific towns (e.g., many surnames starting with one letter clustered in one town/province!), an unusual Filipino surname can still point directly to a single 1849 municipality!
2. **Deep Primary Records (1600s–1980s):**
   - **FamilySearch Philippines Catholic Parish Registers** (massive free digitized collection of Spanish-language *bautismos*, *matrimonios*, *defunciones* naming parents and often **all four grandparents**!).
   - **Philippine Statistics Authority (PSA)** civil registry (modern) & **National Archives of the Philippines** (*Vecindarios*, *Padrones*, *Protocolos*, Chinese *Sangley* registers).

## Traps & Myths Firewall
1. **Spanish surname in Philippines ≠ Spanish blood** (1849 Clavería Decree).
2. **Same Korean (`Kim/Lee/Park`) or Vietnamese (`Nguyễn`) surname ≠ related** without matching *Bon-gwan* / village.
3. **Late-Joseon Korean *Jokbo* nobility claims** were frequently fabricated/purchased.
4. **Chinese "Paper Son" names on 1900–1955 US censuses** are legal aliases — check NARA Exclusion & 1956–65 Confession files for the true clan surname!
