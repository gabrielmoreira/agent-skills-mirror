#!/usr/bin/env python3
"""On which day does the money run out? Walks a list of dated ins and outs day by day. Standard library only, no network.

usage: cash_out.py plan.csv [--months 24] [--act-days 90]

plan.csv has one line for each thing, in one currency:
  kind   cash (what is in the bank on a day), out (you pay), in (a client pays you) or plan (customers who pay a price)
  what   its name
  amount the sum, for a plan the price a month
  every  once, week, month, quarter or year
  from   the first day, to: the last day (blank: it goes on)
  and only for a plan: customers (paying today), new (a month), leave (percent a month), fee (like 5% + 0.50),
  cost (what one customer costs you a month), paid_after (days until the money is yours, or next-15: all of a month
  on day 15 of the next one)

It prints the day the cash is gone, what happens if one thing goes wrong, which single change buys the most days and how
many new customers a month keep you above zero. New customers and leaving are averages, spread over the month. Payments of this month that are still on their way are counted.
It does NOT see: a bill you did not write down, a payment that is late unless you say so, taxes on profit or currency moves.
--act-days  how long before the end you must decide (default 90, a rule of thumb: money from new sales or a loan is slow)
Exit code: 0 the cash lasts for all months, 1 it runs out, 2 the plan could not be read.
"""
import argparse
import csv
import datetime as dt
import io
import re
import sys

EVERY = {"once": 0, "": 0, "one-off": 0, "month": 1, "monthly": 1, "quarter": 3, "quarterly": 3, "year": 12, "yearly": 12, "annual": 12,
         "week": -7, "weekly": -7}
DAY = dt.timedelta(days=1)


def fail(message):
    print(f"cash_out: {message}", file=sys.stderr)
    raise SystemExit(2)


def number(value, where, name, blank=None):
    text = re.sub(r"(?i)\b(?:usd|eur|gbp|inr|aud|cad|rs)\b\.?|[\s$€£₹'%]", "", value or "")
    if not text and blank is not None:
        return blank
    if re.fullmatch(r"\d{1,3}(,\d{2,3})*(\.\d+)?|\d+(\.\d+)?|\.\d+", text):
        return float(text.replace(",", ""))
    if re.fullmatch(r"\d{1,3}(\.\d{3})+,\d{1,2}|\d+,\d{1,2}", text):
        return float(text.replace(".", "").replace(",", "."))
    fail(f"{where}: {name} says {value!r}, which is not a number of 0 or more")


def date(value, where, name, need=True):
    if not value and not need:
        return None
    try:
        return dt.date.fromisoformat(value)
    except ValueError:
        fail(f"{where}: {name} says {value!r}. Write a day like 2027-01-31")


def fee_of(value, where):
    parts = [p for p in re.split(r"\s*\+\s*", value.strip()) if p]
    pct = sum(number(p, where, "fee") for p in parts if "%" in p) / 100
    return pct, sum(number(p, where, "fee") for p in parts if "%" not in p)


def read(path):
    try:
        with open(path, "rb") as fh:
            raw = fh.read()
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except OSError as err:
        fail(f"cannot open {path}: {err.strerror}")
    except UnicodeDecodeError:
        fail(f"{path} is not a UTF-8 text file. Save it as CSV UTF-8")
    lines = [x for x in text.splitlines() if x.strip()]
    if not lines:
        fail(f"{path} is empty")
    rd = csv.DictReader(io.StringIO(text, newline=""), delimiter=max(",;\t", key=lines[0].count))
    rd.fieldnames = [" ".join((n or "").strip().lower().replace("_", " ").split()) for n in rd.fieldnames]
    missing = [c for c in ("kind", "what", "amount", "every", "from") if c not in rd.fieldnames]
    if missing:
        fail(f"{path} has no column for: {', '.join(missing)}")
    items, start = [], None
    for r in rd:
        r = {k: (v or "").strip() for k, v in r.items() if isinstance(k, str) and not isinstance(v, list)}
        if not any(r.values()):
            continue
        where, kind = f"line {rd.line_num}", r["kind"].lower()
        if kind not in ("cash", "out", "in", "plan"):
            fail(f"{where}: kind says {r['kind']!r}. Use cash, out, in or plan")
        amount, first = number(r["amount"], where, "amount"), date(r["from"], where, "from", kind != "plan")
        if kind == "cash":
            if start:
                fail(f"{where}: there are two cash lines. Add them up into one, for one day")
            start = (first, amount)
            continue
        every = r["every"].lower()
        if kind != "plan" and every not in EVERY:
            fail(f"{where}: every says {r['every']!r}. Use once, week, month, quarter or year")
        i = {"kind": kind, "what": r["what"] or where, "amount": amount, "every": EVERY.get(every, 1), "from": first, "to": date(r.get("to", ""), where, "to", False)}
        if kind == "plan":
            i["pct"], i["flat"] = fee_of(r.get("fee", ""), where)
            i["count"], i["new"] = number(r.get("customers", ""), where, "customers", 0.0), number(r.get("new", ""), where, "new", 0.0)
            i["leave"], i["cost"] = number(r.get("leave", ""), where, "leave", 0.0) / 100, number(r.get("cost", ""), where, "cost", 0.0)
            after = r.get("paid after", "").lower() or "0"
            i["after"] = after if re.fullmatch(r"next-([1-9]|1\d|2[0-8])", after) else int(number(after, where, "paid_after"))
            if i["leave"] > 1 or i["pct"] >= 1:
                fail(f"{where}: leave and fee must be under 100 percent")
        items.append(i)
    if not start:
        fail("there is no cash line. Add: cash,bank balance,24000,once,2026-12-31")
    if not items:
        fail("there is only a cash line, so there is nothing to work out")
    return start, items


