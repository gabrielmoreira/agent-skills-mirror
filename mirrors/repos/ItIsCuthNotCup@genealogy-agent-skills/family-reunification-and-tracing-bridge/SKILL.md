---
name: family-reunification-and-tracing-bridge
description: >-
  Universal, trauma-informed, ethics-first family reunification and missing-
  relatives tracing workflow covering Holocaust/WWII/Nazi separations,
  slavery/emancipation ads, Indigenous boarding schools & Australia's Stolen
  Generations, Latin American dictatorship disappeared children (Abuelas de
  Plaza de Mayo / CONADI), Korean War separated families & Korean overseas
  adoptees (NCRC single-window archive since July 2025), Indochina boat-people
  & refugee camps, 1947 Partition, 1915 Armenian/Ottoman orphans, Soviet/Cold
  War deportations, and modern conflict displacement. Bundles a live stdlib CLI
  querying Last Seen (informationwanted.org Omeka REST API), Australia's Find &
  Connect institutional locator, Internet Archive historical missing-relatives
  full-text OCR, official mediated humanitarian tracing routers (ICRC, Arolsen
  64k+ Child Search Branch, Magen David Adom, DRK Suchdienst, Link-Up, NCRC),
  and a mandatory zero-doxxing consent safeguard checklist.
---

# Universal Family Reunification & Missing-Relatives Tracing Bridge

## Overview
Standard genealogy assumes a paper trail that stayed intact inside one town. **Family reunification** deals with the opposite: deliberate rupture — genocide, slavery, forced child removal, war, border partition, dictatorship abduction, secret adoption, or refugee flight.

This skill connects **historical reunification archives** (newspaper *"Information Wanted"* / *"Gesucht Wird"* ads, orphan/camp registries, institutional locators) with **official, mediated humanitarian tracing bureaus** that legally and safely reconnect living relatives **without doxxing, ambushing, or re-traumatizing survivors**.

> **NON-NEGOTIABLE ETHICAL & LIVING-PRIVACY FIREWALL:**
> 1. **NEVER scrape, publish, or expose personal addresses, phone numbers, emails, or birthdates of living individuals.**
> 2. **NEVER cold-ambush an adoptee, hidden child, *Lebensborn* descendant, Stolen Generations survivor, or dictatorship *desaparecido* descendant.** A sudden message revealing a concealed biological or wartime identity can cause severe psychological harm or physical danger.
> 3. **ALWAYS route living-family contact through official mediated humanitarian tracing agencies** (ICRC Restoring Family Links, Arolsen Archives, Magen David Adom, DRK Suchdienst, Link-Up Services, NCRC, CONADI/Abuelas, International Social Service) or **explicitly opt-in matching registries** (JewishGen Family Finder, voluntary DNA matching where the person opted in!).

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/reunification_cli.py`)
- Pair with the community-specific skill for deeper archive excavation:
  - `jewish-holocaust-and-diaspora-genealogy`
  - `african-american-and-african-diaspora-genealogy`
  - `indigenous-native-american-and-first-nations-genealogy`
  - `east-and-southeast-asian-genealogy`
  - `latin-american-caribbean-and-hispanic-genealogy`
  - `middle-eastern-armenian-romani-and-post-soviet-genealogy`
  - `indian-south-asian-genealogy`
  - `thai-lineage-genealogy`

## Quick Start
```bash
# 1. Live query of Last Seen: Finding Family After Slavery (Villanova Omeka REST API — 5,000+ ads)
uv run scripts/reunification_cli.py last-seen \
  --query "Virginia mother" --limit 10 --output /tmp/last_seen.json

# 2. Live query of Australia's Find & Connect (Stolen Generations & Forgotten Australians institutions)
uv run scripts/reunification_cli.py find-and-connect \
  --query "Moore River" --fetch-details 2 --limit 10 --output /tmp/find_connect.json

# 3. Live full-text OCR search of Internet Archive historical missing-relatives notices
uv run scripts/reunification_cli.py ia-missing \
  --query '"Information Wanted" "Boston Pilot" Cork' --limit 10 --output /tmp/ia_missing.json

