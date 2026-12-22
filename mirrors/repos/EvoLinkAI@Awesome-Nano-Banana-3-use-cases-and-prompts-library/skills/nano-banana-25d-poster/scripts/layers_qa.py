#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10", "numpy>=1.24", "opencv-python>=4.8"]
# ///
"""Check, repair and package the layer stack of a 2.5D poster task.

  layers_qa.py check  --task-dir T          composite L1..LN vs hero.png, alpha stats, QA sheet
  layers_qa.py merge-attached --task-dir T --src L3 --into L2
                                            move pieces of SRC that sit on INTO's opaque body
                                            (milk on a mug, foam on a glass) into INTO
  layers_qa.py sync-plate --task-dir T     outside the foreground layers, put hero.png's pixels
                                            back into L1 (restores dropped ground shadows)
  layers_qa.py pack   --task-dir T          zip layers/ into output/layers.zip
  layers_qa.py keyframes --video V --out PNG [--times 1.4,4.2,10.5]
                                            true-aspect keyframe strip of a rendered video
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

DIFF_PASS = 5.0   # mean abs RGB difference (0-255) between re-composite and hero.png
DIFF_WARN = 10.0


def layer_paths(task: Path) -> list[Path]:
    out = []
    for i in range(1, 10):
        p = task / "layers" / f"L{i}.png"
        if not p.exists():
            break
        out.append(p)
    return out


def checker(w: int, h: int, cell: int = 40) -> Image.Image:
    yy, xx = np.mgrid[0:h, 0:w]
    a = np.full((h, w, 4), (205, 205, 205, 255), np.uint8)
    a[((yy // cell + xx // cell) % 2) == 0] = (155, 155, 155, 255)
    return Image.fromarray(a)


def cmd_check(task: Path) -> int:
    hero_p = task / "hero.png"
    paths = layer_paths(task)
    if not hero_p.exists() or len(paths) < 2:
        sys.exit(f"need hero.png and at least layers/L1.png + L2.png in {task}")
    hero = Image.open(hero_p).convert("RGB")
    W, H = hero.size
    layers = [Image.open(p).convert("RGBA").resize((W, H), Image.LANCZOS) for p in paths]
    report = {"layers": []}
    for i, (p, im) in enumerate(zip(paths, layers), 1):
        a = np.asarray(im)[..., 3]
        info = {"id": f"L{i}", "file": p.name, "mode": Image.open(p).mode,
                "transparent_pct": round(float((a == 0).mean()) * 100, 1),
                "semi_pct": round(float(((a > 0) & (a < 255)).mean()) * 100, 1)}
        if i == 1:
            info["ok"] = info["transparent_pct"] < 1.0
            info["note"] = "L1 must be an opaque plate" if not info["ok"] else "opaque plate"
        else:
            info["ok"] = 5.0 < info["transparent_pct"] < 99.8
            info["note"] = ("real alpha" if info["ok"] else
                            "no transparency: regenerate with background=transparent" if info["transparent_pct"] <= 5
                            else "almost empty layer: the element was not extracted")
        report["layers"].append(info)

    comp = layers[0].copy()
    for im in layers[1:]:
        comp.alpha_composite(im)
    comp = comp.convert("RGB")
    diff = np.abs(np.asarray(comp, np.float32) - np.asarray(hero, np.float32)).mean(2)
    mean = round(float(diff.mean()), 2)
    report["composite_mean_diff"] = mean
    report["composite_big_diff_pct"] = round(float((diff > 40).mean()) * 100, 2)
    report["composite_verdict"] = "pass" if mean < DIFF_PASS else ("check" if mean < DIFF_WARN else "fail")

    panels = [hero] + [layers[0].convert("RGB")] + [
        Image.alpha_composite(checker(W, H), im).convert("RGB") for im in layers[1:]
    ] + [comp, Image.fromarray(np.clip(diff * 3, 0, 255).astype(np.uint8)).convert("RGB")]
    labels = ["hero"] + [f"L{i}" for i in range(1, len(layers) + 1)] + ["re-composite", "diff x3"]
    pw = 300
    ph = int(H * pw / W)
    sheet = Image.new("RGB", (len(panels) * (pw + 12) + 12, ph + 48), (18, 20, 26))
    from PIL import ImageDraw
    d = ImageDraw.Draw(sheet)
    for k, (p, lab) in enumerate(zip(panels, labels)):
        x = 12 + k * (pw + 12)
        sheet.paste(p.resize((pw, ph)), (x, 36))
        d.text((x, 12), lab, fill=(235, 240, 250))
    out = task / "qa" / "layers_sheet.png"
    out.parent.mkdir(exist_ok=True)
    sheet.save(out)
    report["sheet"] = str(out)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    ok = all(l["ok"] for l in report["layers"]) and report["composite_verdict"] != "fail"
    return 0 if ok else 1


def cmd_merge(task: Path, src_id: str, into_id: str, min_area: int, overlap: float) -> None:
    lp = task / "layers"
    src_p, into_p = lp / f"{src_id}.png", lp / f"{into_id}.png"
    backup = lp / "_before_merge"
    backup.mkdir(exist_ok=True)
    for p in (src_p, into_p):
        if not (backup / p.name).exists():
            shutil.copy2(p, backup / p.name)
    src = np.array(Image.open(backup / src_p.name).convert("RGBA"))
    into = np.array(Image.open(backup / into_p.name).convert("RGBA"))
    if src.shape != into.shape:
        into = np.array(Image.fromarray(into).resize((src.shape[1], src.shape[0]), Image.LANCZOS))
    n, lab, stats, _ = cv2.connectedComponentsWithStats((src[..., 3] > 8).astype(np.uint8), 8)
    body = into[..., 3] > 200
    attached = np.zeros(src.shape[:2], bool)
    moved = 0
    for k in range(1, n):
        m = lab == k
        if stats[k, cv2.CC_STAT_AREA] >= min_area and body[m].mean() >= overlap:
            attached |= m
            moved += 1
    attached = cv2.dilate(attached.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    att, fly = src.copy(), src.copy()
    att[~attached, 3] = 0
    fly[attached, 3] = 0
    merged = Image.fromarray(into)
    merged.alpha_composite(Image.fromarray(att))
    merged.save(into_p)
    Image.fromarray(fly).save(src_p)
    print(json.dumps({"components": n - 1, "moved_into": into_id, "moved_components": moved,
                      "moved_px": int(attached.sum()), "left_in_src_px": int((fly[..., 3] > 8).sum()),
                      "backup": str(backup)}, indent=2))


def cmd_sync_plate(task: Path, grow: int, feather: int) -> None:
    """Outside every foreground layer, put hero.png's own pixels back into L1.

    NB3 tends to drop ground shadows and repaint the backdrop when it removes the subject.
    Only the area hidden behind L2..LN needs its inpainting; everywhere else the original
    pixels (shadows included) are correct. A grown + feathered mask hides the seam.
    """
    paths = layer_paths(task)
    hero = Image.open(task / "hero.png").convert("RGB")
    W, H = hero.size
    lp = task / "layers"
    backup = lp / "_before_sync"
    backup.mkdir(exist_ok=True)
    if not (backup / "L1.png").exists():
        shutil.copy2(paths[0], backup / "L1.png")
    plate = np.asarray(Image.open(backup / "L1.png").convert("RGB").resize((W, H), Image.LANCZOS), np.float32)
    union = np.zeros((H, W), np.uint8)
    for p in paths[1:]:
        a = np.asarray(Image.open(p).convert("RGBA").resize((W, H), Image.LANCZOS))[..., 3]
        union |= (a > 8).astype(np.uint8)
    keep_inpaint = cv2.dilate(union, np.ones((2 * grow + 1, 2 * grow + 1), np.uint8)).astype(np.float32)
    if feather > 0:
        keep_inpaint = cv2.GaussianBlur(keep_inpaint, (0, 0), sigmaX=feather)
    w = np.clip(keep_inpaint, 0, 1)[..., None]
    hero_f = np.asarray(hero, np.float32)
    # Carry the ground shadow under the subject: the shading ratio hero/plate is known outside
    # the mask; extend it smoothly into the hidden area so no bright, unshadowed patch is
    # revealed when the subject shifts during the parallax move.
    lum = lambda a: a @ np.array([0.299, 0.587, 0.114], np.float32) + 1.0
    ratio = np.clip(lum(hero_f) / lum(plate), 0.25, 1.0)
    s = 4
    small_r = cv2.resize(ratio, (W // s, H // s), interpolation=cv2.INTER_AREA)
    small_m = (cv2.resize(w[..., 0], (W // s, H // s), interpolation=cv2.INTER_AREA) > 0.02).astype(np.uint8)
    filled = cv2.inpaint((small_r * 255).astype(np.uint8), small_m, 12, cv2.INPAINT_TELEA).astype(np.float32) / 255
    filled = cv2.GaussianBlur(cv2.resize(filled, (W, H), interpolation=cv2.INTER_LINEAR), (0, 0), sigmaX=8)
    shaded_plate = plate * np.clip(filled, 0.25, 1.0)[..., None]
    out = shaded_plate * w + hero_f * (1 - w)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(paths[0])
    print(json.dumps({"L1": str(paths[0]), "restored_from_hero_pct": round(float((w[..., 0] < 0.5).mean()) * 100, 1),
                      "backup": str(backup / "L1.png")}, indent=2))


def cmd_pack(task: Path) -> None:
    paths = layer_paths(task)
    out = task / "output" / "layers.zip"
    with tempfile.TemporaryDirectory() as tmp:
        stage = Path(tmp) / "layers"
        stage.mkdir()
        # Reconstruction layers L1..LN, plus add-on near-lens layers (FG*.png) that are not in hero.png.
        for p in paths + sorted((task / "layers").glob("FG*.png")):
            shutil.copy2(p, stage / p.name)
        for extra in ("hero.png", "prompts.json", "scene_config.json", "depth/depth.png"):
            if (task / extra).exists():
                shutil.copy2(task / extra, stage / Path(extra).name)
        shutil.make_archive(str(out.with_suffix("")), "zip", tmp, "layers")
    print(out)


def cmd_keyframes(video: Path, out: Path, times: list[float], height: int = 640) -> None:
    frames = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, t in enumerate(times):
            f = Path(tmp) / f"{i}.png"
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(t), "-i", str(video),
                            "-frames:v", "1", str(f)], check=True)
            frames.append(Image.open(f).convert("RGB"))
    w = int(frames[0].width * height / frames[0].height)
    from PIL import ImageDraw
    sheet = Image.new("RGB", (len(frames) * (w + 12) + 12, height + 44), (18, 20, 26))
    d = ImageDraw.Draw(sheet)
    for k, (im, t) in enumerate(zip(frames, times)):
        x = 12 + k * (w + 12)
        sheet.paste(im.resize((w, height)), (x, 34))
        d.text((x, 12), f"t={t}s", fill=(235, 240, 250))
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)
    print(out)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check")
    c.add_argument("--task-dir", required=True)
    m = sub.add_parser("merge-attached")
    m.add_argument("--task-dir", required=True)
    m.add_argument("--src", required=True)
    m.add_argument("--into", required=True)
    m.add_argument("--min-area", type=int, default=400)
    m.add_argument("--overlap", type=float, default=0.6)
    sp = sub.add_parser("sync-plate")
    sp.add_argument("--task-dir", required=True)
    sp.add_argument("--grow", type=int, default=10, help="px kept as inpainting around the foreground")
    sp.add_argument("--feather", type=int, default=6)
    p = sub.add_parser("pack")
    p.add_argument("--task-dir", required=True)
    k = sub.add_parser("keyframes")
    k.add_argument("--video", required=True)
    k.add_argument("--out", required=True)
    k.add_argument("--times", default="0.0,2.0,4.0,6.0")
    a = ap.parse_args()
    if a.cmd == "check":
        sys.exit(cmd_check(Path(a.task_dir).resolve()))
    if a.cmd == "merge-attached":
        cmd_merge(Path(a.task_dir).resolve(), a.src, a.into, a.min_area, a.overlap)
    elif a.cmd == "sync-plate":
        cmd_sync_plate(Path(a.task_dir).resolve(), a.grow, a.feather)
    elif a.cmd == "pack":
        cmd_pack(Path(a.task_dir).resolve())
    else:
        cmd_keyframes(Path(a.video), Path(a.out), [float(t) for t in a.times.split(",")])


if __name__ == "__main__":
    main()
