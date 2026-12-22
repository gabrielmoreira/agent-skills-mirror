#!/usr/bin/env python3
"""Build the HTML for a full e-commerce set from kit.json: detail pages, ad variants and an overview.

Usage:
    python3 scripts/build_set.py kit.json            # writes <kit dir>/out/html/*.html + jobs.json
    node scripts/render.mjs <kit dir>/out             # renders them to PNG

Every picture on a page is a whole photo that Nano Banana 3 produced. This script only sets type,
prices, buttons and badges on top. It never cuts a product out and pastes it on a background with a
drawn shadow: that is what makes a set look "composited". Field reference: references/kit.md.
"""
import json, os, sys

kit_path = os.path.abspath(sys.argv[1])
ROOT = os.path.dirname(kit_path)
K = json.load(open(kit_path, encoding='utf-8'))
OUT = os.path.join(ROOT, 'out', 'html')
os.makedirs(OUT, exist_ok=True)
IMG = K['images']
TH = K.get('theme', {})
INK, INK2 = TH.get('ink', '#EEE7DB'), TH.get('ink2', 'rgba(238,231,219,.72)')
ACC, DARK = TH.get('accent', '#BE9B63'), TH.get('dark', '#1F1B17')
LIGHT_INK, LIGHT_ACC = TH.get('light_ink', '#221E1A'), TH.get('light_accent', '#8A6A3A')
F = {**{'serif': 'Noto Serif SC', 'sans': 'Noto Sans SC', 'latin': 'Cormorant Garamond'}, **TH.get('fonts', {})}
BRAND = K.get('brand', {})
CUR = K.get('currency', '¥')


def src(key):
    return 'file://' + os.path.join(ROOT, IMG[key])


FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='
         + '&family='.join(x.replace(' ', '+') + ax for x, ax in [(F['serif'], ':wght@400;600;700'), (F['sans'], ':wght@300;400;500'),
                                                                     (F['latin'], ':ital,wght@0,500;1,500')])
         + '&display=block">')

CSS = f"""
:root{{--ink:{INK};--ink2:{INK2};--brass:{ACC}}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:%(w)dpx;height:%(h)dpx;overflow:hidden;background:#1a1714}}
body{{position:relative;font-family:"{F['sans']}",sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}}
.light{{--ink:{LIGHT_INK};--ink2:rgba(34,30,26,.66);--brass:{LIGHT_ACC}}}
.full{{position:absolute;inset:0;width:100%%;height:100%%;object-fit:cover}}
.shade{{position:absolute;inset:0}}
.serif{{font-family:"{F['serif']}",serif}}
.latin{{font-family:"{F['latin']}",serif;font-style:italic;letter-spacing:.06em}}
.eyebrow{{display:flex;align-items:center;gap:22px;font-size:30px;color:var(--brass)}}
.eyebrow i{{display:block;width:64px;height:1.5px;background:var(--brass)}}
.eyebrow b{{font-family:"{F['sans']}";font-weight:400;font-size:24px;letter-spacing:.32em;color:var(--ink2)}}
h1{{font-family:"{F['serif']}",serif;font-weight:600;letter-spacing:.06em;line-height:1.28}}
.sub{{font-weight:300;letter-spacing:.08em;line-height:1.85;color:var(--ink2)}}
.foot{{position:absolute;left:96px;right:96px;bottom:64px;display:flex;justify-content:space-between;font-size:22px;letter-spacing:.3em;color:var(--ink2)}}
.foot .brand{{font-family:"{F['serif']}";letter-spacing:.42em}}
.foot .brand em{{font-family:"{F['latin']}";font-style:normal;letter-spacing:.3em;margin-left:14px}}
.btn{{display:inline-flex;align-items:center;height:84px;padding:0 46px;border:1.5px solid var(--ink);border-radius:42px;font-size:30px;letter-spacing:.3em;color:var(--ink)}}
.btn.solid{{background:var(--ink);color:{DARK}}}
.light .btn.solid{{color:#F3EEE6}}
.price{{font-family:"{F['latin']}",serif;font-size:76px;line-height:1}}
.price small{{font-family:"{F['sans']}";font-size:28px;margin-right:6px;font-weight:300}}
.note{{font-size:18px;letter-spacing:.12em;color:var(--ink2);opacity:.75}}
.badge{{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:50%%;border:1.5px solid var(--brass);color:var(--brass);background:rgba(20,17,14,.35)}}
.badge .l1{{font-size:24px;letter-spacing:.3em}}
.badge .l2{{font-family:"{F['serif']}";font-size:44px;font-weight:600;margin-top:6px;color:var(--ink)}}
"""
TOP = '<div class="shade" style="background:linear-gradient(180deg,rgba(16,13,10,.55) 0%,rgba(16,13,10,0) 38%)"></div>'
BOT = '<div class="shade" style="background:linear-gradient(0deg,rgba(14,11,9,.78) 0%,rgba(14,11,9,0) 30%)"></div>'
LSH = ('<div class="shade" style="background:linear-gradient(180deg,rgba(246,242,235,.55) 0%,rgba(246,242,235,0) 34%),'
       'linear-gradient(0deg,rgba(246,242,235,.82) 0%,rgba(246,242,235,0) 26%)"></div>')
