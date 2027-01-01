#!/usr/bin/env python3
"""Does everything you said yes to fit in the hours you have? Finds the first day it breaks and what to move. No network.

Usage:
    python3 -I fits.py tasks.csv --hours 5 [--busy 2026-03-12=2,2026-03-13=0] [--today 2026-12-31]
                       [--weekend sat,sun] [--over 1.5]

Columns: item, minutes, due, breaks. Optional: who, status. Dates are written 2026-12-31, minutes as 90, 2h or 1h30.
  breaks  what breaks if it is not done: nothing, annoys, customer, money or law
  who     me (default) or anybody else. Only your own work counts against your hours
  hours   the hours a day left for this work after calls, mail and meals. Most people write down too many

Each deadline can look fine alone while the pile before it does not fit. The script adds up the work due by each date,
compares it with the hours until then and names the cheapest items to move. It repeats the sum with every estimate
taken times --over (default 1.5, a rule of thumb, not a measurement). Reads only.
Exit code 0 when it ran, 2 when it could not read the list.
"""
import argparse
import csv
import datetime as dt
import io
import re
import sys

TOOL = "fits"
COLUMNS = {
    "item": ("item", "task", "what"), "minutes": ("minutes", "min", "time", "estimate"), "due": ("due", "due date", "deadline"),
    "breaks": ("breaks", "what breaks", "if skipped"), "who": ("who", "owner"), "status": ("status",),
}
COST = {"nothing": 0, "annoys": 1, "customer": 2, "money": 3, "law": 4}
DAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")

def fail(message):
    print(f"{TOOL}: {message}", file=sys.stderr)
    raise SystemExit(2)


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
            names = [c.strip().lower().replace("_", " ") for c in row]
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
        out = {f: (row[i].strip() if i < len(row) else "") for f, i in cols.items()}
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


def minutes(value):
    """90, 1,234.50, 2h, 1.5h, 1h30 or 45 min as minutes. None when it is not a time."""
    text = value.strip().lower().replace(" ", "")
    m = re.fullmatch(r"(\d+(?:[.,]\d+)?)h(?:ours?|rs?)?(?:(\d{1,2})(?:m|min)?)?", text)
    if m:
        return float(m[1].replace(",", ".")) * 60 + int(m[2] or 0)
    m = re.fullmatch(r"(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?:m|min|mins|minutes)?", text)
    return float(m[1].replace(",", "")) if m else None


def clock(value):
    whole = int(round(value))
    return f"{whole // 60}h{whole % 60:02d}" if whole >= 60 else f"{whole} min"


def name_day(day):
    return f"{DAYS[day.weekday()].capitalize()} {day}"


def free(day, today, hours, busy, weekend):
    """Minutes free from today up to and including day."""
    total, d = 0, today
    while d <= day:
        total += busy.get(d, 0 if d.weekday() in weekend else hours * 60)
        d += dt.timedelta(days=1)
    return total


def first_break(tasks, room, factor=1.0):
    """(date, needed, free) for the first due date the work before it does not fit, or None."""
    for day in sorted({t["day"] for t in tasks}):
        need = sum(t["min"] for t in tasks if t["day"] <= day) * factor
        if need > room(day) + 0.5:
            return day, need, room(day)
    return None


def choose_moves(tasks, room, factor=1.0):
    """Move the cheapest work until every date fits. Cheapest: what breaks least, then the one that frees enough."""
    keep, moved = list(tasks), []
    while True:
        hit = first_break(keep, room, factor)
        if hit is None:
            return keep, moved
        day, need, have = hit
        early = [t for t in keep if t["day"] <= day and t["min"] > 0]
        least = min(COST[t["breaks"]] for t in early)
        level = [t for t in early if COST[t["breaks"]] == least]
        enough = [t for t in level if t["min"] * factor >= need - have]
        pick = min(enough, key=lambda t: t["min"]) if enough else max(level, key=lambda t: t["min"])
        keep.remove(pick)
        moved.append(pick)


