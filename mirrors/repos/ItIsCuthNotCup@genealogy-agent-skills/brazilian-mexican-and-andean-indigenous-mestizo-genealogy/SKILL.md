---
name: brazilian-mexican-and-andean-indigenous-mestizo-genealogy
description: >-
  Deep evidence-first genealogy protocol for Indigenous, Mestizo, Afro-Latino,
  and colonial regional lineages across Mexico, the Andes (Peru, Bolivia,
  Ecuador), Brazil, Gran Colombia (Colombia, Venezuela), Central America & Maya
  highlands (Guatemala, El Salvador, Honduras, Nicaragua, Costa Rica, Panama),
  and the Southern Cone (Argentina, Uruguay, Chile, Paraguay). Complements
  latin-american-caribbean-and-hispanic-genealogy by going deep into colonial
  parish segregation (Libros de Españoles vs. Indios, Castas, Pardos, Mulatos
  & Esclavos until ~1821–1824), shifting calidad labels, Catholic Dispensas de
  Consanguinidad y Afinidad (3–4 generation ancestor charts), Indigenous surname
  & toponym continuity (Nahuatl, Yucatec/K'iche' Maya, Quechua, Aymara, Guaraní,
  Mapudungun), Andean Visitas/Tributos/Ayllus, Northern Mexico & US-Southwest
  Misiones/Presidios, Interior Brazil Sertão/Sesmarias/Escravos/Colonização,
  Chilean Mapuche Títulos de Merced, and Iberian vs. Luso-Brazilian surname
  order traps — with strict Fake Sephardic Surname List, Royal Aztec/Inca
  Myth, and Living-Privacy Firewalls.
---

# Brazilian, Mexican & Andean Indigenous/Mestizo Genealogy

## Overview

Most introductory Latin American genealogy guides stop at 19th–20th-century civil registration (*Registro Civil* / *Cartórios*) and miss the colonial archive architectures that govern 1530s–1850s research across Spanish America and Portuguese Brazil. This skill complements [`latin-american-caribbean-and-hispanic-genealogy`](../latin-american-caribbean-and-hispanic-genealogy/SKILL.md) by going deep into:

1. **Colonial Parish Segregation & *Calidad* Mobility:** Until independence (~1821–1824 across Spanish America; 1888 abolition in Brazil), Catholic parishes maintained separate registers for *Españoles* (*blancos*) versus *Indios*, *Castas*, *Pardos*, *Mulatos*, and *Esclavos*. Ancestors disappear whenever a researcher checks only one book series—or assumes a family's recorded *calidad* (*indio*, *mestizo*, *coyote*, *castizo*, *pardo*, *español*) remained fixed across generations.
2. **Catholic *Dispensas de Consanguinidad y Afinidad* (*Informaciones Matrimoniales*):** Because rural parishes and endogamous *pueblos de indios* / *sertão* clans routinely required canonical dispensations within 4 degrees of kinship, diocesan *dispensas* preserve **3-to-4-generation drawn ancestor trees (*árboles genealógicos*)** and sworn witness testimonies linking parents and grandparents when baptismal books are lost.
3. **Indigenous Surname, *Ayllu*, & *Cofradía* Continuity:** Tracing Nahuatl, Yucatec/K'iche' Maya, Quechua, Aymara, Guaraní, and Mapuche (*Mapudungun*) patronymics, colonial Spanish/Portuguese orthographic shifts, Andean *visitas/tributos/repartimientos*, Northern New Spain *misiones & presidios*, interior Brazilian *sertão/sesmarias/escravos/colonização*, and Chilean *Títulos de Merced*.
4. **Iberian vs. Luso-Brazilian Surname Order & Devotional Name Traps:** Spanish America follows `Apellido Paterno + Apellido Materno` (paternal first), whereas Brazil follows `Sobrenome Materno + Sobrenome Paterno` (paternal last)—while colonial women, *expósitos*, and enslaved/freed converts frequently adopted religious devotional surnames (*de la Cruz*, *de Jesús*, *del Rosario*, *dos Santos*, *da Conceição*) unrelated to either parent's family name.

> **Companion Skills:** Pair with [`latin-american-caribbean-and-hispanic-genealogy`](../latin-american-caribbean-and-hispanic-genealogy/SKILL.md) (for CNJ *matrícula*/Resolution 65/2008, Argentina *Desaparecidos*/Abuelas, and PR/Cuba/DR), [`iberian-spanish-portuguese-genealogy`](../iberian-spanish-portuguese-genealogy/SKILL.md), [`indigenous-native-american-and-first-nations-genealogy`](../indigenous-native-american-and-first-nations-genealogy/SKILL.md), [`african-american-and-african-diaspora-genealogy`](../african-american-and-african-diaspora-genealogy/SKILL.md), [`caribbean-west-indian-and-creole-genealogy`](../caribbean-west-indian-and-creole-genealogy/SKILL.md), and [`evidence-citation-and-gps-proof-writer`](../evidence-citation-and-gps-proof-writer/SKILL.md).

