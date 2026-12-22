#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10"]
# ///
"""Build a HyperFrames 3D text-poster project from poster_config.json.

Adapted from maobao-ai/banana3-3d-poster (MIT, see ../LICENSE). Changes: `extra_css`
(inline CSS string, or a path to a .css file next to the config) is injected last so a
poster can restyle text for its own canvas; the headline defaults to empty instead of
the sample "SOLAR"; the Windows-only CJK font path is dropped.

Original summary: generate a ready-to-render 60fps HyperFrames 3D Spatial Typography Poster.

Supports:
- Dynamic N photo layers (L1..L6+) with configurable hero_layer & text_back_after_layer
- Any Google Font from the 50-font commercial catalog (plus shorthand presets)
- 3-tier 3D depth intensity (low / medium [default] / high)
- Flexible canvas modes (widescreen 1920x1080 / vertical 1080x1920 / fullbleed)
- Flexible stage themes (dark / apple-gray) and motion styles (showcase / subtle)
- Context-driven back & front typography layers with strict Z-ordering (zero plane intersection)
"""

import argparse
import html
import json
import os
import shutil
import urllib.parse
from PIL import Image


DEPTH_PRESETS = {
    "low":    {"maxX": 18, "maxY": 7,  "levY": 5,  "levRot": 0.9, "dollyBg":  0.03, "dollyFg": 0.04, "shadowShift": 9,  "sideRy": -16, "explodeSpan": 120, "blurL1": 0.5, "orbitRy": 4.2, "orbitRx": 1.6},
    "medium": {"maxX": 28, "maxY": 11, "levY": 9,  "levRot": 1.6, "dollyBg": -0.04, "dollyFg": 0.07, "shadowShift": 16, "sideRy": -25, "explodeSpan": 220, "blurL1": 0.9, "orbitRy": 7.2, "orbitRx": 2.6},
    "high":   {"maxX": 46, "maxY": 18, "levY": 15, "levRot": 2.5, "dollyBg": -0.08, "dollyFg": 0.12, "shadowShift": 26, "sideRy": -32, "explodeSpan": 320, "blurL1": 1.5, "orbitRy": 11.5, "orbitRx": 4.2},
}

FONT_SHORTHANDS = {
    "editorial":  {"display": "Playfair Display", "spec": "Montserrat",    "mono": "JetBrains Mono", "chinese": "Noto Serif SC"},
    "streetwear": {"display": "Syne",             "spec": "Space Grotesk", "mono": "JetBrains Mono", "chinese": "Noto Sans SC"},
    "industrial": {"display": "Oswald",           "spec": "Space Grotesk", "mono": "JetBrains Mono", "chinese": "Noto Sans SC"},
    "tech3c":     {"display": "Orbitron",         "spec": "Inter",         "mono": "IBM Plex Mono",  "chinese": "Noto Sans SC"},
}


def esc(text: str) -> str:
    return html.escape(str(text or "")).replace("\n", "<br/>")


def stage_image(src: str, dst: str, max_h: int = 1440, is_rgba: bool = False) -> tuple[int, int]:
    im = Image.open(src)
    w, h = im.size
    if h > max_h:
        nw = int(round(w * max_h / h))
        im = im.resize((nw, max_h), Image.Resampling.LANCZOS)
    if is_rgba:
        im.convert("RGBA").save(dst, optimize=True)
    else:
        im.convert("RGB").save(dst, quality=94)
    return im.size


def discover_layers(layer_dir: str, cfg_layers) -> list[tuple[str, str]]:
    """Return ordered list of (layer_id, abs_path) from far (L1) to near (LN)."""
    if isinstance(cfg_layers, list) and cfg_layers:
        out = []
        for idx, item in enumerate(cfg_layers, 1):
            p = item if os.path.isabs(item) else os.path.join(layer_dir, item)
            if os.path.exists(p):
                out.append((f"L{idx}", p))
        return out

    if isinstance(cfg_layers, dict) and cfg_layers:
        out = []
        for idx in range(1, 10):
            key = f"L{idx}"
            if key in cfg_layers and cfg_layers[key]:
                p = cfg_layers[key]
                p = p if os.path.isabs(p) else os.path.join(layer_dir, p)
                if os.path.exists(p):
                    out.append((key, p))
        if out:
            return out

    found = []
    for idx in range(1, 10):
        for ext in (".png", ".jpg", ".jpeg"):
            for name in (f"L{idx}{ext}", f"l{idx}{ext}"):
                p = os.path.join(layer_dir, name)
                if os.path.exists(p):
                    found.append((f"L{idx}", p))
                    break
            else:
                continue
            break
    return found


