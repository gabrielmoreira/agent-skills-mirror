#!/usr/bin/env python3
"""Who really asked? Counts demand from mails and notes, and throws out every quote that is not in them.

An agent (or you) writes one row per quote. This script looks each quote up in the original files, counts accounts and not
messages, sets polite wishes aside and adds up what the waiting accounts pay. Python standard library, no network.

    python3 demand.py evidence.csv --inbox inbox --accounts accounts.csv --out ideas.csv

evidence.csv: idea, account, date (2026-03-09), quote, file (its name inside --inbox), kind, blocks (payment, sale, use or
nothing). Optional on any one row of an idea: days, by_hand, lost. They pass through to ideas.csv.
kind:  tried  they tried and could not, or said they cannot start without it
       left   they cancelled because of it
       wish   "would be nice". Counts only when the same account says it on two different days
       led    you asked "would you use X?" and they said yes. Never counts
       own    your own idea or a rival has it. Never counts
accounts.csv (optional): account, plan (paying, trial, free or cancelled), monthly (what they pay or paid).

It does NOT see: whether the quote was really said by that account, whether the words mean what you think, two spellings of one
account and who never wrote. Mails saved as raw .eml may be encoded: save them as text when a true quote is not found.
It writes only --out and never over a file that exists. Exit code: 0 all quotes found, 1 some rows were not counted, 2 nothing counted.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import difflib
import re
import sys
import unicodedata
from pathlib import Path

KINDS = ("tried", "left", "wish", "led", "own")
BLOCKS = {"payment": 4, "sale": 3, "use": 2, "nothing": 0, "": 0}
PLANS = {"paying": 4, "cancelled": 3, "trial": 2, "free": 1}
NEED = ("idea", "account", "date", "quote", "file", "kind", "blocks")
TEXT = {".txt", ".md", ".csv", ".eml", ".html", ".json", ".mbox", ".log", ".tsv", ""}
SHARED = {"gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "yahoo.com", "icloud.com", "live.com", "proton.me", "protonmail.com", "gmx.de", "web.de"}


class Stop(Exception):
    """Nothing was counted. The message says what to fix."""


def decode(path: Path) -> str:
    raw = path.read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


def table(path: str, need: tuple[str, ...]) -> list[dict]:
    p = Path(path)
    if not p.is_file():
        raise Stop(f"File not found: {path}")
    try:
        text = decode(p)
    except UnicodeDecodeError:
        raise Stop(f"{p.name} is not UTF-8 text. Save it again as CSV UTF-8.") from None
    if not text.strip():
        raise Stop(f"{p.name} is empty.")
    first = text.lstrip("\r\n").splitlines()[0]
    rows = [r for r in csv.reader(text.splitlines(keepends=True), delimiter=max(",;\t", key=first.count)) if any(c.strip() for c in r)]
    head = [re.sub(r"[\s-]+", "_", c.strip().lower()) for c in rows[0]]
    missing = [c for c in need if c not in head]
    if missing:
        raise Stop(f"{p.name} has no column {', '.join(missing)}. It has: {', '.join(head)}")
    if len(rows) == 1:
        raise Stop(f"{p.name} has a header and no rows.")
    return [dict({h: "" for h in head}, **dict(zip(head, (c.strip() for c in r)))) for r in rows[1:]]


def fold(text: str) -> str:
    """Same words, whatever the line breaks, curly quotes, reply marks and capitals."""
    text = re.sub(r"(?m)^[ \t]*(?:>[ \t]?)+", "", text)
    text = re.sub("[\u2018\u2019\u201b]", "'", text)
    text = re.sub("[\"\u201c\u201d\u201e\u00ab\u00bb*_]", "", text)  # quote marks and bold marks inside a mail are dropped on both sides
    text = re.sub("[\u2013\u2014]", "-", text)
    return " ".join(text.replace("\u2026", "...").split()).casefold()


def found(quote: str, text: str) -> bool:
    """Every part of the quote stands in the text, in this order. '...' leaves words out."""
    at = 0
    parts = [p.strip(" \"'") for p in re.split(r"\[?\.\.\.\]?", fold(quote))]
    parts = [p for p in parts if p]
    for p in parts:
        at = text.find(p, at)
        if at < 0:
            return False
        at += len(p)
    return bool(parts)


def closest(quote: str, raw: str) -> str:
    """The sentence of the file that holds most words of the quote in their order, when it holds six of ten."""
    want, best, share = fold(quote).split(), "", 0.6
    raw = re.sub(r"(?m)^[ \t]*(?:>[ \t]?)+", "", raw)
    for s in re.split(r"(?<=[.!?])\s+|\n\s*\n", raw):
        got = sum(b.size for b in difflib.SequenceMatcher(None, want, fold(s).split(), autojunk=False).get_matching_blocks()) / len(want)
        if got >= share and (got > share or not best):
            best, share = " ".join("".join(c for c in s if c.isprintable() or c.isspace()).split()), got
    return best if len(best) <= 200 else best[:200] + "..."


def key(account: str) -> str:
    """Two people at one company are one account. Two people at a mail provider are not."""
    a = " ".join(account.casefold().split())
    m = re.search(r"([^\s<>@]+)@([\w.-]+)", a)
    return a if not m else (m[0] if m[2] in SHARED else m[2])


def clean(text: str) -> str:
    """Text from a mail on one line, without control codes and invisible characters."""
    return " ".join("".join(c for c in text if c.isspace() or unicodedata.category(c) not in ("Cc", "Cf")).split())


def shown(k: str) -> str:
    return k if "@" not in k else k[0] + "***@" + k.split("@")[1]


CURRENCY = r"(?:(?:us|a|c|nz|s|hk)?[$\u20ac\u00a3\u00a5\u20b9\u20a9\u20aa\u20ba\u20bd\u20b4\u20ab\u20b1\u0e3f]|usd|eur|euros?|gbp|inr|rs\.?|aud|cad|nzd|sgd|hkd|chf|sek|nok|dkk|kr\.?|pln|z\u0142|czk|jpy|cny|brl|r\$|mxn|zar|aed|dollars?|pounds?|rupees?)"
MONTH = r"(?:(?:/|per|a|an|every)\s*(?:month|mo|mth|m)\.?|monthly|p\.?m\.?)"


def money(text: str) -> float | None:
    """A sum per month. None when it could mean something else: 1.200 is 1200 in Berlin and 1.2 in Boston, 1200/year is no month."""
    m = re.fullmatch(rf"{CURRENCY}?\s*(\d{{1,3}}(?:,\d{{3}})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*{CURRENCY}?\s*{MONTH}?", text.strip().casefold())
    return float(m[1].replace(",", "")) if m and not re.fullmatch(r"\d{1,3}\.\d{3}", m[1]) else None


def load_accounts(path: str | None) -> tuple[dict, list[str]]:
    out, bad = {}, []
    for r in table(path, ("account", "plan")) if path else []:
        plan, paid = r["plan"].casefold(), money(r["monthly"]) if r.get("monthly") else 0.0
        if plan not in PLANS or paid is None:
            bad.append(f"accounts, {shown(key(r['account']))}: plan \"{r['plan']}\", monthly \"{r.get('monthly', '')}\" cannot be read. monthly takes a plain sum for one month, such as 1200 or 1,200.50")
            continue
        out[key(r["account"])] = (plan, paid)
    return out, bad


def collect(rows: list[dict], inbox: Path) -> tuple[dict, list[str], set[str], int]:
    files = {p.relative_to(inbox).as_posix(): p for p in sorted(inbox.rglob("*")) if p.is_file() and p.suffix.lower() in TEXT and not p.name.startswith(".")}
    if not files:
        raise Stop(f"No text files in {inbox}. Export the mails and notes as .txt, .md, .eml or .csv.")
    texts, ideas, bad, used = {}, {}, [], set()
    for n, r in enumerate(rows, 2):
        idea = ideas.setdefault(clean(r["idea"]), {"seen": [], "days": "", "by_hand": "", "lost": "", "open": 0})
        for c in ("days", "by_hand", "lost"):
            if r.get(c) and idea[c] and r[c] != idea[c]:
                bad.append(f"row {n}: {c} is \"{r[c]}\" here and \"{idea[c]}\" above. The first one stays")
            idea[c] = idea[c] or r.get(c, "")
        kind, blocks, who = r["kind"].casefold(), r["blocks"].casefold(), key(r["account"])
        why = ""
        if kind == "own":
            continue
        if kind not in KINDS:
            why = f"kind is \"{r['kind']}\", it takes {', '.join(KINDS)}"
        elif blocks not in BLOCKS:
            why = f"blocks is \"{r['blocks']}\", it takes payment, sale, use or nothing"
        elif not who:
            why = "no account"
        elif r["file"] not in files:
            why = f"no file \"{r['file']}\" in {inbox.name}"
        else:
            try:
                day = dt.date.fromisoformat(r["date"])
            except ValueError:
                day, why = None, f"date \"{r['date']}\" is not like 2026-03-09"
            if not why:
                if r["file"] not in texts:
                    try:
                        texts[r["file"]] = fold(decode(files[r["file"]]))
                    except UnicodeDecodeError:
                        raise Stop(f"{r['file']} is not UTF-8 text.") from None
                if len(fold(r["quote"]).split()) < 3:
                    why = "the quote is under three words. Copy more of it"
                elif not found(r["quote"], texts[r["file"]]):
                    near = closest(r["quote"], decode(files[r["file"]]))
                    why = f"QUOTE NOT IN {r['file']}: \"{r['quote'][:60]}\". " + (f"Closest there: \"{near}\"" if near else "There is nothing like it there")
        if why:
            idea["open"] += kind != "led"
            bad.append(f"row {n}, {r['idea']}: {why}")
            continue
        used.add(r["file"])
        idea["seen"].append({"who": who, "day": day, "kind": kind, "blocks": blocks, "quote": r["quote"], "file": r["file"]})
    unused = sorted(set(files) - used)
    return ideas, bad, set(unused), len(files)


def judge(ideas: dict, accounts: dict) -> list[dict]:
    out = []
    for name, i in ideas.items():
        hard = {s["who"] for s in i["seen"] if s["kind"] in ("tried", "left")}
        days: dict[str, set] = {}
        for s in i["seen"]:
            if s["kind"] == "wish":
                days.setdefault(s["who"], set()).add(s["day"])
        twice = {w for w, d in days.items() if len(d) > 1}
        real = hard | twice
        plans = [accounts[w][0] for w in real if w in accounts]
        counted = [s for s in i["seen"] if s["who"] in real and s["kind"] != "led"]
        best = max(counted, key=lambda s: (s["kind"] in ("tried", "left"), BLOCKS[s["blocks"]]), default=None)
        out.append({"item": name, "asks": len(real), "messages": len(i["seen"]), "who": max(plans, key=PLANS.get) if plans else ("trial" if real else "unchecked" if i["open"] else "nobody"),
                    "guess": len([w for w in real if w not in accounts]), "blocks": (best["blocks"] or "nothing") if best else "nothing", "best": best, "twice": len(twice - hard),
                    "paid": sum(accounts[w][1] for w in real if w in accounts and accounts[w][0] == "paying"),
                    "gone": sum(accounts[w][1] for w in real if w in accounts and accounts[w][0] == "cancelled"),
                    **{c: i[c] for c in ("days", "by_hand", "lost")}})
    return sorted(out, key=lambda o: (-BLOCKS[o["blocks"]], -o["asks"], -o["paid"] - o["gone"], o["item"]))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("evidence")
    ap.add_argument("--inbox", required=True, help="folder with the original mails, call notes and cancellations as text")
    ap.add_argument("--accounts", help="CSV with account, plan, monthly")
    ap.add_argument("--out", help="write the ideas for next_build.py here (a new file)")
    a = ap.parse_args(argv)
    try:
        if not Path(a.inbox).is_dir():
            raise Stop(f"Folder not found: {a.inbox}")
        if a.out and Path(a.out).exists():
            raise Stop(f"{a.out} exists. Give a new name, nothing is overwritten.")
        rows = table(a.evidence, NEED)
        accounts, bad = load_accounts(a.accounts)
        ideas, more, unused, nfiles = collect(rows, Path(a.inbox))
        bad += more
        ranked = judge(ideas, accounts)
        if not any(i["messages"] for i in ranked):
            raise Stop("No quote could be counted. " + "; ".join(bad[:5]))
    except Stop as e:
        print(clean(f"NOTHING COUNTED. {e}"))
        return 2
    say = lambda text: print("\n".join(re.match(r" *", line)[0] + clean(line) for line in text.split("\n")))
    say("REAL DEMAND (accounts, not messages)")
    for i in ranked:
        if not i["asks"]:
            continue
        cash = "".join(f", {i[k]:,.2f} a month {w}" for k, w in (("paid", "from those who pay"), ("gone", "already lost")) if i[k])
        say(f"  {i['item']}: {i['asks']} account{'s' * (i['asks'] != 1)}, blocks {i['blocks']}{cash}")
        say(f"      \"{clean(i['best']['quote'])}\" ({shown(i['best']['who'])}, {i['best']['day']}, {i['best']['file']})")
        if i["twice"] and i["asks"] == i["twice"]:
            say("      only a wish said twice. It blocks nobody")
    again = [i for i in ranked if i["who"] == "unchecked"]
    if again:
        say("LOOK AGAIN, a quote was not found or its row not counted. This is not a no\n" + "\n".join(f"  {i['item']}" for i in again))
    quiet = [i for i in ranked if i["who"] == "nobody"]
    if quiet:
        say("NOBODY ASKED YET\n" + "\n".join(f"  {i['item']}: {i['messages']} counted message(s), a wish said once or a yes to your own question" if i["messages"] else f"  {i['item']}: no quote that holds" for i in quiet))
    guess = sum(i["guess"] for i in ranked)
    if guess:
        say(f"PLAN NOT KNOWN for {guess} asking account(s): counted as trial. Add them to --accounts.")
    if unused:
        say(f"NO ROW FROM {len(unused)} FILE(S), read them again: {clean(', '.join(sorted(unused)[:8]))}")
    say(f"\nRead: {len(rows)} rows, {nfiles} files. Not counted: {len(bad)}.")
    for b in bad:
        say(f"  - {clean(b)}")
    if a.out:
        with open(a.out, "x", encoding="utf-8", newline="") as f:
            w = csv.writer(f)
            w.writerow(["item", "who", "asks", "blocks", "days", "by_hand", "lost"])
            w.writerows([[i["item"], i["who"], i["asks"], i["blocks"], i["days"], i["by_hand"], i["lost"]] for i in ranked])
        empty = [i["item"] for i in ranked if not i["days"]]
        say(f"Wrote {a.out}." + (f" Fill days for: {', '.join(empty)}." if empty else " Next: next_build.py on it."))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
