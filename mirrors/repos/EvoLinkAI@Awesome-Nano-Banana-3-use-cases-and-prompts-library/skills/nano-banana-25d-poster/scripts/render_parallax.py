#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10", "numpy>=1.24", "opencv-python>=4.8"]
# ///
"""Render a 60fps 2.5D parallax MP4 from scene_config.json.

Adapted from maobao-ai/banana3-25d-parallax (MIT, see ../LICENSE). Changes: uv inline
dependencies; default output name parallax_25d.mp4.
"""

from __future__ import annotations

import argparse
import json
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw


def rotation_matrix_xy(yaw_rad: float, pitch_rad: float) -> np.ndarray:
    cy, sy = math.cos(yaw_rad), math.sin(yaw_rad)
    cp, sp = math.cos(pitch_rad), math.sin(pitch_rad)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float64)
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]], dtype=np.float64)
    return Rx @ Ry


def compute_plane_homography(
    w: int,
    h: int,
    f: float,
    z_plane: float,
    cam_pos: tuple[float, float, float],
    yaw_rad: float,
    pitch_rad: float,
    base_zoom: float,
    extra_offset: tuple[float, float] = (0.0, 0.0),
    extra_rot_deg: float = 0.0,
    rot_pivot: tuple[float, float] | None = None,
) -> np.ndarray:
    cx, cy = w * 0.5, h * 0.5
    px, py = rot_pivot if rot_pivot is not None else (cx, cy)
    src_pts = np.array([[0, 0], [w, 0], [w, h], [0, h]], dtype=np.float32)

    ox, oy = extra_offset
    ang = math.radians(extra_rot_deg)
    ca, sa = math.cos(ang), math.sin(ang)

    s = z_plane / f
    world_pts = []
    for u, v in src_pts:
        du, dv = u - px, v - py
        ru = px + (du * ca - dv * sa) + ox
        rv = py + (du * sa + dv * ca) + oy
        world_pts.append([(ru - cx) * s, (rv - cy) * s, z_plane])
    world_pts = np.array(world_pts, dtype=np.float64)

    R = rotation_matrix_xy(yaw_rad, pitch_rad)
    p_cam = (world_pts - np.array(cam_pos, dtype=np.float64)) @ R

    f_eff = f * base_zoom
    dst_pts = [[cx + f_eff * (Xc / max(Zc, 10.0)), cy + f_eff * (Yc / max(Zc, 10.0))] for Xc, Yc, Zc in p_cam]
    return cv2.getPerspectiveTransform(src_pts, np.array(dst_pts, dtype=np.float32))


def alpha_blend_over(dst_rgb: np.ndarray, src_rgba: np.ndarray, alpha_mul: float = 1.0) -> None:
    a = np.clip(src_rgba[..., 3:4] * alpha_mul, 0.0, 1.0)
    dst_rgb[:] = src_rgba[..., :3] * a + dst_rgb * (1.0 - a)


def load_depth01(path: Path, w: int, h: int) -> np.ndarray:
    """Grayscale depth map (white = near) normalised to 0..1 by its 1st/99th percentiles."""
    d = np.asarray(Image.open(path).convert("L").resize((w, h), Image.BICUBIC), dtype=np.float32)
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    return np.clip((d - lo) / max(hi - lo, 1.0), 0.0, 1.0)


def fill_outside(values: np.ndarray, known: np.ndarray) -> np.ndarray:
    """Extend `values` from the `known` region outward (normalised convolution, coarse to fine),
    so a warp that samples just outside a layer's edge sees that layer's own depth."""
    out = values.copy()
    missing = ~known
    w = known.astype(np.float32)
    for sigma in (6, 24, 96, 384):
        num = cv2.GaussianBlur(values * w, (0, 0), sigma)
        den = cv2.GaussianBlur(w, (0, 0), sigma)
        ok = missing & (den > 1e-3)
        out[ok] = num[ok] / den[ok]
        missing &= ~ok
    if missing.any():
        out[missing] = float(values[known].mean()) if known.any() else 0.5
    return out