def months_on(day, n, want=None):
    y, m = divmod(day.year * 12 + day.month - 1 + n, 12)
    last = (dt.date(y + (m == 11), (m + 1) % 12 + 1, 1) - DAY).day
    return dt.date(y, m + 1, min(want or day.day, last))


def moves(i, start, end):
    """(day, plus or minus) for one line of the plan."""
    if i["kind"] == "plan":
        count, first = i["count"], months_on(start, 1, 1)
        begin = max(first, i["from"] or first)
        month = months_on(begin, 0, 1)
        if i["from"] is None:  # this month's payments that are still on their way
            here = months_on(start, 0, 1)
            pay = months_on(here, 1, int(i["after"][5:])) if isinstance(i["after"], str) else here + dt.timedelta(days=14 + i["after"])
            yield pay, count * (i["amount"] * (1 - i["pct"]) - i["flat"])
        while month <= end and (i["to"] is None or month <= i["to"]):
            count = count * (1 - i["leave"]) + i["new"]
            gets = count * (i["amount"] * (1 - i["pct"]) - i["flat"])
            pay = months_on(month, 1, int(i["after"][5:])) if isinstance(i["after"], str) else month + dt.timedelta(days=14 + i["after"])
            yield pay, gets
            yield months_on(month, 0, 28), -count * i["cost"]
            month = months_on(month, 1, 1)
        return
    day, n, sign = i["from"], 0, 1 if i["kind"] == "in" else -1
    while day <= end and (i["to"] is None or day <= i["to"]):
        yield day, sign * i["amount"]
        n += 1
        if i["every"] == 0:
            return
        day = i["from"] + dt.timedelta(days=7 * n) if i["every"] < 0 else months_on(i["from"], n * i["every"])


def walk(start, items, end, late=0):
    """(first day under zero or None, lowest cash, its day, cash at the end, cash at each month end)."""
    by, cash = {}, start[1]
    for i in items:
        for day, v in moves(i, start[0], end):
            day += dt.timedelta(days=late) if v > 0 else dt.timedelta(0)
            if start[0] < day <= end:
                by[day] = by.get(day, 0) + v
    gone, low, low_day, ends, day = None, cash, start[0], [], start[0]
    while day < end:
        day += DAY
        cash += by.get(day, 0)
        if cash < low - 1e-9:
            low, low_day = cash, day
        if cash < -0.005 and gone is None:
            gone = day
        if (day + DAY).day == 1:
            ends.append((day, cash))
    return gone, low, low_day, cash, ends


def change(items, which, **to):
    return [{**i, **{k: v(i) for k, v in to.items()}} if i is which or (callable(which) and which(i)) else i for i in items]


