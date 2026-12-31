#!/usr/bin/env python3
"""Lint product strings at scale. Standard library only.

  string_lint.py en.json [--compare fr.json de.json] [--max 80] [--limits limits.json]
                 [--glossary glossary.csv] [--stock stock.txt]

Message files: JSON (flat or nested; nested keys become a.b.c) or a simple TS/JS file with one
`key: "value"` pair per line. Checks:
- length over --max, or over a per-key limit from limits.json ({"key": 40});
- glossary "do not use" words (CSV with columns use,do_not_use; several words split by |);
- stock phrases (a built-in short list, or one phrase per line in --stock);
- placeholders that differ between the base file and each --compare file ({name}, {{name}}, %s, %(name)s and ICU
  {count, plural, ...}), plus keys missing from or extra in a locale.
Prints FILE | KEY | problem and exits 1 when anything is found.
"""
import argparse
import csv
import json
import pathlib
import re
import sys

STOCK = ["oops", "something went wrong", "please try again later", "we're excited", "seamless", "simply",
         "unlock", "leverage", "at your fingertips", "game-changer", "whoops"]
TS_LINE = re.compile(r"""^\s*['"]?([\w.-]+)['"]?\s*:\s*(['"`])(.*)\2\s*,?\s*$""")
PH = re.compile(r"\{\{\s*([A-Za-z_][\w.]*)\s*\}\}|\{\s*([A-Za-z_][\w.]*)\s*(?:,[^{}]*(?:\{[^{}]*\}[^{}]*)*)?\}|%\((\w+)\)s|(%s|%d)")


def flatten(obj, prefix=""):
    out = {}
    for k, v in obj.items():
        key = f"{prefix}.{k}" if prefix else str(k)
        if isinstance(v, dict):
            out.update(flatten(v, key))
        elif isinstance(v, str):
            out[key] = v
    return out


def load(path):
    p = pathlib.Path(path)
    text = p.read_text(encoding="utf-8")
    if p.suffix == ".json":
        return flatten(json.loads(text))
    out = {}
    for line in text.splitlines():
        m = TS_LINE.match(line)
        if m:
            out[m.group(1)] = m.group(3)
    return out


def placeholders(s):
    found = []
    for m in PH.finditer(s):
        found.append(next(g for g in m.groups() if g))
    return sorted(found)


def visible_text(s):
    """Text a user reads: ICU plural branches kept, placeholder names removed."""
    return re.sub(r"\{\s*[A-Za-z_][\w.]*\s*\}|\{\{[^}]*\}\}|%\(\w+\)s|%[sd]", "", s)


