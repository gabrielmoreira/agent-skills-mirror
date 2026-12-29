---
name: evidence-citation-and-gps-proof-writer
description: >-
  Implements the Genealogical Proof Standard (GPS) and Elizabeth Shown Mills
  Evidence Analysis Process Map for evaluating sources, formatting layered
  Evidence Explained citations, auditing and diff-reviewing GEDCOM 5.5.1/7.0
  files (with Original-Act firewall, load-bearing bottlenecks & hard privacy
  gate), generating 15-region Global Free-First / Zero-Paywall Original-Act
  Research Handoffs (free-research-handoff), and drafting GPS research logs and
  proof arguments. Classifies evidence across the 3x3 Source x Information x
  Evidence matrix, enforces A/B/C/D probability ceilings, distinguishes Negative
  Evidence from UNVERIFIED_ZERO Absence of Evidence via positive controls, and
  generates First Reference Notes, Subsequent Short Notes, and Source List
  Entries.
---

# Evidence Citation, GEDCOM Forensics & GPS Proof Writer

## Overview
Finding records is only half of genealogical proof — the other half is **proving what a record actually establishes**, **citing every provenance layer so anyone can re-verify it**, **resolving every conflict**, and **never mistaking an unverified search zero or online user tree for proof**.

This skill bundles a 100% Python 3.10+ stdlib-only CLI (`scripts/gps_proof_cli.py`) implementing:
1. **`classify-evidence`** — BCG / Elizabeth Shown Mills 3×3 Evidence Analysis Process Map (`Source × Information × Evidence`), axis-independence breakdown, `A/B/C/D` proof-tier ceiling enforcement, and GPS upgrade steps.
2. **`format-citation`** — Layered *Evidence Explained*-style **First Reference Note**, **Subsequent Short Note**, and **Source List Entry** across 10 record types, paired with a **Citation Layer Audit** that flags missing original repositories, missing item locators, derivative indexes, and user-submitted trees.
3. **`gedcom-inspect`** — Zero-dependency **GEDCOM 5.5.1 / 7.0 parser & forensic auditor** checking graph connected components (floating subtrees), biological/chronological impossibilities, living-privacy leaks (`>= current_year - 110` and SSN/email/phone/street PII), and unsourced or user-tree-only individuals.
4. **`research-log`** — Structured GPS Research Logs (`--mode entry`) and 5-element **Proof Argument Scaffolds** (`--mode proof-scaffold`) with automatic **`UNVERIFIED_ZERO`** detection whenever a negative search lacks a positive control.

---

## Dependencies
- `uv` (runs `scripts/gps_proof_cli.py`, 100% Python 3.10+ stdlib, zero third-party packages)
- Pairs directly with `genealogy-gps-research` and `interactive-family-tree-builder`.

---

## Quick Start
```bash
# 1. Classify an Original death certificate used for parents' birthplaces (Secondary + Direct)
uv run scripts/gps_proof_cli.py classify-evidence \
  --source original --info secondary --evidence direct \
  --corroborating-count 1 --conflicts 0 \
  --context "1920 PA death certificate for deceased's parents' birthplaces"

# 2. Generate layered Evidence Explained citation + audit provenance layers
uv run scripts/gps_proof_cli.py format-citation \
  --type census \
  --jurisdiction "Allegheny County, Pennsylvania" \
  --collection "1920 U.S. census, population schedule" \
  --person "John Cuthbertson" \
  --event-date "14 January 1920" \
  --item-ref "Pittsburgh Ward 4, ED 142, sheet 4B, dwelling 78, family 82" \
  --repository "National Archives and Records Administration (NARA), Washington, D.C., microfilm T625" \
  --provider "FamilySearch" \
  --url "https://www.familysearch.org/ark:/61903/1:1:EXAMPLE"

# 3. Audit the built-in synthetic demo GEDCOM (or pass --file /path/to/tree.ged)
uv run scripts/gps_proof_cli.py gedcom-inspect --demo --current-year 2026

# 4. Log a negative search (flags UNVERIFIED_ZERO if --positive-control is omitted) & scaffold a Proof Argument
uv run scripts/gps_proof_cli.py research-log \
  --mode entry \
  --target "John Cuthbertson (1852–1920)" \
  --question "Who were John Cuthbertson's parents?" \
  --repository "PRONI" \
  --collection "Civil Births 1864–1870" \
  --query "Surname=Cuthbertson, County=Donegal" \
  --result negative

uv run scripts/gps_proof_cli.py research-log \
  --mode proof-scaffold \
  --target "John Cuthbertson (1852–1920)" \
  --question "Who were John Cuthbertson's parents?" \
  --output /tmp/proof_scaffold.md
```

