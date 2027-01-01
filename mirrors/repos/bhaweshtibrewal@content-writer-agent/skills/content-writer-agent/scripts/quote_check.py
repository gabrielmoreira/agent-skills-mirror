#!/usr/bin/env python3
"""Check that every quotation in a draft appears in a saved source, word for word. Standard library only.

A quotation is text inside quote marks with at least --min-words words, or a Markdown block quote ("> ..."). Straight
and curly double and single marks, low-high marks and angle marks count. It may wrap over a line: line breaks and
runs of spaces match one space. Each one is searched in every text file under the sources folder. The draft itself and a
copy of it never count as a source. An older version of the draft in that folder does count: keep drafts out of it.

Usage:
  python3 quote_check.py draft.md --sources sources/
  python3 quote_check.py draft.md --sources sources/ --normalise     curly and straight quotes and dashes match too

Exit 0 when every quotation is found, 1 when any is missing or a quote mark is never closed, 2 when nothing could be
checked (a missing or empty draft, no readable source).
"""
import argparse
import bisect
import html
import re
import sys
import unicodedata
from pathlib import Path

TEXT_SUFFIXES = {".txt", ".md", ".html", ".htm", ".csv", ".json", ".xml", ""}
MARKUP = {".html", ".htm", ".xml"}
# Quote marks by code point, so the source holds no typographic characters. Low-high pairs come first: their closing
# mark is the opening mark of the English pair.
LS, RS, LOWS, LD, RD, LOWD = (chr(c) for c in (0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E))
LA, RA, LSA, RSA = (chr(c) for c in (0xAB, 0xBB, 0x2039, 0x203A))
INSIDE = r"(?:(?!\n[ \t]*\n)[^{}])+?"  # never over an empty line, so one lost mark cannot swallow the next paragraph


def _pair(opening, closing, not_inside):
    return re.compile(rf"{opening}({INSIDE.replace('{}', not_inside)}){closing}")


DOUBLE = [_pair(LOWD, f"[{LD}{RD}]", LOWD + LD + RD), _pair(LD, RD, LD + RD), _pair(LD, r'"(?!\w)', LD + RD + '"'),
          _pair(r'(?<!\w)"(?=\S)', rf'(?<=\S)[{RD}"](?!\w)', '"' + LD + RD), _pair(RD, RD, LD + RD),
          _pair(LA, RA, LA + RA), _pair(RA, LA, LA + RA), _pair(LSA, RSA, LSA + RSA)]
OPENING = re.compile(rf'[{LD}{LOWD}{LA}](?=\S)|(?<!\w)"(?=\w)')
SINGLE = [(re.compile(rf"(?<!\w){LOWS}(?=\S)"), re.compile(LS), LOWS),
          (re.compile(rf"(?<!\w){LS}(?=\S)"), re.compile(rf"(?<=\S){RS}(?!\w)"), LS),
          (re.compile(r"(?<!\w)'(?=\S)"), re.compile(r"(?<=\S)'(?!\w)"), None)]
LOWER_NEXT = re.compile(r"\s+[a-z]")
BLOCK = re.compile(r"(?:^[ \t]*>[^\n]*(?:\n|\Z))+", re.M)
TAG = re.compile(r"</?(a|abbr|b|cite|code|em|i|mark|q|s|small|span|strong|sub|sup|u)\b[^<>]*>|<[^<>]+>", re.I)


def fold(text):
    return re.sub(r"\s+", " ", text).strip()


def normalise(text):
    # Built from code points so the source holds no typographic characters.
    table = {chr(0x2018): "'", chr(0x2019): "'", chr(0x201C): '"', chr(0x201D): '"', chr(0x2013): "-",
             chr(0x2014): "-", chr(0x00A0): " "}
    for a, b in table.items():
        text = text.replace(a, b)
    return re.sub(r"\s+", " ", text)


