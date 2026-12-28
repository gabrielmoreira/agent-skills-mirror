---
name: italian-state-archives-genealogy
description: >-
  Queries live open Southern Italian State Archive databases (Salerno Liste di
  Leva, Cosenza PosterCosenza, Messina Distretto Militare PDFs), performs
  Cognomix multi-surname commune micro-geolocation (onomastic triangulation) to
  pinpoint an immigrant couple's ancestral village when US records only say
  "Italy", and guides ItalianParishRecords.org Drive-folder extraction,
  pre-1861 regional language/dialect orthography (Neapolitan, Sicilian,
  Calabrian), and historical comune boundary/name changes.
---

# Southern Italian State Archives, Dialect & Surname Triangulation Genealogy

## Overview
Before Italian unification (1861), Southern Italy belonged to the Kingdom of
the Two Sicilies, where local populations spoke regional languages (Neapolitan,
Sicilian, Calabrian) rather than standard Tuscan Italian. When *Portale
Antenati* is unavailable or post-1865 civil birth registers are offline,
**provincial State Archive military conscription rolls (*Liste di Leva* and
*Ruoli Matricolari*)** and **multi-surname commune micro-geolocation** are an
extraordinary open-access backdoor because conscription rolls explicitly record
**exact birth date, birth town, father's full name, and mother's maiden surname
(*paternità / maternità*)** for every male cohort!

## Dependencies
- `uv` (for running `scripts/italian_archives_cli.py`)
- `surname-reverse-engineering` (always expand US spellings to Italian/dialect
  spellings first: e.g., `Franco` → `Francia`, `Neapolitan` → `Napoletano`)
- `gdrive` (optional: when scanning public Google Drive folders linked from
  `https://www.italianparishrecords.org/`)

## Quick Start
```bash
# 1. Search Salerno Liste di Leva (Campania — >548k records)
uv run scripts/italian_archives_cli.py salerno \
  --surname "Napoletano" --comune "Eboli" --limit 50 --output /tmp/salerno_eboli.json

# 2. Search Cosenza PosterCosenza (Calabria)
uv run scripts/italian_archives_cli.py cosenza \
  --surname "Di Leo" --comune "Nocara" --limit 50 --output /tmp/cosenza_nocara.json

# 3. List Messina Distretto Militare PDF indexes (Sicily, 1874-1910)
uv run scripts/italian_archives_cli.py messina \
  --limit 50 --output /tmp/messina_pdfs.json

# 4. Triangulate ancestral village by intersecting 2+ linked surnames in a province!
uv run scripts/italian_archives_cli.py surname-triangulate \
  --surnames "Calderaro,Randazzo" --region SICILIA --province MESSINA \
  --limit 20 --output /tmp/triangulate_messina.json
```

## Utility Scripts

### `salerno` — Archivio di Stato di Salerno (`assa.cultura.gov.it`)
Queries the live *Liste di Leva* database (`>548,000` records). Captures `pk0`,
direct record URL, birth date, birth town, and **`paternità` (father & mother's
maiden name)** — ideal for proving a US immigrant brother's exact Italian birth
date and parents' names (e.g., `pk0=392915`: `Napoletano Vincenzo`, b. 2 Oct
1902 Eboli, parents `Giuseppe e Francia Sofia`).

### `cosenza` — Archivio di Stato di Cosenza (`postercosenza.cultura.gov.it`)
Queries live *PosterCosenza* (`ricerca-anagrafica`) by surname and comune,
returning `poster_persona_id` links to *Liste di Leva* acts naming `PADRE` and
`MADRE` across Northern Calabria (Nocara, Oriolo, Rocca Imperiale, Castrovillari).

### `messina` — Archivio di Stato di Messina (`asmessina.cultura.gov.it`)
Lists all open *Ruoli Matricolari* (classes 1874–1904) and *Fascicoli Militari*
(classes 1905–1910) PDF indexes plus `Esiti_di_Leva.pdf`. Note: WWII bombing
destroyed some Messina cohorts (`1886–1890` *Esiti*), and towns often appear
abbreviated (e.g., `C/UMERTO` for `Castell'Umberto`).

### `surname-triangulate` — Cognomix Multi-Surname Micro-Geolocation (`cognomix.it`)
When an immigrant's US census or manifest only says `"Italy"`, pass the
husband's and wife's surnames (or next-door chain-migration neighbors!) into
`surname-triangulate`. It fetches the live commune-level heatmap distribution
for each surname (automatically converting spaces to underscores like `DI_LEO`),
intersects them, and ranks every overlapping comune by combined concentration
weight — turning a 108-comune province into a tiny shortlist of candidate home
villages!

## Critical Pre-1861 Regional & Administrative Rules
1. **Check Historical Town Renames & Boundary Splits:**
   - **Castell'Umberto (Messina)** was named **`Castania`** until 1865.
   - **Battipaglia (Salerno)** was carved out of **Eboli** and **Montecorvino Rovella** in 1929 — all pre-1929 births are filed under Eboli or Montecorvino!
   - **Barcellona Pozzo di Gotto (Messina)** belonged to **Castroreale** until 1835.
2. **Use Brothers to Recover Sisters' & Mothers' Maiden Names:**
   - *Liste di Leva* only conscripted males, so to find a female ancestor's birth
     town and parents, look up **her Italy-born brothers** from US censuses!
3. **Cross-Check `ItalianParishRecords.org` Public Drive Folders:**
   - Many Sicilian and Southern Italian towns have volunteer-indexed `.xlsx` and
     `.pdf` civil/parish spreadsheets hosted on public Google Drive folders linked
     from `italianparishrecords.org`, readable directly via `gdrive readonly ls`.
4. **Never Bypass Bot-Gated Portals:**
   - If `antenati.cultura.gov.it` returns HTTP 403 or a CAPTCHA, log the exact
     ARK / register volume number and pivot to provincial state archives,
     `ItalianParishRecords.org`, and US naturalization/vital records instead.

## Rate Limiting
Enforces a cross-process file-locked `1 req/s` polite ceiling (`/tmp/italian_archives_ratelimit.lock`) with exponential backoff on HTTP 429/5xx.

## Common Mistakes
1. **Querying only modern Italian spellings:** Always check `Napoletano` AND `Napolitano`, `Francia` AND `Franco`, `Di Leo` AND `Dileo`.
2. **Searching post-1929 comune names for 1890s births:** Always check the historical mother comune (`Eboli`, `Castroreale`, `Castania`).
3. **Ignoring military rolls because a family had daughters:** A single brother born in Italy (e.g., `Vincent` age 7 in the 1910 census) unlocks both parents' exact Italian town and mother's maiden name in one query.
4. **Treating surname triangulation as final proof:** Commune overlap narrows the search space cleanly, but always confirm the village via a primary civil, parish, or *Liste di Leva* record.
