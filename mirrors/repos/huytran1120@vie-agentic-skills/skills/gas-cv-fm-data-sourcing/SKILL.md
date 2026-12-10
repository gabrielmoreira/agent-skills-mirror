---
name: gas-cv-fm-data-sourcing
description: Use for /gas-cv-fm-data-sourcing. Use when licensing, selecting, or ingesting images and video for an in-house vision pretraining set.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data sourcing

A row enters the train set only after the license ledger says it may. Unknown means out.

## Ledger

One parquet or CSV, committed, with at least:

| Column | Meaning |
|---|---|
| `source_id` | Stable id for the site, dataset, or video |
| `uri` | Path or URL |
| `license` | SPDX id or the dataset's named terms |
| `commercial_ok` | `true` or `false` from a human or counsel, not from a guess |
| `attribution` | Text you must keep, or empty |
| `collected_on` | Date |
| `split` | train, val, test, or unset |

Val and test source ids never appear in train. Split by `source_id` (video, website, camera), not by random frames.

If `commercial_ok` is false, that row is not in a commercial run. Non-commercial dataset terms (some research sets) stay in a research config, named as such.

## What you may download

- A dataset archive whose license file you stored next to the ledger.
- A URL list you built from rows that are already `commercial_ok` (or explicitly research-only).

[img2dataset](https://github.com/rom1504/img2dataset) downloads a list you already filtered. It is not a crawler you point at the web.

```bash
img2dataset --url_list=allowed.txt --input_format=txt \
  --output_folder=shards --output_format=webdataset \
  --image_size=256 --resize_mode=keep_ratio \
  --processes_count=16 --thread_count=64
```

Parquet ledger: `--input_format=parquet --url_col=uri`. Add `--caption_col` only when that column is the caption you intend to train on. Defaults and flags: the README of the installed img2dataset. `image_size` default in upstream is 256 with a border resize. `keep_ratio` avoids the square pad if you pass it.

Keep the tool's `.json` and parquet metadata (url, status, error). Failed URLs stay failed. Do not retry forever.

## Video

Store `source_id` on every frame. Sample at a documented FPS. Do not put adjacent frames from one video into both train and val. A frame list without the video id will leak.

## Do not

- Do not crawl sites whose terms, robots.txt, or login wall you have not checked.
- Do not bypass captchas, paywalls, or authentication.
- Do not treat "publicly viewable" as a license.
- Do not drop attribution you are required to keep.
- Do not ingest a dataset because a paper used it. Read its current terms. Some web-scale sets have been taken down or restricted. If the terms are unclear, leave the rows out.

## Checklist

- [ ] Every included row has license and `commercial_ok`
- [ ] Unknown license count is zero in the train manifest
- [ ] Attribution retained
- [ ] Splits are by `source_id`
- [ ] Download tool pointed only at the allowed list
