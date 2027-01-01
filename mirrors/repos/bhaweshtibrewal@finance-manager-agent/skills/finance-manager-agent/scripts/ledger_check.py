#!/usr/bin/env python3
"""Check a vendor ledger CSV. Standard library only.

  ledger_check.py LEDGER.csv [--today YYYY-MM-DD] [--warn-at 80] [--stale-days 30] [--renew-days 30]

Required columns: vendor, limit, usage, read_on
Optional columns: renews, monthly_price, annual_price, months_used, paid_seats, active_users, currency, tax_charged
Numbers may hold commas for thousands and a currency sign or code. A decimal comma (1,5) is refused, not guessed.

Flags per row:
  USAGE    usage at or over --warn-at percent of the limit (room left is printed for every row)
  UNKNOWN  a limit or usage is given but the other half is "unknown" or blank, so the room left was not checked
  UNREADABLE  a number or date in the row could not be read; that check did not run
  STALE    read_on older than --stale-days, or in the future
  RENEWS   renews within --renew-days
  OVERDUE  the renewal date has passed: read the new date and price
  ANNUAL   used 6 months or more and the annual price is below 12 monthly payments; prices are per seat and the
           saving is multiplied by paid_seats (1 when blank)
  SEATS    more paid seats than active users
A row with limit and usage both blank (or n/a) is read as a tool sold without a limit: it prints "room left unknown".
Exit 0 when no row is flagged, 1 when any is, 2 on bad input or when the file has no rows.

It does NOT see: vendors that are not in the ledger, or whether a number you typed is true.
It does not convert units or currencies: write limit and usage in the same unit.
"""
import argparse
import csv
import datetime as dt
import io
import re
import sys

REQUIRED = ("vendor", "limit", "usage", "read_on")

MEMBER = "finance-manager-agent"


def read_text(path):
    """The text of a file saved as UTF-8 (with or without a mark, as Excel does) or as UTF-16 with a mark."""
    with open(path, "rb") as fh:
        raw = fh.read()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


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
            for line in read_text(p).splitlines():
                m = re.match(r"^([a-z][a-z0-9_]*):[ \t]*(.*?)\s*$", line)
                if m and m.group(2):
                    facts[m.group(1)] = m.group(2)
        except FileNotFoundError:
            continue
        except (OSError, UnicodeDecodeError) as e:
            print(f"note: {p} could not be read, so its answers are not used ({e})", file=sys.stderr)
    return facts


def _pick(cli, facts, key, cast, default):
    """Command-line value first, then the profile key, then the built-in default."""
    if cli is not None:
        return cli
    if key not in facts:
        return default
    try:
        return cast(facts[key])
    except (ValueError, TypeError):
        print(f"note: {key}: {facts[key]!r} in the profile is not readable, so {default} is used", file=sys.stderr)
        return default


BLANK = ("", "n/a", "none", "-")
UNREAD = ("unknown", "owner to read")
MONEY = re.compile(r"(?:[$€£¥₹]|\b(?:USD|EUR|GBP|INR|JPY|AUD|CAD|SGD|CHF|Rs)\b\.?)", re.I)
# 1200, 1,200, 1 200, 12,00,000 and 1,200.50. Never 1,5: that comma is a decimal mark in some countries.
NUMBER = re.compile(r"(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3}|\d{1,3}(?: \d{3})+)(?:\.\d+)?|\.\d+")


def num(v):
    v = " ".join((v or "").split())
    if v.lower() in BLANK + UNREAD:
        return None
    v = MONEY.sub("", v).strip()
    if not NUMBER.fullmatch(v):
        raise ValueError(f"not a number: {v!r}")
    return float(v.replace(",", "").replace(" ", ""))


def percent(v):
    """80, 80% and 0.8 all mean 80 percent."""
    x = float(str(v).strip().rstrip("%"))
    if not 0 < x < float("inf"):
        raise ValueError("a percent above 0 is needed")
    return x * 100 if x <= 1 and "%" not in str(v) else x


def day(v):
    v = (v or "").strip()
    return dt.date.fromisoformat(v) if v.lower() not in BLANK + UNREAD else None


