#!/usr/bin/env python3
"""Trace every figure in a draft to a line in a saved source and redo the sums. Standard library only, no network.

Percentages, money, dates, years and plain numbers are read in the ways people write them: 1,234.50 and 1.234,50,
35 % and 35 percent, 1.2 million and 1,200,000, 3 May 2026 and 2026-05-03. The draft itself and a copy of it never count as a
source. An older version of the draft in the sources folder does count: keep drafts out of it.

Usage:
  python3 number_check.py draft.md --sources sources/

  OK          the figure is in a source, in a line that shares a word with your sentence or the one before
  ROUNDED     a source has the exact figure and yours is that figure rounded
  WORKED OUT  not in a source, but it follows from two other figures in your sentence that are. The sum is shown
  LOOK        in a source, but in a line that shares no word with your sentence: is it about the same thing?
  NOT FOUND   in no source. When two figures in the sentence give another result, that result is shown

Exit 0 when nothing is NOT FOUND (LOOK rows still need your eyes), 1 when a figure is NOT FOUND, 2 when nothing was checked.
"""
import argparse
import bisect
import datetime as dt
import re
import sys
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import quote_check as qc  # noqa: E402

MONTHS = {m: i for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split(), 1)}
MONTH = r"(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?"
DATES = [re.compile(r"\b(?P<y>(?:19|20)\d\d)-(?P<m>\d\d)-(?P<d>\d\d)(?!\d)"),
         re.compile(rf"\b(?P<d>\d{{1,2}})(?:st|nd|rd|th)?\s+(?P<m>{MONTH})(?:,?\s+(?P<y>(?:19|20)\d\d))?\b", re.I),
         re.compile(rf"\b(?P<m>{MONTH})\s+(?P<d>\d{{1,2}})(?:st|nd|rd|th)?(?!\d)(?:,?\s+(?P<y>(?:19|20)\d\d))?\b", re.I)]
SCALE = {"k": 3, "thousand": 3, "m": 6, "mn": 6, "million": 6, "bn": 9, "b": 9, "billion": 9, "lakh": 5, "crore": 7}
CURRENCY = "$" + "".join(chr(c) for c in (0x20AC, 0xA3, 0x20B9, 0xA5))
SPACES = "[" + "".join(chr(c) for c in (0x20, 0xA0, 0x202F, 0x2009)) + "]"
NUMBER = re.compile(
    rf"(?<![\w.,])(?P<cur>[{CURRENCY}]{SPACES}?)?(?P<n>\d{{1,3}}(?:{SPACES}\d{{3}})+(?!\d)(?:[.,]\d+)?|\d+(?:[.,']\d+)*)"
    rf"(?:{SPACES}?(?P<pct>%|percent\b|per{SPACES}cent\b|pct\b)|-?{SPACES}?(?P<scale>thousand|million|billion|lakh|crore|mn|bn)\b"
    rf"|(?P<short>[kmb])(?!\w)|[^\W\d_]{{1,4}})?(?![\w])", re.I)
IN_WORDS = re.compile(r"\b(?:half|a third|two thirds|a quarter|three quarters|twice|double[ds]?|tripled?|most|majority|dozens?|hundreds|thousands|millions"
                      r"|(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)(?:-\w+)?"
                      r"\s+(?:percent|per cent|times|hours?|minutes?|days?|weeks?|months?|years?|people|teams|customers|companies))\b", re.I)


CHANGE = re.compile(r"\W*\b(?:up|down|drop(?:ped|s)?|f[ae]ll(?:en|s)?|r[io]se[sn]?|grew|grow(?:n|s|th)?|increased?|decreased?|gain(?:ed)?"
                    r"|cut|reduc\w+|more|less|fewer|higher|lower|faster|slower)\b(?! of the| of all)", re.I)
ORDER = ("NOT FOUND", "LOOK", "WORKED OUT", "ROUNDED", "OK")