---

## Dependencies

- `uv` (runs `scripts/latam_deep_subgroups_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, guarded by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/latam_deep_subgroups_ratelimit.lock` and an explicit `User-Agent`).

---

## Quick Start (`uv run`)

```bash
# 1. Live US NARA Catalog v3 (US-Mexico Border Crossings 1895-1964, Bracero 1942-1964, Revolution & Consular files)
uv run scripts/latam_deep_subgroups_cli.py nara-latam-border \
  --query "Mexican border" --scope mexico-border-crossings --limit 5 --output /tmp/nara_mx_border.json

uv run scripts/latam_deep_subgroups_cli.py nara-latam-border \
  --query "Bracero" --scope bracero-program --limit 5 --output /tmp/nara_bracero.json

# 2. Live Internet Archive (Genealogia Paulistana, AGI catalogs, Mexican padrones, Andean visitas)
uv run scripts/latam_deep_subgroups_cli.py ia-latam-genealogy \
  --query "Genealogia Paulistana" --scope brazil-genealogia-paulistana --limit 5 --output /tmp/ia_paulistana.json

# 3. Live Wikidata MediaWiki API (colonial virreinatos/audiencias/misiones in es/pt/qu/ay/nah/gn/en + P625 coords)
uv run scripts/latam_deep_subgroups_cli.py wikidata-latam-colonial \
  --query "Cusco" --limit 3 --output /tmp/wd_cusco.json

# 4. Live Europeana v2 (Iberian-American colonial maps, Ultramar manuscripts & emigration holdings)
uv run scripts/latam_deep_subgroups_cli.py europeana-latam-iberia \
  --query "Peru" --scope spain-indias-maps --limit 5 --output /tmp/eu_peru.json

# 5. Deterministic Casta/Calidad, Indigenous Surname Orthography & Iberian vs. Brazilian Order Decoder
uv run scripts/latam_deep_subgroups_cli.py decode-casta-and-orthography \
  --term "pardo forro" --surname "Huamán" --full-name "João Silva Santos" \
  --tradition brazilian --output /tmp/dec_casta.json

# 6. Deterministic Dispensa de Consanguinidad & Colonial Padron/Visita/Tributo Analyzer
uv run scripts/latam_deep_subgroups_cli.py decode-dispensa-and-padron \
  --degree "3º con 4º" --term "forastero" --output /tmp/dec_dispensa.json

# 7. Deep 7-Corridor Regional Archival Router (VERIFIED vs. DOCUMENTED status tags)
uv run scripts/latam_deep_subgroups_cli.py route-latam-deep \
  --corridor andean-peru-bolivia-ecuador --output /tmp/route_andes.json
```

---

## Live APIs vs. Documented Repositories (`VERIFIED` vs. `DOCUMENTED`)

Every portal in this skill is strictly tagged either `VERIFIED` (queried live with HTTP 200 by `scripts/latam_deep_subgroups_cli.py`) or `DOCUMENTED` (authoritative primary/archival repositories requiring interactive browser lookup, institutional reading-room access, or formal copy requests—never hallucinated as live CLI responses).

