#!/usr/bin/env python3
"""Lint product strings at scale. Standard library only.

  string_lint.py en.json [--compare fr.json de.json] [--max 80] [--limits limits.json]
                 [--glossary glossary.csv] [--stock stock.txt]

Message files: JSON or a simple TS/JS object of texts (nested keys become a.b.c). Checks:
- length over --max, or over a per-key limit from limits.json ({"key": 40});
- glossary "do not use" words (CSV with columns use,do_not_use; several words split by |);
- stock phrases (a built-in short list, or one phrase per line in --stock);
- placeholders that differ between the base file and each --compare file ({name}, {{name}}, {0}, %s, %1$s,
  %.2f, %@, %(name)s and ICU {count, plural, ...}), plus keys missing from, empty in or extra in a locale;
- ICU messages without "other" and translated ICU keywords.
Prints FILE | KEY | problem and exits 1 when anything is found. Exit 2 when nothing could be checked: a missing file,
no strings, an empty word list or a glossary without the column do_not_use.
"""
import argparse
import csv
import io
import json
import pathlib
import re
import sys

STOCK = ["oops", "something went wrong", "please try again later", "we're excited", "seamless", "simply",
         "unlock", "leverage", "at your fingertips", "game-changer", "whoops"]
TOKEN = re.compile(r"""//[^\n]*|/\*.*?\*/|(['"`])((?:\\.|(?!\1).)*)\1|([A-Za-z_$][\w$-]*|\d+)|([{}\[\]:+])""", re.S)
PRINTF = re.compile(r"%\((\w+)\)[sdif]|(%(?:\d+\$)?[-+0#]*\d*(?:\.\d+)?(?:hh|h|ll|l|z)?[sd]|"
                    r"%(?:\d+\$)?[-+0#]*\d*(?:\.\d+)?l?[@fiuxXeEgGc](?!\w))")
PLURALS = {"zero", "one", "two", "few", "many", "other"}


def _close(s, i):
    """Index of the brace that closes the one at i, or -1."""
    depth = 0
    for j in range(i, len(s)):
        depth += (s[j] == "{") - (s[j] == "}")
        if depth == 0:
            return j
    return -1


def icu(s):
    """(names at the top level, names inside branches, [(name, kind, keywords)]) of the {..} parts of a message."""
    top, inner, forks, i = [], [], [], 0
    while (i := s.find("{", i)) >= 0:
        if s.startswith("{{", i) and (m := re.match(r"\{\{\s*([\w.]+)\s*\}\}", s[i:])):
            top.append(m.group(1))
            i += m.end()
            continue
        end = _close(s, i)
        m = re.match(r"\s*([\w.]+)\s*(?:,\s*(\w+)\s*(?:,(.*))?)?$", s[i + 1:end], re.S) if end > 0 else None
        if m:
            top.append(m.group(1))
            if (m.group(2) or "").lower() in ("plural", "select", "selectordinal"):
                rest, words, j = m.group(3) or "", [], 0
                while (k := rest.find("{", j)) >= 0:
                    stop = _close(rest, k)
                    if stop < 0:
                        break
                    words.append(re.sub(r"offset:\s*\d+", "", rest[j:k]).strip())
                    a, b, c = icu(rest[k + 1:stop])
                    inner += a + b
                    forks += c
                    j = stop + 1
                forks.append((m.group(1), m.group(2).lower(), words))
        i = end + 1 if end > 0 else i + 1
    return top, inner, forks


def placeholders(s):
    """Every name or code a program fills in: {name}, {{name}}, {0}, %s, %1$s, %.2f, %@, %(name)s and ICU arguments."""
    top, inner, _ = icu(s)
    codes = [m.group(1) or m.group(2) for m in PRINTF.finditer(s)]
    return sorted(top + [n for n in set(inner) if n not in top] + codes)


class Stop(Exception):
    """Nothing could be checked: exit 2 and one line that says why."""


def read_text(path):
    """UTF-8 with or without a byte order mark (Excel writes one), or UTF-16 with one."""
    raw = pathlib.Path(path).read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


def plain(text):
    """Lower case, one kind of apostrophe and single spaces, so a phrase over two lines still matches."""
    return " ".join(text.replace(chr(0x2019), "'").lower().split())


def flatten(obj, prefix="", unread=None):
    out = {}
    for k, v in obj.items() if isinstance(obj, dict) else enumerate(obj):
        key = f"{prefix}.{k}" if prefix else str(k)
        if isinstance(v, (dict, list)):
            out.update(flatten(v, key, unread))
        elif isinstance(v, str):
            out[key] = v
        elif unread is not None:
            unread.append(key)
    return out


def read_object(text, unread=None):
    """The texts of a TS/JS object: any layout, nested, with comments. Values that are code go to unread."""
    toks = [m for m in TOKEN.finditer(text) if m.group(1) or m.group(3) or m.group(4)]
    word = [m.group(2) if m.group(1) else m.group(3) for m in toks]
    mark = [m.group(4) for m in toks] + [None, None]
    out, stack, i = {}, [["", None]], 0

    def name(key=None):
        prefix, count = stack[-1]
        if key is None and count is not None:
            key, stack[-1][1] = count, count + 1
        return prefix if key is None else f"{prefix}.{key}" if prefix else str(key)

    def value(i, key):
        parts = []
        while i < len(toks) and toks[i].group(1):
            parts.append(re.sub(r"\\(.)", lambda m: {"n": "\n", "t": "\t", "u": "\\u"}.get(m.group(1), m.group(1)), word[i], flags=re.S))
            if mark[i + 1] != "+":
                break
            i += 2
        out[key] = "".join(parts)
        return i + 1

    while i < len(toks):
        if word[i] is not None and mark[i + 1] == ":":
            key, i = str(word[i]), i + 2
            if i < len(toks) and toks[i].group(1):
                i = value(i, name(key))
            elif mark[i] in ("{", "["):
                stack.append([name(key), 0 if mark[i] == "[" else None])
                i += 1
            elif len(stack) > 1 and unread is not None:
                unread.append(name(key))
        elif mark[i] in ("{", "["):
            stack.append([name(), 0 if mark[i] == "[" else None])
            i += 1
        elif mark[i] in ("}", "]"):
            if len(stack) > 1:
                stack.pop()
            i += 1
        elif toks[i].group(1) and stack[-1][1] is not None:
            i = value(i, name())
        else:
            i += 1
    return out


