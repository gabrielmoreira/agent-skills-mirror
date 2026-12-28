---
name: oral-history-heirloom-and-photo-dating
description: >-
  Deterministic physical photo-dating, heirloom provenance auditing, and
  trauma-informed oral-history interviewing workflow for genealogists. Covers
  all 11 major heirloom photographic formats (1839–2000s: daguerreotype,
  ambrotype, tintype, CDV, cabinet card, RPPC, stereoview, cyanotype,
  Brownie snapshot, Kodachrome, Polaroid), US Civil War Sun-Picture Revenue Tax
  Stamps (Aug 1, 1864 – Aug 1, 1866), cabinet card mount styles, RPPC stamp
  boxes (AZO-4UP/2UP2DOWN/SQUARES, VELOX, KRUXO, CYKO, EKKO, ARTURA, DOPS,
  Undivided/Divided back), 32 historical fashion/hair/studio-prop dating
  milestones with overlap narrowing & anachronism detection, Family Bible
  imprint-year & >15-year batch-transcription provenance audits, living-elder
  3-column testimony triage, museum-grade physical preservation rules, and
  anti-myth firewalls.
---

# Oral History, Heirloom Provenance & Historical Photo Dating

## Overview
Family shoeboxes, attic trunks, Family Bibles, and living elders hold irreplaceable genealogical clues — yet **unverified family lore, misdated copy photos, and retrospective Bible transcriptions** routinely derail entire branches.

Use `scripts/photo_heirloom_cli.py` (100% Python 3.10+ stdlib-only, offline deterministic math, zero external dependencies) to:
1. **`date-photo-format`** — Date 11 heirloom photo formats (`1839–2000s`), lock **US Civil War Sun-Picture Revenue Tax Stamps** strictly to **August 1, 1864 – August 1, 1866**, narrow **Cabinet Card mount styles** (`1866–1925`) and **RPPC stamp boxes** (`AZO`, `VELOX`, `KRUXO`, `CYKO`, `EKKO`, `ARTURA`, `DOPS`, Undivided vs. Divided back), and calculate a `±3–5 yr` apparent-age birth-year search window (`CLUE_NEEDS_PRIMARY_VERIFICATION`).
2. **`fashion-date-clues`** — Intersect **32 historical fashion, hairstyle, and studio-prop milestones** (`1840–1965`) to produce the narrowest valid date window and flag impossible combinations (`ANACHRONISM_OR_COPY_PHOTO_SUSPECTED`).
3. **`bible-provenance-audit`** — Apply the **GPS Family Bible Provenance Rule**, flagging every entry predating the Bible's publication imprint year as `DERIVATIVE / SECONDARY` and detecting `BATCH_TRANSCRIPTION_DETECTED` when uniform handwriting spans `>15` years.
4. **`interview-kit`** — Generate trauma-informed **Living Elder Oral-History Interview Kits** across 8 domains (`general`, `immigration`, `military`, `holocaust-displacement`, `adoption-npe`, `african-american`, `indigenous`, `heirlooms`) with **3-Column Testimony Triage**, **Clue-to-Primary-Record Verification Mappers**, and **Archival Preservation Rules**.

---

## Dependencies
- `uv` (runs `scripts/photo_heirloom_cli.py`, Python 3.10+ stdlib-only, zero third-party packages)
- Pair with `evidence-citation-and-gps-proof-writer` (3×3 Mills evidence matrix & citations), `genealogy-gps-research`, and `interactive-family-tree-builder`

---