| Source / CLI Subcommand | Geographic & Record Coverage | Status | Verification & Access Notes |
|---|---|---|---|
| `nara-latam-border` (`catalog.archives.gov/proxy/v3/records/search`) | **US NARA Catalog v3** — US-Mexico Border Crossings (`1895–1964`, `M1711`, `A3379`, `RG 85`), *Bracero* Program (`1942–1964`, `RG 174`/`RG 211`/`RG 235`), Mexican Revolution & Consular Dispatches (`RG 59`/`RG 84`/`RG 94`/`RG 393`), US-Southwest Borderlands, & Latin American diplomatic/consular series | `VERIFIED` | Live HTTP 200 JSON API (no key). CLI strips Boolean punctuation (`AND`/`OR`/quotes) for WAF safety and rejects HTML SPA fallbacks. |
| `ia-latam-genealogy` (`archive.org/advancedsearch.php`) | **Internet Archive** — Luiz Gonzaga da Silva Leme's *Genealogia Paulistana*, *Archivo General de Indias* printed catalogs, Mexican *padrones* & colonial chronicles, Andean *visitas* & *tasas*, Gran Colombia & Southern Cone genealogical volumes | `VERIFIED` | Live HTTP 200 JSON API (no key); returns item metadata and `_djvu.txt` OCR links. Always double-check OCR digits against scanned page images! |
| `wikidata-latam-colonial` (`www.wikidata.org/w/api.php`) | **Wikidata MediaWiki API** — Colonial *virreinatos*, *audiencias*, *corregimientos*, *capitanías*, *misiones*, and modern municipalities in `es`, `pt`, `qu`, `ay`, `nah`, `gn`, `en` + `P625` coordinates & historical crosswalks | `VERIFIED` | Live HTTP 200 JSON API (`wbsearchentities` + `wbgetentities`, not SPARQL). Pairs Wikidata claims with curated colonial jurisdictional notes. |
| `europeana-latam-iberia` (`api.europeana.eu/record/v2/search.json`) | **Europeana Search API v2** (`wskey=api2demo`) — Iberian-American colonial maps, *Ultramar* manuscripts, botanical/geographical expeditions, and European emigration holdings | `VERIFIED` | Live HTTP 200 JSON API (`wskey=api2demo`). Useful for locating Spanish/Portuguese *Ultramar* cartography and European departure collections. |
| **FamilySearch Catholic & Civil Collections** (Mexico, Peru, Bolivia, Brazil, Colombia, Guatemala, Chile, Argentina) | Free digitized Catholic *bautismos*, *matrimonios*, *defunciones*, *informaciones matrimoniales*, and 19th–20th c. *Registro Civil* / *Cartórios* across Latin America (many sets browsable image-by-image where unindexed!) | `DOCUMENTED` | Requires free FamilySearch account in browser; **do not stop at the search index**—browse unindexed parish microfilm images page-by-page using the Catalog by *municipio* / *parroquia*. |
| ***AGN Mexico*, *AGN Peru*, *AGN Colombia*, *AGCA Guatemala*** | National colonial & early-republican archives: **AGN Mexico** (*Indios, Tierras, Tributos, Californias, Provincias Internas, Inquisición, Vínculos*); **AGN Peru** (*Derecho Indígena, Tributos, Protocolos Notariales*); **AGN Colombia** (*Caciques e Indios, Negros y Esclavos, Genealogías, Poblaciones*); **AGCA Guatemala** (*Asuntos Indígenas, Cofradías, Tierras*) | `DOCUMENTED` | Online catalogs/inventories vary in coverage and availability; high-resolution manuscript files often require reading-room or formal archival reproduction requests. |
| ***Arquivo Nacional SIAN* & *Museu da Imigração SP* (Brazil)** | **SIAN** (`sian.an.gov.br` — Rio port arrivals `1875–1987`, *Sesmarias*, judicial & police records); **Museu da Imigração SP** (`acervodigital.museudaimigracao.org.br` — Hospedaria de Imigrantes do Brás `1887+` & Santos lists); **Hemeroteca Digital** (`memoria.bn.gov.br`) | `DOCUMENTED` | SIAN requires free portal registration and faces intermittent Rio-port DB maintenance; Hemeroteca Digital uses CAPTCHAs (inspect interactively in browser). |
| ***CEMLA* Argentina (`cemla.com/buscador/`)** | 4M+ port-of-Buenos Aires ship arrivals (`1800–1960`) with ship name, arrival date, age, nationality, occupation, and port of embarkation | `DOCUMENTED` | **CAPTCHA-gated** web search — run interactively in a browser, never automate around the CAPTCHA. |
| ***TSE Costa Rica* (`tse.go.cr` / FamilySearch)** | Tribunal Supremo de Elecciones civil registry (`1888+`, births/marriages/deaths + *cédula* indexes bridging back to 19th-c. families) | `DOCUMENTED` | Public lookup portal / FamilySearch partner collections; enforce strict living-privacy redaction for modern records. |
| ***Chile Registro Civil (1885+)* & *Mapuche Títulos de Merced*** | Chilean *Registro Civil* (`1885+`, extensively digitized on FamilySearch) + **CONADI / Archivo Nacional de la Administración** *Títulos de Merced* (`1884–1929`, ~2,918 collective Mapuche land grants listing *lonko* & every family member!) | `DOCUMENTED` | FamilySearch holds 1885+ civil & 1600s–1900s Catholic parishes; CONADI *Archivo General de Asuntos Indígenas* (Temuco) holds original *Títulos de Merced* & *Radicaciones*. |
| ***PARES / AGI Seville* (`pares.mcu.es`)** | Portal de Archivos Españoles — **Archivo General de Indias** (*Pasajeros a Indias / Contratación*, *Indiferente General*, *Audiencias* of México, Guadalajara, Lima, Charcas, Quito, Santa Fe, Guatemala, Chile, Buenos Aires) & *Archivo Histórico Nacional* (*Inquisición, Consejos*) | `DOCUMENTED` | Free online catalog & digitized manuscripts (`pares.mcu.es`), subject to Spanish cultural-portal bot/rate protections; consult interactively in browser. |

