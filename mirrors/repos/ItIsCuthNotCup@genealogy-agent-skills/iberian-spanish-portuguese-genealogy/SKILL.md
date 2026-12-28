---
name: iberian-spanish-portuguese-genealogy
description: >-
  Evidence-first genealogy workflow for Peninsular Spain, the Canary Islands,
  Basque Country, Catalonia, Galicia, Continental Portugal, the Azores, and
  Madeira. Bundles a Python 3.10+ stdlib-only CLI querying live HTTP-200 verified
  open APIs — Portuguese GeoAPI (json.geoapi.pt for all 3,259 freguesias, 308
  concelhos & 29 distritos/ilhas), Wikidata Action API (Iberian municipios,
  parishes, INE codes & historical persons), Europeana Spain & Portugal,
  Arquivo.pt Portuguese Web Archive, and Internet Archive Iberian books — plus
  a deterministic 55+ term Iberian Paleography & Abbreviation Decoder
  (Xptobal, Jph, Dho, Vecº, 7bre–Xbre month-trap firewall, digo, a rogo de,
  exposto, dispensa de 3º/4º grau, Basque caserío, Catalan capítols & Portuguese
  alcunha rules) and a Regional Archive & Emigration-Bridge Router (PARES,
  Catastro de Ensenada, Pasajeros a Indias, Digitarq, Tombo.pt, Passaportes,
  Róis de Confessados, Azores CCA & Madeira ABM).
---

# Iberian Genealogy: Spain, Portugal, Azores & Madeira

## Overview
Iberian Catholic parish and state archives are extraordinarily genealogically dense — routinely naming **all four grandparents** (*abuelos paternos y maternos* / *avós paternos e maternos*) inside a single infant baptism, and preserving house-by-house Easter confession rolls and 18th-century property censuses — **provided** you account for four structural traps:
1. **The 40-Year Civil Registration Gap (`1871` vs `1911`):** Mandatory nationwide *Registro Civil* began in **Spain on 1 January 1871**, whereas Portugal's mandatory *Registo Civil* did not begin until **1 April 1911** (leaving 1871–1911 Portuguese ancestors inside Catholic parish books!).
2. **The `7bre`–`Xbre` Roman Month-Number Trap:** `7bre`/`7bro`, `8bre`/`8bro`, `9bre`/`9bro`, and `Xbre`/`10bro` mean **September (09), October (10), November (11), and December (12)** — NEVER July–October.
3. **Regional Languages & Surname Rules:** Castilian dual-surname order (*Apellido Paterno + Materno*), Portuguese maternal-first/devotional/village-*alcunha* shifts, Basque *caserío* (*baserri*) farmstead names, Catalan *capítols matrimonials* & *renoms*, and Galician–Minho cross-border overlap.
4. **Atlantic Emigration Super-Bridges:** Before crossing the ocean in US, Hawaiian, Brazilian, Cuban, Argentine, or Caribbean records, pull **Azores CCA**, **Madeira ABM**, Continental Portuguese **Livros de Passaportes** (1835–1960s), or Spanish **PARES *Pasajeros a Indias*** (1509–1790).

## Dependencies
- `uv` (to run the bundled Python 3.10+ stdlib-only CLI `scripts/iberian_cli.py`)
- Pair with `genealogy-gps-research`, `latin-american-caribbean-and-hispanic-genealogy`, `surname-reverse-engineering`, and `open-archives-and-books`.

