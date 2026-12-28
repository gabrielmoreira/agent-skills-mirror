---
name: immigrant-name-change-forensics
description: Sequential forensic workflow for proving where, when, and how an immigrant ancestor's name actually changed — replacing the Ellis Island myth with verifiable evidence across departure vs. arrival manifests (Hamburg 1850–1934 w/ 1915–1919 gap, Bremen surviving-years check, UK BT 27 1890–1960), post-1906 US naturalization C-Files & Certificates of Arrival, full manifest margin/Detained/BSI annotations, Stephen Morse One-Step & phonetic/wildcard search, census/city-directory timelines, self-reported signed records (WWI/WWII draft cards, SSA Form SS-5 / NUMIDENT, 1940 AR-2), standalone county court name-change petitions, old-country reverse transliteration, and NARA RG 85 Entry 26 Bureau of Naturalization correspondence. Bundles a stdlib-only CLI for manifest/port survival decoding, timeline window auditing, and search-plan generation.
---
# Immigrant Name-Change Forensics (Replacing the Ellis Island Myth with Primary Evidence)

## Overview
When an immigrant family's modern surname differs from older records, **the #1 obstacle is the Ellis Island myth**, which sends researchers hunting for a fictional desk-renaming that never happened. Names actually shifted at **ticket offices abroad**, via **multi-alphabet transliteration**, by **traveling on someone else's ticket**, through **informal post-arrival adoption (most commonly within 5 years)**, through **formal court/naturalization petitions**, or inside **modern volunteer index transcriptions**.

The working method is sequential: **build a dated timeline of records for the same person**, separate the **informal change window** from any **formal legal change date**, and verify identity independently using companions, signatures, addresses, and parents' names.

## Dependencies
- `uv` (to run `scripts/name_change_cli.py`)
- Pair with `surname-reverse-engineering`, `us-vital-census-bridge`, and `jewish-holocaust-and-diaspora-genealogy`.

## Quick Start
```bash
# 1. Decode passenger manifest margin marks & verify departure-list survival for port + year
uv run scripts/name_change_cli.py decode-manifest \
  --port Bremen --year 1903 --marks "X,SI,C/A" --output /tmp/manifest_decode.json

# 2. Compute informal change window vs. formal legal date from a dated name timeline
uv run scripts/name_change_cli.py timeline-audit \
  --events '[{"year":1903,"source":"NY Manifest","name":"Simhe Kohnovalsky","signed":false},{"year":1910,"source":"Census","name":"Samuel Cohen","signed":false},{"year":1918,"source":"WWI Draft","name":"Sam Cohn","signed":true},{"year":1924,"source":"Naturalization Petition","name":"Samuel Kohn","formal":true}]' \
  --output /tmp/timeline_audit.json

# 3. Generate a complete One-Step, USCIS Genealogy, SSA SS-5 & court petition checklist
uv run scripts/name_change_cli.py plan-search \
  --arrival-year 1903 --port "New York" --naturalized-year 1924 --female-before-1922 \
  --output /tmp/name_plan.json
```

---

## Nine Verified Methods (In Order of Yield)

### 1. Compare Departure List vs. Arrival List for the Exact Same Voyage
- **Why:** If both clerks recorded the same name, the name was **not** invented at the US port — any shift happened later. Always match by **ship + date + age + last residence + traveling companions** (never bare name alone).
- **Departure Archive Coverage Reality (`VERIFIED`):**
  - **Hamburg (`Ancestry col. 1068`, `VERIFIED`):** ~5M passengers, **1850–1934 WITH A 1915–1919 WWI GAP** (direct & indirect lists; handwritten indexes 1855–1934 as fallback).
  - **Bremen (`NYPL`, `VERIFIED`):** **MOSTLY DESTROYED!** Lists older than 3 years were routinely destroyed 1875–1908 for space, and most post-1908 lists were lost in WWII. Complete runs survive **ONLY for 1907–1908, 1913–1914, and 1920–1939** (`2,953` lists salvaged via Bernburg salt mine & Moscow). Do NOT waste weeks searching destroyed Bremen years!
  - **UK Outward Lists `BT 27` (`UK National Archives`, `VERIFIED`):** Covers **1890–1960 ONLY** (online at Findmypast/Ancestry; pre-1890 lists did not survive; excludes transmigrants who boarded en route).

