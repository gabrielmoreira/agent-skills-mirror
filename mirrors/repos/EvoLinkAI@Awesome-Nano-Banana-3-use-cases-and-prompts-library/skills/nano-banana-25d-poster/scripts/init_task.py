#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10"]
# ///
"""Create a timestamped 2.5D poster task folder and decide whether the image needs extending.

  init_task.py --image <path> [--base-dir ./25d-poster-tasks] [--ratio 9:16]

Prints JSON: task_dir, source size, target ratio, needs_extend and why. When no extension
is needed, hero.png (the image that gets layered) is written straight from the source.
"""

from __future__ import annotations

import argparse
import json
import shutil
import time
from pathlib import Path

from PIL import Image, ImageOps

RATIOS = {"9:16": 9 / 16, "16:9": 16 / 9, "1:1": 1.0, "3:4": 3 / 4, "4:3": 4 / 3,
          "2:3": 2 / 3, "3:2": 3 / 2, "4:5": 4 / 5, "5:4": 5 / 4}
MIN_LONG_SIDE = 1600  # below this the 1080p video looks soft, so re-render at 2K


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--image", required=True)
    ap.add_argument("--base-dir", default="./25d-poster-tasks")
    ap.add_argument("--ratio", default="9:16", choices=sorted(RATIOS))
    args = ap.parse_args()

    src = Path(args.image).expanduser().resolve()
    task = Path(args.base_dir).expanduser().resolve() / time.strftime("%Y%m%d_%H%M%S")
    for sub in ("layers", "qa", "output"):
        (task / sub).mkdir(parents=True, exist_ok=True)
    raw = task / f"source{src.suffix.lower()}"
    shutil.copy2(src, raw)

    im = ImageOps.exif_transpose(Image.open(raw)).convert("RGB")
    w, h = im.size
    target = RATIOS[args.ratio]
    reasons = []
    if abs((w / h) - target) / target > 0.03:
        reasons.append(f"aspect {w}x{h} is not {args.ratio}")
    if max(w, h) < MIN_LONG_SIDE:
        reasons.append(f"long side {max(w, h)}px < {MIN_LONG_SIDE}px")
    needs_extend = bool(reasons)
    if not needs_extend:
        im.save(task / "hero.png")

    print(json.dumps({
        "task_dir": str(task), "source": str(raw), "source_size": [w, h], "ratio": args.ratio,
        "needs_extend": needs_extend, "why": reasons,
        "hero": str(task / "hero.png") if not needs_extend else None,
        "next": "extend/upscale the source into hero.png with nb3_generate.py one" if needs_extend
        else "plan layers from hero.png",
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
