#!/usr/bin/env python3
"""One list of open items, read every day: what is late, who to chase, what silently disappeared. No network.

Usage:
    python3 -I waiting.py open-items.csv [--save] [--today 2026-12-31] [--chase-after 3] [--weekend sat,sun]
                          [--holidays 2026-12-25,2027-01-01]

Columns: id, kind, who, what, since, due, chased, status. Dates are written 2026-12-31.
  kind    decide (only you can), promised (you owe it to somebody) or waiting (somebody owes it to you)
  status  open, done or dropped. A finished item keeps its row and changes its status

--save remembers today's list in open-items.csv.last.json. The next run compares and says what a rewrite lost: a row that
is gone, a done item that came back, a chase date that was wiped, a date that keeps moving. While something is gone it
refuses to save, so the loss is reported again tomorrow. Put the row back, or say --accept-gone.
It writes that one file and nothing else. Exit code 0 when it ran, 2 when it could not read the list.
"""
import argparse
import collections
import csv
import datetime as dt
import io
import json
import os
import sys
import unicodedata

TOOL = "waiting"
COLUMNS = {
    "id": ("id",), "kind": ("kind", "type"), "who": ("who", "from", "person"), "what": ("what", "item"),
    "since": ("since", "asked", "asked on", "added"), "due": ("due", "due date", "deadline"),
    "chased": ("chased", "chased on"), "status": ("status",),
}
KINDS = ("decide", "promised", "waiting")
STATES = ("open", "done", "dropped")
DAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")

def fail(message):
    print(f"{TOOL}: {message}", file=sys.stderr)
    raise SystemExit(2)


def clean(text):
    """A cell as one line without control codes and hidden characters, so it cannot look like a line of this script."""
    return "".join(c for c in " ".join(str(text).split()) if unicodedata.category(c) not in ("Cc", "Cf"))


def read_table(path, wanted, required, search_rows=1):
    """Rows of a CSV as dicts with lower-case keys, each with its line number under "_line".

    `wanted` maps a field to the header names it may have. Handles commas, semicolons and tabs, quoted fields and
    the byte order mark spreadsheets add. Stops with a clear message instead of guessing at a missing column.
    """
    try:
        with open(path, "rb") as fh:
            raw = fh.read()
    except OSError as err:
        fail(f"cannot open {path}: {err.strerror}")
    text = None
    for enc in (["utf-16"] if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else ["utf-8-sig", "cp1252"]):
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    if text is None:
        fail(f"{path} is not a text file. Save it as CSV first")
    if not text.strip():
        fail(f"{path} is empty")
    sample = "\n".join(text.splitlines()[:max(search_rows, 5)])
    delim = max(",;\t", key=sample.count)
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delim)
    head, cols, seen, rows = None, {}, [], []
    for row in reader:
        if not any(c.strip() for c in row):
            continue
        if head is None:
            names = [clean(c).lower().replace("_", " ") for c in row]
            seen.append(", ".join(n for n in names if n)[:90])
            cols = {}
            for field, options in wanted.items():
                hit = next((names.index(o) for o in options if o in names), None)
                if hit is not None:
                    cols[field] = hit
            if all(f in cols for f in required):
                head = names
            elif len(seen) >= search_rows:
                missing = [f for f in required if f not in cols]
                fail(f"{path} has no column for: {', '.join(missing)}. The header read was: {seen[0]}")
            continue
        out = {f: (clean(row[i]) if i < len(row) else "") for f, i in cols.items()}
        out["_line"] = reader.line_num
        rows.append(out)
    if head is None:
        fail(f"{path} has no header row with: {', '.join(required)}. The first line read was: {seen[0]}")
    return rows


def iso_day(value):
    """A date written 2026-12-31, or None. Other styles are reported, never guessed."""
    try:
        return dt.date.fromisoformat((value or "").strip())
    except ValueError:
        return None


def day_arg(value):
    day = iso_day(value)
    if day is None:
        raise argparse.ArgumentTypeError(f"{value!r} is not a date like 2026-12-31")
    return day


def working_days(start, end, weekend, holidays):
    """Working days after start, up to and including end."""
    count, day = 0, start
    while day < end:
        day += dt.timedelta(days=1)
        if day.weekday() not in weekend and day not in holidays:
            count += 1
    return count


