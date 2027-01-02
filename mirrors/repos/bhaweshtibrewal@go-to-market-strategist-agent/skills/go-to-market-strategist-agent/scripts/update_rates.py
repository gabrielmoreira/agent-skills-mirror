#!/usr/bin/env python3
"""Put your own counts into the rates, see how the forecast moves and which step loses people. No network.

usage: update_rates.py counts.csv --price 29 --per month --hours 5 [--buyer business] [--out my-channels.csv]
       counts.csv has the columns channel, tried, answered, talked, bought. The other flags are those of first_customers.py

The rates in channels.csv are the maker's rules of thumb. Each low to high range is read as "8 times in 10 it is in here".
Your counts pull the range: a few move it a little, a hundred move it nearly all the way. That is Bayes' rule, no more.
It does not know if your tries were alike. New words, a new price or other people start a new count.
--out writes a copy of channels.csv with your ranges, never over a file that exists. Exit 0: done. Exit 2: an input is wrong.
"""
import argparse
import csv
import importlib.util
import math
import pathlib
import random
import re
import sys

spec = importlib.util.spec_from_file_location("first_customers", pathlib.Path(__file__).resolve().with_name("first_customers.py"))
fc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fc)
TALKS = 10  # talks before "nobody bought" says something about the price. A rule of thumb


def stop(message):
    print(f"update_rates: {message}", file=sys.stderr)
    raise SystemExit(2)


def whole(text, what):
    if not re.fullmatch(r"\d+|\d{1,3}(,\d{3})+", text.strip()):
        stop(f"{what}: \"{text}\" is not a whole number")
    return int(text.replace(",", ""))


def read_counts(path, known):
    try:
        with open(path, newline="", encoding="utf-8-sig") as fh:
            rows = [{(k or "").strip().lower(): (v or "").strip() if isinstance(v, str) else v for k, v in r.items()} for r in csv.DictReader(fh)]
    except (OSError, UnicodeDecodeError, csv.Error) as e:
        stop(f"cannot read {path} ({e.__class__.__name__})")
    if not rows:
        stop(f"{path} has no counts in it")
    gone = [c for c in ("channel", "tried", "answered", "talked", "bought") if c not in rows[0]]
    if gone:
        stop(f"{path} has no column named {', '.join(gone)}")
    out = {}
    for n, r in enumerate(rows, 2):
        name = next((k for k in known if k.lower() == r["channel"].lower()), None)
        if name is None:
            stop(f"row {n}: \"{r['channel']}\" is not in the channel list. Known: " + "; ".join(known))
        c = [whole(r[k], f"row {n}, {k}") for k in ("tried", "answered", "talked", "bought")]
        out[name] = [a + b for a, b in zip(out.get(name, [0] * 4), c)]
    return out


def blend(low, high, tried, hits):
    """The range (in 100 tries) after your counts: the 10th and the 90th of 100 possible rates."""
    if not tried:
        return low, high
    m, sd = (low + high) / 200, max(high - low, 0.02 * high, 0.01) / 256
    if high <= 100 and hits <= tried and m < 1:
        size = max(m * (1 - m) / sd ** 2 - 1, 1)
        a, b = m * size + hits, (1 - m) * size + tried - hits
        draw = lambda r: r.betavariate(a, b)
    else:  # more than one sign for a try, such as sign-ups on a launch day
        k, rate = (m / sd) ** 2 + hits, m / sd ** 2 + tried
        draw = lambda r: r.gammavariate(k, 1 / rate)
    r = random.Random(1)  # the same counts always give the same answer
    seen = sorted(draw(r) for _ in range(20001))
    return round(100 * seen[2000], 2), round(100 * seen[18000], 2)


def luck(tried, hits, rate):
    """The chance of this few hits, or fewer, if the rate (in 100) were true."""
    p = min(rate / 100, 0.999999)
    if p <= 0 or hits >= tried:
        return 1.0
    ways = lambda k: math.lgamma(tried + 1) - math.lgamma(k + 1) - math.lgamma(tried - k + 1)  # as a logarithm: the number itself is too large
    return min(1.0, sum(math.exp(ways(k) + k * math.log(p) + (tried - k) * math.log(1 - p)) for k in range(hits + 1)))