## Quick Start
```bash
# 1. List all 11 photo formats, mount styles & RPPC stamp boxes
uv run scripts/photo_heirloom_cli.py date-photo-format --format list

# 2. Civil War tax-stamped CDV with subject appearing ~25 years old
uv run scripts/photo_heirloom_cli.py date-photo-format \
  --format cdv --tax-stamp --apparent-age 25 \
  --output /tmp/photo_cdv_tax.json

# 3. RPPC with Kodak AZO 4-triangles-UP stamp box
uv run scripts/photo_heirloom_cli.py date-photo-format \
  --format rppc --stamp-box AZO-4UP \
  --output /tmp/photo_rppc_azo.json

# 4. Cabinet card on dark maroon/black embossed mount
uv run scripts/photo_heirloom_cli.py date-photo-format \
  --format cabinet-card --mount-style dark-maroon-black

# 5. Narrow date from multiple fashion clues (1893-1897 overlap) & test anachronism detection
uv run scripts/photo_heirloom_cli.py fashion-date-clues \
  --clues leg-of-mutton-sleeves,high-boned-collar
uv run scripts/photo_heirloom_cli.py fashion-date-clues \
  --clues hoop-crinoline,flapper-cloche-bob

# 6. Audit an 1882 Family Bible with entries spanning 1848-1912 in one handwriting
uv run scripts/photo_heirloom_cli.py bible-provenance-audit \
  --imprint-year 1882 --earliest-event 1848 --latest-event 1912 --same-handwriting \
  --output /tmp/bible_audit.json

# 7. Generate trauma-informed interview kits
uv run scripts/photo_heirloom_cli.py interview-kit --focus immigration
uv run scripts/photo_heirloom_cli.py interview-kit --focus heirlooms
```

---

## 1. Visual & Physical Photo-Dating Field Guide

### A. Quick Format Triage (1839–2000s)

| Format | Span (Peak) | Physical Diagnostics | Key Dating Traps |
| --- | --- | --- | --- |
| **Daguerreotype** | `1839–1860` (`1840–1856`) | Mirror-like silvered copper plate in hinged case; flips positive/negative by angle; **laterally reversed** | **NEVER wipe or polish!** No negative exists. |
| **Ambrotype** | `1854–1866` (`1855–1862`) | Wet-collodion glass negative over black varnish/velvet in hinged case; **no mirror glare** | Flaking black backing shows clear glass spots; subject to 1864–66 tax if sold then. |
| **Tintype** | `1856–1935` (`1860–1885`) | Lacquered thin iron sheet (**mildly magnetic** — test near protective sleeve only!); darker grey highlights | Carnival/beach tintypes continued into the 1930s — check clothes, not just metal! |
| **Carte de Visite (CDV)** | `1859–1905` (`1860–1875`) | Paper albumen print on `~2.5" × 4"` thin card | 1860–66 square corners; 1870s+ rounded corners & ornate backmarks. |
| **Cabinet Card** | `1866–1925` (`1870–1900`) | Print on `~4.25" × 6.5"` heavy cardstock mount | Debuted late summer 1866 (post-tax repeal); mount style narrows sharply. |
| **RPPC** | `1901–1955` (`1905–1930`) | True silver-gelatin photo on `3.5" × 5.5"` postcard stock (no halftone printing dots under 10× loupe) | **Divided back** began **March 1, 1907** in US (`1902` UK, `1903` Canada). |
| **Stereoview** | `1851–1935` (`1858–1915`) | Twin side-by-side images on `~3.5" × 7"` card | Flat yellow/orange (`1858–1885`) vs. curved grey/buff mounts (`1890–1930s`). |
| **Cyanotype** | `1842–1930` (`1885–1915`) | Vivid Prussian-blue matte print | **NEVER store in buffered alkaline folders** (alkali bleaches Prussian blue). |
| **Brownie Snapshot** | `1900–1965` (`1900–1955`) | Amateur roll-film silver-gelatin prints (`1888–95` circular Kodak No. 1) | Smooth white borders (`1915–29`) vs. scalloped/deckle borders (`1930s–50s`). |
| **Kodachrome** | `1935–2009` (`1938–1985`) | Rich color reversal 35mm slides (`2"×2"` cardboard/plastic mounts) & prints | Cardboard slide mounts carry embossed Kodak processing month/year codes. |
| **Polaroid** | `1948–2008` (`1950–1995`) | Sepia/B&W peel-apart (`1948–63`), Polacolor (`1963–72`), SX-70/600 chin (`1972–2008`) | Never cut borders (caustic developer pods). |

### B. Precision Dating Accelerators

1. **US Civil War Sun-Picture Revenue Tax Stamp (`Aug 1, 1864 – Aug 1, 1866`):**
   - Enacted under the Internal Revenue Act of June 30, 1864 (effective **August 1, 1864**) and repealed effective **August 1, 1866**.
   - Any authentic canceled US revenue stamp (`1¢–5¢` *Proprietary*, *Playing Cards*, *Express*, etc.) on the reverse of a **CDV, tintype, ambrotype, or stereoview** locks the sale/sitting window to **1864–1866**!
