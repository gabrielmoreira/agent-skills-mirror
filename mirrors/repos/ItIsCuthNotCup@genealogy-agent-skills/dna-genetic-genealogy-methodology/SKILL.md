---
name: dna-genetic-genealogy-methodology
description: >-
  Evidence-first genetic genealogy methodology and Python toolkit combining
  deterministic autosomal/X-DNA math with live zero-key YFull YTree JSON and
  Zenodo/Poseidon/AADR ancient DNA queries: Shared cM Project v4.0 (HIR/FIR,
  Double-Cousin, Half-vs-Full, Endogamy flags), Dana Leeds Method clustering
  (70–400 cM with endogamy-hairball detection), exact X-DNA Ahnentafel
  inheritance filtering (no two consecutive males), live Y-DNA phylogenetic
  SNP/TMRCA lookups (YFull YTree), PhyloTree/HaploGrep mtDNA & Poseidon/AADR
  deep-time context, WATO & mirror-tree workflows for adoptees/NPEs, and strict
  Living-Match Privacy, Tribal-Enrollment, and Anti-PGS Firewalls.
---

# DNA & Genetic Genealogy Methodology

## Overview
Genetic genealogy pairs quantitative DNA inheritance math and open phylogenetic trees with documentary Genealogical Proof Standard (GPS) verification:
1. **Autosomal cM Relationship Analysis (`cm-relationship`):** Evaluates shared centiMorgans (`cM`) against the **Shared cM Project v4.0** empirical table, assigns likelihood buckets (`High` / `Moderate` / `Tail`), checks **HIR vs. FIR** (Full Sibling vs. Parent/Child), flags **Half vs. Full vs. Double-Cousin** overlaps, incorporates age differences, and detects **Endogamy Inflation** from fragmented short segments.
2. **Dana Leeds Method Clustering (`leeds-cluster`):** Deterministically groups `70–400 cM` autosomal matches into grandparent color columns (`Column A/B/C/D...`), excludes `>400 cM` close relatives and `<70 cM` stochastic matches, flags 2-cluster overlaps (double cousins / sub-clusters), and detects an **Endogamy Hairball** when `>40%` of matches bridge `>2` clusters.
3. **X-DNA Inheritance Filtering (`xdna-filter`):** Applies the exact biological rule (**no two consecutive males** can transmit an X chromosome; a male tester inherits X solely from his mother) across Ahnentafel generations and proves/disproves specific ancestor paths.
4. **LIVE YFull YTree SNP & TMRCA Lookup (`yfull-lookup`):** Queries the open **YFull YTree JSON** (`current_tree.json`, HTTP 200 zero-key, 24h local cache) for any Y-DNA clade or SNP (e.g., `R-U106`, `L21`, `BY3368`), returning full phylogenetic lineage path, `formed` and `tmrca` ages + 95% confidence intervals, immediate subclades, and genealogical-era feasibility (`<=800 ybp` surname era vs prehistoric `>2,000 ybp`).
5. **LIVE Ancient DNA Open Archive Search (`ancient-dna-search`):** Queries live Zenodo open datasets for **Poseidon Community Ancient DNA Archive**, **Allen Ancient DNA Resource (AADR)**, and **Ancient DNA on the Map (`zenodo.org/records/24136690`)**, paired with **PhyloTree / HaploGrep mtDNA** references for deep-time archaeological context (never conflated with post-1500 documentary proof).
6. **WATO, Mirror Trees & Sex-Chromosome Tiebreakers (`wato-plan`):** Generates a 6-stage investigation plan for `unknown-parent`, `unknown-grandparent`, `adoptee`, `npe`, and `brick-wall` cases, enforcing **Living-Match Privacy**, **Tribal Enrollment**, and **Anti-PGS / Anti-Ethnicity-Overinterpretation Firewalls**.

