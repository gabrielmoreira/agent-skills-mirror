#!/usr/bin/env python3
"""Every colour written straight into a screen, with the token it should be. Standard library only, changes nothing.

Reads css, scss, less, html, js, jsx, ts, tsx, vue, svelte and astro files. Finds hex, rgb(), hsl(), oklch(), oklab(),
colour names in CSS and ready-made palette classes such as text-gray-500 or bg-white. The tokens file itself is left out.
A line with "colour-ok: <reason>" is allowed and counted.
Does NOT see: colours built at run time, colours inside images or separate .svg files, custom palette names of your
own kit. It compares with the light values. A match is a proposal: look at what the colour does before you swap it.

Usage:
  python3 literal_colours.py src --tokens src/tokens.css
  python3 literal_colours.py src --tokens src/tokens.css --max 40    (a limit that may only go down)

Exit 0 when nothing is found or the count is at most --max, 1 when there is more, 2 when nothing could be read.
"""
from __future__ import annotations

import argparse
import importlib.util
import math
import os
import re
import sys
from collections import Counter
from pathlib import Path

_spec = importlib.util.spec_from_file_location("contrast", Path(__file__).with_name("contrast.py"))
contrast = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(contrast)

CSS = {".css", ".scss", ".sass", ".less"}
CODE = {".html", ".htm", ".js", ".jsx", ".mjs", ".ts", ".tsx", ".vue", ".svelte", ".astro"}
SKIP = {"node_modules", ".git", "dist", "build", "out", ".next", ".svelte-kit", ".astro", "coverage", "vendor", "__pycache__"}
SAME, NEAR = 0.5, 6.0  # OKLab distance x 100. Under 0.5 nobody sees a difference. 6 is a rule of thumb.
FUNC = r"(?:rgba?|hsla?|oklch|oklab)\([^()\n]*\)"
HEX = r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])"
NAMES = "|".join(n for n in contrast.NAMED if n != "transparent")
FAMILIES = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"
PALETTE = re.compile(rf"(?<![\w-])((?:text|bg|border|ring|fill|stroke|from|via|to|divide|outline|decoration|placeholder|caret|accent|shadow)-"
                     rf"(?:(?:{FAMILIES})-\d{{2,3}}|white|black))(?![\w-])")


def blank(m):
    return re.sub(r"[^\n]", " ", m.group(0))


def strip_comments(text, css):
    keep = r"(?!(?:(?!\*/).)*colour-ok:)"
    text = re.sub(rf"/\*{keep}.*?\*/", blank, text, flags=re.S)
    text = re.sub(r"<!--(?!(?:(?!-->).)*colour-ok:).*?-->", blank, text, flags=re.S)
    if not css:
        text = re.sub(r"(?m)(?<![:\"'\w/])//(?!.*colour-ok:).*$", blank, text)
    return re.sub(r"url\(\s*([\"']?)data:.*?\1\s*\)", blank, text, flags=re.S)


def literals(line, css):
    """[(literal, role)] on one line. role is text, surface or ''."""
    out, taken = [], []
    pats = [re.compile(FUNC, re.I), re.compile(HEX)]
    if css:
        pats.append(re.compile(rf"(?<![\w#$@.-])(?:{NAMES})(?![\w-])", re.I))
    for pat in pats:
        for m in pat.finditer(line):
            a, before = m.start(), line[:m.start()]
            if any(x <= a < y for x, y in taken) or "var(" in m.group(0):
                continue
            if m.group(0)[0] == "#":
                if css and ":" not in before.split("{")[-1].split(";")[-1]:
                    continue  # an id selector such as #fade
                if re.search(r"(?:href|to|id|for|xlink:href|aria-\w+)\s*=\s*[{\"'`]*[^\"'`\s]*$|url\([\"']?$|(?:querySelector|closest|matches|\$)\w*\([\"'`][^\"'`]*$|&$", before):
                    continue
                if not css and not re.search(r"[\"'`\[(:,_]\s*$|(?:gradient|shadow|solid|dashed|dotted)[^\"'`]*$", before):
                    continue  # "ticket #1234" in running text
                if not css and m.group(0)[1:].isdigit() and len(m.group(0)) < 7 and not re.search(
                        r"[\"'`\[:]\s*$|(?:gradient|shadow|solid|dashed|dotted)[^\"'`]*$", before):
                    continue
            elif css and pat is pats[-1] and len(pats) == 3 and ":" not in before.split("{")[-1].split(";")[-1]:
                continue
            decl = re.split(r"[;{\s\"'`]", before.rstrip("[ :\"'`"))[-1].lower()
            role = "surface" if re.search(r"background|bg-?$|bg-\[?$", decl) else "text" if re.search(r"(?<!-)color$|text-?$", decl) else ""
            taken.append((a, m.end()))
            out.append((m.group(0), role))
    out += [(m.group(1), "class") for m in PALETTE.finditer(line)]
    return out


