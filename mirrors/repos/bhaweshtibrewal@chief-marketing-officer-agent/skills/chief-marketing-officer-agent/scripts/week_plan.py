#!/usr/bin/env python3
"""Read a weekly marketing log, say keep, stop or wait per channel and fill next week's hours. Standard library only, no network.

usage: week_plan.py log.csv --hours 5 --need 3 [--hour-worth 40] [--signup-worth 30]

log.csv    one row per channel per week: week, channel, hours, visits, signups. Optional: spend.
           week is a date like 2026-11-09
--hours    hours you have for marketing next week
--need     sign-ups you need from 100 visits for a channel to be worth it (3 is a common start, a rule of thumb)
--hour-worth and --signup-worth
           what an hour of yours and a sign-up are worth to you. With both, the plan shows money too.
Exit code: 0 read, 1 read and at least one channel should stop, 2 the log could not be read.
"""
import argparse
import csv
import datetime
import math
import re
import sys

PATIENCE = 6    # more weeks than this until an answer is possible: too slow (rule of thumb)
UNLIKELY = 0.05  # a result this unlikely for a channel that works is called a no


def num(text):
    t = re.sub(r"[\s$€£₹]", "", str(text))
    if not re.fullmatch(r"\d+(\.\d+)?|\d{1,3}(,\d{2,3})+(\.\d+)?", t):
        raise argparse.ArgumentTypeError(f"\"{text}\" is not a number. Write it like 1,234.50")
    return float(t.replace(",", ""))


def above(text):
    v = num(text)
    if v <= 0:
        raise argparse.ArgumentTypeError(f"\"{text}\" must be above 0")
    return v


def load(path):
    try:
        with open(path, newline="", encoding="utf-8-sig") as fh:
            reader = csv.DictReader(fh)
            names = [n.strip().lower() for n in reader.fieldnames or []]
            reader.fieldnames = names or None
            rows = [{k: (v or "").strip() for k, v in r.items() if k} for r in reader] if names else []
    except (OSError, UnicodeDecodeError) as e:
        raise SystemExit(f"week_plan: cannot read {path}: {e}")
    gone = [c for c in ("week", "channel", "hours", "visits", "signups") if c not in names]
    if gone:
        raise SystemExit(f"week_plan: {path} has no column named " + ", ".join(gone))
    if not rows:
        raise SystemExit(f"week_plan: {path} has no weeks in it yet")
    seen = set()
    for n, r in enumerate(rows, 2):
        try:
            r["week"] = datetime.date.fromisoformat(r["week"])
        except ValueError:
            raise SystemExit(f"week_plan: row {n}: \"{r['week']}\" is not a date like 2026-11-09")
        for c in ("hours", "visits", "signups", "spend"):
            try:
                r[c] = num(r.get(c) or "0")
            except argparse.ArgumentTypeError as e:
                raise SystemExit(f"week_plan: row {n}, {c}: {e}")
        if r["signups"] > r["visits"]:
            raise SystemExit(f"week_plan: row {n} has more sign-ups than visits. Count the visits again, or put the sign-ups in both")
        if not r["channel"]:
            raise SystemExit(f"week_plan: row {n} has no channel")
        key = (r["week"], r["channel"].lower())
        if key in seen:
            raise SystemExit(f"week_plan: row {n}: {r['channel']} is there twice for {r['week']}")
        seen.add(key)
    return rows


def luck(seen, expected):
    """The chance of this few sign-ups or fewer when `expected` were due (Poisson)."""
    if expected > 700:
        return 0.0 if seen < expected * 0.9 else 1.0
    term = total = math.exp(-expected)
    for k in range(1, int(seen) + 1):
        term *= expected / k
        total += term
    return total