---

## 1. The Five Elements of the Genealogical Proof Standard (GPS)

A genealogical conclusion meets the GPS only when **all five** elements are satisfied:

1. **Reasonably Exhaustive Research:** Search every relevant jurisdiction, time window, and record class (civil vital records, church registers, censuses, probate, deeds, tax/hearth rolls, military files, newspapers, cemeteries, and FAN-club associates) across surviving collections.
2. **Complete and Accurate Source Citations:** Document every source with layered provenance so any independent researcher can locate the exact physical or digital item examined.
3. **Thorough Analysis and Correlation:** Evaluate each record item independently on the **3×3 Evidence Analysis Process Map** (`Source × Information × Evidence`) before correlating timelines, residences, witnesses, and kinship patterns.
4. **Resolution of Conflicting Evidence:** Identify every discrepancy in dates, ages, names, places, or relationships; weigh informant reliability and creation context; and explain why the preponderance of evidence resolves the conflict. **Any unresolved conflict caps the conclusion at `D · Unresolved`.**
5. **Soundly Reasoned, Coherently Written Conclusion:** Express the proof clearly in writing so the logic chain from evidence to conclusion is transparent and reproducible.

---

## 2. The 3×3 Evidence Analysis Process Map (Independent Axes)

Under the BCG / Elizabeth Shown Mills framework, **every individual fact** inside a document is evaluated across three **strictly independent** axes:

| Axis | Categories | What It Evaluates |
| --- | --- | --- |
| **1. Source** *(Artifact Form)* | `Original` / `Derivative` / `Authored` | The physical/publication proximity to the first recording (first record/unaltered image vs. index/abstract/transcript vs. compiled narrative). |
| **2. Information** *(Informant Knowledge)* | `Primary` / `Secondary` / `Indeterminate` | Whether the informant for *that specific fact* had firsthand eyewitness/participant knowledge (`Primary`), secondhand/hearsay knowledge (`Secondary`), or unknown provenance (`Indeterminate`). |
| **3. Evidence** *(Relevance to Question)* | `Direct` / `Indirect` / `Negative` | Whether the fact explicitly answers the research question on its face (`Direct`), requires correlation with other facts (`Indirect`), or rests on verified absence (`Negative`). |

### Why the Axes Are Independent (Classic Pitfall)
A single **Original** record regularly contains **both Primary and Secondary information**:
- On a **1920 Original Death Certificate**, the date, place, and cause of death certified by the attending physician are **Original + Primary + Direct**.
- On that **exact same certificate**, the deceased's parents' names and birthplaces supplied by a grieving adult child (who was not alive when the grandparents were born) are **Original + Secondary + Direct** — direct to the question *"Who were the parents?"*, yet secondhand hearsay that **cannot reach `A · Direct account`** without corroborating primary records (birth/baptism, marriage, contemporary census).

---

## 3. A / B / C / D Probability Grading & Tier Ceilings

Consistent with `genealogy-gps-research` and `interactive-family-tree-builder`:

| Grade | Label | GPS Criteria & Hard Ceilings |
| --- | --- | --- |
| **`A · Direct account`** | Proven Direct Primary | Original source + Primary information + Direct evidence, corroborated by `>= 1` independent source and `0` unresolved conflicts. **Blocked** if only Derivative/Authored works are cited, information is Secondary/Indeterminate, or conflicts remain unresolved. |
| **`B · Probable`** | Strong Convergence | Uncorroborated Original+Primary+Direct record, corroborated Original+Secondary+Direct, correlated Original+Primary indirect evidence, or corroborated Derivative+Primary index awaiting original image check. Zero unresolved conflicts. |
| **`C · Possible`** | Plausible Lead | Single Derivative/Authored item, Indeterminate informant, unverified indirect clue, or uncorroborated Negative search. Never present as settled fact. |
| **`D · Unresolved`** | Conflicted / Unbridged | **Mandatory whenever `conflicts > 0`** or documentary bridge is missing. Keep competing hypotheses and comparison branches cleanly separated. |

---

## 4. Writing GPS Conclusions: Statement vs. Summary vs. Argument