## Dependencies
- `uv` (to run `scripts/genetic_genealogy_cli.py`, Python `>=3.10` stdlib-only, `dependencies = []`)
- Pair with `genealogy-gps-research`, `us-vital-census-bridge`, `land-probate-and-fan-club-archaeology`, and `indigenous-native-american-and-first-nations-genealogy`.

## Quick Start
```bash
# 1. Shared cM Project v4.0 lookup (Parent/Child vs. Full Sibling HIR/FIR, Double Cousin, Endogamy check)
uv run scripts/genetic_genealogy_cli.py cm-relationship --cm 3485 --output /tmp/cm_3485.json
uv run scripts/genetic_genealogy_cli.py cm-relationship --cm 1750 --age-diff 26 --output /tmp/cm_1750.json
uv run scripts/genetic_genealogy_cli.py cm-relationship --cm 145 --segments 16 --longest-segment 11 --output /tmp/cm_145.json

# 2. Dana Leeds Method clustering (built-in synthetic demo or custom anonymized JSON)
uv run scripts/genetic_genealogy_cli.py leeds-cluster --demo --output /tmp/leeds_demo.json
uv run scripts/genetic_genealogy_cli.py leeds-cluster --input /tmp/my_matches.json --min-cm 70 --max-cm 400 --output /tmp/leeds_out.json

# 3. X-DNA biological inheritance filter & specific Ahnentafel path proof
uv run scripts/genetic_genealogy_cli.py xdna-filter --sex M --generations 5 --output /tmp/xdna_male_g5.json
uv run scripts/genetic_genealogy_cli.py xdna-filter --sex F --generations 5 --ahnentafel 14 --output /tmp/xdna_female_a14.json

# 4. LIVE YFull YTree phylogenetic lookup (clade ID or SNP -> lineage, formed/TMRCA ages, subclades)
uv run scripts/genetic_genealogy_cli.py yfull-lookup --haplogroup R-U106 --output /tmp/yfull_u106.json
uv run scripts/genetic_genealogy_cli.py yfull-lookup --snp L21 --output /tmp/yfull_l21.json

# 5. LIVE Zenodo search for Poseidon/AADR open ancient DNA datasets
uv run scripts/genetic_genealogy_cli.py ancient-dna-search --query "Scotland" --limit 5 --output /tmp/adna_scotland.json

# 6. WATO, Mirror Tree, Y-DNA/mtDNA & Firewall plan for adoptees, NPEs, and brick walls
uv run scripts/genetic_genealogy_cli.py wato-plan --scenario adoptee --endogamy --output /tmp/wato_adoptee.json

# 7. Exact Malecot/Wright Inbreeding (F), Kinship (phi), Per-Generation Implexe & Catholic Dispensation Predictor
uv run scripts/genetic_genealogy_cli.py pedigree-inbreeding --demo --output /tmp/inbreeding_demo.json
uv run scripts/genetic_genealogy_cli.py pedigree-inbreeding --file /path/to/tree.ged --target @I1@ --max-gen 10
```

