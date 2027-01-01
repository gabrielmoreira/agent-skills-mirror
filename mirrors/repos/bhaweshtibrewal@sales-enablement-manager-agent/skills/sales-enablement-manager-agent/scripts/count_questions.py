#!/usr/bin/env python3
"""What customers really ask you, and after which answer they go silent. Standard library, no network, writes nothing.

usage: count_questions.py --me "Your name" chat1.txt [chat2.txt ...] [--dates dmy|mdy] [--words words.csv]

Give it chats exported from WhatsApp as text (open the chat, Export chat, without media), one file per customer. Both usual
line forms are read: `31/12/2026, 17:01 - Name: text` and `[31/12/2026, 17:01:22] Name: text`.

--me     your name exactly as it stands in the export
--words  CSV with the columns number, words: extra words for a question, for example in your own language.
         number is 1 to 20 as in references/reply-template-library.md, words are separated by |

It prints counts, waiting times and line numbers. Never a name, a message or a file name (those often hold a name).

Exit 0: done. Exit 1: something is missing or unreadable, nothing was counted.
"""
import argparse
import csv
import datetime as dt
import re
import statistics
import sys

QUESTIONS = {
    1: ("What does it cost?", r"how much|\bprices?\b|\bpricing\b|\bcosts?\b|\brates?\b|\bcharges?\b"),
    2: ("Can I have a discount?", r"discount|best price|last price|final price|\breduce\b|less price|\bcoupon"),
    3: ("Send me details", r"send (me |us )?(the |some |more |your )*(details?|info\w*|brochure|catalogue?|pdf)|(more|full) details"),
    4: ("Somebody else is cheaper", r"cheaper|competitor|another (company|quote|offer)|others? (are|is) (offering|charging)"),
    5: ("Not now", r"not now|next (month|year|quarter)|later on|\bmaybe later|busy (right )?now|get back to you"),
    6: ("Is my data safe?", r"\bdata\b.*\b(safe|secure|private|stored)|(safe|secure|private)\b.*\bdata\b|privacy|gdpr"),
    7: ("What if it does not work for me?", r"refund|money back|guarantee|warranty"),
    8: ("Who else uses it?", r"who else|other (customers|clients)|references?\b|reviews?\b|testimonial"),
    9: ("How long does it take?", r"how (long|soon|fast|quick\w*)|how many (days|weeks)|when (will|can) (it|i|we|you)\b.*(ready|start|deliver|get|finish)|deliver\w* time"),
    10: ("What exactly do I get?", r"what (is|s|do i|do we)\b.*\b(include\w*|get)\b|what'?s included|does (it|that|this) include"),
    11: ("Can I try it first?", r"\btrial\b|\bdemo\b|\bsamples?\b|try it"),
    12: ("How do I pay?", r"how (do|can) (i|we) pay|instal+ments?|\bemi\b|pay (later|monthly)|payment (method|link|terms)|credit card|bank transfer"),
    13: ("Do I get an invoice?", r"invoice|receipt|\bgst\b|\bvat\b|\btax\b"),
    14: ("Can you also do ...?", r"(can|could|do) you (also|make|change|add|custom\w*)|custom(i[sz]e\w*|i[sz]ation)"),
    15: ("Does it work with ...?", r"work with (my|our|the)|integrat\w+|compatible|connect (to|with)"),
    16: ("Who helps me afterwards?", r"support\b|after.?sales|if (something|it) (breaks|goes wrong|fails)|who (helps|do i call)"),
    17: ("Can I stop any time?", r"cancel|contract|lock.?in|minimum (term|period)|stop any ?time"),
    18: ("Are you alone?", r"are you (alone|a team|one person|a company)|how (big|many people)|your team|how long have you been"),
    19: ("Can we talk?", r"call me|can (we|i|you) (talk|call|speak|meet)|(phone|video) call|your number|office address"),
    20: ("I have to ask somebody", r"(ask|check with|discuss with|talk to|speak to) my (boss|partner|wife|husband|manager|team|accountant|father|brother|colleague)"),
}
INVISIBLE = re.compile("[‎‏‪-‮﻿]")
LINE = re.compile(r"^\[?(\d{1,4})[/.-](\d{1,2})[/.-](\d{2,4}),? (\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?: ?([AaPp])\.?[Mm]\.?)?\]?(?: -)? (.*)$")


class BadInput(Exception):
    pass


def read_chat(path, n):
    """[(raw date parts, hour, minute, second, sender, text, line)]; a line with no date belongs to the message above it."""
    try:
        with open(path, encoding="utf-8-sig") as fh:
            lines = fh.read().splitlines()
    except (OSError, UnicodeDecodeError) as e:
        raise BadInput(f"chat {n}: cannot read the file ({e.__class__.__name__})")
    out = []
    for i, line in enumerate(lines, 1):
        line = INVISIBLE.sub("", line).replace(" ", " ").replace(" ", " ")
        m = LINE.match(line)
        if not m:
            if out and line.strip():
                out[-1][5] += "\n" + line
            continue
        a, b, c, h, mi, s, half, rest = m.groups()
        h = int(h)
        if half:
            h = h % 12 + (12 if half.lower() == "p" else 0)
        who, sep, text = rest.partition(": ")
        # A line with a date and no "name: " is a notice from the app, not a message.
        out.append([(int(a), int(b), int(c), len(a)), h, int(mi), int(s or 0), who.strip() if sep else None, text if sep else "", i])
    if not any(m[4] for m in out):
        raise BadInput(f"chat {n}: no messages found. Is it a WhatsApp chat exported as text?")
    return [m for m in out if m[4]]