def c(x):
    return f"{x:,.0f}"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("plan")
    ap.add_argument("--months", type=int, default=24)
    ap.add_argument("--act-days", type=int, default=90)
    a = ap.parse_args(argv)
    if not 1 <= a.months <= 60 or a.act_days < 0:
        fail("--months goes from 1 to 60 and --act-days is 0 or more")
    start, items = read(a.plan)
    end = months_on(start[0], a.months)
    passed = [i["what"] for i in items if i["kind"] != "plan" and i["every"] == 0 and i["from"] <= start[0]]
    gone, low, low_day, last, ends = walk(start, items, end)
    plans, late = [i for i in items if i["kind"] == "plan"], lambda g: g or end + DAY

    def say(g):
        return f"{g}, {(g - start[0]).days} days" if g else f"lasts all {a.months} months"
    print(f"{c(start[1])} in the bank on {start[0]}, {len(items)} lines in the plan.")
    if passed:
        print(f"  NOT COUNTED, their day is over or is the day of the balance: {', '.join(passed)}.")
    if gone:
        act = gone - dt.timedelta(days=a.act_days)
        print(f"\nTHE MONEY IS GONE ON {gone:%A} {gone}, in {(gone - start[0]).days} days.")
        print("  Decide " + (f"by {act}" if act > start[0] else "NOW") + f": {a.act_days} days before is a rule of thumb, because new money is slow.")
    else:
        print(f"\nTHE MONEY LASTS FOR ALL {a.months} MONTHS. The lowest point is {c(low)} on {low_day}.")
    burn = 0
    for i in items:
        if i["kind"] == "plan":
            burn += i["count"] * (i["cost"] + i["flat"] - i["amount"] * (1 - i["pct"]))
        elif i["every"] in (1, -7) and i["from"] <= start[0] + dt.timedelta(days=31):
            burn += i["amount"] * (1 if i["every"] == 1 else 52 / 12) * (1 if i["kind"] == "out" else -1)
    if gone:
        real = (gone - start[0]).days / 30.44
        print(f"  The usual sum (cash divided by a normal month of today, {c(burn)}) says {start[1] / burn:.1f} months. The calendar says {real:.1f}." if burn > 0 else
              f"  A normal month of today does not even lose money. The calendar still says {real:.1f} months.")
    print("\nCASH AT THE END OF EACH MONTH: " + "  ".join(f"{d:%b} {c(v)}" for d, v in ends[:12]) + ("  ..." if len(ends) > 12 else ""))

    print("\nIF ONE THING GOES WRONG:")
    bad = [("everybody pays you 30 days later", walk(start, items, end, late=30)[0])]
    if any(p["new"] for p in plans):
        bad.append(("half as many new customers", walk(start, change(items, lambda i: i["kind"] == "plan", new=lambda i: i["new"] / 2), end)[0]))
    if any(p["leave"] for p in plans):
        bad.append(("twice as many leave", walk(start, change(items, lambda i: i["kind"] == "plan", leave=lambda i: min(1, i["leave"] * 2)), end)[0]))
    clients = [i for i in items if i["kind"] == "in" and i["every"] and (i["to"] is None or i["to"] > start[0] + dt.timedelta(days=30))]
    if clients:
        big = max(clients, key=lambda i: sum(v for d, v in moves(i, start[0], end) if d > start[0]))
        bad.append((f"{big['what']} stops in 30 days", walk(start, change(items, big, to=lambda i: start[0] + dt.timedelta(days=30)), end)[0]))
    bad.append(("every cost is 10% higher", walk(start, change(items, lambda i: i["kind"] == "out", amount=lambda i: i["amount"] * 1.1), end)[0]))
    for name, g in sorted(bad, key=lambda b: late(b[1])):
        print(f"  {name:<36}{say(g)}")

    ideas = []
    if gone or low < 0.15 * start[1]:
        for i in items:
            if i["kind"] == "out" and i["every"]:
                ideas.append((f"stop {i['what']}", [x for x in items if x is not i]))
            elif i["kind"] == "out" and i["from"] > start[0]:
                ideas.append((f"pay {i['what']} 90 days later", change(items, i, **{"from": lambda x: x["from"] + dt.timedelta(days=90)})))
            elif i["kind"] == "plan":
                ideas.append((f"{i['what']}: price 20% higher", change(items, i, amount=lambda x: x["amount"] * 1.2)))
                if isinstance(i["after"], str) or i["after"] > 7:
                    ideas.append((f"{i['what']}: get paid within 7 days", change(items, i, after=lambda x: 7)))
        gains = sorted(((late(walk(start, x, end)[0]) - late(gone)).days, walk(start, x, end)[3] - last, name, walk(start, x, end)[0]) for name, x in ideas)[::-1]
        gains = [g for g in gains if g[0] > 0]
        print("\nWHAT ONE CHANGE BUYS, most days first. You know which of these you can do:")
        for days, _, name, g in gains[:6]:
            print(f"  {name:<36}{'+' + str(days) + ' days' if g else 'lasts all ' + str(a.months) + ' months'}")
        if not gains:
            print("  no single line helps by itself. It takes two, or new money.")
    for p in plans[:3]:
        each = p["amount"] * (1 - p["pct"]) - p["flat"] - p["cost"]
        print(f"\n{p['what'].upper()}: of {p['amount']:,.2f} you keep {each:,.2f} for each customer a month, after the fee and the cost.")
        if each <= 0:
            print("  EVERY NEW CUSTOMER COSTS YOU MONEY. Change the price or the cost before you sell more.")
            continue
        if gone:
            for n in range(int(p["new"]) + 1, 2001):
                if walk(start, change(items, p, new=lambda i: n), end)[0] is None:
                    print(f"  You never hit zero from {n} new customers a month. The plan says {p['new']:g}.")
                    break
            else:
                print("  No number of new customers up to 2,000 a month keeps you above zero: the money goes out before theirs comes in.")
        if p["leave"]:
            print(f"  With {p['new']:g} new and {100 * p['leave']:g}% leaving a month, it stops growing at {c(p['new'] / p['leave'])} customers.")
    return 1 if gone else 0


if __name__ == "__main__":
    sys.exit(main())