### 2. Post-1906 US Naturalization Papers, Certificate of Arrival & Name-Change Notation (Single Strongest Method!)
- **After 27 September 1906**, US naturalization was federalized (`VERIFIED` via USCIS FAQ & Essay): petitions had to state how the immigrant arrived, verified by a **Certificate of Arrival** checked directly against the ship manifest — and later petition forms included an explicit formal name-change clause!
- **USCIS Genealogy Program Series (`VERIFIED`):**
  - **C-Files (Certificate Files):** `27 Sep 1906 – 31 Mar 1956` (file Form `G-1041` index search, then `G-1041A` record request; death proof needed if born <100 years ago).
  - **Visa Files:** `1 Jul 1924 – 31 Mar 1944` (gives exact entry name, ship, port, date).
  - **Registry Files:** `Mar 1929 – Mar 1944` (late lawful arrival creation — often bridges changed names!).
  - **A-Files:** `1 Apr 1944 – 1 May 1951` (plus parallel federal court petitions at NARA regional facilities & county/state courts).
- **Pre-1906 & Pre-1922 Women Traps:** Pre-27 Sep 1906 petitions sit **only in the granting court** and hold minimal detail. Before the **Cable Act (22 Sep 1922)**, married women and minor children derived citizenship through a husband/father and rarely appear in naturalization indexes under their own names — check the husband's file, her marriage record, her 1940–44 AR-2, and her SS-5!

### 3. Read the ENTIRE Manifest Image: Margins, Detained & Special Inquiry Pages
- Always inspect **both pages** of a two-page manifest AND page forward to the end of the ship's list (`DOCUMENTED` via Gomoll, Danko, MyHeritage/NYPL):
  - `X` or `D` in left margin → **Record of Detained Aliens** (end of manifest — names the receiving relative & address and often carries a clearer spelling!).
  - `SI` or `BSI` → **Record of Aliens Held for Special Inquiry** (hearing disposition & full testimony details).
  - Crossed-out line with `Not Shipped`, `NOB` (Not on Board), or `Did Not Sail` → person did NOT sail on that voyage (explains phantom duplicate arrivals).
  - Later different-ink annotations (`C/A`, `505`, District-File-Date verification stamps) → later **naturalization Certificate of Arrival check** pointing straight to Method 2!
  - Crossed-out name with another written above → official amendment (inspectors never erased the original; record both!).

### 4. Stephen Morse One-Step, Phonetics & Independent Indexes
- **Source Reality Check (`VERIFIED`):** **Stephen Morse One-Step (`https://stevemorse.org/index.html?oldformat=true`) holds ZERO records of its own** — it is a versatile search front end querying other databases (Gold Form = NY 1892–1924; White Form = NY 1820–1957; separate forms for Boston, Philadelphia, Baltimore, Galveston, New Orleans, San Francisco, and Hamburg).
- **Ellis Island Database Scope (`VERIFIED` Statue of Liberty–Ellis Island Foundation):** Holds ~**65 million Port of New York arrival records (1820–1957)** — including Castle Garden era, cabin passengers, US citizens, and crew, and **ZERO other ports**! Original paper manifests were microfilmed and **pulped** (no original paper books survive); volunteer transcription errors from damaged microfilm explain many "changed names."
- Search with **Daitch-Mokotoff Soundex** / **Beider-Morse Phonetics**, wildcards (`?`, `*`), **traveling companion names**, and **all 3 independent transcriptions** (Foundation, Ancestry, FamilySearch).

### 5. Dated Name Timeline from Censuses (`Al / Pa / Na`) & Annual City Directories
- Work backwards through 1900–1950 federal censuses recording exact spelling, address, occupation, immigration year (`1900 col 16`, `1910 col 15`, `1920 col 13`, `1930 col 22`), and naturalization status (`Al` = Alien, `Pa` = First Papers, `Na` = Naturalized; **1920 also gives year of naturalization**!).
- Fill 10-year census gaps with **annual city directories** (often show the new spelling years before a census or naturalization!) + marriage, child birth, voter, and obituary dates.
- **Remember:** Census spellings are what the enumerator heard (possibly from a neighbor!), NOT the immigrant's signature. Report an **informal change window** unless a dated legal document proves an exact date.