## Quick Start
```bash
# 1. Resolve Portuguese freguesia, concelho & Azores/Madeira/Digitarq archive routing (json.geoapi.pt)
uv run scripts/iberian_cli.py pt-geo \
  --municipio "Ponta Delgada" --output /tmp/pt_ponta_delgada.json
uv run scripts/iberian_cli.py pt-geo \
  --freguesia "Madalena" --output /tmp/pt_madalena.json

# 2. Resolve Spanish/Portuguese places, INE codes, coordinates & historical persons (Wikidata API)
uv run scripts/iberian_cli.py wikidata-iberia \
  --query "Ribadavia" --kind place --country spain --language es \
  --output /tmp/wd_ribadavia.json

# 3. Search digitized Spanish & Portuguese archival items (Europeana API v2)
uv run scripts/iberian_cli.py europeana-iberia \
  --query "genealogia" --country spain --rows 5 \
  --output /tmp/eu_spain.json

# 4. Search Portuguese historical web archives (Arquivo.pt)
uv run scripts/iberian_cli.py arquivo-pt \
  --query "genealogia Açores" --limit 5 --output /tmp/arq_acores.json

# 5. Search Internet Archive Iberian genealogies, nobiliários & provincial dictionaries
uv run scripts/iberian_cli.py ia-iberian \
  --query "nobiliario" --country portugal --rows 5 \
  --output /tmp/ia_nobiliario.json

# 6. Decode 16th-19th c. Iberian manuscript abbreviations, 7bre-Xbre months & legal formulas
uv run scripts/iberian_cli.py decode-iberian-manuscript \
  --text "En 9bre de 1784 Xptobal Antº vecº digo natl fº l.mo de Jph e Mª, dispensa 3º grau, a rogo de Fran.co" \
  --output /tmp/decode_sample.json

# 7. Route Iberian & Atlantic island archives + diaspora bridges
uv run scripts/iberian_cli.py route-iberia \
  --region madeira --year 1882 --surname "Gouveia" --diaspora hawaii \
  --output /tmp/route_madeira.json
```

---

## Live Endpoints & Regional Archive Playbook