def judge(rows, need):
    """One dict per channel with the verdict and the reason."""
    by = {}
    for r in rows:
        c = by.setdefault(r["channel"].lower(), {"channel": r["channel"], "weeks": 0, "hours": 0.0, "visits": 0.0, "signups": 0.0, "spend": 0.0})
        c["weeks"] += 1
        for k in ("hours", "visits", "signups", "spend"):
            c[k] += r[k]
    for c in by.values():
        rate, due = c["signups"] / c["visits"] if c["visits"] else 0.0, c["visits"] * need
        ask = math.ceil(math.log(1 / UNLIKELY) / need)  # visits without a sign-up that make a no
        pace = c["visits"] / c["weeks"]
        wait = (ask - c["visits"]) / pace if pace else math.inf
        if c["visits"] and luck(c["signups"], due) < UNLIKELY:
            c["verdict"], c["why"] = "STOP", f"{due:.0f} sign-ups were due from {c['visits']:.0f} visits and {c['signups']:.0f} came. Bad luck alone does that less than 1 time in 20"
        elif c["signups"] >= 5 and rate >= need:
            c["verdict"], c["why"] = "KEEP", f"{rate:.1%} of visits sign up and you need {need:.1%}"
        elif c["visits"] >= ask:
            c["verdict"], c["why"] = "WAIT", f"{c['signups']:.0f} sign-ups from {c['visits']:.0f} visits, {due:.0f} were due. Close to the line: change the page, not the channel"
        elif wait > PATIENCE:
            c["verdict"], c["why"] = "SLOW", (f"{pace:.0f} visits a week. A first answer needs {ask} visits, that is {math.ceil(wait)} more weeks" if pace else
                                             f"no visit yet, weeks tried: {c['weeks']}. Check the link, then drop it")
        else:
            c["verdict"], c["why"] = "WAIT", f"{c['visits']:.0f} of the {ask} visits a first answer needs. Weeks left at this pace: {math.ceil(wait)}"
        c["per_hour"] = c["signups"] / c["hours"] if c["hours"] else 0.0
    order = {"KEEP": 0, "WAIT": 1, "SLOW": 2, "STOP": 3}
    return sorted(by.values(), key=lambda c: (order[c["verdict"]], -c["per_hour"], c["channel"]))


def fill(channels, hours):
    """Next week in half hours: numbers first, then what works, one open test and never more than the hours."""
    keep = [c for c in channels if c["verdict"] == "KEEP"][:2]
    test = [c for c in channels if c["verdict"] == "WAIT"][:2 - len(keep) if len(keep) < 2 else 1]
    half = lambda x: math.floor(x * 2) / 2
    plan, left = [("write down this week's numbers", 0.5)], hours - 0.5
    if left < 0.5:
        return [("write down this week's numbers", min(hours, 0.5))]
    share = half(left * (0.7 if keep and test else 1.0 if keep else 0.0))
    for i, c in enumerate(keep):
        h = half(share * (0.6 if len(keep) == 2 and i == 0 else 0.4 if len(keep) == 2 else 1))
        plan.append((c["channel"] + " (keep)", h))
        left -= h
    if len(keep) + len(test) < 2:
        test = test + [{"channel": "one new channel from references/channel-anchors.md", "new": True}]
    for i, c in enumerate(test):
        h = half(left / (len(test) - i))
        plan.append((c["channel"] + ("" if c.get("new") else " (test)"), h))
        left -= h
    return [(n, h) for n, h in plan if h > 0]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("log")
    ap.add_argument("--hours", type=above, required=True)
    ap.add_argument("--need", type=above, required=True)
    ap.add_argument("--hour-worth", type=above)
    ap.add_argument("--signup-worth", type=above)
    a = ap.parse_args(argv)
    if a.need >= 100 or a.need < 0.1:
        ap.error("--need is sign-ups in 100 visits. For 3 in 100 write 3, not 0.03")
    rows = load(a.log)
    got = judge(rows, a.need / 100)
    weeks = sorted({r["week"] for r in rows})
    print(f"{len(weeks)} week{'s' if len(weeks) > 1 else ''}, {weeks[0]} to {weeks[-1]}: {sum(r['hours'] for r in rows):g} hours, {sum(r['signups'] for r in rows):g} sign-ups\n")
    for c in got:
        cost = f"{c['hours'] / c['signups']:.1f} hours for one sign-up" if c["signups"] and c["hours"] else f"{c['hours']:g} hours, no sign-up" if not c["signups"] else "no hours written down"
        print(f"{c['verdict']}  {c['channel']}: {c['why']}. {cost[0].upper() + cost[1:]}.")
        if a.hour_worth and a.signup_worth:
            print(f"      Worth {c['signups'] * a.signup_worth:,.0f}, cost {c['hours'] * a.hour_worth + c['spend']:,.0f} with your time.")
    print(f"\nNEXT WEEK, {a.hours:g} hours")
    for name, h in fill(got, a.hours):
        print(f"  {h:g} h  {name}")
    if any(c["verdict"] == "SLOW" for c in got):
        print("\nSLOW is normal for your own articles in search. Keep them only as a choice, not as this month's plan.")
    print("\nThis reads visits and sign-ups. It does not know who paid: look at that once a month.")
    return 1 if any(c["verdict"] == "STOP" for c in got) else 0


if __name__ == "__main__":
    sys.exit(main())
