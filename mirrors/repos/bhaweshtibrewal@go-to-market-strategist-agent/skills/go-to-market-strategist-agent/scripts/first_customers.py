#!/usr/bin/env python3
"""Turn hours a week and a price into customers by day 30, per channel. Standard library only, no network.

usage: first_customers.py --price 29 --per month --hours 5 [--buyer business] [--cash 0] [--days 30] [--margin 80]
                          [--stay 8] [--channels channels.csv]

--price    what a customer pays, and --per month, year or once
--hours    your hours a week for finding customers
--buyer    business, local or any (people at home, developers: any)
--cash     money you can lose in these days
--margin   what is left of the price in 100, after your own cost (default 80)
--stay     months a customer stays, for a monthly price (default 6, a guess until you know)
--channels your own copy of channels.csv. The rates in the file are rules of thumb, not measured data.
           After two weeks update_rates.py puts your own counts in.
Exit code: 0 at least one channel fits, 1 none fits, 2 a number is missing or wrong.
"""
import argparse
import csv
import math
import pathlib
import re
import sys

TABLE = pathlib.Path(__file__).resolve().parent.parent / "references" / "channels.csv"
NUMERIC = ["setup_hours", "minutes_each", "most", "signs_low", "signs_high", "yes_low", "yes_high", "first_sign_days", "cash", "year_price_from"]


def num(text):
    t = re.sub(r"[\s$€£₹%]", "", str(text))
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
            rows = list(csv.DictReader(fh))
    except (OSError, UnicodeDecodeError) as e:
        raise SystemExit(f"first_customers: cannot read {path}: {e}")
    if not rows:
        raise SystemExit(f"first_customers: {path} has no channels in it")
    gone = [c for c in ["channel", "buyer", "one", "action", "sign", "fails_when"] + NUMERIC if c not in rows[0]]
    if gone:
        raise SystemExit(f"first_customers: {path} has no column named " + ", ".join(gone))
    for n, r in enumerate(rows, 2):
        for c in NUMERIC:
            try:
                r[c] = num(r[c] or "")
            except argparse.ArgumentTypeError as e:
                raise SystemExit(f"first_customers: row {n}, column {c}: {e}")
        if r["yes_low"] > r["yes_high"] or r["signs_low"] > r["signs_high"] or not r["minutes_each"]:
            raise SystemExit(f"first_customers: row {n}: a low rate is above its high rate, or minutes_each is 0")
    return rows


def fit(r, hours, cash):
    """How many times the channel's action fits, and the hours it takes."""
    left = hours - r["setup_hours"]
    n = min(math.floor(left * 60 / r["minutes_each"]), int(r["most"])) if left > 0 else 0
    if r["cash"]:
        n = min(n, math.floor(cash / r["cash"]))
    return n, r["setup_hours"] + n * r["minutes_each"] / 60


def plan(rows, year, first, hours, buyer="any", cash=0.0, days=30.0):
    """(fits, out). `year` is a year's price, `first` is what a customer leaves you in all."""
    total, fits, out = hours * days / 7, [], []
    for r in rows:
        n, used = fit(r, total, cash)
        low, high = n * r["yes_low"] / 100, n * r["yes_high"] / 100
        why = None
        if r["buyer"] != "any" and buyer != r["buyer"] and not (buyer == "local" and r["buyer"] == "business"):
            why = f"made for {r['buyer']} buyers"
        elif year < r["year_price_from"]:
            why = f"a customer brings {year:,.0f} a year, it needs about {r['year_price_from']:,.0f}"
        elif r["first_sign_days"] >= days:
            why = f"the first sign comes after about {r['first_sign_days']:.0f} days"
        elif r["cash"] > cash:
            why = f"one {r['one']} costs about {r['cash']:,.0f}"
        elif n < 1:
            why = f"your {total:.0f} hours are too few for one"
        if why:
            out.append((r["channel"], why))
            continue
        spend = n * r["cash"]
        fits.append({**r, "n": n, "low": low, "high": high, "hours": used,
                     "hourly": ((low + high) / 2 * first - spend) / used,
                     "stop": math.ceil(300 / r["signs_low"]) if r["signs_low"] else None})
    fits.sort(key=lambda f: (-((f["low"] * f["high"]) ** 0.5) / f["hours"], -f["hourly"]))  # surest customers per hour first
    return fits, out, total


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--price", type=above, required=True)
    ap.add_argument("--per", choices=["month", "year", "once"], required=True)
    ap.add_argument("--hours", type=above, required=True)
    ap.add_argument("--buyer", choices=["business", "local", "any"], default="any")
    ap.add_argument("--cash", type=num, default=0.0)
    ap.add_argument("--days", type=above, default=30.0)
    ap.add_argument("--margin", type=above, default=80.0)
    ap.add_argument("--stay", type=above, default=6.0)
    ap.add_argument("--channels", default=str(TABLE))
    a = ap.parse_args(argv)
    if a.margin > 100:
        ap.error("--margin is more than 100 in 100")
    if a.hours > 100:
        ap.error("--hours is a week, not a month")
    year = a.price * (12 if a.per == "month" else 1)
    first = a.price * (a.stay if a.per == "month" else 1) * a.margin / 100
    fits, out, total = plan(load(a.channels), year, first, a.hours, a.buyer, a.cash, a.days)
    print(f"{total:.0f} hours by day {a.days:.0f}. One customer leaves you about {first:,.0f} in all.\n")
    for i, f in enumerate(fits, 1):
        print(f"{i}. {f['channel']}: {f['n']} {f['one'] if f['n'] == 1 else f['action']} in {f['hours']:.0f} hours. Customers: {f['low']:.1f} to {f['high']:.1f}. "
              f"About {f['hourly']:,.0f} for an hour of yours.")
        if f["stop"] and 1 < f["stop"] <= f["n"]:
            print(f"   Stop after {f['stop']} {f['action']} without {f['sign']}.")
        elif f["n"] == 1:
            print(f"   One {f['one']} is not a test. Judge it on what people say, not on the count.")
        elif f["stop"]:
            print(f"   No honest stop line in this time: it needs {max(f['stop'], 2)} {f['action']}. Judge it on what people say.")
        print(f"   Not for you if {f['fails_when']}.")
    if not fits:
        print("No channel fits. More hours, a higher price or more days changes that.")
    if fits:
        one = fits[0]
        n1, used = fit(one, max(total * 0.6, one["setup_hours"] + one["minutes_each"] / 60), a.cash)
        picks = [(one, n1, used)]
        for f in fits[1:]:  # the next channel that still fits in the hours that are left
            n2, u2 = fit(f, total - used, a.cash - n1 * one["cash"])
            if n2:
                picks.append((f, n2, u2))
                break
        else:
            picks = [(one, *fit(one, total, a.cash))]
        print("\nSTART WITH: " + " and ".join(f"{f['channel']} ({n} {f['one'] if n == 1 else f['action']}, {u:.0f} hours)" for f, n, u in picks))
        lo, hi = (sum(n * f[k] / 100 for f, n, _ in picks) for k in ("yes_low", "yes_high"))
        print(f"Customers by day {a.days:.0f}: {lo:.1f} to {hi:.1f}. Chance of none at all: {math.exp(-hi):.0%} to {math.exp(-lo):.0%}, if the rates hold.")
    if out:
        print("\nLeft out:")
        for name, why in out:
            print(f"- {name}: {why}")
    print("\nThe rates are rules of thumb. Count your own for two weeks (tried, answered, talked, bought), then run update_rates.py.")
    return 0 if fits else 1


if __name__ == "__main__":
    sys.exit(main())