def build_google_fonts_url(families: list[str]) -> str:
    unique = []
    for fam in families:
        f = str(fam or "").strip()
        if f and f not in unique and not f.lower().startswith("system"):
            unique.append(f)
    if not unique:
        return ""
    params = []
    for fam in unique:
        enc = urllib.parse.quote_plus(fam)
        params.append(f"family={enc}:wght@400;600;700;800;900")
    return "https://fonts.googleapis.com/css2?" + "&".join(params) + "&display=swap"


def main() -> None:
    parser = argparse.ArgumentParser(description="Build HyperFrames 3D Spatial Typography Poster project.")
    parser.add_argument("--config", required=True, help="Path to poster_config.json")
    parser.add_argument("--font-ttf", default="", help="Optional path to local NotoSansSC-VF.ttf")
    args = parser.parse_args()

    with open(args.config, "r", encoding="utf-8-sig") as f:
        cfg = json.load(f)

    task_dir = os.path.dirname(os.path.abspath(args.config))
    layer_dir = os.path.join(task_dir, "layers")
    vd = os.path.join(task_dir, "video-demo")
    assets_dir = os.path.join(vd, "assets")
    os.makedirs(os.path.join(assets_dir, "fonts"), exist_ok=True)

    discovered = discover_layers(layer_dir, cfg.get("layers"))
    if len(discovered) < 2:
        raise SystemExit(f"Need at least 2 layers (L1, L2) in {layer_dir}, found: {discovered}")

    staged_layers = []
    ref_size = None
    for idx, (lid, src_path) in enumerate(discovered, 1):
        is_bg = (idx == 1)
        out_name = f"{lid}.jpg" if is_bg else f"{lid}.png"
        sz = stage_image(src_path, os.path.join(assets_dir, out_name), is_rgba=not is_bg)
        if ref_size is None:
            ref_size = sz
        staged_layers.append({"index": idx, "id": lid, "asset": f"assets/{out_name}", "is_bg": is_bg})

    # Optional local CJK font
    local_cn_font = ""
    candidates = [args.font_ttf]
    for c in candidates:
        if c and os.path.exists(c) and c.lower().endswith(".ttf"):
            shutil.copy2(c, os.path.join(assets_dir, "fonts", "LocalCJK.ttf"))
            local_cn_font = "assets/fonts/LocalCJK.ttf"
            break

    # Resolve canvas dimensions & poster card geometry
    aspect_w, aspect_h = ref_size
    canvas_mode = str(cfg.get("canvas_mode", "widescreen")).lower()
    if canvas_mode == "vertical":
        vid_w, vid_h = 1080, 1920
        poster_w = 940
        poster_h = min(1560, int(round(poster_w * aspect_h / aspect_w)))
    elif canvas_mode == "fullbleed":
        if aspect_h >= aspect_w:
            vid_h = 1920
            vid_w = int(round(vid_h * aspect_w / aspect_h)) // 2 * 2
        else:
            vid_w = 1920
            vid_h = int(round(vid_w * aspect_h / aspect_w)) // 2 * 2
        poster_w, poster_h = vid_w, vid_h
    else:
        vid_w, vid_h = 1920, 1080
        poster_h = 920
        poster_w = min(820, int(round(poster_h * aspect_w / aspect_h)))

    duration = float(cfg.get("duration", 12.0))
    fps = int(cfg.get("fps", 60))
    depth_key = str(cfg.get("depth_intensity", "medium")).lower()
    depth = DEPTH_PRESETS.get(depth_key, DEPTH_PRESETS["medium"])

    motion_style = str(cfg.get("motion_style", "showcase")).lower()
    entry_style = str(cfg.get("entry_style", "bilateral")).lower()
    explode_plates = bool(cfg.get("explode_plates", motion_style != "subtle"))
    stage_theme = str(cfg.get("stage_theme", "dark")).lower()

    # Resolve flexible 50-font configuration
    shorthand = FONT_SHORTHANDS.get(str(cfg.get("font_style", "editorial")).lower(), FONT_SHORTHANDS["editorial"])
    fonts_cfg = cfg.get("fonts", {})
    f_display = fonts_cfg.get("display", shorthand["display"])
    f_spec = fonts_cfg.get("spec", shorthand["spec"])
    f_mono = fonts_cfg.get("mono", shorthand["mono"])
    f_cn = fonts_cfg.get("chinese", shorthand["chinese"])
    gfonts_url = build_google_fonts_url([f_display, f_spec, f_mono, f_cn])

    accent = cfg.get("accent_color", "#7dd3fc")
    n_layers = len(staged_layers)
    hero_idx = int(cfg.get("hero_layer", n_layers))
    hero_idx = max(2, min(n_layers, hero_idx))
    text_back_after = int(cfg.get("text_back_after_layer", hero_idx - 1))
    text_back_after = max(1, min(n_layers - 1, text_back_after))
    levitate_hero = bool(cfg.get("levitate_hero", cfg.get("levitate_l2", False)))

    headline = cfg.get("headline", {"left": "", "right": "", "top_px": int(poster_h * 0.14), "font_size": int(poster_w * 0.28)})
    back_blocks = cfg.get("back_blocks", [])
    front_blocks = cfg.get("front_blocks", cfg.get("blocks", []))
    bottom_left = cfg.get("bottom_left")
    bottom_right = cfg.get("bottom_right")
    top_left_tag = cfg.get("top_left_tag", "")
    top_right_tag = cfg.get("top_right_tag", "")
    watermark = cfg.get("watermark", "")

    # Background stage CSS by theme
    if stage_theme == "apple-gray":
        stage_bg_css = "radial-gradient(ellipse 84% 76% at 50% 40%, #F5F6F9 0%, #E5E8EF 50%, #CFD4DF 100%)"
        wm_color = "rgba(29, 29, 31, 0.28)"
        plate_shadow_css = "0 32px 84px rgba(18, 28, 46, 0.24)"
    else:
        stage_bg_css = f"radial-gradient(circle at 50% 46%, {accent}22 0%, #090d16 55%, #04060b 100%)"
        wm_color = "rgba(255, 255, 255, 0.26)"
        plate_shadow_css = "0 36px 96px rgba(0, 0, 0, 0.78)"

    # Build ordered Z-plate descriptors: L1..text_back_after -> plate-text-back -> L(after+1)..LN -> plate-front
    plate_specs = []
    hero_asset = staged_layers[hero_idx - 1]["asset"]

    for layer in staged_layers:
        idx = layer["index"]
        # Normalized depth from -1 (L1 farthest) to +1 (LN nearest)
        norm = -1.0 + 2.0 * (idx - 1) / max(1, n_layers - 1)
        plate_specs.append({
            "kind": "image",
            "id": f"plateL{idx}",
            "imgId": f"layerL{idx}",
            "rimId": f"rimL{idx}",
            "asset": layer["asset"],
            "is_bg": layer["is_bg"],
            "is_hero": (idx == hero_idx),
            "norm": norm,
        })
        if idx == text_back_after:
            # Back text plate sits strictly between layer `text_back_after` and `text_back_after + 1`
            next_norm = -1.0 + 2.0 * idx / max(1, n_layers - 1)
            plate_specs.append({
                "kind": "text_back",
                "id": "plateTextBack",
                "rimId": "rimTextBack",
                "norm": (norm + next_norm) * 0.5,
            })

    # Front foreground typography plate (only if front content exists)
    has_front = bool(front_blocks or bottom_left or bottom_right or top_left_tag or top_right_tag)
    if has_front:
        plate_specs.append({
            "kind": "text_front",
            "id": "plateFront",
            "rimId": "rimFront",
            "norm": 1.18,
        })

    def render_blocks_html(items: list[dict], prefix: str) -> str:
        out = []
        for bi, b in enumerate(items):
            side = b.get("side", "left")
            top = b.get("top_px", int(poster_h * (0.34 + bi * 0.14)))
            align = "right" if side == "right" else "left"
            pos_css = f"right: 28px; text-align: right;" if side == "right" else f"left: 28px; text-align: left;"
            out.append(
                f'<div class="copy-block side-{align}" id="{prefix}{bi}" data-side="{align}" style="top:{top}px;{pos_css}">'
                f'<div class="cb-en">{esc(b.get("en", ""))}</div>'
                f'<div class="cb-cn">{esc(b.get("cn", ""))}</div>'
                f'<div class="cb-sub">{esc(b.get("sub", ""))}</div>'
                f'</div>'
            )
        return "\n".join(out)

    plates_html = []
    for p in plate_specs:
        if p["kind"] == "image":
            cls = "plate plate-bg" if p["is_bg"] else "plate plate-fg"
            plates_html.append(f'''
        <div class="{cls}" id="{p["id"]}">
          <img class="layer-img" id="{p["imgId"]}" src="{p["asset"]}" alt="{p["id"]}" />
          <div class="plate-rim" id="{p["rimId"]}"></div>
        </div>''')
        elif p["kind"] == "text_back":
            back_blocks_html = render_blocks_html(back_blocks, "backBlk")
            plates_html.append(f'''
        <div class="plate plate-text-back" id="plateTextBack">
          <div class="plane-inner" id="typoBackPlane">
            <div class="hero-headline" style="top:{headline.get('top_px', int(poster_h * 0.14))}px; font-size:{headline.get('font_size', int(poster_w * 0.28))}px;">
              <span class="hl-left" id="hlLeft">{esc(headline.get('left', ''))}</span><span class="hl-right" id="hlRight">{esc(headline.get('right', ''))}</span>
            </div>
            {back_blocks_html}
          </div>
          <div class="cast-shadow" id="castShadow"></div>
          <div class="plate-rim" id="rimTextBack"></div>
        </div>''')
        elif p["kind"] == "text_front":
            front_blocks_html = render_blocks_html(front_blocks, "frontBlk")
            tl_html = f'<div class="corner-tag top-left" id="topLeftTag">{esc(top_left_tag)}</div>' if top_left_tag else ""
            tr_html = f'<div class="corner-tag top-right" id="topRightTag">{esc(top_right_tag)}</div>' if top_right_tag else ""
            bl_html = ""
            if isinstance(bottom_left, dict) and any(bottom_left.values()):
                bl_html = (
                    f'<div class="bot-left" id="botLeft">'
                    f'<div class="pm-brand">{esc(bottom_left.get("brand", ""))}</div>'
                    f'<div class="pm-name">{esc(bottom_left.get("name", ""))}</div>'
                    f'<div class="pm-spec">{esc(bottom_left.get("spec", ""))}</div>'
                    f'</div>'
                )
            br_html = ""
            if isinstance(bottom_right, dict) and any(bottom_right.values()):
                br_html = (
                    f'<div class="bot-right" id="botRight">'
                    f'<div class="slogan-cn">{esc(bottom_right.get("cn", ""))}</div>'
                    f'<div class="slogan-en">{esc(bottom_right.get("en", ""))}</div>'
                    f'</div>'
                )
            plates_html.append(f'''
        <div class="plate plate-front" id="plateFront">
          <div class="plane-inner" id="typoFrontPlane">
            {tl_html}
            {tr_html}
            {front_blocks_html}
            {bl_html}
            {br_html}
          </div>
          <div class="plate-rim" id="rimFront"></div>
        </div>''')

    gfonts_tag = f'<link href="{gfonts_url}" rel="stylesheet" />' if gfonts_url else ""
    local_font_css = f"@font-face {{ font-family: 'LocalCJK'; src: url('{local_cn_font}') format('truetype'); font-weight: 100 900; }}" if local_cn_font else ""
    radius_px = 0 if canvas_mode == "fullbleed" else 22

    if entry_style == "editorial_mask":
        entry_js = (
            "    gsap.set('.hero-headline', { overflow: 'hidden', paddingBottom: '12px' });\n"
            "    gsap.set(['#hlLeft', '#hlRight'], { opacity: 0, y: 72, scaleX: 1.05 });\n"
            "    gsap.set('.copy-block, #topLeftTag, #topRightTag, #botLeft, #botRight', { opacity: 0, y: 24 });\n"
            "    gsap.set('#castShadow', { opacity: 0 });\n"
            "    tl.to(st, { dolly: 0.16, duration: 1.0, ease: 'power2.out' }, 0);\n"
            "    tl.to(['#hlLeft', '#hlRight'], { opacity: 1, y: 0, scaleX: 1.0, duration: 1.35, ease: 'power3.out' }, 0.85);\n"
            "    tl.to('#castShadow', { opacity: 0.56, duration: 0.85, ease: 'power2.out' }, 1.15);\n"
            "    tl.to('.copy-block, #topLeftTag, #topRightTag, #botLeft, #botRight', { opacity: 1, y: 0, duration: 0.85, stagger: 0.10, ease: 'power2.out' }, 1.45);"
        )
    elif entry_style == "zero_g_scale":
        entry_js = (
            "    gsap.set('.hero-headline', { opacity: 0, y: 74, scale: 1.18 });\n"
            "    gsap.set('.copy-block, #topLeftTag, #topRightTag, #botLeft, #botRight', { opacity: 0, y: 34 });\n"
            "    gsap.set('#castShadow', { opacity: 0 });\n"
            "    tl.to(st, { dolly: 0.16, duration: 1.0, ease: 'power2.out' }, 0);\n"
            "    tl.to('.hero-headline', { opacity: 1, y: 0, scale: 1.0, duration: 1.15, ease: 'power4.out' }, 0.85);\n"
            "    tl.to('#castShadow', { opacity: 0.58, duration: 0.80, ease: 'power2.out' }, 1.05);\n"
            "    tl.to('.copy-block, #topLeftTag, #topRightTag, #botLeft, #botRight', { opacity: 1, y: 0, duration: 0.88, stagger: 0.08, ease: 'power3.out' }, 1.30);"
        )
    elif entry_style == "counter_stack":
        entry_js = (
            "    gsap.set('#hlLeft', { opacity: 0, x: -115 });\n"
            "    gsap.set('#hlRight', { opacity: 0, x: 115 });\n"
            "    gsap.set('.copy-block[data-side=\"left\"], #topLeftTag, #botLeft', { opacity: 0, x: -45 });\n"
            "    gsap.set('.copy-block[data-side=\"right\"], #topRightTag, #botRight', { opacity: 0, x: 45 });\n"
            "    gsap.set('#castShadow', { opacity: 0 });\n"
            "    tl.to(st, { dolly: 0.16, duration: 1.0, ease: 'power2.out' }, 0);\n"
            "    tl.to('#hlLeft', { opacity: 1, x: 0, duration: 0.95, ease: 'power3.out' }, 0.85);\n"
            "    tl.to('#hlRight', { opacity: 1, x: 0, duration: 0.95, ease: 'power3.out' }, 0.96);\n"
            "    tl.to('#castShadow', { opacity: 0.58, duration: 0.80, ease: 'power2.out' }, 1.05);\n"
            "    tl.to('.copy-block, #topLeftTag, #topRightTag, #botLeft, #botRight', { opacity: 1, x: 0, duration: 0.72, stagger: 0.08, ease: 'power3.out' }, 1.25);"
        )
    else:
        dx_val = 18 if motion_style == "subtle" else 110
        entry_js = (
            f"    gsap.set('#hlLeft', {{ opacity: 0, x: -{dx_val} }});\n"
            f"    gsap.set('#hlRight', {{ opacity: 0, x: {dx_val} }});\n"
            f"    gsap.set('.copy-block[data-side=\"left\"]', {{ opacity: 0, x: -{int(dx_val * 0.6)} }});\n"
            f"    gsap.set('.copy-block[data-side=\"right\"]', {{ opacity: 0, x: {int(dx_val * 0.6)} }});\n"
            f"    gsap.set('#topLeftTag, #botLeft', {{ opacity: 0, x: -{int(dx_val * 0.5)} }});\n"
            f"    gsap.set('#topRightTag, #botRight', {{ opacity: 0, x: {int(dx_val * 0.5)} }});\n"
            "    gsap.set('#castShadow', { opacity: 0 });\n"
            "    tl.to(st, { dolly: 0.16, duration: 1.0, ease: 'power2.out' }, 0);\n"
            "    tl.to(['#hlLeft', '#hlRight'], { opacity: 1, x: 0, duration: 0.92, ease: 'power3.out' }, 0.85);\n"
            "    tl.to('#castShadow', { opacity: 0.58, duration: 0.80, ease: 'power2.out' }, 1.05);\n"
            "    tl.to('.copy-block, #topLeftTag, #topRightTag, #botLeft, #botRight', { opacity: 1, x: 0, duration: 0.72, stagger: 0.08, ease: 'power3.out' }, 1.25);"
        )

    if explode_plates:
        beat3_js = (
            "    tl.to(st, { camX: -0.2, camY: 0.08, rotY: DEPTH.sideRy, rotX: 7.5, explode: 1, dolly: 0.65, duration: 1.3, ease: 'power3.inOut' }, 8.05);\n"
            "    tl.to(st, { rotY: DEPTH.sideRy * 0.86, rotX: 6.2, duration: 1.1, ease: 'sine.inOut' }, 9.35);\n"
            "    tl.to(st, { camX: 0, camY: 0, rotY: 0, rotX: 0, explode: 0, dolly: 0.45, duration: 1.4, ease: 'power3.inOut' }, 10.5);"
        )
    else:
        beat3_js = "    tl.to(st, { camX: 0, camY: 0, rotY: 0, rotX: 0, dolly: 0.55, duration: 3.6, ease: 'sine.inOut' }, 8.05);"

    html_out = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>3D Spatial Typography Poster</title>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
  {gfonts_tag}
  <style>
    {local_font_css}
    * {{ margin: 0; padding: 0; box-sizing: border-box; }}
    html, body {{
      width: {vid_w}px; height: {vid_h}px; overflow: hidden;
      background: #060910;
      font-family: "{f_spec}", "{f_cn}", "LocalCJK", sans-serif;
      -webkit-font-smoothing: antialiased;
    }}
    #root {{
      position: relative; width: {vid_w}px; height: {vid_h}px; overflow: hidden;
      background: {stage_bg_css};
      display: flex; align-items: center; justify-content: center;
    }}
    .watermark {{
      position: absolute; top: 24px; left: 30px; z-index: 100;
      font-family: "{f_spec}", sans-serif; font-size: 16px; font-weight: 600;
      color: {wm_color}; pointer-events: none;
    }}
    .poster-rig {{
      position: relative; width: {poster_w}px; height: {poster_h}px;
      transform-style: preserve-3d;
      transform: perspective(1600px) rotateY(0deg) rotateX(0deg);
      will-change: transform;
    }}
    .plate {{
      position: absolute; inset: 0; border-radius: {radius_px}px; overflow: hidden;
      backface-visibility: hidden; will-change: transform, opacity;
    }}
    .plate-bg {{ box-shadow: {plate_shadow_css}; }}
    .plate-fg, .plate-text-back, .plate-front {{ background: transparent; pointer-events: none; }}
    .layer-img {{
      position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
      will-change: transform, filter;
    }}
    .plane-inner {{ position: absolute; inset: 0; will-change: transform; }}
    .plate-rim {{
      position: absolute; inset: 0; border-radius: {radius_px}px;
      border: 1.5px solid rgba(255, 255, 255, 0); pointer-events: none; z-index: 40;
    }}
    .hero-headline {{
      position: absolute; left: 0; right: 0; text-align: center; line-height: 0.9;
      font-family: "{f_display}", "{f_cn}", "LocalCJK", sans-serif;
      font-weight: 900; letter-spacing: -0.02em;
      color: #ffffff; text-shadow: 0 10px 34px rgba(0,0,0,0.38);
      white-space: nowrap;
    }}
    .hl-left, .hl-right {{ display: inline-block; will-change: transform, opacity; }}
    .cast-shadow {{
      position: absolute; inset: 0;
      background: url('{hero_asset}') center / cover no-repeat;
      filter: brightness(0) blur(14px);
      mix-blend-mode: multiply; opacity: 0; pointer-events: none; will-change: transform, opacity;
    }}
    .copy-block {{ position: absolute; max-width: 260px; will-change: transform, opacity; }}
    .cb-en {{ font-family: "{f_mono}", monospace; font-size: 13px; font-weight: 700; letter-spacing: 0.14em; color: {accent}; text-shadow: 0 2px 10px rgba(0,0,0,0.55); }}
    .cb-cn {{ font-family: "{f_cn}", "LocalCJK", sans-serif; font-size: 24px; font-weight: 800; color: #ffffff; margin-top: 4px; text-shadow: 0 4px 16px rgba(0,0,0,0.62); }}
    .cb-sub {{ font-family: "{f_spec}", "{f_cn}", "LocalCJK", sans-serif; font-size: 12px; color: rgba(242,247,255,0.88); margin-top: 4px; line-height: 1.45; text-shadow: 0 2px 10px rgba(0,0,0,0.55); }}
    .corner-tag {{
      position: absolute; top: 26px; font-family: "{f_mono}", "{f_cn}", "LocalCJK", monospace;
      font-size: 12.5px; font-weight: 700; letter-spacing: 0.14em; color: rgba(255,255,255,0.92);
      text-shadow: 0 2px 12px rgba(0,0,0,0.5); will-change: transform, opacity;
    }}
    .corner-tag.top-left {{ left: 28px; }}
    .corner-tag.top-right {{ right: 28px; text-align: right; }}
    .bot-left {{ position: absolute; left: 28px; bottom: 26px; will-change: transform, opacity; }}
    .pm-brand {{ font-family: "{f_mono}", monospace; font-size: 11px; letter-spacing: 0.18em; color: {accent}; }}
    .pm-name {{ font-family: "{f_cn}", "LocalCJK", sans-serif; font-size: 18px; font-weight: 800; color: #ffffff; margin-top: 3px; text-shadow: 0 3px 14px rgba(0,0,0,0.65); }}
    .pm-spec {{ font-family: "{f_spec}", "{f_cn}", "LocalCJK", sans-serif; font-size: 12px; color: rgba(235,244,255,0.84); margin-top: 3px; }}
    .bot-right {{ position: absolute; right: 28px; bottom: 24px; text-align: right; will-change: transform, opacity; }}
    .slogan-cn {{ font-family: "{f_cn}", "LocalCJK", sans-serif; font-size: 38px; font-weight: 900; letter-spacing: 0.06em; color: #ffffff; line-height: 1.04; text-shadow: 0 6px 22px rgba(0,0,0,0.65); }}
    .slogan-en {{ font-family: "{f_mono}", monospace; font-size: 11.5px; font-weight: 700; letter-spacing: 0.18em; color: {accent}; margin-top: 5px; text-shadow: 0 2px 10px rgba(0,0,0,0.55); }}
  </style>
</head>
<body>
  <div id="root" data-composition-id="poster-3d" data-width="{vid_w}" data-height="{vid_h}" data-start="0" data-duration="{duration}">
    {f'<div class="watermark">{esc(watermark)}</div>' if watermark else ''}
    <div class="poster-rig" id="posterRig">
      {"".join(plates_html)}
    </div>
  </div>
  <script>
    const DEPTH = {json.dumps(depth)};
    const PLATES = {json.dumps(plate_specs)};
    const LEVITATE = {json.dumps(levitate_hero)};
    const EXPLODE_ENABLED = {json.dumps(explode_plates)};
    const MOTION_STYLE = {json.dumps(motion_style)};
    const DURATION = {duration};

    const rig = document.getElementById('posterRig');
    const castShadow = document.getElementById('castShadow');
    const plateEls = PLATES.map((p, idx) => ({{
      spec: p,
      idx,
      el: document.getElementById(p.id),
      img: p.imgId ? document.getElementById(p.imgId) : null,
      rim: document.getElementById(p.rimId),
      plane: p.kind === 'text_back' ? document.getElementById('typoBackPlane') : (p.kind === 'text_front' ? document.getElementById('typoFrontPlane') : null),
    }}));

    const st = {{ camX: 0, camY: 0, rotY: 0, rotX: 0, dolly: 0, explode: 0, levPhase: 0, blurL1: 0 }};

    function renderFrame() {{
      const rigScale = 1.0 - 0.08 * st.explode;
      rig.style.transform = `perspective(1600px) scale(${{rigScale.toFixed(4)}}) rotateY(${{st.rotY.toFixed(3)}}deg) rotateX(${{st.rotX.toFixed(3)}}deg)`;

      let heroTx = 0, heroTy = 0, heroScale = 1.08, backTx = 0, backTy = 0;

      for (const item of plateEls) {{
        const p = item.spec;
        // Strictly monotonic Z-ordering: base micro-offset + explosion span -> 0 plane intersection!
        const baseZ = (item.idx - plateEls.length * 0.5) * 2.5;
        const z = baseZ + p.norm * (DEPTH.explodeSpan * 0.5) * st.explode;
        item.el.style.transform = `translateZ(${{z.toFixed(2)}}px)`;
        if (item.rim) {{
          item.rim.style.borderColor = `rgba(255, 255, 255, ${{(0.44 * st.explode).toFixed(3)}})`;
        }}

        const tx = st.camX * DEPTH.maxX * p.norm;
        const ty = st.camY * DEPTH.maxY * p.norm;

        if (p.kind === 'image' && item.img) {{
          const baseScale = p.is_bg ? 1.20 : 1.08;
          const dollyDelta = p.is_bg ? DEPTH.dollyBg * st.dolly : DEPTH.dollyFg * ((p.norm + 1) * 0.5) * st.dolly;
          const sc = baseScale + dollyDelta;
          let levY = 0, levR = 0;
          if (p.is_hero && LEVITATE) {{
            levY = Math.sin(st.levPhase) * DEPTH.levY;
            levR = Math.cos(st.levPhase * 0.7) * DEPTH.levRot;
          }}
          item.img.style.transform = `translate3d(${{tx.toFixed(2)}}px, ${{(ty + levY).toFixed(2)}}px, 0) rotate(${{levR.toFixed(2)}}deg) scale(${{sc.toFixed(4)}})`;
          if (p.is_bg) item.img.style.filter = `blur(${{st.blurL1.toFixed(2)}}px)`;
          if (p.is_hero) {{ heroTx = tx; heroTy = ty + levY; heroScale = sc; }}
        }} else if (item.plane) {{
          item.plane.style.transform = `translate3d(${{tx.toFixed(2)}}px, ${{ty.toFixed(2)}}px, 0)`;
          if (p.kind === 'text_back') {{ backTx = tx; backTy = ty; }}
        }}
      }}

      if (castShadow) {{
        const sx = (heroTx - backTx) * 0.65 + st.camX * DEPTH.shadowShift * 0.4;
        const sy = (heroTy - backTy) * 0.65 + 10;
        castShadow.style.transform = `translate3d(${{sx.toFixed(2)}}px, ${{sy.toFixed(2)}}px, 0) scale(${{heroScale.toFixed(4)}})`;
      }}
    }}

    const tl = gsap.timeline({{ paused: true, onUpdate: renderFrame }});

    // Beat 1: Category-matched typography entrance ({entry_style})
{entry_js}

    // Beat 2: Steady 3D commercial parallax sweep
    tl.to(st, {{ camX: 0.90, camY: 0.30, rotY: DEPTH.orbitRy, rotX: -DEPTH.orbitRx, dolly: 0.65, blurL1: DEPTH.blurL1, duration: 2.8, ease: 'sine.inOut' }}, 2.2);
    tl.to(st, {{ camX: -0.92, camY: -0.26, rotY: -DEPTH.orbitRy, rotX: DEPTH.orbitRx, dolly: 1.0, duration: 3.0, ease: 'sine.inOut' }}, 5.0);
    tl.to(st, {{ levPhase: Math.PI * 3.5, duration: DURATION, ease: 'none' }}, 0);

    // Beat 3: Motion finale (configured by motion_style / explode_plates)
{beat3_js}

    window.__timelines = window.__timelines || {{}};
    window.__timelines['poster-3d'] = tl;
    renderFrame();
  </script>
</body>
</html>
'''

    extra_css = str(cfg.get("extra_css", "") or "")
    if extra_css.endswith(".css"):
        css_path = extra_css if os.path.isabs(extra_css) else os.path.join(task_dir, extra_css)
        with open(css_path, "r", encoding="utf-8") as cf:
            extra_css = cf.read()
    if extra_css:
        html_out = html_out.replace("</head>", "<style>\n" + extra_css + "\n</style>\n</head>", 1)

    with open(os.path.join(vd, "index.html"), "w", encoding="utf-8") as f:
        f.write(html_out)
    with open(os.path.join(vd, "hyperframes.json"), "w", encoding="utf-8") as f:
        json.dump({"name": "poster-3d", "version": "2.0.0", "entry": "index.html", "width": vid_w, "height": vid_h, "fps": fps, "duration": duration}, f, indent=2)

    print(json.dumps({
        "project_dir": vd,
        "canvas": f"{vid_w}x{vid_h}",
        "poster_size": f"{poster_w}x{poster_h}",
        "layers_count": n_layers,
        "depth_intensity": depth_key,
        "motion_style": motion_style,
        "entry_style": entry_style,
        "stage_theme": stage_theme,
        "fonts": {"display": f_display, "spec": f_spec, "mono": f_mono, "chinese": f_cn},
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
