#!/usr/bin/env python3
"""What do your SAFEs and notes cost you when a priced round comes? Python standard library only.

It reads your cap table and your SAFEs and notes from one CSV, adds a priced round and prints each holder's share before and after, at
up to three valuations. It writes nothing. No network. Not legal, tax or investment advice.

    python3 dilution.py captable.csv --raise 3000000 --pre 9000000,12000000,18000000 --pool 10

Columns: kind, name, amount, cap, discount, cap_type, rate, months
  kind      shares (founders and others), options (granted and promised), pool (free options), safe or note
  amount    number of shares for the first three, money for safe and note
  cap       valuation cap, empty for none
  discount  percent, 20 or 20% (0.2 is refused, because it could be 0.2 percent)
  cap_type  post (standard SAFE since 2018) or pre. Needed when there is a cap
  rate, months   yearly interest in percent and months until the round, for a note. Simple interest

How it counts, after the SAFE user guide of Y Combinator (https://www.ycombinator.com/documents, read 31 Dec 2026):
  - A post-money cap covers all shares, options, the pool and every SAFE and note that converts. The pool added in the round is not in it.
    A pre-money cap covers shares, options and the larger pool, but not the papers that convert (the older SAFE). Notes often differ
  - Each holder gets the cheapest of the cap price, the discount price and the price of the round.
  - The valuation before the money includes the converted SAFEs and notes and the larger pool. A term sheet can say otherwise.
It does NOT see: pro rata rights, side letters, most-favoured clauses, liquidation preferences, tax. Your documents win over this script.
Exit code: 0 done, 1 done with a warning, 2 nothing was calculated.
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

KINDS = {"shares": "shares", "share": "shares", "common": "shares", "founder": "shares", "options": "options", "option": "options", "promised": "options", "pool": "pool",
         "safe": "safe", "note": "note", "convertible": "note", "convertible note": "note"}


class Stop(Exception):
    """Nothing was calculated. The message says what to fix."""


def number(text: str, what: str) -> float | None:
    """1,234.50 and $500,000 and 500000 EUR and 1.5m and 20%. Empty is None. Anything else stops the run."""
    t = text.strip().lower()
    if not t:
        return None
    m = re.fullmatch(r"(?:[$€£₹]|usd|eur|gbp|inr)?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(k|m|million)?\s*(?:%|[$€£₹]|usd|eur|gbp|inr)?", t)
    if not m:
        raise Stop(f'{what} is "{text}", which is not a number like 500000 or 1,234.50.')
    return float(m[1].replace(",", "")) * {"k": 1e3, "m": 1e6, "million": 1e6}.get(m[2], 1)


def percent(text: str, what: str, top: float = 100) -> float:
    v = number(text, what)
    if v is None:
        return 0.0
    if 0 < v < 1:
        raise Stop(f"{what} is {text.strip()}. Write 20 for 20 percent.")
    if v >= top:
        raise Stop(f"{what} is {text.strip()}. It has to be under {top:g} percent.")
    return v / 100


def read(path: str) -> list[dict]:
    p = Path(path)
    if not p.is_file():
        raise Stop(f"file not found: {path}")
    raw = p.read_bytes()
    try:
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except UnicodeDecodeError:
        raise Stop("the file is not UTF-8 text. Save it again as CSV UTF-8.") from None
    if not text.strip():
        raise Stop("the file is empty.")
    first = text.lstrip("\r\n").splitlines()[0]
    r = csv.reader(text.splitlines(keepends=True), delimiter=max(",;\t", key=first.count))
    head, out = None, []
    for row in r:
        if not any(c.strip() for c in row):
            continue
        if head is None:
            head = [c.strip().lower().replace(" ", "_") for c in row]
            if miss := [c for c in ("kind", "name", "amount") if c not in head]:
                raise Stop(f"column {', '.join(miss)} is missing. The file has: {', '.join(head)}")
            continue
        d = {h: c.strip() for h, c in zip(head, row)}
        at = f"line {r.line_num}, {d.get('name') or 'no name'}"
        kind = KINDS.get(d.get("kind", "").lower())
        if not kind:
            raise Stop(f'{at}: kind is "{d.get("kind", "")}". It takes shares, options, pool, safe or note.')
        amount = number(d.get("amount", ""), f"{at}: amount")
        if not amount:
            raise Stop(f"{at}: amount is missing or 0.")
        i = {"kind": kind, "name": d.get("name") or kind, "amount": amount, "cap": None, "disc": 0.0, "type": ""}
        if kind in ("safe", "note"):
            i["cap"] = number(d.get("cap", ""), f"{at}: cap") or None
            i["disc"] = percent(d.get("discount", ""), f"{at}: discount")
            i["type"] = d.get("cap_type", "").lower().replace("-money", "")
            if i["cap"] and i["type"] not in ("post", "pre"):
                raise Stop(f'{at}: cap_type is "{d.get("cap_type", "")}". Look at the first page of the document: it says post-money or it is an older one (pre).')
            if kind == "note":
                i["amount"] *= 1 + percent(d.get("rate", ""), f"{at}: rate") * (number(d.get("months", ""), f"{at}: months") or 0) / 12
        out.append(i)
    if not any(i["kind"] == "shares" for i in out):
        raise Stop("no row with kind shares. Without the founders' shares there is nothing to dilute.")
    return out


def round_at(rows: list[dict], pre: float, new: float, pool: float) -> dict:
    """Shares after the round. Prices depend on each other, so it goes round until nothing moves."""
    base = sum(i["amount"] for i in rows if i["kind"] in ("shares", "options", "pool"))
    free = sum(i["amount"] for i in rows if i["kind"] == "pool")
    paper = [i for i in rows if i["kind"] in ("safe", "note")]
    got, extra, price = [0.0] * len(paper), 0.0, pre / base
    for _ in range(20000):
        company = base + sum(got)
        now, how = [], []
        for i in paper:
            options = [(price, "round price")]
            if i["disc"]:
                options.append((price * (1 - i["disc"]), "discount"))
            if i["cap"]:
                options.append((i["cap"] / (company if i["type"] == "post" else base + extra), "cap"))
            best = min(options)
            now.append(i["amount"] / best[0])
            how.append(best[1])
        company = base + sum(now)
        total = company + extra + new / price
        more = max(0.0, pool * total - free) if pool else 0.0
        next_price = pre / (company + more)
        moved = abs(next_price / price - 1) + sum(abs(a - b) for a, b in zip(now, got)) / company + abs(more - extra) / company
        got, extra, price = now, more, next_price
        if not (price > 0 and company < base * 1e4):
            break
        if moved < 1e-13:
            return {"price": price, "got": got, "how": how, "extra": extra, "new": new / price, "total": base + sum(got) + extra + new / price}
    raise Stop(f"at {pre:,.0f} before the money the SAFEs and notes take the whole company. There is no price that works.")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("captable")
    ap.add_argument("--raise", dest="new", required=True, help="new money in the round")
    ap.add_argument("--pre", required=True, help="up to three valuations before the money: 9m,12m,18m or 9000000,12000000")
    ap.add_argument("--pool", default="", help="free options after the round, in percent of all shares")
    a = ap.parse_args(argv)
    try:
        rows = read(a.captable)
        new, pool = number(a.new, "--raise"), percent(a.pool, "--pool", 60)
        pres = [number(p, "--pre") for p in a.pre.split(",") if p.strip()]
        if not new or not pres or not all(pres):
            raise Stop("--raise and --pre must be above 0.")
        if min(pres) < 1000 or len(pres) > 3:
            raise Stop("--pre takes one to three numbers, without thousands commas: 9000000,12000000 or 9m,12m.")
        rounds = [round_at(rows, p, new, pool) for p in pres]
    except Stop as e:
        print(f"NOTHING CALCULATED: {e}")
        return 2
    base = sum(i["amount"] for i in rows if i["kind"] in ("shares", "options", "pool"))
    print(f"Raise {new:,.0f}. Free options after the round: {pool * 100:g}%." if pool else f"Raise {new:,.0f}. No new options.")
    print(f"\n{'':<26}{'today':>8}" + "".join(f"{f'at {p:,.0f}':>15}" for p in pres))
    paper = [i for i in rows if i["kind"] in ("safe", "note")]
    for i in rows:
        if i["kind"] in ("shares", "options"):
            print(f"{i['name'][:25]:<26}{i['amount'] / base:>8.1%}" + "".join(f"{i['amount'] / r['total']:>15.1%}" for r in rounds))
    for k, i in enumerate(paper):
        print(f"{i['name'][:25]:<26}{'-':>8}" + "".join(f"{r['got'][k] / r['total']:>15.1%}" for r in rounds))
    free = sum(i["amount"] for i in rows if i["kind"] == "pool")
    if free or pool:
        print(f"{'Free options':<26}{free / base:>8.1%}" + "".join(f"{(free + r['extra']) / r['total']:>15.1%}" for r in rounds))
    print(f"{'New money':<26}{'-':>8}" + "".join(f"{r['new'] / r['total']:>15.1%}" for r in rounds))
    print(f"{'Price per share':<26}{'':>8}" + "".join(f"{r['price']:>15.4f}" for r in rounds))
    warn = False
    if paper:
        print("\nWHAT EACH PAPER COSTS")
        for k, i in enumerate(paper):
            ways = [f"{i['amount'] / (r['got'][k] * r['price']) - 1:+.0%} ({r['how'][k]})".replace("+0%", "0%").replace("-0%", "0%") for r in rounds]
            print(f"  {i['name'][:24]:<24} pays against the round price: " + ", ".join(ways))
        last = rounds[-1]
        have = sum(i["amount"] for i in rows if i["kind"] == "shares") / last["total"]
        plain = [dict(i, cap=None, disc=0.0) for i in rows]
        other = round_at(plain, pres[-1], new, pool)
        want = sum(i["amount"] for i in rows if i["kind"] == "shares") / other["total"]
        print(f"  At {pres[-1]:,.0f} the caps and discounts cost the holders of shares {100 * (want - have):.1f} points, worth {(want - have) * last['total'] * last['price']:,.0f} at the price of that round.")
        posts = [i for i in paper if i["cap"] and i["type"] == "post"]
        sold = sum(i["amount"] / i["cap"] for i in posts)
        if posts:
            print(f"  Sold already by post-money caps, before any round: at least {sold:.1%}.")
        if sold > 0.25:
            warn = True
            print("  WARNING: over a quarter of the company is sold before the first priced round. This line is a rule of thumb.")
    print("\nThis counts shares. Your documents and your lawyer decide.")
    return 1 if warn else 0


if __name__ == "__main__":
    sys.exit(main())
