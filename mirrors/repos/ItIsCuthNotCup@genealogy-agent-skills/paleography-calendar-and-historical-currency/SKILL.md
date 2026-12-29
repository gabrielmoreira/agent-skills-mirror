---
name: paleography-calendar-and-historical-currency
description: >-
  Deterministic paleography, historical calendar conversion, archaic term
  decoding, birth-window triangulation, pre-decimal currency arithmetic, and
  batched/blind historical handwriting recognition (HTR) for genealogical
  records. Converts exact proleptic Julian/Gregorian dates with Lady Day
  double-dating (e.g. 1731/32), Quaker ordinal months, French Republican
  (An I–An XIV), Hebrew (Dershowitz-Reingold), and moveable Christian feast
  days (incl. 1700–1775 German Protestant Easter quirk); decodes 166 archaic
  causes of death, historic trades, kinship/legal traps, parish Latin, and
  7ber–Xber Old Style months; triangulates US/UK census birth windows; builds
  deduplicated Batch API HTR JSONL manifests (batch-htr-manifest); and strips
  PNG/JPEG metadata into anonymized copies (blind-htr-prep) for cross-provider
  blind handwriting review under strict Zero-GenAI scan cleanup rules.
---

# Paleography, Historical Calendars & Historical Currency

## Overview
Primary genealogical manuscripts fail most often on **script misreadings, silent calendar shifts, archaic vocabulary, and deceptive kinship/currency conventions**. Use `scripts/paleography_dates_cli.py` (100% Python 3.10+ stdlib-only, offline deterministic math) to:
1. Convert dates bidirectionally across **Julian (Old Style)**, **Gregorian (New Style)**, **Quaker**, **French Republican (`An I–An XIV`)**, and **Hebrew** calendars (`convert-calendar`).
2. Decode **166 archaic causes of death, historic occupations, kinship/legal traps, parish Latin abbreviations, and Old Style months (`7ber–Xber`)** (`decode-archaic-term`).
3. Compute exact **`[earliest_birth, latest_birth]`** intervals across US (`1790–1950`) & UK (`1841–1921`) censuses and vital records, applying the **UK 1841 age-rounding rule** (`+0..+4` years) and flagging **outlier records** (`est-birth-window`).
4. Perform exact pre-decimal **British `£/s/d`/farthing/guinea/mark arithmetic** with order-of-magnitude era laborer-wage & probate-tier context (`currency-convert`).

## Dependencies
- `uv` (to run `scripts/paleography_dates_cli.py`, Python 3.10+ stdlib-only, zero external dependencies)
- Pair with `genealogy-gps-research` (proof standards & conflict resolution)
- Pair with `uk-england-wales-scotland-genealogy`, `german-austrian-swiss-dach-genealogy`, `french-belgian-francophone-genealogy`, and `jewish-holocaust-and-diaspora-genealogy`

## Quick Start
```bash
# 1. George Washington's birthday: Julian Lady Day double-date -> Gregorian
uv run scripts/paleography_dates_cli.py convert-calendar \
  --from julian --date "1731/32-02-11" --jurisdiction england \
  --output /tmp/cal_washington.json

# 2. Quaker Old Style date (11th mo = January pre-1752)
uv run scripts/paleography_dates_cli.py convert-calendar \
  --from quaker --date "15th 11th mo 1742" \
  --output /tmp/cal_quaker.json

# 3. French Republican date (An I - An XIV)
uv run scripts/paleography_dates_cli.py convert-calendar \
  --from republican --date "9 Thermidor An II" \
  --output /tmp/cal_rep.json

# 4. Hebrew <-> Gregorian conversion & full Hebrew year civil span
uv run scripts/paleography_dates_cli.py convert-calendar \
  --from hebrew --date "5 Iyar 5708" \
  --output /tmp/cal_hebrew.json
uv run scripts/paleography_dates_cli.py convert-calendar \
  --hebrew-year 5665 --output /tmp/cal_hebrew_5665.json

# 5. Decode archaic medical, trade, kinship, Latin, or legal terms
uv run scripts/paleography_dates_cli.py decode-archaic-term \
  --term "Cordwainer" --output /tmp/term_cordwainer.json
uv run scripts/paleography_dates_cli.py decode-archaic-term \
  --category death --limit 50 --output /tmp/terms_death.json

# 6. Triangulate birth window (with UK 1841 age rounding + outlier flagging)
uv run scripts/paleography_dates_cli.py est-birth-window \
  --event "1841-06-06:uk_census_1841:age=25" \
  --event "1851-03-30:uk_census_1851:age=38" \
  --event "1880-06-01:us_census_1880:age=60" \
  --output /tmp/birth_window.json

# 7. Pre-decimal £/s/d arithmetic + historical probate/wage context
uv run scripts/paleography_dates_cli.py currency-convert \
  --amount "£45 12s 6d" --year 1820 --region uk \
  --output /tmp/currency_1820.json
```