def _single(text):
    """Spans in single quote marks. A plural's apostrophe (teams' plan) is not taken for the closing mark if a later one fits."""
    for opening, closing, again in SINGLE:
        pos, limits = 0, [-1, -1 if again else len(text)]
        while True:
            start = opening.search(text, pos)
            if not start:
                break
            for i, mark in enumerate(("\n\n", again)):  # where the search stops, looked up again only once it is passed
                if mark and limits[i] < start.end():
                    limits[i] = text.find(mark, start.end())
                    limits[i] = len(text) if limits[i] < 0 else limits[i]
            found = None
            for found in closing.finditer(text, start.end(), min(limits)):
                if not (text[found.start() - 1] in "sS" and LOWER_NEXT.match(text, found.end())):
                    break
            if found:
                yield start.start(), found.end(), text[start.end():found.start()]
            pos = found.end() if found else max(start.end(), min(limits))


class Outer:
    """The outermost spans so far, sorted and never crossing. Lookups by bisect keep a book-length draft quick."""

    def __init__(self):
        self.starts, self.ends = [], []

    def touching(self, start, end):
        return bisect.bisect_right(self.ends, start), bisect.bisect_left(self.starts, end)

    def crossed(self, start, end):
        """True when a span overlaps this one without lying wholly inside it."""
        lo, hi = self.touching(start, end)
        return lo < hi and (self.starts[lo] < start or self.ends[hi - 1] > end)

    def add(self, start, end):
        lo, hi = self.touching(start, end)
        self.starts[lo:hi], self.ends[lo:hi] = [start], [end]


def scan(draft):
    """(blocks, inline spans, marks that are opened and never closed). Every text has its white space folded."""
    blocks = []

    def take(m):
        lines = [re.sub(r"^[ \t]*(?:>[ \t]?)+", "", ln).strip() for ln in m.group(0).splitlines()]
        for part in "\n".join(lines).split("\n\n"):
            if part.strip():
                blocks.append([ln for ln in part.splitlines() if ln.strip()])
        return "\n" * m.group(0).count("\n")

    text = BLOCK.sub(take, draft.replace("\r\n", "\n"))
    spans, kept = [], Outer()
    for rx in DOUBLE:
        for m in rx.finditer(text):
            if not kept.crossed(m.start(), m.end()):
                spans.append((m.start(), m.end(), m.group(1)))
                kept.add(m.start(), m.end())
    spans += list(_single(text))
    outer, reach = [], -1
    for s in sorted({s[:2]: s for s in spans}.values(), key=lambda s: (s[0], -s[1])):
        if s[1] > reach:  # not wholly inside an earlier span
            outer.append(s)
            reach = s[1]
    starts, high = [s[0] for s in outer], []
    for s in outer:
        high.append(max(s[1], high[-1] if high else 0))

    def inside(pos):
        i = bisect.bisect_right(starts, pos) - 1
        return i >= 0 and pos < high[i]

    lost = [fold(text[m.start():m.start() + 60]) for m in OPENING.finditer(text) if not inside(m.start())]
    return blocks, [fold(s[2]) for s in outer], lost


def quotations(draft, min_words=3):
    blocks, spans, _ = scan(draft)
    return [q for q in spans + [fold(" ".join(b)) for b in blocks] if len(q.split()) >= min_words]


def read_text(path):
    """UTF-8 with or without a byte order mark, or UTF-16 with one."""
    raw = Path(path).read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", errors="replace")


def say(text):
    """Text from a draft or a source on the screen: no control codes and no invisible characters."""
    print("".join(c for c in text if c == "\n" or unicodedata.category(c) not in ("Cc", "Cf", "Cs")))