| Format | When to Use | Required Structure |
| --- | --- | --- |
| **Proof Statement** | Simple, unconflicted identity or vital fact supported directly by Original + Primary evidence. | Concise 1–3 sentence statement with full layered citations in footnotes. |
| **Proof Summary** | Multiple direct and/or straightforward indirect sources agree with minor variations easily explained. | Brief narrative or bulleted summary listing each source, brief correlation, and citation notes. |
| **Proof Argument** | Complex indirect evidence chains (burned counties, homonyms, migration bridges) OR **any material conflict** requiring explicit refutation/resolution. | Formal 5-part structure: Research Question → Background/Scope → Evidence Presentation & Correlation → Conflict Resolution → Reasoned Conclusion. |

---

## 5. Evidence Explained Layered Citations

Online platforms are **providers, not archives**. Always separate citations into up to three provenance layers:

1. **Layer 1 — Original Record Layer:** Jurisdiction, record series/collection, date, subject name, and exact item locator (`ED/sheet/dwelling/family`, `certificate no.`, `vol./page/folio`, `docket/packet`).
2. **Layer 2 — Image / Derivative / Microfilm Layer:** Format examined (`digital image`, `database/index`, `microfilm T625`, `DGS 004123456`) and original holding custodian (`NARA`, state archives, county courthouse, diocesan archive).
3. **Layer 3 — Online Provider / Access Layer:** Provider name (`*FamilySearch*`, `*Ancestry*`), direct URL, and access date (`accessed 27 December 2026`).

### Note & Bibliography Formats Generated by `format-citation`
- **First Reference Note:** Complete layered citation on first mention.
- **Subsequent Short Note:** Abbreviated reference after the full note has appeared.
- **Source List Entry:** Alphabetized bibliography entry grouped by jurisdiction (government/church) or author/title (published works).
- **Citation Layer Audit Rules:**
  - Flag **`MISSING_ORIGINAL_REPOSITORY`** if an online provider is cited without naming the original custodian.
  - Flag **`MISSING_ITEM_REFERENCE`** if no page/sheet/certificate/file locator is provided.
  - Flag **`USER_TREE_CLUE_ONLY`** on `ancestry.com/family-tree`, `geni.com`, `myheritage.com/site-family-tree`, `wikitree.com`, or `familysearch.org/tree` URLs — clues only, never GPS proof.

---

## 6. Negative Evidence vs. Absence of Evidence (Positive-Control Rule)

Never confuse **"I found nothing"** with **Negative Evidence**:
- **Absence of Evidence (`UNVERIFIED_ZERO`):** A search returned zero hits, but you have not proved the collection covers that place/year, survives intact, or responds properly to your query syntax.
- **Negative Evidence:** After confirming record survival and running **Positive-Control Zero Verification** (testing the *exact same query/browse pattern* on a known resident in the same collection/jurisdiction and getting a hit), the absence of an expected entry supports an inference (e.g., prior death or emigration).
- `research-log --result negative` automatically emits **`UNVERIFIED_ZERO`** whenever `--positive-control` is omitted.

---

## 7. GEDCOM 5.5.1 / 7.0 Forensic Sanity Auditing (`gedcom-inspect`)

Before sharing, merging, or publishing any `.ged` file, run `gedcom-inspect` to catch silent tree corruption:
1. **Graph Topology:** Builds undirected connected components across `INDI`/`FAM` links (`HUSB`/`WIFE`/`CHIL`/`FAMC`/`FAMS`) to expose orphaned individuals and **floating subtrees**.
2. **Biological & Chronological Sanity:** Flags `DEATH_BEFORE_BIRTH`, `LIFESPAN_OVER_115`, `MARRIAGE_UNDER_12`, `DEATH_BEFORE_MARRIAGE`, `CHILD_BORN_BEFORE_PARENT`, `MOTHER_UNDER_13`, `MOTHER_OVER_52`, `FATHER_UNDER_13`, `FATHER_OVER_85`, `BIRTH_AFTER_MOTHER_DEATH`, and `BIRTH_GT_10MO_AFTER_FATHER_DEATH` — cleanly parsing `ABT`, `BEF`, `AFT`, `BET ... AND ...`, `CONC`/`CONT`, and Julian/Gregorian slash dates (`1743/4`).
3. **Living-Privacy Leak Audit:** Flags any individual born `>= current_year - 110` with no `DEAT`/`BURI` event AND scans `NOTE`/`ADDR`/`EMAIL`/`PHON`/`SSN`/`IDNO` fields for SSN, email, phone, and street-address PII.
4. **Citation Quality Audit:** Reports `% unsourced INDI` and flags individuals cited solely to unsourced user trees (`ancestry.com/family-tree`, `geni.com`, `myheritage.com/site-family-tree`).