---

## Paleography Field Guide

### 1. English Secretary Hand (c. 1500–1700)
Used in Tudor/Stuart parish registers, PCC/local wills, manorial court rolls, and early American colonial deeds:
- **Reversed / Greek `e` (`θ`-like / backwards loop):** Easily misread as `o` or `a`. Always test `e` in vowel positions (`John` vs `Joane` / `Jone`).
- **`c`, `r`, `t` confusion:** Minuscule `c` has a squared-off top bar that resembles modern `r`; Secretary `r` often looks like a forked `v` or `2`-shape; `t` is short with a cross-stroke often only to the right.
- **`h` descender loop:** Descends sharply *below* the baseline with an open loop returning upward—resembles a modern cursive `z` or `g` (`Johannis`, `Thomas`).
- **`k` vs `b` vs `l`:** Tall ascender with a mid-body loop or hook; `k` closes like a small `r` tucked onto an `l` stem.
- **Minim strokes (`m`, `n`, `u`, `i`, `v`, `w`):** Consecutive vertical downstrokes without clear dots (`i` frequently undotted!) turn `im`, `mi`, `nu`, `un`, `uv` into a picket fence. Count minims carefully (`William` = 7 minims between `W` and `a`!).
- **Terminal `-es` / `-is` / `-us` flourishes:** A sweeping backward loop from the bottom right of the last letter stands for `-es` or `-is` (`payes`, `parishes`, `Johannis`), while an elevated `9`-shaped hook (`ꝰ`) stands for `-us` (`filius`, `obiit`).
- **Initial Capitals `C` vs `L` vs `S` vs `T`:** Secretary capital `C` has a vertical crossbar inside a crescent (looks like `G` or `E`); capital `T` resembles `C` or `J`. Compare against known month names (`September`, `October`, `Tuesday`) on the same page!

### 2. American 19th-Century Cursive (Round Hand / Spencerian)
Common in US federal censuses (1850–1940), county probate packets, Civil War pensions, and ship manifests:
- **Capital `I` vs `J` vs `T`:** Spencerian `I` begins with an upward left sweep like `J`; `J` descends below the baseline while `I` normally sits on/above it, but clerks blurred them constantly (`Isaac` vs `Jacob`, `Indiana` vs `Jamaica`).
- **Capital `L` vs `S`:** Both start with an oval/loop at the baseline; `S` narrows sharply at the top while `L` has a flat lower loop. Check town/state headers (`St. Louis`, `Lancaster`).
- **Capital `F` vs `T`:** Often identical except for a tiny center tick on `F` (`Francis` vs `Thomas`).
- **`Cl` vs `D`:** Tightly ligatured `Cl` in `Clark` or `Clara` frequently gets OCR'd/indexed as `Dark` or `Dora`.
- **Standard Given-Name Abbreviations:**
  - `Chas.` = Charles | `Geo.` = George | `Wm.` = William | `Jno.` = John (never "Jonathan" automatically!)
  - `Thos.` = Thomas | `Jas.` = James | `Jos.` = Joseph | `Robt.` = Robert
  - `Danl.` / `Dan'l` = Daniel | `Saml.` = Samuel | `Nathl.` = Nathaniel | `Benj.` = Benjamin
  - `Eliz.` / `Eliza.` = Elizabeth | `Margt.` = Margaret | `Cath.` = Catherine

### 3. German Kurrentschrift & Sütterlin Pointers
Used across Germany, Austria, Switzerland, Alsace, Bohemia, Pomerania, Silesia, and German-American church books until 1941:
- **Angular *Spitzschrift*:** Letters are built from sharp sawtooth strokes rather than ovals.
- **`e` vs `n` vs `u`:**
  - `e` = two tight parallel vertical strokes joined at the top (looks like `11`).
  - `n` = two downstrokes joined at the top like a zigzag; `u` has the exact same base shape as `n` **PLUS a curved bowl/crescent (*u-Bogen*) floating above it**!