def layer_depth_z(depth01: np.ndarray, alpha: np.ndarray, z_near: float, z_far: float,
                  known: np.ndarray | None = None, smooth: float = 10.0, relief: float = 1.0,
                  edge_px: int = 8) -> np.ndarray:
    """Per-pixel z for one layer.

    `known` marks where the depth map describes this layer (the plate passes it explicitly).
    For a cut-out layer it is the layer's opaque interior: the outer `edge_px` pixels and
    anything darker (farther) than the layer's 10th percentile are dropped, because a
    generated depth map's silhouette never matches the cut-out exactly and thin hair strands
    pick up background depth, which smears them. Unknown pixels are filled from the interior.
    `relief` scales depth variation inside the layer around its median (1 = as mapped)."""
    if known is None:
        body = alpha > 0.5
        if edge_px > 0:
            body = cv2.erode(body.astype(np.uint8), np.ones((2 * edge_px + 1,) * 2, np.uint8)) > 0
        if body.sum() > 500:
            body &= depth01 >= np.percentile(depth01[body], 10)
        known = body
    d = fill_outside(depth01, known)
    if smooth > 0:
        d = cv2.GaussianBlur(d, (0, 0), smooth)
    if relief != 1.0 and known.any():
        med = float(np.median(d[known]))
        d = med + (d - med) * relief
    return (z_far - d * (z_far - z_near)).astype(np.float32)