def load_sources(folder, skipped=None, draft=None):
    """{path: text}. draft is the path of the draft: that file and a copy of it are no source, and it is said."""
    texts, own = {}, fold(read_text(draft)) if draft else ""
    for p in sorted(Path(folder).rglob("*")):
        if not p.is_file() or p.name.startswith("."):
            continue
        if p.suffix.lower() not in TEXT_SUFFIXES:
            if skipped is not None:
                skipped.append(p.name)
            continue
        text = read_text(p)
        if draft and (p.samefile(draft) or (own and fold(text) == own)):
            say(f"left out, it is the draft itself: {p}")
            continue
        if p.suffix.lower() in MARKUP:  # what a reader sees: entities decoded, inline tags gone, other tags a space
            text = html.unescape(TAG.sub(lambda m: "" if m.group(1) else " ", text)) + "\n\n" + html.unescape(text)
        texts[str(p)] = text
    return texts


def found_in(needle, text):
    """Whole words only, so "the plan" is not found inside "breathe planet"."""
    word = re.compile(r"\w")
    at = text.find(needle)
    while at >= 0:
        end = at + len(needle)
        cut_before = needle[:1].isalnum() and at > 0 and word.match(text[at - 1])
        cut_after = needle[-1:].isalnum() and end < len(text) and word.match(text[end])
        if not cut_before and not cut_after:
            return True
        at = text.find(needle, at + 1)
    return False


def _bare(lines):
    text = fold(" ".join(lines))
    marked = len(text) > 2 and text[0] in LD + LOWD + LA + '"' and text[-1] in RD + LD + RA + '"'
    return text[1:-1] if marked else text


def check(draft, sources, norm=False, min_words=3):
    """Return a list of (quotation, source path or None)."""
    prep = (lambda t: normalise(t).strip()) if norm else fold
    srcs = {k: prep(v) for k, v in sources.items()}

    def where(q):
        return next((k for k, v in srcs.items() if found_in(prep(q), v)), None)

    blocks, spans, _ = scan(draft)
    out = [(q, where(q)) for q in spans if len(q.split()) >= min_words]
    for lines in blocks:
        bare, first, last = _bare(lines), _bare(lines[:-1]), fold(lines[-1])
        if len(bare.split()) < min_words:
            continue
        names = last[:1].isupper() or last[:1] in "-~" + chr(0x2013) + chr(0x2014)
        if not where(bare) and names and len(first.split()) >= min_words and where(first):
            out.append((first, where(first)))  # the last line may name who said it
            if len(last.split()) < min_words:
                continue
            bare = last
        out.append((bare, where(bare)))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("draft")
    ap.add_argument("--sources", default="sources", help="folder of saved source texts (default: sources)")
    ap.add_argument("--normalise", action="store_true", help="treat curly and straight quotes and dashes as equal")
    ap.add_argument("--min-words", type=int, default=3, help="shorter quoted spans are treated as terms, not quotations")
    a = ap.parse_args(argv)
    if not Path(a.draft).is_file() or not Path(a.sources).is_dir():
        print("draft file and sources folder must both exist", file=sys.stderr)
        return 2
    skipped = []
    draft, sources = read_text(a.draft), load_sources(a.sources, skipped, a.draft)
    if skipped:
        say(f"not read, no text file: {', '.join(skipped)}. Save the text of these as .txt")
    if not draft.strip():
        say(f"nothing was checked: {a.draft} is empty")
        return 2
    if not any(t.strip() for t in sources.values()):
        say(f"nothing was checked: no readable text under {a.sources}")
        return 2
    results = check(draft, sources, a.normalise, a.min_words)
    missing = [q for q, hit in results if not hit]
    for q, hit in results:
        say(f"{'ok     ' if hit else 'MISSING'} \"{q[:80]}\"" + (f"  ({hit})" if hit else ""))
    blocks, spans, lost = scan(draft)
    for q in lost:
        say(f"UNCLOSED quote mark, not checked: {q}")
    short = [q for q in spans + [fold(' '.join(b)) for b in blocks] if len(q.split()) < a.min_words]
    if short:
        say(f"{len(short)} quoted span(s) under {a.min_words} words not checked")
    say(f"{len(results)} quotation(s), {len(missing)} not found in {a.sources}")
    return 1 if missing or lost else 0


if __name__ == "__main__":
    sys.exit(main())
