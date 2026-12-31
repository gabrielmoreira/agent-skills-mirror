#!/usr/bin/env python3
"""Check a vendor ledger CSV. Standard library only.

  ledger_check.py LEDGER.csv [--today YYYY-MM-DD] [--warn-at 80] [--stale-days 30] [--renew-days 30]

Required columns: vendor, limit, usage, read_on
Optional columns: renews, monthly_price, annual_price, months_used, paid_seats, active_users, currency, tax_charged
Numbers may hold commas. Blank or "unknown" cells are skipped, never guessed.

Flags per row:
  USAGE    usage at or over --warn-at percent of the limit (room left is printed for every row)
  STALE    read_on older than --stale-days
  RENEWS   renews within --renew-days
  ANNUAL   used 6 months or more and the annual price is below 12 monthly payments; prices are per seat and the
           saving is multiplied by paid_seats (1 when blank)
  SEATS    more paid seats than active users
Exit 0 when no row is flagged, 1 when any is, 2 on bad input.
"""
import argparse
import csv
import datetime as dt
import sys

REQUIRED = ("vendor", "limit", "usage", "read_on")
import re

MEMBER = "finance-manager-agent"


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

def num(v):
    v = (v or "").replace(",", "").strip()
    if not v or v.lower() in ("unknown", "owner to read", "n/a", "none"):
        return None
    return float(v)


def day(v):
    v = (v or "").strip()
    return dt.date.fromisoformat(v) if v and v.lower() not in ("unknown", "none", "n/a") else None


def check_rows(rows, today, warn_at=80.0, stale_days=30, renew_days=30):
    out = []
    for row in rows:
        row = {k.strip().lower(): (v or "") for k, v in row.items() if k}
        flags, notes = [], []
        limit, usage = num(row.get("limit")), num(row.get("usage"))
        if limit and usage is not None:
            used = 100.0 * usage / limit
            notes.append(f"room left {100 - used:.0f}%")
            if used >= warn_at:
                flags.append(f"USAGE {used:.0f}% of limit")
        else:
            notes.append("room left unknown")
        read_on = day(row.get("read_on"))
        if read_on is None or (today - read_on).days > stale_days:
            flags.append("STALE " + ("no read date" if read_on is None else f"read {(today - read_on).days} days ago"))
        renews = day(row.get("renews"))
        if renews and 0 <= (renews - today).days <= renew_days:
            flags.append(f"RENEWS in {(renews - today).days} days ({renews})")
        mp, ap, months = num(row.get("monthly_price")), num(row.get("annual_price")), num(row.get("months_used"))
        if mp and ap and months and months >= 6 and ap < 12 * mp:
            seats_paid = num(row.get("paid_seats")) or 1  # prices are per seat
            flags.append(f"ANNUAL saves {(12 * mp - ap) * seats_paid:,.2f} a year")
        seats, active = num(row.get("paid_seats")), num(row.get("active_users"))
        if seats is not None and active is not None and seats > active:
            flags.append(f"SEATS {int(seats - active)} unused")
        out.append((row.get("vendor", "?"), flags, notes))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ledger")
    ap.add_argument("--today", help="YYYY-MM-DD (default: today)")
    ap.add_argument("--warn-at", type=float, default=None, help="percent of a limit that warns (profile key budget_warn_percent, default 80)")
    ap.add_argument("--stale-days", type=int, default=None, help="profile key ledger_stale_days, default 30")
    ap.add_argument("--renew-days", type=int, default=None, help="profile key renew_window_days, default 30")
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
    a = ap.parse_args(argv)
    facts = load_profile(a.profile)
    a.warn_at = _pick(a.warn_at, facts, "budget_warn_percent", float, 80.0)
    a.stale_days = _pick(a.stale_days, facts, "ledger_stale_days", int, 30)
    a.renew_days = _pick(a.renew_days, facts, "renew_window_days", int, 30)
    try:
        today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
        with open(a.ledger, newline="", encoding="utf-8") as fh:
            reader = csv.DictReader(fh)
            cols = {c.strip().lower() for c in (reader.fieldnames or [])}
            missing = [c for c in REQUIRED if c not in cols]
            if missing:
                print(f"error: missing columns: {', '.join(missing)}", file=sys.stderr)
                return 2
            results = check_rows(list(reader), today, a.warn_at, a.stale_days, a.renew_days)
    except (OSError, ValueError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    flagged = 0
    for vendor, flags, notes in results:
        print(f"{vendor}: {'; '.join(notes)}" + (f" | {' | '.join(flags)}" if flags else " | ok"))
        flagged += bool(flags)
    print(f"{len(results)} rows, {flagged} flagged")
    return 1 if flagged else 0


if __name__ == "__main__":
    sys.exit(main())
