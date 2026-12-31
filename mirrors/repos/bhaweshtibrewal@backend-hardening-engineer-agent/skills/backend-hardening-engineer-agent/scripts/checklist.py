#!/usr/bin/env python3
"""Backend Hardening Engineer Agent runner.

  python3 checklist.py list                       print the checklist as Markdown
  python3 checklist.py template > answers.json    an answers file to fill (pass, fail, n/a or unknown)
  python3 checklist.py report answers.json        a pass/fail report; exit 1 if any Critical or High item fails
                                                  (or the file has problems), exit 3 NOT REVIEWED if any Critical
                                                  or High item is still unknown, else exit 0
  python3 checklist.py hints [PATH]                grep-level hints that point at checks to verify
Standard library only. The checks live in checks.json next to this script.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
STATES = ("pass", "fail", "n/a", "unknown")
ORDER = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3}


def load_checks(path=HERE / "checks.json"):
    data = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    ids = [c["id"] for c in data]
    assert len(ids) == len(set(ids)), "duplicate check ids"
    return data


def cmd_list(checks, out):
    for c in checks:
        print(f"### {c['id']} {c['title']} ({c['severity']})\n", file=out)
        print(f"- Ask: {c['ask']}\n- Why: {c['why']}\n- Verify: {c['verify']}\n", file=out)
    return 0


def cmd_template(checks, out):
    print(json.dumps({c["id"]: {"state": "unknown", "note": ""} for c in checks}, indent=2), file=out)
    return 0


def build_report(checks, answers):
    rows, problems = [], []
    known = {c["id"] for c in checks}
    for k in answers:
        if k not in known:
            problems.append(f"unknown check id in answers: {k}")
    for c in checks:
        a = answers.get(c["id"], {})
        state = str(a.get("state", "unknown")).lower()
        if state not in STATES:
            problems.append(f"{c['id']}: state '{state}' is not one of {', '.join(STATES)}")
            state = "unknown"
        if state == "n/a" and not str(a.get("note", "")).strip():
            problems.append(f"{c['id']}: n/a needs a note saying why")
        rows.append((c, state, str(a.get("note", "")).strip()))
    rows.sort(key=lambda r: (r[1] != "fail", r[1] != "unknown", ORDER.get(r[0]["severity"], 9)))
    return rows, problems


def cmd_report(checks, answers_path, out):
    answers = json.loads(pathlib.Path(answers_path).read_text(encoding="utf-8"))
    rows, problems = build_report(checks, answers)
    print("| Id | Check | Severity | State | Note |\n|---|---|---|---|---|", file=out)
    for c, state, note in rows:
        print(f"| {c['id']} | {c['title']} | {c['severity']} | {state.upper()} | {note} |", file=out)
    tally = {s: sum(1 for r in rows if r[1] == s) for s in STATES}
    print("\n" + " / ".join(f"{s}: {n}" for s, n in tally.items()), file=out)
    for p in problems:
        print(f"problem: {p}", file=out)
    blocking = [c["id"] for c, s, _ in rows if s == "fail" and c["severity"] in ("Critical", "High")]
    unreviewed = [c["id"] for c, s, _ in rows if s == "unknown" and c["severity"] in ("Critical", "High")]
    if blocking:
        print("BLOCKING: " + " ".join(blocking), file=out)
    if unreviewed:
        # An untouched template must never read as a pass. Unknown on a Critical or High check is not reviewed.
        print("NOT REVIEWED: " + " ".join(unreviewed), file=out)
    if blocking or problems:
        return 1
    return 3 if unreviewed else 0


HINTS = [
    ("BH-03", "a public-prefixed env name looks like it holds a secret",
     re.compile(r"\b(NEXT_PUBLIC|VITE|REACT_APP|EXPO_PUBLIC|PUBLIC)_\w*(SECRET|PRIVATE|SERVICE_ROLE|PASSWORD)\w*")),
    ("BH-02", "a cache write with no visible expiry",
     re.compile(r"\.(set|hset|setex)\((?![^)]*(\bex\b|\bpx\b|EX|PX|ttl|TTL|expire|KEEPTTL))[^)]*\)")),
    ("BH-06", "a lookup by id alone, with no owner or tenant filter on the line",
     re.compile(r"(?i)where\s+\"?id\"?\s*=\s*(?!.*(owner|user_id|tenant|org_id|account_id))")),
    ("BH-08", "a payment or order create with no idempotency key on the line",
     re.compile(r"(?i)\b(charges|payments|payment_intents|orders|transfers|refunds)\.create\((?!.*idempoten)")),
    ("BH-09", "an uploaded file keeps its original name",
     re.compile(r"\b(originalname|original_filename|file\.filename|file\.name)\b")),
    ("BH-11", "an outbound HTTP call with no timeout on the line",
     re.compile(r"\brequests\.(get|post|put|patch|delete)\((?!.*timeout)")),
]
CODE_EXT = {".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".cjs", ".go", ".rb", ".php", ".java", ".kt", ".sql", ".env", ".example"}
SKIP = {".git", "node_modules", ".venv", "venv", "dist", "build", "__pycache__", "vendor"}


def hint_scan(root):
    root = pathlib.Path(root)
    files = [root] if root.is_file() else [f for f in root.rglob("*") if f.is_file()]
    for f in files:
        if SKIP.intersection(f.parts) or (f.suffix not in CODE_EXT and not f.name.startswith(".env")):
            continue
        try:
            text = f.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        for no, line in enumerate(text.splitlines(), 1):
            for cid, msg, rx in HINTS:
                if rx.search(line):
                    yield str(f), no, cid, msg


def add_extra(sub):
    hp = sub.add_parser("hints", help="grep-level hints that point at checks to verify by hand")
    hp.add_argument("root", nargs="?", default=".")


def run_extra(args, out):
    n = 0
    for f, no, cid, msg in hint_scan(args.root):
        n += 1
        print(f"{f}:{no} | {cid} | {msg}", file=out)
    print(f"{n} hint(s). Hints are leads, not findings: verify each by hand.", file=out)
    return 0


def main(argv=None, out=sys.stdout) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    sub.add_parser("template")
    r = sub.add_parser("report")
    r.add_argument("answers")
    add_extra(sub)
    args = p.parse_args(argv)
    checks = load_checks()
    if args.cmd == "list":
        return cmd_list(checks, out)
    if args.cmd == "template":
        return cmd_template(checks, out)
    if args.cmd == "report":
        return cmd_report(checks, args.answers, out)
    return run_extra(args, out)


if __name__ == "__main__":
    sys.exit(main())
