---
name: gas-cv-aerial
description: Use for /gas-cv-aerial. Use when reading GeoTIFF or other aerial imagery, including rotated boxes and tiles.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Aerial and satellite

Pixels are on a map. A random crop split leaks the same neighborhood (`gas-cv-video-data`).

## Read

```python
import rasterio
with rasterio.open("tile.tif") as src:
    arr = src.read()
    crs = src.crs
    transform = src.transform
```

`arr` is bands-first. Many models want bands-last RGB. Drop or pick bands on purpose. A 4-band file fed as RGB silently shifts colors.

Keep `crs` and `transform` if you will write detections back to coordinates. A pixel box without the transform cannot be a geodetic box.

## Labels

Rotated objects (ships, vehicles) are oriented boxes. Ultralytics OBB uses a four-corner or xywhr label. Confirm the exact line format on the OBB dataset page for the version you pin, then train `yolo*-obb.pt` (`gas-cv-detection`). An axis-aligned box on a diagonal ship is the wrong task.

## Tiles

Cut tiles with overlap (`gas-cv-small-objects`). Split train and val by flight line or by map tile id, not by random windows of one ortho. Merge tile predictions with NMS in the overlap or you double-count (`gas-cv-counting`).

## Checklist

- [ ] CRS and transform kept
- [ ] Band order documented
- [ ] Split by geography
- [ ] Oriented boxes if the objects are rotated
