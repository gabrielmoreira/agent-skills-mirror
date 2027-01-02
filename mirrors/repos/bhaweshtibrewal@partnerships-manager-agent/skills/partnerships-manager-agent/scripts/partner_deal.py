#!/usr/bin/env python3
"""What does a partner deal leave you? Works out one referral, affiliate or reseller deal before you sign it.

  partner_deal.py --price 49 --margin 80% --churn 5% --commission 30% --months 12
  partner_deal.py --price 49 --margin 80% --churn 5% --discount 40%                      a reseller who bills the customer
  partner_deal.py --price 49 --margin 80% --churn 5% --bounty 100 --monthly-cost 49 --setup 400 --customers 10

  --price         what one customer pays a month, before tax
  --margin        what is left of it after hosting, payment fees and support
  --churn         share of customers who leave each month. Not known? Leave it out: you get the result for three rates
  --commission    share of each payment that goes to the partner, with --months (a number or "life")
  --discount      share the reseller keeps of the price, for as long as the customer stays
  --bounty        one payment for each new customer
  --monthly-cost  tracking tool or other fixed cost of the deal, each month
  --setup         your own time and money to start it, once
  --customers     customers you expect from this partner in the first year
  --horizon       months you count, 24 unless you say otherwise: money after that is a hope
  --own-cost      what a new customer costs you today without a partner

The first payment comes at the start of month 1, and the share of customers in --churn leaves before each next one.
Standard library only, no network. Exit codes: 0 the sum holds, 1 DO NOT SIGN, 2 the input cannot be worked out.
"""
import argparse
import re
import sys

GUESSES = (0.03, 0.06, 0.10)


class Stop(Exception):
    """The input cannot be worked out: exit 2 and one line that says why."""


def number(text, name="number"):
    """1,234.50 and 1.234,50 and $49 and 49 EUR."""
    s = re.sub(r"[^\d.,-]", "", str(text))
    if s.count(",") + s.count(".") and re.search(r"[.,]\d{1,2}$", s):
        whole, tail = re.split(r"[.,](?=\d{1,2}$)", s)
        s = re.sub(r"[.,]", "", whole) + "." + tail
    else:
        s = re.sub(r"[.,]", "", s)
    try:
        value = float(s)
    except ValueError:
        raise Stop(f"{name}: {text!r} is not a number") from None
    if value < 0:
        raise Stop(f"{name}: {text!r} is below zero")
    return value


def share(text, name):
    """30%, 30 and 0.3 are all 30%. 1 is refused, because it can mean 1% or 100%."""
    raw = str(text).strip()
    try:
        value = float(raw.replace("%", "").strip().replace(",", "."))
    except ValueError:
        raise Stop(f"{name}: {text!r} is not a share such as 30%") from None
    if "%" not in raw and value == 1:
        raise Stop(f"{name}: write 1% or 100%, not {text!r}")
    value = value / 100 if "%" in raw or value > 1 else value
    if not 0 <= value <= 1:
        raise Stop(f"{name}: {text!r} is not between 0% and 100%")
    return value


def deal(price, margin, churn, horizon, commission=0.0, months=0, discount=0.0, bounty=0.0):
    """Expected money for one customer, month by month: what stays, what the partner gets and when you are paid back."""
    alive, stays, partner, total, low, back = 1.0, 0.0, bounty, -bounty, -bounty, None
    for month in range(1, horizon + 1):
        out = price * discount + (price * commission if month <= months else 0)
        partner += alive * out
        stays += alive * price * margin
        total += alive * (price * margin - out)
        low = min(low, total)
        if back is None and total >= 0:
            back = month
        if total < 0:
            back = None
        alive *= 1 - churn
    return {"before": stays, "partner": partner, "net": stays - partner, "back": back, "low": low}


def ceiling(price, margin, churn, horizon, months, spare):
    """Highest commission that still leaves `spare` for one customer."""
    paid = sum(price * (1 - churn) ** m for m in range(min(months, horizon)))
    before = deal(price, margin, churn, horizon)["before"]
    return max(0.0, min(1.0, (before - spare) / paid)) if paid else 0.0


def money(v):
    return f"{'-' if v < 0 else ''}{abs(v):,.2f}"


def pct(v):
    return f"{v * 100:.1f}".rstrip("0").rstrip(".") + "%"


