#!/usr/bin/env python3
"""Secure-by-design checklist runner.

  python3 checklist.py list                       print the checklist as Markdown
  python3 checklist.py template > answers.json    an answers file to fill (pass, fail, n/a or unknown)
  python3 checklist.py report answers.json        a pass/fail report; exit 1 if any Critical or High item fails
                                                  (or the file has problems), exit 3 NOT REVIEWED if any Critical
                                                  or High item is still unknown, else exit 0
  python3 checklist.py headers saved-headers.txt   check a saved header dump (from curl -sI); with redirects
                                                  (curl -sIL) only the last answer is checked; exit 2 if the file
                                                  has no headers
It does NOT see your app: the report is only as true as the answers typed in, and unknown Medium or Low checks pass.
The headers check reads one saved answer. It does not see <meta> policies, other pages or what the policy breaks.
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


def one_line(text):
    """Text from the answers file for one cell of a table: no line break, no hidden character, no | and not endless."""
    text = "".join(c for c in " ".join(str(text).split()) if c.isprintable()).replace("|", "/")
    return text if len(text) <= 500 else text[:500] + "..."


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
        print(f"| {c['id']} | {c['title']} | {c['severity']} | {state.upper()} | {one_line(note)} |", file=out)
    tally = {s: sum(1 for r in rows if r[1] == s) for s in STATES}
    print("\n" + " / ".join(f"{s}: {n}" for s, n in tally.items()), file=out)
    for p in problems:
        print(f"problem: {one_line(p)}", file=out)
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


MIN_HSTS = 15552000  # 180 days


def parse_headers(text: str):
    """Parse saved response headers (for example from curl -sI). Repeated names are kept as a list.

    Each HTTP/ line starts a new answer, so after redirects the last one counts. A blank line ends the headers,
    so a body saved with them is not read as headers.
    """
    out, body = {}, False
    for line in text.splitlines():
        if line.upper().startswith("HTTP/"):
            out, body = {}, False
        elif not line.strip():
            body = bool(out)
        elif ":" in line and not body:
            k, v = line.split(":", 1)
            out.setdefault(k.strip().lower(), []).append(v.strip())
    return out


ANY_SOURCE = re.compile(r"(\*|data:|blob:|filesystem:|https?:|wss?:)|(https?://|\*://)\*?(:\*)?/?")


def csp_policies(h):
    """Every policy sent, as {directive: [sources]}. The first of two equal directives counts, as in a browser."""
    out = []
    for policy in ",".join(h.get("content-security-policy", [])).split(","):
        rules = {}
        for part in policy.split(";"):
            words = part.split()
            if words:
                rules.setdefault(words[0].lower(), [w if w.startswith("'nonce-") else w.lower() for w in words[1:]])
        if rules:
            out.append(rules)
    return out


def script_problem(rules):
    """Why this policy lets scripts in too easily, or an empty string."""
    src = rules.get("script-src", rules.get("default-src"))
    if src is None:
        return "no script-src or default-src, so scripts may load from anywhere"
    problem = source_problem(src)
    for name in ("script-src-elem", "script-src-attr"):  # a browser takes these instead of script-src when they are there
        found = source_problem(rules.get(name, []))
        problem = problem or (found and f"{name}: {found}")
    return problem


def source_problem(src):
    if "'unsafe-eval'" in src:
        return "'unsafe-eval' lets text run as code"
    strict = "'strict-dynamic'" in src
    if not strict and any(ANY_SOURCE.fullmatch(s) for s in src):
        return "scripts may load from anywhere (" + " ".join(s for s in src if ANY_SOURCE.fullmatch(s)) + ")"
    if "'unsafe-inline'" in src and not strict and not any(re.match(r"'(nonce|sha\d+)-", s) for s in src):
        return "bare 'unsafe-inline'"
    return ""


def check_headers(h):
    res = []
    hsts = " ".join(h.get("strict-transport-security", []))
    m = re.search(r"max-age\s*=\s*\"?(\d+)", hsts, re.I)
    res.append(("HSTS max-age of 180 days or more", bool(m and int(m.group(1)) >= MIN_HSTS)))
    csp = " ".join(h.get("content-security-policy", []))
    res.append(("CSP present", bool(csp)))
    policies = csp_policies(h)  # a browser applies all of them, so one strict policy is enough
    why = "" if any(not script_problem(p) for p in policies) else next((script_problem(p) for p in policies), "")
    name = "CSP scripts use a nonce or strict-dynamic, not bare unsafe-inline"
    res.append((name + (f": {why}" if why and why != "bare 'unsafe-inline'" else ""), bool(policies) and not why))
    framed = any("frame-ancestors" in p and not any(ANY_SOURCE.fullmatch(s) for s in p["frame-ancestors"]) for p in policies)
    xfo = " ".join(h.get("x-frame-options", [])).upper()
    res.append(("frame protection (frame-ancestors or X-Frame-Options)", framed or xfo in ("DENY", "SAMEORIGIN")))
    res.append(("X-Content-Type-Options: nosniff", "nosniff" in " ".join(h.get("x-content-type-options", [])).lower()))
    res.append(("Referrer-Policy present", bool(h.get("referrer-policy"))))
    res.append(("Permissions-Policy present", bool(h.get("permissions-policy"))))
    for i, c in enumerate(h.get("set-cookie", []), 1):
        low = {part.split("=")[0].strip().lower() for part in c.split(";")[1:]}  # not the cookie's own name or value
        res.append((f"cookie {i} has HttpOnly, Secure and SameSite", all(x in low for x in ("httponly", "secure", "samesite"))))
    return res


def add_extra(sub):
    hp = sub.add_parser("headers", help="check a saved header dump (curl -sI output)")
    hp.add_argument("file")


def run_extra(args, out):
    try:
        headers = parse_headers(read_text(args.file))
        if not headers:
            raise ValueError("no headers in the file, so nothing was checked")
    except (OSError, ValueError) as e:
        print(f"error: {args.file}: {e}", file=sys.stderr)
        return 2
    results = check_headers(headers)
    for name, ok in results:
        print(f"{'PASS' if ok else 'FAIL'}  {name}", file=out)
    return 0 if all(ok for _, ok in results) else 1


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
