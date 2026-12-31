#!/usr/bin/env python3
"""Compute WCAG contrast for every text token on every surface token, per theme. Standard library only.

Inputs (pick one):
  tokens.css   CSS custom properties. A block whose selector or enclosing @media mentions "dark" is the dark theme;
               everything else is light. Text tokens: names with text, fg, foreground or ink. Surfaces: bg,
               background, surface, canvas or card. var(--x) references resolve inside the same theme.
  tokens.json  {"light": {"text": {"name": "#hex"}, "large": {...}, "surface": {...}}, "dark": {...}}
  tokens.csv   columns theme,role,name,value with role text, large, icon or surface

Thresholds: 4.5:1 for text, 3:1 for large text and icons (CSS names with "icon" or "large").

Usage:
  python3 contrast.py tokens.css
  python3 contrast.py tokens.csv --only-fail
Exit 0 when every pair passes, 1 when any fails, 2 on unreadable input.
"""
import argparse
import csv
import json
import re
import sys
from pathlib import Path

TEXT = re.compile(r"(text|fg|foreground|ink|icon)", re.I)
SURFACE = re.compile(r"(bg|background|surface|canvas|card)", re.I)
LARGE = re.compile(r"(icon|large)", re.I)


def parse_colour(v):
    v = v.strip().lower()
    m = re.fullmatch(r"#([0-9a-f]{3,8})", v)
    if m:
        h = m.group(1)
        if len(h) in (3, 4):
            h = "".join(c * 2 for c in h[:3])
        if len(h) in (6, 8):
            return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    m = re.fullmatch(r"rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+).*\)", v)
    if m:
        return tuple(int(x) for x in m.groups())
    return None


def luminance(rgb):
    def ch(c):
        c = c / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def parse_css(text):
    """Return {theme: {name: raw value}} with dark/light decided by the enclosing preludes."""
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    themes, stack, buf = {}, [], ""
    for ch in text:
        if ch == "{":
            stack.append(buf.strip())
            buf = ""
        elif ch == "}":
            collect(buf, stack, themes)
            buf = ""
            if stack:
                stack.pop()
        elif ch == ";":
            collect(buf, stack, themes)
            buf = ""
        else:
            buf += ch
    return themes


def collect(decl, stack, themes):
    m = re.match(r"\s*(--[\w-]+)\s*:\s*(.+?)\s*$", decl, re.S)
    if m and stack:
        theme = "dark" if any("dark" in p.lower() for p in stack) else "light"
        themes.setdefault(theme, {})[m.group(1)] = m.group(2)


def resolve(themes):
    """Resolve var(--x) inside each theme (dark falls back to light). Return {theme: {name: rgb}}."""
    out = {}
    for theme, vals in themes.items():
        merged = dict(themes.get("light", {}), **vals)
        res = {}
        for name in vals:
            v, seen = merged[name], set()
            while (m := re.fullmatch(r"var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)", v.strip())) and m.group(1) not in seen:
                seen.add(m.group(1))
                v = merged.get(m.group(1), "")
            rgb = parse_colour(v)
            if rgb:
                res[name] = rgb
        out[theme] = res
    return out


def roles_from_css(text):
    table = {}
    for theme, vals in resolve(parse_css(text)).items():
        t = table.setdefault(theme, {"text": {}, "large": {}, "surface": {}})
        for name, rgb in vals.items():
            if SURFACE.search(name) and not TEXT.search(name.replace("background", "")):
                t["surface"][name] = rgb
            elif TEXT.search(name):
                t["large" if LARGE.search(name) else "text"][name] = rgb
    return table


def roles_from_rows(rows):
    table = {}
    for r in rows:
        role = {"icon": "large"}.get(r["role"].strip().lower(), r["role"].strip().lower())
        rgb = parse_colour(r["value"])
        if rgb and role in ("text", "large", "surface"):
            table.setdefault(r["theme"].strip(), {"text": {}, "large": {}, "surface": {}})[role][r["name"].strip()] = rgb
    return table


def load(path):
    p = Path(path)
    raw = p.read_text(encoding="utf-8")
    if p.suffix.lower() == ".csv":
        return roles_from_rows(csv.DictReader(raw.splitlines()))
    if p.suffix.lower() == ".json":
        data = json.loads(raw)
        rows = [{"theme": th, "role": role, "name": n, "value": v}
                for th, roles in data.items() for role, toks in roles.items() for n, v in toks.items()]
        return roles_from_rows(rows)
    return roles_from_css(raw)


def check(table):
    """Return rows (theme, text, surface, ratio, need, ok)."""
    rows = []
    for theme, t in sorted(table.items()):
        for role, need in (("text", 4.5), ("large", 3.0)):
            for tn, trgb in t[role].items():
                for sn, srgb in t["surface"].items():
                    r = ratio(trgb, srgb)
                    rows.append((theme, tn, sn, r, need, r >= need))
    return rows


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("tokens")
    ap.add_argument("--only-fail", action="store_true")
    a = ap.parse_args(argv)
    try:
        rows = check(load(a.tokens))
    except (OSError, ValueError, KeyError) as e:
        print(f"cannot read {a.tokens}: {e}", file=sys.stderr)
        return 2
    if not rows:
        print("no text and surface token pairs found; name tokens with text/fg and bg/surface or use CSV roles",
              file=sys.stderr)
        return 2
    print("| Theme | Text token | Surface token | Ratio | Needs | Result |\n|---|---|---|---|---|---|")
    for theme, tn, sn, r, need, ok in rows:
        if ok and a.only_fail:
            continue
        print(f"| {theme} | {tn} | {sn} | {r:.2f}:1 | {need}:1 | {'PASS' if ok else 'FAIL'} |")
    fails = sum(not ok for *_, ok in rows)
    print(f"\n{len(rows)} pairs, {fails} below the threshold")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
