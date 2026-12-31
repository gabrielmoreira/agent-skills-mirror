#!/usr/bin/env python3
"""Numbered translation round trip: worksheet, import and audit. Standard library only.

  roundtrip.py worksheet source.json translations.json LANG out.txt map.json
  roundtrip.py import reply.txt map.json translations.json LANG [--overwrite]
  roundtrip.py audit source.json translations.json [--keep keep.txt] [--strict]

source.json: {"key": "source text"}. translations.json: {"lang": {"key": "text"}}.
"""
import json
import pathlib
import re
import sys

LINE = re.compile(r"^\s*(?:[-*]\s*)?(?:\*\*)?\s*(\d+)\s*(?:\*\*)?\s*(?:\||\.|\)|:|\t)\s*(.+?)\s*$")


def read_json(p, default=None):
    p = pathlib.Path(p)
    if not p.exists() and default is not None:
        return default
    return json.loads(p.read_text(encoding="utf-8"))


def write_json(p, obj):
    pathlib.Path(p).write_text(json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def worksheet(source, trans, lang):
    have = trans.get(lang, {})
    todo = [k for k in sorted(source) if not have.get(k)]
    lines = [f"{i} | {source[k]}" for i, k in enumerate(todo, 1)]
    mapping = {str(i): k for i, k in enumerate(todo, 1)}
    return "\n".join(lines) + ("\n" if lines else ""), mapping


def parse_reply(text):
    out = {}
    for raw in text.splitlines():
        m = LINE.match(raw)
        if m and m.group(2).strip():
            out.setdefault(m.group(1), m.group(2).strip().strip("*").strip())
    return out


def do_import(reply, mapping, trans, lang, overwrite=False):
    got = parse_reply(reply)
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
    return {"expected": len(mapping), "filled": filled, "skipped": skipped, "missing": missing}


def audit(source, trans, keep=()):
    keep = set(keep)
    report = {}
    for lang, table in sorted(trans.items()):
        report[lang] = {
            "missing": sorted(k for k in source if not table.get(k)),
            "orphans": sorted(k for k in table if k not in source),
            "same_as_source": sorted(k for k in source if table.get(k) == source[k] and source[k] not in keep),
        }
    return report


def main(argv):
    if not argv:
        print(__doc__)
        return 2
    cmd, rest = argv[0], argv[1:]
    if cmd == "worksheet" and len(rest) == 5:
        text, mapping = worksheet(read_json(rest[0]), read_json(rest[1], {}), rest[2])
        pathlib.Path(rest[3]).write_text(text, encoding="utf-8")
        write_json(rest[4], mapping)
        print(f"{len(mapping)} lines to translate for {rest[2]}")
        return 0
    if cmd == "import" and len(rest) >= 4:
        trans = read_json(rest[2], {})
        res = do_import(pathlib.Path(rest[0]).read_text(encoding="utf-8"), read_json(rest[1]), trans, rest[3],
                        "--overwrite" in rest)
        write_json(rest[2], trans)
        print(f"{rest[3]}: expected {res['expected']}, filled {res['filled']}, kept existing {res['skipped']}, "
              f"missing {len(res['missing'])}")
        if res["missing"]:
            print("missing numbers: " + ", ".join(res["missing"]) + " (re-run these only)")
            return 1
        return 0
    if cmd == "audit" and len(rest) >= 2:
        keep = []
        if "--keep" in rest:
            keep = pathlib.Path(rest[rest.index("--keep") + 1]).read_text(encoding="utf-8").splitlines()
        rep = audit(read_json(rest[0]), read_json(rest[1], {}), keep)
        bad = 0
        for lang, r in rep.items():
            print(f"{lang}: missing {len(r['missing'])}, orphans {len(r['orphans'])}, "
                  f"same as source {len(r['same_as_source'])}")
            for k in r["missing"]:
                print(f"  missing {k}")
            for k in r["orphans"]:
                print(f"  orphan {k}")
            for k in r["same_as_source"]:
                print(f"  same as source {k}")
            bad += len(r["missing"])
        return 1 if (bad and "--strict" in rest) else 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
