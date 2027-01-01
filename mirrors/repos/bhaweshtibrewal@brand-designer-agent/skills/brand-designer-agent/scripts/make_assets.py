#!/usr/bin/env python3
"""Make the first set of brand images from your colours and one sentence, at the size each platform wants.

  make_assets.py brand.json --out kit/              one HTML file for each image and kit/index.html to look at all of them
  make_assets.py brand.json --out kit/ --render     also the PNG files, with the Chrome, Chromium or Edge on this computer
  make_assets.py brand.json --out kit/ --only og,youtube-thumbnail --render

brand.json: {"name": "Tidecount", "headline": "Know the tide before you leave", "sub": "...", "figure": "4 min",
             "background": "#F7F4EC", "ink": "#14213D", "accent": "#E4572E", "font": "Georgia", "logo": "logo.svg"}
Only name, headline, background, ink and accent are needed. "figure" makes one more layout with the number big.

Each image keeps its words inside the part the platform shows, picks a text colour that can be read and makes the headline as large
as the space allows. It FAILS an image whose words would be too small on a phone, and says how large they are.

It does NOT see taste or whether your font is on this computer (a missing font falls back to a plain one). It draws no logo: it places
your file. The phone sizes are a rule of thumb. No network, standard library only. It never installs a browser.
Exit code: 0 all fine, 1 an image failed, 2 bad input or nothing made.
"""
import argparse
import base64
import datetime
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from asset_check import contrast, image_size, load_sizes  # noqa: E402

# key: (left, top, right, bottom of the part for words, width in px it has on a phone, side for the pattern)
FRAMES = {
    "og": ((72, 64, 72, 64), 340, "right"),
    "linkedin-banner": ((470, 48, 60, 48), 360, "right"),
    "linkedin-company-cover": ((300, 34, 48, 34), 360, "right"),
    "linkedin-post-portrait": ((84, 84, 84, 84), 360, "bottom"),
    "instagram-story": ((84, 270, 84, 360), 360, "bottom"),
    "x-header": ((440, 90, 64, 90), 360, "right"),
    "youtube-thumbnail": ((64, 56, 64, 56), 340, "right"),
    "youtube-banner": ((520, 520, 520, 520), 610, "right"),
}
MIN_HEADLINE, MIN_SMALL = 15, 9.5  # px on a phone: a rule of thumb
BROWSERS = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "msedge", "chrome",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]


def die(message):
    print("make_assets: " + message, file=sys.stderr)
    sys.exit(2)


def rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def mix(a, b, share):
    return "#" + "".join(f"{round(x * (1 - share) + y * share):02X}" for x, y in zip(rgb(a), rgb(b)))


def readable(colour, ground, need=4.5):
    """The colour itself, or the nearest darker or lighter one that can be read on the ground."""
    for step in range(0, 21):
        for end in ("#000000", "#FFFFFF"):
            c = mix(colour, end, step / 20)
            if contrast(c, ground) >= need:
                return c
    return "#000000"


def load_brand(path):
    try:
        brand = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeDecodeError) as exc:
        die(f"cannot read {path} ({type(exc).__name__})")
    except ValueError as exc:
        die(f"{path} is not valid JSON: {exc}")
    if not isinstance(brand, dict):
        die(f"{path} must hold one object with name, headline, background, ink and accent")
    for key in ("name", "headline"):
        if not isinstance(brand.get(key), str) or not brand[key].strip():
            die(f"{path}: '{key}' is missing or empty")
    for key in ("background", "ink", "accent"):
        value = str(brand.get(key, "")).strip()
        if re.fullmatch(r"#[0-9A-Fa-f]{3}", value):
            value = "#" + "".join(c * 2 for c in value[1:])
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", value):
            die(f"{path}: '{key}' must be a colour such as #14213D, not '{value}'")
        brand[key] = value.upper()
    for key in ("sub", "figure", "font", "logo"):
        brand[key] = str(brand.get(key) or "").strip()
    if re.search(r"[<>{};\"\\]", brand["font"]):
        die(f"{path}: 'font' is one font name")
    if brand["logo"]:
        file = Path(path).parent / brand["logo"]
        kind = {".svg": "svg+xml", ".png": "png", ".jpg": "jpeg", ".jpeg": "jpeg", ".webp": "webp"}.get(file.suffix.lower())
        if not kind or not file.is_file():
            die(f"{path}: the logo {brand['logo']} is not an svg, png, jpg or webp file next to it")
        brand["logo"] = f"data:image/{kind};base64," + base64.b64encode(file.read_bytes()).decode()
    return brand