- **`r` vs `v` vs `w`:** `r` sits narrowly with a lower hook and upward shoulder; `v` closes into a loop.
- **`d`:** Top ascender loops backward to the left like a Greek delta (`δ`).
- **`h`:** Stretches both **above AND below** the baseline (like a lowercase `f` in English cursive!).
- **`s` / `ſ` / `ß`:** Tall long-s (`ſ`) at the start/middle of syllables; round final `s` at word/syllable ends; `ß` = `ss`/`sz`.
- **Capital `A` vs `U`, `B` vs `L`, `C` vs `G` vs `St`:** Check known parish boilerplate (*Geboren*, *Getauft*, *Gestorben*, *Sohn*, *Tochter*) on the same page.
- **Bilingual Script Switching (*Antiqua* inside Kurrent):** Scribes routinely switched from Kurrent into **Latin cursive (*Antiqua*)** for Latin words (`uxor`, `obiit`), French/Polish surnames, or given names—if one word suddenly looks "normal" mid-sentence, treat it as Latin script, not Kurrent!

### 4. Critical Typographic & Scribal Traps
1. **Long-s (`ſ` vs `f`):**
   - Long-s (`ſ`) has **no full horizontal crossbar**—at most a small tick protruding **only to the left** (never through the right side like `f`).
   - Ligatures: `ſſ` = `ss`, `ſs` = `ss/ß`, `ſi` = `si`, `ſt` = `st`.
   - Examples: `Maſſachuſetts` = **Massachusetts**, `Chriſtian` = **Christian**, `Conſumption` = **Consumption** (never `Confumption`), `Diſmiſſed` = **Dismissed**.
2. **Thorn (`þ` rendered as `ye` = `the`):**
   - Early English printers lacked a movable-type glyph for Old/Middle English **thorn (`þ`, "th")** and substituted the visually similar **`y`**.
   - `ye` = **the** (pronounced *"the"*, NEVER *"yee"*!)
   - `yt` = **that** | `ym` = **them** | `yn` = **then** | `yr` = **their** | `yu` = **thou**
3. **Double lowercase `ff` = Capital `F`:**
   - In English/Colonial Secretary & Chancery hands, a capital `F` was written as doubled `ff`: `ffrancis` = **Francis**, `ffoster` = **Foster**, `ffrench` = **French**, `ffolliott` = **Ffolliott**, `ffebruary` = **February**.
4. **Scribal `z` Abbreviation (`viz.`):**
   - In `viz.` (*videlicet* = "namely") and Scottish/Northern names like `Menzies` or `Dalziel`, `z` represents either the medieval *-et* flourish or Middle Scots *yogh* (`ȝ`).

---

## Historical Calendars Reference

### Gregorian Adoption & New Year (`Jan 1` vs. `Lady Day`)
| Jurisdiction | Jan 1 New Year Adopted | Last Julian Date (OS) | First Gregorian Date (NS) | Days Skipped | Key Trap |
|---|---|---|---|---|---|
| **Catholic Europe** (Italy, Spain, Portugal, Poland-Lithuania; France Dec 1582) | Generally 16th c. | `1582-10-04` (Thu) | `1582-10-15` (Fri) | 10 | France switched `9 Dec -> 20 Dec 1582`; some Italian/German cities kept Christmas/Annunciation styles |
| **Protestant Germany, Denmark-Norway** | Generally 16th c. | `1700-02-18` | `1700-03-01` | 10 (in 1700) | 1700 was a Julian leap year, so skipping Feb 19–28 OS jumped directly into +11 offset (`1 Mar NS`) |
| **Scotland** | **1600-01-01** | `1752-09-02` (Wed) | `1752-09-14` (Thu) | 11 | **1600–1752 Jan–Mar dates do NOT add +1 year** (unlike England), though still Julian day count! |
| **England, Wales, Ireland & American Colonies** | **1752-01-01** | `1752-09-02` (Wed) | `1752-09-14` (Thu) | 11 | Pre-1752 New Year = **25 March (Lady Day)** -> `11 Feb 1731/32` OS = `22 Feb 1732` NS; **1751 had NO Jan 1–Mar 24** |
| **Sweden & Finland** | 16th c. | `1753-02-17` | `1753-03-01` | 11 | **Swedish Calendar (1700–1712):** Skipped leap day 1700, kept 1704 & 1708, reverted via **Feb 30, 1712** (`= 11 Mar 1712 NS`) |
| **Russia** | `1700-01-01` | `1918-01-31` | `1918-02-14` | 13 | Pre-1700 used Byzantine *Anno Mundi* starting 1 Sept (`AM - 5508 / 5509`) |
| **Greece** | 1 Jan | `1923-02-15` | `1923-03-01` | 13 | Last European country to adopt Gregorian civil calendar |

