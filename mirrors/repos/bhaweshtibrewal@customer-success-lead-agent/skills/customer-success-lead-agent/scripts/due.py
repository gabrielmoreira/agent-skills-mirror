#!/usr/bin/env python3
"""What is due when in a support queue, and which reply time you can promise. Standard library, no network, writes nothing.

usage: due.py tickets.csv --now "2026-11-02T09:00" [--hours 9-18] [--week mon-fri] [--holidays "2026-12-25,2027-01-01"]
              [--zone Europe/Berlin] [--clocks clocks.csv]

tickets.csv  id, kind, received (from the message, not when you read it). Optional: where, first_reply, solved.
             Times like 2026-11-02T14:30, a space for the T is fine. Times with an offset (Z or +02:00) need --zone.
kind         a kind from clocks.csv (data-request, card-dispute, urgent ...), or question, blocked, bug, feedback
where        eu, uk, us, california or india, where the person lives. Blank: the shortest clock counts and the line says so.
             Another place: the script says NO LAW, not that there is none
clocks.csv   your own promises and the legal clocks, each with its source. Change it to your own pages

It counts from the arrival, in working hours for your promises and in the law's own units for the law.
It does not see: which law applies to you, a clock that is not in clocks.csv or a public holiday you did not name.
It prints ids only. Exit 0: every row read, nothing late. 1: something is late or a row was not read. 2: nothing was read.
"""
import argparse
import calendar
import csv
import datetime as dt
import math
import pathlib
import re
import statistics
import sys

CLOCKS = pathlib.Path(__file__).resolve().with_name("clocks.csv")
UNITS = ("work hours", "work days", "business days", "hours", "days", "months")
PLAIN = {"question", "blocked", "bug", "feedback"}  # only your own reply promise counts for these
NAMES = {"id": ("id", "ticket id", "ticket", "number", "conversation id"), "kind": ("kind", "type", "category"), "where": ("where", "region"),
         "received": ("received", "received at", "created", "created at", "date"),
         "first_reply": ("first reply", "first reply at", "first response at", "first responded at"), "solved": ("solved", "solved at", "closed at", "resolved at")}
DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
NO_REPLY = {"unsubscribe", "do-not-sell", "card-dispute"}  # something to do, nobody waits for a letter
PLACES = {"gb": "uk", "united kingdom": "uk", "great britain": "uk", "england": "uk", "scotland": "uk", "wales": "uk", "northern ireland": "uk", "in": "india",
          "usa": "us", "united states": "us", "european union": "eu"}
NAMED_ONLY = {("data-leak", "india")}  # hangs on where your company is, not on the person: a blank place does not start it, the line names it
ENOUGH = 20  # under this many replies a promise is a guess


def stop(message):
    print(f"due: {message}", file=sys.stderr)
    raise SystemExit(2)


def table(path):
    try:
        raw = pathlib.Path(path).read_bytes()
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except (OSError, UnicodeDecodeError) as e:
        stop(f"cannot read {path} ({e.__class__.__name__})")
    if not text.strip():
        stop(f"{path} is empty")
    first = text.lstrip().splitlines()[0]
    rows = [r for r in csv.reader(text.splitlines(), delimiter=max(",;\t", key=first.count)) if any(c.strip() for c in r)]
    return [c.strip().lower().replace("_", " ") for c in rows[0]], rows[1:]


def when(text, zone):
    """(moment, has a time of day). ValueError when it cannot be read one way only."""
    text = text.strip()
    if not re.match(r"\d{4}-\d{2}-\d{2}", text):
        raise ValueError(f"\"{text}\" is not like 2026-11-02T14:30")
    try:
        at = dt.datetime.fromisoformat(text.replace(" UTC", "+00:00").replace("Z", "+00:00"))
    except ValueError:
        raise ValueError(f"\"{text}\" is not like 2026-11-02T14:30")
    if at.tzinfo:
        if zone is None:
            stop("the times carry an offset. Name your own zone, for example --zone Europe/Berlin")
        at = at.astimezone(zone).replace(tzinfo=None)
    return at, len(text) > 10