2. **Cabinet Card Mount Styles:**
   - `thin-square` (`1866–1879`): thin cream/white card, 90° square corners, minimal border lines.
   - `thick-beveled-gold` (`1880–1895`): heavy multi-ply colored/cream card with 45° gold/silver beveled edge.
   - `dark-maroon-black` (`1890–1906`): deep green, charcoal-black, chocolate, or maroon embossed mounts.
   - `embossed-folder` (`1900–1925`): slip-in studio paper folio with window mat & tissue guard.
3. **RPPC Stamp Boxes (Reverse Upper-Right Corner):**
   - `UNDIVIDED-BACK`: `1901–1907` (strictly pre-March 1, 1907 in the US)
   - `DIVIDED-BACK`: `1907–1955` (post-March 1, 1907 in the US)
   - `AZO-4UP`: `1904–1918` (4 corner triangles pointing **UP**)
   - `AZO-2UP2DOWN`: `1918–1930` (2 triangles **UP**, 2 triangles **DOWN**)
   - `AZO-SQUARES`: `1926–1949` (4 corner **squares**)
   - `VELOX`: `1907–1940` | `KRUXO`: `1907–1930` | `CYKO`: `1904–1925` | `ARTURA`: `1908–1924` | `EKKO`: `1920–1940` | `DOPS`: `1925–1942`
4. **Photographer City-Directory Cross-Dating (1–3 Year Precision!):**
   - Always transcribe the **exact studio name, partnership (`Smith & Jones` vs. `Smith Bros.`), and street address** printed on the card front/back.
   - Search local **City Directories** (Internet Archive, Library of Congress, state libraries) and historic newspapers for that studio name & street number — studio partnerships dissolved and moved every few years, frequently narrowing a portrait to **1–3 exact years**!

### C. High-Precision Fashion, Hair & Prop Milestones (`1840–1965`)
- **Sharpest 4–7 Year Fashion Locks:**
  - `sloping-pagoda-sleeves` (`1850–1864`) + `hoop-crinoline` (`1856–1868`)
  - `bustle-early` (`1869–1876`) vs. `natural-form-sheath` (`1877–1882`) vs. `bustle-late` (`1883–1889`)
  - `leg-of-mutton-sleeves` (`1893–1897`) — tightest 5-year Victorian lock!
  - `pigeon-breast-blouse` (`1900–1908`) + `gibson-girl-pompadour` (`1895–1910`)
  - `hobble-skirt` (`1910–1914`)
  - `flapper-cloche-bob` (`1922–1929`) + `dropped-waist` (`1920–1929`)
  - `victory-rolls` (`1940–1946`) + `padded-shoulders` (`1938–1949`)
  - `new-look-cinched-waist` (`1947–1957`) -> `beehive-bouffant` (`1958–1965`)
- **Critical Caution:** Rural, elderly, or working-class subjects sometimes wore garments 5–10 years past urban fashion peaks, and **young boys under ~4–6 regularly wore white dresses before "breeching" (`1840–1915`)**. When dress and hairstyle disagree, **hairstyle, men's collars, and photo format/mount almost always reveal the true sitting date** — unless the image is a **copy photo** of an older portrait!

---

## 2. GPS Family Bible & Heirloom Provenance Audit

Under the Genealogical Proof Standard (GPS):
1. **Check BOTH Title Pages & Copyright Dates:** Inspect the Old Testament title page, New Testament title page, and printer's colophon. Publishers routinely reprinted earlier stereotype editions years later — use the **latest publication/imprint year** found.
2. **Pre-Imprint Rule:** Any birth, marriage, or death entry dated **BEFORE** the Bible's imprint year **CANNOT be a contemporary primary record**. Classify it strictly as **`DERIVATIVE / SECONDARY`** (copied from memory, oral history, or an earlier lost record) and verify independently in civil, parish, or census records.
3. **Batch-Transcription Rule (`>15` Years, Same Handwriting):** Even if entries are dated **ON OR AFTER** the imprint year, uniform handwriting and identical ink spanning `>15` years triggers **`BATCH_TRANSCRIPTION_DETECTED`** — proving the scribe copied all earlier entries in a single sitting **at or after the latest entry date**.
4. **Preserve Custodial Chain & Loose Enclosures:** Photograph tucked-in funeral cards, newspaper obituaries, pressed flowers, and locks of hair *in place* before gentle archival sleeving, and record every known custodian from original owner to present.

