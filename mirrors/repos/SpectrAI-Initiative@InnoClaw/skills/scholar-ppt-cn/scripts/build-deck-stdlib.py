#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Scholar PPT CN v3.5.1 — zero-dependency editable PPTX writer.
Usage: python3 build_deck.py plan.json deck.pptx
"""
import json, sys, os, re, html, zipfile, math

PLAN = sys.argv[1] if len(sys.argv) > 1 else "plan.json"
OUT = sys.argv[2] if len(sys.argv) > 2 else "deck.pptx"
plan = json.load(open(PLAN, encoding="utf-8"))
meta = plan.get("meta", {})
colors = plan.get("theme", {}).get("colors", {})
fonts = plan.get("theme", {}).get("fonts", {})

def col(key, default):
    return str(colors.get(key, default)).lstrip("#").upper()

PRIMARY = col("primary", "1F3A5F")
ACCENT  = col("accent",  "C8553D")
INK     = col("ink",     "1A1A1A")
MUTED   = col("muted",   "6B7280")
PAPER   = col("paper",   "F7F4EE")
CARD    = col("card",    "FFFFFF")
RULE    = col("rule",    "D9D4C9")
FONT    = fonts.get("body", "Microsoft YaHei")
FONT_T  = fonts.get("title", FONT)

SW, SH = 12192000, 6858000          # 16:9
E = lambda inch: int(round(inch * 914400))
def esc(s): return html.escape(str(s), quote=True)

_nid = [100]
def nid():
    _nid[0] += 1
    return _nid[0]

def width_em(s):
    return sum(1.0 if ord(ch) > 0x2e80 else 0.55 for ch in str(s))

def fit_size(text, base, w, h, floor=12, ceil=44):
    """Shrink only when needed; never shrink below floor."""
    size = min(base, ceil)
    while size > floor:
        per_line = max(1.0, w / (size / 72.0))
        lines = max(1, math.ceil(width_em(text) / per_line))
        if lines * size * 1.28 / 72.0 <= h:
            return size
        size -= 1
    return floor

def tx(x, y, w, h, lines, size=20, color=INK, bold=False, align="l", font=FONT):
    if isinstance(lines, str):
        lines = [lines]
    al = {"l": "l", "c": "ctr", "r": "r"}[align]
    paras = []
    for ln in lines:
        paras.append(
            '<a:p><a:pPr algn="%s"/>'
            '<a:r><a:rPr lang="zh-CN" sz="%d" b="%d" dirty="0">'
            '<a:solidFill><a:srgbClr val="%s"/></a:solidFill>'
            '<a:latin typeface="%s"/><a:ea typeface="%s"/><a:cs typeface="%s"/>'
            '</a:rPr><a:t>%s</a:t></a:r></a:p>'
            % (al, int(round(size * 100)), 1 if bold else 0, color, esc(font), esc(font), esc(font), esc(ln))
        )
    return ('<p:sp><p:nvSpPr><p:cNvPr id="%d" name="text"/><p:cNvSpPr txBox="1"/>'
            '<p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm>'
            '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr>'
            '<p:txBody><a:bodyPr wrap="square" lIns="27432" tIns="18288" rIns="27432" bIns="18288" anchor="t"/>'
            '<a:lstStyle/>%s</p:txBody></p:sp>' % (nid(), E(x), E(y), E(w), E(h), ''.join(paras)))

def box(x, y, w, h, fill, line=None, roundrect=False):
    geom = "roundRect" if roundrect else "rect"
    ln = '<a:ln w="12700"><a:solidFill><a:srgbClr val="%s"/></a:solidFill></a:ln>' % line if line else '<a:ln><a:noFill/></a:ln>'
    return ('<p:sp><p:nvSpPr><p:cNvPr id="%d" name="shape"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm>'
            '<a:prstGeom prst="%s"><a:avLst/></a:prstGeom>'
            '<a:solidFill><a:srgbClr val="%s"/></a:solidFill>%s</p:spPr>'
            '<p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody></p:sp>'
            % (nid(), E(x), E(y), E(w), E(h), geom, fill, ln))

def bar(x, y, w, color=ACCENT, h=0.045):
    return box(x, y, w, h, color)

# ---------- media ----------
media = []
def image_name(path):
    if not path or not os.path.exists(str(path)):
        return None
    ext = str(path).rsplit(".", 1)[-1].lower()
    if ext not in ("png", "jpg", "jpeg", "gif"):
        return None
    name = "image%d.%s" % (len(media) + 1, ext)
    media.append((name, open(path, "rb").read()))
    return name

def image_size(path):
    b = open(path, "rb").read()
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        return int.from_bytes(b[16:20], "big"), int.from_bytes(b[20:24], "big")
    i = 2
    while i < len(b) - 9:
        if b[i] != 0xFF:
            i += 1
            continue
        marker = b[i + 1]
        if marker in (0xC0, 0xC1, 0xC2, 0xC3):
            return int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big")
        if marker in (0xD8, 0xD9):
            i += 2
            continue
        i += 2 + int.from_bytes(b[i + 2:i + 4], "big")
    return 16, 9

def pic(x, y, w, h, path):
    name = image_name(path)
    if not name:
        return box(x, y, w, h, CARD, RULE)
    pw, ph = image_size(path)
    ratio = pw / ph
    if w / h > ratio:
        iw, ih = h * ratio, h
    else:
        iw, ih = w, w / ratio
    ix, iy = x + (w - iw) / 2, y + (h - ih) / 2
    rid = "rId%d" % (2 + [m[0] for m in media].index(name))
    return ('<p:pic><p:nvPicPr><p:cNvPr id="%d" name="figure"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/>'
            '</p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="%s"/><a:stretch><a:fillRect/></a:stretch>'
            '</p:blipFill><p:spPr><a:xfrm><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm>'
            '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'
            % (nid(), rid, E(ix), E(iy), E(iw), E(ih)))

# ---------- shared chrome ----------
def header(s, dark=False):
    fg = PAPER if dark else INK
    sub = MUTED if dark else MUTED
    kicker = s.get("kicker", "")
    out = []
    if kicker:
        out.append(tx(0.72, 0.36, 11.8, 0.3, [str(kicker)], 11.5, ACCENT, True))
    title = str(s.get("title", ""))
    size = fit_size(title, 29, 11.8, 0.95, 18, 30)
    out.append(tx(0.72, 0.72, 11.8, 0.95, [title], size, fg, True, font=FONT_T))
    out.append(bar(0.72, 1.68, 1.35, ACCENT, 0.035))
    if s.get("subtitle"):
        out.append(tx(0.72, 1.8, 11.8, 0.45, [str(s["subtitle"])], 15, sub))
    return ''.join(out)

def footer(s, idx):
    out = [bar(0.72, 6.98, 11.9, RULE, 0.012)]
    if s.get("source"):
        out.append(tx(0.72, 7.04, 10.4, 0.28, ["来源：" + str(s["source"])], 9.5, MUTED))
    out.append(tx(11.9, 7.04, 0.72, 0.28, ["%02d" % idx], 9.5, MUTED, align="r"))
    return ''.join(out)

def bullets(s, x, y, w, h, items, size=17, color=INK, numbered=False, accent=True):
    out = []
    n = max(1, len(items))
    gap = min(0.22, max(0.08, (h - n * 0.42) / max(n, 1)))
    cy = y
    for i, b in enumerate(items[:8]):
        txt = str(b)
        mark = ("%02d" % (i + 1)) if numbered else "•"
        if accent:
            out.append(box(x, cy + 0.08, 0.06, 0.06, ACCENT))
        out.append(tx(x + 0.24, cy, w - 0.24, 0.46, [mark + "  " + txt], size, color))
        cy += 0.46 + gap
    return ''.join(out)

def cards(s, items, cols=3):
    out = []
    n = min(len(items), cols)
    gap = 0.24
    cw = (11.9 - gap * (n - 1)) / n
    for i, item in enumerate(items[:cols]):
        x = 0.72 + i * (cw + gap)
        out.append(box(x, 2.12, cw, 4.3, CARD, RULE, True))
        out.append(box(x, 2.12, cw, 0.07, ACCENT))
        out.append(tx(x + 0.24, 2.42, cw - 0.48, 0.6, ["%02d" % (i + 1)], 26, ACCENT, True))
        head = str(item.get("heading", ""))
        out.append(tx(x + 0.24, 3.02, cw - 0.48, 0.75, [head], fit_size(head, 19, cw - 0.48, 0.75, 12, 19), INK, True))
        body = item.get("body", [])
        if isinstance(body, str):
            body = [body]
        out.append(bullets({"kicker": ""}, x + 0.24, 3.85, cw - 0.48, 2.3, body[:4], 13.5, MUTED, False, True))
    return ''.join(out)

def kpis(s):
    items = s.get("items", [])[:4]
    out = []
    n = max(1, len(items))
    gap = 0.22
    cw = (11.9 - gap * (n - 1)) / n
    for i, it in enumerate(items):
        x = 0.72 + i * (cw + gap)
        out.append(box(x, 2.3, cw, 3.6, CARD, RULE, True))
        out.append(tx(x + 0.2, 2.75, cw - 0.4, 1.15, [str(it.get("value", ""))], 40, ACCENT, True, "c"))
        out.append(tx(x + 0.2, 4.0, cw - 0.4, 0.6, [str(it.get("label", ""))], 18, INK, True, "c"))
        if it.get("note"):
            out.append(tx(x + 0.2, 4.75, cw - 0.4, 0.75, [str(it["note"])], 12, MUTED, align="c"))
    if s.get("takeaway"):
        out.append(box(0.72, 6.12, 11.9, 0.6, PRIMARY, None, True))
        out.append(tx(0.95, 6.23, 11.4, 0.4, [str(s["takeaway"])], 15, PAPER, True))
    return ''.join(out)

def timeline(s):
    items = s.get("items", [])[:5]
    out = [bar(1.05, 3.85, 11.2, RULE, 0.025)]
    n = max(1, len(items))
    step = 11.2 / n
    for i, it in enumerate(items):
        cx = 1.05 + step * (i + 0.5)
        out.append(box(cx - 0.1, 3.76, 0.2, 0.2, ACCENT, None, True))
        out.append(tx(cx - step / 2 + 0.1, 2.55, step - 0.2, 0.5, [str(it.get("date", ""))], 16, ACCENT, True, "c"))
        out.append(tx(cx - step / 2 + 0.1, 4.2, step - 0.2, 1.35, [str(it.get("label", ""))], 15, INK, True, "c"))
        if it.get("detail"):
            out.append(tx(cx - step / 2 + 0.1, 5.5, step - 0.2, 0.8, [str(it["detail"])], 11.5, MUTED, align="c"))
    return ''.join(out)

def process(s):
    items = s.get("items", [])[:5]
    out = []
    n = max(1, len(items))
    gap = 0.34
    cw = (11.9 - gap * (n - 1)) / n
    for i, it in enumerate(items):
        x = 0.72 + i * (cw + gap)
        out.append(box(x, 2.7, cw, 2.9, CARD, RULE, True))
        out.append(tx(x + 0.16, 2.95, cw - 0.32, 0.55, ["%02d" % (i + 1)], 24, ACCENT, True, "c"))
        out.append(tx(x + 0.16, 3.6, cw - 0.32, 0.7, [str(it.get("label", ""))], 17, INK, True, "c"))
        if it.get("detail"):
            out.append(tx(x + 0.16, 4.4, cw - 0.32, 1.0, [str(it["detail"])], 12, MUTED, align="c"))
        if i < n - 1:
            out.append(tx(x + cw + 0.02, 3.75, gap - 0.04, 0.4, ["→"], 20, ACCENT, True, "c"))
    if s.get("takeaway"):
        out.append(tx(0.72, 5.95, 11.9, 0.6, [str(s["takeaway"])], 15, INK, True, "c"))
    return ''.join(out)

def comparison(s):
    out = []
    pair = [("left", s.get("left", {})), ("right", s.get("right", {}))]
    for i, (key, side) in enumerate(pair):
        x = 0.72 + i * 6.08
        out.append(box(x, 2.2, 5.82, 3.95, CARD, RULE, True))
        out.append(box(x, 2.2, 5.82, 0.07, ACCENT if i == 0 else PRIMARY))
        out.append(tx(x + 0.26, 2.5, 5.3, 0.5, [str(side.get("heading", ""))], 20, ACCENT if i == 0 else PRIMARY, True))
        out.append(bullets({"kicker": ""}, x + 0.26, 3.12, 5.3, 2.8, side.get("body", [])[:5], 14.5, INK))
    if s.get("takeaway"):
        out.append(box(0.72, 6.32, 11.9, 0.5, PRIMARY, None, True))
        out.append(tx(0.95, 6.4, 11.4, 0.36, [str(s["takeaway"])], 13.5, PAPER, True))
    return ''.join(out)

def evidence_grid(s):
    items = s.get("items", [])[:4]
    out = []
    for i, it in enumerate(items):
        x = 0.72 + (i % 2) * 6.08
        y = 2.15 + (i // 2) * 2.25
        out.append(box(x, y, 5.82, 2.0, CARD, RULE, True))
        out.append(box(x, y, 0.08, 2.0, ACCENT))
        out.append(tx(x + 0.28, y + 0.18, 5.2, 0.4, [str(it.get("label", ""))], 16, ACCENT, True))
        out.append(tx(x + 0.28, y + 0.68, 5.2, 0.9, [str(it.get("text", ""))], fit_size(str(it.get("text", "")), 14, 5.2, 0.9, 10, 14), INK))
        if it.get("source"):
            out.append(tx(x + 0.28, y + 1.64, 5.2, 0.25, [str(it["source"])], 9.5, MUTED))
    return ''.join(out)

def chart(s):
    c = s.get("chart", {})
    vals = c.get("values", [])[:8]
    cats = c.get("categories", [])
    out = [box(0.72, 2.15, 7.4, 4.35, CARD, RULE, True)]
    mx = max([float(v) for v in vals] + [1])
    n = max(1, len(vals))
    slot = 6.7 / n
    for i, v in enumerate(vals):
        h = max(0.08, (float(v) / mx) * 3.15)
        x = 1.15 + i * slot
        out.append(box(x, 5.75 - h, slot * 0.55, h, ACCENT))
        out.append(tx(x - 0.2, 5.85, slot * 0.95, 0.35, [str(v)], 11, INK, align="c"))
        if i < len(cats):
            out.append(tx(x - 0.35, 6.12, slot * 1.25, 0.3, [str(cats[i])], 10, MUTED, align="c"))
    out.append(box(8.38, 2.15, 4.24, 4.35, PRIMARY, None, True))
    out.append(tx(8.68, 2.5, 3.65, 0.4, ["关键结论"], 14, ACCENT, True))
    take = str(s.get("takeaway", c.get("takeaway", "")))
    out.append(tx(8.68, 3.05, 3.65, 2.6, [take], fit_size(take, 19, 3.65, 2.6, 12, 19), PAPER, True))
    return ''.join(out)

def slide(s, idx, total):
    layout = s.get("layout", "bullets")
    O = []
    rels = []
    if layout == "cover":
        scene = str(meta.get("scenario", ""))
        out = [box(0, 0, 13.333, 7.5, PRIMARY), bar(0.9, 2.2, 1.7, ACCENT, 0.06)]
        if scene:
            out.append(tx(0.9, 1.75, 11.5, 0.4, [scene.upper()], 12, ACCENT, True))
        title = str(s.get("title", meta.get("title", "")))
        out.append(tx(0.9, 2.55, 11.6, 1.65, [title], fit_size(title, 42, 11.6, 1.65, 24, 42), PAPER, True, font=FONT_T))
        if s.get("subtitle", meta.get("subtitle")):
            out.append(tx(0.9, 4.35, 11.6, 0.8, [str(s.get("subtitle", meta.get("subtitle")))], 20, PAPER))
        who = "   ".join(str(meta.get(k, "")) for k in ("author", "institution", "date") if meta.get(k))
        if who:
            out.append(tx(0.9, 6.45, 11.6, 0.4, [who], 12.5, PAPER))
        return ''.join(out), ''.join(rels)

    if layout == "end":
        out = [box(0, 0, 13.333, 7.5, PRIMARY), bar(6.17, 3.15, 1.0, ACCENT, 0.05)]
        out.append(tx(0.9, 3.45, 11.6, 1.0, [str(s.get("title", "谢谢"))], 42, PAPER, True, "c", FONT_T))
        if s.get("subtitle"):
            out.append(tx(0.9, 4.55, 11.6, 0.6, [str(s["subtitle"])], 18, PAPER, align="c"))
        return ''.join(out), ''.join(rels)

    O.append(box(0, 0, 13.333, 7.5, PAPER))
    O.append(box(0, 0, 0.12, 7.5, PRIMARY))

    if layout == "section":
        O.append(tx(0.85, 1.9, 4.0, 1.8, [str(s.get("kicker", ""))], 74, ACCENT, True, font=FONT_T))
        O.append(tx(0.9, 3.65, 11.5, 1.0, [str(s.get("title", ""))], 34, PRIMARY, True, font=FONT_T))
        if s.get("subtitle"):
            O.append(tx(0.9, 4.75, 11.5, 0.6, [str(s["subtitle"])], 18, MUTED))
        O.append(bar(0.9, 5.6, 3.2, ACCENT, 0.045))
    else:
        O.append(header(s))
        if layout == "statement":
            O.append(box(0.72, 2.35, 11.9, 3.7, CARD, RULE, True))
            O.append(box(0.72, 2.35, 0.1, 3.7, ACCENT))
            body = str(s.get("statement", s.get("bullets", [""])[0] if s.get("bullets") else ""))
            O.append(tx(1.15, 2.85, 10.9, 2.2, [body], fit_size(body, 30, 10.9, 2.2, 18, 30), INK, True, font=FONT_T))
            if s.get("detail"):
                O.append(tx(1.15, 5.15, 10.9, 0.6, [str(s["detail"])], 15, MUTED))
        elif layout == "bullets":
            O.append(box(0.72, 2.15, 11.9, 4.55, CARD, RULE, True))
            O.append(bullets(s, 1.05, 2.45, 11.2, 4.0, s.get("bullets", [])[:6], 17, INK))
        elif layout == "two-col":
            pair = [("left", s.get("left", {})), ("right", s.get("right", {}))]
            for i, (key, side) in enumerate(pair):
                x = 0.72 + i * 6.08
                O.append(box(x, 2.15, 5.82, 4.55, CARD, RULE, True))
                O.append(box(x, 2.15, 5.82, 0.06, ACCENT if i == 0 else PRIMARY))
                O.append(tx(x + 0.25, 2.45, 5.3, 0.55, [str(side.get("heading", ""))], 19, ACCENT if i == 0 else PRIMARY, True))
                O.append(bullets({"kicker": ""}, x + 0.25, 3.15, 5.3, 3.2, side.get("body", [])[:5], 14.5, INK))
        elif layout == "cards":
            O.append(cards(s, s.get("items", []), int(s.get("columns", 3))))
        elif layout == "kpi":
            O.append(kpis(s))
        elif layout == "timeline":
            O.append(timeline(s))
        elif layout == "process":
            O.append(process(s))
        elif layout == "comparison":
            O.append(comparison(s))
        elif layout == "evidence":
            O.append(evidence_grid(s))
        elif layout == "figure":
            img = s.get("image", "")
            if s.get("imageSide", "right") == "left":
                O.append(pic(0.72, 2.15, 7.0, 4.3, img))
                O.append(box(8.0, 2.15, 4.62, 4.3, CARD, RULE, True))
                O.append(bullets({"kicker": ""}, 8.3, 2.5, 4.05, 3.4, s.get("bullets", [])[:5], 14, INK))
            else:
                O.append(box(0.72, 2.15, 4.62, 4.3, CARD, RULE, True))
                O.append(bullets({"kicker": ""}, 1.02, 2.5, 4.05, 3.4, s.get("bullets", [])[:5], 14, INK))
                O.append(pic(5.62, 2.15, 7.0, 4.3, img))
            if s.get("caption"):
                O.append(tx(0.72, 6.55, 11.9, 0.3, [str(s["caption"])], 10, MUTED))
        elif layout == "data":
            O.append(chart(s))
        elif layout == "quote":
            O.append(box(0.72, 2.35, 11.9, 3.8, CARD, RULE, True))
            O.append(tx(1.05, 2.45, 1.0, 0.9, ["“"], 60, ACCENT, True))
            q = str(s.get("quote", ""))
            O.append(tx(1.35, 3.1, 10.6, 2.0, [q], fit_size(q, 27, 10.6, 2.0, 16, 27), INK, True, font=FONT_T))
            if s.get("attribution"):
                O.append(tx(1.35, 5.35, 10.6, 0.4, ["— " + str(s["attribution"])], 14, MUTED))
        elif layout == "summary":
            O.append(box(0.72, 2.15, 11.9, 4.55, PRIMARY, None, True))
            pts = s.get("points", [])[:4]
            for i, p in enumerate(pts):
                y = 2.55 + i * 0.95
                O.append(tx(1.05, y, 0.8, 0.5, ["%02d" % (i + 1)], 20, ACCENT, True))
                O.append(tx(1.9, y, 10.3, 0.7, [str(p)], fit_size(str(p), 19, 10.3, 0.7, 12, 19), PAPER, True))
        else:
            O.append(bullets(s, 1.0, 2.4, 11.2, 4.0, s.get("bullets", [])[:6], 17, INK))
        O.append(footer(s, idx))

    if media:
        for j, (name, _) in enumerate(media):
            rels.append('<Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/%s"/>' % (j + 2, name))
    return ''.join(O), ''.join(rels)

NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
slides = plan.get("slides", [])

# --- layout diversity guard (prevents repetitive bullet-only decks) ---
_FRAME = {"cover", "end", "section"}
_content = [s for s in slides if s.get("layout", "bullets") not in _FRAME]
_bullets = sum(1 for s in _content if s.get("layout", "bullets") == "bullets")
_violations = []
if _content and _bullets > max(1, int(len(_content) * 0.35)):
    _violations.append("bullets pages %d/%d exceed 35%% of content pages" % (_bullets, len(_content)))
_prev = None; _run = 0
for _i, _s in enumerate(slides, 1):
    _lay = _s.get("layout", "bullets")
    if _lay in _FRAME:
        _prev = None; _run = 0; continue
    _run = _run + 1 if _lay == _prev else 1
    if _run > 2:
        _violations.append("slide %d: %s repeated %d consecutive content pages" % (_i, _lay, _run))
    _prev = _lay
if _violations:
    sys.stderr.write("LAYOUT DIVERSITY CHECK FAILED:\n  " + "\n  ".join(_violations) + "\n")
    sys.stderr.write("Rewrite plan.json with varied archetypes (two-col/cards/kpi/timeline/process/comparison/evidence/quote/statement/data/figure/summary) before generating.\n")
    raise SystemExit(3)

parts = {}
ct = ['<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Default Extension="png" ContentType="image/png"/>',
      '<Default Extension="jpg" ContentType="image/jpeg"/>',
      '<Default Extension="jpeg" ContentType="image/jpeg"/>',
      '<Default Extension="gif" ContentType="image/gif"/>',
      '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
      '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
      '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
      '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>']
for i in range(1, len(slides) + 1):
    ct.append('<Override PartName="/ppt/slides/slide%d.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>' % i)
parts["[Content_Types].xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + ''.join(ct) + '</Types>'
parts["_rels/.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>'

sldids = ''.join('<p:sldId id="%d" r:id="rId%d"/>' % (256 + i, i + 3) for i in range(len(slides)))
parts["ppt/presentation.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation %s saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>%s</p:sldIdLst><p:sldSz cx="%d" cy="%d"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>' % (NS, sldids, SW, SH)
rels = ['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>',
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>']
for i in range(1, len(slides) + 1):
    rels.append('<Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide%d.xml"/>' % (i + 2, i))
parts["ppt/_rels/presentation.xml.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + ''.join(rels) + '</Relationships>'

parts["ppt/slideMasters/slideMaster1.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster %s><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="%s"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" folHlink="folHlink" hlink="hlink" tx1="dk1" tx2="dk2"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles/></p:sldMaster>' % (NS, PAPER)
parts["ppt/slideMasters/_rels/slideMaster1.xml.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>'
parts["ppt/slideLayouts/slideLayout1.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout %s type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>' % NS
parts["ppt/slideLayouts/_rels/slideLayout1.xml.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>'
theme_clr = ''.join('<a:%s><a:srgbClr val="%s"/></a:%s>' % (n, v, n) for n, v in [("dk1", INK), ("lt1", PAPER), ("dk2", "44546A"), ("lt2", "E7E6E6"), ("accent1", PRIMARY), ("accent2", ACCENT), ("accent3", "4472C4"), ("accent4", "ED7D31"), ("accent5", "A5A5A5"), ("accent6", "FFC000"), ("hlink", "0563C1"), ("folHlink", "954F72")])
parts["ppt/theme/theme1.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="ScholarPPTCN"><a:themeElements><a:clrScheme name="ScholarPPTCN">%s</a:clrScheme><a:fontScheme name="ScholarPPTCN"><a:majorFont><a:latin typeface="%s"/><a:ea typeface="%s"/></a:majorFont><a:minorFont><a:latin typeface="%s"/><a:ea typeface="%s"/></a:minorFont></a:fontScheme><a:fmtScheme name="ScholarPPTCN"><a:fillStyleLst/><a:lnStyleLst/><a:effectStyleLst/><a:bgFillStyleLst/></a:fmtScheme></a:themeElements></a:theme>' % (theme_clr, FONT_T, FONT_T, FONT, FONT)

for i, s in enumerate(slides, 1):
    body, r = slide(s, i, len(slides))
    parts["ppt/slides/slide%d.xml" % i] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld %s><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>%s</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>' % (NS, body)
    parts["ppt/slides/_rels/slide%d.xml.rels" % i] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>%s</Relationships>' % r
for name, data in media:
    parts["ppt/media/" + name] = data

with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for name, data in parts.items():
        z.writestr(name, data)

notes = []
for i, s in enumerate(slides, 1):
    if s.get("notes"):
        notes.append("## 第 %d 页 · %s\n%s\n" % (i, s.get("title", ""), s["notes"]))
if notes:
    with open(os.path.splitext(OUT)[0] + "-讲稿.md", "w", encoding="utf-8") as f:
        f.write("# 讲稿\n\n" + "\n".join(notes))

print("saved", OUT, "slides", len(slides), "media", len(media), "bytes", os.path.getsize(OUT))