## External Tools & Open APIs (`LIVE_API_VERIFIED` & `DOCUMENTED`)
| Platform / Reference | Status | Role in Workflow | Access & Automation Rule |
|---|---|---|---|
| **YFull YTree JSON (`YFullTeam/YTree`)** | `LIVE_API_VERIFIED` (HTTP 200, zero-key) | Full Y-DNA SNP phylogeny with `formed`, `tmrca`, 95% CIs & subclades | Queried live via `yfull-lookup` with 24h local cache. |
| **Poseidon Community Archive & Zenodo AADR / Ancient DNA on the Map (`24136690`)** | `LIVE_API_VERIFIED` (HTTP 200, zero-key) | Open ancient burial coordinates, radiocarbon dates, and published Y/mtDNA haplogroups | Queried live via `ancient-dna-search` for deep archaeological context ONLY (not post-1500 family proof). |
| **PhyloTree / HaploGrep (`seppinho/haplogrep-cmd`)** | `DOCUMENTED` (Open GitHub) | Canonical mtDNA haplogroup phylogeny & reference mutations | Reference for verifying matrilineal full-sequence mtDNA clades. |
| **DNA Painter — Shared cM Project v4** | `DOCUMENTED` | Empirical autosomal cM ranges (~60,000+ known pairs by Blaine Bettinger) | Embedded as deterministic reference data in `cm-relationship`. |
| **DNA Painter — WATO (What Are The Odds?)** | `DOCUMENTED` | Hypothesis likelihood scoring across an MRCA family tree | Use interactively in browser (`https://dnapainter.com/`); never scrape. |
| **GEDmatch** | `DOCUMENTED` (Login required) | Chromosome browser, 1-to-1 HIR/FIR comparison, triangulation, Tier 1 clustering | User-uploaded kits only; never scrape or bypass login walls. |
| **AncestryDNA / 23andMe / MyHeritage / FTDNA** | `DOCUMENTED` (Login required) | Autosomal match lists, Shared Matches / SideView, Big Y-700, mtDNA Full Sequence | Never scrape or bypass authenticated portals; export or analyze anonymized match JSON locally. |
| **ISOGG Wiki & Y-DNA Haplogroup Tree** | `DOCUMENTED` | Canonical genetic genealogy standards, nomenclature, and SNP tree definitions | Reference documentation (`https://isogg.org/`). |

## 1. Autosomal cM Interpretation (`cm-relationship`)
- **Total cM ≠ Single Relationship:** Almost every cM band spans multiple genealogical positions (e.g., `~1750 cM` fits Grandparent/Grandchild, Aunt/Uncle/Niece/Nephew, Half Sibling, 3/4 Sibling, and Double 1st Cousin).
- **Parent/Child vs. Full Sibling (`~2376–3488 cM`):** Check **HIR** (Half-Identical Regions) vs. **FIR** (Fully Identical Regions). A Parent/Child shares ~100% HIR and ~0% FIR; Full Siblings share ~25% FIR and ~50% HIR. On platforms without a chromosome browser (e.g., AncestryDNA), check Shared Matches: a Full Sibling matches **both** parental lines, whereas a Parent matches only **one** side (barring consanguinity).
- **Half vs. Full vs. Double Relationships:** Half 1st Cousin (`avg 449 cM`) overlaps 1C1R (`avg 433 cM`) and Double 2nd Cousin (`avg 458 cM`); Half 2nd Cousin (`avg 120 cM`) overlaps 2C1R (`avg 122 cM`). Always verify whether shared matches descend from **both** ancestors of a couple (full) or **one** ancestor (half).
- **Endogamy Inflation Warning:** Many small segments inflating total cM (e.g., `145 cM` total with longest segment `11 cM < 15 cM`) signals distant multi-path sharing rather than a single 2C1R ancestor. Re-anchor on **longest segment** (`>=15–20 cM`) rather than raw total cM.

## 2. The Dana Leeds Method (`leeds-cluster`)
Developed by Dana Leeds to sort autosomal matches into the **four grandparent lines** without a chromosome browser:
1. **Filter to the `70–400 cM` sweet spot:**
   - Exclude `>400 cM` close relatives (`1C`, `1C1R`, aunts/uncles) because they connect *two* grandparent lines at once and collapse distinct clusters.
   - Exclude `<70 cM` distant matches because random recombination dropout causes false breaks.
2. **Iterative Column Assignment:** Start with the highest-cM unassigned match (`seed`), assign it and all its eligible `shared_with` matches to `Column A`, then repeat with the next highest unassigned match (`Column B`, `Column C`, `Column D`...).
3. **Interpreting Overlaps & Hairballs:**
   - **2-Cluster Overlap:** Often indicates a Double Cousin, a sibling of a half-ancestor, or two sub-clusters of the *same* grandparent couple.
   - **Endogamy Hairball (`>40%` of matches bridging `>2` clusters):** Standard `70–400 cM` clustering fails under endogamy. Raise `--min-cm` to `100–150 cM`, filter by longest segment (`>=15–20 cM`), or separate maternal/paternal sides first (parental phasing / SideView).