# 4. Route any of 10 global displacement/separation crises to verified official tracing bureaus
uv run scripts/reunification_cli.py route-crisis \
  --crisis holocaust-nazi --surname "Rosenberg" --output /tmp/crisis_holocaust.json

# 5. Generate a mandatory Trauma-Informed Consent & Zero-Doxxing Contact Checklist
uv run scripts/reunification_cli.py consent-checklist \
  --case-type hidden-child-or-adoptee --output /tmp/consent_checklist.json
```

---

## Global Mediated Humanitarian Tracing Directory (Verified & Documented)

| Separation Context | Official Mediated Tracing Agency / Archive | Scope & Reality Check |
| --- | --- | --- |
| **Global Conflicts & WWII (All Nationalities)** | **ICRC Central Tracing Agency / Restoring Family Links** (`https://familylinks.icrc.org/`, `DOCUMENTED`) | Active since 1870; handled `178,329` new requests & resolved `28,693` cases in 2025 (`411,500+` active missing cases worldwide, Aug 2026 ICRC report). Still answers **WWII** inquiries from Geneva archives (being digitized) AND modern war/migration separations via National Red Cross / Red Crescent Societies! |
| **Holocaust, Nazi Camps, Forced Labor & Hidden Children** | **Arolsen Archives** (`https://arolsen-archives.org/en/search-explore/inquiries/`, `VERIFIED`) + **Magen David Adom Tracing Service** (`https://www.mdais.org/en/redcross/tracing-services`, `VERIFIED`) + **DRK Suchdienst** (`https://www.drk-suchdienst.de/`, `VERIFIED`) | Arolsen holds **17.5M+ persons** incl. **64,000+ Child Search Branch (*Kinder-Suchdienst*) files 1945–1951** (reconnected with Central Zionist Archives Palestine-evacuated orphan files in Aug–Sep 2026!). **Submit a free formal inquiry** — online search is incomplete. MDA is the successor to Israel's *Search Bureau for Missing Relatives* and mediates living contact! |
| **Post-Slavery African-American Reunification (1865–1920s)** | **Last Seen: Finding Family After Slavery** (`https://informationwanted.org/`, `VERIFIED` live Omeka REST API `last-seen`) | **5,000+ digitized *"Information Wanted"* ads** placed by formerly enslaved parents, siblings, and spouses in *The Christian Recorder*, *Southwestern Christian Advocate*, and Black newspapers across the US — naming former enslavers, plantations, and children sold away! |
| **Australia Stolen Generations & Forgotten Australians** | **AIATSIS Family History Unit** (`aiatsis.gov.au`, `DOCUMENTED`), **Link-Up Services** (state-by-state Indigenous tracing & counseling), **Find & Connect** (`findandconnect.gov.au`, `VERIFIED` live CLI `find-and-connect`) | Find & Connect maps **every Australian mission, orphanage, and native settlement** to the exact modern custodian holding surviving admission/discharge registers; **Link-Up** provides free culturally safe family tracing, mediation, and reunion support! |
| **US & Canadian Indigenous Boarding / Residential Schools** | **Carlisle Indian School Digital Resource Center** (`carlisleindian.dickinson.edu`, `VERIFIED`), **NARA RG 75**, **National Native American Boarding School Healing Coalition (NABS)**, **Canada NCTR** (`nctr.ca`) | Reconstructs forced child removals, name changes, outing placements, and unmarked burials; always coordinate with the **Tribal Historic Preservation Office (THPO)** or First Nation. |
| **Latin American Dictatorship Disappeared Children (*Desaparecidos*)** | **Abuelas de Plaza de Mayo** (`abuelas.org.ar`, `DOCUMENTED`), **CONADI** (National Commission for the Right to Identity, Argentina), **Banco Nacional de Datos Genéticos (BNDG)** | Free, state-backed confidential genetic identity testing and legal reunification for people born ~1975–1983 in Argentina (and Operation Condor neighbors: Chile, Uruguay, Paraguay, Brazil) who suspect they were appropriated as infants! |
| **Korean War Separated Families & Korean Overseas Adoptees** | **Korean Red Cross / Ministry of Unification** (`unikorea.go.kr`, `DOCUMENTED`) + **South Korea NCRC** (`https://www.ncrc.or.kr/ncrc_en/main.do` & `https://www.kadoption.or.kr/en/`, `VERIFIED`) | **Major 2025 Change:** Beginning **July 19, 2025**, South Korea's private adoption agencies transferred original adoption records to the public **National Center for the Rights of the Child (NCRC)** as a unified petition window for birth-family disclosure & mediated contact! |
| **Vietnamese, Cambodian, Lao & Hmong Refugees (1975–1995)** | **UNHCR Archives & Tracing**, **ICRC FamilyLinks**, **International Social Service (ISS)** (`iss-ssi.org`), **USCIS A-File FOIA** | Bridges camp transit numbers (*Pulau Bidong*, *Galang*, *Phanat Nikhom*, *Ban Vinai*, *Khao-I-Dang*, *Bataan PRPC*) and *Orderly Departure Program (ODP)* files. |
| **1947 Partition (India / Pakistan / Bangladesh)** | **ICRC / Indian Red Cross / Pakistan Red Crescent**, **Partition Museum Amritsar**, **National Archives of India (RL-2 / Evacuee Property)** | Cross-border contact mediated through Red Cross / Red Crescent or verified community heritage networks. |
| **1915–1923 Armenian, Assyrian & Anatolian Greek Survivors** | **Near East Relief Archives**, **French OFPRA (*Nansen Passports*)**, **Houshamadyan** (`houshamadyan.org`, `VERIFIED`), **ICRC WWI Prisoners/Civilians Archives** | Connects orphanages in Aleppo, Beirut, Jerusalem, Athens, and Alexandropol to pre-1915 Ottoman villages. |