def check_rows(rows, today, warn_at=80.0, stale_days=30, renew_days=30):
    out = []
    for row in rows:
        row = {k.strip().lower(): (v or "") for k, v in row.items() if k}
        flags, notes, bad = [], [], []

        def read(kind, column):
            try:
                return kind(row.get(column))
            except ValueError:
                bad.append(column)
                flags.append(f"UNREADABLE {column} {row[column].strip()!r}")
                return None
        limit, usage = read(num, "limit"), read(num, "usage")
        said = {c: row.get(c, "").strip().lower() for c in ("limit", "usage")}
        if limit == 0:
            notes.append("room left 0%")
            flags.append(f"USAGE {row['usage'].strip() or 'unknown'} against a limit of 0")
        elif limit and usage is not None:
            used = 100.0 * usage / limit
            notes.append(f"room left {100 - used:.0f}%")
            if used >= warn_at:
                flags.append(f"USAGE {used:.0f}% of limit")
        else:
            notes.append("room left unknown")
            no_limit = said["limit"] in BLANK and (said["usage"] in BLANK or said["limit"])
            if not bad and not no_limit:
                flags.append("UNKNOWN " + " and ".join(c for c in ("limit", "usage") if said[c] in BLANK + UNREAD))
        read_on = read(day, "read_on")
        if read_on is None and "read_on" not in bad:
            flags.append("STALE no read date")
        elif read_on and read_on > today:
            flags.append(f"STALE read date {read_on} is in the future")
        elif read_on and (today - read_on).days > stale_days:
            flags.append(f"STALE read {(today - read_on).days} days ago")
        renews = read(day, "renews")
        if renews and renews < today:
            flags.append(f"OVERDUE renewal date {renews} passed {(today - renews).days} days ago: read the new date and price")
        elif renews and (renews - today).days <= renew_days:
            flags.append(f"RENEWS in {(renews - today).days} days ({renews})")
        mp, ap, months = read(num, "monthly_price"), read(num, "annual_price"), read(num, "months_used")
        seats, active = read(num, "paid_seats"), read(num, "active_users")
        if mp and ap and months and months >= 6 and ap < 12 * mp and seats != 0 and "paid_seats" not in bad:
            flags.append(f"ANNUAL saves {(12 * mp - ap) * (seats or 1):,.2f} a year")  # prices are per seat
        if seats is not None and active is not None and seats > active:
            flags.append(f"SEATS {int(seats - active)} unused")
        out.append((row.get("vendor", "?"), flags, notes))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ledger")
    ap.add_argument("--today", help="YYYY-MM-DD (default: today)")
    ap.add_argument("--warn-at", type=percent, default=None, help="percent of a limit that warns (profile key budget_warn_percent, default 80)")
    ap.add_argument("--stale-days", type=int, default=None, help="profile key ledger_stale_days, default 30")
    ap.add_argument("--renew-days", type=int, default=None, help="profile key renew_window_days, default 30")
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
    a = ap.parse_args(argv)
    facts = load_profile(a.profile)
    a.warn_at = _pick(a.warn_at, facts, "budget_warn_percent", percent, 80.0)
    a.stale_days = _pick(a.stale_days, facts, "ledger_stale_days", int, 30)
    a.renew_days = _pick(a.renew_days, facts, "renew_window_days", int, 30)
    try:
        today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
        reader = csv.DictReader(io.StringIO(read_text(a.ledger), newline=""))
        cols = {c.strip().lower() for c in (reader.fieldnames or [])}
        missing = [c for c in REQUIRED if c not in cols]
        if missing:
            print(f"error: missing columns: {', '.join(missing)}", file=sys.stderr)
            return 2
        rows = [r for r in reader if any(isinstance(v, str) and v.strip() for v in r.values())]
        if not rows:
            print(f"error: {a.ledger} has a header but no rows, so nothing was checked", file=sys.stderr)
            return 2
        results = check_rows(rows, today, a.warn_at, a.stale_days, a.renew_days)
    except (OSError, ValueError, csv.Error) as e:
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