## 3. X-DNA Inheritance Rules (`xdna-filter`)
Unlike autosomal DNA (inherited equally from both parents), the **X chromosome** obeys strict sex-linked transmission:
- **Core Rule:** **No two consecutive males** can transmit an X chromosome (`M -> M` passes the **Y** chromosome, never X).
- **Male Tester (`XY`):** Receives his single X **exclusively from his mother (`#3`)** — eliminating **100% of his paternal tree** (`#2` and all ancestors above `#2`, barring pedigree collapse).
- **Female Tester (`XX`):** Receives one X from her mother (`#3`) and one intact X from her father (`#2`, who received it exclusively from `#5`, his mother).
- **Fibonacci Ancestor Elimination (`Gen 2 -> Gen 5`):**
  - Male tester eligible slots: `1/2`, `2/4`, `3/8`, `5/16` (`11/30 = 63.33%` eliminated by Gen 5).
  - Female tester eligible slots: `2/2`, `3/4`, `5/8`, `8/16` (`18/30 = 40.00%` eliminated by Gen 5).
- **Biological Caveat:** X-DNA eligibility proves an ancestor *could* have contributed X-DNA; because X recombination can skip an ancestor, *lack* of X-DNA never disproves descent. Conversely, a verified X-DNA match (`>=10 cM`, outside pile-ups) narrows hypotheses exclusively to eligible X-paths.

## 4. Y-DNA, mtDNA & Deep-Time Ancient DNA Scope Limits (`yfull-lookup`, `ancient-dna-search`)
- **Single-Line Reach (`1` of `2^g` ancestors):** At the 4th great-grandparent level (`64` ancestors), Y-DNA tests **only 1** patrilineal line (`F-F-F-F-F-F`) and mtDNA tests **only 1** matrilineal line (`M-M-M-M-M-M`). Neither detects the other `62` ancestors!
- **Y-DNA — STR (`Y-37` / `Y-111`) vs. `Big Y-700` SNP & YFull TMRCA:**
  - **Y-STRs** measure fast-mutating tandem repeats useful for surname project screening (`~1750–1900 CE`), but STRs can converge (**homoplasy**) between unrelated lines.
  - **Big Y-700 + YFull YTree (`yfull-lookup`):** Sequences ~700 STRs plus tens of thousands of slow-mutating **SNPs**, building an exact branching tree (`~100–150 years` per private SNP) that definitively exposes NPEs, adoptions, and surname switches beyond the reach of autosomal DNA (`5–10+` generations). Always check the YFull `tmrca` age: clades with `tmrca <= 800 ybp` are surname-era actionable; clades `>2,000 ybp` are prehistoric population history only.
- **mtDNA (Full Sequence + PhyloTree):**
  - Mutates very slowly (`~1` mutation every `1,500–3,000` years across the whole genome). An identical Full Sequence mtDNA match (`GD = 0`) can share an ancestor anywhere from **yesterday to 2,000+ years ago**. Use mtDNA to **falsify** a proposed matrilineal link or corroborate documentary records — never as standalone recent proof.

## 5. WATO & Mirror Trees (`wato-plan`)
For adoptees, donor-conceived individuals, unknown parents/grandparents, and NPEs:
1. Build **private, unlinked mirror trees** for the top matches in each Leeds cluster to locate the MRCA couple(s).
2. Identify marriages uniting two clusters (e.g., a Cluster A descendant marrying a Cluster B descendant in the target birth place/window).
3. Test competing placements in **DNA Painter WATO** using independent matches (`>=20 cM` ideally; avoid double-counting siblings/parent-child pairs as independent probabilities).
4. Remember: **WATO is a Bayesian heuristic, not proof.** Confirm with vital records, censuses, city directories, newspapers, and probate.

