#!/usr/bin/env python3
"""The one note each customer gets this week, and who you must leave alone. Standard library only, no network, writes nothing.

usage: week.py accounts.csv [--today YYYY-MM-DD] [--dates dmy|mdy] [--max 5] [--quiet 14] [--winback 60]

Columns that must be there: id, signed_up, uses_total, last_use, renews_on, last_note, last_note_on
Columns that help: setup_done (yes/no), uses_30, uses_prev_30, seats, seats_used, contact (here/left), auto_email_on,
do_not_write (yes/no), monthly_value

id is an account id, never a name or an email address. uses_total counts the one action your product exists for.
last_note is the number of the last note you sent (1 to 8, see references/founder-mode.md), last_note_on its date.

Who is left alone:
  - people who asked for it
  - people who got a note in the last 7 days or an automatic email in the last 3
  - people who got this same note in the last 90 days: call them or let it go

Exit 0: every row was read. Exit 1: the file cannot be used. Exit 2: some rows were left out (they are listed).
"""
import argparse
import csv
import datetime as dt
import re
import sys

NEED = ("id", "signed_up", "uses_total", "last_use", "renews_on", "last_note", "last_note_on")
NOTE = {1: "first step", 2: "first real task", 3: "used once", 4: "unused seats", 5: "gone quiet", 6: "contact left", 7: "renewal", 8: "win-back"}
TURN = {7: 0, 6: 1, 1: 2, 2: 2, 3: 2, 4: 3, 5: 3, 8: 4}
YES, NO = {"yes", "y", "true", "1"}, {"no", "n", "false", "0", ""}


class BadRow(Exception):
    pass


def number(row, col, whole=True):
    text = re.sub(r"\s", "", row.get(col) or "")
    if not whole:
        text = re.sub(r"^[^\d\-+.,(]+", "", text)
    if not text:
        return None
    if not re.fullmatch(r"(\d+|\d{1,3}(,\d{3})+)(\.\d+)?", text) or (whole and not float(text.replace(",", "")).is_integer()):
        raise BadRow(f"{col} is not a {'whole ' if whole else ''}number")
    return float(text.replace(",", ""))


def flag(row, col, default):
    text = (row.get(col) or "").strip().lower()
    if not text:
        return default
    if text in YES or text in NO:
        return text in YES
    raise BadRow(f"{col} must be yes or no")


def date(text, col, order=None):
    text = (text or "").strip()
    if not text:
        return None
    m = re.fullmatch(r"(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?", text)
    try:
        if m:
            return dt.date(*map(int, m.groups()))
        m = re.fullmatch(r"(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})", text)
        if m:
            a, b, y = map(int, m.groups())
            if not order and a <= 12 and b <= 12 and a != b:
                raise BadRow(f"{col} can be read two ways. Run again with --dates dmy or --dates mdy")
            return dt.date(y, b, a) if order == "dmy" or (not order and (a > 12 or a == b)) else dt.date(y, a, b)
    except ValueError:
        pass
    raise BadRow(f"{col} is not a date like 2026-12-31")


def past(row, col, today, order):
    d = date(row.get(col), col, order)
    if d and d > today:
        raise BadRow(f"{col} is in the future")
    return d


def pick(row, today, order, quiet, winback):
    """(note number or None, why) from what happened, before anybody asks whether a note may go out."""
    joined = past(row, "signed_up", today, order)
    last = past(row, "last_use", today, order)
    uses = number(row, "uses_total")
    if joined is None or uses is None:
        raise BadRow("signed_up and uses_total cannot be empty")
    if uses and not last:
        raise BadRow("uses_total is above 0 but last_use is empty")
    if last and not uses:
        raise BadRow("last_use has a date but uses_total is 0")
    who = (row.get("contact") or "").strip().lower()
    if who not in ("", "here", "left"):
        raise BadRow("contact must be here or left")
    if who == "left":
        return 6, "your contact left"
    idle = (today - last).days if last else None
    ends = date(row.get("renews_on"), "renews_on", order)
    left = (ends - today).days if ends else None
    if left is not None and 0 <= left <= 60:
        return 7, f"renews in {left} days" + (", never used: version B" if idle is None else f", last used {idle} days ago: version B" if idle >= quiet else ": version A")
    if not uses:
        age = (today - joined).days
        if age < 3:
            return None, f"signed up {age} days ago, give them time"
        return (2, f"set up, nothing done in {age} days") if flag(row, "setup_done", False) else (1, f"signed up {age} days ago, not set up")
    if idle >= winback:
        return 8, f"last used {idle} days ago"
    if uses == 1 and idle >= 7:
        return 3, f"used once, {idle} days ago"
    if idle >= quiet:
        return 5, f"last used {idle} days ago"
    now, before = number(row, "uses_30"), number(row, "uses_prev_30")
    if now is not None and before and before >= 4 and now <= before / 2:
        return 5, f"use fell from {before:.0f} to {now:.0f} in 30 days"
    seats, used = number(row, "seats"), number(row, "seats_used")
    if seats and used is not None and seats >= 2 and used < seats / 2:
        return 4, f"{used:.0f} of {seats:.0f} seats in use"
    return None, "in use, nothing to fix" + (f". Renewal date passed {-left} days ago, check it" if left is not None and left < 0 else "")


