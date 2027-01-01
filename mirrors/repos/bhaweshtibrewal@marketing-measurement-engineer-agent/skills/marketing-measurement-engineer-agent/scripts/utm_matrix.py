#!/usr/bin/env python3
"""Build and lint UTM links, and check a tracking plan. Standard library only.

  utm_matrix.py build matrix.csv [--media a,b,c]   tagged links as CSV on stdout, lint problems on stderr
  utm_matrix.py plan tracking-plan.csv              fails when no key event exists or a tap counts as the lead

build columns: base_url, source, medium, campaign (content and term may be left out)
plan columns:  event, key_event, counts_as_lead (yes or no), trigger may be left out
Exit codes: 0 fine, 1 when a problem is found, 2 when the file could not be read or has no rows.

It does NOT see: whether a link opens, whether an event really fires or a name of a person in a tag.
It finds email addresses and phone numbers, not every kind of personal data.
"""
import argparse
import csv
import io
import re
import sys
from urllib.parse import parse_qsl, unquote_plus, urlencode, urlparse, urlunparse

MEDIA = {"cpc", "display", "paid_social", "social", "email", "referral", "affiliate", "qr", "sms", "chat", "print", "video"}
FIELDS = ("source", "medium", "campaign", "content", "term")
REQUIRED = ("source", "medium", "campaign")
AT = chr(64)
PII = re.compile(r"[^\s" + AT + r"]{1,64}" + AT + r"[^\s" + AT + r"]{1,255}\.[a-z]{2,}|\+?\d[\d\s-]{8,}\d", re.I)
DATE = re.compile(r"(?<!\d)(?:19|20)\d\d-\d\d-\d\d(?!\d)")
PERSON_KEYS = re.compile(r"(e-?mail|phone|mobile|tel|whatsapp)", re.I)
SIGNAL = re.compile(r"click|scroll|view item|hover|\b(tap|taps|tapped|tapping|open|opens|opening)\b"
                    r"|(?<!account )(?<!ticket )(?<!case )(?<!deal )(?<!opportunity )(?<!order )(?<!policy )\bopened\b", re.I)
YES = ("yes", "y", "true", "1", "x", "\u2713", "\u2714")
NO = ("", "no", "n", "false", "0", "-", "n/a")


def personal(text):
    """True when the text holds an email address or a phone number. A date such as 2026-01-15 is neither."""
    return bool(PII.search(DATE.sub(" ", unquote_plus(text))))


def personal_link(url):
    """An address anywhere in the link, or any value in a parameter named like email or phone."""
    query = parse_qsl(urlparse(url).query)
    return bool(re.search(r"[^\s/?&=]{1,64}" + AT + r"[^\s/?&=]{1,255}\.[a-z]{2,}", unquote_plus(url.split("://", 1)[-1].split("/", 1)[-1]), re.I)
                or any(PERSON_KEYS.fullmatch(k) for k, _ in query))


def signal(text):
    return SIGNAL.search(re.sub(r"[\W_]+", " ", re.sub(r"([a-z])([A-Z])", r"\1 \2", text)))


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
        if personal(v):
            probs.append(f"{f} looks like personal data")
    m = (row.get("medium") or "").strip()
    if m and m not in media:
        probs.append(f"medium '{m}' is not in the agreed list")
    base = (row.get("base_url") or "").strip()
    if not base.startswith(("https://", "http://")):
        probs.append("base_url must be an absolute link")
    else:
        if any(k.lower().startswith("utm_") for k, _ in parse_qsl(urlparse(base).query, keep_blank_values=True)):
            probs.append("base_url already carries utm tags")
        if personal_link(base):
            probs.append("base_url looks like it holds personal data, and the analytics tool would store it")
    if row.get(None):
        probs.append("more cells than columns: put quotes around a value that holds a comma")
    return probs


def tag(row):
    u = urlparse(row["base_url"].strip())
    tags = urlencode([(f"utm_{f}", row[f].strip()) for f in FIELDS if (row.get(f) or "").strip()])
    return urlunparse(u._replace(query="&".join(filter(None, (u.query.strip("&"), tags)))))


def read_rows(text, needed):
    reader = csv.DictReader(io.StringIO(text, newline=""))
    reader.fieldnames = [h.strip().lower() for h in reader.fieldnames or []]
    missing = [c for c in needed if c not in reader.fieldnames]
    if missing:
        raise ValueError(f"missing columns: {', '.join(missing)}")
    rows = list(reader)
    if not rows:
        raise ValueError("no rows in the file, so nothing was checked")
    return rows


def build(text, media=MEDIA):
    out, problems, seen = [], [], {}
    for i, row in enumerate(read_rows(text, ("base_url",) + REQUIRED), 2):
        p = lint_row(row, media)
        if p:
            problems += [f"line {i}: {x}" for x in p]
        elif tag(row) in seen:
            problems.append(f"line {i}: the same link as line {seen[tag(row)]}, printed once")
        else:
            seen[tag(row)] = i
            out.append(tag(row))
    return out, problems


def plan(text):
    rows = read_rows(text, ("event", "key_event", "counts_as_lead"))
    yes = lambda r, k: (r.get(k) or "").strip().lower() in YES
    probs = [f"'{r.get('event')}': {k} is '{r[k].strip()}', write yes or no" for r in rows for k in ("key_event", "counts_as_lead")
             if (r.get(k) or "").strip().lower() not in YES + NO]
    if not any(yes(r, "key_event") for r in rows):
        probs.append("no key event: no page can be called a lead source yet")
    for r in rows:
        if yes(r, "counts_as_lead") and signal((r.get("event") or "") + " " + (r.get("trigger") or "")):
            probs.append(f"'{r.get('event')}' looks like a tap or click but counts as a lead")
    return probs


def read_text(path):
    """The text of a file saved as UTF-8 (with or without a mark, as Excel does) or as UTF-16 with a mark."""
    with open(path, "rb") as fh:
        raw = fh.read()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "marketing-measurement-engineer-agent"
CREW_KEYS = {'media': ('--media', 'build')}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        text = read_text(path)
    except FileNotFoundError:
        return keys
    except (OSError, UnicodeDecodeError) as e:
        print(f"note: {path} could not be read, so its answers are not used ({e})", file=sys.stderr)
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
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build")
    b.add_argument("csv")
    b.add_argument("--media")
    sub.add_parser("plan").add_argument("csv")
    a = p.parse_args(argv)
    try:
        text = read_text(a.csv)
        if a.cmd == "build":
            links, probs = build(text, {x.strip().lower() for x in a.media.split(",")} - {""} if a.media else MEDIA)
            print("link")
            csv.writer(sys.stdout, lineterminator="\n").writerows([link] for link in links)
        else:
            probs = plan(text)
            if not probs:
                print("plan ok")
    except (OSError, ValueError, csv.Error) as e:
        print(f"error: {a.csv}: {e}", file=sys.stderr)
        return 2
    for p in probs:
        print("".join(c for c in " ".join(p.split()) if c.isprintable())[:500], file=sys.stderr)
    return 1 if probs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