def verdict(row, c):
    """The first step that loses more than luck explains."""
    tried, answered, talked, bought = c
    if not tried:
        return "nothing tried yet"
    if row["signs_low"] <= 100 and luck(tried, answered, row["signs_low"]) < 0.1:
        return f"THE MESSAGE. {answered} of {tried} gave {row['sign']}, the low end of the range is {row['signs_low']:.0f} in 100. Change the first line or the people, not the price"
    if answered >= 5 and talked * 3 < answered:
        return f"THE STEP TO A TALK. {answered} answered and {talked} talked. Ask one question that is easier to say yes to, with two times to pick from"
    if talked >= TALKS and not bought:
        return f"THE PRICE OR THE PRODUCT. {talked} talks and nobody bought. Read what they said at the price, three times the same words is the answer"
    if bought and luck(tried, bought, row["yes_low"]) >= 0.1:
        return f"no step stands out. {bought} bought from {tried}, inside the range"
    if row["yes_low"] <= 0 or luck(tried, bought, row["yes_low"]) >= 0.1:
        more = max(0, math.ceil(math.log(0.1) / math.log(1 - min(row["yes_low"], 99) / 100)) - tried) if row["yes_low"] > 0 and not bought else 0
        return f"TOO EARLY for a no. {bought} bought from {tried} can be luck" + (f"; after {more} more without a buyer it is not" if more else "") + (f". {talked} talk{'s are' if talked != 1 else ' is'} under {TALKS}, so it is not the price yet" if talked else "")
    return f"THE CHANNEL. {bought} bought from {tried}, under the low end of the range. Give the hours to the next one"


def first(rows, a):
    year = a.price * (12 if a.per == "month" else 1)
    worth = a.price * (a.stay if a.per == "month" else 1) * a.margin / 100
    fits, _, total = fc.plan(rows, year, worth, a.hours, a.buyer, a.cash, a.days)
    return {f["channel"]: f for f in fits}, [f["channel"] for f in fits]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("counts")
    ap.add_argument("--price", type=fc.above, required=True)
    ap.add_argument("--per", choices=["month", "year", "once"], required=True)
    ap.add_argument("--hours", type=fc.above, required=True)
    ap.add_argument("--buyer", choices=["business", "local", "any"], default="any")
    ap.add_argument("--cash", type=fc.num, default=0.0)
    ap.add_argument("--days", type=fc.above, default=30.0)
    ap.add_argument("--margin", type=fc.above, default=80.0)
    ap.add_argument("--stay", type=fc.above, default=6.0)
    ap.add_argument("--channels", default=str(fc.TABLE))
    ap.add_argument("--out")
    a = ap.parse_args(argv)
    if a.out and pathlib.Path(a.out).exists():
        stop(f"{a.out} exists. Name a new file")
    old = fc.load(a.channels)
    counts = read_counts(a.counts, [r["channel"] for r in old])
    new = []
    for r in old:
        r2 = dict(r)
        if r["channel"] in counts:
            tried, answered, talked, bought = c = counts[r["channel"]]
            if bought > tried and r["yes_high"] <= 100 or talked > answered and r["signs_high"] <= 100:
                stop(f"{r['channel']}: more people at a later step than before it. Check the counts")
            r2["signs_low"], r2["signs_high"] = blend(r["signs_low"], r["signs_high"], tried, answered)
            r2["yes_low"], r2["yes_high"] = blend(r["yes_low"], r["yes_high"], tried, bought)
            print(f"{r['channel']}: {tried} tried, {answered} answered, {talked} talked, {bought} bought")
            for what, lo, hi in ((r["sign"], "signs_low", "signs_high"), ("customers", "yes_low", "yes_high")):
                print(f"  {what} in 100: {r[lo]:g} to {r[hi]:g} was the guess, {r2[lo]:.1f} to {r2[hi]:.1f} with your counts")
            print(f"  loses most at: {verdict(r, c)}\n")
        new.append(r2)
    before, order1 = first(old, a)
    after, order2 = first(new, a)
    print(f"Customers in {a.days:.0f} days if the channel gets all your hours:")
    for name in order2:
        if name in counts:
            b, f = before[name], after[name]
            print(f"  {name}: {b['low']:.1f} to {b['high']:.1f} before, {f['low']:.1f} to {f['high']:.1f} now")
    for name in counts:
        if name not in after:
            print(f"  {name}: left out at this price and these hours. first_customers.py says why")
    if order2:
        print(f"First in the list: {order2[0]}" + (f" (it was {order1[0]})" if order1 and order1[0] != order2[0] else ", as before"))
    if a.out:
        with open(a.channels, newline="", encoding="utf-8-sig") as fh:
            head = csv.DictReader(fh).fieldnames
        with open(a.out, "x", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, head, extrasaction="ignore", lineterminator="\n")
            w.writeheader()
            w.writerows([{k: f"{v:g}" if isinstance(v, float) else v for k, v in r.items()} for r in new])
        print(f"Wrote {a.out}. Next forecast: first_customers.py ... --channels {a.out}. Start the next count at zero, these are in it")
    return 0


if __name__ == "__main__":
    sys.exit(main())
