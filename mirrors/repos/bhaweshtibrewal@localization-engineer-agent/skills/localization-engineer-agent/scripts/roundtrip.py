#!/usr/bin/env python3
"""Numbered translation round trip: worksheet, import and audit. Standard library only.

  roundtrip.py worksheet source.json translations.json LANG out.txt map.json
  roundtrip.py import reply.txt map.json translations.json LANG [--overwrite]
  roundtrip.py audit source.json translations.json [--keep keep.txt] [--strict]

source.json: {"key": "source text"}. translations.json: {"lang": {"key": "text"}}. Both flat: a nested file is refused.
A line break inside a text is written as \\n in the worksheet and turned back on import. The audit also compares
placeholders such as {name}, {0}, %s and %1$s. worksheet never writes over an earlier sheet or map: the numbers
of a reply belong to the map that was made with its sheet. With --overwrite the old translations file is kept as a dated copy.
Exit codes: 0 clean, 1 lines missing (import, audit --strict), 2 nothing could be checked or a wrong option.
"""
import datetime
import json
import os
import pathlib
import re
import shutil
import sys
import unicodedata

LINE = re.compile(r"^\s*(?:[-*]\s*)?(?:\*\*)?\s*(\d+)\s*(?:\*\*)?\s*(?:\||\.|\)|:|\t)\s*(.+?)\s*$")


class Stop(Exception):
    """Nothing could be checked: exit 2 and one line that says why."""


def show(text, most=80):
    """Text from a file, safe on a screen: one line, no control codes, no hidden characters, not endless."""
    flat = "".join(c for c in " ".join(text.split()) if unicodedata.category(c) not in ("Cc", "Cf"))
    return flat[:most]


def read_text(p):
    """UTF-8 with or without a byte order mark, or UTF-16 with one."""
    raw = pathlib.Path(p).read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


def read_json(p, default=None):
    p = pathlib.Path(p)
    if not p.exists() and default is not None:
        return default
    return json.loads(read_text(p))


def flat(table, name, empty_ok=False):
    """The table when it is {"key": "text"}. Anything else stops the run, because its text would be lost."""
    if not isinstance(table, dict) or (not table and not empty_ok):
        raise Stop(f"{name} holds no texts")
    bad = [k for k, v in table.items() if not isinstance(v, str) and not (empty_ok and v is None)]
    if bad:
        raise Stop(f"{name}: {', '.join(map(str, bad[:5]))} is not a text. Flatten nested keys to a.b first")
    return table


def read_translations(p, must_exist=False):
    trans = read_json(p, None if must_exist else {})
    if not isinstance(trans, dict):
        raise Stop(f"{p} is not a table of languages")
    for lang, table in trans.items():
        flat(table, f"{p}, {lang}", empty_ok=True)
    return trans


def to_line(text):
    """One worksheet line: a line break becomes \\n, a written backslash before n is doubled."""
    return re.sub(r"\r\n|\n|\r", lambda m: "\\n", text.replace("\\n", "\\\\n"))


def from_line(text):
    return re.sub(r"\\\\n|[ ]?\\n[ ]?", lambda m: "\\n" if m.group(0).startswith("\\\\") else "\n", text)


PRINTF = re.compile(r"%\((\w+)\)[sdif]|(%(?:\d+\$)?[-+0#]*\d*(?:\.\d+)?(?:hh|h|ll|l|z)?[sd]|"
                    r"%(?:\d+\$)?[-+0#]*\d*(?:\.\d+)?l?[@fiuxXeEgGc](?!\w))")
PLURALS = {"zero", "one", "two", "few", "many", "other"}


DOUBLE = re.compile(r"\{\{\s*([\w.]+)\s*\}\}")
SINGLE = re.compile(r"\s*([\w.]+)\s*(?:,\s*(\w+)\s*(?:,(.*))?)?$", re.S)


def _pairs(s):
    """{index of an opening brace: index of the brace that closes it}. One without an end is not in it."""
    waiting, pairs = [], {}
    for j, c in enumerate(s):
        if c == "{":
            waiting.append(j)
        elif c == "}" and waiting:
            pairs[waiting.pop()] = j
    return pairs


def icu(s):
    """(names at the top level, names inside branches, [(name, kind, keywords)]) of the {..} parts of a message."""
    top, inner, forks, i, pairs = [], [], [], 0, _pairs(s)
    while (i := s.find("{", i)) >= 0:
        if m := DOUBLE.match(s, i):
            top.append(m.group(1))
            i = m.end()
            continue
        end = pairs.get(i, -1)
        m = SINGLE.match(s, i + 1, end) if end > 0 else None
        if m:
            top.append(m.group(1))
            if (m.group(2) or "").lower() in ("plural", "select", "selectordinal"):
                rest, words, j = m.group(3) or "", [], 0
                ends = _pairs(rest)
                while (k := rest.find("{", j)) >= 0:
                    stop = ends.get(k, -1)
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