def decide(row, today, order=None, quiet=14, winback=60):
    """(group, note, why): group is send, wait, stop or fine."""
    note, why = pick(row, today, order, quiet, winback)
    sent_on, sent = past(row, "last_note_on", today, order), number(row, "last_note")
    auto = past(row, "auto_email_on", today, order)
    if (sent is None) != (sent_on is None):
        raise BadRow("last_note and last_note_on go together, one of them is empty")
    if sent is not None and sent not in NOTE:
        raise BadRow("last_note must be 1 to 8")
    if flag(row, "do_not_write", False):
        return "stop", None, "asked not to be written to"
    if note is None:
        return "fine", None, why
    if sent == note and (today - sent_on).days < 90:
        return "stop", note, f"{why}. Note {note} went out {(today - sent_on).days} days ago and changed nothing. Call once or let it go"
    free = max(d + dt.timedelta(n) for d, n in ((sent_on, 7), (auto, 3), (today, 0)) if d)
    if free > today:
        return "wait", note, f"{why}. Note {note} on {free} at the earliest, something else just went out"
    return "send", note, why


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file")
    ap.add_argument("--today")
    ap.add_argument("--dates", choices=("dmy", "mdy"))
    ap.add_argument("--max", type=int, default=5)
    ap.add_argument("--quiet", type=int, default=14)
    ap.add_argument("--winback", type=int, default=60)
    a = ap.parse_args(argv)
    try:
        today = date(a.today, "--today", a.dates) or dt.date.today()
        if a.max < 1 or a.quiet < 1 or a.winback <= a.quiet:
            raise BadRow("--max and --quiet must be 1 or more and --winback above --quiet")
        with open(a.file, encoding="utf-8-sig", newline="") as fh:
            reader = csv.DictReader(fh)
            reader.fieldnames = head = [h.strip().lower() for h in reader.fieldnames or []]
            rows = [(reader.line_num, r) for r in reader if any((v or "").strip() for v in r.values() if isinstance(v, str))]
    except (OSError, UnicodeDecodeError, csv.Error, BadRow) as e:
        print(f"week: cannot start: {e if isinstance(e, BadRow) else e.__class__.__name__ + ' while reading the file'}", file=sys.stderr)
        return 1
    missing = [c for c in NEED if c not in head]
    if missing or not rows:
        print("week: " + (f"missing column: {', '.join(missing)}" if missing else "the file has no accounts"), file=sys.stderr)
        return 1
    groups, skipped, seen = {"send": [], "wait": [], "stop": [], "fine": []}, [], set()
    for line, row in rows:
        key = (row["id"] or "").strip()
        try:
            if not key or "@" in key:
                raise BadRow("no id" if not key else "the id is an email address. Use an account id")
            if key.lower() in seen:
                raise BadRow("this id is already in the file")
            if None in row:
                raise BadRow("more fields than the header. A comma inside a field needs quotes round it")
            group, note, why = decide(row, today, a.dates, a.quiet, a.winback)
            groups[group].append((TURN.get(note, 9), -(number(row, "monthly_value", whole=False) or 0), key, note, why))
            seen.add(key.lower())
        except BadRow as e:
            skipped.append((line, str(e)))
    send = sorted(groups["send"])
    print(f"SEND THIS WEEK ({min(len(send), a.max)} of {len(send)})")
    for _, _, key, note, why in send[:a.max]:
        print(f"  {key}  note {note}, {NOTE[note]}: {why}")
    if not send:
        print("  nobody in the rows that were read")
    for title, items in (("NEXT WEEK (over your limit)", send[a.max:]), ("WAIT", sorted(groups["wait"])), ("DO NOT WRITE", sorted(groups["stop"])), ("NO NOTE NEEDED", sorted(groups["fine"]))):
        if items:
            print(f"\n{title}")
            for _, _, key, note, why in items:
                print(f"  {key}  " + (f"note {note}, {NOTE[note]}: " if title.startswith("NEXT") else "") + why)
    if skipped:
        print("\nNOT READ (fix these rows, somebody in them may need you)")
        for line, why in skipped:
            print(f"  line {line}: {why}")
    return 2 if skipped else 0


if __name__ == "__main__":
    sys.exit(main())
