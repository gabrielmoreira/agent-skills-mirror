#!/usr/bin/env python3
"""WCAG contrast for a tokens file, a palette or two colours. Standard library only, reads files and changes nothing.

  TOKENS.css    every text token on every surface token, per theme. A dark theme inherits what it does not set.
                Text names: text, fg, foreground, ink, icon, link, label, heading, placeholder.
                Surface names: bg, background, surface, canvas, card. --x-foreground and --on-x are checked on --x.
  TOKENS.json   {"light": {"text": {"name": "#hex"}, "large": {...}, "surface": {...}}, "dark": {...}}
  TOKENS.csv    columns theme,role,name,value with role text, large, icon or surface
  --palette     one "name #hex" per line. Add lines like "muted on white" to check only the pairs you use.
  TEXT BACK     two colours

Reads hex, rgb, hsl, oklch, oklab, light-dark(), var() and bare channels such as "0 0% 100%". A see-through colour
is laid on its background first. A colour it cannot read is named and the run does not pass.
Does NOT see: which text really sits on which surface, images and gradients behind text, opacity set in a component,
colours written straight into a screen. Colours outside sRGB are cut to the nearest sRGB value.

Usage:
  python3 contrast.py tokens.css --suggest
  python3 contrast.py tokens.css --pairs pairs.txt
  python3 contrast.py --palette palette.txt --suggest
  python3 contrast.py "#777777" "#FFFFFF" --require AA

Exit 0 when every checked pair passes, 1 when one fails, 2 when something could not be read or nothing was checked.
"""
from __future__ import annotations

import argparse
import csv
import io
import itertools
import json
import math
import re
import sys
from pathlib import Path

LEVELS = {"AA": 4.5, "AA-large": 3.0, "AAA": 7.0, "AAA-large": 4.5}
TEXT_SEG = {"text", "fg", "foreground", "ink", "icon", "link", "label", "heading", "placeholder", "txt"}
SURF_SEG = {"bg", "background", "surface", "canvas", "card", "surfaces"}
NOT_COLOUR = {"size", "font", "shadow", "radius", "leading", "tracking", "weight", "width", "height", "spacing",
              "space", "gap", "align", "transform", "duration", "opacity", "blur", "family", "offset", "thickness"}
NAMED = {"black": "#000", "white": "#fff", "silver": "#c0c0c0", "gray": "#808080", "grey": "#808080", "red": "#f00",
         "maroon": "#800000", "yellow": "#ff0", "olive": "#808000", "lime": "#0f0", "green": "#008000",
         "aqua": "#0ff", "cyan": "#0ff", "teal": "#008080", "blue": "#00f", "navy": "#000080", "fuchsia": "#f0f",
         "magenta": "#f0f", "purple": "#800080", "orange": "#ffa500", "transparent": "#0000"}
NUM = r"[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?"


# ---------- colours: (r, g, b, alpha) with 0-255 channels ----------

def _num(tok, whole=1.0):
    """'50%' of whole, '12.5' or 'none'. None when it is no number."""
    if tok == "none":
        return 0.0
    m = re.fullmatch(rf"({NUM})(%?)", tok)
    return None if not m else float(m.group(1)) * (whole / 100 if m.group(2) else 1)


def _hue(tok):
    if tok == "none":
        return 0.0
    m = re.fullmatch(rf"({NUM})(deg|rad|grad|turn)?", tok)
    return None if not m else float(m.group(1)) * {"rad": 180 / math.pi, "grad": 0.9, "turn": 360}.get(m.group(2), 1)


def _hsl(h, s, light):
    s, light = min(max(s, 0), 1), min(max(light, 0), 1)
    a = s * min(light, 1 - light)

    def f(n):
        k = (n + h / 30) % 12
        return 255 * (light - a * max(-1, min(k - 3, 9 - k, 1)))
    return f(0), f(8), f(4)


