#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy>=1.26", "pillow>=10", "opencv-python-headless>=4.9"]
# ///
"""Turn a lit scene, its "one light off" variants and four material maps into a relighting scene.

  relight_build.py prompts --task-dir <task>     prompts.json (one switch-off edit per light + 4 material maps)
  relight_build.py extract --task-dir <task>     light layers + dark plate + light list + QA report
  relight_build.py html    --task-dir <task>     single-file viewer at <task>/dist/index.html
  relight_build.py all     --task-dir <task>     both
  relight_build.py check   --task-dir <task>     score the browser frames from qa_capture.mjs shots

Task folder layout (written by the agent, see SKILL.md):
  scene.json             {"title": {...}, "lights": [{"id": "street", "name": {"zh": ..., "en": ..., "ja": ...},
                                                    "off_hint": "the tall orange street lamp at the upper left"}, ...]}
  src/base.png           the scene with every light on
  off/<id>.png           the same scene with only light <id> switched off
  maps/albedo.png, maps/normal.png, maps/depth.png, maps/roughness.png

Light math runs in linear light: layer_i = base - off_i, dark plate = base - sum(layers).
With every light at 1.0 the viewer reproduces base.png.
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
SKILL_DIR = Path(__file__).resolve().parent.parent


# ---------- colour helpers ----------
def to_lin(a: np.ndarray) -> np.ndarray:
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4).astype(np.float32)


def to_srgb(a: np.ndarray) -> np.ndarray:
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(a, 1 / 2.4) - 0.055).astype(np.float32)


def load(path: Path, size: tuple[int, int], gray: bool = False) -> np.ndarray:
    im = Image.open(path).convert("L" if gray else "RGB")
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255


def save_u8(path: Path, a: np.ndarray, quality: int = 90) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    if path.suffix == ".jpg":
        im.save(path, quality=quality, subsampling=0)
    else:
        im.save(path)


def blur(a: np.ndarray, sigma: float) -> np.ndarray:
    return cv2.GaussianBlur(a, (0, 0), sigma)


# ---------- extraction ----------
def fit_gain(base: np.ndarray, off: np.ndarray, affected: np.ndarray) -> np.ndarray:
    """Per-channel gain that maps off -> base on pixels the light does not reach.

    NB3 sometimes nudges global exposure while removing a light; left alone that drift
    becomes a faint full-frame "light" in the layer.
    """
    keep = (~affected) & (off.mean(-1) > 0.004) & (base.mean(-1) < 0.9)
    if keep.sum() < 1000:
        return np.ones(3, np.float32)
    g = np.array([np.median(base[..., c][keep] / np.maximum(off[..., c][keep], 1e-4)) for c in range(3)], np.float32)
    return np.clip(g, 0.8, 1.25)


def extract(task: Path, width: int) -> dict:
    scene = json.loads((task / "scene.json").read_text(encoding="utf-8"))
    ids = [l["id"] for l in scene["lights"]]
    src = Image.open(task / "src/base.png")
    W = width
    H = int(round(src.size[1] * W / src.size[0] / 2) * 2)
    size = (W, H)
    base = to_lin(load(task / "src/base.png", size))
    s = W / 1920  # blur scale
    layers, report = {}, {"size": [W, H], "lights": {}}

    # pass 1: raw layers with exposure drift removed
    for lid in ids:
        off = to_lin(load(task / f"off/{lid}.png", size))
        d = (base - off) @ LUMA
        affected = blur(np.clip(d, 0, None), 20 * s) > 0.004
        affected |= blur(np.abs(d), 6 * s) > 0.01
        gain = fit_gain(base, off, affected)
        off = off * gain
        raw = np.clip(base - off, 0, None)
        neg = np.clip(off - base, 0, None) @ LUMA
        noise = float(np.percentile(neg[neg > 0], 95)) if (neg > 0).any() else 0.0
        neg_ratio = float(neg.sum() / max(float((raw @ LUMA).sum()), 1e-6))
        layers[lid] = {"raw": raw, "gain": gain, "noise": noise, "neg_ratio": neg_ratio, "off": off}

    # pass 2: per light, the share of each pixel's brightness that this light contributes.
    # k = (base - off) / base, edge-aware smoothed with base as the guide, clamped after smoothing
    # (so NB3's re-synthesised texture noise averages out instead of biasing upwards).
    # The layer is then base * k: every texture detail comes from base, none from the re-render.
    guide = to_srgb(base) @ LUMA
    base_l = np.maximum(base, 1e-4)
    for lid in ids:
        off = layers[lid]["off"]
        k_raw = (base - off) / base_l
        k_raw = np.clip(k_raw, -1, 1)
        k = np.dstack([guided_filter(guide, k_raw[..., c], int(6 * s) + 1, 2e-3) for c in range(3)])
        k = blur(k, 1.0 * s)
        t = 0.04  # drift floor
        k = np.clip((k - t) / (1 - t), 0, 1)
        # small bright details (a candle flame, its reflection, neon tubes) are thinner than the
        # smoothing radius; where the raw share is strong and inside this light's own area, keep it
        k_fine = np.clip(blur(k_raw, 1.2 * s), 0, 1)
        own = blur((k @ LUMA > 0.03).astype(np.float32), 10 * s) > 0.2
        w = np.clip((k_fine @ LUMA - 0.3) / 0.35, 0, 1) * own
        k = np.maximum(k, k_fine * w[..., None])
        lum = (base * k) @ LUMA
        region = blur(lum, 40 * s)
        region = np.clip(region / max(region.max(), 1e-6) / 0.01, 0, 1)  # soft, wide falloff
        region = blur(region, 25 * s)
        layers[lid]["k"] = k * region[..., None]
        layers[lid]["raw"] = base * layers[lid]["k"]
        L = layers[lid]["raw"]
        lum = L @ LUMA
        sm = blur(lum, 3 * s)
        thr = np.percentile(sm, 99.85)
        core = (sm >= thr).astype(np.uint8)
        n, lab, _, _ = cv2.connectedComponentsWithStats(core, 8)
        if n > 1:
            # strongest component (by summed luminance) is the emitter
            sums = [sm[lab == c].sum() for c in range(1, n)]
            core = (lab == 1 + int(np.argmax(sums))).astype(np.uint8)
        ys, xs = np.nonzero(core)
        wts = sm[ys, xs]
        cx, cy = float((xs * wts).sum() / wts.sum()), float((ys * wts).sum() / wts.sum())
        # emitter = pixels whose brightness is mostly this light (k > 0.55), grown from the core
        kl = layers[lid]["k"] @ LUMA
        dom = (kl > 0.55).astype(np.uint8)
        n, lab, _, _ = cv2.connectedComponentsWithStats(dom | core, 8)
        labs = set(np.unique(lab[core > 0])) - {0}
        emitter = np.isin(lab, list(labs)).astype(np.uint8) if labs else core
        ys, xs = np.nonzero(emitter)
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        emitter_mask = blur(cv2.dilate(emitter, np.ones((int(7 * s) | 1,) * 2, np.uint8)).astype(np.float32), 2 * s)
        colour = L.reshape(-1, 3).sum(0)
        colour = colour / max(colour.max(), 1e-6)
        layers[lid].update(lum=lum, region=region, core=(core > 0).astype(np.float32), emitter=emitter_mask,
                           cx=cx, cy=cy, bbox=[int(x0), int(y0), int(x1), int(y1)], colour=colour)

    # pass 3: an emitter belongs to its own layer only. Inside another light's emitter, a layer's
    # share is cut (NB3 often dims neighbouring lamps a little when it switches one off).
    for lid in ids:
        others = np.zeros((H, W), np.float32)
        for o in ids:
            if o != lid:
                others = np.maximum(others, layers[o]["emitter"])
        layers[lid]["kc"] = layers[lid]["k"] * (1 - others)[..., None]

    # pass 4: shares may not add up to more than 1; dark plate = what is left
    K = sum(layers[l]["kc"] for l in ids)
    f = np.where(K > 1, 1 / np.maximum(K, 1e-6), 1.0).astype(np.float32)
    for lid in ids:
        layers[lid]["clean"] = base * layers[lid]["kc"] * f
    S = sum(layers[l]["clean"] for l in ids)
    dark = np.clip(base - S, 0, None)
    recon = dark + S
    recon_err = float(np.abs(to_srgb(recon) - to_srgb(base)).mean() * 255)

    out = task / "build"
    out.mkdir(exist_ok=True)
    save_u8(out / "dark.jpg", to_srgb(dark), 92)
    lights_meta = []
    for lid, spec in zip(ids, scene["lights"]):
        Ly = layers[lid]
        L = Ly["clean"]
        peak = float(np.percentile(L.max(-1), 99.99))
        scale = max(peak, 1e-3)
        # store sqrt-encoded and normalised so dim layers keep precision in 8 bits
        save_u8(out / f"light_{lid}.jpg", np.sqrt(L / scale), 92)
        # check the light really went out: emitter core brightness drop
        core = Ly["core"] > 0.5  # NB: measured on the strongest pixels only
        base_core = float((base @ LUMA)[core].mean())
        off_core = float((Ly["off"] @ LUMA)[core].mean())
        drop = 1 - off_core / max(base_core, 1e-6)
        leak = float(1 - (L @ LUMA).sum() / max((Ly["raw"] @ LUMA).sum(), 1e-6))  # share cut by masks
        energy = float((L @ LUMA).mean() * 1000)
        meta = {"id": lid, "name": spec.get("name", {"en": lid}), "x": round(Ly["cx"] / W, 4), "y": round(Ly["cy"] / H, 4),
                "bbox": [round(Ly["bbox"][0] / W, 4), round(Ly["bbox"][1] / H, 4), round(Ly["bbox"][2] / W, 4), round(Ly["bbox"][3] / H, 4)],
                "scale": round(scale, 5), "colour": [round(float(c), 3) for c in Ly["colour"]],
                "order": spec.get("order")}
        lights_meta.append(meta)
        ok = drop > 0.35 and energy > 0.3
        report["lights"][lid] = {"ok": bool(ok), "emitter_drop": round(drop, 3), "energy_x1000": round(energy, 2),
                                 "exposure_gain": [round(float(g), 3) for g in Ly["gain"]],
                                 "cut_by_masks_share": round(leak, 3), "neg_ratio": round(Ly["neg_ratio"], 3),
                                 "emitter_xy": [meta["x"], meta["y"]]}
    report["reconstruction_mean_abs_8bit"] = round(recon_err, 2)

    # material maps
    albedo = load(task / "maps/albedo.png", size)
    save_u8(out / "albedo.jpg", albedo, 90)
    depth = load(task / "maps/depth.png", size, gray=True)
    rough = load(task / "maps/roughness.png", size, gray=True)
    depth = cv2.bilateralFilter(depth, 9, 0.08, 9 * s)
    save_u8(out / "depth_rough.jpg", np.dstack([depth, rough, np.zeros_like(depth)]), 95)
    nrm = load(task / "maps/normal.png", size) * 2 - 1
    flips = calibrate_normals(nrm, depth)
    nrm[..., 0] *= flips[0]
    nrm[..., 1] *= flips[1]
    nrm /= np.maximum(np.linalg.norm(nrm, axis=-1, keepdims=True), 1e-4)
    save_u8(out / "normal.jpg", nrm * 0.5 + 0.5, 94)
    report["normal_flip"] = {"x": flips[0] < 0, "y": flips[1] < 0}

    # light order for "farthest first": by depth at the emitter (far = dark)
    for m in lights_meta:
        px, py = int(m["x"] * (W - 1)), int(m["y"] * (H - 1))
        m["depth"] = round(float(depth[py, px]), 3)
    built = {"title": scene.get("title", {"en": "Relight"}), "size": [W, H], "lights": lights_meta,
             "outdoor": bool(scene.get("outdoor", True)),
             "camera": scene.get("camera", {"near": 1.5, "far": 60.0, "fov": 55})}
    (out / "scene_built.json").write_text(json.dumps(built, ensure_ascii=False, indent=1), encoding="utf-8")
    report["ok"] = all(v["ok"] for v in report["lights"].values()) and recon_err < 2.0
    (task / "qa").mkdir(exist_ok=True)
    (task / "qa/extract_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    contact_sheet(task, ids, layers, dark, base)
    return report


def guided_filter(I: np.ndarray, p: np.ndarray, r: int, eps: float) -> np.ndarray:
    """He et al. guided filter (grey guide), box radius r."""
    k = (2 * r + 1, 2 * r + 1)
    mI, mp = cv2.blur(I, k), cv2.blur(p, k)
    cIp = cv2.blur(I * p, k) - mI * mp
    vI = cv2.blur(I * I, k) - mI * mI
    a = cIp / (vI + eps)
    b = mp - a * mI
    return cv2.blur(a, k) * I + cv2.blur(b, k)


def calibrate_normals(nrm: np.ndarray, depth: np.ndarray) -> tuple[float, float]:
    """Compare the map's x/y against normals implied by the depth map; flip a channel that disagrees.

    Depth is white = near. A surface whose nearness rises to the right faces left (n.x < 0),
    so n.x correlates with -d(near)/dx; same for y with image rows pointing down.
    """
    near = blur(depth, 3)
    gx = cv2.Sobel(near, cv2.CV_32F, 1, 0, ksize=5)
    gy = cv2.Sobel(near, cv2.CV_32F, 0, 1, ksize=5)
    edges = cv2.Sobel(depth, cv2.CV_32F, 1, 1, ksize=3)
    smooth = np.abs(edges) < np.percentile(np.abs(edges), 90)  # skip silhouettes
    ex = -gx  # expected sign of n.x
    ey = gy   # rows go down; nearness rising downwards means the surface faces up (ground)
    mx = smooth & (np.abs(gx) > np.percentile(np.abs(gx), 60))
    my = smooth & (np.abs(gy) > np.percentile(np.abs(gy), 60))
    cx = float(np.corrcoef(nrm[..., 0][mx], ex[mx])[0, 1]) if mx.sum() > 100 else 1.0
    cy = float(np.corrcoef(nrm[..., 1][my], ey[my])[0, 1]) if my.sum() > 100 else 1.0
    print(f"normal calibration: corr_x={cx:+.2f} corr_y={cy:+.2f}")
    return (-1.0 if cx < -0.05 else 1.0, -1.0 if cy < -0.05 else 1.0)


def contact_sheet(task: Path, ids: list[str], layers: dict, dark: np.ndarray, base: np.ndarray) -> None:
    tw, th = 480, int(480 * base.shape[0] / base.shape[1])
    tiles = [(to_srgb(base), "base (all on)"), (to_srgb(dark), "dark plate (all off)")]
    for lid in ids:
        L = layers[lid]["clean"]
        tiles.append((to_srgb(L / max(np.percentile(L, 99.9), 1e-3) * 0.6), f"light: {lid}"))
    cols = 4
    rows = (len(tiles) + cols - 1) // cols
    sheet = np.zeros((rows * th, cols * tw, 3), np.uint8)
    for i, (img, label) in enumerate(tiles):
        t = cv2.resize((np.clip(img, 0, 1) * 255).astype(np.uint8), (tw, th), interpolation=cv2.INTER_AREA)
        cv2.putText(t, label, (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 0), 2)
        sheet[(i // cols) * th:(i // cols + 1) * th, (i % cols) * tw:(i % cols + 1) * tw] = t
    Image.fromarray(sheet).save(task / "qa/layers_sheet.jpg", quality=88)


# ---------- html ----------
def data_uri(path: Path) -> str:
    mime = "image/jpeg" if path.suffix == ".jpg" else "image/png"
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


def build_html(task: Path, out_name: str = "index.html") -> Path:
    b = task / "build"
    built = json.loads((b / "scene_built.json").read_text(encoding="utf-8"))
    assets = {"dark": data_uri(b / "dark.jpg"), "albedo": data_uri(b / "albedo.jpg"),
              "normal": data_uri(b / "normal.jpg"), "depthRough": data_uri(b / "depth_rough.jpg"),
              "lights": {l["id"]: data_uri(b / f"light_{l['id']}.jpg") for l in built["lights"]}}
    tpl = (SKILL_DIR / "assets/viewer.html").read_text(encoding="utf-8")
    html = tpl.replace("/*__SCENE__*/null", json.dumps(built, ensure_ascii=False)) \
              .replace("/*__ASSETS__*/null", json.dumps(assets))
    dist = task / "dist"
    dist.mkdir(exist_ok=True)
    p = dist / out_name
    p.write_text(html, encoding="utf-8")
    print(f"wrote {p} ({p.stat().st_size / 1e6:.2f} MB)")
    return p


OFF_PROMPT = ("Edit the attached photo. Switch OFF only {what}. It becomes an unlit fixture, and every bit of light it was "
              "casting disappears too: its glow, its halo, the pool of light it threw on nearby walls, floor and ground, and its "
              "reflections on wet or glossy surfaces. Every other light in the scene stays exactly as bright as it is. Change "
              "nothing else: same camera, same framing, same composition, same objects, same weather, same pixel positions. "
              "Output the full photo.")
MAP_PROMPTS = {
    "albedo": ("Using the attached photo as an exact 1-to-1 pixel reference, produce a flat, unlit diffuse albedo texture of the "
               "same scene: the true surface colours of every object as if lit by perfectly even, shadowless white light. Remove all "
               "lamp glows, light pools, shadows, reflections and wet sheen; light sources appear as their unlit fixtures. Keep every "
               "object, edge and texture in exactly the same pixel position. No text."),
    "normal": ("Using the attached photo as an exact 1-to-1 pixel reference, produce a camera-space surface normal map in standard "
               "RGB encoding: red = surface faces right, green = surface faces up, blue = surface faces the camera. Surfaces facing "
               "the camera are lavender blue (128,128,255); floors, roads and table tops facing up are greenish (128,230,160); walls "
               "that face right are pinkish and walls that face left are teal. Sky and distant voids are flat (128,128,255). Exact "
               "pixel alignment, crisp object edges, full curvature, no lighting, no textures."),
    "depth": ("Using the attached photo as an exact 1-to-1 pixel reference, produce a smooth continuous grayscale depth map: pure "
              "white for the closest objects, mid gray for the middle distance, dark gray for the farthest surfaces, and pure black "
              "for the sky or any opening into the far distance. Exact pixel alignment, crisp silhouettes, no textures, no lighting."),
    "roughness": ("Using the attached photo as an exact 1-to-1 pixel reference, produce a grayscale PBR roughness map: pure black "
                  "for mirrors, glass, puddles, wet asphalt, polished metal and glossy screens; dark gray for varnished wood, wet "
                  "stone and painted metal; light gray for plaster, brick, dry wood and concrete; pure white for fabric, plants, paper "
                  "and the sky. Exact pixel alignment, crisp edges, no lighting, no textures."),
}


def write_prompts(task: Path, ratio: str, size: str) -> Path:
    """prompts.json for nb3_generate.py batch: one "switch off" edit per light + the four material maps."""
    scene = json.loads((task / "scene.json").read_text(encoding="utf-8"))
    jobs = []
    for l in scene["lights"]:
        what = l.get("off_hint")
        if not what:
            raise SystemExit(f"scene.json light {l['id']!r} needs an off_hint (what to switch off and where it is)")
        jobs.append({"id": l["id"], "out": f"off/{l['id']}.png", "background": "opaque", "ref": "src/base.png",
                     "prompt": OFF_PROMPT.format(what=what)})
    for k, p in MAP_PROMPTS.items():
        extra = (scene.get("map_hints") or {}).get(k)
        jobs.append({"id": k, "out": f"maps/{k}.png", "background": "opaque", "ref": "src/base.png",
                     "prompt": p + (" " + extra if extra else "")})
    out = task / "prompts.json"
    out.write_text(json.dumps({"ratio": ratio, "size": size, "layers": jobs}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {out}: {len(jobs)} calls ({len(scene['lights'])} lights + 4 maps), about ${len(jobs) * 0.058:.2f}")
    return out


def check(task: Path) -> dict:
    """Score the browser frames written by qa_capture.mjs shots."""
    qa = task / "qa"
    built = json.loads((task / "build/scene_built.json").read_text(encoding="utf-8"))
    W, H = built["size"]
    rd = lambda n: np.asarray(Image.open(qa / n).convert("RGB").resize((W, H))).astype(np.float32) / 255
    base = np.asarray(Image.open(task / "src/base.png").convert("RGB").resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    on = rd("s_all_on.png")
    res: dict = {"checks": {}}
    c = res["checks"]
    err = float(np.abs(on - base).mean() * 255)
    c["all_on_matches_photo"] = {"ok": err < 3.0, "mean_abs_8bit": round(err, 2)}
    off = rd("s_all_off.png")
    drop = float(1 - (off @ LUMA).mean() / max((on @ LUMA).mean(), 1e-6))
    c["all_off_darker"] = {"ok": drop > 0.05, "brightness_drop": round(drop, 3)}
    for l in built["lights"]:
        f = qa / f"s_off_{l['id']}.png"
        if not f.exists():
            continue
        d = np.clip((on - rd(f.name)) @ LUMA, 0, None)
        tot = d.sum()
        lay = np.asarray(Image.open(task / f"build/light_{l['id']}.jpg").convert("RGB").resize((W, H))).astype(np.float32) / 255
        lay = to_srgb(base_lin_on := to_lin(on)) @ LUMA - to_srgb(np.clip(base_lin_on - lay ** 2 * l["scale"], 0, None)) @ LUMA
        # the browser change should be exactly this light's layer (sRGB space, blurred against JPEG noise)
        match = 1 - float(np.abs(blur(d, 2) - blur(np.clip(lay, 0, None), 2)).sum() / max(float(np.clip(lay, 0, None).sum()), 1e-6))
        emit = float(d[int(l["y"] * (H - 1)), int(l["x"] * (W - 1))])
        c[f"toggle_{l['id']}"] = {"ok": match > 0.8 and tot / (W * H) > 1e-3, "matches_own_layer": round(match, 3),
                                   "mean_change": round(float(tot / (W * H)), 4), "emitter_change": round(emit, 3)}
    # broken pixels (NaN renders black): compare each effect frame with the same settings minus the effect
    refs = {"s_orb_a.png": "s_orb_ref.png", "s_orb_b.png": "s_orb_ref.png", "s_rain.png": "s_all_on.png",
            "s_fog.png": "s_all_on.png", "s_neon.png": "s_all_on.png"}
    for n, rn in refs.items():
        if not (qa / n).exists() or not (qa / rn).exists():
            continue
        a = rd(n)
        black = float((a.max(-1) < 2 / 255).mean())
        black_ref = float((rd(rn).max(-1) < 2 / 255).mean())
        c[f"no_broken_pixels_{n[:-4]}"] = {"ok": black <= black_ref + 0.002, "black_share": round(black, 4)}
    if (qa / "s_orb_a.png").exists() and (qa / "s_orb_b.png").exists():
        a, b = rd("s_orb_a.png") @ LUMA, rd("s_orb_b.png") @ LUMA
        diff = np.abs(a - b)
        cx = float((diff.sum(0) * np.arange(W)).sum() / max(diff.sum(), 1e-6) / W)
        c["orb_moves_light"] = {"ok": float(diff.mean()) > 0.004, "mean_change": round(float(diff.mean()), 4), "change_centre_x": round(cx, 3)}
    if (qa / "interaction.json").exists():
        it = json.loads((qa / "interaction.json").read_text())
        c["pointer_and_keys"] = {"ok": all(it.values()), **it}
    errs = json.loads((qa / "browser_errors.json").read_text()) if (qa / "browser_errors.json").exists() else []
    c["browser_errors"] = {"ok": not errs, "count": len(errs)}
    for v in c.values():
        v["ok"] = bool(v["ok"])
    res["ok"] = all(v["ok"] for v in c.values())
    (qa / "check_report.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    return res


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["prompts", "extract", "html", "all", "check"])
    ap.add_argument("--task-dir", required=True)
    ap.add_argument("--width", type=int, default=1920, help="output width of the viewer textures")
    ap.add_argument("--ratio", default="16:9", help="prompts: aspect ratio sent to NB3 (match the scene image)")
    ap.add_argument("--size", default="2K", choices=["1K", "2K", "4K"])
    a = ap.parse_args()
    task = Path(a.task_dir).resolve()
    if a.cmd == "prompts":
        write_prompts(task, a.ratio, a.size)
        return
    if a.cmd in ("extract", "all"):
        r = extract(task, a.width)
        print(json.dumps(r, ensure_ascii=False, indent=1))
        if not r["ok"]:
            print("\nQA: at least one light failed (see qa/extract_report.json); re-roll that off/<id>.png", file=sys.stderr)
    if a.cmd in ("html", "all"):
        build_html(task)
    if a.cmd == "check":
        r = check(task)
        for k, v in r["checks"].items():
            print(("PASS " if v["ok"] else "FAIL ") + k, {x: y for x, y in v.items() if x != "ok"})
        print("ALL PASS" if r["ok"] else "SOME CHECKS FAILED")
        sys.exit(0 if r["ok"] else 1)


if __name__ == "__main__":
    main()