def order_of(chats, given):
    """Day first or month first, decided by a date that allows only one of them. No guess."""
    parts = [m[0] for c in chats for m in c if m[0][3] < 3]
    day_first, month_first = any(p[0] > 12 for p in parts), any(p[1] > 12 for p in parts)
    if day_first and month_first:
        raise BadInput("some files write the day first and some the month first. Run them apart")
    found = "dmy" if day_first else "mdy" if month_first else None
    if given and found and given != found:
        raise BadInput(f"--dates {given} does not fit: these chats are {found}")
    # 12/12/2026 is the same day in both orders, so it decides nothing and it is not unclear either.
    if any(p[0] != p[1] for p in parts) and not (given or found):
        raise BadInput("the dates can be read two ways. Run again with --dates dmy or --dates mdy")
    return given or found


def stamp(m, order):
    a, b, c, width = m[0]
    y, mo, d = (a, b, c) if width == 4 else (c, b, a) if order == "dmy" else (c, a, b)
    try:
        return dt.datetime(y + 2000 if y < 100 else y, mo, d, m[1], m[2], m[3])
    except ValueError:
        raise BadInput(f"a date on line {m[6]} does not exist")


def extra_words(path):
    try:
        with open(path, encoding="utf-8-sig", newline="") as fh:
            reader = csv.DictReader(fh)
            rows, head = list(reader), reader.fieldnames or []
    except (OSError, UnicodeDecodeError, csv.Error) as e:
        raise BadInput(f"--words: cannot read the file ({e.__class__.__name__})")
    missing = [c for c in ("number", "words") if c not in head]
    if missing:
        raise BadInput(f"--words: missing column {missing[0]}")
    out = {}
    for i, r in enumerate(rows, 2):
        n, words = (r["number"] or "").strip(), [w.strip() for w in (r["words"] or "").split("|") if w.strip()]
        if not n.isdigit() or int(n) not in QUESTIONS or not words:
            raise BadInput(f"--words line {i}: number must be 1 to 20 and words cannot be empty")
        out.setdefault(int(n), []).extend(re.escape(w) for w in words)
    return out


def matches(text, extra):
    hit = {n for n, (_, pat) in QUESTIONS.items() if re.search("|".join([pat] + extra.get(n, [])), text, re.I)}
    return hit - {1} if 2 in hit or 4 in hit else hit


def count(chats, me, order, extra):
    stats = {n: {"chats": 0, "open": 0, "silent": 0, "wait": []} for n in QUESTIONS}
    other = []
    for n, chat in enumerate(chats, 1):
        mine = [m[4] == me for m in chat]
        if not any(mine):
            raise BadInput(f"chat {n}: the name given with --me never wrote in it. Copy it exactly from the export")
        last = {}
        for i, m in enumerate(chat):
            if mine[i]:
                continue
            found = matches(m[5], extra)
            if not found and "?" in m[5]:
                other.append((n, m[6]))
            for q in found:
                last[q] = i
                reply = next((j for j in range(i + 1, len(chat)) if mine[j]), None)
                if reply is not None:
                    stats[q]["wait"].append(max(0, (stamp(chat[reply], order) - stamp(m, order)).total_seconds() / 60))
        for q, i in last.items():
            stats[q]["chats"] += 1
            reply = next((j for j in range(i + 1, len(chat)) if mine[j]), None)
            if reply is None:
                stats[q]["open"] += 1
            elif all(mine[reply:]):
                stats[q]["silent"] += 1
    return stats, other


def duration(minutes):
    return f"{minutes:.0f} min" if minutes < 90 else f"{minutes / 60:.0f} h" if minutes < 2880 else f"{minutes / 1440:.0f} days"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("chats", nargs="+")
    ap.add_argument("--me", required=True)
    ap.add_argument("--dates", choices=("dmy", "mdy"))
    ap.add_argument("--words")
    a = ap.parse_args(argv)
    try:
        extra = extra_words(a.words) if a.words else {}
        chats = [read_chat(p, n) for n, p in enumerate(a.chats, 1)]
        stats, other = count(chats, a.me.strip(), order_of(chats, a.dates), extra)
    except BadInput as e:
        print(f"count_questions: {e}", file=sys.stderr)
        return 1
    rows = sorted(((s["chats"], s["silent"], n, s) for n, s in stats.items() if s["chats"]), key=lambda r: (-r[0], -r[1], r[2]))
    print(f"{len(chats)} chat{'' if len(chats) == 1 else 's'} read, one customer each\n")
    print(f"{'reply':>5}  {'question':<34}{'chats':>6}{'no answer':>11}{'silent after':>14}{'usual wait':>12}")
    for c, silent, n, s in rows:
        print(f"{n:>5}  {QUESTIONS[n][0]:<34}{c:>6}{s['open']:>11}{silent:>14}{duration(statistics.median(s['wait'])) if s['wait'] else '-':>12}")
    if not rows:
        print("       none of the 20 questions was found. Add your own words with --words")
    print("\nsilent after: you answered and the customer never wrote again. Some of them bought another way, you know which.")
    if other:
        print(f"{len(other)} other question{'' if len(other) == 1 else 's'} fit none of the 20. Look at: " + ", ".join(f"chat {n} line {l}" for n, l in other[:15]) + (" and more" if len(other) > 15 else ""))
    if len(chats) < 10:
        print("Under 10 chats this is a first look, not a pattern.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
