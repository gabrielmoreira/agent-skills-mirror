#!/usr/bin/env python3
"""Pick the first places (eight at most, two launches at most) to list a product and say which doors are still closed. Standard library only, no network.

usage: pick_places.py --product web-app [--tools "slack chrome"] [--stage live] [--users 4] [--months 2] [--cash 0]
                      [--top 8] [--places places.csv]

--product  one or more of: web-app extension plugin cli library mcp mobile template self-hosted open-source dev-tool service
--tools    tools your buyer has open all day and your product works inside
--stage    live (a stranger can use it today) or waitlist
--users    companies or people outside your own who use it now
--months   months since the first release
--cash     US dollars you can spend on listings in all
Every rule comes from the place's own page, with the day it was read in places.csv. Rules change: open the page first.
Exit code: 0 places found, 1 none open for you, 2 an input is wrong.
"""
import argparse
import csv
import pathlib
import re
import sys

PLACES = pathlib.Path(__file__).resolve().parent.parent / "references" / "places.csv"
GROUPS = ["inside a tool", "registry", "launch", "directory", "reviews"]
WHY = {"inside a tool": "your buyer already has {t} open", "registry": "people who use this kind of product search here",
       "launch": "one day of visitors, once", "directory": "slow, steady visits from comparisons", "reviews": "proof for people who already know your name"}
MAX_LAUNCH = 2  # rule of thumb: a launch takes a day of answering. A third one waits, even when the list stays short
RUNS_IN = {"mcp": ["claude", "chatgpt"]}  # an MCP server only works inside these, so their stores count without --tools
COLS = ["place", "group", "inside", "fits", "cash_first", "cost", "needs", "waitlist", "min_users", "min_months", "days_to_live", "source", "read_on"]


def number(text):
    if not re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?|\d+(\.\d+)?", str(text).strip().lstrip("$")):
        raise argparse.ArgumentTypeError(f"\"{text}\" is not a number. Write it like 1,234.50")
    return float(str(text).strip().lstrip("$").replace(",", ""))


def load(path):
    try:
        with open(path, newline="", encoding="utf-8-sig") as fh:
            rows = [{k: (v or "").strip() for k, v in r.items() if k} for r in csv.DictReader(fh)]
    except (OSError, UnicodeDecodeError) as e:
        raise SystemExit(f"pick_places: cannot read {path}: {e}")
    if not rows:
        raise SystemExit(f"pick_places: {path} has no places in it")
    gone = [c for c in COLS if c not in rows[0]]
    if gone:
        raise SystemExit(f"pick_places: {path} has no column named " + ", ".join(gone))
    for n, r in enumerate(rows, 2):
        if r["group"] not in GROUPS:
            raise SystemExit(f"pick_places: row {n}: group must be one of " + ", ".join(GROUPS))
        for c in ("cash_first", "min_users", "min_months", "days_to_live"):
            try:
                r[c] = number(r[c]) if r[c] else None
            except argparse.ArgumentTypeError as e:
                raise SystemExit(f"pick_places: row {n}, column {c}: {e}")
    return rows


def pick(rows, product, tools, stage="live", users=0, months=0, cash=0, top=8, own=()):
    fits, closed = [], []
    for r in rows:
        inside = [t for t in tools if t in r["inside"].split()]
        kind = [p for p in product if p in r["fits"].split()]
        if r["group"] == "inside a tool" and not inside or not kind:
            continue
        shut = []
        if stage == "waitlist" and r["waitlist"] != "yes":
            shut.append("strangers can use the product")
        if r["min_users"] and users < r["min_users"]:
            shut.append(f"you have {r['min_users']:.0f} users outside your own (now {users:.0f})")
        if r["min_months"] and months < r["min_months"]:
            shut.append(f"the first release is {r['min_months']:.0f} months old (now {months:.0f})")
        if (r["cash_first"] or 0) > cash:
            shut.append("you can pay: " + r["cost"])
        why = WHY[r["group"]].format(t=" and ".join(inside)) if not set(inside) & set(own) else f"your product runs inside {inside[0]}"
        (closed if shut else fits).append({**r, "why": why, "shut": shut})
    order = lambda r: (GROUPS.index(r["group"]), r["days_to_live"] is None, r["days_to_live"] or 0)
    fits.sort(key=order)
    chosen, later, launches = [], [], 0
    for r in fits:
        if len(chosen) == top or (r["group"] == "launch" and launches == MAX_LAUNCH):
            later.append(r)
            continue
        launches += r["group"] == "launch"
        chosen.append(r)
    return chosen, later, sorted(closed, key=order)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--product", required=True)
    ap.add_argument("--tools", default="")
    ap.add_argument("--stage", choices=["live", "waitlist"], default="live")
    for flag in ("--users", "--months", "--cash"):
        ap.add_argument(flag, type=number, default=0.0)
    ap.add_argument("--top", type=int, default=8)
    ap.add_argument("--places", default=str(PLACES))
    a = ap.parse_args(argv)
    rows = load(a.places)
    split = lambda s: [w for w in re.split(r"[\s,;]+", s.lower().strip()) if w]
    product, tools = split(a.product), split(a.tools)
    own = [t for p in product for t in RUNS_IN.get(p, []) if t not in tools]
    kinds = {w for r in rows for w in r["fits"].split()}
    known = {w for r in rows for w in r["inside"].split()}
    if not product or set(product) - kinds:
        print("pick_places: unknown product: " + (", ".join(sorted(set(product) - kinds)) or "none given") + ". Known: " + ", ".join(sorted(kinds)), file=sys.stderr)
        return 2
    chosen, later, closed = pick(rows, product, tools + own, a.stage, a.users, a.months, a.cash, a.top, own)
    print(f"{len(chosen)} places to list in now, in this order\n" if chosen else "No place is open for you today.\n")
    for i, r in enumerate(chosen, 1):
        when = "live at once" if r["days_to_live"] == 0 else f"about {r['days_to_live']:.0f} days" if r["days_to_live"] else "not stated"
        print(f"{i}. {r['place']} ({r['group']}): {r['why']}.\n   Needs: {r['needs']}.\n   Cost: {r['cost']}. Wait: {when}.\n   {r['source']} (read {r['read_on']})")
    if closed:
        print("\nClosed today. Opens when:")
        for r in closed:
            print(f"- {r['place']}: " + " and ".join(r["shut"]))
    if later:
        print("\nAfter these: " + ", ".join(r["place"] for r in later))
        if any(r["group"] == "launch" for r in later):
            print(f"The launch sites wait: {MAX_LAUNCH} at a time, because each takes a day of answering.")
    lost = sorted(set(tools) - known)
    if lost:
        print("\nNo store in this list for: " + ", ".join(lost) + ". Search \"<tool> marketplace\" and add a row to your copy of places.csv.")
    for t in sorted(set(tools) & known):
        takes = sorted({w for r in rows if t in r["inside"].split() for w in r["fits"].split()})
        if not set(takes) & set(product):
            print(f"\nThe {t} store takes: " + ", ".join(takes) + ". You do not have one of these yet.")
    if not tools:
        print("\nYou gave no --tools. A store inside a tool your buyer uses every day comes before all of these.")
    print("\nRules were read on the dates shown. Open the page on the day you submit. Every submission is your click.")
    return 0 if chosen else 1


if __name__ == "__main__":
    sys.exit(main())