def depth_warp_maps(
    w: int, h: int, f: float, zmap: np.ndarray, cam_pos: tuple[float, float, float],
    yaw_rad: float, pitch_rad: float, base_zoom: float, scale: float = 1.0,
    extra_offset: tuple[float, float] = (0.0, 0.0), extra_rot_deg: float = 0.0,
    rot_pivot: tuple[float, float] | None = None, step: int = 4, iters: int = 4,
) -> tuple[np.ndarray, np.ndarray]:
    """Inverse remap for a layer whose every pixel sits at its own depth (zmap, in source pixels).

    Forward model per source pixel (u, v) at depth z: the same plane-at-z projection as
    compute_plane_homography. The inverse is solved on a coarse grid by fixed-point iteration,
    then upsampled to full-resolution maps."""
    cx, cy = w * 0.5, h * 0.5
    px, py = rot_pivot if rot_pivot is not None else (cx, cy)
    gw, gh = (w + step - 1) // step, (h + step - 1) // step
    xs = (np.arange(gw, dtype=np.float32) + 0.5) * (w / gw) - 0.5
    ys = (np.arange(gh, dtype=np.float32) + 0.5) * (h / gh) - 0.5
    X, Y = np.meshgrid(xs, ys)
    R = rotation_matrix_xy(yaw_rad, pitch_rad)
    f_eff = f * base_zoom
    ox, oy = extra_offset
    ang = math.radians(extra_rot_deg)
    ca, sa = math.cos(ang), math.sin(ang)
    cam = np.array(cam_pos, dtype=np.float64)

    def forward(u: np.ndarray, v: np.ndarray, z: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        du, dv = u - px, v - py
        ru = px + (du * ca - dv * sa) + ox
        rv = py + (du * sa + dv * ca) + oy
        s = z / f
        wx = (ru - cx) * s * scale - cam[0]
        wy = (rv - cy) * s * scale - cam[1]
        wz = z - cam[2]
        xc = wx * R[0, 0] + wy * R[1, 0] + wz * R[2, 0]
        yc = wx * R[0, 1] + wy * R[1, 1] + wz * R[2, 1]
        zc = np.maximum(wx * R[0, 2] + wy * R[1, 2] + wz * R[2, 2], 10.0)
        return cx + f_eff * xc / zc, cy + f_eff * yc / zc

    gain = f / (f_eff * scale)
    u = cx + (X - cx) * gain
    v = cy + (Y - cy) * gain
    for _ in range(iters):
        z = cv2.remap(zmap, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR,
                      borderMode=cv2.BORDER_REPLICATE)
        fx, fy = forward(u, v, z)
        u = u + (X - fx) * gain
        v = v + (Y - fy) * gain
    mx = cv2.resize(u.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    my = cv2.resize(v.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    return mx, my


def create_vignette(w: int, h: int, strength: float) -> np.ndarray:
    if strength <= 0:
        return np.ones((h, w, 1), dtype=np.float32)
    y = np.linspace(-1.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(-1.0, 1.0, w, dtype=np.float32)[None, :]
    r2 = x * x * 0.85 + y * y
    vig = 1.0 - strength * np.clip((r2 - 0.38) / 1.12, 0.0, 1.0) ** 1.5
    return vig[..., None]


def init_particles(fx_type: str, w: int, h: int, count: int, seed: int) -> list[dict]:
    rng = np.random.default_rng(seed)
    items = []
    if fx_type == "rain":
        for _ in range(count):
            depth = rng.uniform(0.45, 1.6)
            items.append({
                "x0": rng.uniform(0.0, 1.0) * w,
                "y0": rng.uniform(0.0, 1.0) * h,
                "depth": depth,
                "speed_y": rng.choice([3, 4, 5, 6]) * h * 0.45,
                "len": rng.uniform(22.0, 56.0) * depth,
                "slant": -0.14,
                "bright": rng.uniform(0.22, 0.55) * min(depth, 1.15),
                "thick": 1 if depth < 1.15 else 2,
            })
    elif fx_type in ("embers", "fairy_motes", "stars"):
        for _ in range(count):
            items.append({
                "x0": rng.uniform(0.05, 0.95) * w,
                "y0": rng.uniform(0.04, 0.94) * h,
                "depth": rng.uniform(0.45, 1.55),
                "speed_y": 0.0 if fx_type == "stars" else rng.choice([1, 2]) * h * 0.11,
                "sway_amp": rng.uniform(12.0, 32.0),
                "sway_phase": rng.uniform(0.0, 2.0 * math.pi),
                "radius": rng.uniform(1.8, 4.8),
                "bright": rng.uniform(0.42, 0.95),
                "tw_phase": rng.uniform(0.0, 2.0 * math.pi),
                "tw_freq": int(rng.choice([1, 2, 3])),
                "alt": bool(rng.random() > 0.5),
            })
    return items


def apply_fx(frame: np.ndarray, fx_type: str, particles: list[dict], t: float, theta: float, cam_x: float, cam_y: float) -> np.ndarray:
    if fx_type == "none" or not particles:
        return frame
    h, w, _ = frame.shape
    layer = np.zeros((h, w, 3), dtype=np.float32)

    if fx_type == "rain":
        for p in particles:
            sy = (p["y0"] + p["speed_y"] * t - cam_y * p["depth"]) % h
            sx = (p["x0"] + sy * p["slant"] - cam_x * p["depth"]) % w
            ex = sx + p["len"] * p["slant"]
            ey = sy + p["len"]
            v = p["bright"]
            cv2.line(layer, (int(sx), int(sy)), (int(ex), int(ey)), (0.72 * v, 0.84 * v, 0.96 * v), p["thick"], cv2.LINE_AA)
        return np.clip(frame + layer, 0.0, 1.0)

    for p in particles:
        sx = (p["x0"] + p["sway_amp"] * math.sin(theta + p["sway_phase"]) - cam_x * p["depth"]) % w
        sy = (p["y0"] - p["speed_y"] * t - cam_y * p["depth"]) % h
        tw = 0.4 + 0.6 * math.sin(p["tw_freq"] * theta + p["tw_phase"])
        ef = 1.0 if p["speed_y"] == 0 else min(sy / 110.0, (h - sy) / 110.0, 1.0)
        v = p["bright"] * tw * max(ef, 0.0) * 0.72
        if fx_type == "embers":
            col = (1.0 * v, 0.74 * v, 0.34 * v)
        elif fx_type == "fairy_motes":
            col = (0.45 * v, 0.85 * v, 1.0 * v) if p["alt"] else (1.0 * v, 0.92 * v, 0.52 * v)
        else:  # stars
            col = (1.0 * v, 0.90 * v, 0.48 * v) if p["alt"] else (0.78 * v, 0.94 * v, 1.0 * v)
        cv2.circle(layer, (int(sx), int(sy)), max(2, int(p["radius"])), col, -1, cv2.LINE_AA)

    glow = cv2.GaussianBlur(layer, (0, 0), sigmaX=4.2)
    return np.clip(frame + layer * 0.42 + glow * 0.82, 0.0, 1.0)


def render_from_config(cfg_path: Path) -> None:
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    task_dir = cfg_path.parent
    layers_dir = task_dir / "layers"
    qa_dir = task_dir / "qa"
    out_dir = task_dir / "output"
    qa_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    W = int(cfg.get("width", 1080))
    H = int(cfg.get("height", 1920))
    FPS = int(cfg.get("fps", 60))
    DURATION = float(cfg.get("duration", 8.0))
    N_FRAMES = int(round(FPS * DURATION))
    F = float(cfg.get("focal_length", 1400.0))
    BASE_ZOOM = float(cfg.get("base_zoom", 1.13))
    VIGNETTE = create_vignette(W, H, float(cfg.get("vignette", 0.16)))

    cam_cfg = cfg.get("camera", {})
    amp_x = float(cam_cfg.get("amp_x", 44.0))
    amp_y = float(cam_cfg.get("amp_y", 14.0))
    dolly_z = float(cam_cfg.get("dolly_z", 68.0))
    yaw_deg = float(cam_cfg.get("yaw_deg", -1.55))
    pitch_deg = float(cam_cfg.get("pitch_deg", 0.55))
    if cam_cfg.get("pivot_z"):
        # Orbit around a depth: points at pivot_z stay put, nearer ones swing one way, farther the other.
        pz = float(cam_cfg["pivot_z"])
        yaw_deg = -math.degrees(math.atan2(amp_x, pz))
        pitch_deg = math.degrees(math.atan2(amp_y, pz))

    fx_cfg = cfg.get("fx", {})
    fx_type = fx_cfg.get("type", "none")
    particles = init_particles(fx_type, W, H, int(fx_cfg.get("count", 30)), int(fx_cfg.get("seed", 42)))

    # Load layers in painter's order (back to front)
    loaded_layers = []
    for item in cfg["layers"]:
        p = Path(item["file"])
        if not p.is_absolute():
            p = layers_dir / p
        im = Image.open(p).convert("RGBA").resize((W, H), Image.LANCZOS)
        arr = np.asarray(im, dtype=np.float32) / 255.0
        blur = float(item.get("blur_sigma", 0.0))
        if blur > 0:
            arr[..., :3] = cv2.GaussianBlur(arr[..., :3], (0, 0), sigmaX=blur)
        defocus = float(item.get("defocus", 0.0))
        if defocus > 0:
            # Lens blur for near-camera elements: blur colour and alpha together (premultiplied).
            a = arr[..., 3:4]
            pre = cv2.GaussianBlur(np.concatenate([arr[..., :3] * a, a], axis=2), (0, 0), sigmaX=defocus)
            arr = np.concatenate([pre[..., :3] / np.maximum(pre[..., 3:4], 1e-4), pre[..., 3:4]], axis=2)
            arr = np.clip(arr, 0.0, 1.0).astype(np.float32)
        loaded_layers.append((item, arr))

    # Optional per-pixel depth: a grayscale map registered to hero.png (white = near).
    # Layers with a "depth": {"near": z, "far": z} block bend with it; the rest stay flat cards at "z".
    depth01 = None
    if cfg.get("depth_map"):
        dp = Path(cfg["depth_map"])
        depth01 = load_depth01(dp if dp.is_absolute() else task_dir / dp, W, H)
    zmaps: list[np.ndarray | None] = []
    for li, (item, arr) in enumerate(loaded_layers):
        dcfg = item.get("depth")
        if depth01 is None or not dcfg:
            zmaps.append(None)
            continue
        alpha = arr[..., 3]
        known = None
        if li == 0:
            # The plate is hidden behind every layer above it: its depth there is unknown in the
            # map (the map shows the subject), so fill it from the surrounding background.
            cover = np.zeros((H, W), dtype=bool)
            for _, upper in loaded_layers[1:]:
                cover |= upper[..., 3] > 0.03
            cover = cv2.dilate(cover.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0
            known = ~cover
        zmaps.append(layer_depth_z(depth01, alpha, float(dcfg["near"]), float(dcfg["far"]),
                                   known=known, smooth=float(dcfg.get("smooth", 10.0)),
                                   relief=float(dcfg.get("relief", 1.0))))

    out_name = cfg.get("output_name", "parallax_25d.mp4")
    out_mp4 = out_dir / out_name
    crf = str(cfg.get("crf", 16))
    preset = str(cfg.get("preset", "medium"))

    cmd = [
        "ffmpeg", "-y", "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-c:v", "libx264", "-preset", preset, "-crf", crf,
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out_mp4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    qa_indices = {0: "0.0s", int(N_FRAMES * 0.25): f"{DURATION*0.25:.1f}s", int(N_FRAMES * 0.5): f"{DURATION*0.5:.1f}s", int(N_FRAMES * 0.75): f"{DURATION*0.75:.1f}s"}
    qa_frames = {}

    for idx in range(N_FRAMES):
        t = idx / N_FRAMES
        theta = 2.0 * math.pi * t

        cam_x = amp_x * math.sin(theta)
        cam_y = amp_y * math.sin(2.0 * theta)
        cam_z = dolly_z * (1.0 - math.cos(theta))
        yaw = math.radians(yaw_deg * math.sin(theta))
        pitch = math.radians(pitch_deg * math.sin(2.0 * theta))
        cam_pos = (cam_x, cam_y, cam_z)

        frame = None
        for li, (meta, arr) in enumerate(loaded_layers):
            z = float(meta.get("z", 1500.0))
            m = meta.get("motion", {})
            bx = float(m.get("bob_x", 0.0)) * math.cos(float(m.get("bob_x_freq", 1.0)) * theta + float(m.get("phase", 0.0)))
            by = float(m.get("bob_y", 0.0)) * math.sin(float(m.get("bob_y_freq", 2.0)) * theta + float(m.get("phase", 0.0)))
            rdeg = float(m.get("rot_deg", 0.0)) * math.sin(float(m.get("rot_freq", 1.0)) * theta + float(m.get("phase", 0.0)))
            rp = m.get("rot_pivot", None)
            pivot = (W * float(rp[0]), H * float(rp[1])) if rp else None
            a_pulse = float(m.get("alpha_pulse", 0.0))
            a_mul = (1.0 - a_pulse) + a_pulse * (0.5 + 0.5 * math.sin(float(m.get("pulse_freq", 3.0)) * theta))

            zmap = zmaps[li]
            if zmap is not None or float(meta.get("scale", 1.0)) != 1.0:
                if zmap is None:
                    zmap = np.full((H, W), z, dtype=np.float32)
                mx, my = depth_warp_maps(
                    W, H, F, zmap, cam_pos, yaw, pitch, BASE_ZOOM, scale=float(meta.get("scale", 1.0)),
                    extra_offset=(bx, by), extra_rot_deg=rdeg, rot_pivot=pivot,
                )
                if li == 0:
                    frame = cv2.remap(arr[..., :3], mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
                else:
                    warped = cv2.remap(arr, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT,
                                       borderValue=(0, 0, 0, 0))
                    alpha_blend_over(frame, np.clip(warped, 0.0, 1.0), alpha_mul=a_mul)
                continue

            Hmat = compute_plane_homography(
                W, H, F, z, cam_pos, yaw, pitch, BASE_ZOOM,
                extra_offset=(bx, by), extra_rot_deg=rdeg, rot_pivot=pivot,
            )
            if li == 0:
                frame = cv2.warpPerspective(arr[..., :3], Hmat, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            else:
                warped = cv2.warpPerspective(arr, Hmat, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
                alpha_blend_over(frame, warped, alpha_mul=a_mul)

        frame = apply_fx(frame, fx_type, particles, t, theta, cam_x, cam_y)
        frame = np.clip(frame * VIGNETTE, 0.0, 1.0)
        u8 = (frame * 255.0).astype(np.uint8)
        proc.stdin.write(u8.tobytes())

        if idx in qa_indices:
            qa_frames[qa_indices[idx]] = u8.copy()

    proc.stdin.close()
    err = proc.stderr.read().decode("utf-8", errors="replace")
    if proc.wait() != 0:
        raise RuntimeError(f"ffmpeg failed: {err[-600:]}")

    # Save 4-frame QA contact sheet
    aspect = W / H
    ch = 640
    cw = max(240, int(round(ch * aspect)))
    pad, hdr = 18, 44
    sheet = Image.new("RGB", (pad + 4 * (cw + pad), pad + hdr + ch + pad), (12, 15, 24))
    draw = ImageDraw.Draw(sheet)
    for i, (lbl, arr_u8) in enumerate(qa_frames.items()):
        im = Image.fromarray(arr_u8, "RGB").resize((cw, ch), Image.LANCZOS)
        x, y = pad + i * (cw + pad), pad + hdr
        sheet.paste(im, (x, y))
        draw.rectangle([x - 2, y - 2, x + cw + 1, y + ch + 1], outline=(76, 94, 130), width=2)
        draw.text((x + 4, pad + 14), f"Frame @ {lbl}", fill=(235, 242, 255))
    qa_sheet = qa_dir / "qa_video_keyframes.png"
    sheet.save(qa_sheet)

    print(json.dumps({
        "ok": True,
        "output_mp4": str(out_mp4),
        "size_mb": round(out_mp4.stat().st_size / 1024 / 1024, 2),
        "qa_keyframes": str(qa_sheet),
    }, ensure_ascii=False, indent=2))


def main() -> None:
    parser = argparse.ArgumentParser(description="Render 60fps 2.5D parallax MP4 from scene_config.json.")
    parser.add_argument("--config", required=True, help="Path to scene_config.json")
    args = parser.parse_args()
    render_from_config(Path(args.config).expanduser().resolve())


if __name__ == "__main__":
    main()