class Week:
    """Your working hours."""

    def __init__(self, start, end, days, holidays):
        self.start, self.end, self.days, self.holidays = start, end, days, holidays

    def open(self, day):
        return day.weekday() in self.days and day not in self.holidays

    def span(self, day):
        base = dt.datetime.combine(day, dt.time())
        return base + dt.timedelta(hours=self.start), base + dt.timedelta(hours=self.end)

    def between(self, a, b):
        """Working hours from a to b."""
        total, day = dt.timedelta(), a.date()
        while day <= b.date():
            if self.open(day):
                lo, hi = self.span(day)
                total += max(dt.timedelta(), min(hi, b) - max(lo, a))
            day += dt.timedelta(days=1)
        return total.total_seconds() / 3600

    def add(self, a, hours):
        left, day = dt.timedelta(hours=hours), a.date()
        while True:
            if self.open(day):
                lo, hi = self.span(day)
                lo = max(lo, a)
                if hi > lo:
                    if left <= hi - lo:
                        return lo + left
                    left -= hi - lo
            day += dt.timedelta(days=1)


def night(day):
    return dt.datetime.combine(day, dt.time(23, 59))


def deadline(at, amount, unit, week):
    if unit == "work hours":
        return week.add(at, amount)
    if unit == "work days":
        return week.add(at, amount * (week.end - week.start))
    if unit == "hours":
        return at + dt.timedelta(hours=amount)
    if unit == "days":
        return night(at.date() + dt.timedelta(days=amount))
    if unit == "months":  # the same date, or the last day of a shorter month
        y, m = divmod(at.year * 12 + at.month - 1 + int(amount), 12)
        return night(dt.date(y, m + 1, min(at.day, calendar.monthrange(y, m + 1)[1])))
    day, left = at.date(), amount  # business days: Monday to Friday, the day it came does not count
    while left > 0:
        day += dt.timedelta(days=1)
        left -= day.weekday() < 5 and day not in week.holidays
    return night(day)


def load_clocks(path):
    head, rows = table(path)
    need = ["kind", "where", "stage", "amount", "unit", "what", "rule", "source"]
    gone = [c for c in need if c not in head]
    if gone:
        stop(f"{path} has no column {gone[0]}")
    out = []
    for n, r in enumerate(rows, 2):
        c = {h: (r[i].strip() if i < len(r) else "") for i, h in enumerate(head)}
        c = {**c, "kind": c["kind"].lower(), "where": c["where"].lower(), "stage": c["stage"].lower(), "unit": c["unit"].lower()}
        try:
            c["amount"] = float(c["amount"])
        except ValueError:
            stop(f"{path} row {n}: the amount \"{c['amount']}\" is not a number")
        if c["unit"] not in UNITS or c["stage"] not in ("first reply", "done") or c["amount"] <= 0:
            stop(f"{path} row {n}: unit must be one of {', '.join(UNITS)}, stage must be first reply or done, amount above 0")
        out.append(c)
    if not out:
        stop(f"{path} has no clocks in it")
    return out


def load_tickets(path, zone, kinds, now):
    head, rows = table(path)
    col = {f: next((head.index(n) for n in names if n in head), None) for f, names in NAMES.items()}
    for f in ("id", "kind", "received"):
        if col[f] is None:
            stop(f"{path} has no column \"{f}\". The header read was: {', '.join(head)[:90]}")
    good, bad = [], []
    for n, r in enumerate(rows, 2):
        t = {f: (r[i].strip() if i is not None and i < len(r) else "") for f, i in col.items()}
        name = t["id"] if t["id"] and "@" not in t["id"] else f"row {n}"  # an address is never printed
        try:
            t["at"], t["timed"] = when(t["received"], zone)
            if t["at"] > now:
                raise ValueError("it arrives after --now. One of the two dates is wrong")
            for f in ("first_reply", "solved"):
                t[f], t[f + "_timed"] = when(t[f], zone) if t[f] else (None, False)
                if t[f] and (t[f] if t[f + "_timed"] else night(t[f].date())) < t["at"]:
                    raise ValueError(f"{f.replace('_', ' ')} is before the arrival")
        except ValueError as e:
            bad.append(f"{name}: {e}")
            continue
        t.update(name=name, kind=t["kind"].lower().replace(" ", "-"), where=PLACES.get(t["where"].lower(), t["where"].lower()))
        t["known"] = t["kind"] in kinds | PLAIN
        good.append(t)
    return good, bad


