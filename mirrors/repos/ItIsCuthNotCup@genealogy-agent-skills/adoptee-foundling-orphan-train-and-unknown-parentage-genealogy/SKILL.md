---
name: adoptee-foundling-orphan-train-and-unknown-parentage-genealogy
description: >-
  Trauma-informed, evidence-first, ethics-first genealogy protocol for Adoptees,
  Foundlings (Proietti / Ruota / Tour d'abandon / Roda dos Expostos), US Orphan
  Train Riders (1854–1929), British Home Children (1869–1948), Ireland's Mother &
  Baby Homes and Magdalene Laundries (Birth Information and Tracing Act 2022),
  Australia's Forgotten Australians & Former Child Migrants, Canada's Sixties
  Scoop, Intercountry Adoptees (incl. South Korea's July 19, 2025 NCRC unified
  archive), Donor-Conceived Persons, and Non-Paternal Event (NPE) /
  Unknown-Parentage discovery. Bundles a 100% stdlib Python 3.10+ CLI querying 4
  live HTTP-200 APIs (NARA Catalog v3, Find & Connect Australia WP REST API,
  Internet Archive, Wikidata MediaWiki API) plus a 50-state + DC OBC statute
  reference, a 50+ European/LatAm foundling-surname & token-recovery engine,
  and a 9-corridor trauma-informed router.
---

# Adoptee, Foundling, Orphan Train, Child Migrant & Unknown-Parentage Genealogy

## Overview

Researching **severed, sealed, or obscured parentage** demands a fundamentally different methodology from standard parish-and-census genealogy. Rather than tracing a continuous surname, researchers work across two parallel identities (*Birth/Pre-Placement Identity* vs. *Adoptive/Institutional Identity*), institutional admission ledgers, statutory unsealing acts, mediated post-adoption registries, and genetic-genealogy triangulation.

This skill covers ten distinct unknown-parentage and child-placement histories:
1. **Domestic Adoptees & Sealed Birth Records:** US Original Birth Certificate (OBC) access across all 50 states + DC, pre-sealing county probate dockets, and UK/Commonwealth adoption registers.
2. **European & Latin American Foundlings (*Proietti / Ruota / Tour d'abandon / Inclusa / Roda*):** Institutional foundling wheels, halved recognition tokens (*segnali / contrasegni / billets*), wet-nurse (*balia / ama de cría / nourrice*) ledgers, and Italy's post-1866 anti-stigma invented surnames.
3. **US Orphan Train Riders (`1854–1929`):** ~200,000–250,000 children placed westward by the **New York Children's Aid Society**, **New York Juvenile Asylum**, and **New York Foundling Hospital (*Mercy Trains*)**.
4. **British Home Children (`1869–1948`):** 100,000+ UK children sent to Canada, Australia, New Zealand, and South Africa via **Barnardo's**, **Quarriers**, **Annie MacPherson**, **Maria Rye**, **Fairbridge**, **Middlemore**, **Fegan**, and the **Waifs and Strays Society**.
5. **Ireland's Mother & Baby Homes & Magdalene Laundries:** Statutory access under Ireland's **Birth Information and Tracing Act 2022** (`AAI` / `Tusla`), illegal birth registrations, and pre-1952 informal/foreign adoptions.
6. **Australia's Forgotten Australians, Forced Adoptions & Former Child Migrants:** Mapping orphanages, farm schools, and missions to modern custodians via **Find & Connect Australia**, **Link-Up Services**, and state adoption information agencies.
7. **Canada's Sixties Scoop (`1951–1980s`) & Provincial Adoptions:** Navigating provincial disclosure vetoes alongside Indigenous Band/First Nations sovereignty.
8. **Intercountry Adoptees (`1953–present`):** **South Korea's July 19, 2025 unified NCRC public archive transfer**, **USCIS A-File FOIA** packets, *Operation Babylift* (`1975`), and global Hague/pre-Hague consular records.
9. **Donor-Conceived Persons:** Statutory donor-register openings (e.g., UK **HFEA** 18+ releases from October 2023; Victoria/Australian state registers) and autosomal DNA sibling clustering.
10. **Non-Paternal Events (NPE) / Unknown-Parentage Discovery:** Triangulating unexpected DNA parentage via **Leeds Method** & **WATO** while upholding strict zero-doxxing and gentle first-contact ethics.

> **Companion Skills:** Pair with [`dna-genetic-genealogy-methodology`](../dna-genetic-genealogy-methodology/SKILL.md) (for Shared cM v4.0, Leeds clustering, X-DNA filtering & WATO hypotheses), [`family-reunification-and-tracing-bridge`](../family-reunification-and-tracing-bridge/SKILL.md), [`indigenous-native-american-and-first-nations-genealogy`](../indigenous-native-american-and-first-nations-genealogy/SKILL.md), [`canadian-australian-nz-commonwealth-genealogy`](../canadian-australian-nz-commonwealth-genealogy/SKILL.md), [`italian-state-archives-genealogy`](../italian-state-archives-genealogy/SKILL.md), [`japanese-okinawan-and-korean-genealogy`](../japanese-okinawan-and-korean-genealogy/SKILL.md), and [`evidence-citation-and-gps-proof-writer`](../evidence-citation-and-gps-proof-writer/SKILL.md).

---

## Mandatory Trauma-Informed Ethics, Zero-Doxxing, Intermediary-First & Living-Privacy Firewall

> **NON-NEGOTIABLE ETHICAL & PRIVACY MANDATES:**
> 1. **NEVER PUBLISH LIVING PII:** Never publish, commit, or expose living birth parents', living adoptees', donors', or DNA matches' full names, birthdates, street addresses, phone numbers, emails, or workplaces in public family trees, repositories, or reports.
> 2. **ALWAYS RESPECT NO-CONTACT VETOES & CONTACT-PREFERENCE FORMS:** In jurisdictions with statutory Contact Vetoes (e.g., Tennessee, Canadian provinces, Irish Contact Preference Register, Australian state vetoes) or Contact Preference Forms, **honor any recorded "no contact" preference unconditionally**. Never circumvent a veto via social media or third parties.
> 3. **ALWAYS LEAD WITH OFFICIAL STATE / INTERMEDIARY TRACING CHANNELS:** Where statutory or agency mediation exists — **NCRC / KAdoption** (Korea), **AAI / Tusla** (Ireland), **Find & Connect Support Services / Link-Up** (Australia), **UK Intermediary Adoption Agencies / HFEA**, **US State Confidential Intermediaries & Mutual Consent Registries**, **CNAOP** (France), **ISS** — initiate outreach through trained intermediaries first.
> 4. **GENTLE FIRST-CONTACT BEST PRACTICES (NPE / DONOR / ADOPTION):**
>    - **No Third-Party Ambushes:** NEVER contact a candidate biological parent's or donor's spouse, children, siblings, or employer first, and NEVER reveal sensitive parentage findings on public social media.
>    - **Verify Before Reaching Out:** Confirm documentary + genetic convergence across multiple matches before proposing a specific biological relationship.
>    - **Private, Calm, Non-Demanding First Note:** Share only basic non-threatening context (birth year/city, taking a DNA test for health/heritage), explicitly offer a **medical-history-only** option, and accept silence or an immediate "no contact" request gracefully.
> 5. **NO TRIBAL ENROLLMENT FROM DNA:** Commercial DNA ethnicity estimates NEVER establish Indigenous tribal citizenship, First Nations Status, or Stolen Generations community membership; coordinate with official Tribal/Band registrars and Link-Up services.

---

## Dependencies

- `uv` (to run `scripts/adoptee_foundling_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, guarded by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/adoptee_foundling_ratelimit.lock`).

---

## Quick Start (`uv run`)

```bash
# 1. Live US NARA Catalog v3 (WAF-safe keywords: orphan asylums, boarding schools, Freedmen, WWII DP children, consular)
uv run scripts/adoptee_foundling_cli.py nara-orphan-foundling \
  --query "orphan asylum" --scope orphan-asylums --limit 5 --output /tmp/nara_orphan.json

uv run scripts/adoptee_foundling_cli.py nara-orphan-foundling \
  --query "Displaced Persons children" --scope wwii-dp-children --limit 5 --output /tmp/nara_dp.json

# 2. Live Australia Find & Connect institutional locator (public WordPress REST JSON API)
uv run scripts/adoptee_foundling_cli.py find-and-connect-au \
  --query "Fairbridge" --state WA --limit 5 --output /tmp/fc_fairbridge.json

# 3. Live Internet Archive (Orphan Trains, NY Foundling, London Foundling, Barnardo's / British Home Children)
uv run scripts/adoptee_foundling_cli.py ia-orphan-foundling \
  --query "Children's Aid Society" --scope orphan-trains --limit 5 --output /tmp/ia_orphan_train.json

# 4. Live Wikidata MediaWiki API (foundling hospitals & orphan institutions + coordinates & identifiers)
uv run scripts/adoptee_foundling_cli.py wikidata-foundling-institutions \
  --query "Ospedale degli Innocenti" --limit 3 --output /tmp/wd_innocenti.json

# 5. Deterministic All 50 US States + DC Adoptee OBC Access Reference (verify current statute!)
uv run scripts/adoptee_foundling_cli.py us-obc-access \
  --state NY --output /tmp/obc_ny.json

uv run scripts/adoptee_foundling_cli.py us-obc-access \
  --state all --tier unrestricted --output /tmp/obc_unrestricted.json

# 6. Deterministic European & Latin American Foundling Surname & Recovery Engine
uv run scripts/adoptee_foundling_cli.py detect-foundling-surname \
  --surname "Proietti" --region italy --output /tmp/foundling_proietti.json

# 7. Deterministic 9-Corridor Unknown-Parentage Trauma-Informed Router
uv run scripts/adoptee_foundling_cli.py route-unknown-parentage \
  --corridor intercountry-adoption-ncrc-global --output /tmp/route_intercountry.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

Every portal below is strictly labeled as either `VERIFIED` (queried live with HTTP 200 JSON by this skill's CLI) or `DOCUMENTED` (authoritative legal, statutory, or institutional repositories accessed via web portal, FOIA, or mediated application — never misrepresented as live CLI scraping).

| Source / CLI Subcommand | Coverage & Record Classes | Status | Practical Access & Verification Notes |
|---|---|---|---|
| `nara-orphan-foundling` (`catalog.archives.gov/proxy/v3/records/search`) | **US NARA Catalog v3** — Orphan asylums (`RG 351`/`105`/`185`), Federal Indian Boarding Schools (`RG 75`), Freedmen's orphanages & apprenticeships (`RG 105`), WWII unaccompanied DP children (`RG 260`/`278`/`85`), Consular adoption policy & territorial courts (`RG 59`/`84`) | `VERIFIED` | Live HTTP 200 JSON API (no key). Sanitizes Boolean punctuation for WAF safety and rejects HTML SPA fallbacks. Individual modern student/A-files remain FOIA/Privacy Act gated. |
| `find-and-connect-au` (`findandconnect.gov.au/wp-json/wp/v2/entity`) | **Find & Connect Australia** — Institutional histories, operating dates, state tags (`NSW`–`ACT`), Access Conditions, and exact legal Record Custodians for Forgotten Australians, Former Child Migrants & Stolen Generations | `VERIFIED` | Live HTTP 200 WordPress REST JSON API (no key), cleanly bypassing HTML search interstitials while extracting structured `Records` and `Access Conditions` sections. |
| `ia-orphan-foundling` (`archive.org/advancedsearch.php`) | **Internet Archive** — *New York Children's Aid Society* annual reports, *NY Foundling Hospital*, *London Foundling Hospital* histories, *Barnardo's* / *Quarriers* / *British Home Children* annuals, State Board of Charities reports | `VERIFIED` | Live HTTP 200 JSON API (no key); returns item links and `_djvu.txt` OCR paths. |
| `wikidata-foundling-institutions` (`wikidata.org/w/api.php`) | **Wikidata MediaWiki API** — *Ospedale degli Innocenti*, *Real Casa dell'Annunziata*, *London Foundling Hospital*, *NY Foundling Hospital*, *Hôpital des Enfants-Trouvés*, coordinates (`P625`), founding/dissolution (`P571`/`P576`), VIAF/GND/LoC IDs | `VERIFIED` | Live HTTP 200 JSON API (`wbsearchentities` + `wbgetentities`, NOT SPARQL), enriched with built-in archival custodian notes. |
| **Adoptee Rights Law Center** (`adopteerightslaw.com`) & **US State Vital Statistics / Mutual Consent Registries** | Up-to-date state-by-state US Original Birth Certificate (OBC) statutes, Contact Preference Forms, disclosure vetoes, and state Confidential Intermediary / Reunion Registry portals | `DOCUMENTED` | Always treat `us-obc-access` as `DOCUMENTED_VERIFY_CURRENT_STATUTE` and confirm the active statute on Adoptee Rights Law Center and the state Department of Health before filing. |
| **Adoption Authority of Ireland (AAI)** & **Birth Information and Tracing Act 2022** (`aai.gov.ie`, `birthinfo.ie`) | Full statutory release of unredacted Irish birth certificates, early-life/care/medical records, and the **Contact Preference Register** for Mother & Baby Homes, Magdalene Laundries & domestic/foreign adoptions | `DOCUMENTED` | Operated by AAI and Tusla; free statutory applications with mediated tracing support when sensitive institutional history or contact preferences apply. |
| **UK GRO Adopted Children Register** & **Intermediary Services** (`gov.uk`) | England & Wales (`1927+`) and Scotland (`1930+`) adoption entries, Section 51/Schedule 2 birth-record linkage (`1975` onward counseling rules), and registered Adoption Support / Intermediary Agencies | `DOCUMENTED` | Adult adoptees (18+) can obtain birth-certificate links via GRO / NRS; intermediary services handle pre-1975 birth-relative outreach safely. |
| **LAC British Home Children (`1869–1932`)**, **Barnardo's**, **Quarriers**, **Fairbridge** & **Middlemore** | 100,000+ child migration arrivals in Canada (`RG 76`) and Australia, plus private agency case files containing arrival portraits, parental consents & inspection notes | `DOCUMENTED` | Identify the exact sending organization in LAC's index first, then apply to the UK/Australian successor charity's after-care / family-history desk with proof of descent. |
| **New York Children's Aid Society**, **NY Foundling Hospital** & **National Orphan Train Complex** | Original 1854–1929 placing-out ledgers, *Mercy Train* baptismal/contract files, and Concordia, KS archival research collections | `DOCUMENTED` | Direct descendants submit formal lineage-verified inquiries to Children's Aid (`childrensaidnyc.org`) or The New York Foundling (`nyfoundling.org`). |
| **South Korea NCRC** (`ncrc.or.kr`, `kadoption.or.kr`) & **USCIS A-File FOIA** | **July 19, 2025 Historic Milestone:** Private Korean adoption agencies transferred original adoption records into the unified public **National Center for the Rights of the Child (NCRC)**; paired with USCIS A-Files (`first.uscis.gov`) | `DOCUMENTED` | Korean adoptees file Adoption Information Disclosure Petitions via NCRC / KAdoption; US intercountry adoptees should ALSO request their complete USCIS Alien File (A-File) via FOIA. |
| **Italian *Archivi di Stato / Ruota*** & **French *Archives départementales Série X Enfants Assistés*** | *Atti di Nascita* (`genitori ignoti`), *Brefotrofio* admission ledgers, physical split tokens (*segnali / billets*), and wet-nurse (*balie / nourrices / amas de cría*) payment books | `DOCUMENTED` | Pair `detect-foundling-surname` with Italian *Portale Antenati*, provincial *Archivi di Stato*, French *Série X*, Spanish *Inclusas*, and Portuguese *Santa Casa da Misericórdia*. |
| **DNA Painter WATO & Dana Leeds Method** | Autosomal cM clustering (`70–400 cM`), X-DNA Ahnentafel elimination, and likelihood-ratio pedigree testing for unknown parents, donors & NPEs | `DOCUMENTED` | Cross-linked directly to [`dna-genetic-genealogy-methodology`](../dna-genetic-genealogy-methodology/SKILL.md) — always account for half-siblings, double cousins, and endogamy inflation. |

---

## Foundling Wheels, Split Tokens & Post-1866 Reform Traps (`detect-foundling-surname`)

Across Catholic Europe and Latin America from the Middle Ages into the late 19th century, mothers facing poverty or stigma placed infants into a rotating wooden drum (**Italy: *Ruota dei Proietti*; France: *Tour d'abandon*; Spain: *Torno / Inclusa*; Portugal/Brazil: *Roda dos Expostos*; Austria/Germany: *Drehlade / Findelhaus***).

### Key Forensic Breakthroughs
1. **Halved Recognition Tokens (*Segnali / Contrassegni / Billet / Marcas*):** Mothers frequently broke a religious medal, coin, playing card, fabric ribbon, or handwritten verse in half, leaving one piece with the infant so they could prove identity if circumstances later allowed reclamation. Many *Archivi di Stato* (Italy) and **London Metropolitan Archives / Foundling Museum** collections **still preserve the physical tokens** alongside the admission ledger!
2. **Wet-Nurse Ledgers (*Baliatico / Nourrices / Amas de Cría*):** Foundling homes rarely kept infants inside for long; within days, babies were boarded with rural wet-nurses (*balie*) who received monthly stipends. Those payment ledgers reveal the village where the child grew up, survival, and later adoption.
3. **Italy's Post-1866 Anti-Stigma Invented-Surname Trap:** Under *Regio Decreto 15 novembre 1865, n. 2602* (effective 1866), Italian civil registrars were **forbidden** from assigning stigmatizing names like *Bastardi*, *Esposito*, or *Proietti*, or noble local surnames. Clerks instead invented unique, pleasant, botanical, geographic, or whimsical compound names (*Fiori*, *Chiaraluce*, *Buonanno*). **Never assume an ordinary-sounding post-1866 Italian surname rules out foundling ancestry** — inspect the original *Atto di Nascita* for *"genitori ignoti"*, *"dalla ruota"*, or *"nato da donna che non consente di essere nominata"*.
4. **Iberian & Latin American Godparent (*Padrinos*) Clue:** In Spanish, Portuguese, Cuban, Mexican, and Brazilian parish registers of *niños expósitos*, check the **godparents (*padrinos*)** and the foster household (*"criado en casa de..."*) — mothers or grandmothers frequently arranged to stand as godmother or raise the child in an extended kin household.
5. **17th–18th Century London Parish Surnames:** Parish vestries routinely surnamed abandoned babies after the parish itself (*Temple*, *Clement*, *Pancras*, *Bride*, *Giles*, *Martin*) — inspect **Overseers of the Poor Examinations & Bastardy Bonds**, because parishes investigated parentage aggressively to recover poor-relief costs.

---

## US Adoptee OBC Reference & Major Statutory Milestones (`us-obc-access`)

US adoption birth-certificate access varies sharply across all **51 jurisdictions (50 states + DC)**:
- **Unrestricted Adult Access (`15` states):** Including **Kansas** (never sealed), **Oregon**, **Alaska**, **Alabama**, **Maine**, **New Hampshire**, **Colorado**, and recent 2020–2024 reforms in **New York** (`Jan 2020`), **Connecticut** (`Oct 2021`), **Louisiana** (`Aug 2022`), **Rhode Island** (`July 2022`), **Massachusetts** (`Nov 2022`), **Vermont** (`July 2023`), and **Minnesota** (`July 1, 2024`). Optional Contact Preference Forms in these states do **not** block release of the OBC.
- **Restricted or Conditional (`21` states):** Subject to active birth-parent redaction requests, disclosure vetoes, contact vetoes (e.g., **Tennessee**), adoption-year brackets (**Ohio**, **Maryland**, **Michigan**, **Oklahoma**), or knowing both birth parents' names (**Texas**).
- **Sealed / Court Order Required (`15` jurisdictions incl. DC):** Requires a court petition for good cause or matching through a state Mutual Consent Registry / Confidential Intermediary (**California**, **Florida**, **Georgia**, **North Carolina**, **Virginia**, **DC**, etc.).

> **Mandatory Verification Rule:** Every output from `us-obc-access` carries `DOCUMENTED_VERIFY_CURRENT_STATUTE`. Because state legislatures update adoption-access statutes regularly, **always confirm the current law on [Adoptee Rights Law Center](https://adopteerightslaw.com/united-states-obc/)** and the relevant state vital statistics office before advising a petitioner.

---

## Unknown-Parentage DNA & Documentary Triangulation Workflow (`route-unknown-parentage`)

1. **Archive Known Facts Privately First:** Document every date, place, hospital/agency name, non-identifying summary, USCIS A-File, or OBC detail before touching DNA or outreach.
2. **Verify Institutional & Statutory Channels First:** Run `route-unknown-parentage` for the exact corridor (`us-domestic-adoption-obc`, `orphan-trains-1854-1929`, `british-home-children-1869-1948`, `ireland-mother-baby-aai-2022`, `australia-forgotten-child-migrants`, `canada-sixties-scoop-adoption`, `intercountry-adoption-ncrc-global`, `european-foundling-wheels-tokens`, `npe-donor-conceived-consent-protocol`) and file formal agency/state disclosures early.
3. **Cluster Autosomal DNA with Leeds Method & WATO:** Follow [`dna-genetic-genealogy-methodology`](../dna-genetic-genealogy-methodology/SKILL.md) to group `70–400 cM` shared matches, separate maternal vs. paternal clusters, check X-DNA inheritance paths, and test candidate parents in **DNA Painter WATO** (checking half-sibling and endogamy inflation traps).
4. **Apply the Zero-Doxxing & Gentle First-Contact Gate:** Redact all living PII from any shared report, honor every contact veto, prefer mediated intermediaries, and keep any private direct outreach gentle, factual, medical-option-friendly, and non-demanding.

---

## Rate Limiting & Attribution

- Cross-process file-locked `1 req/s` polite HTTP ceiling (`/tmp/adoptee_foundling_ratelimit.lock`) with explicit `User-Agent`.
- Developed under the Apache License, Version 2.0 (`LICENSE` and `NOTICE`).
