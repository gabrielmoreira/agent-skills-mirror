---
name: african-american-and-african-diaspora-genealogy
description: >-
  Evidence-first genealogy and family-reunification protocol for African
  American, Afro-Caribbean, Afro-Latin American, Black Loyalist/Canadian, and
  African diaspora lineages. Breaks the 1870 US census brick wall via the
  Freedmen's Bureau, Freedman's Bank (480k+ depositors), USCT Civil War
  pensions, Southern Claims Commission, FamilySearch Full-Text Search (2B+
  unindexed deeds/probate/wills), 1850/1860 Slave Schedules + enslaver probate
  clusters, and live Last Seen post-slavery newspaper ads (informationwanted.org
  Omeka REST API), plus UK TNA T 71 / UCL Legacies of British Slavery, French
  ANOM 1848 Registres d'Individualité, live OpenArchieven.nl Suriname/Dutch
  Caribbean Emancipation & Slavenregisters, SlaveVoyages, Enslaved.org, Book of
  Negroes, Brazil Cartórios, and modern African oral/mission lineages — with
  strict anti-myth firewalls.
---

# African American & Global African Diaspora Genealogy

## Overview
African-diaspora genealogy confronts deliberate dehumanization in historical records — most famously the **1870 US Federal Census "Brick Wall"**, where the vast majority of formerly enslaved Americans appear by full name for the first time in a federal census (the 1850 and 1860 Slave Schedules listed enslaved people almost exclusively by age, sex, and color under an enslaver's name).

Yet **millions of pre-1870 and post-emancipation records DO name enslaved and formerly enslaved individuals and their families**. Breaking through requires shifting from standard surname-only search to **cluster (FAN-club), location, enslaver-estate, military/bank, and reunification-ad triangulation**.

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/african_diaspora_cli.py`)
- Pair with `family-reunification-and-tracing-bridge`, `us-vital-census-bridge`, and `open-archives-and-books`.

## Quick Start
```bash
# 1. Live query of Last Seen: Finding Family After Slavery (informationwanted.org Omeka REST API)
uv run scripts/african_diaspora_cli.py last-seen \
  --query "Spottsylvania Thompson" --limit 10 --output /tmp/last_seen.json

# 2. Live query of OpenArchieven.nl Suriname & Dutch Caribbean Emancipation / Slavenregisters / Volkstelling
uv run scripts/african_diaspora_cli.py openarch-suriname \
  --name "Fortuin" --place "Suriname" --limit 15 --output /tmp/suriname_emancipation.json

# 3. Generate a structured 1870 US Brick-Wall Research Plan for an ancestor & county
uv run scripts/african_diaspora_cli.py brick-wall-1870 \
  --surname "Washington" --state "Virginia" --county "Spotsylvania" --output /tmp/plan_1870.json

# 4. Route any global African diaspora region (US, British/French/Dutch Caribbean, Canada, Brazil, Africa)
uv run scripts/african_diaspora_cli.py route-diaspora \
  --region caribbean-british --island "Jamaica" --output /tmp/route_jamaica.json
```

---

## Part A — Breaking the 1870 US Brick Wall (Exact Escalation Sequence)

1. **Exhaust 1870–1950 First (Cluster Every Neighbor!):**
   - Pull the ancestor AND **every household on the same 1870 and 1880 census pages** (including nearby white households!). Formerly enslaved families frequently remained in the same county/township or moved together in multi-family clusters, and the **1870 census + 1865–1869 Cohabitation Registers** (VA, NC, KY, TN, MS, etc.) record marriages formalized right after emancipation.
2. **Last Seen: Finding Family After Slavery (`https://informationwanted.org/`, `VERIFIED` live CLI `last-seen`):**
   - Villanova University & Mother Bethel AME digitized **5,000+ *"Information Wanted"* ads** (1863–1920s) placed in *The Christian Recorder*, *Southwestern Christian Advocate*, and Black newspapers by parents, siblings, and spouses trying to find relatives sold away under slavery.
   - **Pro tip:** Search by **both** the formerly enslaved person's name **and** the **former enslaver's surname, plantation, or county** — ads routinely say *"once owned by [Enslaver] in [County, State]"*!
3. **Freedmen's Bureau & Freedman's Savings and Trust Company (Freedman's Bank, 1865–1874):**
   - **Freedmen's Bureau Records** (`FamilySearch` indexed & full-text searchable, `DOCUMENTED`): Labor contracts (1865–68 — name both freedpeople and planters!), marriage registers, ration lists, school rosters, hospital/claim files.
   - **Freedman's Bank Signature Books** (`480,000+` depositors/family members across 37 branches, `DOCUMENTED`): Often list **birthplace, former enslaver, plantation, parents, siblings, children, spouse, complexion, and regiment** — one of the single richest genealogical sources in American history!
4. **USCT (United States Colored Troops) Civil War Pensions & Southern Claims Commission:**
   - **USCT Military & Widow/Dependent Pension Files (NARA):** Sworn depositions from former comrades, wives, parents, and neighbors detailing pre-war enslavers, slave marriages, birth dates, and name changes (many soldiers enlisted under a former enslaver's surname and later used another!).
   - **Southern Claims Commission (1871–1880):** Claims filed by loyal Unionists (including hundreds of freedpeople!) with detailed cross-examined testimony about family & community.
5. **FamilySearch Full-Text Search (GAME-CHANGER — `https://www.familysearch.org/en/search/full-text`, `DOCUMENTED`):**
   - AI-indexed **2+ billion unindexed county deeds, wills, probate inventories, estate divisions, bills of sale, and Freedmen's Bureau pages**!
   - **Method:** Once you identify candidate enslavers via 1870 geography, Freedman's Bank, Cohabitation Registers, or death certificates, search **FamilySearch Full-Text Search** for the **enslaver's surname + county + given name of your enslaved ancestor** (e.g., `"Smith" "Spotsylvania" "Charlotte"`) to surface wills, estate appraisals, chancery equity suits, and manumission deeds that name enslaved family groups directly!
6. **1850 & 1860 Slave Schedules + Enslaver Probate Clusters:**
   - Never rely on the 1850/1860 Slave Schedules alone (they almost never list given names). Use them **strictly as an age-sex-count consistency check** alongside **probate inventories, estate divisions, tax lists, and planter account books**!
   - **Critical Naming Reality Check:** **DO NOT assume a freedperson's 1870 surname was their last enslaver's surname!** Many took the surname of an *earlier* enslaver, a father's enslaver, a respected historical figure (*Washington, Jefferson, Lincoln*), a craft/occupation, or a chosen freedom name (*Freeman, Newman*). Always test candidate enslavers geographically rather than by surname alone.
7. **Free People of Color (Pre-1865):**
   - Roughly **10–12% of African Americans were free before 1865** (especially in MD, VA, DE, DC, PA, OH, NC, LA *gens de couleur libres*, SC). Search **Free Negro Registers** (county court certificates of freedom), **manumission deeds**, **1790–1860 regular population censuses**, **Quaker manumission records**, and **Louisiana sacramental registers**.

---

## Part B — Caribbean, Canada, Latin America & Continental Africa

| Diaspora Corridor | Primary Archives & Breakthrough Records | Critical Notes & Limits |
| --- | --- | --- |
| **British Caribbean** (Jamaica, Barbados, Trinidad, Guyana, Bahamas, Leeward/Windward) | **UK National Archives `T 71` Slave Registers (1813–1834)** (triennial registers listing name, age, color, birthplace — Africa vs. Creole — and **mother's name**!); **UCL *Legacies of British Slavery*** (`ucl.ac.uk/lbs`, `DOCUMENTED` — links estates/compensations to `T 71`; HTTP 403 to bots, use browser); Anglican parish registers (FamilySearch). | `T 71` is vastly more detailed than US Slave Schedules — it explicitly names enslaved individuals and tracks births, deaths, sales, and maternal links between 1813 and 1834! |
| **Dutch Caribbean & Suriname** (Suriname, Curaçao, Aruba, Bonaire, St. Eustatius) | **OpenArchieven.nl** (`VERIFIED` live CLI `openarch-suriname`) + **Nationaal Archief Suriname / The Hague**: **Suriname *Slavenregisters* (1830–1863)**, **1863 Emancipation Registers (*Emancipatieregister* — recording the exact new family surname assigned on 1 July 1863 alongside plantation & former slave name!)**, *Volkstelling* 1921/1950, and Curaçao registers. | Suriname's **1863 Emancipation Register** is one of the cleanest bridges in the Americas, explicitly linking enslaved single names + plantations to post-1863 legal surnames! |
| **French Caribbean & Indian Ocean** (Haiti/Saint-Domingue, Guadeloupe, Martinique, Réunion, French Guiana) | **ANOM (*Archives Nationales d'Outre-Mer*)**: **1848 *Registres d'Individualité*** (recorded every newly emancipated person in Guadeloupe/Martinique/Réunion/Guiana with newly assigned surname, former single name, mother/family links!) + *État Civil* & pre-1848 *registres des esclaves*. | ANOM occasionally rejects automated TLS clients — open interactively in a browser. |
| **Black Loyalists, Underground Railroad & Canada** (Nova Scotia, New Brunswick, Ontario, Sierra Leone) | ***Book of Negroes* (1783)** (3,000+ formerly enslaved people evacuated by Britain from NY to Nova Scotia — names former enslavers, ages, origins!), **Nova Scotia Archives African Nova Scotian Diaspora**, **Ontario 1851–1921 Censuses**, **Freetown/Sierra Leone** settler rolls (1792). | Check BOTH US Northern border states (MI, NY, OH, PA) AND Ontario/Nova Scotia — many Underground Railroad families crossed back and forth after 1865. |
| **Brazil & Afro-Latin America** (Brazil, Cuba, Puerto Rico, Colombia, Peru) | **Brazil:** Catholic parish *batismos/casamentos/óbitos de escravos* (FamilySearch), post-1871 *Lei do Ventre Livre* books, **1872 & 1887 *Matrículas de Escravos*** (bound inside probate *inventários* & deeds!), ***Cartas de Alforria/Liberdade*** (notarial books + Harvard Dataverse Bahia 1800–1850), ***Ações de Liberdade*** (freedom suits), Black *Irmandades* (*Rosário*, *São Benedito*), *Arquivo Nacional* *"Escravos"* judicial collection, **Slave Societies Digital Archive** (`archive.slavesocieties.org/?collection=brazil`). **Cuba/Puerto Rico:** *Registros de Esclavos* (1870 *Moret Law*), parish books (*libros de pardos y morenos*). | **NEVER accept the *"Rui Barbosa burned all slavery records"* myth!** See Part C below for the full Afro-Brazilian anti-myth firewall, surviving record chain, and devotional-surname / *"Nação"* rules. |
| **Transatlantic & Academic Databases** | **SlaveVoyages** (`https://www.slavevoyages.org/`, `VERIFIED` — 36,000+ voyages & African Names Database of 90,000+ liberated Africans rescued from illegal slave ships 1808–1862!); **Enslaved.org** (`https://enslaved.org/`, `VERIFIED` — linked historical data of enslaved peoples across the Americas). | These databases connect historical records, ports, and ethnonyms; they rarely link a modern individual directly to a specific 1700s voyage without intervening estate records. |
| **Continental Africa (Modern & Colonial Lineages)** | **Oral lineages & clan/patronymic praise histories**, **missionary church registers** (CMS, Catholic White Fathers, Methodist, Lutheran — often the deepest written vital records 1850s–1950s!), **colonial civil/tax/military rolls** (UK TNA `CO`, French `ANOM`, Portuguese *AHU*, Belgian colonial archives), **African-American/Caribbean returnee settlements** (Liberia ACS rolls, Sierra Leone). | Civil registration was sparse or urban-only in much of colonial Africa — prioritize **elder oral interviews** (recording clan, village, market-day/praise names, migration sequence) BEFORE records vanish! |

---

## Part C — Brazilian Slavery Anti-Myth Firewall & Record Escalation

> **CRITICAL ANTI-MYTH FIREWALL — "Rui Barbosa Burned All Brazilian Slavery Records" (`FALSE`):**
> On **14 December 1890**, Finance Minister Rui Barbosa ordered the destruction of slavery tax and registration ledgers held inside the **Ministry of Finance**. As historian **Robert Slenes** proved in *"O que Rui Barbosa não queimou"* (1983), **massive primary records survived outside the Ministry of Finance** — in local *cartórios*, courthouses, parish rectories, and state archives across Brazil!

### Surviving Afro-Brazilian Record Classes & Workflow
1. **Work Backward to 1888 (*Lei Áurea*) First:** Pull standard civil certificates (1889+), marriages, and deaths of children; watch for clues like *"liberto"*, *"forro"*, *"coartado"* (paying for self-manumission), godparents with no surname, or a grandmother listed by given name only.
2. **Identify the Enslaver & Follow the Family Group:** Once an enslaver (*senhor*) is identified, pull their **probate inventory (*inventário*)** — which often lists enslaved people by name, age, trade, valuation, mother-child pairs, and **which heir received each person** (bridging directly to the next owner!).
3. **Pull Surviving Registration & Liberation Records:**
   - **1872 & 1887 *Matrículas de Escravos*** (name, color, age, parentage, occupation): copies survive **attached inside probate *inventários* and notarial deeds**!
   - ***Batismos de Escravos* & Post-1871 *Lei do Ventre Livre* Books**: record child, mother, sometimes father, enslaver, and godparents (godparents/siblings cluster on the same estate).
   - ***Cartas de Alforria / Liberdade*** (notarial books — also see the Harvard Dataverse Bahia 1800–1850 manumission dataset `doi:10.7910/DVN/LIIZXU`): record who granted freedom, why, whether purchased, and frequently name mothers and children.
   - ***Ações de Liberdade*** (freedom lawsuits): **extraordinary primary sources in the enslaved person's own voice**, with biographical testimony and witnesses!
   - **Black *Irmandades*** (*Nossa Senhora do Rosário*, *São Benedito*): membership rolls and burials; **Arquivo Nacional *"Escravos"* judicial collection**; **Slave Societies Digital Archive** (`https://archive.slavesocieties.org/?collection=brazil`); and runaway ads in *Hemeroteca Digital* (read critically as enslaver-authored).
4. **Naming, Terminology & Ethical Stewardship Rules:**
   - Write **"enslaved person"** (*pessoa escravizada*) in modern prose; retain archival status/color labels (*pardo, crioulo, preto, cabra*) strictly inside verbatim quotes.
   - **Enslaver's Surname ≠ Kinship:** Formerly enslaved Brazilians often took an enslaver's surname OR a **devotional surname (*de Jesus, dos Santos, da Conceição*)**. A blank father field in a baptism never proves paternity by the enslaver without independent evidence.
   - ***"Nação"* (*Mina, Angola, Nagô, Jeje*) ≠ Guaranteed Ethnic Origin:** Clerks and sellers often recorded the **embarkation port**, not the individual's home people.
   - **Preserve Every Enslaved Name Found in Enslaver Papers:** When researching enslaver families' inventories or deeds, **always transcribe and cite the names of enslaved individuals encountered** — their descendants may be searching for that exact record!

---

## Traps & Myths Firewall
1. **"Every enslaved person took their last enslaver's surname":** **FALSE.** Freedpeople chose earlier enslavers' names, fathers' surnames, patriotic/devotional names (*Washington, Freeman, de Jesus, dos Santos, da Conceição*), or occupations. Always verify geographically via Freedmen's Bureau, probate, and estate clusters.
2. **"Nothing exists before 1870" (US) / "Rui Barbosa burned everything" (Brazil):** **FALSE.** In the US, Freedmen's Bureau, Freedman's Bank, USCT pensions, Southern Claims, Cohabitation Registers, *Last Seen* ads, Free Negro Registers, and FamilySearch Full-Text Search bridge 1870 back 1–3+ generations. In Brazil, parish books, probate *inventários* with attached 1872/1887 *matrículas*, *cartas de alforria*, *ações de liberdade*, and Black *irmandades* survived outside the Ministry of Finance.
3. **"Commercial DNA ethnicity percentages prove a specific tribe or village":** **OVERCLAIMED.** Autosomal admixture panels give broad regional estimates (which shift with reference updates). DNA is genuinely powerful when **autosomal cousin matches** cluster onto a documented enslaver/county tree — NOT as standalone proof of a named village!
4. **"Cherokee Princess" / Oral Native Ancestry Family Lore:** Mixed African-American and Indigenous families certainly existed (e.g., *Five Civilized Tribes Freedmen* on the Dawes Rolls — see `indigenous-native-american-and-first-nations-genealogy`!), AND some 19th-century families used "Indian" lore to navigate Jim Crow color lines. Test every claim objectively in primary records without assuming either way.

## Rate Limiting & Attribution
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/african_diaspora_ratelimit.lock`). Never bypass CAPTCHAs or logins. Part C's Brazilian slavery archival workflow was inspired by the MIT-licensed [`genealogia-brasil`](https://github.com/jotage0410/genealogia-brasil) handbook and adapted independently under Apache-2.0.

## Open SlaveVoyages Code & Linked US Census Crosswalks (`DOCUMENTED`)

- **SlaveVoyages Open Data & Schema (`https://github.com/rice-crc/voyages-api` + `https://www.slavevoyages.org/`):** Open voyage-level datasets covering 36,000+ Trans-Atlantic and Intra-American voyages.
- **IPUMS MLP v1.2 (`https://usa.ipums.org/usa/mlp/mlp.shtml`, 645M census links 1850–1950 + SSA NUMIDENT maiden-name linkages) & Census Tree (`https://www.censustree.org/`, 700M+ links):** Massive research-grade longitudinal crosswalks that help track post-1870 African American households and Great Migration moves across decades (always verify against original census images).
