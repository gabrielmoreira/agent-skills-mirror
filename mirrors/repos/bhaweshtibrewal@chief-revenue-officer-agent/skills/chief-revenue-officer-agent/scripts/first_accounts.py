#!/usr/bin/env python3
"""Which accounts to write to this week, and which one question to answer first. Standard library, no network, writes nothing.

usage: first_accounts.py accounts.csv [--today YYYY-MM-DD] [--dates dmy|mdy] [--week 10] [--cut 7]

Columns that must be there: id, came_to_us, has_problem, trigger_on, pays_alone, warm_route, may_contact
Columns that help: trigger (what happened), contacted_on, replied (yes/no), site (their domain, for the searches)
Columns for the proof: problem_seen, trigger_seen, pays_seen. A link, or where and when ("their mail 2026-03-02").
           With such a column in the file, a yes with nothing in it counts as unknown and is named.
--words    "monthly report, spreadsheet": how people write about the problem. Prints the search that answers an open question

Write yes, no or unknown (empty is unknown). trigger_on and contacted_on are dates. may_contact is yes, ask or no.
id is an account id, never a person's name or an email address.

Points: came to us 4, has the problem 3, trigger in the last 30 days 3 (31 to 90 days 1), can pay without asking anybody 2,
somebody can introduce you 2. The most is 14. These are starting points, not research: after 20 contacts the script shows
which signals went with a reply in your own list, so you can change them.

Exit 0: every row was read. Exit 1: the file cannot be used. Exit 2: some rows were left out (they are listed).
"""
import argparse
import csv
import datetime as dt
import re
import sys

NEED = ("id", "came_to_us", "has_problem", "trigger_on", "pays_alone", "warm_route", "may_contact")
POINTS = {"came_to_us": 4, "has_problem": 3, "trigger": 3, "pays_alone": 2, "warm_route": 2}
WORDS = {"came_to_us": "came to you", "has_problem": "has the problem", "trigger": "something just happened", "pays_alone": "can pay alone", "warm_route": "somebody can introduce you"}
ASK = {"has_problem": "do they have the problem today?", "pays_alone": "can this person pay without asking anybody?", "warm_route": "do you know somebody who knows them?", "came_to_us": "did they come to you?"}


SEEN = {"has_problem": "problem_seen", "trigger": "trigger_seen", "pays_alone": "pays_seen"}
PROOF = re.compile(r"https?://\S+\.\S+|\b\d{4}-\d{2}-\d{2}\b")


class BadRow(Exception):
    pass


def choice(row, col, allowed, empty):
    text = (row.get(col) or "").strip().lower()
    text = {"y": "yes", "n": "no", "true": "yes", "false": "no", "?": "unknown"}.get(text, text) or empty
    if text not in allowed:
        raise BadRow(f"{col} must be {', '.join(allowed[:-1])} or {allowed[-1]}")
    return text


def date(text, col, order=None):
    text = (text or "").strip()
    if not text:
        return None
    m = re.fullmatch(r"(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?", text)
    try:
        if m:
            return dt.date(*map(int, m.groups()))
        m = re.fullmatch(r"(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})", text)
        if m:
            a, b, y = map(int, m.groups())
            if not order and a <= 12 and b <= 12 and a != b:
                raise BadRow(f"{col} can be read two ways. Run again with --dates dmy or --dates mdy")
            return dt.date(y, b, a) if order == "dmy" or (not order and (a > 12 or a == b)) else dt.date(y, a, b)
    except ValueError:
        pass
    raise BadRow(f"{col} is not a date like 2026-12-31")