### 6. Self-Reported Signed Records: Draft Cards, Form SS-5 / NUMIDENT & 1940 AR-2
- **WWI Draft Registration Cards (1917–1918, `VERIFIED` NARA):** ~24 million men across 3 registrations (`5 Jun 1917` ages 21–31; `5 Jun 1918` newly 21; `12 Sep 1918` ages 18–45). Free on FamilySearch. **Compare the man's own signature against the registrar's typed/printed header!** Pair with 1942 WWII "Old Man's Registration" (born 1877–1897).
- **SSA Form SS-5 & NUMIDENT (`VERIFIED` `https://www.ssa.gov/foia/request.html`):** Records begin **Nov 1936** (not searchable for births before 1865). FOIA online or mail Form `SSA-711`: **$23** for original **SS-5** (self-reported full name, birth name, birth date/place, and both parents including mother's maiden name — requires proof of death or age >120), **$22** for **NUMIDENT** extract (also shows later reported name changes!).
- **Alien Registration Form AR-2 (`Aug 1940 – Mar 1944`, `VERIFIED` USCIS):** Filled out by non-naturalized immigrants; explicitly lists **other names used**! Verify current ordering path (USCIS Genealogy vs. NARA custody) before paying.

### 7. Standalone County Court Name-Change Petitions
- Separate from naturalization, immigrants could petition local county courts (`VERIFIED` NY State Archives): NY pre-1875 legislative acts; 1847 court statute; **annual NY Session Laws (1861–1912)** printed old & new names, date, and court; County Clerk orders (`series B0070` 1899–1940 unindexed at NYSA; Kenneth Scott abstracts for NYC 1848–1899). Always read the **full petition**, not just the order, for the immigrant's stated reason and family members.
- **Limit:** Informal common-law name change was legal and free — a missing petition proves nothing!

### 8. Old-Country Reverse Transliteration
- Extract exact town of birth (post-1907 manifests, post-1906 petitions, Hamburg lists) → undo English translation, dropped prefixes, and Cyrillic/Hebrew/Greek/Arabic transliteration shifts → search home-country registers under the **pre-emigration form**, using US ethnic-language newspapers, parish/synagogue books, landsmanshaftn, and home-language gravestones as bridges. Always preserve **Home Form → Arrival Form → American Form** as three dated stages!

### 9. Federal Bureau of Naturalization Name Correspondence (`RG 85, Entry 26`)
- Low-yield, ultra-high-value source (`VERIFIED` USCIS): *Administrative Records Relating to Naturalization, 1906–1944* (`RG 85, Entry 26`, NARA Washington, DC — Name Index to Bureau of Naturalization Correspondence) holds actual first-person letters from immigrants explaining why and when they changed their name (e.g., *Simhe Kohnovalsky → Sam Cohn*, *Bahash → Amber*, *Diamond ↔ Cohen*).

---

## The Ellis Island Name-Change Myth — Evidence Summary (`Expert Consensus`)
1. **Inspectors did not create the lists:** Manifests were compiled overseas at ticket purchase & departure ports by steamship clerks.
2. **Inspectors checked — they did not rename:** Rules prohibited altering identifying entries unless requested by the immigrant or required to correct an error, and original names were left legible (not erased).
3. **Language was not the mythic barrier:** From 1892–1924, ~1/3 of inspectors were foreign-born, averaging **3 languages**, backed by full-time interpreters (including Fiorello LaGuardia, 1907–1910).
4. **Detainee & Special Inquiry forms carry the manifest name forward**, not newly invented names.
5. **The one famous exception proves the rule:** *Frank Woodhull* (`SS New York`, 4 Oct 1908) was amended to *Mary Johnson* after a Special Inquiry revealed Woodhull was born Mary Johnson — restoring a legal identity, not shortening a foreign name!
6. **Fiction & Jokes are NOT Evidence:** *The Godfather Part II* ("Corleone") and the Yiddish pun *"Shayn fergessen → Sean Ferguson"* are fiction/folklore.
