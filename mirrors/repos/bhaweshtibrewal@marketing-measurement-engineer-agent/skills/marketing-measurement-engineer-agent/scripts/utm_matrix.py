#!/usr/bin/env python3
"""Build and lint UTM links, and check a tracking plan. Standard library only.

  utm_matrix.py build matrix.csv [--media a,b,c]   tagged links as CSV on stdout, lint problems on stderr
  utm_matrix.py plan tracking-plan.csv              fails when no key event exists or a tap counts as the lead
"""
import csv
import io
import re
import sys
from urllib.parse import urlencode, urlparse, parse_qsl, urlunparse

MEDIA = {"cpc", "display", "paid_social", "social", "email", "referral", "affiliate", "qr", "sms", "chat", "print", "video"}
FIELDS = ("source", "medium", "campaign", "content", "term")
REQUIRED = ("source", "medium", "campaign")
AT = chr(64)
PII = re.compile(r"[^\s" + AT + r"]+" + AT + r"[^\s" + AT + r"]+\.[a-z]{2,}|\+?\d[\d\s-]{8,}\d", re.I)
SIGNAL = re.compile(r"click|tap|open|scroll|view_item|hover", re.I)


def lint_row(row, media=MEDIA):
    probs = []
    for f in REQUIRED:
        if not (row.get(f) or "").strip():
            probs.append(f"{f} is empty")
    for f in FIELDS:
        v = (row.get(f) or "").strip()
        if not v:
            continue
        if f != "term" and (v != v.lower() or " " in v):
            probs.append(f"{f} '{v}' must be lowercase with no spaces")
        if PII.search(v):
            probs.append(f"{f} looks like personal data")
    m = (row.get("medium") or "").strip()
    if m and m not in media:
        probs.append(f"medium '{m}' is not in the agreed list")
    base = (row.get("base_url") or "").strip()
    if not base.startswith(("https://", "http://")):
        probs.append("base_url must be an absolute link")
    elif any(k.startswith("utm_") for k, _ in parse_qsl(urlparse(base).query)):
        probs.append("base_url already carries utm tags")
    return probs


def tag(row):
    u = urlparse(row["base_url"].strip())
    q = parse_qsl(u.query)
    q += [(f"utm_{f}", row[f].strip()) for f in FIELDS if (row.get(f) or "").strip()]
    return urlunparse(u._replace(query=urlencode(q)))


def build(text, media=MEDIA):
    out, problems = [], []
    for i, row in enumerate(csv.DictReader(io.StringIO(text)), 2):
        p = lint_row(row, media)
        if p:
            problems += [f"line {i}: {x}" for x in p]
        else:
            out.append(tag(row))
    return out, problems


def plan(text):
    rows = list(csv.DictReader(io.StringIO(text)))
    yes = lambda r, k: (r.get(k) or "").strip().lower() in ("yes", "y", "true", "1")
    probs = []
    if not any(yes(r, "key_event") for r in rows):
        probs.append("no key event: no page can be called a lead source yet")
    for r in rows:
        if yes(r, "counts_as_lead") and SIGNAL.search((r.get("event") or "") + " " + (r.get("trigger") or "")):
            probs.append(f"'{r.get('event')}' looks like a tap or click but counts as a lead")
    return probs


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "marketing-measurement-engineer-agent"
CREW_KEYS = {'media': ('--media', 'build')}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
    except OSError:
        return keys
    for line in text.splitlines():
        if line.startswith("## "):
            break
        m = _re.match(r"^\s*(?:[-*]\s+)?([A-Za-z0-9_]+):\s*(.+?)\s*$", line)
        if m:
            keys[m.group(1).lower()] = m.group(2)
    return keys


def _with_crew_profile(argv):
    """Take out --profile PATH (default .crew/profile.md) and fill flags the user did not type from the saved keys."""
    import os as _os
    path, rest, i = _os.path.join(".crew", "profile.md"), [], 0
    while i < len(argv):
        a = argv[i]
        if a == "--profile" and i + 1 < len(argv):
            path, i = argv[i + 1], i + 2
            continue
        if a.startswith("--profile="):
            path, i = a.split("=", 1)[1], i + 1
            continue
        rest.append(a)
        i += 1
    keys = _read_crew_keys(path)
    keys.update(_read_crew_keys(_os.path.join(_os.path.dirname(path) or ".", CREW_SLUG + ".md")))
    for key, (flag, sub) in CREW_KEYS.items():
        subs = (sub,) if isinstance(sub, str) else tuple(sub or ())
        if key not in keys or (subs and not any(x in rest for x in subs)) or "-h" in rest or "--help" in rest:
            continue
        if any(x == flag or x.startswith(flag + "=") for x in rest):
            continue
        rest += [flag, keys[key]]
    return rest


def main(argv):
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    if len(argv) < 2 or argv[0] not in ("build", "plan"):
        print(__doc__)
        return 2
    text = open(argv[1], encoding="utf-8").read()
    if argv[0] == "build":
        media = MEDIA
        if "--media" in argv:
            media = set(argv[argv.index("--media") + 1].split(","))
        links, probs = build(text, media)
        print("link")
        for link in links:
            print(link)
    else:
        probs = plan(text)
        if not probs:
            print("plan ok")
    for p in probs:
        print(p, file=sys.stderr)
    return 1 if probs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