### Specialized Calendars
- **Quaker Calendar (`--from quaker`):**
  - Friends replaced pagan month names with ordinals (`1st mo`–`12th mo`, `First Day`–`Seventh Day`).
  - **Pre-1752:** `1st mo` = **March**, `2nd mo` = April, ..., `10th mo` = December, **`11th mo` = January**, **`12th mo` = February** (with the legal year advancing on Lady Day / March 25, though March 1–24 usage varies by clerk).
  - **1751 Short Year:** Quaker `1751` ran only from `1st mo` (March) to `10th mo` (December).
  - **1752+:** `1st mo` = **January** (Jan 1–Sep 2, 1752 still used Julian day numbers; Sep 3–13 skipped; Sep 14, 1752+ is Gregorian).
- **French Republican Calendar (`--from republican`):**
  - Used `22 Sep 1792` (`1 Vendémiaire An I`) through `31 Dec 1805` (`10 Nivôse An XIV`).
  - Twelve 30-day months + 5 *Jours Complémentaires* (6 in astronomical equinox leap years **An III, An VII, An XI**).
- **Hebrew Calendar (`--from hebrew` / `--hebrew-year`):**
  - Exact Dershowitz-Reingold arithmetic (Metonic 19-year leap cycle adding **Adar I + Adar II** in years 3, 6, 8, 11, 14, 17, 19 mod 19, plus *Molad* postponement rules).
  - **Sunset Rule:** Hebrew dates begin at **sundown the evening before** the corresponding civil Gregorian date.
  - Numeric `YYYY-MM-DD` input uses traditional Nisan=1 (`1=Nisan, 2=Iyar, ..., 7=Tishrei, ..., 12=Adar/Adar I, 13=Adar II`).

---

## Latin Parish Phrasing & Old Style Months (`7ber–Xber`)

### Standard Parish Register Boilerplate
- **Baptism:** *"Ego [Pastor] baptizavi [Infantem] filium/filiam legitimam [Patris] et [Matris] conjugum; patrini fuerunt [Godfather] et [Godmother]."* (Note `natus` = born vs. `baptizatus` = baptized; `patrini`/`susceptores` are overwhelmingly close kin.)
- **Marriage:** *"Matrimonio juncti sunt [Groom] filius quondam [Deceased Father] et [Bride] vidua/virgo filia [Father]; testes fuerunt [Witnesses]."* (`quondam` proves the parent was already dead!)
- **Burial:** *"Obiit [Death Date] et sepultus/sepulta est [Burial Date] [Name], uxor/relictus [Spouse], aetatis suae [Age]."*
- **Old Style Month Firewall (`7ber–Xber`):** Because Latin *Septem* = 7, *Octo* = 8, *Novem* = 9, *Decem* = 10 (counting from March):
  - **`7ber` / `7bris` = September** (NEVER July!)
  - **`8ber` / `8bris` = October** (NEVER August!)
  - **`9ber` / `9bris` = November** (NEVER September!)
  - **`Xber` / `10ber` / `Xbris` = December** (NEVER October!)

### Top Kinship & Legal Traps
- **Cousin** (16th–18th c.) = any collateral relative (frequently **niece or nephew**).
- **Son/Daughter/Brother/Father-in-law** (pre-1850) = very often **step-relative**!
- **Jr. / Sr.** = younger vs. older namesake in the same town (NOT necessarily father and son).
- **Nephew / Niece** (pre-1700, Latin *nepos/neptis*) = often **grandson / granddaughter**.
- **Mrs.** (17th–early 18th c.) = *Mistress*, a social rank honorific used even by **unmarried** gentlewomen.
- **Infant** = any legal **minor under age 21** (not necessarily a baby).
- **`et al.` / `et ux.`** = deed-index shortcuts hiding co-heirs' and wives' names inside the full deed text.