def load_glossary(path):
    bad = {}
    with open(path, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            use = (r.get("use") or "").strip()
            for w in (r.get("do_not_use") or "").split("|"):
                if w.strip():
                    bad[w.strip().lower()] = use
    return bad


def lint(base, others=None, max_len=None, limits=None, glossary=None, stock=None, base_name="base"):
    probs = []
    limits, glossary, others = limits or {}, glossary or {}, others or {}
    stock = STOCK if stock is None else stock
    for key, s in base.items():
        limit = limits.get(key, max_len)
        text = visible_text(s)
        if limit and len(text) > limit:
            probs.append((base_name, key, f"{len(text)} characters, over the {limit} limit"))
        low = text.lower()
        for word, use in glossary.items():
            if re.search(rf"(?<!\w){re.escape(word)}(?!\w)", low):
                probs.append((base_name, key, f"glossary: {word!r}" + (f", use {use!r}" if use else "")))
        for phrase in stock:
            if re.search(rf"(?<!\w){re.escape(phrase.lower())}(?!\w)", low):
                probs.append((base_name, key, f"stock phrase: {phrase!r}"))
    for name, loc in others.items():
        for key in sorted(set(base) - set(loc)):
            probs.append((name, key, "missing in this locale"))
        for key in sorted(set(loc) - set(base)):
            probs.append((name, key, "extra key not in the base file"))
        for key in sorted(set(base) & set(loc)):
            a, b = placeholders(base[key]), placeholders(loc[key])
            if a != b:
                probs.append((name, key, f"placeholders differ: base {a} vs {b}"))
    return probs


MEMBER = "ux-writer-agent"


def load_profile(path, member=MEMBER):
    """Key: value facts from the crew profile and this member's file beside it (.crew/<member>.md).

    A missing folder or file gives an empty dict, so the script runs the same with no .crew/ at all.
    Only plain keys are read; secrets never belong in these files.
    """
    import os
    import re
    facts = {}
    if not path:
        return facts
    folder = os.path.dirname(os.path.abspath(path))
    for p in (path, os.path.join(folder, member + ".md")):
        try:
            with open(p, encoding="utf-8") as fh:
                for line in fh:
                    m = re.match(r"^([a-z][a-z0-9_]*):[ \t]*(.*?)\s*$", line)
                    if m and m.group(2):
                        facts[m.group(1)] = m.group(2)
        except (OSError, UnicodeDecodeError):
            continue
    return facts


def _choice(*allowed):
    """A cast that accepts one of the allowed words (the first word of the value, any case)."""
    def cast(value):
        word = str(value).split()[0].lower() if str(value).split() else ""
        if word not in allowed:
            raise ValueError(value)
        return word
    return cast


def _pick(cli, facts, key, cast, default):
    """Command-line value first, then the profile key, then the built-in default."""
    if cli is not None:
        return cli
    try:
        return cast(facts[key])
    except (KeyError, ValueError, TypeError):
        return default


SERIAL_COMMA = re.compile(r"\b[\w'-]+(?: [\w'-]+){0,3}, [\w'-]+(?: [\w'-]+){0,3}, (?:and|or) \w+", re.I)


def punctuation(strings, name, long_dash="flag", serial_comma="flag"):
    """House punctuation: the long dash and a comma before the final and/or (shared profile keys)."""
    probs = []
    for key, text in strings.items():
        if long_dash == "flag" and chr(0x2014) in text:
            probs.append((name, key, "long dash: use a full stop, comma or colon"))
        if serial_comma == "flag" and SERIAL_COMMA.search(text):
            probs.append((name, key, "comma before the final and/or"))
    return probs


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("base")
    ap.add_argument("--compare", nargs="*", default=[])
    ap.add_argument("--max", type=int, default=None)
    ap.add_argument("--limits", default="")
    ap.add_argument("--glossary", default="")
    ap.add_argument("--stock", default="")
    ap.add_argument("--long-dash", choices=("flag", "allow"), default=None, help="profile key long_dash, default flag")
    ap.add_argument("--serial-comma", choices=("flag", "off"), default=None, help="profile key serial_comma, default flag")
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
    a = ap.parse_args(argv)
    facts = load_profile(a.profile)
    a.max = _pick(a.max, facts, "max_chars", int, None)
    a.long_dash = _pick(a.long_dash, facts, "long_dash", _choice("flag", "allow"), "flag")
    a.serial_comma = _pick(a.serial_comma, facts, "serial_comma", _choice("flag", "off"), "flag")
    base = load(a.base)
    others = {c: load(c) for c in a.compare}
    limits = json.loads(pathlib.Path(a.limits).read_text(encoding="utf-8")) if a.limits else {}
    glossary = load_glossary(a.glossary) if a.glossary else {}
    stock = [ln.strip() for ln in pathlib.Path(a.stock).read_text(encoding="utf-8").splitlines() if ln.strip()] if a.stock else None
    probs = lint(base, others, a.max, limits, glossary, stock, a.base)
    probs += punctuation(base, a.base, a.long_dash, a.serial_comma)
    for f, k, p in probs:
        print(f"{f} | {k} | {p}")
    print(f"{len(base)} strings, {len(others)} locale(s) compared, {len(probs)} problems")
    return 1 if probs else 0


if __name__ == "__main__":
    sys.exit(main())