## 8. Artifact Chain-of-Custody Hashing (`hash-artifacts`) & Fellegi-Sunter Namesake-Collision Scoring (`collision-risk`)

### SHA-256 Artifact Integrity & Duplicate-Frame Firewall (`hash-artifacts`)
Before counting scanned register images toward research coverage or citing a downloaded file, verify byte integrity:
```bash
uv run scripts/gps_proof_cli.py hash-artifacts --files /tmp/scan1.jpg /tmp/scan2.jpg --output /tmp/hash_audit.json
```
Automatically computes SHA-256 checksums, flags byte-identical duplicate frames (`duplicate_of`) so the same page is never double-counted, and catches **HTML 403 / login / bot-check error pages silently saved with a `.jpg` or `.pdf` extension**!

### Fellegi-Sunter Record-Linkage & Namesake-Collision Risk (`collision-risk`)
Before merging two records into one ancestor, score the **Fellegi-Sunter log2 likelihood ratio** and check **namesake-collision risk** (backed by built-in high-frequency surname guards or an optional local copy of the public-domain **US Census 2010 Surnames** dataset `https://www2.census.gov/topics/genealogy/2010surnames/names.zip`, 162,253 surnames):
```bash
uv run scripts/gps_proof_cli.py collision-risk \
  --surname "Smith" --given-match exact --birth-year-delta 2 --place-match county --spouse-or-parent-match none \
  --output /tmp/link_score.json
```
For large-scale batch linkage across thousands of census/vital rows, pair with open-source **Splink** (`https://github.com/moj-analytical-services/splink`, Fellegi-Sunter EM linkage).

---

## 9. Load-Bearing Bottlenecks (`gedcom-bottlenecks`), Hard GEDCOM Privacy Gate (`verify-gedcom-privacy`) & Anti-Hallucination Discipline

### 1. Load-Bearing Bottleneck Link Auditing (`gedcom-bottlenecks`)
Before spending hours chasing Generation 8–10 ancestors, identify **low-generation unsourced parent→child links** whose failure would collapse an entire upstream subtree:
```bash
uv run scripts/gps_proof_cli.py gedcom-bottlenecks --demo
uv run scripts/gps_proof_cli.py gedcom-bottlenecks --file /path/to/tree.ged --root @I1@ --limit 25
```
Ranks unsourced parent→child edges by `(generation ascending, dependent_ancestors_count descending)` so researchers verify load-bearing Gen 2–4 links first.

### 2. Hard Post-Export GEDCOM Privacy Gate (`verify-gedcom-privacy`)
Before publishing or emailing any masked GEDCOM, run the automated leak verifier (returns **exit code `1`** if any leak is detected):
```bash
uv run scripts/gps_proof_cli.py verify-gedcom-privacy \
  --file /path/to/public_masked.ged --living-names "Jane Secret" "Alex Example"
```
Checks (a) explicit living names anywhere in raw file text, (b) forbidden vital/contact tags (`BIRT`, `DEAT`, `DATE`, `PLAC`, `RESI`, `EMAIL`, `PHON`, `ADDR`, `SSN`, `SEX`) lingering inside `Living /Private/` or `Vivant /Privé/` blocks, and (c) unmasked individuals born `>= current_year - 110` with no `DEAT` tag.