---

## 3. Trauma-Informed Oral History & 3-Column Testimony Triage

### The 3-Column Testimony Triage
Never dump a relative's story straight into a family tree. Sort every recorded statement into:

| Column | Definition | GPS Handling |
| --- | --- | --- |
| **1. Direct Eyewitness** | *"I saw / lived / attended / signed this myself"* | Highest oral reliability for places, relationships, and lived events; verify exact dates/ages in records. |
| **2. Heard From Named Relative** | *"My Aunt Clara told me in 1972 that..."* | Log named informant, date heard, and informant's proximity; tag `CLUE_NEEDS_PRIMARY_VERIFICATION`. |
| **3. Family Lore / Guess** | *"People always said we were descended from..."* | Log strictly as an untested hypothesis — **never** cite as genealogical proof. |

### Trauma-Informed Interviewing Safeguards
- Obtain explicit informed consent for audio/video recording, transcription, sharing, or archival restriction.
- Avoid leading yes/no questions (*"Didn't Grandpa come from Prussia?"*) — use open-ended sensory, geographic, and daily-life prompts (*"What languages, songs, or foods do you remember in his house?"*).
- Respect trauma boundaries strictly (especially for Holocaust/displacement survivors, veterans, Indigenous boarding-school survivors, and adoption/NPE interviewees): never push past grief or ask graphic questions about violence.
- Record **phonetic pronunciations** of foreign surnames and villages on audio — never rely solely on English phonetic spelling.

---

## 4. Physical Heirloom Preservation & Digitization Rules

- **NEVER use ballpoint pen, gel pen, or Sharpie/felt-tip markers** on the back of photographs (pressure dents emulsion; ink bleeds through). Write lightly along the **outer margin** with a **soft `#2B` / archival graphite pencil** on a hard smooth surface, or label acid-free enclosures instead.
- **NEVER use Scotch/cellophane tape, rubber bands, metal paperclips, glue, PVC vinyl sleeves, or "magnetic" peel-and-stick photo albums.**
- **Digitize at 600+ DPI (`1200+` DPI for CDVs, tintypes, negatives)** as uncompressed **TIFF or lossless PNG**, scanning **BOTH front AND back** (studio imprints, RPPC stamp boxes, tax stamps, finisher dates, and handwritten captions).
- Store in **inert polyester (Mylar/Melinex Type D), polypropylene, or acid-free/lignin-free boxes** in a cool, dark, dry interior room — **never attics or damp basements** (and keep **cyanotypes** out of alkaline-buffered folders).

---

## 5. Anti-Myth Firewalls (Classic Heirloom & Oral-History Traps)

1. **"Three Brothers Came Over" / "Two Brothers Changed the Spelling":** Nearly universal oral-history trope explaining disconnected surname branches or spelling drift; require passenger manifests, naturalization petitions, and probate records before linking siblings.
2. **"Cherokee / Indian Princess Grandmother":** One of the most common North American family myths (often masking mixed-race African/European ancestry, Melungeon heritage, or frontier proximity). Verify strictly through BIA Indian Census Rolls (`1885–1940`), Dawes/Guion Miller/Baker rolls, and Tribal Nation records — never commercial DNA ethnicity estimates.
3. **"Our Family Coat of Arms" on a Bought Plaque/Ring:** Coats of arms belong to **specific individuals and their documented direct-line heirs** under heraldic law (College of Arms / Lyon Court), NEVER to everyone sharing a surname.
4. **Copy-Photo & Crayon-Enlargement Anachronisms:** Many Victorian "originals" in ornate `1900–1920` oval frames are **solar enlargements / crayon portraits** drawn over an earlier `1860s` CDV or tintype, and many `1870s` portraits sitting in `1920s` folders are **studio copy prints**. Always check whether format, mount, clothing, and hairstyle agree before assigning a date!
5. **Apparent-Age Certainty Trap:** Guessing *"she looks 30, so she was born in 1865"* ignores `±3–5+` years of aging variance from hardship, illness, hair styling, and studio retouching. Always pad apparent-age birth ranges by `±5` years and tag **`CLUE_NEEDS_PRIMARY_VERIFICATION`**.