def judge(a, churn, out):
    """Print the sum for one churn rate. Returns True when it holds."""
    d = deal(a.price, a.margin, churn, a.horizon, a.commission, a.months, a.discount, a.bounty)
    fixed = a.setup + 12 * a.monthly_cost
    print(f"Customers leaving each month: {pct(churn)}. Still there after 12 months: {pct((1 - churn) ** 12)}", file=out)
    print(f"  one customer leaves you   {money(d['before'])} in {a.horizon} months before the partner", file=out)
    print(f"  the partner gets          {money(d['partner'])}" + (f" ({pct(d['partner'] / d['before'])} of it)" if d["before"] else ""), file=out)
    print(f"  you keep                  {money(d['net'])}", file=out)
    why = []
    if d["net"] <= 0:
        why.append("each customer costs you more than it brings")
    elif d["back"] is None:
        why.append(f"a customer has not paid back in {a.horizon} months")
    elif d["back"] > 1:
        print(f"  paid back in month        {d['back']}. A customer who leaves before that is a loss", file=out)
    if a.months > 12 and a.commission:
        print(f"  after month 12 the partner still gets {money(a.price * a.commission)} a month for each customer who is left", file=out)
    if a.commission:
        top = ceiling(a.price, a.margin, churn, a.horizon, a.months, 0)
        print(f"  you lose money above      {pct(top)} commission" if top < 1 else "  you lose money above      no rate in this time", file=out)
        if a.own_cost is not None:
            top = ceiling(a.price, a.margin, churn, a.horizon, a.months, max(0.0, d["before"] - a.own_cost))
            print(f"  dearer than your own way  above {pct(top)} commission (a customer costs you {money(a.own_cost)} today)", file=out)
    elif a.own_cost is not None:
        print(f"  a customer costs you      {money(d['partner'])} here, {money(a.own_cost)} your own way", file=out)
    need = None
    if fixed and d["net"] > 0:
        need = -(-fixed // d["net"])
        print(f"  first-year fixed cost     {money(fixed)}: covered by {need:.0f} customer(s) who stay as long as the others", file=out)
        if a.customers is not None and a.customers < need:
            why.append(f"you expect {a.customers:g} customer(s) and need {need:.0f} to cover the fixed cost")
    if a.customers is not None and d["net"] > 0:
        year = a.customers * d["net"] - fixed
        bad = deal(a.price, a.margin, min(1, churn * 2), a.horizon, a.commission, a.months, a.discount, a.bounty)["net"]
        half = a.customers / 2 * bad - fixed
        print(f"  {a.customers:g} customer(s)              {money(year)} for you. With half of them and twice as many leaving: {money(half)}", file=out)
        print(f"  stop point                fewer than {max(1, round(a.customers / 4))} paying customer(s) after 90 days: end it (a quarter of what you expect, a rule of thumb)", file=out)
        if half < 0 and not why:
            print("The sum holds only if it goes as you hope. Sign with the stop point in writing", file=out)
            return True
    print(("DO NOT SIGN: " + "; ".join(why)) if why else "The sum holds", file=out)
    return not why


def main(argv=None, out=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for name in ("--price", "--margin"):
        ap.add_argument(name, required=True)
    for name in ("--churn", "--commission", "--discount", "--bounty", "--customers", "--own-cost"):
        ap.add_argument(name)
    ap.add_argument("--months", default=None)
    ap.add_argument("--monthly-cost", default="0")
    ap.add_argument("--setup", default="0")
    ap.add_argument("--horizon", default="24")
    a = ap.parse_args(argv)
    out = out or sys.stdout
    try:
        a.price, a.margin = number(a.price, "--price"), share(a.margin, "--margin")
        if not a.price:
            raise Stop("--price is 0")
        if not a.margin:
            raise Stop("--margin is 0%, so nothing is left to share")
        if not (a.commission or a.discount or a.bounty):
            raise Stop("give --commission, --discount or --bounty")
        if a.commission and a.months is None:
            raise Stop('--commission needs --months: a number, or "life"')
        a.horizon = int(number(a.horizon, "--horizon"))
        if not 1 <= a.horizon <= 120:
            raise Stop("--horizon must be 1 to 120 months")
        a.months = 0 if not a.commission else 10 ** 6 if str(a.months).lower() in ("life", "forever", "lifetime") else int(number(a.months, "--months"))
        if a.commission and a.months < 1:
            raise Stop("--months must be 1 or more")
        a.commission = share(a.commission, "--commission") if a.commission else 0.0
        a.discount = share(a.discount, "--discount") if a.discount else 0.0
        a.bounty = number(a.bounty, "--bounty") if a.bounty else 0.0
        a.customers = number(a.customers, "--customers") if a.customers else None
        a.own_cost = number(a.own_cost, "--own-cost") if a.own_cost else None
        a.monthly_cost, a.setup = number(a.monthly_cost, "--monthly-cost"), number(a.setup, "--setup")
        rates = [share(a.churn, "--churn")] if a.churn else GUESSES
        if a.churn and rates[0] == 1:
            raise Stop("--churn 100% means nobody pays twice: use --bounty and a price for one sale")
    except Stop as e:
        print(f"partner_deal: {e}", file=sys.stderr)
        return 2
    if not a.churn:
        print("You gave no --churn. Three rates, none of them yours: count your own before you sign.", file=out)
    good = [judge(a, r, out) for r in rates]
    return 0 if all(good) else 1


if __name__ == "__main__":
    sys.exit(main())