def read(row, today, order=None):
    sig = {k: choice(row, k, ("yes", "no", "unknown"), "unknown") for k in ("came_to_us", "has_problem", "pays_alone", "warm_route")}
    may = choice(row, "may_contact", ("yes", "ask", "no"), "ask")
    # A yes nobody can point at is a guess, so it counts as unknown.
    bare = [k for k, c in SEEN.items() if c in row and (sig[k] == "yes" if k in sig else (row["trigger_on"] or "").strip()) and not PROOF.search(row[c] or "")]
    for k in bare:
        if k in sig:
            sig[k] = "unknown"
    when, sent = date(row["trigger_on"], "trigger_on", order), date(row.get("contacted_on"), "contacted_on", order)
    if (when and when > today) or (sent and sent > today):
        raise BadRow("a date is in the future")
    replied = choice(row, "replied", ("yes", "no"), "no")
    if replied == "yes" and not sent:
        raise BadRow("replied is yes but contacted_on is empty")
    # A trigger is judged by its age on the day you wrote, so an old contact keeps the score it had then.
    age = ((sent or today) - when).days if when and when <= (sent or today) and "trigger" not in bare else None
    pts = {k: POINTS[k] * (v == "yes") for k, v in sig.items()}
    pts["trigger"] = 0 if age is None else 3 if age <= 30 else 1 if age <= 90 else 0
    return {"id": row["id"].strip(), "sig": sig, "pts": pts, "total": sum(pts.values()), "age": age, "what": " ".join((row.get("trigger") or "").split()),
            "may": may, "bare": bare, "site": re.sub(r"^https?://(www\.)?|/.*$", "", (row.get("site") or "").strip().lower()), "sent": sent, "replied": replied == "yes"}


def search(a, q, words):
    """The search to paste for one open question. Google reads site: and quotes; no spaces after site:."""
    any_of = " OR ".join(f'"{w}"' for w in words)
    if not a["site"]:
        return None
    if q == "has_problem" and words:
        return f"site:{a['site']} ({any_of})"
    if q == "pays_alone":
        return f"site:{a['site']} (team OR about OR founder)"
    return None


def why(a):
    words = [WORDS[k] for k in ("came_to_us", "has_problem", "pays_alone", "warm_route") if a["pts"][k]]
    if a["pts"]["trigger"]:
        words.insert(1 if a["pts"]["came_to_us"] else 0, f"{a['what'] or 'trigger'} {a['age']} days ago")
    return ", ".join(words) or "no signal"