def write_json(p, obj):
    pathlib.Path(p).write_text(json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def worksheet(source, trans, lang):
    have = trans.get(lang, {})
    todo = [k for k in sorted(source) if not have.get(k)]
    lines = [f"{i} | {to_line(source[k])}" for i, k in enumerate(todo, 1)]
    mapping = {str(i): k for i, k in enumerate(todo, 1)}
    return "\n".join(lines) + ("\n" if lines else ""), mapping


def read_reply(text):
    """(number: text, numbers given twice with another text, lines between numbered lines that have no number)."""
    out, twice, loose, waiting = {}, set(), [], []
    for raw in re.split(r"\r\n|\n|\r", text):
        m = LINE.match(raw)
        if m and m.group(2).strip():
            value = from_line(m.group(2).strip().strip("*").strip())
            if out.setdefault(m.group(1), value) != value:
                twice.add(m.group(1))
            loose += waiting
            waiting = []
        elif raw.strip() and out:
            waiting.append(raw.strip())
    return out, twice, loose


def parse_reply(text):
    return read_reply(text)[0]


def do_import(reply, mapping, trans, lang, overwrite=False):
    got, twice, loose = read_reply(reply)
    for num in twice:
        del got[num]  # two texts for one number: guessing would put a text under the wrong key
    table = trans.setdefault(lang, {})
    filled = skipped = 0
    for num, text in got.items():
        key = mapping.get(num)
        if key is None:
            continue
        if table.get(key) and not overwrite:
            skipped += 1
            continue
        table[key] = text
        filled += 1
    # a number already filled in an earlier run is not missing, so re-running only the gaps exits 0
    missing = sorted((n for n in mapping if n not in got and not table.get(mapping[n])), key=int)
    return {"expected": len(mapping), "filled": filled, "skipped": skipped, "missing": missing,
            "twice": sorted(twice, key=int), "loose": loose, "unknown": sorted((n for n in got if n not in mapping), key=int)}


def audit(source, trans, keep=()):
    keep = {" ".join(k.split()).casefold() for k in keep if k.strip()}
    report = {}
    for lang, table in sorted(trans.items()):
        report[lang] = {
            "missing": sorted(k for k in source if not table.get(k)),
            "orphans": sorted(k for k in table if k not in source),
            "same_as_source": sorted(k for k in source if table.get(k) == source[k] and " ".join(source[k].split()).casefold() not in keep),
            "placeholders": sorted(k for k in source if table.get(k) and placeholders(table[k]) != placeholders(source[k])),
        }
    return report


OPTIONS = {"worksheet": (), "import": ("--overwrite",), "audit": ("--keep", "--strict")}


def main(argv):
    try:
        return run(argv)
    except (Stop, OSError, ValueError, AttributeError) as e:
        print(f"roundtrip: stopped, nothing was checked or written: {e}")
        return 2


def run(argv):
    if not argv:
        print(__doc__)
        return 2
    cmd, rest = argv[0], argv[1:]
    wrong = [a for a in rest if a.startswith("--") and a not in OPTIONS.get(cmd, ())]
    if wrong:
        raise Stop(f"unknown option {', '.join(wrong)}")
    if cmd == "worksheet" and len(rest) == 5:
        for p in rest[3:]:
            if os.path.lexists(p):
                raise Stop(f"{p} exists. A reply fits only the map made with its sheet, so give both new names")
        text, mapping = worksheet(flat(read_json(rest[0]), rest[0]), read_translations(rest[1]), rest[2])
        pathlib.Path(rest[3]).write_text(text, encoding="utf-8")
        write_json(rest[4], mapping)
        print(f"{len(mapping)} lines to translate for {rest[2]}")
        return 0
    if cmd == "import" and len(rest) >= 4:
        trans = read_translations(rest[2])
        overwrite = "--overwrite" in rest
        res = do_import(read_text(rest[0]), flat(read_json(rest[1]), rest[1]), trans, rest[3], overwrite)
        old = pathlib.Path(rest[2])
        if overwrite and old.exists():
            copy = old.with_name(f"{old.name}.{datetime.datetime.now():%Y-%m-%d-%H%M%S}.bak")
            shutil.copy2(old, copy)
            print(f"old translations kept in {copy}")
        write_json(rest[2], trans)
        print(f"{rest[3]}: expected {res['expected']}, filled {res['filled']}, kept existing {res['skipped']}, "
              f"missing {len(res['missing'])}")
        if res["twice"]:
            print("not imported, two different texts for one number: " + ", ".join(res["twice"]))
        if res["unknown"]:
            print("not imported, number not in the map: " + ", ".join(res["unknown"]))
        for line in res["loose"]:
            print(f"not imported, no number: {show(line)}")
        if res["missing"]:
            print("missing numbers: " + ", ".join(res["missing"]) + " (re-run these only)")
            return 1
        return 1 if res["twice"] or res["loose"] else 0
    if cmd == "audit" and len(rest) >= 2:
        keep = []
        if "--keep" in rest:
            at = rest.index("--keep") + 1
            if at >= len(rest) or rest[at].startswith("--"):
                raise Stop("--keep needs a file")
            keep = read_text(rest[at]).splitlines()
            if not any(k.strip() for k in keep):
                raise Stop(f"{rest[at]} holds no terms to keep")
        source, trans = flat(read_json(rest[0]), rest[0]), read_translations(rest[1], must_exist=True)
        if not trans:
            raise Stop(f"{rest[1]} holds no language")
        rep = audit(source, trans, keep)
        bad = 0
        for lang, r in rep.items():
            print(f"{lang}: missing {len(r['missing'])}, orphans {len(r['orphans'])}, "
                  f"same as source {len(r['same_as_source'])}")
            for k in r["missing"]:
                print(f"  missing {k}")
            for k in r["orphans"]:
                print(f"  orphan {show(k, 300)}")
            for k in r["same_as_source"]:
                print(f"  same as source {k}")
            for k in r["placeholders"]:
                print(f"  placeholders differ {k}: source {placeholders(source[k])}, {lang} {placeholders(trans[lang][k])}")
            bad += len(r["missing"]) + len(r["placeholders"])
        return 1 if (bad and "--strict" in rest) else 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
