#!/usr/bin/env python3
"""Work out if an ad budget can pay, how many ads it can judge and when to stop. Standard library only, no network.

usage: budget_fit.py --budget 500 --cpc 2.10-6.40 --profit 300 --close 20 [--rate 4] [--things 6] [--months 1]

--budget   money a month for ads
--cpc      cost of one click: one number or a range. Google's Keyword Planner shows the range as
           "Top of page bid (low range)" and "(high range)"
--profit   what one new customer leaves you after your own costs, before ads
--close    how many leads in 100 become customers. For a sale straight on the page write 100
--rate     how many visitors in 100 become a lead on your page, if you know it
--things   how many ads, keyword groups or topics you want to compare
--months   how long you can keep paying (default 1)
All amounts are in one currency. Exit code: 0 the sums were done, 2 a number is missing or wrong.
"""
import argparse
import math
import re
import sys

DAYS = 30.4  # Google's own month: https://support.google.com/google-ads/answer/10486637
NO_LEAD = 3  # after 3 leads' worth of money with none, chance alone explains it 1 time in 20 (e^-3 = 5%)


def num(text):
    t = re.sub(r"[\s$€£₹%]", "", str(text))
    if not re.fullmatch(r"\d+(\.\d+)?|\d{1,3}(,\d{2,3})*(\.\d+)?", t) or float(t.replace(",", "")) <= 0:
        raise argparse.ArgumentTypeError(f"\"{text}\" is not a number above 0. Write it like 1,234.50")
    return float(t.replace(",", ""))


def span(text):
    parts = [num(p) for p in re.split(r"\s*(?:-|to)\s*", str(text).strip())]
    if len(parts) > 2:
        raise argparse.ArgumentTypeError(f"\"{text}\" is not one number or a range like 2.10-6.40")
    return min(parts), max(parts)


def percent(text):
    v = num(text)
    if v > 100:
        raise argparse.ArgumentTypeError(f"\"{text}\" is more than 100 in 100")
    if v < 0.1:
        raise argparse.ArgumentTypeError(f"\"{text}\" means {text} in 100. For 4 in 100 write 4, not 0.04")
    return v / 100


def stop_count(expected, chance=0.10):
    """The most leads that would still be bad luck less than `chance` of the time when `expected` were due. -1: none."""
    total, term, k = 0.0, math.exp(-expected), 0
    while total + term <= chance:
        total += term
        k += 1
        term *= expected / k
    return k - 1


def m(x):
    return f"{x:,.0f}" if x >= 100 or abs(x - round(x)) < 0.005 else f"{x:,.2f}"


def work(budget, cpc, profit, close, rate=None, things=None, months=1.0):
    worth = profit * close
    out = [f"A month: {m(budget)}. Set {m(budget / DAYS)} a day. Google may spend up to {m(2 * budget / DAYS)} on one day and evens it out.",
           f"The most a lead may cost you: {m(worth)} (a customer leaves {m(profit)}, {close:.0%} of leads buy).", ""]
    ends = [("cheap click", cpc[0])] + ([("dear click", cpc[1])] if cpc[1] > cpc[0] else [])
    if len(ends) == 1:
        ends = [("your click", cpc[0])]
    table = [[""] + [f"{n} {m(c)}" for n, c in ends],
             ["Clicks a month"] + [f"{int(budget // c)}" for _, c in ends],
             ["To break even, visitors who must become a lead"] + [f"{c / worth:.1%}" for _, c in ends]]
    if rate:
        table += [[f"Leads a month at {rate:.1%}"] + [f"{budget / c * rate:.1f}" for _, c in ends],
                  ["Cost of one lead"] + [m(c / rate) for _, c in ends],
                  ["Customers a month"] + [f"{budget / c * rate * close:.1f}" for _, c in ends],
                  ["Left after ads, a month"] + [f"{budget / c * rate * worth - budget:+,.0f}" for _, c in ends]]
    wide = [max(len(r[i]) for r in table) for i in range(len(table[0]))]
    out += ["  ".join([r[0].ljust(wide[0])] + [x.rjust(w) for x, w in zip(r[1:], wide[1:])]) for r in table]
    out.append("")
    need = [c / worth for _, c in ends]
    if min(need) > 1:
        out.append("VERDICT: DO NOT START. One click costs more than a lead may cost. Sell something dearer or use another channel.")
    elif rate is None:
        out.append(f"VERDICT: OPEN. It pays only if {min(need):.1%}" + (f" to {max(need):.1%}" if len(need) > 1 else "") +
                   " of visitors become a lead. Send 100 visitors from free channels first, then give the real figure as --rate.")
    elif rate < min(need):
        out.append(f"VERDICT: DO NOT START. The page turns {rate:.1%} into leads and needs {min(need):.1%} even at the cheap click.")
    elif rate < max(need):
        out.append(f"VERDICT: ONLY WITH A CAP. It pays below {m(rate * worth)} a click. Set that as the maximum bid.")
    else:
        out.append("VERDICT: WORTH A TEST. It pays at " + ("both ends of the range." if len(ends) > 1 else "this price, if your figures hold."))
    stop = NO_LEAD * worth
    total = budget * months
    out += ["", f"STOP at {m(stop)} spent with no lead at all. If leads really came at {m(worth)}, that would happen 1 time in 20."]
    if total < stop:
        out.append(f"Your money ends first: {m(total)} is too little to judge even one ad. You need {m(stop)}, or {math.ceil(stop / budget)} months.")
    rows = [k for k in (5, 8, 12, 20) if k * worth <= max(total, 5 * worth)]
    out += [f"  after {m(k * worth)}: {k} leads were due, stop at {stop_count(k)} or fewer" for k in rows]
    fit = int(total // stop)
    out += ["", f"THINGS YOU CAN TEST: {fit}. Each ad or keyword group needs {m(stop)} before it can be judged."]
    if things and things > fit:
        out.append(f"{things:g} things need {m(things * stop)}. " + (f"Keep the best {fit}." if fit else "Start with one and more money, or do not start."))
    if rate:
        n = math.ceil(16 * (1.5 * rate) * (1 - min(1.5 * rate, 1)) / rate ** 2) if rate < 0.5 else None
        if n:
            out.append(f"To see that one page is twice as good as another ({rate:.1%} against {2 * rate:.1%}) takes about {n} clicks each, "
                       f"{m(2 * n * cpc[0])} or more. " + ("Within your money." if 2 * n * cpc[0] <= total else "Not within your money: change the page on judgement."))
    return "\n".join(out)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--budget", type=num, required=True)
    ap.add_argument("--cpc", type=span, required=True)
    ap.add_argument("--profit", type=num, required=True)
    ap.add_argument("--close", type=percent, required=True)
    ap.add_argument("--rate", type=percent)
    ap.add_argument("--things", type=num)
    ap.add_argument("--months", type=num, default=1.0)
    a = ap.parse_args(argv)
    print(work(a.budget, a.cpc, a.profit, a.close, a.rate, a.things, a.months))
    print("\nThese are sums on your figures, not a forecast. Put in the real click price and lead rate after the first week.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