def check(rows):
    """Problems in the list itself. A row that cannot be tracked is named, never skipped in silence."""
    bad, good, seen = [], [], set()
    for row in rows:
        row["kind"], row["status"] = row["kind"].lower(), (row.get("status") or "open").lower()
        where = f"line {row['_line']}"
        if not row["id"]:
            bad.append(f"{where}: no id, so it cannot be followed from day to day")
        elif row["id"] in seen:
            bad.append(f"{where}: id {row['id']} is used twice")
        elif row["kind"] not in KINDS:
            bad.append(f"{where}: kind {row['kind']!r} is not one of {', '.join(KINDS)}")
        elif row["status"] not in STATES:
            bad.append(f"{where}: status {row['status']!r} is not one of {', '.join(STATES)}")
        else:
            wrong = [f"{f} {row[f]!r}" for f in ("since", "due", "chased") if row.get(f) and iso_day(row[f]) is None]
            if wrong:
                bad.append(f"{where}: {' and '.join(wrong)} is not a date like 2026-12-31")
            else:
                good.append(row)
        seen.add(row["id"])
    return good, bad


def compare(rows, last):
    """What changed since the saved list, and how often each date has moved."""
    lines, now, gone = [], {r["id"]: r for r in rows}, 0
    moves = {}
    for key, old in last.items():
        new = now.get(key)
        moves[key] = int(old.get("moves", 0))
        if new is None:
            if old["status"] == "open":
                gone += 1
                lines.append(f"GONE      {key} {old['who']}: {old['what'].rstrip('.?!')}. It was open and nobody closed it")
            continue
        if old["status"] != "open" and new["status"] == "open":
            lines.append(f"CAME BACK {key} {new['who']}: {new['what'].rstrip('.?!')}. It was {old['status']}")
        if old.get("chased") and not new.get("chased") and new["status"] == "open":
            lines.append(f"LOST      {key} {new['who']}: the chase of {old['chased']} is wiped. Counted as chased; put it back")
            new["chased"] = old["chased"]
        if old["what"] != new["what"] and new["status"] == "open":
            lines.append(f"REWORDED  {key}: was {old['what']!r}")
        before, after = iso_day(old.get("due")), iso_day(new.get("due"))
        if before and after and after > before:
            moves[key] += 1
        if before and not after and new["status"] == "open":
            lines.append(f"LOST      {key} {new['who']}: the date {before} is wiped")
    return lines, moves, gone