### 3. Continuous GEDCOM Diff Review, Original-Act Gate & Two-Tier Agent Review (`gedcom-diff-review`)
When maintaining a living GEDCOM tree iteratively across research sessions, diff every candidate update against the previous baseline BEFORE accepting edits:
```bash
uv run scripts/gps_proof_cli.py gedcom-diff-review --demo
uv run scripts/gps_proof_cli.py gedcom-diff-review --old tree_v1.ged --new tree_v2.ged --output /tmp/gedcom_review.json
```
Deterministically catches:
- **Citation Regressions:** Existing `INDI` or `FAM` records that lost `SOUR` tags, or newly added records with zero citations.
- **Original-Act (*Acte Original*) Firewall:** Newly added or edited individuals cited **solely** to secondary/crowdsourced trees (`NosOrigines`, `WikiTree`, `Ancestry Member Trees`, `MyHeritage Smart Match`, `FamilySearch Tree`, `Geneanet`, `Geni`, `RootsWeb WorldConnect`, `Filae Tree`) without an underlying primary record!
- **New Biological/Chronological & Living-Privacy Regressions:** Newly introduced impossible dates or unmasked births within the 110-year cutoff.
- **Two-Tier Agent Review Brief:** Splits output into (a) `tier_1_fast_hygiene_review_sonnet_or_flash` (fast regression/hygiene fixes) and (b) `tier_2_deep_directional_strategy_opus_or_pro` (highest-leverage next primary-source targets + explicit **Human-in-the-Loop Paywalled/Society Archive Handoffs** whenever an original act sits behind GénéalogieQuébec, BMS2000, PRDH-IGD, Ancestry, or state ordering!).

### 4. Global Free-First / Zero-Paywall Original-Act Research Handoff (`free-research-handoff`)
**No one should have to pay a commercial subscription just to verify an original record.** Whenever an AI agent hits an archive behind a login wall, Radware/WAF guard, or paywall anywhere in the world, run `free-research-handoff` to generate a **4-step \$0 research plan** tailored to **15 global regions** (`us`, `canada-quebec`, `canada-other`, `uk`, `ireland`, `france-belgium`, `dach`, `italy`, `benelux`, `nordics`, `central-east-europe`, `iberia-latam`, `australia-nz`, `jewish-holocaust`, `asia-africa-mena`, or `all`):
```bash
uv run scripts/gps_proof_cli.py free-research-handoff --region uk --ancestor "Robert Cuthbertson" --place "Ayrshire" --year-min 1780 --year-max 1840
uv run scripts/gps_proof_cli.py free-research-handoff --region all --output /tmp/global_free_handoff.json
```
Every regional handoff enforces the **\$0 Free-First Ladder**:
1. **Free Live CLIs:** Run all verified zero-key open APIs first (`us_vital_census_cli.py`, `newspaper_mining_cli.py`, `open_archives_cli.py`, `nordic_archives_cli.py`, `italian_archives_cli.py`, etc.).
2. **Free Official & Volunteer Original-Act Portals:** FamilySearch (free account + Full-Text Search), Antenati, French *Archives départementales*, Matricula Online, Sweden Riksarkivet, Norway Digitalarkivet, Denmark `sa.dk`, IrishGenealogy.ie / NLI, UK FreeBMD / FreeREG / FreeCEN / GRO, Poland *Szukaj w Archiwach* / Geneteka, Czech ActaPublica, Portugal Tombo.pt, Spain PARES, BAnQ Numérique, LAC, NAA, Trove, Papers Past, Yad Vashem, Arolsen.
3. **Free Public Library Cards & FamilySearch Affiliate Libraries (6,000+ worldwide):** Unlock Ancestry Library, Fold3, NewsBank, ProQuest, Findmypast/BNA, free Quebec BAnQ → PRDH-IGD, and restricted microfilms at **\$0 cost**.
4. **Region-Specific Original-Act Verification Checklist + Free Open-Source Software Stack:** Inspect the original scan directly and pair with **Gramps** (GPL tree database), **Webtrees** (GPL web tree), **Kraken + eScriptorium** (Apache-2.0 HTR), **CHURRO / Qwen-VL** (open-weight VLM HTR), **Splink** (MIT Fellegi-Sunter linkage), **Reclaim The Records** (FOIA public domain), and **FreeUKGEN** — treating paid subscriptions or societies strictly as `optional_paid_or_society_last_resort`!

### 5. Two Non-Negotiable Anti-Hallucination Epistemic Rules
1. **`B-` Unread-Snippet Ceiling:** A search-engine result snippet, Google/archive preview blurb, or index summary whose underlying document/page was **NOT actually opened and read** is strictly capped at **`B-` (unread lead / `C · Possible`)**. NEVER promote an unread snippet to `A` or `B · Probable`, and NEVER cite an unopened URL as if it were examined.
2. **"Copy, Never Reconstruct" Rule:** When writing names, dates, parishes, arrondissements, or act numbers into a proof argument or tree JSON, **re-read the exact primary-source line at write time** rather than reconstructing from memory or historical plausibility. Plausible context (e.g., substituting a family's known home city when a primary authority note explicitly records *"Paris 8e"*) is one of the sneakiest AI hallucination bugs in genealogy.


