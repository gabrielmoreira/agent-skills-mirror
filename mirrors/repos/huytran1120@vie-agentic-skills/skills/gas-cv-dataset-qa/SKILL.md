---
name: gas-cv-dataset-qa
description: Use for /gas-cv-dataset-qa. Use when reviewing a vision dataset in FiftyOne or a similar viewer before you train.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Dataset QA

`gas-cv-dataset-formats` converts coordinates. This skill is looking at the set.

## FiftyOne

```python
import fiftyone as fo
dataset = fo.Dataset.from_dir(
    dataset_type=fo.types.COCODetectionDataset,
    data_path="images",
    labels_path="instances.json",
)
session = fo.launch_app(dataset)
```

If `from_dir` rejects the type, use the dataset type the installed FiftyOne docs name for your label format. Launch the app only where a person can open it. A headless box can still compute stats.

Detection evaluation is the method the installed package documents (current releases use `dataset.evaluate_detections` with a prediction field and a ground-truth field). If that method is missing, read the docs you installed. Do not invent a metric name.

## What to look at

- Class counts. A class with almost no val boxes cannot be scored (`gas-cv-class-imbalance`).
- Boxes with zero area, or coordinates outside the image.
- Near-duplicate images that landed in two splits (`gas-cv-video-data`, `gas-cv-fm-data-curation`).
- A sample of the worst predictions after a first train (`gas-cv-error-analysis`). The viewer is not the metric.

## Checklist

- [ ] Label type matches the files
- [ ] Class histogram recorded
- [ ] Broken boxes listed
- [ ] Split leakage checked before train