def learn(accounts, today):
    """Replies with and without each signal. A message under 7 days old without a reply is still open."""
    done = [a for a in accounts if a["sent"] and (a["replied"] or (today - a["sent"]).days >= 7)]
    if len(done) < 20:
        return [f"  {len(done)} answered or a week old. Read this at 20, before that it is luck."]
    out = []
    for k in POINTS:
        yes = [a for a in done if a["pts"][k]]
        no = [a for a in done if not a["pts"][k]]
        r1, r0 = sum(a["replied"] for a in yes), sum(a["replied"] for a in no)
        line = f"  {WORDS[k]}: {r1} of {len(yes)} replied. Without it: {r0} of {len(no)}."
        if len(yes) >= 5 and len(no) >= 5:
            line += "" if r1 / len(yes) > r0 / len(no) else " It does not help in your list: halve its points."
        else:
            line += " Too few on one side to say anything."
        out.append(line)
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file")
    ap.add_argument("--today")
    ap.add_argument("--dates", choices=("dmy", "mdy"))
    ap.add_argument("--week", type=int, default=10)
    ap.add_argument("--cut", type=int, default=7)
    ap.add_argument("--words", default="")
    a = ap.parse_args(argv)
    try:
        today = date(a.today, "--today", a.dates) or dt.date.today()
        if a.week < 1 or not 1 <= a.cut <= 14:
            raise BadRow("--week must be 1 or more and --cut 1 to 14")
        with open(a.file, encoding="utf-8-sig", newline="") as fh:
            reader = csv.DictReader(fh)
            reader.fieldnames = head = [h.strip().lower() for h in reader.fieldnames or []]
            rows = [(reader.line_num, r) for r in reader if any((v or "").strip() for v in r.values() if isinstance(v, str))]
    except (OSError, UnicodeDecodeError, csv.Error, BadRow) as e:
        print(f"first_accounts: cannot start: {e if isinstance(e, BadRow) else e.__class__.__name__ + ' while reading the file'}", file=sys.stderr)
        return 1
    missing = [c for c in NEED if c not in head]
    if missing or not rows:
        print("first_accounts: " + (f"missing column: {', '.join(missing)}" if missing else "the file has no accounts"), file=sys.stderr)
        return 1
    accounts, skipped, seen = [], [], set()
    for line, row in rows:
        key = (row["id"] or "").strip()
        try:
            if not key or "@" in key:
                raise BadRow("no id" if not key else "the id is an email address. Use an account id")
            if key.lower() in seen:
                raise BadRow("this id is already in the file")
            if None in row:
                raise BadRow("more fields than the header. A comma inside a field needs quotes round it")
            accounts.append(read(row, today, a.dates))
            seen.add(key.lower())
        except BadRow as e:
            skipped.append((line, str(e)))
    todo = [x for x in accounts if not x["sent"] and x["may"] != "no" and x["sig"]["has_problem"] != "no"]
    todo.sort(key=lambda x: (-x["total"], x["age"] if x["age"] is not None else 9999, x["id"]))
    ready = [x for x in todo if x["total"] >= a.cut and x["sig"]["has_problem"] == "yes"]
    ask = []
    for x in todo:
        if x in ready:
            continue
        open_q = [k for k in ("has_problem", "pays_alone", "warm_route", "came_to_us") if x["sig"][k] == "unknown"]
        best = x["total"] + sum(POINTS[k] for k in open_q)
        if open_q and best >= a.cut:
            ask.append((-best, x, open_q[0], best))
    words = [w.strip() for w in a.words.replace('"', "").split(",") if w.strip()]
    print(f"WRITE TO THESE THIS WEEK ({min(len(ready), a.week)} of {a.week} places)")
    for i, x in enumerate(ready[:a.week], 1):
        print(f"{i:>3}. {x['id']}  {x['total']} points: {why(x)}" + (". Check first that you may contact them" if x["may"] == "ask" else ""))
    if len(ready) < a.week:
        print(f"     Leave the other {a.week - len(ready)} places empty. Find better accounts, do not go below {a.cut}.")
    if ask:
        print("\nANSWER ONE QUESTION FIRST (they may belong in the list)")
        for _, x, q, best in sorted(ask, key=lambda t: (t[0], t[1]["id"])):
            print(f"     {x['id']}  {x['total']} points now, up to {best}: {ASK[q]}")
            line = search(x, q, words)
            if line:
                print(f"            search: {line}")
    asked = {t[1]["id"] for t in ask}
    rest = [x for x in todo if x not in ready and x["id"] not in asked]
    for title, items in (("LATER, over this week's places", ready[a.week:]), ("NOT NOW, under the cut-off with nothing left to find out", rest)):
        if items:
            print(f"\n{title}\n     " + ", ".join(f"{x['id']} ({x['total']})" for x in items))
    out = [x["id"] for x in accounts if not x["sent"] and (x["may"] == "no" or x["sig"]["has_problem"] == "no")]
    if out:
        print("\nLEFT OUT, no problem to solve or no permission\n     " + ", ".join(out))
    bare = [x for x in accounts if x["bare"] and not x["sent"]]
    if bare:
        print("\nA YES WITH NO PROOF, counted as unknown. Add the link or the day you saw it")
        for x in bare:
            print(f"     {x['id']}: " + ", ".join(SEEN[k] for k in x["bare"]))
    elif not any(c in head for c in SEEN.values()):
        print("\nNO PROOF COLUMNS. Every yes above is taken on trust. Add problem_seen, trigger_seen and pays_seen")
    print("\nWHAT YOUR OWN REPLIES SAY")
    print("\n".join(learn(accounts, today)))
    if skipped:
        print("\nNOT READ (fix these rows)")
        for line, reason in skipped:
            print(f"  line {line}: {reason}")
    return 2 if skipped else 0


if __name__ == "__main__":
    sys.exit(main())