def load(path, unread=None):
    p = pathlib.Path(path)
    text = read_text(p)
    out = flatten(json.loads(text), "", unread) if p.suffix.lower() == ".json" else read_object(text, unread)
    if not out:
        raise Stop(f"{path} holds no strings")
    return out


def icu_problems(s, base=None):
    """What makes an ICU message fail at run time."""
    probs = []
    keys = {n: set(w) for n, k, w in icu(base)[2] if k == "select"} if base else {}
    for name, kind, words in icu(s)[2]:
        if "other" not in words:
            probs.append(f"ICU {kind} of {name!r} has no 'other'")
        wrong = [w for w in words if w not in PLURALS and not re.fullmatch(r"=\d+", w)] if kind != "select" else []
        if wrong:
            probs.append(f"ICU {kind} of {name!r}: {', '.join(wrong)} is not a plural keyword (they are never translated)")
        if name in keys and keys[name] != set(words) and kind == "select":
            probs.append(f"ICU select of {name!r}: keywords {sorted(set(words))}, base {sorted(keys[name])}")
    return probs


def visible_text(s):
    """Text a user reads: ICU plural branches kept, placeholder names removed."""
    return re.sub(r"\{\s*[A-Za-z_][\w.]*\s*\}|\{\{[^}]*\}\}|%\(\w+\)s|%[sd]", "", s)


def load_glossary(path):
    bad = {}
    text = read_text(path)
    first = text.lstrip().split("\n", 1)[0]
    rows = csv.reader(io.StringIO(text, newline=""), delimiter=max(",;\t", key=first.count))
    head = [re.sub(r"[\s-]+", "_", h.strip().lower()) for h in next(rows, [])]
    if "do_not_use" not in head:
        raise Stop(f"{path} has no column do_not_use (found: {', '.join(head) or 'nothing'})")
    for row in rows:
        r = dict(zip(head, row))
        for w in r.get("do_not_use", "").split("|"):
            if w.strip():
                bad[plain(w)] = r.get("use", "").strip()
    if not bad:
        raise Stop(f"{path} lists no words")
    return bad


def load_limits(path, base):
    limits = {}
    for key, value in json.loads(read_text(path)).items():
        try:
            limits[key] = int(value)
        except (TypeError, ValueError):
            raise Stop(f"{path}: the limit of {key!r} is not a number") from None
    return limits, [(str(path), key, "limit for a key that is not in the base file") for key in limits if key not in base]


def lint(base, others=None, max_len=None, limits=None, glossary=None, stock=None, base_name="base"):
    probs = []
    limits, glossary, others = limits or {}, glossary or {}, others or {}
    stock = STOCK if stock is None else stock
    for key, s in base.items():
        limit = limits.get(key, max_len)
        text = visible_text(s)
        if limit and len(text) > limit:
            probs.append((base_name, key, f"{len(text)} characters, over the {limit} limit"))
        low = plain(text)
        probs += [(base_name, key, p) for p in icu_problems(s)]
        for word, use in glossary.items():
            if re.search(rf"(?<!\w){re.escape(word)}(?!\w)", low):
                probs.append((base_name, key, f"glossary: {word!r}" + (f", use {use!r}" if use else "")))
        for phrase in stock:
            if re.search(rf"(?<!\w){re.escape(plain(phrase))}(?!\w)", low):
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
            if base[key].strip() and not loc[key].strip():
                probs.append((name, key, "empty in this locale"))
            probs += [(name, key, p) for p in icu_problems(loc[key], base[key])]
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
    try:
        return run(argv)
    except (Stop, OSError, ValueError, AttributeError, csv.Error) as e:
        print(f"string_lint: nothing was checked: {e}")
        return 2


def run(argv=None):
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
    if a.max is None and facts.get("max_chars"):
        print(f"NOT CHECKED: length, because max_chars in the profile is not a number: {facts['max_chars']}")
    unread = {f: [] for f in [a.base, *a.compare]}
    base = load(a.base, unread[a.base])
    others = {c: load(c, unread[c]) for c in a.compare}
    for f, keys in unread.items():
        if keys:
            print(f"NOT CHECKED: {f} has {len(keys)} value(s) that are not text: {', '.join(keys[:5])}")
    limits, extra = load_limits(a.limits, base) if a.limits else ({}, [])
    glossary = load_glossary(a.glossary) if a.glossary else {}
    stock = [ln.strip() for ln in read_text(a.stock).splitlines() if ln.strip()] if a.stock else None
    if stock == []:
        raise Stop(f"{a.stock} lists no phrases")
    probs = extra + lint(base, others, a.max, limits, glossary, stock, a.base)
    probs += punctuation(base, a.base, a.long_dash, a.serial_comma)
    for f, k, p in probs:
        print(f"{f} | {k} | {p}")
    print(f"{len(base)} strings, {len(others)} locale(s) compared, {len(probs)} problems")
    return 1 if probs else 0


if __name__ == "__main__":
    sys.exit(main())