def lab(rgb):
    L, c, h = contrast.rgb_to_oklch(rgb)
    return L, c * math.cos(h), c * math.sin(h)


def read_tokens(path):
    """[(name, role, colour)] of the light theme."""
    table = contrast.load(path)
    theme = "light" if "light" in table.colours else next(iter(table.colours), None)
    return [(n, contrast.role_of(n) or "", c) for n, c in table.colours.get(theme, {}).items() if c[3] >= 1]


def nearest(literal, role, tokens):
    rgb = contrast.parse_colour(literal)
    if role == "class":
        return "a palette class, use the class of a token"
    if not rgb:
        return "not a colour this script can compare"
    if rgb[3] < 1:
        return "see-through, needs a token of its own"
    scored = sorted((100 * math.dist(lab(rgb), lab(c)), n, r) for n, r, c in tokens)
    fit = [x for x in scored if x[0] <= NEAR]
    good = [x for x in fit if not role or x[2] in ("", role) or (role, x[2]) == ("text", "large")]
    if good:
        d, n, _ = good[0]
        return f"{n} ({'same' if d < SAME else f'near, distance {d:.1f}'})"
    if fit:
        return f"no {role} token. {fit[0][1]} has this colour but is for something else"
    return "no token near it"


def files_in(paths):
    for p in paths:
        p = Path(p)
        if p.is_file():
            yield p
        for dp, dns, fns in os.walk(p):
            dns[:] = sorted(d for d in dns if d not in SKIP)
            for f in sorted(fns):
                if Path(f).suffix.lower() in CSS | CODE and ".min." not in f:
                    yield Path(dp) / f


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+", help="folders or files with screens")
    ap.add_argument("--tokens", action="append", default=[], help="the tokens file, left out of the search (may be repeated)")
    ap.add_argument("--max", type=int, default=0, help="how many are allowed today (default 0)")
    ap.add_argument("--all", action="store_true", help="print every place, not the first three per colour")
    a = ap.parse_args(argv)
    for p in a.paths + a.tokens:
        if not Path(p).exists():
            print(f"no such file or folder: {p}", file=sys.stderr)
            return 2
    tokens = []
    try:
        for t in a.tokens:
            tokens += read_tokens(t)
    except (OSError, ValueError) as e:
        print(f"cannot read the tokens file: {e}", file=sys.stderr)
        return 2
    if a.tokens and not tokens:
        print("the tokens file has no colour this script can read (it wants CSS like --text: #1c1c1e)", file=sys.stderr)
        return 2
    own, seen, skipped, allowed, hits = {Path(t).resolve() for t in a.tokens}, 0, [], 0, []
    for f in dict.fromkeys(files_in(a.paths)):
        if f.resolve() in own:
            continue
        try:
            text = contrast.read_text(f)
        except (OSError, UnicodeError):
            skipped.append(str(f))
            continue
        seen += 1
        css = f.suffix.lower() in CSS
        inside_style = False
        for i, line in enumerate(strip_comments(text, css).splitlines(), 1):
            inside_style = (inside_style or "<style" in line) and "</style" not in line
            found = literals(line, css or inside_style)
            if "colour-ok:" in line:
                allowed += len(found)
                continue
            hits += [(lit.lower() if role != "class" else lit, role, f"{f}:{i}") for lit, role in found]
    if not seen:
        print("no screen file was read (css, scss, less, html, js, jsx, ts, tsx, vue, svelte, astro)", file=sys.stderr)
        return 2
    counts = Counter((lit, role) for lit, role, _ in hits)
    if counts:
        print("| Colour | Times | Use instead | Where |\n|---|---|---|---|")
    for (lit, role), n in sorted(counts.items(), key=lambda x: (-x[1], x[0])):
        where = [w for l, r, w in hits if (l, r) == (lit, role)]
        more = "" if a.all or n <= 3 else f" and {n - 3} more"
        used = f"{lit} ({'as text' if role == 'text' else 'as background'})" if role in ("text", "surface") else lit
        print(f"| {used} | {n} | {nearest(lit, role, tokens) if a.tokens or role == 'class' else 'give --tokens to see'} "
              f"| {', '.join(where if a.all else where[:3])}{more} |")
    print(f"\n{len(hits)} colours outside the tokens in {len({w.rsplit(':', 1)[0] for *_, w in hits})} of {seen} files read, "
          f"{allowed} allowed by a note" + (f", limit {a.max}" if a.max else ""))
    if skipped:
        print("NOT READ: " + ", ".join(skipped))
    if len(hits) > a.max:
        return 1
    return 2 if skipped else 0


if __name__ == "__main__":
    sys.exit(main())
