#!/usr/bin/env python3
"""The swap test with the rivals' own words: which part of your line could stand on their page too? No network, writes nothing.

usage: swap_test.py lines.txt rival1.txt [rival2.txt ...] [--buyers buyers.txt]

lines.txt   one line for each way to say what you are
rival*.txt  the text of a rival's homepage: open it, select all, copy, paste into a file. A saved .html works too
buyers.txt  sentences real buyers said, one to a line

For each line: the words a rival's page also has, the words only you have and the words your buyers use. Then OPEN GROUND: words
at least two buyers said and no rival's page has. It works in any language that puts spaces between words.
It compares words, not meaning. A rival can promise the same in other words, so read the nearest page aloud with your name in it.
YOURS needs both: words no rival has and a buyer who used one of them. Exit 0: at least one line passes. 1: none does. 2: nothing could be compared.
"""
import argparse
import collections
import html
import pathlib
import re
import sys

LEAST = 40  # words. A page with fewer was built by a script and saved empty, or only the headline was copied
SMALL = set("""a about after all also am an and any are as at be been but by can could did do does each even every for from get gets had has have he her
his how i if in into is it its just let lets make makes me more most my no nobody not now of on one only or our out over own she so some something
still that the their them then there these they this those to too up us use very was we were what when which who why will with without would you
your""".split())


def stop(message):
    print(f"swap_test: {message}", file=sys.stderr)
    raise SystemExit(2)


def read(path):
    try:
        raw = pathlib.Path(path).read_bytes()
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except (OSError, UnicodeDecodeError) as e:
        stop(f"cannot read {path} ({e.__class__.__name__})")
    if re.search(r"<(html|body|div|p)\b", text, re.I):
        text = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?is)<(script|style|noscript)\b.*?</\1>", " ", text)))
    return text


def words(text):
    """[(as written, short form)]. The short form lets fine, fines and fined meet: a rough cut, the same for every language."""
    out = []
    for w in re.findall(r"[^\W_]+(?:['’][^\W_]+)*", text.lower()):
        if w in SMALL or (len(w) < 3 and not w.isdigit()):
            continue
        cut = w if w.isdigit() else re.sub(r"(?<=\w{3})(ing|ed|es|s|e)$", "", w)
        out.append((w, cut[:7]))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lines")
    ap.add_argument("rivals", nargs="+")
    ap.add_argument("--buyers")
    ap.add_argument("--name", default="", help="your product's name, so that it does not count as a word of your own (default: the first word of each line)")
    a = ap.parse_args(argv)
    lines = [l.strip() for l in read(a.lines).splitlines() if l.strip()]
    if not lines:
        stop(f"{a.lines} has no line in it")
    pages, thin = {}, []
    for p in a.rivals:
        found = words(read(p))
        if len(found) < LEAST:
            thin.append((pathlib.Path(p).name, len(found)))
        else:
            pages[pathlib.Path(p).name] = {s for _, s in found}
    for name, n in thin:
        print(f"NOT READ  {name}: only {n} words. Open the page, select all, copy and paste it")
    if not pages:
        stop("no rival page with enough words, so nothing was compared")
    said = [words(l) for l in read(a.buyers).splitlines() if l.strip()] if a.buyers else []
    buyers = {s for l in said for _, s in l}
    print(f"{len(lines)} line{'s' if len(lines) != 1 else ''} against {len(pages)} rival page{'s' if len(pages) != 1 else ''}" + (f" and {len(said)} buyer sentences" if said else "") + "\n")
    good = 0
    for i, line in enumerate(lines, 1):
        mine, skip = {}, {s for _, s in words(a.name or line.split()[0])}
        for w, s in words(line):
            if s not in skip:
                mine.setdefault(s, w)
        if not mine:
            print(f"{i}. {line}\n   NOTHING TO COMPARE: no word is left without the small ones\n")
            continue
        hits = {n: [s for s in mine if s in page] for n, page in pages.items()}
        near = max(hits, key=lambda n: len(hits[n]))
        own = [s for s in mine if not any(s in page for page in pages.values())]
        share = len(own) / len(mine)
        verdict, more = "PARTLY YOURS" if share < 0.6 else "YOURS", ""
        if share < 0.34:
            verdict = "SWAPS"
        elif len(own) < 3:
            verdict, more = "TOO THIN", ". Three words of your own are the least"
        elif not said:
            verdict, more = "DIFFERENT", ". If buyers care is not tested, add --buyers"
        elif not any(s in buyers for s in own):
            verdict, more = "DIFFERENT", " and no buyer used one of them. Different is not yet wanted"
        good += "YOURS" in verdict or (verdict == "DIFFERENT" and not said)
        print(f"{i}. {line}\n   {verdict}: {len(own)} of {len(mine)} words are on no rival's page{more}")
        print("   only you:   " + (", ".join(mine[s] for s in own) or "nothing"))
        print(f"   they too:   " + (", ".join(mine[s] for s in mine if s not in own) or "nothing") + f" (nearest page: {near}, {len(hits[near])} of {len(mine)})")
        if said:
            print("   buyers say: " + (", ".join(mine[s] for s in mine if s in buyers) or "none of these words") + "")
        print()
    if said:
        count, form = collections.Counter(), {}
        for l in said:
            for s in {s for _, s in l}:
                count[s] += 1
            for w, s in l:
                form.setdefault(s, w)
        ground = [(n, form[s]) for s, n in count.items() if n >= 2 and not any(s in page for page in pages.values())]
        print("OPEN GROUND, said by two buyers or more and on no rival's page: " + (", ".join(f"{w} ({n})" for n, w in sorted(ground, key=lambda g: (-g[0], g[1]))) or "nothing yet"))
    print("Words, not meaning. Read the nearest page aloud with your name in it before you choose.")
    return 0 if good else 1


if __name__ == "__main__":
    sys.exit(main())