---

## Pre-Decimal Currency & Probate `£/s/d` Interpretation
- **Exact Conversions:** `£1` (pound / *libra*) = `20s` (shillings / *solidi*) = `240d` (pence / *denarii*) = `960` farthings (`f`).
  - **Guinea** = `21s` (`£1 1s 0d` = `252d`) | **Mark (English)** = `13s 4d` (`160d`) | **Crown** = `5s` | **Half-crown** = `2s 6d` | **Florin** = `2s` | **Groat** = `4d`.
  - **Shorthand:** `12/6` = `12s 6d`; `12/-` = `12s 0d`; `£45.12.6` = `£45 12s 6d`.
- **Historical Context Discipline:** Never quote naive single-number "today's dollars/pounds" CPI conversions for 17th–19th century probates—relative prices of land, labor, grain, and manufactured goods diverged enormously. Compare probate sums against **era daily laborer wages** and **work-year equivalents** (`currency-convert --year YYYY`), which directly tell you whether an ancestor left a pauper's chattels, a modest artisan/smallholder household, or substantial yeoman/gentry wealth.

## Moveable Christian Feast-Day Calculator & Open Historical HTR Stack

### 1. Deterministic Moveable Christian Feast-Day Calculator (`feast-day`)
Pre-1800 parish registers frequently date baptisms, marriages, and burials by liturgical feast days (*"Dominica 14. post Trinitatis"*, *"Quasimodogeniti"*, *"Троица"*, *"Radonitsa"*) instead of numeric calendar days. `feast-day` computes exact Gregorian Catholic/Protestant Easter, Julian Orthodox Easter (with Gregorian conversion), **AND the 1700–1775 German Protestant *Verbesserter Kalender* astronomical Easter quirk** (where German Protestant parishes celebrated Easter **one full week earlier than Catholic parishes in 1724 and 1744**!), plus Lent/Advent *tempus clausum* marriage-ban windows:
```bash
uv run scripts/paleography_dates_cli.py feast-day --year 1744 --trinity-sunday 14 --output /tmp/feast_1744.json
uv run scripts/paleography_dates_cli.py feast-day --year 1885 --church julian-orthodox --output /tmp/feast_1885.json
```

### 2. Live Open HTR Ground-Truth Catalog (`htr-catalog`) & Modern Historical OCR/HTR Stack
Queries the live **HTR-United** catalog (`https://raw.githubusercontent.com/HTR-United/htr-united/master/catalog.json`, 138 CC-licensed historical handwriting ground-truth datasets) by ISO 639-3 language or keyword:
```bash
uv run scripts/paleography_dates_cli.py htr-catalog --language fra --query "parish" --limit 10 --output /tmp/htr_fra.json
```
**Recommended Open Historical HTR Toolchain (`DOCUMENTED`):**
- **Stanford CHURRO (`https://github.com/stanford-oval/Churro`, EMNLP 2025):** 3B open-weight VLM specialized for historical OCR/HTR trained on `Churro-DS` (99,491 pages across 46 historical language clusters).
- **Kraken + eScriptorium (`https://kraken.re/`):** Open-source HTR engine with best-in-class handling of RTL scripts (Hebrew, Arabic, Syriac), heavy diacritics, Kurrentschrift, and IIIF PAGE/ALTO XML export.
- **PARESv3 French Historical Parish HTR (`https://zenodo.org/records/15719530`, CC-BY-4.0):** Open ground-truth corpus for French parish registers.

