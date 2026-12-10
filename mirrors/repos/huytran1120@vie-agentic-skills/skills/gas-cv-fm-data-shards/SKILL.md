---
name: gas-cv-fm-data-shards
description: Use for /gas-cv-fm-data-shards. Use when sharding a vision pretraining set as WebDataset tars, pinning a data version, or checking that train and val shards do not share a source.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Shards and data versions

Package: `webdataset`. Docs: https://github.com/webdataset/webdataset

Build shards only from rows that survived `gas-cv-fm-data-curation`.

## Write

```python
import json
import webdataset as wds

sink = wds.ShardWriter("shards/train-%06d.tar", maxcount=10000)
sink.write({
    "__key__": source_id_and_frame,  # unique, stable
    "jpg": jpeg_bytes,
    "json": json.dumps({
        "source_id": source_id,
        "license": license_id,
        "caption": caption,
    }).encode("utf-8"),
})
sink.close()
```

`maxcount` or a max shard size near 1 GB. Millions of loose files will stall the filesystem. img2dataset can also emit webdataset tars (`gas-cv-fm-data-sourcing`). Do not run both on the same files and then concatenate without a new dedup.

Keys must be unique across shards. Include `source_id` in the json so a leak check is possible.

## Read

```python
dataset = (
    wds.WebDataset("shards/train-{000000..000099}.tar")
    .shuffle(1000)
    .decode("pil")
    .to_tuple("jpg", "json")
)
```

The brace list must match files that exist. A missing shard fails the job. Good.

Shuffle buffer is inside a split. Do not shuffle a glob that contains train and val.

## Version

`data/manifests/<version>.json` lists each shard path and its SHA-256, plus the ledger hash and the mixture name. Commit that JSON. Do not commit the tars.

The train command takes `--data-version`, not a raw directory. Two runs are comparable only when the version matches.

Val and test manifests are separate files. A script should fail the build if any `source_id` is in more than one split. Run that script.

DVC or object storage is fine for the tars if the project already uses them. The git pin is still the manifest.

## Checklist

- [ ] Train, val, and test are different manifests
- [ ] No shared `source_id` across splits
- [ ] Shard hashes recorded
- [ ] Keys unique
- [ ] Training config cites the version string