jobs = []


def page(name, w, h, body, light=False):
    html = (f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>{CSS % {"w": w, "h": h}}</style></head>'
            f'<body class="{"light" if light else ""}">{body}</body></html>')
    open(os.path.join(OUT, name + '.html'), 'w', encoding='utf-8').write(html)
    jobs.append({'name': name, 'w': w, 'h': h, 'group': 'ads' if name.startswith('ad-') else 'pages'})


def eyebrow(e):
    return f'<div class="eyebrow"><span class="latin">{e[0]}</span><i></i><b>{e[1]}</b></div>' if e else ''


def foot(n, total):
    return (f'<div class="foot"><span class="brand">{BRAND.get("local", "")}<em>{BRAND.get("latin", "")}</em></span>'
            f'<span>{n:02d} / {total:02d}</span></div>')


def head(p, top=150, size=100, center=False):
    al = 'left:0;right:0;text-align:center' if center else 'left:120px'
    sub = f'<p class="sub" style="font-size:30px;margin-top:36px">{p["sub"]}</p>' if p.get('sub') else ''
    return (f'<div style="position:absolute;{al};top:{top}px">{eyebrow(p.get("eyebrow"))}'
            f'<h1 style="font-size:{p.get("size", size)}px;margin-top:52px">{p["title"]}</h1>{sub}</div>')


def price_block(prices):
    out = []
    for label, v in prices:
        lab = f'<div class="note" style="margin-bottom:14px;opacity:1">{label}</div>' if label else ''
        out.append(f'<div>{lab}<div class="price"><small>{CUR}</small>{v}</div></div>')
    return '<div style="display:flex;gap:70px">' + ''.join(out) + '</div>'


def bottom_bar(p):
    if not p.get('prices') and not p.get('cta'):
        return ''
    cta = f'<span class="btn {"solid" if p.get("cta_solid", True) else ""}">{p["cta"]}</span>' if p.get('cta') else '<span></span>'
    return (f'<div style="position:absolute;left:120px;right:120px;bottom:150px;display:flex;justify-content:space-between;align-items:flex-end">'
            f'{price_block(p.get("prices", []))}{cta}</div>')


# ---------- detail pages (3:4, 1500x2000) ----------
W, H = 1500, 2000
pages = K['pages']
for n, p in enumerate(pages, start=1):
    t, light = p['type'], p.get('light', False)
    name = f'page-{n:02d}-{p.get("slug", t)}'
    shade = LSH if light else TOP + BOT
    body = ''
    if t in ('hero', 'feature', 'cta'):
        body = f'<img class="full" src="{src(p["image"])}" style="object-position:{p.get("focus", "50% 50%")}">' + shade
        if p.get('pos') == 'bottom':
            body += (f'<div style="position:absolute;left:120px;bottom:200px">{eyebrow(p.get("eyebrow"))}'
                     f'<h1 style="font-size:{p.get("size", 104)}px;margin-top:48px">{p["title"]}</h1>'
                     + (f'<p class="sub" style="font-size:30px;margin-top:34px">{p["sub"]}</p>' if p.get('sub') else '') + '</div>')
        else:
            body += head(p, size=118 if t == 'hero' else 100, center=p.get('center', False))
        if p.get('notes'):
            cols = ''.join(f'<div><div class="latin" style="color:var(--brass);font-size:30px">{a}</div>'
                           f'<div class="serif" style="font-size:44px;margin:14px 0 12px">{b}</div>'
                           f'<p class="sub" style="font-size:24px">{c}</p></div>' for a, b, c in p['notes'])
            body += f'<div style="position:absolute;left:120px;right:120px;bottom:170px;display:grid;grid-template-columns:repeat({len(p["notes"])},1fr);gap:40px">{cols}</div>'
        if p.get('items'):
            cols = ''.join(f'<div><div class="latin" style="color:var(--brass);font-size:28px">{a}</div><div class="serif" style="font-size:40px;margin-top:8px">{b}</div></div>' for a, b in p['items'])
            body += f'<div style="position:absolute;left:250px;right:250px;bottom:190px;display:grid;grid-template-columns:repeat({len(p["items"])},1fr);text-align:center">{cols}</div>'
        body += bottom_bar(p)
        if p.get('note'):
            body += f'<p class="note" style="position:absolute;left:0;right:0;bottom:96px;text-align:center">{p["note"]}</p>'
    elif t == 'compare':  # two whole photos side by side (e.g. lit / lid on), same framing
        half = W // 2
        for i, (key, lab) in enumerate(zip(p['images'], p['labels'])):
            body += (f'<div style="position:absolute;left:{i * half}px;top:0;width:{half}px;height:{H}px;overflow:hidden">'
                     f'<img src="{src(key)}" style="position:absolute;height:{H * 1.18:.0f}px;left:50%;top:{-H * 0.12:.0f}px;transform:translateX(-50%)"></div>')
        body += f'<div style="position:absolute;left:{half}px;top:0;width:1.5px;height:{H}px;background:rgba(238,231,219,.25)"></div>' + TOP + BOT + head(p, size=92)
        for i, (a, b) in enumerate(p['labels']):
            body += (f'<div style="position:absolute;left:{i * half}px;width:{half}px;bottom:190px;text-align:center">'
                     f'<div class="latin" style="font-size:34px;color:var(--brass)">{a}</div><div class="serif" style="font-size:38px;margin-top:10px">{b}</div></div>')
    elif t == 'spec':
        rows = ''.join(f'<div style="display:grid;grid-template-columns:200px 1fr;gap:30px;padding:20px 0;border-bottom:1px solid rgba(238,231,219,.16)">'
                       f'<span style="font-size:26px;letter-spacing:.2em;color:var(--ink2)">{k}</span><span class="serif" style="font-size:30px;line-height:1.6">{v}</span></div>' for k, v in p['rows'])
        body = (f'<img class="full" src="{src(p["image"])}">' + head(p, size=92)
                + f'<div style="position:absolute;left:120px;right:120px;top:{p.get("table_top", 880)}px;border-top:1px solid rgba(238,231,219,.3)">{rows}</div>'
                + (f'<p class="note" style="position:absolute;left:120px;bottom:150px">{p["note"]}</p>' if p.get('note') else ''))
    else:
        sys.exit(f'unknown page type: {t}')
    page(name, W, H, body + foot(n, len(pages)), light)

