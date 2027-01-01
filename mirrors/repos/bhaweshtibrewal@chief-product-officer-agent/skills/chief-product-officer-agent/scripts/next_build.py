#!/usr/bin/env python3
"""What to build next when you have few users and no data. Python standard library only.

It reads one CSV and prints a verdict per idea: CHECK QUOTE, BUILD, BY HAND FIRST, ASK FIRST or DROP. It writes nothing. No network.

    python3 next_build.py ideas.csv --days 5

Columns (any order, any case):
  item      the idea in a few words
  who       who asked: paying, trial, free, cancelled or nobody. demand.py writes unchecked when a quote was not found
  asks      how many different accounts asked (empty counts as 1 when somebody asked)
  blocks    what it stops today: payment, sale, use or nothing
  days      your honest guess in working days
  by_hand   yes when you could do it by hand for the next three people
  lost      yes when a record is lost for good each day you wait (optional)

The rules are rules of thumb for under about 20 active users, not a study. They are printed with every verdict.
It does NOT see: if your guess of days is right, if a person who asked would pay or whether a legal duty is waiting. Put a legal duty first.
Exit code: 0 done, 1 done but some rows were not ranked, 2 nothing was ranked.
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

UNCHECKED = 0.5  # somebody may have asked: neither a yes nor a no
WHO = {"paying": 3, "paid": 3, "customer": 3, "cancelled": 2, "trial": 2, "free": 1, "user": 1, "nobody": 0, "none": 0, "me": 0, "us": 0, "no": 0, "unchecked": UNCHECKED, "": None}
BLOCKS = {"payment": 4, "pay": 4, "sale": 3, "use": 2, "using": 2, "nothing": 0, "none": 0, "no": 0, "": 0}
YES = {"yes": True, "y": True, "x": True, "true": True, "1": True, "no": False, "n": False, "false": False, "0": False, "": False}
NEED = ("item", "who", "blocks", "days", "by_hand")
LONG = 5  # days: above this one account asking is not enough


class Stop(Exception):
    """Nothing was ranked. The message says what to fix."""


def number(text: str) -> float | None:
    """1,234.50 and 1.5 and 3d and '3 days'. Anything else is None, never 0."""
    m = re.fullmatch(r"~?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:d|days?)?", text.strip().lower())
    return float(m[1].replace(",", "")) if m else None


def read(path: str) -> list[tuple[int, dict]]:
    p = Path(path)
    if not p.is_file():
        raise Stop(f"File not found: {path}")
    raw = p.read_bytes()
    try:
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except UnicodeDecodeError:
        raise Stop(f"{p.name} is not UTF-8 text. Save it again as CSV UTF-8.") from None
    if not text.strip():
        raise Stop(f"{p.name} is empty.")
    first = text.lstrip("\r\n").splitlines()[0]
    reader = csv.reader(text.splitlines(keepends=True), delimiter=max(",;\t", key=first.count))
    head: list[str] = []
    rows = []
    for row in reader:
        if not any(c.strip() for c in row):
            continue
        if not head:
            head = [re.sub(r"[\s-]+", "_", c.strip().lower()) for c in row]
            missing = [c for c in NEED if c not in head]
            if missing:
                raise Stop(f"{p.name} has no column {', '.join(missing)}. It has: {', '.join(head)}")
            continue
        rows.append((reader.line_num, dict(zip(head, (c.strip() for c in row)))))
    if not rows:
        raise Stop(f"{p.name} has a header and no ideas.")
    return rows


def parse(line: int, r: dict) -> tuple[dict | None, str]:
    """The idea with plain values, or why it cannot be ranked."""
    who, blocks = WHO.get(r["who"].lower()), BLOCKS.get(r.get("blocks", "").lower())
    hand, lost = YES.get(r.get("by_hand", "").lower()), YES.get(r.get("lost", "").lower())
    days, asks = number(r.get("days", "")), number(r["asks"]) if r.get("asks") else None
    name = r.get("item") or "(no name)"
    for ok, col, allowed in ((who is not None, "who", "paying, trial, free, cancelled or nobody"), (blocks is not None, "blocks", "payment, sale, use or nothing"),
                             (hand is not None, "by_hand", "yes or no"), (lost is not None, "lost", "yes or no"),
                             (days is not None and days > 0, "days", "a number above 0"), (not r.get("asks") or asks is not None, "asks", "a number")):
        if not ok:
            return None, f'line {line}, {name}: {col} is "{r.get(col, "")}", it takes {allowed}'
    return {"item": name, "who": who, "asks": int(asks if asks is not None else (1 if who else 0)), "blocks": blocks, "days": days, "hand": hand, "lost": lost}, ""


def verdict(i: dict) -> tuple[str, str]:
    if i["who"] == UNCHECKED:
        return "CHECK QUOTE", "quote not found, look again. Copy it from the original, or delete the row when nobody said it. Then count again"
    if i["blocks"] == 4:
        return "BUILD", "someone who wants to pay cannot"
    if i["lost"]:
        return "BUILD", "the record cannot be made later. Build only the recording, not the screen"
    if not i["who"] and not i["blocks"]:
        return "DROP", "nobody asked and nothing is blocked. Comes back when one person outside asks"
    if i["hand"] and i["days"] > 1:
        return "BY HAND FIRST", "do it by hand for the next three people. Build when the third one uses it again"
    if i["days"] > LONG and i["asks"] < 2:
        return "ASK FIRST", f"{i['days']:g} days for {'one account' if i['asks'] == 1 else 'a guess'}. Ask that person to pay or commit before you start"
    if i["blocks"] == 3:
        return "BUILD", "a sale waits for it"
    if not i["who"]:
        return "ASK FIRST", "it blocks use, yet nobody said so. Watch one person do it first"
    if not i["blocks"] and i["asks"] < 2:
        return "ASK FIRST", "one account would like it and it stops nobody. Ask what they do today instead"
    return "BUILD", f"{i['asks']} account(s) asked and it is {'small' if i['days'] <= 2 else 'known work'}"


def rank(ideas: list[dict]) -> list[dict]:
    order = {"CHECK QUOTE": -1, "BUILD": 0, "BY HAND FIRST": 1, "ASK FIRST": 2, "DROP": 3}
    for i in ideas:
        i["verdict"], i["why"] = verdict(i)
    return sorted(ideas, key=lambda i: (order[i["verdict"]], -i["blocks"], not i["lost"], -i["who"], -i["asks"], i["days"], i["item"]))


def report(ideas: list[dict], bad: list[str], room: float) -> str:
    out = []
    left = room
    for n, i in enumerate(rank(ideas), 1):
        when = ""
        if i["verdict"] == "BUILD":
            fits = i["days"] <= left
            left -= i["days"] if fits else 0
            when = "  [this week]" if fits else "  [later]"
        out.append(f"{n:>2}. {i['verdict']:<14} {i['item']} ({i['days']:g} d){when}\n    because {i['why']}")
    total = sum(i["days"] for i in ideas)
    idle = sum(i["days"] for i in ideas if not i["who"] and not i["blocks"] and not i["lost"])
    out += ["", f"Read: {len(ideas) + len(bad)} ideas, ranked {len(ideas)}. {total:g} days of work in all, {idle:g} of them for things nobody asked for.",
            f"This week: {room - left:g} of {room:g} days are filled."]
    if bad:
        out += [f"NOT RANKED: {len(bad)}"] + [f"  - {b}" for b in bad]
    return "\n".join(out)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ideas", help="CSV with one idea per row")
    ap.add_argument("--days", type=float, default=5, help="working days you have this week (default 5)")
    a = ap.parse_args(argv)
    try:
        if not a.days > 0:
            raise Stop("--days must be above 0.")
        parsed = [parse(n, r) for n, r in read(a.ideas)]
        ideas, bad = [i for i, _ in parsed if i], [b for i, b in parsed if not i]
        if not ideas:
            raise Stop("No row could be ranked. " + "; ".join(bad[:5]))
    except Stop as e:
        print(f"NOTHING RANKED. {e}")
        return 2
    print(report(ideas, bad, a.days))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