def pattern(seed, w, h, cell, colours):
    """Quarter circles, discs and squares on a grid. The same name gives the same pattern, each image another part of it."""
    bits = int(hashlib.sha256(seed.encode()).hexdigest(), 16)
    out, cols, rows = [], max(1, round(w / cell)), max(1, round(h / cell))
    cw, ch = w / cols, h / rows
    for i in range(cols * rows):
        bits = (bits * 0x5851f42d4c957f2d + 0x14057b7ef767814f) % (1 << 256)
        pick, x, y, r = (bits >> 40) % 9, (i % cols) * cw, (i // cols) * ch, min(cw, ch)
        a, b = colours[(bits >> 50) % len(colours)], colours[(bits >> 60) % len(colours)]
        b = b if b != a else colours[(colours.index(a) + 1) % len(colours)]
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{cw + .6:.1f}" height="{ch + .6:.1f}" fill="{a}"/>')
        corner = [(x, y, 1, 1), (x + cw, y, -1, 1), (x + cw, y + ch, -1, -1), (x, y + ch, 1, -1)][(bits >> 70) % 4]
        if pick < 5:
            cx, cy, sx, sy = corner
            sweep = 1 if sx * sy > 0 else 0
            out.append(f'<path d="M{cx:.1f} {cy:.1f}h{sx * r:.1f}A{r:.1f} {r:.1f} 0 0 {sweep} {cx:.1f} {cy + sy * r:.1f}z" fill="{b}"/>')
        elif pick < 7:
            out.append(f'<circle cx="{x + cw / 2:.1f}" cy="{y + ch / 2:.1f}" r="{r * .5:.1f}" fill="{b}"/>')
        elif pick == 7:
            out.append(f'<circle cx="{x + cw / 2:.1f}" cy="{y + ch / 2:.1f}" r="{r * .22:.1f}" fill="{b}"/>')
    return f'<svg class="art" width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-hidden="true">{"".join(out)}</svg>'


PAGE = """<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{key} {look}</title><style>
*{{box-sizing:border-box;margin:0}}html,body{{width:{w}px;height:{h}px;overflow:hidden}}
body{{position:relative;background:{ground};color:{text};font-family:{font};-webkit-font-smoothing:antialiased}}
.art{{position:absolute;{art_at}}}
.words{{position:absolute;left:{x}px;top:{y}px;width:{bw}px;height:{bh}px;display:flex;flex-direction:column;justify-content:{just};gap:{gap}px}}
.head{{font-weight:{weight};line-height:1.04;letter-spacing:-.022em;text-wrap:balance;overflow-wrap:normal}}
.figure{{font-weight:{weight};line-height:.86;letter-spacing:-.045em;color:{accent_text};white-space:nowrap}}
.sub{{font-size:{small}px;line-height:1.32;max-width:34em;color:{soft}}}
.name{{display:flex;align-items:center;gap:{small_half}px;font-size:{small}px;font-weight:650;line-height:1.1;letter-spacing:-.01em}}
.name img{{height:{logo}px;width:auto;display:block}}.dot{{width:{dot}px;height:{dot}px;border-radius:50%;background:{accent}}}
.guide{{display:none;position:absolute;left:{x}px;top:{y}px;width:{bw}px;height:{bh}px;outline:3px dashed #FF00AA}}
html.guides .guide{{display:block}}
</style></head><body>{art}<div class="words" id="words">{inner}</div><div class="guide"></div><script>
(function(){{var box=document.getElementById('words'),h=box.querySelector('.head'),f=box.querySelector('.figure'),lo=8,hi={max_head};
function fits(){{return box.scrollHeight<=box.clientHeight+1&&h.scrollWidth<=box.clientWidth+1&&(!f||f.scrollWidth<=box.clientWidth+1)}}
if(f){{var a=20,b={max_fig};h.style.fontSize='{fig_head}px';while(b-a>1){{var m=(a+b)/2;f.style.fontSize=m+'px';fits()?a=m:b=m}}f.style.fontSize=a+'px';lo={fig_head}}}
else{{while(hi-lo>.5){{var n=(lo+hi)/2;h.style.fontSize=n+'px';fits()?lo=n:hi=n}}h.style.fontSize=lo+'px'}}
var e=document.documentElement;e.setAttribute('data-head',lo.toFixed(1));e.setAttribute('data-fits',fits()?'yes':'no');
if(location.hash==='#guides')e.className='guides'}})();
</script></body></html>"""


def build(brand, key, look, size):
    (w, h), ((left, top, right, bottom), shown, side) = size, FRAMES[key]
    bg, ink, accent = brand["background"], brand["ink"], brand["accent"]
    small = max(round(w / shown * 11.5), 14)
    wide = w / h >= 3
    if look == "accent":
        ground, text = accent, max((ink, bg, "#FFFFFF", "#111111", "#000000"), key=lambda c: (contrast(c, accent) >= 4.5, c in (ink, bg), contrast(c, accent)))
        colours = [mix(accent, text, .14), mix(accent, text, .3), text, mix(accent, bg, .55)]
    elif look == "dark":
        ground = ink if contrast(ink, "#FFFFFF") >= contrast(bg, "#FFFFFF") else bg
        text = bg if ground == ink else ink
        colours = [accent, mix(ground, text, .16), text, mix(accent, ground, .45)]
    else:
        ground, text = bg, ink
        colours = [accent, mix(bg, ink, .1), ink, mix(accent, bg, .55)]
    x, y, bw, bh = left, top, w - left - right, h - top - bottom
    if side == "right":
        art_w = round(min(h * (1.0 if not wide else 1.5), w * .34)) if key != "youtube-banner" else 420
        art_h = h if key != "youtube-banner" else 423
        cell = art_h / (3 if not wide else 2)
        art_w = round(max(1, round(art_w / cell)) * cell)
        art = pattern(brand["name"] + key + look, art_w, art_h, cell, colours)
        art_at = "right:0;top:0" if key != "youtube-banner" else f"right:{(w - 1546) // 2}px;top:{(h - 423) // 2}px"
        if key == "youtube-banner":
            y, bh = (h - 423) // 2 + 30, 363
        bw = w - left - art_w - round(small * 1.8) - (right if key == "youtube-banner" else 0)
    else:
        cell = w / 4
        art_h = round(cell * 2)
        art = pattern(brand["name"] + key + look, w, art_h, cell, colours)
        art_at = "left:0;bottom:0"
        bh = min(bh, h - top - art_h - round(small * 2.2))
    esc = lambda s: html.escape(s, quote=True)  # noqa: E731
    mark = f'<img src="{brand["logo"]}" alt="">' if brand["logo"] else '<span class="dot"></span>'
    name = f'<div class="name">{mark}<span>{esc(brand["name"])}</span></div>'
    head = f'<div class="head">{esc(brand["headline"])}</div>'
    sub = f'<div class="sub">{esc(brand["sub"])}</div>' if brand["sub"] and not wide else ""
    figure = f'<div class="figure">{esc(brand["figure"])}</div>' if look == "figure" else ""
    fig_head = round(small * 1.9)
    page = PAGE.format(
        key=key, look=look, w=w, h=h, ground=ground, text=text, font=(f"'{brand['font']}'," if brand["font"] else "") + "ui-sans-serif,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif",
        art_at=art_at, x=x, y=y, bw=bw, bh=bh, just="space-between" if key != "linkedin-company-cover" else "center", gap=round(small * .7), weight=700, accent=accent if contrast(accent, ground) > 1.6 else text,
        accent_text=readable(accent, ground, 3), small=small, small_half=round(small * .5), soft=readable(mix(text, ground, .22), ground), logo=round(small * 1.7), dot=round(small * .8),
        art=art, inner=(name + f"<div>{figure}{head}</div>" + sub) if not wide else (head + (name if key != "linkedin-company-cover" else "")), max_head=round(h * (.34 if not wide else .5)), max_fig=round(h * .6), fig_head=fig_head)
    return page, {"key": key, "look": look, "w": w, "h": h, "shown": shown, "small": small, "has_small": True, "ground": ground, "text": text}


def browser():
    for b in BROWSERS:
        found = shutil.which(b) or (b if os.path.isfile(b) else None)
        if found:
            return found
    return None


def chrome(exe, *flags):
    """One run in a throw-away profile. The page is ours, holds no link and may load nothing."""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        try:
            r = subprocess.run([exe, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
                                "--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND", "--force-device-scale-factor=1", f"--user-data-dir={profile}", *flags],
                               capture_output=True, timeout=60)
            return r.stdout.decode("utf-8", "replace")
        except (OSError, subprocess.TimeoutExpired):
            return ""


def board(brand, made, out):
    cells = "".join(f'<figure><div class="f" style="--w:{m["w"]};--h:{m["h"]}"><iframe src="{m["file"]}" width="{m["w"]}" height="{m["h"]}" title="{m["key"]} {m["look"]}" loading="lazy"></iframe></div>'
                    f'<figcaption>{m["key"]}, {m["look"]}: {m["w"]} x {m["h"]}</figcaption></figure>' for m in made)
    (out / "index.html").write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{html.escape(brand['name'])}: image kit</title><style>
body{{margin:0;padding:32px 20px;background:#ECECEA;color:#1A1A1A;font:15px/1.5 ui-sans-serif,-apple-system,'Segoe UI',Arial,sans-serif}}h1{{font-size:24px;margin:0 0 4px}}p{{margin:0 0 24px;color:#4A4A4A}}
main{{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-start}}figure{{margin:0}}.f{{--s:calc(360 / var(--w));width:360px;height:calc(var(--h) * var(--s) * 1px);overflow:hidden;background:#fff}}
iframe{{border:0;transform:scale(var(--s));transform-origin:0 0}}figcaption{{margin-top:8px;font-size:13px;color:#4A4A4A}}</style></head><body><h1>{html.escape(brand['name'])}</h1>
<p>Every image at the width a phone shows. If you cannot read it here, your reader cannot read it there.</p><main>{cells}</main></body></html>""", encoding="utf-8")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("brand")
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default="")
    ap.add_argument("--render", action="store_true")
    args = ap.parse_args(argv)
    brand = load_brand(args.brand)
    keys = [k.strip() for k in args.only.split(",") if k.strip()] or list(FRAMES)
    unknown = [k for k in keys if k not in FRAMES]
    if unknown:
        die(f"--only: no layout for {', '.join(unknown)}. There are: {', '.join(FRAMES)}")
    if contrast(brand["ink"], brand["background"]) < 4.5:
        die(f"ink {brand['ink']} on background {brand['background']} has a contrast of {contrast(brand['ink'], brand['background']):.2f}:1. "
            f"Words need 4.5:1. The nearest ink that works: {readable(brand['ink'], brand['background'])}")
    out = Path(args.out)
    if out.exists() and (not out.is_dir() or any(out.iterdir())):
        kept = out.with_name(out.name + "-before-" + datetime.datetime.now().strftime("%Y%m%d-%H%M%S"))
        out.rename(kept)
        print(f"The earlier files are kept in {kept}")
    out.mkdir(parents=True, exist_ok=True)
    sizes, made = load_sizes(), []
    for key in keys:
        for look in ["light", "dark", "accent"] + (["figure"] if brand["figure"] and sizes[key][0] / sizes[key][1] < 3 and key != "youtube-banner" else []):
            page, info = build(brand, key, look, sizes[key])
            info["file"] = f"{key}-{look}.html"
            (out / info["file"]).write_text(page, encoding="utf-8")
            made.append(info)
    board(brand, made, out)
    exe = browser()
    if not exe:
        print(f"{len(made)} images as HTML in {out}. Open {out / 'index.html'}. No Chrome, Chromium or Edge found, so nothing was measured and no PNG was made.")
        return 1 if args.render else 0
    failed = 0
    for m in made:
        url = (out / m["file"]).resolve().as_uri()
        window = f"--window-size={m['w']},{m['h']}"
        dom = chrome(exe, window, "--dump-dom", url)
        got = re.search(r'data-head="([\d.]+)" data-fits="(yes|no)"', dom)
        problems = []
        if not got:
            problems.append("the browser gave no answer, so nothing was measured")
        else:
            size = float(got.group(1)) * m["shown"] / m["w"]
            m["phone"] = size
            if got.group(2) == "no":
                problems.append("the words do not fit")
            if size < MIN_HEADLINE:
                problems.append(f"the headline is {size:.0f} px on a phone, it needs {MIN_HEADLINE}. Use fewer words")
        if args.render and not problems:
            png = out / f"{m['key']}-{m['look']}-{m['w']}x{m['h']}.png"
            chrome(exe, window, f"--screenshot={png.resolve()}", url)
            if not png.is_file() or tuple(image_size(png.read_bytes())[:2]) != (m["w"], m["h"]):
                problems.append("no PNG of the right size came out")
        failed += bool(problems)
        print(f"{'FAIL' if problems else 'ok  '}  {m['key']:<24}{m['look']:<8}{m['w']} x {m['h']}   " + ("; ".join(problems) or f"headline {m['phone']:.0f} px on a phone, contrast {contrast(m['text'], m['ground']):.1f}:1"))
    print(f"{len(made)} images, {failed} failed. Look at {out / 'index.html'} before you use one.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
