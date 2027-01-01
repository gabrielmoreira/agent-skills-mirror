#!/usr/bin/env python3
"""Print accounts-map renewals due in the next N days. Read-only. Optionally write an .ics calendar file.

Usage:
    python3 -I renewals.py accounts.csv [--days 30] [--today YYYY-MM-DD] [--stale-days 90] [--ics out.ics]

The CSV needs at least: service, renewal_date. Optional: owner, billing_owner, last_verified. A row without a service
name is listed by its line number. --ics never writes over a file that exists.
Exit code 0 always on a readable file; 2 on a missing file or column, or an --ics file that exists.
"""
import argparse
import csv
import datetime as dt
import hashlib
import os
import re
import sys
import unicodedata

MEMBER = "operations-manager-agent"


def load_profile(path, member=MEMBER):
    """Key: value facts from the crew profile and this member's file beside it (.crew/<member>.md).

    A missing folder or file gives an empty dict, so the script runs the same with no .crew/ at all.
    Only plain keys are read; secrets never belong in these files.
    """
    import os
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


def _pick(cli, facts, key, cast, default):
    """Command-line value first, then the profile key, then the built-in default."""
    if cli is not None:
        return cli
    try:
        return cast(facts[key])
    except (KeyError, ValueError, TypeError):
        return default



def clean(value):
    """Text from a cell as one line, without control codes and hidden characters."""
    flat = " ".join((value or "").split())
    return "".join(c for c in flat if unicodedata.category(c) not in ("Cc", "Cf"))[:300]


def read_rows(reader):
    """The rows, each cell cleaned. A row that says something but has no service name gets its line number as name."""
    rows = []
    for row in reader:
        row = {k: clean(v) for k, v in row.items() if k and not isinstance(v, list)}
        if any(row.values()):
            row["service"] = row["service"] or f"line {reader.line_num}, no service name"
            rows.append(row)
    return rows


def parse_date(value):
    value = (value or "").strip()
    if not value:
        return None
    try:
        return dt.date.fromisoformat(value)
    except ValueError:
        return None


def review(rows, today, days, stale_days):
    due, unknown, stale = [], [], []
    for row in rows:
        name = (row.get("service") or "").strip()
        if not name:
            continue
        when = parse_date(row.get("renewal_date"))
        if when is None:
            unknown.append(row)
        elif 0 <= (when - today).days <= days:
            due.append((when, row))
        elif when < today:
            due.append((when, row))
        seen = parse_date(row.get("last_verified"))
        if seen is not None and (today - seen).days > stale_days:
            stale.append((seen, row))
    due.sort(key=lambda item: item[0])
    return due, unknown, stale


def ics_text(due, today):
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//renewals.py//EN"]
    stamp = today.strftime("%Y%m%d") + "T000000Z"
    for when, row in due:
        name = clean(row["service"]).replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;")
        uid = f"{when.isoformat()}-{hashlib.sha256(name.encode()).hexdigest()[:12]}@renewals"  # same on every run: no doubles
        lines += [
            "BEGIN:VEVENT",
            f"UID:{uid}",
            f"DTSTAMP:{stamp}",
            f"DTSTART;VALUE=DATE:{when.strftime('%Y%m%d')}",
            f"SUMMARY:Renewal: {name}",
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            f"DESCRIPTION:{name} renews in 7 days. Keep or cancel?",
            "TRIGGER:-P7D",
            "END:VALARM",
            "END:VEVENT",
        ]
    lines.append("END:VCALENDAR")
    return "\r\n".join(lines) + "\r\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("csv_path")
    ap.add_argument("--days", type=int, default=None, help="window in days (profile key renewal_window_days, default 30)")
    ap.add_argument("--today", type=dt.date.fromisoformat, default=None, help="a date like 2026-12-31")
    ap.add_argument("--stale-days", type=int, default=None, help="profile key stale_days, default 90")
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
    ap.add_argument("--ics", default=None, help="write due items to this .ics file")
    args = ap.parse_args(argv)
    facts = load_profile(args.profile)
    args.days = _pick(args.days, facts, "renewal_window_days", int, 30)
    args.stale_days = _pick(args.stale_days, facts, "stale_days", int, 90)
    today = args.today or dt.date.today()
    if args.ics and os.path.lexists(args.ics):
        print(f"renewals: {args.ics} exists. Name a new file; this script never writes over one", file=sys.stderr)
        return 2
    try:
        with open(args.csv_path, newline="", encoding="utf-8-sig") as fh:
            reader = csv.DictReader(fh)
            if not reader.fieldnames or "service" not in reader.fieldnames or "renewal_date" not in reader.fieldnames:
                print("renewals: CSV needs service and renewal_date columns", file=sys.stderr)
                return 2
            rows = read_rows(reader)
    except (OSError, UnicodeDecodeError) as err:
        print(f"renewals: {err}", file=sys.stderr)
        return 2
    due, unknown, stale = review(rows, today, args.days, args.stale_days)
    for when, row in due:
        gap = (when - today).days
        label = "OVERDUE" if gap < 0 else "DUE"
        print(f"{label:<7} {when.isoformat()}  {row['service'].strip()}  ({gap} days)  "
              f"owner: {(row.get('owner') or '').strip() or 'unknown'}  billing: {(row.get('billing_owner') or '').strip() or 'unknown'}")
    for row in unknown:
        written = (row.get("renewal_date") or "").strip()
        why = f"renewal date {written!r} is not like 2026-12-31" if written else "renewal date blank"
        print(f"UNKNOWN            {row['service'].strip()}  {why}")
    for seen, row in stale:
        print(f"STALE              {row['service'].strip()}  last verified {(today - seen).days} days ago (on {seen.isoformat()})")
    never = [r for r in rows if (r.get("service") or "").strip() and "last_verified" in r and parse_date(r["last_verified"]) is None]
    for row in never:
        print(f"NEVER CHECKED      {row['service'].strip()}  no date in last_verified")
    print(f"{len(due)} due in {args.days} days, {len(unknown)} unknown, {len(stale)} stale")
    if args.ics:
        with open(args.ics, "x", encoding="utf-8", newline="") as fh:
            fh.write(ics_text(due, today))
    return 0


if __name__ == "__main__":
    sys.exit(main())
