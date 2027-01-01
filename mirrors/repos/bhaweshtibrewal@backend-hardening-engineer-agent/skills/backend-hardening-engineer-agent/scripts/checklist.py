#!/usr/bin/env python3
"""Backend Hardening Engineer Agent runner.

  python3 checklist.py list                       print the checklist as Markdown
  python3 checklist.py template > answers.json    an answers file to fill (pass, fail, n/a or unknown)
  python3 checklist.py report answers.json        a pass/fail report; exit 1 if any Critical or High item fails
                                                  (or the file has problems), exit 3 NOT REVIEWED if any Critical
                                                  or High item is still unknown, else exit 0
  python3 checklist.py hints [PATH]                grep-level hints that point at checks to verify; exit 2 when
                                                  no code file was read
It does NOT see your app: the report is only as true as the answers typed in. Hints match single lines of code: a call
split over two lines gives no hint and neither does a language with no pattern. 0 hints is not a pass.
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


def read_text(path):
    """The text of a file saved as UTF-8 (with or without a mark, as Excel does) or as UTF-16 with a mark."""
    with open(path, "rb") as fh:
        raw = fh.read()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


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
    if not isinstance(answers, dict):
        return [(c, "unknown", "") for c in checks], ["the answers file must be one object with check ids, as `template` prints it"]
    known = {c["id"] for c in checks}
    for k in answers:
        if k not in known:
            problems.append(f"unknown check id in answers: {k}")
    for c in checks:
        a = answers.get(c["id"], {})
        if not isinstance(a, dict):
            problems.append(f"{c['id']}: the answer must look like {{\"state\": \"pass\", \"note\": \"\"}}, not {a!r}")
            a = {}
        state = str(a.get("state", "unknown")).strip().lower()
        if state not in STATES:
            problems.append(f"{c['id']}: state '{state}' is not one of {', '.join(STATES)}")
            state = "unknown"
        if state == "n/a" and not str(a.get("note", "")).strip():
            problems.append(f"{c['id']}: n/a needs a note saying why")
        rows.append((c, state, str(a.get("note", "")).strip()))
    rows.sort(key=lambda r: (r[1] != "fail", r[1] != "unknown", ORDER.get(r[0]["severity"], 9)))
    return rows, problems


def cmd_report(checks, answers_path, out):
    try:
        answers = json.loads(read_text(answers_path))
    except (OSError, ValueError) as e:
        print(f"error: {answers_path}: {e}", file=sys.stderr)
        return 2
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


def hint_scan(root, seen=None):
    """Yield (file, line, check, message). `seen` collects how many files were read, not code or not readable."""
    root = pathlib.Path(root)
    seen = {} if seen is None else seen
    seen.update(read=0, other=0, skipped=0, failed=[])
    base = root.parent if root.is_file() else root
    files = [root] if root.is_file() else [f for f in root.rglob("*") if f.is_file()]
    for f in files:
        if SKIP.intersection(f.relative_to(base).parts[:-1]):  # folders below the start, never the ones above it
            seen["skipped"] += 1
            continue
        if f.suffix.lower() not in CODE_EXT and not f.name.startswith(".env"):
            seen["other"] += 1
            continue
        try:
            raw = f.read_bytes()
        except OSError as e:
            seen["failed"].append(f"{f}: {e.strerror}")
            continue
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", errors="replace")
        seen["read"] += 1
        for no, line in enumerate(text.splitlines(), 1):
            for cid, msg, rx in HINTS:
                if rx.search(line):
                    yield str(f), no, cid, msg


def add_extra(sub):
    hp = sub.add_parser("hints", help="grep-level hints that point at checks to verify by hand")
    hp.add_argument("root", nargs="?", default=".")


def run_extra(args, out):
    n, seen = 0, {}
    if not pathlib.Path(args.root).exists():
        print(f"error: {args.root} does not exist, so nothing was read", file=sys.stderr)
        return 2
    for f, no, cid, msg in hint_scan(args.root, seen):
        n += 1
        print(f"{f}:{no} | {cid} | {msg}", file=out)
    for line in seen["failed"]:
        print(f"NOT READ {line}", file=out)
    if not seen["read"]:
        print(f"error: no code file was read in {args.root} ({seen['other']} other file(s), {seen['skipped']} in skipped folders)", file=sys.stderr)
        return 2
    if pathlib.Path(args.root).is_dir():
        print(f"read {seen['read']} code file(s); left out {seen['other']} other file(s) and {seen['skipped']} in folders such as node_modules and build", file=out)
    print(f"{n} hint(s). Hints are leads, not findings: verify each by hand.", file=out)
    return 2 if seen["failed"] else 0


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