def day_plan(tasks, today, hours, busy, weekend, limit=5):
    """Earliest deadline first, filled into the free hours. Returns up to `limit` days with work."""
    queue = [[t["item"], t["min"]] for t in sorted(tasks, key=lambda t: (t["day"], -COST[t["breaks"]]))]
    plan, d = [], today
    while queue and len(plan) < limit and (d - today).days < 60:
        left, parts = busy.get(d, 0 if d.weekday() in weekend else hours * 60), []
        while queue and left > 0.5:
            use = min(left, queue[0][1])
            parts.append(f"{queue[0][0]} {clock(use)}")
            queue[0][1] -= use
            left -= use
            if queue[0][1] <= 0.5:
                queue.pop(0)
        if parts:
            plan.append((d, parts))
        d += dt.timedelta(days=1)
    return plan


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("tasks", help="the list as CSV")
    ap.add_argument("--hours", type=float, required=True, help="hours a day left for this work, for example 5")
    ap.add_argument("--busy", default="", help="days with other hours: 2026-03-12=2,2026-03-13=0")
    ap.add_argument("--today", type=day_arg, default=None)
    ap.add_argument("--weekend", default="sat,sun", help="days off, for example fri,sat (default sat,sun)")
    ap.add_argument("--over", type=float, default=1.5, help="second sum with every estimate times this (default 1.5)")
    args = ap.parse_args(argv)
    if not 0 < args.hours <= 16 or args.over < 1:
        fail("--hours must be above 0 and at most 16, --over 1 or more")
    today = args.today or dt.date.today()
    weekend = {DAYS.index(d) for d in (x.strip().lower()[:3] for x in args.weekend.split(",")) if d in DAYS}
    busy = {}
    for part in filter(None, (x.strip() for x in args.busy.split(","))):
        day, _, value = part.partition("=")
        try:
            busy[dt.date.fromisoformat(day)] = float(value) * 60
        except ValueError:
            fail(f"--busy {part!r} is not like 2026-03-12=2")
    mine, others, undated, unread = [], 0, [], []
    for row in read_table(args.tasks, COLUMNS, ("item", "minutes", "due", "breaks")):
        if (row.get("status") or "open").lower() in ("done", "dropped"):
            continue
        row["breaks"], row["min"], row["day"] = row["breaks"].lower(), minutes(row["minutes"]), iso_day(row["due"])
        why = []
        if row["min"] is None:
            why.append(f"minutes {row['minutes']!r}")
        if row["breaks"] not in COST:
            why.append(f"breaks {row['breaks']!r}, use {', '.join(COST)}")
        if row["due"] and row["day"] is None:
            why.append(f"due {row['due']!r}, use 2026-12-31")
        if why:
            unread.append(f"line {row['_line']} {row['item'][:40]}: {'; '.join(why)}")
        elif (row.get("who") or "me").lower() not in ("me", "i", "myself"):
            others += 1
        elif row["day"] is None:
            undated.append(row)
        else:
            if row["day"] < today:
                print(f"PAST DUE  {row['item']}: was due {row['day']}. Counted as due today")
                row["day"] = today
            mine.append(row)
    def room(day):
        return free(day, today, args.hours, busy, weekend)
    total = sum(t["min"] for t in mine)
    print(f"Your dated work: {len(mine)} items, {clock(total)}. Free: {args.hours:g} hours a working day from {name_day(today)}")
    hit = first_break(mine, room)
    if hit:
        day, need, have = hit
        print(f"BREAKS    {name_day(day)}: {clock(need)} due by then, {clock(have)} free. {clock(need - have)} too much")
    elif mine:
        print("FITS      every date, if your estimates are right")
    keep, moved = choose_moves(mine, room)
    for t in moved:
        cheap = COST[t["breaks"]] < 2
        print(f"MOVE      {t['item']}: {clock(t['min'])}, due {t['day']}, breaks: {t['breaks']}. "
              + ("Move or drop it today" if cheap else "Nothing cheaper is left. Ask for a new date today, before it is late"))
    over = first_break(keep, room, args.over)
    if keep and over:
        day, need, have = over
        cheap = [t["item"] for t in choose_moves(keep, room, args.over)[1] if COST[t["breaks"]] < 2]
        advice = "Next to move: " + ", ".join(cheap) if cheap else "Nothing cheap is left to move: make one item smaller"
        print(f"TIGHT     {'then it fits, but ' if moved else ''}if everything takes {args.over:g} times as long it breaks on {name_day(day)}: "
              f"{clock(need)} for {clock(have)}. {advice}")
    plan = day_plan(keep, today, args.hours, busy, weekend)
    if plan and plan[0][0] == today:
        for number, part in enumerate(plan[0][1][:3], 1):
            print(f"TODAY {number}   {part}")
        if len(plan[0][1]) > 3:
            print(f"          {len(plan[0][1]) - 3} more fit today. Look at them when these three are done")
        plan = plan[1:]
    for d, parts in plan:
        print(f"PLAN      {name_day(d)}: {'; '.join(parts)}")
    for t in sorted(undated, key=lambda t: -COST[t["breaks"]]):
        if COST[t["breaks"]] >= 2:
            print(f"NO DATE   {t['item']}: breaks {t['breaks']} and has no day. Work without a day loses to work with one. Set it")
        elif COST[t["breaks"]] == 0:
            print(f"STOP      {t['item']}: nothing breaks and nobody waits. Take it off the list")
    if others:
        print(f"{others} item(s) belong to somebody else and are not in the sum")
    for line in unread:
        print(f"NOT READ  {line}")
    if unread:
        print(f"{len(unread)} item(s) are missing from the sum, so the real load is higher")
    return 0


if __name__ == "__main__":
    sys.exit(main())