# ---------- ad variants: ratio x background x headline x price ----------
A = K['ads']
SIZES = {'3x4': (1500, 2000), '1x1': (1500, 1500), '9x16': (1080, 1920)}
for v in A['variants']:
    ratio, bgk, hk, pk = v
    w, h = SIZES[ratio]
    bg = A['backgrounds'][bgk]
    light = bg.get('light', False)
    title, latin = A['headlines'][hk]
    big = {'3x4': 112, '1x1': 96, '9x16': 92}[ratio]
    pad = 84 if ratio == '9x16' else 110
    top = {'3x4': 150, '1x1': 110, '9x16': 190}[ratio]
    focus = bg.get('focus', {}).get(ratio, '50% 50%')
    promo = pk == 'P1'
    pr = A.get('promo', {})
    price = (f'<div><div class="note" style="margin-bottom:12px;opacity:1;text-decoration:line-through">{CUR}{pr.get("was", A["price"])}</div>'
             f'<div class="price"><small>{pr.get("label", "")} {CUR}</small>{pr["price"]}</div></div>') if promo else f'<div class="price"><small>{CUR}</small>{A["price"]}</div>'
    badge = ''
    if promo and pr.get('badge'):
        bs = 200 if ratio == '9x16' else 230
        badge = f'<div class="badge" style="right:{pad}px;top:{top}px;width:{bs}px;height:{bs}px"><span class="l1">{pr["badge"][0]}</span><span class="l2">{pr["badge"][1]}</span></div>'
    body = (f'<img class="full" src="{src(bg["image"])}" style="object-position:{focus}">' + (LSH if light else TOP + BOT) + badge
            + f'<div style="position:absolute;left:{pad}px;top:{top}px">{eyebrow([latin, BRAND.get("local", "")])}<h1 style="font-size:{big}px;margin-top:44px">{title}</h1></div>'
            + f'<div style="position:absolute;left:{pad}px;right:{pad}px;bottom:{pad + 20}px;display:flex;justify-content:space-between;align-items:flex-end">{price}<span class="btn solid">{A.get("cta", "")}</span></div>')
    page(f'ad-{len([j for j in jobs if j["group"] == "ads"]) + 1:02d}_{ratio}_{bgk}_{hk}_{pk}', w, h, body, light)
if A.get('white'):  # platform main image: a white-studio photo from Nano Banana 3, no text
    page(f'ad-{len([j for j in jobs if j["group"] == "ads"]) + 1:02d}_1x1_white_main', 1500, 1500, f'<img class="full" src="{src(A["white"])}">')

json.dump(jobs, open(os.path.join(OUT, 'jobs.json'), 'w'), indent=1)
print(f'{len(jobs)} pages -> {OUT}')