| Resource / Region | Status | Primary Archives & High-Yield Record Classes | Critical Traps & Breakthroughs |
| --- | --- | --- | --- |
| **Portuguese GeoAPI (`json.geoapi.pt`)** | `VERIFIED` (Live HTTP 200) | Resolves all **3,259 *freguesias***, **308 *concelhos***, and **29 *distritos/ilhas*** (Continental Portugal, **Azores**, **Madeira**), INE codes (`codigoine`), centroids, census counts, and maps straight to **Digitarq / Tombo.pt / CCA / ABM**. | **2013 *União das Freguesias* Trap:** Modern mergers collapsed rural parishes administratively; pre-1911 church registers remain filed under each historic parish name on **Tombo.pt**. |
| **Wikidata Action API (`www.wikidata.org/w/api.php`)** | `VERIFIED` (Live HTTP 200) | Resolves Spanish *municipios/provincias/comarcas* (with **Spanish INE code `P772`**!), Portuguese parishes, coordinates (`P625`), archive repositories (`P485`), and historical persons (`DBE RAH`, `PARES` authority IDs). | Uses `wbsearchentities` + `wbgetentities` cleanly (avoiding WDQS SPARQL outage throttling). |
| **Europeana Spain & Portugal (`api.europeana.eu`)** | `VERIFIED` (Live HTTP 200) | Searches digitized Spanish & Portuguese archival collections aggregated via **Hispana / Archives Portal Europe / BNP** (including *Archivo Histórico de la Nobleza*, titles, *mayorazgos*, and manuscripts). | Use `country=spain`, `portugal`, or `both` via `europeana-iberia`. |
| **Arquivo.pt (`arquivo.pt/textsearch`)** | `VERIFIED` (Live HTTP 200) | Portuguese Web Archive (1996–present): captures defunct municipal heritage pages, *freguesia* parish indexes, Azorean/Madeiran diaspora societies, and *Diário da República* notices. | Ideal for recovering vanished local genealogy blogs and parish transcriptions. |
| **Internet Archive (`archive.org/advancedsearch.php`)** | `VERIFIED` (Live HTTP 200) | Open Iberian books: Pascual Madoz *Diccionario Geográfico* (1845–50), *Nobiliários*, diocesan parish inventories, *Catastro de Ensenada* editions, and printed *Pasajeros a Indias* volumes. | Query with `ia-iberian` (`--country spain|portugal|both`). |
| **Peninsular Spain (*Registro Civil*, *PARES*, Diocesanos)** | `DOCUMENTED` | ***Registro Civil* (1 Jan 1871+)**; Catholic diocesan parish books (1500s–1900s); ***PARES*** (`pares.cultura.gob.es` — *Pasajeros a Indias* 1509–1790, ***Catastro de Ensenada*** 1749–56, *Chancillerías* *Pleitos de Hidalguía*, *Inquisición* & *Limpieza de Sangre*); municipal *Quintas* drafts; *Ley de Memoria Democrática*; *BNE Hemeroteca* & *FamilySearch Spain*. | **1936–39 Civil War Burned Parishes:** Pivot immediately to Diocesan duplicates/*Expedientes Matrimoniales*, municipal *Quintas*, notarial *Protocolos*, and post-1871 *Registro Civil*. **Never bypass logins/CAPTCHAs.** |
| **Canary Islands** | `DOCUMENTED` | *Registro Civil* (1871+); Diocesan Archives of **La Laguna** (Tenerife/La Palma/Gomera/Hierro) & **Canarias** (Gran Canaria/Lanzarote/Fuerteventura); Provincial notarial *protocolos* (emigration contracts to Cuba, Venezuela, Puerto Rico, Uruguay & Louisiana *Isleños*). | Early 16th-c. Canarian parishes absorbed heavy Portuguese/Azorean/Madeiran immigration — check Portuguese surname variants! |
| **Basque Country, Catalonia & Galicia** | `DOCUMENTED` | **Basque/Navarre:** **DOKUKLIK / AHEB** (Bizkaia digitized!), San Sebastián, Vitoria, Pamplona; *hidalguía universal* dossiers. **Catalonia/Valencia/Balearics:** *Arxius Diocesans*, *Arxius Comarcals* (*Capítols Matrimonials*), *ACA* (via PARES), *Cadastre de Patiño*. **Galicia:** *Arquivo do Reino de Galicia*, *Catastro de Ensenada*, notarial *foros*. | Basque *caserío* house-names shifted across tenancies; Catalan names switch between Catalan & Castilian forms; in Cuba/Argentina/Uruguay, ALL Spaniards were called *"gallegos"*. |
| **Continental Portugal (*Registo Civil*, *Tombo.pt*, *Digitarq*)** | `DOCUMENTED` | ***Registo Civil* (1 Apr 1911+)**; **Tombo.pt** parish finder -> **Digitarq / Torre do Tombo** & 16 regional *Arquivos Distritais* (plus ADB Braga & AUC Coimbra); *Habilitações do Santo Ofício*; ***Livros de Passaportes*** (1835–1960s); ***Róis de Confessados***. | Portugal's civil registration began **40 years AFTER Spain (1911 vs 1871)**! Pre-1911 searches belong in parish books (subject to ~100-year privacy windows on online births). |
| **Azores (*CCA*)** | `DOCUMENTED` | **CCA — *Centro de Conhecimento dos Açores*** (`culturacores.azores.gov.pt/ig`): FREE high-res scans of Baptismos, Casamentos, Óbitos, *Róis de Confessados*, *Processos de Casamento* & *Passaportes* across all 9 islands (Ponta Delgada, Angra do Heroísmo, Horta). | Major bridge to **New England, California, Hawaii, Bermuda & Southern Brazil (1748–56 *Casais Açorianos*)**. Watch US census labels *"Western Islands" / "Fayal"*. |
| **Madeira & Porto Santo (*ABM*)** | `DOCUMENTED` | **ABM — *Arquivo e Biblioteca da Madeira*** (`arquivo-abm.madeira.gov.pt`): FREE deeply name-indexed portal of Baptisms, Marriages, Deaths, Passports, *Róis de Confessados* & Wills with attached scans. | Major bridge to **Hawaii (1878–1913 contract ships), Guyana (Demerara), Trinidad, Antigua, Brazil, Venezuela & South Africa** (plus 1846–53 Presbyterian exiles). |

---

## Emigration Super-Bridges: Azores CCA, Madeira ABM & *Passaportes*

When tracing an emigrant who appears in Boston, New Bedford, Fall River, California, Honolulu, Rio de Janeiro, São Paulo, Havana, Caracas, Georgetown (Demerara), or Port of Spain:
1. **Extract the Portuguese *Processo de Passaporte* (1835–1960s):** Kept by each *Governo Civil* (filed in Continental *Arquivos Distritais* via Digitarq, **Azores CCA**, and **Madeira ABM**). Passport ledgers and dossiers routinely list:
   - Exact **freguesia & concelho of birth**, **parents' names**, **age**, **marital status**, **ship & destination port**, and often an attached ***Carta de Chamada*** (invitation/sponsorship letter from a relative already in Brazil, the US, or Hawaii!).
2. **Azores → US / Hawaii / Brazil:**
   - **New England & California:** Whaling, textile-mill, and dairy families in New Bedford, Fall River, Providence, and California's Central Valley/East Bay trace overwhelmingly to Pico, Faial, São Jorge, Flores, Terceira, and São Miguel. Check US Naturalization Declarations (which name the island/village and ship) alongside **CCA Passaportes**.
   - **Southern Brazil (*Santa Catarina & Rio Grande do Sul*, 1748–1756):** Thousands of *Casais Açorianos* emigrated under Crown sponsorship; check **CCA** parish baptisms + *Processos de Passaporte* / military lists.
3. **Madeira → Hawaii / Guyana / Trinidad / South Africa:**
   - **1846–1853 Religious/Famine Exodus:** Roughly 2,000 Madeirans (including Dr. Robert Reid Kalley's Protestant converts) emigrated to **Trinidad, British Guiana (Demerara), Antigua, St. Kitts**, and **Jacksonville/Springfield, Illinois**. Always search **ABM Madeira** for pre-departure Catholic baptisms AND Caribbean/Illinois Presbyterian rolls.
   - **1878–1913 Hawaii Sugar-Plantation Contracts:** Ships (*Priscilla*, *Ravenscrag*, *Thomas Bell*, *Monarch*) carried thousands from **Madeira** and **São Miguel (Azores)**; pair **ABM/CCA Passaportes** with Hawaii State Archives Portuguese Immigration Cards.
4. **Spain → Americas (*Pasajeros a Indias*, 1509–1790 & 19th–20th c.):**
   - For colonial-era emigrants (1509–1790), search **PARES** for *Archivo General de Indias* (*Catálogo de Pasajeros a Indias* and *Informaciones y Licencias de Pasajeros*, which include witness testimonies proving the traveler's *limpieza de sangre* and hometown!).
   - For 1880s–1950s emigrants to Cuba, Argentina, Uruguay, Mexico, and Venezuela, pair **municipal *Quintas***, **Spanish consular *Registros de Nacionalidad***, and **Ley de Memoria Democrática** records.

---

## High-Yield Iberian Superpowers: *Róis de Confessados* & *Catastro de Ensenada*

1. ***Róis de Confessados* (Portugal, Azores & Madeira — Parish Easter Confession Rolls):**
   - Every Lent/Easter, the parish priest walked **house-by-house** through every *lugar* and street, recording **every resident** by name, household relationship (*cabeça de casal, mulher, filhos, criados*), and age/communion code (`C` = confessed, `M` = minor).
   - **Why it breaks brick walls:** Tracks families between missing baptismal books, pinpoints the **exact year** a son/daughter emigrated or died, and exposes foster children (*expostos/criados*) and elderly parents living under a married daughter's roof.
2. ***Catastro de Ensenada* (Crown of Castile, 1749–1756):**
   - Commissioned by the Marqués de la Ensenada across ~15,000 Castilian towns (including **Galicia, Asturias, León, Extremadura, Andalusia, Murcia, Madrid & both Castiles**).
   - The ***Respuestas Generales*** are digitized free on **PARES**; the ***Respuestas Particulares / Libros de lo Personal (Vecindarios)*** in each *Archivo Histórico Provincial* list **every household head, wife, every child with exact age, servants, house locations, and land parcels** — a mid-18th-century complete census!
3. **Diocesan *Dispensas Matrimoniales* (*Terceiro/Quarto Grau*):**
   - Whenever a Spanish or Portuguese marriage record notes a canonical impediment (*dispensa de consanguinidad/afinidad en 3º o 4º grado*), pull the separate **Diocesan *Expediente Matrimonial*** — it preserves a **3- to 5-generation family tree** proving how the bride and groom descended from a shared ancestor!

---

## Paleography Cheat Sheet & `decode-iberian-manuscript`

Run `uv run scripts/iberian_cli.py decode-iberian-manuscript` on any transcript snippet. Key high-frequency forms:
- **Christogram & Given Names:** `Xptobal`/`Xpobal` = *Cristóbal/Cristóvão*, `Xpto` = *Cristo*, `Mª` = *María/Maria*, `Jph` = *José/Joseph*, `Jº` = *João*, `Antº` = *Antonio/António*, `Fran.co` = *Francisco*, `Man.l`/`M.el` = *Manuel/Manoel*, `Ysabel` = *Isabel* (`Y-` = `I-` in pre-1800 indexes!).
- **Status & Kinship:** `Dho/Dha` = *Dicho/Dicha* (said), `Vecº` = *Vecino* (legal resident, NOT birthplace!), `Natl` = *Natural* (birthplace, OR `hijo/filho natural` = out of wedlock to unmarried parents), `Fº/Fª` = *Filho/Filha*, `L.mo/L.ma` = *Legítimo/a*, `Exposto/Expósito` = foundling (check *Roda/Inclusa* admission books for *sinais* tokens!).
- **Clerk & Proxy Traps:** `digo` = inline self-correction (**word AFTER `digo` overrides word BEFORE!**); `a rogo de` = proxy signature by a literate witness (**NOT a relative!**); `velaciones` = delayed Nuptial Mass weeks/months after the marriage (*desposorio*).

---

## Mandatory Anti-Myth Firewall

1. **Fake "Sephardic / Converso Surname List" Scam:** Viral websites selling lists of "500 Sephardic surnames" (*Rodríguez, Gómez, Pérez, Silva, Pereira, Mendoza, Castro*) are **100% genealogically false**. Iberian patronymics and geographic/botanical surnames were shared across Catholic, Converso, and Morisco populations alike. Proving Converso/Sephardic ancestry requires **primary archival linkage** to documented Inquisition *procesos*, *Habilitações do Santo Ofício*, municipal tax rolls, or documented Amsterdam/Livorno/London/Ottoman Sephardic synagogue communities.
2. **Fake "Spanish Noble Coats of Arms / Heraldic Plaque" Scam:** Commercial heraldry sites claiming *"Your surname has this coat of arms"* conflate **personal/lineage grants** with surnames. In Spain and Portugal, coats of arms belonged to **specific proven lineages**, NOT everyone sharing a surname. Verify nobility strictly through **PARES / Real Chancillería de Valladolid or Granada (*Pleitos de Hidalguía*)**, municipal *Padrones de Hidalgos*, or Torre do Tombo *Cartório da Nobreza*.
3. **The `7bre`–`Xbre` Month-Number Trap:** Never transcribe `7bre` as July, `8bre` as August, `9bre` as September, or `Xbre` as October! From the Roman March-new-year calendar (*Septem, Octo, Novem, Decem*), **`7bre` = September (09)**, **`8bre` = October (10)**, **`9bre` = November (11)**, and **`Xbre` / `10bre` = December (12)**.
4. **Basque *Caserío* (*Baserri*) House-Name Trap:** In Bizkaia, Gipuzkoa, Álava, and northern Navarre, surnames frequently derive from the ancestral farmstead (*caserío*). Tenants moving to a new *caserío* could adopt or append the house's name—do NOT assume two people with the same *caserío* name were brothers, or that two brothers using different *caserío* names had different fathers!
5. **Portuguese Surname Flexibility & *Alcunhas*:** Before 1911, Portuguese, Azorean, and Madeiran siblings often took the **mother's surname**, switched paternal/maternal order, used **devotional surnames** (*de Jesus, da Conceição*), or were known by an inherited village nickname (***alcunha***) that later replaced the legal surname overseas. Always anchor identity via **both parents + 4 grandparents**.
6. **Rate Limiting & Access Rules:** All HTTP calls in `scripts/iberian_cli.py` enforce cross-process `1 req/s` rate limiting via `fcntl` on `/tmp/iberian_ratelimit.lock`. Never bypass logins, paywalls, or CAPTCHAs on third-party portals.