def _gamma(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def _linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def oklab_to_rgb(L, a, b):
    """Raw sRGB channels, possibly outside 0-255."""
    x = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    y = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    z = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    lin = (4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
           -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
           -0.0041960863 * x - 0.7034186147 * y + 1.7076147010 * z)
    return tuple(255 * (_gamma(c) if c > 0 else 12.92 * c) for c in lin)


def rgb_to_oklch(rgb):
    r, g, b = (_linear(c / 255) for c in rgb[:3])
    x, y, z = (math.copysign(abs(v) ** (1 / 3), v) for v in (
        0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
        0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
        0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b))
    L = 0.2104542553 * x + 0.7936177850 * y - 0.0040720468 * z
    a = 1.9779984951 * x - 2.4285922050 * y + 0.4505937099 * z
    bb = 0.0259040371 * x + 0.7827717662 * y - 0.8086757660 * z
    return L, math.hypot(a, bb), math.atan2(bb, a)


def parse_colour(v):
    """'#hex', rgb(), hsl(), oklch(), oklab(), a basic name or bare channels. Returns (r, g, b, a) or None."""
    v = v.strip().lower()
    v = NAMED.get(v, v)
    m = re.fullmatch(r"#([0-9a-f]+)", v)
    if m:
        h = m.group(1)
        if len(h) in (3, 4):
            h = "".join(c * 2 for c in h)
        if len(h) not in (6, 8):
            return None
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + ((int(h[6:], 16) / 255) if len(h) == 8 else 1.0,)
    m = re.fullmatch(r"(rgba?|hsla?|oklch|oklab)\((.*)\)", v, re.S)
    if m:
        fn, body = m.group(1).rstrip("a") if m.group(1) in ("rgba", "hsla") else m.group(1), m.group(2)
    else:  # bare channels, the way some kits store them: "0 0% 100%" is hsl, "255 255 255" is rgb
        body = v
        if re.fullmatch(rf"{NUM}(?:deg)?[ ,]+{NUM}%[ ,]+{NUM}%(?:\s*/\s*{NUM}%?)?", v):
            fn = "hsl"
        elif re.fullmatch(rf"\d{{1,3}}[ ,]+\d{{1,3}}[ ,]+\d{{1,3}}(?:\s*/\s*{NUM}%?)?", v):
            fn = "rgb"
        else:
            return None
    toks = [t for t in re.split(r"[\s,/]+", body.strip()) if t]
    if len(toks) not in (3, 4):
        return None
    alpha = 1.0 if len(toks) == 3 else _num(toks[3])
    if fn == "rgb":
        ch = [_num(t, 255) for t in toks[:3]]
    elif fn == "hsl":
        ch = [_hue(toks[0])] + [_num(t if t.endswith("%") or t == "none" else t + "%") for t in toks[1:3]]
        ch = None if None in ch else _hsl(*ch)
    elif fn == "oklch":
        lch = [_num(toks[0]), _num(toks[1], 0.4), _hue(toks[2])]
        ch = None if None in lch else oklab_to_rgb(min(max(lch[0], 0), 1), lch[1] * math.cos(math.radians(lch[2])),
                                                   lch[1] * math.sin(math.radians(lch[2])))
    else:
        lab = [_num(toks[0]), _num(toks[1], 0.4), _num(toks[2], 0.4)]
        ch = None if None in lab else oklab_to_rgb(*lab)
    if ch is None or None in ch or alpha is None:
        return None
    return tuple(round(min(max(c, 0), 255), 3) for c in ch) + (min(max(alpha, 0), 1),)


def blend(top, under):
    a = top[3] if len(top) > 3 else 1
    return tuple(t * a + u * (1 - a) for t, u in zip(top[:3], under[:3])) + (1.0,)


def luminance(rgb):
    r, g, b = (_linear(c / 255) for c in rgb[:3])
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    """Contrast of text a on background b. A see-through a is laid on b first."""
    a, b = (parse_colour(x) if isinstance(x, str) else x for x in (a, b))
    if a is None or b is None:
        raise ValueError("not a colour this script reads")
    la, lb = sorted((luminance(blend(a, b)), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def show(r, need=None):
    """Two decimals, never rounded up to a limit it misses (4.498 reads 4.49, not 4.50)."""
    return f"{math.floor(r * 100) / 100:.2f}" if need and r < need <= round(r, 2) else f"{r:.2f}"


def verdicts(r):
    return {name: r >= need for name, need in LEVELS.items()}


def to_hex(rgb):
    return "#" + "".join(f"{round(min(max(c, 0), 255)):02x}" for c in rgb[:3])


def suggest(colour, surfaces, need):
    """The nearest solid colour of the same hue that passes on every surface, or None when there is none."""
    L0, C, h = rgb_to_oklch(blend(colour, surfaces[0]))

    def at(L):
        c = C
        while True:
            rgb = oklab_to_rgb(L, c * math.cos(h), c * math.sin(h))
            if c < 0.001 or all(-0.5 <= x <= 255.5 for x in rgb):
                return parse_colour(to_hex(rgb))
            c *= 0.95
    for step in range(0, 1001):
        for L in (L0 - step / 1000, L0 + step / 1000):
            if 0 <= L <= 1:
                rgb = at(L)
                if all(ratio(rgb, s) >= need for s in surfaces):
                    return to_hex(rgb)
    return None


# ---------- reading files ----------

def read_text(path):
    raw = Path(path).read_bytes()
    if raw[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return raw.decode("utf-16")
    return raw.decode("utf-8-sig")


def split_top(text, sep):
    """Split on sep outside brackets and quotes."""
    out, buf, depth, quote = [], "", 0, ""
    for ch in text:
        if quote:
            quote = "" if ch == quote else quote
        elif ch in "\"'":
            quote = ch
        elif ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        elif ch == sep and depth <= 0:
            out.append(buf)
            buf = ""
            continue
        buf += ch
    return out + [buf]


def tone_of(sel):
    s = re.sub(r":not\([^)]*\)", "", sel.lower())
    if re.search(r"(?<![a-z])dark(?!en)", s):
        return "dark"
    return "light" if re.search(r"(?<![a-z])light(?!en|box|ing)", s) else ""


def scopes_of(stack):
    """[(tone, scope)] of a block. scope is "" for the page itself, or the selector or @media it is limited to."""
    out = [("", "")]
    for prelude in stack:
        if prelude.startswith("@"):
            if prelude.lower().startswith("@media"):
                tone = tone_of(prelude) if "prefers-color-scheme" in prelude.lower() else ""
                out = [(tone or t, s if tone else f"{s} {prelude}".strip()) for t, s in out]
            continue
        new = []
        for part in split_top(prelude, ","):
            rest = re.sub(r":not\([^)]*\)|:is\((?=[^)]*(?:dark|light))[^)]*\)|:where\((?=[^)]*(?:dark|light))[^)]*\)", "", part)
            rest = re.sub(r"\[[^\]]*(?:dark|light)[^\]]*\]|[.#][\w-]*(?<![a-z])(?:dark|light)(?!en|box|ing)[\w-]*", "", rest, flags=re.I)
            rest = re.sub(r"(?<![\w.#-])(?::root|:host|html|body|\*|&)(?![\w-])", "", rest)
            rest = " ".join(rest.replace(">", " ").split())
            new += [(tone_of(part) or t, f"{s} {rest}".strip()) for t, s in out]
        out = new
    return out


def parse_css(text):
    """Return ({(tone, scope): {name: raw value}}, [problems])."""
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    blocks, stack, buf, depth, quote, bad, how = {}, [], "", 0, "", [], {}

    def keep(decl):
        m = re.match(r"\s*(--[\w-]+)\s*:\s*(.*?)\s*(?:!\s*important)?\s*$", decl, re.S)
        if m and stack:
            value, media = " ".join(m.group(2).split()), any("prefers-color-scheme" in p for p in stack)
            for key in scopes_of(stack):
                old = how.get((key, m.group(1)))
                if key[0] and old and old[0] != media and old[1] != value:
                    bad.append(f"{key[0]}: {m.group(1)} is {old[1]} in one place and {value} in the other "
                               "(@media and the switch differ), only the last was checked")
                how[(key, m.group(1))] = (media, value)
                blocks.setdefault(key, {})[m.group(1)] = value
    for ch in text:
        if quote:
            quote = "" if ch == quote else quote
        elif ch in "\"'":
            quote = ch
        elif ch == "(":
            depth += 1
        elif ch == ")":
            depth = max(0, depth - 1)
        elif depth == 0 and ch in "{};":
            if ch == "{":
                stack.append(buf.split(";")[-1].strip())
            else:
                keep(buf)
                if ch == "}":
                    if not stack:
                        bad.append("a closing brace with no opening one")
                    else:
                        stack.pop()
            buf = ""
            continue
        buf += ch
    if stack or depth or quote:
        bad.append("a brace, bracket or quote is never closed, so the end of the file was not read")
    return blocks, bad


def resolve(value, names, tone, seen=()):
    """Put var() and light-dark() in. None when a name is missing or points at itself."""
    for _ in range(50):
        m = re.search(r"\b(var|light-dark)\(", value)
        if not m:
            return value
        depth, i = 1, m.end()
        while i < len(value) and depth:
            depth += {"(": 1, ")": -1}.get(value[i], 0)
            i += 1
        args = [a.strip() for a in split_top(value[m.end():i - 1], ",")]
        if m.group(1) == "light-dark":
            if len(args) != 2:
                return None
            new = args[1 if tone == "dark" else 0]
        elif args[0] in names and args[0] not in seen:
            new = resolve(names[args[0]], names, tone, seen + (args[0],))
        else:
            new = ", ".join(args[1:]) or None
        if new is None:
            return None
        value = value[:m.start()] + new + value[i:]
    return None


def segments(name):
    s = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", name.strip("-")).lower()
    return [x for x in re.split(r"[-_. ]+", s) if x]


def role_of(name):
    segs = segments(name)
    if NOT_COLOUR & set(segs):
        return None

    def is_in(group, roots):
        return any(s in group or s.startswith(roots) for s in segs)
    if is_in(TEXT_SEG, ("text", "foreground")) or (len(segs) > 1 and "on" in segs[:-1]):
        return "large" if {"icon", "large"} & set(segs) else "text"
    return "surface" if is_in(SURF_SEG, ("bg", "background", "surface")) else None


def own_surface(name, names):
    """--primary-foreground and --on-primary belong on --primary only."""
    if name in ("--muted-foreground", "--color-muted-foreground", "--color-foreground"):
        return None  # this text sits on every surface
    for pat in (r"--(.+)-foreground", r"--(?:.+-)?on-(.+)"):
        m = re.fullmatch(pat, name)
        if m:
            for cand in (f"--{m.group(1)}", f"--{m.group(1)}-bg", f"--{m.group(1)}-background", f"--color-{m.group(1)}"):
                if cand in names and cand != name:
                    return cand
    return None


def colourish(value):
    return bool(re.search(r"#[0-9a-f]|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|var)\(", value, re.I)
                or re.fullmatch(r"[a-z]{3,}", value, re.I) and value.lower() not in
                ("none", "inherit", "initial", "unset", "auto", "normal", "revert"))


class Table(dict):
    """{theme: {role: {name: colour}}} plus what was not read."""

    def __init__(self):
        super().__init__()
        self.unread, self.plain, self.kept, self.only, self.own, self.colours = [], set(), {}, {}, {}, {}


def roles_from_css(text):
    blocks, bad = parse_css(text)
    table = Table()
    table.unread += bad
    base = blocks.get(("", ""), {})
    tones = {t for t, _ in blocks if t}
    if any("light-dark(" in v for b in blocks.values() for v in b.values()):
        tones |= {"light", "dark"}
    themes = []  # (label, tone, values, names of which one must be in a pair or None for all)
    if "dark" not in tones or base or ("light", "") in blocks:
        themes.append(("light", "light", {**base, **blocks.get(("light", ""), {})}, None))
    if "light" in tones and "dark" not in tones and base:
        themes.append(("base", "light", dict(base), None))
    if "dark" in tones:
        themes.append(("dark", "dark", {**base, **blocks.get(("dark", ""), {})}, None))
    for (tone, scope), vals in blocks.items():
        if scope:
            under = {**base, **blocks.get((tone, ""), {}), **(blocks.get(("", scope), {}) if tone else {})}
            themes.append((f"{tone} {scope}".strip(), tone or "light", {**under, **vals}, set(vals)))
    dark_set = blocks.get(("dark", ""), {})
    for label, tone, names, only in themes:
        t = {"text": {}, "large": {}, "surface": {}}
        colours = table.colours.setdefault(label, {})
        for name, raw in names.items():
            role = role_of(name)
            if name == "--muted" and "--muted-foreground" in names:
                role = "surface"
            if name.startswith("--color-") and re.fullmatch(rf"(?:\w+\()?var\(--{re.escape(name[8:])}\)\)?", raw):
                continue  # Tailwind's second name for the same token
            value = resolve(raw, names, tone)
            rgb = parse_colour(value) if value else None
            if rgb:
                colours[name] = rgb
            if role is None or (only is not None and rgb is None and name not in only):
                continue
            if rgb:
                t[role][name] = rgb
            elif value is None or colourish(value) or "gradient(" in value:
                table.unread.append(f"{label}: {name}: {raw}")
            else:
                table.plain.add(name)
        for name in list(t["text"]) + list(t["large"]):
            own = own_surface(name, colours)
            if own:
                table.own[(label, name)] = own
        if label == "dark" and dark_set:
            table.kept[label] = {n for r in t.values() for n in r if n not in dark_set
                                 and "light-dark(" not in names[n]
                                 and resolve(names[n], base, "light") == resolve(names[n], names, tone)}
        if only is not None:
            table.only[label] = only | {n for n, v in names.items() if any(o in v for o in (f"var({x}" for x in only))}
        if any(t.values()):
            table[label] = t
    return table


def roles_from_rows(rows):
    table = Table()
    for i, r in enumerate(rows, 1):
        r = {str(k or "").strip().lower(): (v or "").strip() if isinstance(v, (str, type(None))) else str(v) for k, v in r.items()}
        if not any(r.values()):
            continue
        missing = [k for k in ("theme", "role", "name", "value") if k not in r]
        if missing:
            raise ValueError("no column called " + " or ".join(missing))
        role = {"icon": "large", "background": "surface"}.get(r["role"].lower(), r["role"].lower())
        rgb = parse_colour(r["value"])
        if role not in ("text", "large", "surface"):
            table.unread.append(f"{r['theme']}: {r['name']}: role {r['role'] or '(empty)'} is not text, large, icon or surface")
        elif not rgb:
            table.unread.append(f"{r['theme']}: {r['name']}: {r['value'] or '(empty)'}")
        else:
            table.setdefault(r["theme"], {"text": {}, "large": {}, "surface": {}})[role][r["name"]] = rgb
            table.colours.setdefault(r["theme"], {})[r["name"]] = rgb
    return table


def load(path):
    raw, kind = read_text(path), Path(path).suffix.lower()
    if kind == ".csv":
        return roles_from_rows(csv.DictReader(io.StringIO(raw)))
    if kind == ".json":
        data = json.loads(raw)
        try:
            rows = [{"theme": th, "role": role, "name": n, "value": v}
                    for th, roles in data.items() for role, toks in roles.items() for n, v in toks.items()]
        except AttributeError:
            raise ValueError('the JSON must look like {"light": {"text": {"name": "#hex"}, "surface": {...}}}') from None
        return roles_from_rows(rows)
    if kind in (".html", ".htm", ".vue", ".svelte", ".astro"):
        raw = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", raw, re.S | re.I))
    return roles_from_css(raw)


def solid(surfaces, unread=None, theme=""):
    """{label: opaque colour}. A see-through surface is laid on every opaque one."""
    full = {n: c for n, c in surfaces.items() if c[3] >= 1}
    out = dict(full)
    for n, c in surfaces.items():
        if c[3] < 1:
            out.update({f"{n} over {m}": blend(c, u) for m, u in full.items()})
            if not full and unread is not None:
                unread.append(f"{theme}: {n} is see-through and there is no solid surface under it")
    return out


def check(table, level="AA"):
    """Return rows (theme, text, surface, ratio, need, ok)."""
    rows = []
    for theme, t in sorted(table.items()):
        backs = solid(t["surface"], getattr(table, "unread", None), theme)
        only = getattr(table, "only", {}).get(theme)
        for role, need in (("text", LEVELS[level]), ("large", LEVELS.get(level + "-large", LEVELS[level]))):
            for tn, trgb in t[role].items():
                own = getattr(table, "own", {}).get((theme, tn))
                mine = solid({**t["surface"], own: table.colours[theme][own]}) if own else backs
                for sn, srgb in mine.items():
                    parts = sn.split(" over ")
                    if own and parts[0] != own or only is not None and not only & {tn, *parts}:
                        continue
                    r = ratio(trgb, srgb)
                    rows.append((theme, tn, sn, r, need, r >= need))
    return rows


# ---------- pairs and palettes ----------

def read_pairs(lines):
    """[(text, background, large)] from lines like 'muted on white' or 'title on white large'."""
    out = []
    for line in lines:
        m = re.fullmatch(r"(.+?)\s+on\s+(.+?)(\s+\(?large\)?)?", line.strip(), re.I)
        if m:
            out.append((m.group(1).strip(), m.group(2).strip(), bool(m.group(3))))
    return out


def clean_lines(text):
    for line in text.splitlines():
        line = line.split("//")[0].strip()
        if line and not re.match(r"#(?![0-9a-fA-F]{3})", line) and not line.startswith("# "):
            yield line


def read_palette(path):
    """([(name, value)], pairs, lines not read)."""
    cols, pairs, unread = [], [], []
    for line in clean_lines(read_text(path)):
        m = re.match(r"^(?:([\w .-]+?)\s*[:=]?\s*)?(#[0-9a-fA-F]+|[a-z]+\(.+\))\s*(?:$|[;,(])", line, re.I)
        if m and parse_colour(m.group(2)):
            cols.append(((m.group(1) or m.group(2)).strip(), m.group(2)))
        elif re.search(r"\s+on\s+", line, re.I) and not re.search(r"#|\(\d", line):
            pairs += read_pairs([line])
        else:
            unread.append(line)
    return cols, pairs, unread


def line(name_a, a, name_b, b):
    r = ratio(a, b)
    v = verdicts(r)
    marks = "  ".join(f"{k} {'pass' if ok else 'FAIL'}" for k, ok in v.items())
    near = next((n for n in LEVELS.values() if r < n <= round(r, 2)), None)
    return f"{name_a} on {name_b}: {show(r, near)}:1  {marks}", v


# ---------- saved answers: .crew/<skill>.md may hold contrast_level (a flag you type wins) ----------
CREW_SLUG = Path(__file__).resolve().parents[1].name
CREW_KEYS = {"contrast_level": "--require"}


def _read_crew_keys(path):
    keys = {}
    try:
        text = read_text(path)
    except (OSError, UnicodeError):
        return keys
    for row in text.splitlines():
        if row.startswith("## "):
            break
        m = re.match(r"^\s*(?:[-*]\s+)?([A-Za-z0-9_]+):\s*(.+?)\s*$", row)
        if m:
            keys[m.group(1).lower()] = m.group(2)
    return keys


def _with_crew_profile(argv):
    """Take out --profile PATH (default .crew/profile.md) and fill the flags the user did not type."""
    path, rest, i = Path(".crew") / "profile.md", [], 0
    while i < len(argv):
        if argv[i] == "--profile" and i + 1 < len(argv):
            path, i = Path(argv[i + 1]), i + 2
        elif argv[i].startswith("--profile="):
            path, i = Path(argv[i].split("=", 1)[1]), i + 1
        else:
            rest.append(argv[i])
            i += 1
    keys = {**_read_crew_keys(path), **_read_crew_keys(path.parent / (CREW_SLUG + ".md"))}
    for key, flag in CREW_KEYS.items():
        if key in keys and not {"-h", "--help"} & set(rest) and not any(x == flag or x.startswith(flag + "=") for x in rest):
            rest += [flag, keys[key]]
    return rest


# ---------- the three runs ----------

def report_unread(unread, plain=()):
    if plain:
        print("Not a colour, left out: " + ", ".join(sorted(plain)))
    unread = list(dict.fromkeys(unread))
    if unread:
        print(f"NOT CHECKED, {len(unread)} could not be read:")
        for u in unread:
            print(f"  {u}")


def run_tokens(a):
    table = load(a.colours[0])
    level = a.require or "AA"
    if a.pairs:
        rows = []
        pairs = read_pairs(clean_lines(read_text(a.pairs)))
        if not pairs:
            raise ValueError(f"{a.pairs} has no line like '--text-muted on --surface'")
        for theme, names in sorted(table.colours.items()):
            if theme in table.only:
                continue
            for tn, sn, large in pairs:
                key = {n.strip("-").lower(): n for n in names}
                t, s = key.get(tn.strip("-").lower()), key.get(sn.strip("-").lower())
                if not t or not s:
                    table.unread.append(f"{theme}: pair '{tn} on {sn}': no colour called {sn if t else tn}")
                    continue
                need = LEVELS.get(level + "-large", LEVELS[level]) if large else LEVELS[level]
                under = {**(table.get(theme) or {"surface": {}})["surface"], s: names[s]}
                for label, back in solid(under, table.unread, theme).items():
                    if label.split(" over ")[0] == s:
                        r = ratio(names[t], back)
                        rows.append((theme, t, label, r, need, r >= need))
    else:
        rows = check(table, level)
    if not rows:
        print("no text and surface token pairs found; name tokens with text/fg and bg/surface or use CSV roles",
              file=sys.stderr)
        report_unread(table.unread, table.plain)
        return 2
    print("| Theme | Text token | Surface token | Ratio | Needs | Result |\n|---|---|---|---|---|---|")
    for theme, tn, sn, r, need, ok in rows:
        if ok and a.only_fail:
            continue
        kept = table.kept.get(theme, ())
        tn, sn = (f"{n} (not set in {theme})" if n.split(" over ")[0] in kept else n for n in (tn, sn))
        print(f"| {theme} | {tn} | {sn} | {show(r, need)}:1 | {need:g}:1 | {'PASS' if ok else 'FAIL'} |")
    fails = sum(not ok for *_, ok in rows)
    print(f"\n{len(rows)} pairs, {fails} below the threshold")
    if a.suggest and fails:
        print("\nWhat would pass on every surface of that theme (nearest colour of the same hue):")
        forgot = {}
        for theme, kept in table.kept.items():
            backs = (table.get(theme) or {"surface": {}})["surface"]
            if any(luminance(c) < 0.18 for n, c in backs.items() if n not in kept):
                forgot[theme] = [n for n, c in backs.items() if n in kept and luminance(c) > 0.18]
        for theme, names in forgot.items():
            for n in names:
                print(f"  {theme}: give {n} its own value first, it still has {to_hex(table.colours[theme][n])} from the light theme")
        for theme, tn in dict.fromkeys((r[0], r[1]) for r in rows if not r[5]):
            mine = [r for r in rows if r[0] == theme and r[1] == tn and r[2].split(" over ")[0] not in forgot.get(theme, ())]
            if all(r[5] for r in mine):
                continue
            backs = solid({**(table.get(theme) or {"surface": {}})["surface"],
                           **{r[2]: table.colours[theme][r[2]] for r in mine if r[2] in table.colours[theme]}})
            old = table.colours[theme][tn]
            new = suggest(old, [backs[r[2]] for r in mine], mine[0][4])
            if new:
                own = table.own.get((theme, tn))
                back = suggest(table.colours[theme][own], [blend(old, (255, 255, 255))], mine[0][4]) if own else None
                print(f"  {theme}: {tn}: {to_hex(old)} -> {new}" + (f" (or {own} -> {back})" if back else ""))
            else:
                bad = ", ".join(r[2] for r in mine if not r[5])
                print(f"  {theme}: {tn}: no shade passes on all {len(mine)} surfaces. Change the surface or use another token on: {bad}")
    report_unread(table.unread, table.plain)
    return 1 if fails else 2 if table.unread else 0


def run_pairs(a, ap):
    unread, chosen = [], False
    if a.palette:
        cols, wanted, unread = read_palette(a.palette)
        if a.pairs:
            wanted += read_pairs(clean_lines(read_text(a.pairs)))
        byname = {n.lower(): (n, c) for n, c in cols}
        if len(cols) < 2:
            report_unread(unread)
            ap.error("the palette needs at least two colours")
        if wanted:
            chosen, todo = True, []
            for t, s, large in wanted:
                if t.lower() in byname and s.lower() in byname:
                    todo.append((*byname[t.lower()], *byname[s.lower()], large))
                else:
                    unread.append(f"pair '{t} on {s}': no colour called {s if t.lower() in byname else t}")
        else:
            todo = [(n1, c1, n2, c2, False) for (n1, c1), (n2, c2) in itertools.combinations(cols, 2)]
    else:
        for c in a.colours:
            if not parse_colour(c) and not parse_colour("#" + c):
                ap.error(f"not a colour this script reads: {c}")
        c1, c2 = (c if parse_colour(c) else "#" + c for c in a.colours)
        todo = [(a.colours[0], c1, a.colours[1], c2, False)]
    level = a.require or ("AA" if chosen else None)
    failed, checked, fixes, partners = 0, 0, [], {}
    for n1, c1, n2, c2, large in todo:
        if parse_colour(c2)[3] < 1 and parse_colour(c1)[3] >= 1 and not chosen and a.palette:
            n1, c1, n2, c2 = n2, c2, n1, c1
        if parse_colour(c2)[3] < 1:
            unread.append(f"{n1} on {n2}: the background is see-through, name the colour under it")
            continue
        text, v = line(n1, c1, n2, c2)
        need = level + "-large" if large and level in ("AA", "AAA") else level
        print(text)
        checked += 1
        if chosen:
            partners.setdefault(n1, []).append((c2, LEVELS[need]))
            partners.setdefault(n2, []).append((c1, LEVELS[need]))
        if need and not v[need]:
            fixes.append((n1, c1, n2, c2, LEVELS[need]))
        failed += bool(need and not v[need])
    if level:
        print(f"{failed} of {checked} pairs fail {level}")
    if a.suggest:
        for n1, c1, n2, c2, x in fixes:
            ways = []
            for n, c, other in ((n1, c1, c2), (n2, c2, c1)):
                mine = partners.get(n) or [(other, x)]
                new = suggest(parse_colour(c), [parse_colour(b) for b, _ in mine], max(y for _, y in mine))
                if new:
                    ways.append(f"{n} {new}")
            print(f"  {n1} on {n2} passes with " + " or with ".join(ways) if ways else
                  f"  {n1} on {n2}: no shade of either colour works in all its pairs, choose another colour")
    report_unread(unread)
    return 1 if failed else 2 if unread or not checked else 0


def main(argv=None):
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__.replace("contrast.py", Path(__file__).name), formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("colours", nargs="*", metavar="FILE_OR_COLOUR", help="one tokens file. Or two colours: text then background")
    ap.add_argument("--palette", help="file with one 'name #hex' per line")
    ap.add_argument("--pairs", help="file with lines like '--text-muted on --surface'; checks only these")
    ap.add_argument("--require", choices=sorted(LEVELS), help="the level to hold (default AA for tokens and named pairs)")
    ap.add_argument("--only-fail", action="store_true", help="tokens: print only the rows that fail")
    ap.add_argument("--suggest", action="store_true", help="print the nearest colour of the same hue that passes")
    a = ap.parse_args(argv)
    try:
        if a.palette and not a.colours or len(a.colours) == 2 and not a.palette:
            return run_pairs(a, ap)
        if len(a.colours) == 1 and not a.palette:
            return run_tokens(a)
    except (OSError, ValueError, csv.Error) as e:
        print(f"cannot read {a.palette or a.colours[0]}: {e}", file=sys.stderr)
        return 2
    ap.error("give one tokens file, two colours or --palette")


if __name__ == "__main__":
    sys.exit(main())