## 6. Pedigree Collapse, Exact Inbreeding ($F$) & Endogamy (`pedigree-inbreeding`)
| Concept | Mechanism | Genealogical DNA Signature | Analytical Mitigation |
|---|---|---|---|
| **Pedigree Collapse (*Implexe*)** | Isolated cousin marriage(s) within an otherwise outbred family tree (e.g., two 1st cousins marry: $F = 1/16 = 6.25\%$). | Inflates cM **only** for descendants sharing those specific collapsed lines and produces ~`F × 3,400 cM` of autosomal **Runs of Homozygosity (ROH)** in the child. | Run `pedigree-inbreeding` on your GEDCOM to compute exact Malécot/Wright $F$, kinship $\phi$, Wright relationship $r$, and per-generation *Implexe* (`(occupied - unique) / occupied`) before converting cM to generation distance. |
| **Endogamy** | Centuries of marriage within a bounded community (e.g., Ashkenazi Jewish, Acadian, Puerto Rican, Appalachian, small islands). | Inflates total cM **across the entire match list** via dozens of tiny `5–12 cM` IBD segments; creates Leeds "hairballs" (`>40%` bridging `>2` clusters) and breaks WATO odds. | Raise Leeds floor to `100–150+ cM`, filter by **longest segment (`>=15–20 cM`)**, phase with a parent kit / SideView, and triangulate long segments on a chromosome browser. |

**Documentary Bonus — Catholic Consanguinity Dispensations:** Whenever `pedigree-inbreeding` detects parents related within the **4th Catholic canonical degree** (3rd cousins or closer; pre-1917 Canon Law prohibited through 4th canonical degree, post-1917 through 3rd), it emits an automatic **Dispensation Alert** directing you to diocesan *Dispensa de Consanguinidad* / *Dispense de consanguinité* / *Processetti* files — which routinely preserve 3-to-4-generation ancestor diagrams proving parents and grandparents even when local parish books burned!

## 7. Mandatory Firewalls (Privacy, Trauma-Informed NPE & Anti-Myth)
- **Living-Match Privacy & Zero-Doxxing Firewall:** Never publish living matches' real names, usernames, kit IDs, or private tree details in public trees, forums, or shared reports.
- **Trauma-Informed NPE Contact Protocol:**
  1. **Screenshot and archive evidence privately first** — matches frequently hide or delete kits after unexpected contact.
  2. **Never cold-message living matches claiming parentage, adoption, or an NPE** without documentary corroboration and careful preparation.
  3. Open with neutral genealogy questions (shared county/surname) or involve a trained search angel / mediator for sensitive revelations.
- **Ethnicity Estimate Anti-Myth Firewall:** Commercial ethnicity percentages are statistical estimates against modern reference panels — **not genealogical proof**. They cannot identify a specific ancestor or reliably separate neighboring European populations (e.g., British vs. German vs. French).
- **Polygenic Score (PGS) & Population-Atlas Anti-Myth Firewall:** NEVER use population-level polygenic trait/IQ/educational-attainment atlases or cross-population PGS maps as genealogical evidence. They have the wrong unit of analysis (group averages ≠ family trees), suffer severe cross-population portability decay (LD, allele-frequency, and environmental confounding), and offer zero evidence of ancestry or kinship.
- **Indigenous Sovereignty & Tribal Enrollment Anti-Myth Firewall:** Commercial DNA tests (autosomal, Y-DNA, or mtDNA) **cannot** prove tribal membership or enroll anyone in a federally recognized Tribe or sovereign Indigenous nation. Citizenship and enrollment are governed solely by each nation's own laws, treaties, and documented historical rolls (e.g., Dawes Rolls, Baker Roll, BIA Indian Census Rolls).