def today_list(rows, today, after, weekend, holidays, moves):
    lines = {"late": [], "today": [], "call": [], "soon": [], "nodate": []}
    chase, others, quiet = collections.OrderedDict(), collections.defaultdict(list), 0
    for row in rows:
        if row["status"] != "open":
            continue
        due, since, chased = (iso_day(row.get(f)) for f in ("due", "since", "chased"))
        label = f"{row['id']} {row['who']}: {row['what'].rstrip('.?!')}"
        shown = False
        if moves.get(row["id"], 0) >= 2:
            lines["call"].append(f"YOUR CALL {label}. The date has moved {moves[row['id']]} times. Do it today, make it smaller or say no")
            shown = True
        if row["kind"] == "waiting":
            start = chased or since
            if start is None:
                lines["nodate"].append(f"NO DATE   {label}. When did you ask? It cannot be chased without a date")
                continue
            passed = working_days(start, today, weekend, holidays)
            late = due is not None and today > due
            if chased and passed >= after:
                lines["call"].append(f"YOUR CALL {label}. Chased {chased}, {passed} working days ago. Call, decide without them or drop it")
            elif not chased and (passed >= after or late):
                chase.setdefault(row["who"], []).append((row, passed))
            elif not shown:
                quiet += 1
                others[row["who"]].append(row)
            continue
        if due is None:
            if row["kind"] == "promised":
                lines["nodate"].append(f"NO DATE   {label}. You promised it without a day. Give them one")
            elif since and working_days(since, today, weekend, holidays) >= 10:
                lines["call"].append(f"YOUR CALL {label}. Open for {(today - since).days} days. What happens if you never decide?")
            elif not shown:
                quiet += 1
        elif due < today:
            lines["late"].append((due, f"LATE      {label}. Due {due}, {(today - due).days} day(s) ago. "
                                  + ("Tell them before they ask" if row["kind"] == "promised" else "Decide now")))
        elif due == today:
            lines["today"].append(f"TODAY     {label}")
        elif working_days(today, due, weekend, holidays) <= 2:
            lines["soon"].append(f"SOON      {label}. Due {due}")
        elif not shown:
            quiet += 1
    out = [t for _, t in sorted(lines["late"])] + lines["today"] + lines["call"]
    for who, items in chase.items():
        what = "; ".join(f"{r['id']} {r['what'].rstrip('.?!')} ({p} working days)" for r, p in items)
        also = "; ".join(f"{r['id']} {r['what'].rstrip('.?!')}" for r in others[who])
        tail = f". {len(items)} things, one message" if len(items) > 1 else ""
        tail += f". In the same message: {also}" if also else ""
        out.append(f"CHASE     {who}: {what}{tail}")
    return out + lines["soon"] + lines["nodate"], quiet


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("list_path", help="the open items as CSV")
    ap.add_argument("--today", type=day_arg, default=None)
    ap.add_argument("--chase-after", type=int, default=3, help="working days before a chase (default 3)")
    ap.add_argument("--weekend", default="sat,sun", help="days off, for example fri,sat (default sat,sun)")
    ap.add_argument("--holidays", default="", help="dates that are not working days, with commas between")
    ap.add_argument("--save", action="store_true", help="remember this list for the next comparison")
    ap.add_argument("--accept-gone", action="store_true", help="save although an open item is gone")
    args = ap.parse_args(argv)
    today = args.today or dt.date.today()
    weekend = {DAYS.index(d) for d in (x.strip().lower()[:3] for x in args.weekend.split(",")) if d in DAYS}
    holidays = set()
    for text in filter(None, (x.strip() for x in args.holidays.split(","))):
        if iso_day(text) is None:
            fail(f"holiday {text!r} is not a date like 2026-12-31")
        holidays.add(iso_day(text))
    if len(weekend) > 6 or args.chase_after < 1:
        fail("a week needs a working day and --chase-after must be 1 or more")
    rows, bad = check(read_table(args.list_path, COLUMNS, ("id", "kind", "who", "what", "due", "status")))
    memory = args.list_path + ".last.json"
    last, saved = {}, None
    if os.path.exists(memory):
        try:
            with open(memory, encoding="utf-8") as fh:
                data = json.load(fh)
            last = {clean(k): {f: clean(v) if isinstance(v, str) else v for f, v in old.items()} for k, old in data["items"].items()}
            saved = clean(data["saved"])
        except (OSError, ValueError, KeyError, TypeError, AttributeError):
            fail(f"{memory} cannot be read. Move it away to start a new comparison")
    changes, moves, gone = compare(rows, last)
    lines, quiet = today_list(rows, today, args.chase_after, weekend, holidays, moves)
    print(f"Open items on {today}" + (f", compared with {saved}" if saved else ", first run: nothing to compare with"))
    for line in changes + lines:
        print(line)
    for line in bad:
        print(f"NOT READ  {line}")
    count = sum(r["status"] == "open" for r in rows)
    print(f"{count} open, {quiet} of them need nothing today" + (f"; {len(bad)} row(s) not read, so this list is not complete" if bad else ""))
    if args.save:
        if bad or (gone and not args.accept_gone):
            print("NOT SAVED: " + ("fix the rows that were not read" if bad else "put the missing row back, or use --accept-gone"))
            return 0
        keep = {r["id"]: {f: r.get(f, "") for f in COLUMNS if f != "id"} for r in rows}
        for key in keep:
            keep[key]["moves"] = moves.get(key, 0)
        try:
            with open(memory, "w", encoding="utf-8") as fh:
                json.dump({"saved": str(today), "items": keep}, fh, indent=1, ensure_ascii=False)
        except OSError as err:
            fail(f"cannot write {memory}: {err.strerror}")
        print(f"Saved for the next comparison: {os.path.basename(memory)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
