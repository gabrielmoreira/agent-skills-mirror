#!/usr/bin/env python3
"""Compare lead quality across sources on the same days only.

usage: lead_window.py leads.csv [--min-days N] [--from YYYY-MM-DD] [--to YYYY-MM-DD]

CSV columns: source, date (YYYY-MM-DD), status. Optional: contact (any stable key, used to count repeats).
Status words: qualified, unqualified, invalid, duplicate (case ignored). Anything else counts as unqualified and is
named in a warning. Source names in another case are one source. A contact that comes twice from one source counts once,
with the best status it reached; the other rows are duplicates.
Exit code: 0 compared, 1 compared with a warning, 2 nothing was compared.
The window runs from the day the last source starts to the day the first source ends, so a long run is never
compared with a short one. A day without a lead inside the window counts: no lead that day is a result too.
The start and end are read from the leads. If you know when each campaign ran, give --from and --to.
Standard library only.
"""
import argparse
import csv
import datetime
import io
import sys
from collections import defaultdict

KNOWN = ("qualified", "unqualified", "invalid", "duplicate")  # best first


class Stop(Exception):
    """Nothing could be compared: exit 2 and one line that says why."""


def day(text):
    try:
        return datetime.date.fromisoformat(text.strip())
    except ValueError:
        raise Stop(f"\"{text}\" is not a date like 2026-11-09") from None


def load(path, skipped=None):
    """Rows with lower-case column names. Empty rows are dropped, rows without a source or a date go to skipped."""
    try:
        with open(path, "rb") as fh:
            raw = fh.read()
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
        first = text.lstrip().split("\n", 1)[0]
        table = list(csv.reader(io.StringIO(text, newline=""), delimiter=max(",;\t", key=first.count)))
    except (OSError, UnicodeDecodeError, csv.Error) as e:
        raise Stop(f"cannot read {path}: {e}") from None
    names = [n.strip().lower() for n in table[0]] if table else []
    for need in ("source", "date", "status"):
        if need not in names:
            raise Stop(f"missing column '{need}'")
    rows = []
    for no, line in enumerate(table[1:], 2):
        r = dict.fromkeys(names, "") | dict(zip(names, (c.strip() for c in line)))
        if not any(r.values()):
            continue  # Excel leaves lines with only commas
        if r["source"] and r["date"]:
            rows.append(r)
        elif skipped is not None:
            skipped.append(no)
    return rows


def source_key(name):
    return " ".join(name.split()).casefold()


def odd_statuses(rows):
    """Status words outside the list, with how often each came. They are counted as unqualified."""
    odd = defaultdict(int)
    for r in rows:
        word = (r["status"] or "").strip()
        if word.lower() not in KNOWN:
            odd[word or "(empty)"] += 1
    return dict(odd)


def compare(rows, first=None, last=None):
    days, names = defaultdict(set), {}
    for r in rows:
        src = names.setdefault(source_key(r["source"]), r["source"].strip())
        days[src].add(day(r["date"]))
    if not days:
        return [], []
    start = first or max(min(d) for d in days.values())
    end = last or min(max(d) for d in days.values())
    shared = [(start + datetime.timedelta(n)).isoformat() for n in range((end - start).days + 1)]
    keep = set(shared)
    stats = defaultdict(lambda: defaultdict(int))
    best = defaultdict(dict)
    for r in rows:
        if day(r["date"]).isoformat() not in keep:
            continue
        src = names[source_key(r["source"])]
        st = (r["status"] or "").strip().lower()
        st = st if st in KNOWN else "unqualified"
        contact = (r.get("contact") or "").strip().lower()
        if contact and contact in best[src]:
            old = best[src][contact]
            if KNOWN.index(st) < KNOWN.index(old):  # the same person got further: count that, once
                stats[src][old] -= 1
                stats[src][st] += 1
                best[src][contact] = st
            st = "duplicate"
        elif contact:
            best[src][contact] = st
        stats[src]["total"] += 1
        stats[src][st] += 1
    if not stats:
        return [], []
    table = []
    for src in sorted(days):  # a source with no lead in the window stays in the table with 0
        s = stats[src]
        t = s["total"]
        if not t:
            table.append({"source": src, "leads": 0, "qualified_pct": 0.0, "invalid_pct": 0.0, "duplicate_pct": 0.0})
            continue
        table.append({"source": src, "leads": t,
                      "qualified_pct": round(100 * s["qualified"] / t, 1),
                      "invalid_pct": round(100 * s["invalid"] / t, 1),
                      "duplicate_pct": round(100 * s["duplicate"] / t, 1)})
    return shared, table


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "paid-media-manager-agent"
CREW_KEYS = {'min_days': ('--min-days', None)}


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


def main(argv=None):
    try:
        return run(argv)
    except Stop as e:
        print(f"lead_window: nothing was compared: {e}")
        return 2


def run(argv=None):
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("csv")
    ap.add_argument("--min-days", type=int, default=7)
    ap.add_argument("--from", dest="first", type=day)
    ap.add_argument("--to", dest="last", type=day)
    a = ap.parse_args(argv)
    skipped = []
    rows = load(a.csv, skipped)
    shared, table = compare(rows, a.first, a.last)
    if not shared:
        print("No days are shared by every source, or the file has no leads in them. Nothing to compare.")
        return 2
    if len(table) < 2:
        print(f"Only one source ({table[0]['source']}). There is nothing to compare it with.")
        return 2
    print(f"Window: {shared[0]} to {shared[-1]} ({len(shared)} shared days)")
    print("source | leads | qualified % | invalid % | duplicate %")
    for r in table:
        print(f"{r['source']} | {r['leads']} | {r['qualified_pct']} | {r['invalid_pct']} | {r['duplicate_pct']}")
    warned = False
    if skipped:
        print(f"Warning: {len(skipped)} row(s) without a source or a date were left out: line {', '.join(map(str, skipped[:10]))}.")
        warned = True
    odd = odd_statuses([r for r in rows if shared[0] <= day(r["date"]).isoformat() <= shared[-1]])
    if odd:
        print("Warning: status words outside the list were counted as unqualified: " + ", ".join(f"{w} ({n})" for w, n in odd.items()) + ".")
        warned = True
    if len(shared) < a.min_days:
        print(f"Warning: only {len(shared)} shared days. Treat the result as early.")
        return 1
    few = [r["source"] for r in table if r["leads"] < 10]
    if few:
        print("Warning: under 10 leads from " + ", ".join(few) + ". One or two leads would change the picture.")
        return 1
    return 1 if warned else 0


if __name__ == "__main__":
    sys.exit(main())