def dues(t, clocks, week):
    """The first deadline that is still open, per stage. Without a place the shortest legal clock counts."""
    out = {}
    for c in clocks:
        if c["kind"] not in ("any", t["kind"]) or (c["where"] and t["where"] and c["where"] != t["where"]):
            continue
        if c["kind"] == "any" and t["kind"] in NO_REPLY or not t["where"] and (c["kind"], c["where"]) in NAMED_ONLY:
            continue
        if t["solved"] or (c["stage"] == "first reply" and t["first_reply"]):
            continue
        end = deadline(t["at"], c["amount"], c["unit"], week)
        if c["stage"] not in out or end < out[c["stage"]][0]:
            out[c["stage"]] = (end, c)
    return out


def send_by(end, week):
    """A deadline on a closed day is met on the working day before."""
    day = end.date()
    while not week.open(day):
        day -= dt.timedelta(days=1)
    return end if day == end.date() else week.span(day)[1]


def say(at):
    return f"{DAYS[at.weekday()].title()} {at.day} {at:%b}" + ("" if (at.hour, at.minute) == (23, 59) else at.strftime(" %H:%M"))


def hours(x):
    return f"{x:.0f}" if x >= 10 or x == int(x) else f"{x:.1f}"


def promise(tickets, week):
    done = [t for t in tickets if t["first_reply"] and t["timed"] and t["first_reply_timed"]]
    untimed = sum(bool(t["first_reply"]) for t in tickets) - len(done)
    if not done:
        print("\nPROMISE  no ticket has both times, so no reply time can be worked out")
        return
    took = sorted(week.between(t["at"], t["first_reply"]) for t in done)
    clock = statistics.median((t["first_reply"] - t["at"]).total_seconds() / 3600 for t in done)
    print(f"\nPROMISE  {len(took)} first replies. Half came within {hours(statistics.median(took))} working hours ({hours(clock)} hours on the clock)")
    day, pick = week.end - week.start, None
    for label, limit in (("4 working hours", 4), ("1 working day", day), ("2 working days", 2 * day), ("3 working days", 3 * day)):
        kept = sum(x <= limit for x in took)
        print(f"  {label:<16} kept {kept} of {len(took)}")
        if pick is None and kept >= math.ceil(0.95 * len(took)):
            pick = label
    if len(took) < ENOUGH:
        print(f"  Too early to promise anything: {ENOUGH} replies are the least (a rule of thumb)")
    elif pick:
        print(f"  Put this on your contact page: \"We answer within {pick}.\" You kept it 19 times in 20 or better")
    else:
        print("  Promise no time yet. Even 3 working days was missed more than 1 time in 20")
    if untimed:
        print(f"  {untimed} repl{'y has' if untimed == 1 else 'ies have'} a day and no time of day, so they are not in this sum")