---

## Core Colonial & Indigenous Genealogical Methodology

### 1. Colonial Parish Segregation (*Libros de Españoles* vs. *Indios / Castas / Pardos / Mulatos / Esclavos*)

Until independence and the gradual abolition of legal *casta* entries in church books (**~1821–1824** in Mexico, Central America, Colombia, Peru, Bolivia, Chile, and Río de la Plata; **until 1888** for *escravos/forros* in Brazil), Catholic priests maintained **physically separate registers** within the very same parish:

- ***Libros de Españoles* (or *Blancos*):** *Peninsulares* (born in Spain), *Criollos* (Spanish descent born in the Americas), and high-status *Mestizos/Castizos* who passed socially as *españoles*.
- ***Libros de Indios* (or *Naturales*):** Indigenous tributaries, *originarios*, and *forasteros* attached to a *pueblo de indios*, *barrio*, *parcialidad*, or *ayllu*.
- ***Libros de Castas / Mestizos / Pardos / Mulatos / Negros / Esclavos* (or *Quebrados* / *Gente de Color*):** Mixed-heritage (*mestizo, castizo, coyote, lobo, morisco, zambo*) and Afro-descendant (*negro, mulato, pardo, criollo/crioulo, forro/liberto, esclavo/escravo*) parishioners. In some dioceses *Indios* and *Castas* shared a single combined volume (*Libro de Indios y Castas*).

**Why Ancestors "Vanish" in Parish Research:**
1. **The Split-Book Illusion:** You find a couple's *Español* marriage or one child's baptism in *Españoles*, assume the parish has a gap for the remaining siblings, and stop—never opening the parallel *Castas* or *Indios* volume for the exact same years!
2. ***Calidad* Drift Across a Single Lifetime:** Colonial *calidad* was not a modern DNA test; it blended phenotype, dress, tribute status, occupation, parentage, and local reputation. A child baptized in *Castas* as *coyote* or *mestizo* could marry in *Indios* if raised in an Indigenous *barrio*, or later appear as *castizo* / *español* upon gaining property or *vecino* status. Siblings with the **same two parents** routinely carry different *calidad* labels!
3. **Use *Compadrazgo* (Godparents) to Bridge Segregated Books:** Because godparents (*padrinos*) often crossed *calidad* boundaries—e.g., an *español* landowner or *forro* artisan sponsoring an *indio* or *esclavo* child, or an aunt/uncle appearing as *padrino*—transcribing **every godparent and witness** reveals kinship invisible in surname-only indexes.

### 2. Catholic *Dispensas de Consanguinidad y Afinidad* (*Informaciones Matrimoniales*)

Before a Catholic marriage could proceed, the diocese required a pre-marital investigation (*información matrimonial* / *diligencia matrimonial* / *processo de habilitação matrimonial* in Brazil). Whenever the couple was related within the **canonical 4th degree** of blood (*consanguinidad*) or marriage/illicit union (*afinidad*), or spiritually via *compadrazgo* (*parentesco espiritual*), the dossier escalated into a **Dispensa Matrimonial** containing:
- A **drawn multi-generation kinship diagram (*árbol genealógico*)** tracing both bride and groom up to the shared great-great-grandparents;
- **Sworn depositions** from elderly community witnesses naming deceased parents, grandparents, origins, and migrations;
- **Exact canonical degree notation**—which differs sharply from modern civil-law counting! Use `decode-dispensa-and-padron` before drawing your tree:
  - **`2º con 2º` (or *segundo grado igual*)** = **1st cousins** (2 generations back to common grandparents).
  - **`3º con 3º` (or *tercer grado igual*)** = **2nd cousins** (3 generations back to common great-grandparents).
  - **`4º con 4º` (or *cuarto grado igual*)** = **3rd cousins** (4 generations back to common 2x-great-grandparents).
  - **`2º con 3º`, `3º con 4º` (*grados desiguales / mixtos*)** = unequal generational remove (e.g., `3º con 4º` = **2nd cousins once removed** — Spouse A is 3 generations from the shared ancestor, Spouse B is 4 generations!).
  - **`Afinidad` (*1º, 2º, 3º grado*)** = kinship through a **previous spouse** (or *afinidad por cópula ilícita*—kinship through a prior unmarried partner!), proving a previous marriage or half-sibling relationship that may not survive in parish books.

### 3. Indigenous Surname, Toponym & Orthographic Continuity (`decode-casta-and-orthography`)