---

## Five-Step Reunification Investigation Protocol

1. **Separate Pre-Rupture Identity from Post-Rupture Identity:** Record two parallel profiles on disk — *(A) Birth/Original Identity* (original surname, patronymic, village, parents, siblings, religion/clan) and *(B) Post-Rupture / Alias Identity* (wartime false name, boarding-school English name, adoptive name, refugee camp ID, enslaver surname). Never overwrite one with the other!
2. **Mine Historical Self-Placed Search Ads & Submitter Traces:**
   - Formerly enslaved African Americans → live **`last-seen`** CLI (`informationwanted.org`).
   - Holocaust survivors → **Yad Vashem Page of Testimony submitters** + ***Aufbau* ("Gesucht Wird")** + **Central Zionist Archives *Search Bureau***.
   - Irish Famine immigrants → live **`ia-missing`** CLI (*Boston Pilot "Search for Missing Friends"*).
   - Australian Stolen Generations → live **`find-and-connect`** CLI.
3. **File Formal Inquiries with Mediated Tracing Bureaus Early:** Offline card files (Arolsen, ICRC Geneva, DRK Suchdienst, NCRC Korea, Link-Up Australia) take weeks to months — submit clean, multi-variant dossiers early instead of assuming online zero = dead end.
4. **Use Opt-In Registries & Endogamy-Aware DNA Only as Convergent Support:** Where living descendants choose to test, pair **opt-in autosomal DNA** with documentary triangulation (strictly applying endogamy filters for Ashkenazi, Sephardi, island, or small rural communities, and NEVER using commercial DNA for Indigenous tribal enrollment).
5. **Run the Consent & Trauma-Informed Contact Gate (`consent-checklist`) Before ANY Outreach:**
   - Never reveal shocking parentage, wartime persecution, or adoption facts in a public forum, social-media DM, or unannounced doorstep visit.
   - Prefer a **professional intermediary** (Red Cross / MDA / Link-Up / NCRC / licensed reunification social worker) or a calm, low-pressure, non-revealing first note that respects an immediate "no contact" boundary.

## Rate Limiting
Cross-process file-locked `1 req/s` polite ceiling (`/tmp/reunification_cli_ratelimit.lock`). Never bypass CAPTCHAs, logins, or access restrictions.