def readings(raw):
    """Every value the digits can mean: 1.234 is 1.234 in London and 1234 in Berlin."""
    s = re.sub(r"[^\d.,]", "", raw)
    seps = [c for c in s if c in ".,"]
    if not seps:
        return {Decimal(s)}
    last = max(s.rfind("."), s.rfind(","))
    whole, tail = re.sub(r"[.,]", "", s[:last]), s[last + 1:]
    if len(set(seps)) == 2:
        return {Decimal(f"{whole}.{tail}")}
    if len(seps) > 1:
        return {Decimal(whole + tail)}
    out = {Decimal(f"{whole}.{tail}")}
    return out | {Decimal(whole + tail)} if len(tail) == 3 and whole.strip("0") else out


def clean(text):
    """What a reader sees: no code, link targets, front matter or list numbers. Line breaks stay, so line numbers hold."""
    def blank(m):
        return re.sub(r"[^\n]", " ", m.group(0))
    text = text.replace("\r\n", "\n")
    text = re.sub(r"\A---\n.*?\n---\n", blank, text, flags=re.S)
    text = re.sub(r"^(```|~~~).*?^\1", blank, text, flags=re.S | re.M)
    text = re.sub(r"`[^`\n]*`|\]\([^)\n]{0,2000}\)|https?://[^\s)>\]]+|<!--(?:(?!<!--).)*?-->|<[^<>\n]+>|\[\^?\d+\]|\b24/7\b", blank, text, flags=re.S)
    return re.sub(r"^[ \t]*(?:#+[ \t]*)?\d{1,3}[.)](?=[ \t])", blank, text, flags=re.M)


def figures(text):
    """Figures in order: start, end, shown text, kind and values."""
    out, taken = [], qc.Outer()
    for rx in DATES:
        for m in rx.finditer(text):
            lo, hi = taken.touching(*m.span())
            if lo < hi:
                continue
            month = m["m"]
            month = int(month) if month.isdigit() else MONTHS[month[:3].lower()]
            try:
                dt.date(int(m["y"] or 2024), month, int(m["d"]))
            except ValueError:
                continue
            taken.add(*m.span())
            out.append({"at": m.start(), "end": m.end(), "text": qc.fold(m.group(0)), "kind": "date",
                        "values": {(int(m["y"]) if m["y"] else None, month, int(m["d"]))}})
    dates = list(zip(taken.starts, taken.ends))
    i = 0
    for m in NUMBER.finditer(text):
        while i < len(dates) and dates[i][1] <= m.start():
            i += 1
        if i < len(dates) and dates[i][0] < m.end():
            continue
        power = SCALE.get((m["scale"] or m["short"] or "").lower(), 0)
        values = {v * (Decimal(10) ** power) for v in readings(m["n"])}
        kind = "percent" if m["pct"] else "money" if m["cur"] else "number"
        change = CHANGE.search(text[max(0, m.start() - 30):m.start()].rsplit(".", 1)[-1]) or CHANGE.match(text[m.end():m.end() + 14])
        out.append({"at": m.start(), "end": m.end(), "text": qc.fold(m.group(0)), "kind": kind, "values": values, "change": bool(change),
                    "step": step(m["n"], power, kind)})
    return sorted(out, key=lambda f: f["at"])


def step(raw, power, kind):
    """The rounding step of a figure as written: 12,000 to the thousand, 3.5 to the tenth, 35% to the point."""
    tail = re.search(r"[.,](\d+)$", raw)
    if tail and len(tail.group(1)) != 3:
        return Decimal(10) ** (power - len(tail.group(1)))
    digits = re.sub(r"\D", "", raw)
    zeros = 0 if kind == "percent" else len(digits) - len(digits.rstrip("0"))
    return Decimal(10) ** (power + max(0, min(zeros, len(digits) - 2)))  # 400 to the ten, never to the hundred


def words(text):
    """Word stems of four letters and more in any script, so report and reports count as one."""
    return {w[:5] for w in re.findall(r"[^\W\d_]{4,}", text.casefold())}


