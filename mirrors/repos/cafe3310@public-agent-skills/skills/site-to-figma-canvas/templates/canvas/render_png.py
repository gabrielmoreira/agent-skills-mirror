#!/usr/bin/env python3
"""
Step 4 (and reusable re-renderer): Composite a crisp sharp-edged stitched PNG
directly from scene.json via Pillow, and keep scene-data.js in sync.

Usage:
  python3 render_png.py [./scene.json] [--out ./sitemap-figma-board.png] [--scale 0.75] [--qa-dir /tmp/qa]
"""
import argparse
import json
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def load_font(size, bold=False):
    for path in (
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/Hiragino Sans GB.ttc",
        "/System/Library/Fonts/Helvetica.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size, index=(2 if (bold and path.endswith("PingFang.ttc")) else 0))
            except Exception:
                try:
                    return ImageFont.truetype(path, size)
                except Exception:
                    pass
    return ImageFont.load_default()

def apply_crop_and_fade(im, target_w, target_h, crop, fade, scale):
    im = im.convert("RGB").resize((target_w, target_h), Image.Resampling.LANCZOS)
    ct = int(round((crop.get("top", 0) or 0) * scale))
    cb = int(round((crop.get("bottom", 0) or 0) * scale))
    cl = int(round((crop.get("left", 0) or 0) * scale))
    cr = int(round((crop.get("right", 0) or 0) * scale))
    x0, y0 = min(target_w - 2, max(0, cl)), min(target_h - 2, max(0, ct))
    x1, y1 = max(x0 + 2, target_w - cr), max(y0 + 2, target_h - cb)
    cropped = im.crop((x0, y0, x1, y1)).convert("RGBA")
    w, h = cropped.size
    ft, fb = int(round((fade.get("top", 0) or 0) * scale)), int(round((fade.get("bottom", 0) or 0) * scale))
    fl, fr = int(round((fade.get("left", 0) or 0) * scale)), int(round((fade.get("right", 0) or 0) * scale))
    if not (ft or fb or fl or fr):
        return cropped
    alpha = Image.new("L", (w, h), 255)
    apx = alpha.load()
    if fr > 0:
        span = min(w, fr)
        for x in range(w - span, w):
            val = int(255 * (w - 1 - x) / max(1, span))
            for y in range(h): apx[x, y] = min(apx[x, y], val)
    if fl > 0:
        span = min(w, fl)
        for x in range(span):
            val = int(255 * x / max(1, span))
            for y in range(h): apx[x, y] = min(apx[x, y], val)
    if fb > 0:
        span = min(h, fb)
        for y in range(h - span, h):
            val = int(255 * (h - 1 - y) / max(1, span))
            for x in range(w): apx[x, y] = min(apx[x, y], val)
    if ft > 0:
        span = min(h, ft)
        for y in range(span):
            val = int(255 * y / max(1, span))
            for x in range(w): apx[x, y] = min(apx[x, y], val)
    cropped.putalpha(alpha)
    return cropped

def draw_sharp_elevation(canvas, x, y, w, h, blur=12, dy=6, alpha=34):
    if alpha <= 0: return
    pad = blur * 2 + abs(dy) + 4
    sh = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle([pad, pad + dy, pad + w, pad + dy + h], fill=(15, 23, 42, alpha))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)), (x - pad, y - pad))

