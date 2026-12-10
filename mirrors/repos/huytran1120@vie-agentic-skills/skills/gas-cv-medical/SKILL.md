---
name: gas-cv-medical
description: Use for /gas-cv-medical. Use when loading medical images with MONAI or DICOM for a research or engineering task, without making a diagnostic claim.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Medical images

Engineering support for files a clinician or a study already owns. This skill does not diagnose, does not set a clinical threshold, and does not make the software a medical device.

## Files

DICOM headers can contain names and ids. Strip them before the file leaves the study environment. Do not log `PatientName`.

```python
import pydicom
ds = pydicom.dcmread(path)
pixels = ds.pixel_array
```

`pixel_array` is not in display units until you apply rescale slope and intercept when those tags exist. Say whether you did.

NIfTI volumes are a MONAI path:

```python
from monai.transforms import Compose, LoadImaged, EnsureChannelFirstd
tx = Compose([LoadImaged(keys=["image"]), EnsureChannelFirstd(keys=["image"])])
```

Spacing differs per study. Do not resize a volume to a fixed voxel size without recording the original spacing. A model trained at one spacing fails at another (`gas-cv-domain-shift`).

## Labels

Masks from a reader are not automatic truth. Report the split by patient, not by slice (`gas-cv-video-data` is the same leak). Two slices of one patient in train and val is leakage.

## Claims

Report Dice or detection metrics you computed (`gas-cv-segmentation-training`, `gas-cv-metrics`). Do not compare them to a clinical outcome you did not measure. Do not invent a regulatory clearance. A review queue around these files is `gas-cv-clinical-workflow`.

## Checklist

- [ ] Patient-level split
- [ ] Identifiers stripped from anything you store
- [ ] Spacing recorded
- [ ] No diagnostic or regulatory claim