def sentence(text, start, end):
    a = max((m.end() for m in re.finditer(r"\n[ \t]*\n|[.!?][\"')\]]*\s|^", text[max(0, start - 600):start])), default=0)
    b = re.search(r"\n[ \t]*\n|[.!?][\"')\]]*(?:\s|$)", text[end:end + 600])
    return max(0, start - 600) + a, end + (b.start() if b else min(600, len(text) - end))


def read_sources(folder, skipped=None, draft=None):
    """Lines of each source with their figures. The draft itself is no source."""
    lines = []
    for path, text in qc.load_sources(folder, skipped, draft).items():
        name = Path(path).relative_to(folder).as_posix()
        for no, line in enumerate(text.splitlines(), 1):
            found = figures(line)
            if found:
                lines.append({"where": f"{name}:{no}", "line": qc.fold(line), "words": words(line), "figures": found})
    return lines


def index(lines):
    by = {}
    for ln in lines:
        for f in ln["figures"]:
            for v in f["values"]:
                by.setdefault(v, []).append((f, ln))
    return by


def same(f, by):
    """Source lines that carry this figure."""
    hits = []
    for v in f["values"]:
        if f["kind"] == "date":
            hits += [h for k, hs in by.items() if isinstance(k, tuple) and k[1:] == v[1:] and None in (k[0], v[0]) or k == v for h in hs]
            continue
        hits += [h for h in by.get(v, []) if (h[0]["kind"] == "percent") <= (f["kind"] == "percent")]
        if f["kind"] == "percent":
            hits += [h for h in by.get(v / 100, []) if h[0]["kind"] == "number"]
        elif v == v.to_integral_value() and 1900 <= v <= 2099:
            hits += [h for k, hs in by.items() if isinstance(k, tuple) and k[0] == v for h in hs]
    return hits


class _After:
    def __lt__(self, other):
        return False


AFTER = _After()


def rounded(f, values):
    """Source figures that give this one when rounded the way it is written."""
    if f["kind"] == "date":
        return []
    v = max(f["values"])
    if v < 11 and f["step"] == 1 and f["kind"] == "number":
        return []
    # bisect takes a key only from Python 3.10 on. A (size,) sorts before every (size, figure), a (size, AFTER) behind it.
    near = values[bisect.bisect_left(values, (v - f["step"] / 2,)):bisect.bisect_right(values, (v + f["step"] / 2, AFTER))]
    return [h for s, h in near if s != v and (h[0]["kind"] == "percent") == (f["kind"] == "percent")]


def sums(a, b):
    """What two figures give as a percentage: (value, how)."""
    out = []
    if a:
        out.append(((b - a) / a * 100, f"change from {show(a)} to {show(b)}"))
    if a and b:
        out.append((min(a, b) / max(a, b) * 100, f"{show(min(a, b))} of {show(max(a, b))}"))
    return out


def show(v):
    return f"{v.normalize():,f}"


def judge(f, around, sent_words, by, values):
    hits = same(f, by)
    near = [h for h in hits if h[1]["words"] & sent_words]
    if near:
        return "OK", max(near, key=lambda h: len(h[1]["words"] & sent_words))[1], ""
    close = [h for h in rounded(f, values) if h[1]["words"] & sent_words]
    if close:
        return "ROUNDED", close[0][1], f"the source says {close[0][0]['text']}"
    pairs = [(x, y) for i, x in enumerate(around) for y in around[i + 1:]] if len(around) <= 4 else []
    known = {id(x) for x in around if same(x, by) or rounded(x, values)}
    options = [(v, how, {id(x), id(y)} <= known) for x, y in pairs
               for v, how in sums(max(x["values"]), max(y["values"]))] if f["kind"] == "percent" else []
    fits = [(how, v) for v, how, both in options if both and abs(abs(v) - max(f["values"])) <= f["step"] / 2]
    if fits and not (f["change"] and not fits[0][0].startswith("change")):  # a share is no drop: 38 of 66 left is a fall of 42%
        other = [f"{how} = {float(v):.1f}%" for v, how, both in options if both and how != fits[0][0]]
        return "WORKED OUT", None, fits[0][0] + (f" (and {other[0]})" if len(options) == 2 and other else "")
    if f["kind"] != "percent" and f["kind"] != "date":
        for x, y in pairs:
            a, b = max(x["values"]), max(y["values"])
            if x["kind"] != "percent" and y["kind"] != "percent" and {id(x), id(y)} <= known:
                for value, how in ((a + b, f"{show(a)} + {show(b)}"), (abs(a - b), f"{show(max(a, b))} - {show(min(a, b))}")):
                    if value in f["values"]:
                        return "WORKED OUT", None, how
    if hits and not fits:
        return "LOOK", hits[0][1], ""
    hint = "; ".join(f"{how} = {float(value):+.1f}%" if how.startswith("change") else f"{how} = {float(value):.1f}%"
                     for value, how, _ in options if len(pairs) == 1 and abs(value) < 1000)
    return "NOT FOUND", None, hint