def draw_dashed(draw, x0, y0, x1, y1, col, width=2, dash=8, gap=6):
    dx, dy = x1 - x0, y1 - y0
    dist = max(1, int((dx*dx + dy*dy) ** 0.5))
    ux, uy = dx / dist, dy / dist
    cur = 0
    while cur < dist:
        nxt = min(dist, cur + dash)
        draw.line([(x0 + ux * cur, y0 + uy * cur), (x0 + ux * nxt, y0 + uy * nxt)], fill=col, width=width)
        cur += dash + gap

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("scene_json", nargs="?", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "scene.json"))
    ap.add_argument("--out", default=None, help="Output PNG path")
    ap.add_argument("--scale", type=float, default=None, help="Override render scale")
    ap.add_argument("--qa-dir", default=None, help="Optional directory to emit overview + zoomed QA crops")
    args = ap.parse_args()

    scene_path = os.path.abspath(args.scene_json)
    base_dir = os.path.dirname(scene_path)
    out_png = os.path.abspath(args.out) if args.out else os.path.join(base_dir, "sitemap-figma-board.png")
    scene_js = os.path.join(base_dir, "scene-data.js")

    scene = json.load(open(scene_path, encoding="utf-8"))
    with open(scene_js, "w", encoding="utf-8") as f:
        f.write("window.__SCENE__ = ")
        json.dump(scene, f, ensure_ascii=False)
        f.write(";\n")

    out_scale = args.scale if args.scale else min(2.0, 29000.0 / float(scene["canvas"]["height"]), 6400.0 / float(scene["canvas"]["width"]))
    S = lambda v: int(round(v * out_scale))
    W, H = S(scene["canvas"]["width"]), S(scene["canvas"]["height"])
    canvas = Image.new("RGBA", (W, H), (235, 236, 239, 255))
    draw = ImageDraw.Draw(canvas)

    step = max(12, S(24))
    for y in range(0, H, step):
        for x in range(0, W, step):
            draw.point((x, y), fill=(199, 205, 216, 255))

    f_h1 = load_font(max(14, S(28)), True)
    f_sub = load_font(max(9, S(13.5)), False)
    f_sec = load_font(max(11, S(16)), True)
    f_tag = load_font(max(9, S(11.5)), True)
    f_lbl = load_font(max(9, S(13.5)), True)
    f_micro = load_font(max(8, S(10.5)), False)
    f_flag = load_font(max(8, S(10)), True)

    if scene.get("header"):
        hd = scene["header"]
        hx, hy, hw, hh = S(hd["x"]), S(hd["y"]), S(hd["width"]), S(104)
        draw_sharp_elevation(canvas, hx, hy, hw, hh, blur=10, dy=4, alpha=26)
        draw = ImageDraw.Draw(canvas)
        draw.rectangle([hx, hy, hx + hw, hy + hh], fill=(255, 255, 255, 255), outline=(15, 23, 42, 42), width=1)
        draw.text((hx + S(24), hy + S(18)), hd["title"], font=f_h1, fill=(15, 23, 42, 255))
        draw.text((hx + S(24), hy + S(62)), "   ·   ".join(hd.get("stats", [])), font=f_sub, fill=(71, 85, 105, 255))

    for sec in scene.get("sections", []):
        sx, sy, sw, sh = S(sec["x"]), S(sec["y"]), S(sec["width"]), S(sec["height"])
        draw_sharp_elevation(canvas, sx, sy, sw, sh, blur=8, dy=3, alpha=16)
        draw = ImageDraw.Draw(canvas)
        bg = tuple(sec.get("bgRgb", [250, 250, 252])) + (245,)
        bd = tuple(sec.get("borderRgb", [203, 213, 225])) + (255,)
        col = hex_to_rgb(sec.get("color", "#0F172A")) + (255,)
        draw.rectangle([sx, sy, sx + sw, sy + sh], fill=bg, outline=bd, width=1)
        sh_h = S(44)
        draw.rectangle([sx + 1, sy + 1, sx + sw - 1, sy + sh_h], fill=(255, 255, 255, 210))
        draw.line([(sx, sy + sh_h), (sx + sw, sy + sh_h)], fill=(15, 23, 42, 22), width=1)
        tw = int(draw.textlength(sec["code"], font=f_tag)) + S(16)
        draw.rectangle([sx + S(16), sy + S(10), sx + S(16) + tw, sy + S(34)], fill=col)
        draw.text((sx + S(24), sy + S(14)), sec["code"], font=f_tag, fill=(255, 255, 255, 255))
        draw.text((sx + S(26) + tw, sy + S(12)), f"{sec['title']}   ({sec.get('countLabel', '')})", font=f_sec, fill=(15, 23, 42, 255))

    elev_alpha = {"flat": 0, "paper": 34, "raised": 44, "floating": 56}
    for p in scene.get("pages", []):
        px, py = S(p["x"]), S(p["y"] + 32)
        pw, ph = S(p["width"]), S(p["displayH"])
        lx, ly = S(p["x"]), S(p["y"] + 4)
        draw.text((lx, ly), f"{p['num']} {p['label']}", font=f_lbl, fill=(15, 23, 42, 255))
        iw = S(22)
        draw.rectangle([px + pw - iw, ly, px + pw, ly + S(18)], fill=(255, 255, 255, 255), outline=(15, 23, 42, 90), width=1)
        draw.text((px + pw - iw + S(4), ly + S(2)), "[i]", font=f_micro, fill=(15, 23, 42, 255))

        img_path = os.path.join(base_dir, p["imgSrc"])
        if os.path.exists(img_path):
            rendered = apply_crop_and_fade(Image.open(img_path), pw, ph, p.get("crop", {}), p.get("fade", {}), out_scale)
            rw, rh = rendered.size
            draw_sharp_elevation(canvas, px, py, rw, rh, blur=12, dy=6, alpha=elev_alpha.get(p.get("elevation", "paper"), 34))
            canvas.alpha_composite(rendered, (px, py))
            draw = ImageDraw.Draw(canvas)
            draw.rectangle([px, py, px + rw, py + rh], outline=(15, 23, 42, 46), width=1)
            if p.get("isHub"):
                draw.rectangle([px, py, px + rw, py + S(4)], fill=hex_to_rgb(p.get("hubColor", "#2563EB")) + (255,))
            ub = p.get("unlocalized")
            if ub and (ub.get("internalCount", 0) > 0 or ub.get("externalCount", 0) > 0):
                by, bh = py + rh + S(8), S(26)
                draw_sharp_elevation(canvas, px, by, rw, bh, blur=6, dy=3, alpha=18)
                draw = ImageDraw.Draw(canvas)
                draw.rectangle([px, by, px + rw, by + bh], fill=(250, 248, 245, 255), outline=(180, 83, 9, 140), width=1)
                draw.rectangle([px, by, px + S(3), by + bh], fill=(217, 119, 6, 255))
                parts = []
                if ub.get("internalCount", 0) > 0: parts.append(f"站内 {ub['internalCount']}")
                if ub.get("externalCount", 0) > 0: parts.append(f"外链 {ub['externalCount']}")
                draw.text((px + S(8), by + S(6)), f"↗ 未本地化 · {' · '.join(parts)}", font=f_micro, fill=(120, 53, 15, 255))
                iw2 = S(20)
                draw.rectangle([px + rw - iw2 - S(4), by + S(4), px + rw - S(4), by + bh - S(4)], fill=(255, 255, 255, 255), outline=(15, 23, 42, 90), width=1)
                draw.text((px + rw - iw2 - S(1), by + S(5)), "[i]", font=f_micro, fill=(15, 23, 42, 255))

    for p in scene.get("pages", []):
        px, py, pw = S(p["x"]), S(p["y"] + 32), S(p["width"])
        hc = hex_to_rgb(p.get("hubColor", "#2563EB")) + (255,)
        crop_top = S(p.get("crop", {}).get("top", 0) or 0)
        for ov in p.get("overflows", []):
            ox, oy = px + pw, py + S(ov["topOffset"]) - crop_top
            ow, oh = S(ov["width"]), S(ov["height"])
            ov_path = os.path.join(base_dir, ov["imgSrc"])
            if os.path.exists(ov_path):
                rendered = apply_crop_and_fade(Image.open(ov_path), ow, oh, ov.get("crop", {}), ov.get("fade", {}), out_scale)
                rw, rh = rendered.size
                draw_sharp_elevation(canvas, ox, oy, rw, rh, blur=14, dy=7, alpha=44)
                canvas.alpha_composite(rendered, (ox, oy))
                draw = ImageDraw.Draw(canvas)
                if (ov.get("fade", {}).get("right", 0) or 0) > 0:
                    draw.line([(ox, oy), (ox + rw - S(30), oy)], fill=(15, 23, 42, 55), width=1)
                    draw.line([(ox, oy + rh), (ox + rw - S(30), oy + rh)], fill=(15, 23, 42, 55), width=1)
                else:
                    draw.rectangle([ox, oy, ox + rw, oy + rh], outline=(15, 23, 42, 55), width=1)
                draw.rectangle([ox, oy, ox + S(2), oy + rh], fill=hc)
                flag_txt = f"→ {ov['slideCount']}p (+{ov['overflowPx']}px){' …' if ov.get('truncated') else ''} [i]"
                fw, fh = int(draw.textlength(flag_txt, font=f_flag)) + S(10), S(18)
                draw.rectangle([ox, oy - fh, ox + fw, oy], fill=(15, 23, 42, 235))
                draw.text((ox + S(5), oy - fh + S(3)), flag_txt, font=f_flag, fill=(255, 255, 255, 255))

    for pin in scene.get("pins", []):
        px, py, pw, ph = S(pin["x"]), S(pin["y"]), S(pin.get("width", 260)), S(94)
        draw_sharp_elevation(canvas, px, py, pw, ph, blur=8, dy=4, alpha=24)
        draw = ImageDraw.Draw(canvas)
        draw.rectangle([px, py, px + pw, py + ph], fill=(255, 255, 255, 255), outline=(15, 23, 42, 48), width=1)
        draw.rectangle([px, py, px + S(4), py + ph], fill=hex_to_rgb(pin.get("color", "#475569")) + (255,))
        draw.text((px + S(14), py + S(14)), pin["title"], font=f_lbl, fill=(15, 23, 42, 255))
        draw.text((px + S(14), py + S(42)), pin.get("host", "")[:40], font=f_micro, fill=(37, 99, 235, 255))
        iw = S(22)
        draw.rectangle([px + pw - iw - S(10), py + S(12), px + pw - S(10), py + S(30)], fill=(255, 255, 255, 255), outline=(15, 23, 42, 90), width=1)
        draw.text((px + pw - iw - S(6), py + S(14)), "[i]", font=f_micro, fill=(15, 23, 42, 255))

    for bub in scene.get("unlocalizedBubbles", []):
        bx, by, bw, bh = S(bub["x"]), S(bub["y"]), S(bub.get("width", 444)), S(136)
        draw_sharp_elevation(canvas, bx, by, bw, bh, blur=10, dy=5, alpha=28)
        draw = ImageDraw.Draw(canvas)
        col = hex_to_rgb(bub.get("color", "#B45309")) + (255,)
        draw.rectangle([bx, by, bx + bw, by + bh], fill=(253, 250, 243, 255))
        draw_dashed(draw, bx, by, bx + bw, by, col, 2)
        draw_dashed(draw, bx + bw, by, bx + bw, by + bh, col, 2)
        draw_dashed(draw, bx + bw, by + bh, bx, by + bh, col, 2)
        draw.rectangle([bx, by, bx + S(4), by + bh], fill=col)
        draw.text((bx + S(14), by + S(12)), bub["title"].replace("◌ ", "↗ "), font=f_lbl, fill=(120, 53, 15, 255))
        draw.text((bx + S(14), by + S(42)), bub.get("summary", "")[:50], font=f_micro, fill=(146, 64, 14, 255))
        nt = bub.get("note", "")
        draw.text((bx + S(14), by + S(68)), nt[:36], font=f_micro, fill=(87, 83, 78, 255))
        if len(nt) > 36:
            draw.text((bx + S(14), by + S(90)), nt[36:72], font=f_micro, fill=(87, 83, 78, 255))
        iw = S(22)
        draw.rectangle([bx + bw - iw - S(10), by + S(12), bx + bw - S(10), by + S(30)], fill=(255, 255, 255, 255), outline=(15, 23, 42, 90), width=1)
        draw.text((bx + bw - iw - S(6), by + S(14)), "[i]", font=f_micro, fill=(15, 23, 42, 255))

    draw = ImageDraw.Draw(canvas)
    page_by_id = {p["id"]: p for p in scene.get("pages", [])}
    def pbox(pid):
        p = page_by_id.get(pid)
        if not p: return None
        l, t, w = S(p["x"]), S(p["y"] + 32), S(p["width"])
        h = max(20, S(p["displayH"] - (p.get("crop", {}).get("top", 0) or 0) - (p.get("crop", {}).get("bottom", 0) or 0)))
        bot_pad = S(44) if p.get("unlocalized") else S(4)
        return {"l": l, "r": l + w, "t": t, "b": t + h, "botY": t + h + bot_pad, "cx": l + w // 2, "headY": t + S(90), "sec": p.get("sectionId")}
    def has_below_in_sec(pid):
        p = page_by_id.get(pid)
        if not p: return False
        for q in scene.get("pages", []):
            if q["id"] != pid and q.get("sectionId") == p.get("sectionId") and q["y"] > p["y"] + 40:
                return True
        return False
    def port(x, y, col, r=4):
        draw.rectangle([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 255), outline=col, width=2)

    root_id = scene.get("rootId") or (scene["pages"][0]["id"] if scene.get("pages") else None)
    home = pbox(root_id) if root_id else None
    trunk_x = S(36)
    hubs = []
    for sec in scene.get("sections", []):
        hid = sec.get("hubId")
        if hid and hid != root_id:
            hubs.append((hid, hex_to_rgb(sec.get("color", "#334155")) + (255,)))
    if home and hubs:
        last_hb = pbox(hubs[-1][0])
        if last_hb:
            draw.line([(home["l"], home["headY"]), (trunk_x, home["headY"]), (trunk_x, last_hb["headY"])], fill=(51, 65, 85, 230), width=3)
            port(home["l"], home["headY"], (15, 23, 42, 255), 4)
            for hid, col in hubs:
                hb = pbox(hid)
                if not hb: continue
                draw.line([(trunk_x, hb["headY"]), (hb["l"] - 4, hb["headY"])], fill=col, width=3)
                port(trunk_x, hb["headY"], col, 3)

    for grp in scene.get("hubGroups", []):
        hb = pbox(grp["hub"])
        if not hb: continue
        col = hex_to_rgb(grp["color"]) + (220,)
        children = [pbox(c) for c in grp["children"] if pbox(c)]
        rows = []
        for cb in children:
            row = next((r for r in rows if abs(r[0]["t"] - cb["t"]) < S(60)), None)
            if row is None: row = []; rows.append(row)
            row.append(cb)
        bus_y0 = hb["t"] - S(42)
        for ri, row in enumerate(rows):
            r_bus = row[0]["t"] - S(42)
            max_cx = max(c["cx"] for c in row)
            if ri == 0:
                draw.line([(hb["cx"], hb["t"] - S(26)), (hb["cx"], bus_y0), (max_cx, bus_y0)], fill=col, width=2)
                port(hb["cx"], hb["t"] - S(26), col, 3)
            else:
                drop_x = hb["l"] - S(16)
                draw.line([(hb["l"], hb["headY"] + S(40)), (drop_x, hb["headY"] + S(40)), (drop_x, r_bus), (max_cx, r_bus)], fill=col, width=2)
                port(hb["l"], hb["headY"] + S(40), col, 3)
            for cb in row:
                draw.line([(cb["cx"], r_bus), (cb["cx"], cb["t"] - S(30))], fill=col, width=2)
                port(cb["cx"], r_bus, col, 2)

    for e_idx, edge in enumerate(scene.get("crossEdges", [])):
        a, b = pbox(edge["from"]), pbox(edge["to"])
        if not a or not b: continue
        col = hex_to_rgb(edge["color"]) + (240,)
        lane = edge.get("lane", e_idx)
        use_gutter = edge.get("route") == "right-gutter" or (a["t"] < b["t"] and has_below_in_sec(edge["from"]))
        if use_gutter:
            gx = W - S(34 + (lane % 4) * 16)
            ay = a["t"] - S(56 + (lane % 3) * 8)
            by = b["t"] - S(56 + (lane % 3) * 8)
            draw_dashed(draw, a["cx"], a["t"] - S(26), a["cx"], ay, col, 2)
            draw_dashed(draw, a["cx"], ay, gx, ay, col, 2)
            draw_dashed(draw, gx, ay, gx, by, col, 2)
            draw_dashed(draw, gx, by, b["cx"], by, col, 2)
            draw_dashed(draw, b["cx"], by, b["cx"], b["t"] - S(30), col, 2)
            port(a["cx"], a["t"] - S(26), col, 3)
            mx = gx - S(96)
            my = int(ay + (by - ay) * (0.28 + 0.22 * (lane % 3)))
        else:
            my = S(edge["viaY"])
            if a["t"] < b["t"]:
                draw_dashed(draw, a["cx"], a["botY"], a["cx"], my, col, 2)
                draw_dashed(draw, a["cx"], my, b["cx"], my, col, 2)
                draw_dashed(draw, b["cx"], my, b["cx"], b["t"] - S(30), col, 2)
                port(a["cx"], a["botY"], col, 3)
            else:
                draw_dashed(draw, a["cx"], a["t"] - S(26), a["cx"], my, col, 2)
                draw_dashed(draw, a["cx"], my, b["cx"], my, col, 2)
                draw_dashed(draw, b["cx"], my, b["cx"], b["botY"], col, 2)
                port(a["cx"], a["t"] - S(26), col, 3)
            mx = (a["cx"] + b["cx"]) // 2
        lbl = f"{edge['shortLabel']} [i]"
        lw, lh = int(draw.textlength(lbl, font=f_flag)) + S(14), S(22)
        mx = max(lw // 2 + S(12), min(W - lw // 2 - S(12), mx))
        draw.rectangle([mx - lw // 2, my - lh // 2, mx + lw // 2, my + lh // 2], fill=(255, 255, 255, 255), outline=(15, 23, 42, 70), width=1)
        draw.rectangle([mx - lw // 2, my - lh // 2, mx - lw // 2 + S(3), my + lh // 2], fill=col)
        draw.text((mx - lw // 2 + S(8), my - lh // 2 + S(4)), lbl, font=f_flag, fill=(15, 23, 42, 255))

    rgb = canvas.convert("RGB")
    rgb.save(out_png, "PNG", optimize=True)
    print(f"Rendered {out_png} ({W}x{H}, {os.path.getsize(out_png)/(1024*1024):.2f} MB)")

    if args.qa_dir:
        os.makedirs(args.qa_dir, exist_ok=True)
        rgb.resize((1200, int(rgb.height * 1200 / rgb.width)), Image.Resampling.LANCZOS).save(os.path.join(args.qa_dir, "qa-overview.jpg"), "JPEG", quality=90, subsampling=0)
        rgb.crop((0, 0, min(W, 2800), min(H, 1800))).save(os.path.join(args.qa_dir, "qa-top.jpg"), "JPEG", quality=92, subsampling=0)
        if len(scene.get("sections", [])) > 1:
            sy1 = S(scene["sections"][1]["y"])
            rgb.crop((0, sy1, min(W, 2400), min(H, sy1 + 1600))).save(os.path.join(args.qa_dir, "qa-sec1.jpg"), "JPEG", quality=92, subsampling=0)
            # True 1:1 native pixel crop of the first two cards in section 1 to verify text sharpness
            rgb.crop((0, sy1 + S(80), min(W, 1500), min(H, sy1 + S(80) + 1200))).save(os.path.join(args.qa_dir, "qa-1to1-sharpness.jpg"), "JPEG", quality=95, subsampling=0)

if __name__ == "__main__":
    main()