| Tradition / Region | Signature Indigenous Surnames & Morphemes | Colonial Orthographic & Archival Traps |
|---|---|---|
| **Nahuatl (Central Mexico, Puebla, Tlaxcala, Oaxaca, Guerrero)** | *Moctezuma, Cuauhtémoc, Xóchitl, Chimalpopoca, Tlacaelel, Netzahualcóyotl, Ixcoatl, Tecpan, Tlalli, Mazatl*; reverential **`-tzin`** (*Malintzin*); locatives **`-tlan`**, **`-tepec`**, **`-co`**, **`-cingo`**, **`-pan`**. | Colonial priests frequently recorded **baptismal given names + Spanish patronymic or devotional surname** (*Juan de la Cruz*, *María de Jesús*), or paired a Nahuatl **calpulli/barrio toponym** with a Spanish saint name (*Pedro de Santiago Tlatelolco*). Watch **`x ↔ j ↔ s`** (*Xochitl/Sochitl*, *Ximénez/Jiménez*), **`hu ↔ gu ↔ u`** (*Huexotzingo/Guexocingo*), **`qu ↔ c`**, and **`tl ↔ cl`**. |
| **Maya (Yucatán, Campeche, Quintana Roo, Guatemala Highlands, Chiapas)** | **Yucatec patronymic lineages (*ch'ibal*):** *Pech, Canul, Dzul, Poot, Balam, Xiu, Cocom, Cupul, Chan, May, Tun, Ek, Cauich, Uc, Yam, Pat, Hau, Moo, Pool, Noh, Tzuc, Chuc, Chi, Tzab, Keb*. **K'iche'/Kaqchikel/Q'eqchi' (Guatemala):** *Pop, Choc, Caal, Cucul, Coc, Tzul, Yat, Xol, B'atz', Kawek, Tz'ikin, Ajpub'*. | Unlike Central Mexico, Yucatec and Highland Maya **preserved pre-Hispanic *ch'ibal* clan surnames continuously through the colonial era into modern civil registries**! Watch Spanish **`x` = English "sh"** (*Xol, Xiu*), **`dz`/`tz`** shifts (*Dzul/Zul*), and **`k`/`c`/`qu`** swaps (*Keb/Queb/Ceb*, *Canul/Kanul*). |
| **Quechua & Aymara (Peru, Bolivia, Ecuador, N. Chile, NW Argentina)** | **Quechua:** *Quispe* (crystal/glass), *Huamán/Guamán* (falcon), *Condori/Cúndor* (condor), *Choque/Choquehuanca*, *Ccahuana*, *Yupanqui*, *Cápac*, *Túpac*, *Puma*, *Vilca*, *Rimachi*, *Sullca*, *Ñahui*. **Aymara (Altiplano):** *Mamani*, *Apaza*, *Choque*, *Quispe*, *Alanoca*, *Limachi*, *Callisaya*, *Nina*, *Ticona*, *Marca*, *Huanca*, *Pari*, *Quisbert*. | **Quechua/Aymara Aspirated & Glottalized Consonants:** Colonial scribes wrote **`cc`/`c`/`k`/`q`** (*Ccahuana/Cahuana*, *Qhispi/Quispe*), **`hu`/`gu`/`w`** (*Huamán/Guamán/Waman*), **`ll`/`y`** (*Callisaya/Calisaya*), and **`tt`/`th`/`t`** (*Tito/Thito*). Check **Andean *Visitas* and *Revisitas de Tributarios*** (*AGN Peru*, *ABNB Sucre*, *ANE Quito*) separating ***originarios*** (landed *ayllu* members) from ***forasteros*** (migrants who moved to avoid *mita* or tribute—often coming from hundreds of kilometers away!). |
| **Guaraní (Paraguay, NE Argentina Misiones, Corrientes, S. Brazil)** | *Guarani, Guaycurú, Ñandú, Yacaré, Mboreví, Yvonne/Yvoty, Arapey, Ita, Pirí, Curuzú, Tacuarí, Paraguá, Tupa, Cambá, Carai*. | In the **30 Jesuit *Misiones* (1609–1767)**, Guaraní converts were registered with Christian first names and **Guaraní family/clan names or Spanish saint surnames** (*Guayraré, Ñeenguirú, Abiarú*), organized by ***cacicazgos*** inside each *reducción*. After the 1767 Jesuit expulsion, survivors dispersed into Paraguay, Corrientes, Entre Ríos, and Rio Grande do Sul. |
| **Mapuche / *Mapudungun* (Southern Chile & Argentine Patagonia/Neuquén)** | **Totemic & Nature Clan Suffixes:** **`-leo`** (*leufú* = river: *Catrileo, Marileo, Curileo, Huenuleo*), **`-pan`** (*pangui* = puma: *Huaiquipan, Calfupan, Nahuelpan, Millapan*), **`-man`** (*mañque* = condor: *Huenchumán, Loncomán, Ancamán*), **`-queo`** (flint/thunder: *Painequeo, Ñancuqueo, Llancaqueo*), **`-cura`** (stone: *Curamil, Huilicura, Millacura*), **`-llan`** (green bead: *Melillán, Ancallán*), **`-nahuel`** (jaguar), **`-ñanco`** (eagle), **`-huenu`** (sky). | Chile's **1884–1929 *Títulos de Merced*** (2,918 collective land grants in Araucanía/Bio-Bío/Los Ríos/Los Lagos) are the Rosetta Stone of Mapuche genealogy—recording the *lonko* (chief) and **every living household member with exact ages and kinship links**. Spanish clerks routinely swapped **`hu/gu/w`**, **`ng/g`**, **`ll/y`**, and **`k/qu/c`**. |

### 4. Iberian vs. Luso-Brazilian Surname Order & Devotional Name Traps

- **Spanish America (`Paterno + Materno`):** *Juan Carlos Mendoza Quispe* → Father's paternal surname = **`Mendoza`**, Mother's paternal surname = **`Quispe`**.
- **Brazil (`Materno + Paterno`):** *João Carlos Quispe Mendoza* (or *Silva Santos*) → Father's paternal surname is typically **LAST** (`Mendoza` / `Santos`), while the mother's surname sits in the middle (`Quispe` / `Silva`). **Never apply Spanish order to Brazilian records or vice versa**, and remember Brazilian siblings sometimes took *different* combinations of grandparents' surnames or devotional names!
- **Devotional / Religious Surname Trap:** Across both Spanish America and Brazil (1600s–1850s), women, *expósitos* (foundlings), *hijos naturales*, and newly baptized Indigenous/enslaved adults frequently bore religious names (**de la Cruz, de Jesús, del Rosario, de los Santos, dos Anjos, da Conceição, das Chagas**) that were **NOT inherited** from a father! Always verify parentage from the body of the baptism/marriage text rather than assuming shared surnames equal shared bloodlines.

---

## Seven Regional Research Corridors (`route-latam-deep`)

1. **`mexico-northern-frontier-central` (Central Mexico, *Bajío*, & Northern *Misiones/Presidios* — US Southwest):**
   - **Central & Southern Mexico:** *AGN Mexico* (*Indios, Tierras, Tributos, Inquisición, Bienes Nacionales*), FamilySearch *Informaciones Matrimoniales* (Morelia/Michoacán, Guadalajara/Nueva Galicia, Puebla, Oaxaca, México), and municipal *Registro Civil* (`1859/1867+`).
   - **Northern Frontier & US Southwest (Sonora, Chihuahua, Coahuila, Nuevo León, Nuevo Santander/Tamaulipas, Durango, Texas *Bexar*, New Mexico *SANM*, Arizona *Tubac/Tumacácori*, Californias):** Use **Presidio Military Service Rolls (*Hojas de Servicio* & *Listas de Revista*)**, **Mission Sacramental Registers** (*Huntington Early California Population Project*, New Mexico *Diligencias Matrimoniales*), **1777–1793 *Padrones de Revillagigedo***, and **Spanish/Mexican Land Grants** alongside live **`nara-latam-border`** (`RG 85` Border Crossings `1895–1964`, `Bracero` `1942–1964`). Watch for **Apache/Comanche/Navajo/Genízaro captives** baptized as *indios de rescate* in New Mexico and Coahuila!
2. **`andean-peru-bolivia-ecuador` (Viceroyalty of Peru, *Charcas*/Bolivia & *Quito*/Ecuador):**
   - Anchor in **FamilySearch Catholic parishes** (1550s–1900s), **AGN Peru** (*Derecho Indígena, Tributos, Protocolos Notariales*), **ABNB Sucre** (Bolivia — *Expedientes Coloniales, Minas, Revisitas*), **ANE Quito** (*Indígenas, Real Hacienda*), and diocesan *Expedientes Matrimoniales* (Cusco, Lima, Arequipa, Trujillo, La Paz, Cochabamba, Quito, Cuenca).
   - Bridge broken local lines via **1570s Toledo *Visitas***, **17th–19th c. *Revisitas de Tributarios*** (tracking *originarios* vs. *forasteros* back to their home *ayllu* and *corregimiento*!), *Cofradía* books, and **notarial *testamentos de indios***.
3. **`brazil-interior-and-immigrants` (Interior *Sertão*, *Sesmarias*, *Escravos*, *Bandeirantes* & *Colonização*):**
   - **Colonial & *Sertão* Core:** Silva Leme's ***Genealogia Paulistana*** (`ia-latam-genealogy`), Pedro Taques's *Nobiliarchia Paulistana*, **São Paulo *Maços de População* (`1765–1866`)**, ***Sesmarias*** land grants, ***1854 Registro Paroquial de Terras***, and **Minas Gerais / Bahia / Pernambuco / Ceará / Goiás** *Cúria* parish books (*Livros de Batismos de Escravos e Forros*, *Justificações de Batismo*, *Processos de Genere*), *Inventários Post-Mortem*, and *Escrituras de Alforria* (manumission deeds).
   - **Southern & Southeast *Colonização*:** Bridge **Museu da Imigração SP**, **SIAN**, and state portals (SC/PR/RS/ES/MG) to **colonial land-lot registries (*Lotes Coloniais / Núcleos Coloniais*)** where German, Italian, Polish, Ukrainian, and Japanese immigrants received numbered plots (*Linha / Travessão / Lote*).
4. **`colombia-venezuela-gran-colombia` (New Granada / Venezuela / *Gran Colombia*):**
   - **Colombia:** **AGN Colombia** (*Caciques e Indios*, *Negros y Esclavos*, *Poblaciones*, *Genealogías*, *Capellanías*), FamilySearch Catholic parishes, and regional archives (*Archivo Histórico de Antioquia*, *Boyacá/Tunja*, *Cauca/Popayán*, *Cartagena*). Note the sharp distinction between **Antioquia** (tightly endogamous mountain parishes with dense *dispensas*), **Altiplano Cundiboyacense** (*Muisca resguardos*), and **Pacific/Caribbean Coast** (*palenques*, *manumisión* juntas `1821–1851`).
   - **Venezuela:** Diocesan *Matrículas de Parroquia* (annual household-by-household priest censuses!), *Archivo General de la Nación (Caracas)*, **1854 Abolition registers**, and ***Gracias al Sacar* / *Limpieza de Sangre*** petitions by *pardos* seeking legal advancement.
5. **`central-america-maya` (Guatemala, El Salvador, Honduras, Nicaragua, Costa Rica, Panama):**
   - **Guatemala:** **AGCA** (*Archivo General de Centro América* — *Tierras, Tributos, Cofradías, Protocolos*), **RENAP** modern civil registry, and Catholic parish books preserving K'iche', Kaqchikel, Mam, and Q'eqchi' surnames.
   - **Costa Rica:** **TSE** (`1888+` civil registry, exceptionally complete!) + Cartago colonial *protocolos* and Limón Afro-Caribbean corridors (`caribbean-west-indian-and-creole-genealogy`).
   - **El Salvador, Honduras, Nicaragua, Panama:** Parish books on FamilySearch + *AGI Guatemala/Panamá* (`PARES`). Watch **1932 *La Matanza* / 1980s civil wars** (El Salvador, Guatemala) and **1931 Managua earthquake** losses—recover missing civil records via diocesan duplicate parish copies (*curias episcopales*) and notarial protocols.
6. **`southern-cone-ar-uy-cl-py` (Argentina, Uruguay, Chile & Paraguay):**
   - **Argentina:** **CEMLA** (`1800–1960`, CAPTCHA-gated!), **1869 & 1895 National Censuses** + **1778 *Censo de Vértiz***, Catholic parishes (note **Tucumán / Salta / Jujuy / Santiago del Estero** colonial *visitas* & *encomiendas* connecting directly to Charcas/Bolivia!), and **Abuelas de Plaza de Mayo / CONADI** (`1976–1983`).
   - **Chile:** **1885+ *Registro Civil*** (FamilySearch), **1600s–1800s Catholic parishes**, ***Archivo de Escribanos***, and **Mapuche *Títulos de Merced* (`1884–1929`)**.
   - **Uruguay:** *Registro Civil* (`1879+`), Montevideo/Colonia/Canelones parishes, **1836–1842 Afro-Uruguayan *Libros de Morenos y Pardos* / Military Battalions**, and **Charrúa** archival records (`Salsipuedes 1831` aftermath).
   - **Paraguay:** Jesuit *Misiones* (`1609–1767`), *Archivo Nacional de Asunción* (*Sección Historia / Nueva Encuadernación / Propiedades y Testamentos*), and **1864–1870 War of the Triple Alliance** demographic collapse—expect multi-generational **matrilineal households** where children carry maternal surnames without surviving paternal civil links.
7. **`indigenous-casta-parish-strategy` (Cross-Regional Master Strategy for Segregated & Missing Colonial Books):**
   - Step-by-step protocol: (1) Exhaust post-1860 civil & border records to lock exact *municipio/parroquia*; (2) Pull **all** parallel colonial book series (*Españoles, Indios, Castas, Pardos, Esclavos*) for ±15 years; (3) Harvest *Informaciones Matrimoniales / Dispensas* for 3–4 generation ancestor jumps; (4) Cross-index godparents (*padrinos*), *cofradías*, and *testamentos*; (5) Escalate to *Visitas, Tributos, Padrones, Sesmarias*, and *AGI/PARES*.

---

## Mandatory Firewalls (Anti-Myth, Verification & Living-Privacy)

1. **FAKE "SEPHARDIC / CONVERSO SURNAME LIST" FIREWALL (`FALSE`):**
   - Internet lists claiming *"García, Rodríguez, Martínez, Pérez, Gómez, López, Silva, Pereira, Oliveira, or Mendoza prove Sephardic Jewish ancestry"* are **genealogically worthless**. Converted Iberian Jews (*conversos/cristãos-novos*) adopted the **exact same common Christian surnames** held by millions of Old Christians. Only a **continuous documented paper trail** to an **Inquisition trial (*AGN México Ramo Inquisición*, *Torre do Tombo*, *PARES*)**, a ***Limpieza de Sangre* dossier**, or a **documented colonial Pernambuco/Monterrey/New Mexico *converso* pioneer** proves Sephardic/Converso descent.
2. **ROYAL AZTEC / INCA DESCENT MYTH FIREWALL (`FALSE`):**
   - Bearing a famous Indigenous surname (*Moctezuma, Cuauhtémoc, Túpac, Yupanqui, Atahualpa, Quispe*) or repeating family oral tradition **never** proves descent from Huey Tlatoani or Sapa Inca nobility. Require primary colonial documentation: **AGI *Informaciones de Méritos y Servicios***, **AGN *Vínculos y Mayorazgos* / *Cacicazgos***, or **Spanish Crown *Real Cédula* / *Cacique* succession litigation**.
3. **STABILIZING *CALIDAD* / DNA ETHNICITY FIREWALL:**
   - Never retroactively rewrite a colonial ancestor's recorded *calidad* (*indio, mestizo, pardo, castizo, español*) to match modern identity categories or commercial DNA percentages; always transcribe the clerk's verbatim term in quotes with citation context. Commercial autosomal DNA ethnicity percentages cannot substitute for parish/civil documentation or enroll someone in an Indigenous community.
4. **STRICT LIVING-PRIVACY FIREWALL:**
   - Never output or publish living individuals' full birthdates, Brazilian CNJ *matrículas*/CPFs, Mexican CURPs/RFCs, Argentine/Peruvian DNIs, Chilean RUTs, Costa Rican *cédulas*, or unredacted contact details.
5. **NO FABRICATION OR CAPTCHA/LOGIN BYPASS:**
   - Never fabricate archival identifiers (`naId`, AGI *legajo*, FamilySearch film/image numbers, *Título de Merced* number) and never automate around CAPTCHAs (`cemla.com`, `memoria.bn.gov.br`, `pares.mcu.es`).

---

## Attribution & Rate Limiting

- Cross-process file-locked `1 req/s` polite HTTP ceiling (`/tmp/latam_deep_subgroups_ratelimit.lock`) with explicit `User-Agent`.
- Developed under the Apache License, Version 2.0 (`LICENSE` and `NOTICE`).

## Live Official IBGE Brazil & INEGI Mexico APIs

### 1. Official IBGE Brazil API (`ibge-brazil`, HTTP 200 zero-key)
Queries Brazil's **IBGE Censo Demográfico Names API** (`servicodados.ibge.gov.br/api/v2/censos/nomes/`, birth-decade frequency from `<1930` through `2010` for namesake-collision assessment) AND the **IBGE Localidades API** (`servicodados.ibge.gov.br/api/v1/localidades/`, all 5,570 official Brazilian municipalities & microregions):
```bash
uv run scripts/latam_deep_subgroups_cli.py ibge-brazil --name "Severino" --output /tmp/ibge_severino.json
uv run scripts/latam_deep_subgroups_cli.py ibge-brazil --state-uf BA --filter-municipality "Cachoeira" --output /tmp/ibge_ba.json
```
*Cartório Mother-Municipality Rule:* Many modern Brazilian municipalities emancipated after 1950 — pre-emancipation civil acts remain in the *município-mãe* Cartório!

### 2. Official INEGI Mexico Geographic Catalog (`inegi-mexico`, HTTP 200 zero-key)
Queries Mexico's official **INEGI Marco Geoestadístico** (`gaia.inegi.org.mx/wscatgeo/mgee/` & `/mgem/{state}`) for exact state & municipal `cvegeo` codes to align Registro Civil (1859+) and Catholic parish boundaries:
```bash
uv run scripts/latam_deep_subgroups_cli.py inegi-mexico --state-code 14 --filter "Tepatit" --output /tmp/inegi_jalisco.json
```