def backlog(tickets, now):
    live = [t for t in tickets if not t["solved"]]
    ages = [(now - t["at"]).total_seconds() / 86400 for t in live]
    print(f"\nBACKLOG  {len(live)} open: {sum(a < 1 for a in ages)} under a day, {sum(1 <= a <= 3 for a in ages)} of 1 to 3 days, {sum(a > 3 for a in ages)} older")
    start = now - dt.timedelta(days=28)
    if min(t["at"] for t in tickets) > start + dt.timedelta(days=7):
        print("  Under three weeks of tickets, so it does not say if the pile grows")
        return
    new, out = sum(t["at"] > start for t in tickets), sum(bool(t["solved"]) and t["solved"] > start for t in tickets)
    more = new - out
    print(f"  Last 28 days: {new} came in, {out} were solved. " + (f"The pile grew by {more}" if more > 0 else "The pile does not grow"))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("tickets")
    ap.add_argument("--now", required=True)
    ap.add_argument("--hours", default="9-18")
    ap.add_argument("--week", default="mon-fri")
    ap.add_argument("--holidays", default="")
    ap.add_argument("--zone")
    ap.add_argument("--clocks", default=str(CLOCKS))
    a = ap.parse_args(argv)
    zone = None
    if a.zone:
        try:
            import zoneinfo
            zone = zoneinfo.ZoneInfo(a.zone)
        except Exception:
            stop(f"unknown --zone {a.zone}. Write it like Europe/Berlin")
    h, w = re.fullmatch(r"(\d{1,2})-(\d{1,2})", a.hours), re.fullmatch(r"([a-z]{3})-([a-z]{3})", a.week.lower())
    if not h or not 0 <= int(h[1]) < int(h[2]) <= 24:
        stop("--hours must be like 9-18")
    if not w or w[1] not in DAYS or w[2] not in DAYS:
        stop("--week must be like mon-fri")
    first, last = DAYS.index(w[1]), DAYS.index(w[2])
    days = {(first + i) % 7 for i in range((last - first) % 7 + 1)}
    try:
        now = when(a.now, zone)[0]
        week = Week(int(h[1]), int(h[2]), days, {dt.date.fromisoformat(d) for d in re.split(r"[\s,]+", a.holidays.strip()) if d})
    except ValueError as e:
        stop(f"--now or --holidays: {e}")
    clocks = load_clocks(a.clocks)
    tickets, bad = load_tickets(a.tickets, zone, {c["kind"] for c in clocks} - {"any"}, now)
    if not tickets:
        stop(f"no ticket could be read, {len(bad)} row(s) refused" + (f". First: {bad[0]}" if bad else ""))
    lines, late = [], 0
    for t in tickets:
        for stage, (end, c) in dues(t, clocks, week).items():
            by = send_by(end, week) if c["source"] and c["unit"] != "hours" else end  # a clock in hours runs through the weekend
            by = max(by, t["at"])
            state = "LATE" if end < now else "NOW" if c["unit"] == "hours" else "TODAY" if by.date() <= now.date() else "SOON" if by - now <= dt.timedelta(days=7) else "LATER"
            late += state == "LATE"
            unsure = " Where do they live? This is the shortest clock." if c["where"] and not t["where"] else ""
            for o in clocks if unsure else ():
                if (o["kind"], o["where"]) in NAMED_ONLY and o["kind"] == t["kind"]:
                    unsure += f" Shorter: {o['amount']:g} {o['unit']} in {o['where'].title()} [{o['rule']}]."
            moved = f" ({say(end)} is a day off)" if by.date() != end.date() else ""
            lines.append((by, f"{state:<6} {t['name']}  {t['kind'] or 'no kind'}, {stage} by {say(by)}{moved}: {c['what']}. [{c['rule']}]{unsure}"))
    lines.sort(key=lambda x: (not x[1].startswith("NOW"), x[0]))
    print(f"{len(tickets)} tickets read, {len(lines)} deadlines open, {late} late. Now: {say(now)}\n")
    for _, line in lines:
        print(line)
    if not lines:
        print("Nothing waits for a reply")
    for t in tickets:
        if not t["known"] and not t["solved"]:
            print(f"SORT   {t['name']}: kind \"{t['kind']}\" has no clock here. Read it again before you trust this list")
        legal = {c["where"] for c in clocks if c["kind"] == t["kind"] and c["source"]}
        if t["known"] and not t["solved"] and t["where"] and legal and not legal & {"", t["where"]}:
            what = f"clocks.csv has no legal clock for {t['kind']} in \"{t['where']}\"" if t["where"] in {c["where"] for c in clocks} else f"\"{t['where']}\" is not in clocks.csv"
            print(f"NO LAW {t['name']}: {what}, so no legal date was counted. Look it up, there may be one")
    for b in bad:
        print(f"NOT READ  {b}")
    promise(tickets, week)
    backlog(tickets, now)
    if any(c["source"] for c in clocks):
        print("\nLegal clocks are general information, read on the dates in clocks.csv. A lawyer says which ones bind you.")
    return 1 if late or bad else 0


if __name__ == "__main__":
    sys.exit(main())