def check(draft, lines):
    text = clean(draft)
    by = index(lines)
    values = sorted(((v, h) for v, hs in by.items() if isinstance(v, Decimal) for h in hs), key=lambda x: x[0])
    found, small, out = figures(text), [], []
    for f in found:
        a, b = sentence(text, f["at"], f["end"])
        line = text.count("\n", 0, f["at"]) + 1
        around = [g for g in found if a <= g["at"] < b and g is not f and g["kind"] != "date"
                  and not (g["kind"] == "number" and all(1900 <= v <= 2099 for v in g["values"])) and g["kind"] != "percent"]
        before = sentence(text, a - 2, a - 1)[0] if a > 2 and text[a - 2:a].strip() else a  # "They grew": the noun is one sentence back
        status, src, note = judge(f, around, words(text[before:b]), by, values)
        if status in ("NOT FOUND", "LOOK") and f["kind"] == "number" and f["text"].isdigit() and int(f["text"]) <= 10:
            small.append((line, f["text"]))
            continue
        out.append({"line": line, "text": f["text"], "status": status, "source": src, "note": note,
                    "sentence": qc.fold(text[a:b])})
    in_words = [(text.count("\n", 0, m.start()) + 1, qc.fold(m.group(0))) for m in IN_WORDS.finditer(text)]
    return out, small, in_words


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("draft")
    ap.add_argument("--sources", default="sources", help="folder of saved source texts (default: sources)")
    a = ap.parse_args(argv)
    if not Path(a.draft).is_file() or not Path(a.sources).is_dir():
        print("draft file and sources folder must both exist", file=sys.stderr)
        return 2
    skipped = []
    draft, lines = qc.read_text(a.draft), read_sources(a.sources, skipped, a.draft)
    if skipped:
        qc.say(f"not read, no text file: {', '.join(skipped)}. Save the text of these as .txt")
    if not draft.strip():
        qc.say(f"nothing was checked: {a.draft} is empty")
        return 2
    rows, small, in_words = check(draft, lines)
    for r in sorted(rows, key=lambda r: ORDER.index(r["status"])):
        ok = r["status"] == "OK"
        note = r["source"]["where"] if ok else r["note"]
        qc.say(f"{r['status']:<10}  {r['text']}  (line {r['line']})" + (f"  {note}" if note else ""))
        if not ok:
            qc.say(f"            you wrote: {r['sentence'][:110]}")
            if r["source"]:
                qc.say(f"            {r['source']['where']}: {r['source']['line'][:110]}")
    if small:
        print("Small numbers in no source, count them yourself: " + ", ".join(f"{t} (line {n})" for n, t in small))
    if in_words:
        print("Amounts in words, not looked up: " + ", ".join(f"{t} (line {n})" for n, t in in_words))
    if not rows:
        qc.say(f"nothing was checked: no figure to look up in {a.draft}")
        return 2
    counts = {s: sum(r["status"] == s for r in rows) for s in ORDER}
    qc.say(f"{len(rows)} figure(s) in {a.draft}: " + ", ".join(f"{n} {s.lower()}" for s, n in counts.items() if n)
          + ("" if lines else f". No source under {a.sources} holds a figure"))
    return 1 if counts["NOT FOUND"] else 0


if __name__ == "__main__":
    sys.exit(main())