### 3. Batched VLM Handwriting Transcription Manifests (`batch-htr-manifest`)
Running vision models synchronously one page at a time is expensive and invites free-form hallucination on faded cursive. `batch-htr-manifest` prepares **deduplicated, magic-byte-verified Batch API `.jsonl` manifests** (~50% lower cost via Anthropic Message Batches, OpenAI Batch API / local vLLM-MLX `Qwen3-VL`, or Gemini Batch Mode) with a strict GPS diplomatic-transcription schema:
```bash
# Build a ready-to-submit Anthropic Batch JSONL from downloaded Missouri/Georgia certificates & scans
uv run scripts/paleography_dates_cli.py batch-htr-manifest \
  --dir /tmp/downloaded_certs --doc-type vital-cert \
  --format anthropic-batch --jsonl-out /tmp/vital_batch.jsonl --output /tmp/vital_batch_summary.json

# Generate a synthetic demo manifest for parish acts (actes originaux) or local OpenAI-compatible VLMs
uv run scripts/paleography_dates_cli.py batch-htr-manifest \
  --demo --doc-type parish-act --format openai-batch --model "Qwen3-VL-235B"
```
**Built-In Guardrails:**
- **Magic-Byte Firewall:** Rejects HTML 403/login error pages silently saved with `.jpg`/`.pdf` extensions and skips 0-byte files before spending a single batch token.
- **SHA-256 Deduplication:** Never bills twice for duplicate downloaded frames.
- **Zero-Hallucination Diplomatic Prompt:** Forces every VLM response into structured JSON separating `verbatim_diplomatic_transcription` (marking illegible ink `[illegible]` or `[?best_guess?]`), `uncertain_tokens`, tailored `structured_fields` (`vital-cert`, `parish-act`, `census`, `newspaper`, `probate`, `military`), `paleographic_notes` (marginalia, signatures vs. `X` marks), and `evidence_evaluation` (Primary vs. Secondary fields). **Always treat VLM output as a derivative draft and spot-check uncertain tokens directly on the scan!**

### 4. Cross-Provider Blind Handwriting Review (`blind-htr-prep`) & Non-Destructive Zero-GenAI Scan Cleanup Rules
Even top vision models suffer **confirmation bias** if an archival filename (`anselmo_dileo_1881_nocara.jpg`), EXIF/XMP/tEXt comment, or prompt reveals the expected surname or date. Before treating a difficult handwritten surname, age, or date as resolved, prepare an anonymized blind copy and run a **cold second read on an independent VLM provider or unprimed session**:
```bash
# Run deterministic self-test proving PNG tEXt & JPEG APP1/COM spoilers are stripped cleanly
uv run scripts/paleography_dates_cli.py blind-htr-prep --demo

# Strip metadata & write neutral blind_001_<hash>.jpg copies without ever touching originals
uv run scripts/paleography_dates_cli.py blind-htr-prep \
  --dir /tmp/downloaded_certs --out-dir /tmp/blind_review \
  --output /tmp/blind_chain_of_custody.json
```
**How `blind-htr-prep` Protects Epistemic Integrity (100% Pure Stdlib, Zero Pillow Required):**
1. **Binary PNG & JPEG Metadata Stripping:** Removes all PNG `tEXt`/`iTXt`/`zTXt`/`eXIf`/`tIME`/`iCCP` ancillary chunks (keeping critical pixel/color chunks untouched) and all JPEG `APP1`–`APP13`, `APP15`, and `COM` comment segments (preserving `APP0` JFIF, `APP14` Adobe color transform, quantization/Huffman tables, and entropy scan bytes untouched).
2. **Neutral Filenames + Immutable Chain of Custody:** Never modifies original scans; writes `blind_001_<sha256[:8]>.<ext>` into `--out-dir` and records `(original_path, original_sha256, blind_path, blind_sha256, bytes_stripped, segments_removed)`.
3. **Zero-Hint Cross-Provider Diff Protocol:** Submit the `blind_*` copy to a **second independent VLM provider** using the generated zero-hint prompt (ZERO hypothesized surname, date, town, or Pass-1 reading), then diff character-by-character against Pass 1. Any disagreement stays flagged **`D · Unresolved`** until corroborated!
4. **Non-Destructive Zero-GenAI Scan Cleanup Rule:**
   - **Allowed (Deterministic Optics Only):** Non-destructive crop, deskew, lossless rotation, grayscale conversion, and gentle histogram/contrast stretching on a working copy (never overwriting the original SHA-256 scan).
   - **Strictly Forbidden on Handwriting, Numerals, Dates, or Printed Text:** **NEVER** run generative AI upscalers, neural super-resolution, diffusion enhancers, or inpainting on archival text — neural enhancers hallucinate plausible-looking wrong digits (`3` vs `8`, `1` vs `7`), invented cursive loops, and phantom diacritics!
