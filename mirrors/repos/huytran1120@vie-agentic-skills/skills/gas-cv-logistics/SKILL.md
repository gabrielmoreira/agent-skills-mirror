---
name: gas-cv-logistics
description: Use for /gas-cv-logistics. Use when reading parcel codes or checking parcels in a warehouse the operator runs.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Parcels

Detect the parcel (`gas-cv-detection`). Read a barcode when one is visible:

```python
from pyzbar.pyzbar import decode
codes = decode(image)
```

`pyzbar` needs the zbar library installed. If the import fails, fix the install. Do not pretend OCR of a barcode is as reliable as a decode. Damaged codes fall back to `gas-cv-ocr` and are marked low confidence.

The metric is read rate on a held-out set of real labels, plus the false read rate. A wrong code that ships a parcel is worse than a reject. Set the threshold accordingly (`gas-cv-calibration`).

Split by day or by dock (`gas-cv-video-data`).

## Checklist

- [ ] Barcode decode tried before OCR
- [ ] False read rate reported
- [ ] Held-out day
- [ ] Low-confidence reads are rejects
