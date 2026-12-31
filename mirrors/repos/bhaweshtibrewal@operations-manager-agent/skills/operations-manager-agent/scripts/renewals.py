#!/usr/bin/env python3
"""Print accounts-map renewals due in the next N days. Read-only. Optionally write an .ics calendar file.

Usage:
    python3 -I renewals.py accounts.csv [--days 30] [--today YYYY-MM-DD] [--stale-days 90] [--ics out.ics]

The CSV needs at least: service, renewal_date. Optional: owner, billing_owner, last_verified.
Exit code 0 always on a readable file; 2 on a missing file or column.
"""
import argparse
import csv
import datetime as dt
import sys
import re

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
        name = row["service"].strip().replace(",", "\\,").replace(";", "\\;")
        uid = f"{when.isoformat()}-{abs(hash(name)) % 10**8}@renewals"
        lines += [
            "BEGIN:VEVENT",
            f"UID:{uid}",
            f"DTSTAMP:{stamp}",
            f"DTSTART;VALUE=DATE:{when.strftime('%Y%m%d')}",
            f"SUMMARY:Renewal: {name}",
            "END:VEVENT",
        ]
    lines.append("END:VCALENDAR")
    return "\r\n".join(lines) + "\r\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("csv_path")
    ap.add_argument("--days", type=int, default=None, help="window in days (profile key renewal_window_days, default 30)")
    ap.add_argument("--today", type=parse_date, default=None)
    ap.add_argument("--stale-days", type=int, default=None, help="profile key stale_days, default 90")
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
    ap.add_argument("--ics", default=None, help="write due items to this .ics file")
    args = ap.parse_args(argv)
    facts = load_profile(args.profile)
    args.days = _pick(args.days, facts, "renewal_window_days", int, 30)
    args.stale_days = _pick(args.stale_days, facts, "stale_days", int, 90)
    today = args.today or dt.date.today()
    try:
        with open(args.csv_path, newline="", encoding="utf-8") as fh:
            reader = csv.DictReader(fh)
            if not reader.fieldnames or "service" not in reader.fieldnames or "renewal_date" not in reader.fieldnames:
                print("renewals: CSV needs service and renewal_date columns", file=sys.stderr)
                return 2
            rows = list(reader)
    except OSError as err:
        print(f"renewals: {err}", file=sys.stderr)
        return 2
    due, unknown, stale = review(rows, today, args.days, args.stale_days)
    for when, row in due:
        gap = (when - today).days
        label = "OVERDUE" if gap < 0 else "DUE"
        print(f"{label:<7} {when.isoformat()}  {row['service'].strip()}  ({gap} days)  "
              f"owner: {row.get('owner', '').strip() or 'unknown'}  billing: {row.get('billing_owner', '').strip() or 'unknown'}")
    for row in unknown:
        print(f"UNKNOWN            {row['service'].strip()}  renewal date blank")
    for seen, row in stale:
        print(f"STALE              {row['service'].strip()}  last verified {(today - seen).days} days ago (on {seen.isoformat()})")
    print(f"{len(due)} due in {args.days} days, {len(unknown)} unknown, {len(stale)} stale")
    if args.ics:
        with open(args.ics, "w", encoding="utf-8", newline="") as fh:
            fh.write(ics_text(due, today))
    return 0


if __name__ == "__main__":
    sys.exit(main())
