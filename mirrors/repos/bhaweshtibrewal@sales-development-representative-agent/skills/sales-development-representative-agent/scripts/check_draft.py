#!/usr/bin/env python3
"""The last step before you show a draft: does a name, number, date, quote or address in it go against what they gave you?
Standard library only, reads only, no network. This one file is the same in every agent that carries it: a test compares its sha256.

    python3 check_draft.py draft.md mail.txt list.csv       the files you name
    python3 check_draft.py draft.md input/                  a folder: only .txt .md .csv .html .eml .json .docx in it and below it. Nothing
                                                            whose name or folder starts with a dot, no links to files elsewhere
    python3 check_draft.py draft.md mail.txt work.txt       work.txt, only when you want it: sums to check, one in a line

READ   lists each file it has read. NOT READ names what it left out.
FIX    looks like a slip: a name or number one letter or digit away from theirs, a wrong weekday, a wrong sum, words put into
       somebody's mouth, an address nobody gave you. Mend the draft, run again.
COUNTED  a text whose label names a limit ("Leaflet, max 80 words:", "Mail (half a page)") or that a limit in their files speaks of. Over it
       is a FIX. LIMIT is one that fits no label of yours: write it into the label of the text it is for. Save their message too, limits stand there.
YOURS  is in no file and no simple sum of them, so it comes from you: your price, your date, a longer sum. Nothing to mend if it is
       right and the answer says that it is yours. In work.txt "8 * 52 = 416" is worked out for you, "mine: 479, my price" is known.

It does NOT know whether a right number stands beside the right name, whether something is missing, whether a file is right or
whether the advice is good. Exit 0 no FIX, 1 FIX, 2 nothing was checked.
"""
from __future__ import annotations

import csv
import difflib
import html
import io
import itertools
import re
import sys
import unicodedata
import zipfile
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

NUM = r"\d{1,3}(?:[.,'’   ]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d+)?"
FREE = re.compile(rf"(?<![\w.,/#§-])(?:{NUM})(?![\w/]|[.,:]\d|-\d)")
MONTHS = {m: i for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split(), 1)}
MON = r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b"
DATES = [re.compile(r"\b(?P<y>\d{4})-(?P<m>\d\d)-(?P<d>\d\d)(?!\d)"), re.compile(r"\b(?P<d>\d{1,2})[./](?P<m>\d{1,2})[./](?P<y>\d{4})\b"),
         re.compile(rf"\b(?P<d>\d{{1,2}})(?:st|nd|rd|th|\.)?(?: of)? (?P<n>{MON}),?(?: (?P<y>\d{{4}})\b)?", re.I),
         re.compile(rf"\b(?P<n>{MON}) (?P<d>\d{{1,2}})(?:st|nd|rd|th)?\b(?![:.,]\d)(?:,? (?P<y>\d{{4}})\b)?", re.I)]
WEEK = "monday tuesday wednesday thursday friday saturday sunday".split()
DAY = re.compile(r"\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*\.?,?\s+(?:the )?$")
UNITS = set("days weeks months years hours minutes percent euro euros dollars francs shillings pounds rupees kronor dollar cent cents through with from until that were have which when more less each only after before than them they this into over".split())
SUM = re.compile(rf"((?:{NUM})\s?%?(?:\s*[-+*/x×÷−]\s*(?:{NUM})\s?%?)+)\s*=\s*(?:[^\d\s-]{{1,4}} ?)?(-?(?:{NUM}))")
QUOTE = re.compile("[\"“„«]([^\"“”„«»\n]{12,600})[\"”“»]")
SAID = re.compile(r"(?i)\b(?:(?<!\bit )says|said|(?<!\bI )wrote|writes|told|according to)\b")
NEW = re.compile(r"(?i)\b(?:new|write|better|instead|change[ds]?|correct(?:ed)?|replace)\b|→|->|\b(?:say|use|put|paste|now|true|to)\W*$")
ADDRESS = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\bhttps?://[^\s)>\]]+|\bwww\.[^\s)>\]]+")
COUNTED = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split()
# words with a capital that are no names of theirs
COMMON = set(WEEK) | set("january february march april june july august september october november december english german french spanish italian dutch danish swedish swahili portuguese "
                         "europe european germany austria switzerland france spain italy excel whatsapp google instagram facebook linkedin email internet christmas easter dear hello subject regards".split())


# a limit: "max 80 words", "about 40 words", "30 of 50 characters", "half a page"
UNIT = r"(words?|w\u00f6rter|worte|mots|palabras|parole|woorden|characters?|chars?|zeichen|caract\u00e8res|caracteres|caratteri|tekens)\b"
LIMIT = re.compile(rf"(?<![\w.,/-])(\d{{1,3}}(?:[.,']\d{{3}})+|\d+|twenty|thirty|forty|fifty|sixty|eighty|a hundred)[ -]?{UNIT}|\b(half a page|half-page)\b", re.I)
ATMOST = r"max\w*\.?|limit\w*(?: is| of)?|at most|up to|under|below|within|(?:no|not) (?:more|longer) than|(?:less|fewer|shorter) than"
ABOUT = r"about|around|roughly|approx\w*\.?|circa|ca\.?|like|~|\u2248"
BARE = re.compile(rf"\b(?:{ATMOST})\W{{0,2}}(\d+)\b(?![ -]?{UNIT})", re.I)
LABEL = re.compile(r"\s*(?:>\s*)?(?:[-*]\s+|\d+[.)]\s+)?(?:#{1,6}\s+(?P<h>.+)|\*\*(?P<b>[^*]+)\*\*:?(?P<p>\s*\([^)]*\))?:?(?P<rest>.*)|(?P<t>[^.!?|*]{3,90}(?::|\)))\s*)$")


UMLAUT = str.maketrans({"a": "ae", "o": "oe", "u": "ue"})


def fold(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", text.lower().translate(str.maketrans("øłß’", "ols'"))) if not unicodedata.combining(c))


def words(text: str) -> list[str]:
    return re.findall(r"[^\W_]+", fold(text))


def read(path: Path) -> str:
    raw = path.read_bytes()
    if path.suffix.lower() == ".docx":
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            if z.getinfo("word/document.xml").file_size > 50_000_000:
                raise ValueError("too large")
            return html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"</w:p>", "\n", z.read("word/document.xml").decode("utf-8", "replace"))))
    wide = raw[:2] in (b"\xff\xfe", b"\xfe\xff")
    if raw[:4] == b"%PDF" or b"\0" in raw[:4000] and not wide:
        raise ValueError("not a text file")
    text = raw.decode("utf-16" if wide else "utf-8-sig", "replace")
    return html.unescape(re.sub(r"<[^>]+>", " ", text)) if re.search(r"(?i)<(html|body)\b", text[:3000]) else text


def values(text: str) -> set[float]:
    """What a written number can mean: 1.234 is 1234 for one reader and 1.234 for another."""
    t = re.sub(r"['’ \u00a0\u202f]", "", text)
    if "." in t and "," in t:
        t = t.replace(",", "") if t.rfind(".") > t.rfind(",") else t.replace(".", "").replace(",", ".")
    elif m := re.fullmatch(r"\d{1,3}([.,])\d{3}((?:\1\d{3})*)", t):
        return {float(re.sub(r"[.,]", "", t))} | ({float(t.replace(",", "."))} if not m[2] else set())
    return {float(t.replace(",", "."))}


def places(text: str) -> int:
    m = re.search(r"[.,](\d{1,2})$", text)
    return len(m[1]) if m else 0


def dates(text: str):
    for rx in DATES:
        for m in rx.finditer(text):
            g = m.groupdict()
            month, day = int(g["m"]) if g.get("m") else MONTHS[g["n"][:3].lower()], int(g["d"])
            if month <= 12 and 1 <= day <= 31 and g.get("n") not in ("may", "mar", "march"):  # "this 3 may cost"
                yield m, int(g["y"]) if g.get("y") else None, month, day


def weekday(y: int, m: int, d: int) -> str | None:
    try:
        return WEEK[date(y, m, d).weekday()]
    except ValueError:
        return None


def weekdays(text: str) -> list[tuple[str, int, int]]:
    """Each "Monday 9 November" of a text."""
    out = []
    for line in text.splitlines():
        for m, _, month, day in dates(line):
            if x := DAY.search(line[:m.start()]):
                out.append((next(w for w in WEEK if w.startswith(x[1].lower())), month, day))
    return out


def right_sum(m: re.Match) -> bool:
    if re.search(r"[-+*/x×÷−=(]\s*[^\d\s\w]?$|\b(?:x|times|by)\s$", m.string[:m.start()]):  # only the end of a longer sum
        return True
    parts = re.findall(rf"[-+*/]|(?:{NUM})\s?%?", re.sub(r"[x×]", "*", m[1]).replace("÷", "/").replace("−", "-"))
    scale = re.match(r"\s?(k|thousand|m|mn|mio|million|bn|billion)\b", m.string[m.end():], re.I)
    scale = {"k": 1e3, "t": 1e3, "m": 1e6, "b": 1e9}[scale[1][0].lower()] if scale else 1
    said, near = {v * scale for v in values(m[2].lstrip("-"))}, (0.5 * 10 ** -places(m[2]) + 1e-6) * scale
    for pick in (0, -1):  # 1,234.50 or 1.234,50
        try:
            nums = [sorted(values(p.rstrip("% ")))[pick] / (100 if "%" in p else 1) for p in parts[::2]]
            terms = [nums[0]]
            for op, n in zip(parts[1::2], nums[1:]):  # times and divided first
                if op in "+-":
                    terms.append(n if op == "+" else -n)
                else:
                    terms[-1] = terms[-1] * n if op == "*" else terms[-1] / n
            got = abs(sum(terms))
        except ZeroDivisionError:
            continue
        if any(abs(got - s) <= near or abs(got * 100 - s) <= near for s in said):
            return True
    return False


def cells(text: str) -> str:
    """A CSV with " | " between the cells, so that 22,19 is two numbers."""
    return "\n".join(" | ".join(r) for r in csv.reader(io.StringIO(text), delimiter=max(",;\t", key=text.split("\n", 1)[0].count)) if any(r))


def tables(text: str) -> set[float]:
    """What somebody can count in a CSV: rows, rows for each value or pair of values, the total of a column, also for each value."""
    rows = [r.split(" | ") for r in text.split("\n")]
    if len(rows) < 3 or len(rows[0]) < 2:
        return set()
    cols, out = list(itertools.zip_longest(*rows[1:], fillvalue="")), {float(len(rows) - 1)}
    kinds = [c for c in cols if 1 < len(set(c)) <= 60]
    for c in kinds:
        n = Counter(c)
        out |= {float(v) for v in n.values()} | {float(a + b) for a, b in itertools.combinations(n.values(), 2)}
        for d in kinds:
            two = Counter(zip(c, d))
            out |= {float(v) for v in two.values()} | {float(two[a, x] + two[b, x]) for x in set(d) if len(n) <= 12 for a, b in itertools.combinations(n, 2)}
    for c in cols:
        sums = [float(x) if re.fullmatch(r"\s*-?\d+(?:\.\d+)?\s*", x) else 0.0 for x in c]
        if any(sums):
            out |= {round(abs(sum(sums)), 2), round(sum(s for s in sums if s > 0), 2), round(-sum(s for s in sums if s < 0), 2)}
            for k in kinds:
                by: Counter = Counter()
                for key, s in zip(k, sums):
                    by[key] += s
                out |= {round(abs(v), 2) for v in by.values()}
    return out


class Files:
    def __init__(self, texts: dict[str, str]):
        self.work = "\n".join(t for n, t in texts.items() if Path(n).name.lower() == "work.txt")
        self.texts = {n: t for n, t in texts.items() if Path(n).name.lower() != "work.txt"}
        self.all, self.bad, self.yours = "\n".join(self.texts.values()), [], []  # yours: what work.txt calls "mine"
        self.numbers = {v for n in re.findall(NUM, self.all) + re.findall(r"\d+(?:[.,]\d+)?", self.all) for v in values(n)}
        self.numbers |= {float(i) for i, w in enumerate(COUNTED) if re.search(rf"(?i)\b{w}\b", self.all)}
        self.plain = set(self.numbers)
        money = r"[$€£₹]|\b(?:[A-Z]{3}|euros?|kr|dollars?|francs?|pounds?|shillings?|rupees?)\b"
        notes = "\n".join(t for n, t in self.texts.items() if not n.lower().endswith(".csv"))
        self.prices = {v for a, b in re.findall(rf"(?:{money}) ?({NUM})|({NUM}) ?(?:{money})", notes) for v in values(a or b)}
        sheets = [t for n, t in self.texts.items() if n.lower().endswith(".csv")]
        self.numbers |= set().union(*map(tables, sheets))
        self.days = {(y, m, d) for _, y, m, d in dates(self.all)}
        self.days |= {(y, d, m) for x, y, m, d in dates(self.all) if "/" in x[0] and d <= 12}  # 03/04 can be two days
        steps = {(int(n), u[0].lower()) for n, u in re.findall(r"(?i)\b(\d{1,3}) (?:working |business |calendar )?(day|week|month)s?\b", self.all)} | {(1, "d")}
        steps |= {(int(v), "d") for v in re.findall(r"(?m)\| (\d\d)\s*$", self.all)} if re.search(r"(?i)within days|terms|due", self.all) else set()
        self.years = {k[0] for k in self.days if k[0]} | {y for y in map(int, re.findall(r"(?<![\w.,/-])20\d\d(?![\w/]|[.,]\d|-\d)", self.all)) if len(self.all) < 50_000 and y < 2050}
        pairs = [(x, m, d) for t in self.texts.values() for x, m, d in weekdays(t)]
        self.after, self.last = 0, None
        self.sure = bool(self.years) or bool(pairs)  # only then can a weekday be wrong
        if not self.years:  # "today is Monday 9 November": the years in which that is true
            self.years = {y for y in range(2020, 2040) if all(weekday(y, m, d) in (None, x) for x, m, d in pairs)} if pairs else {date.today().year, date.today().year + 1}
        else:
            self.after = max(self.years) + 1
            self.last = max((date(y, m, d) for y, m, d in self.days if y and weekday(y, m, d)), default=None)
            self.years |= {self.after}
        for y, m, d in [(k[0] or max(self.years), *k[1:]) for k in self.days] if len(self.days) < 3000 else []:
            for n, u in steps:
                for sign in (1, -1):
                    try:
                        if u == "m":
                            yy, mm = divmod(y * 12 + m - 1 + sign * n, 12)
                            self.days.add((yy, mm + 1, min(d, 28) if d > 28 else d))
                        else:
                            x = date(y, m, d) + timedelta(days=sign * n * (7 if u == "w" else 1))
                            self.days.add((x.year, x.month, x.day))
                    except (ValueError, OverflowError):
                        pass
        self.quotes = [words(m[1]) for t in self.texts.values() for line in t.splitlines() for m in QUOTE.finditer(line)]
        self.words, self.glued = set(words(self.all)), fold(self.all)
        small = set(re.findall(r"(?<![^\W_])[^\W\d_A-Z][^\W_]*", ADDRESS.sub(" ", self.all)))
        self.names: dict[str, str] = {fold(w): w for w in re.findall(r"(?<![^\W_])[^\W\d_a-z][^\W\d_]{3,}", self.all) if w.lower() not in small and fold(w) not in COMMON}
        self.like = 0.9 if len(self.names) > 0.3 * len(self.words) else 0.8  # German: every noun has a capital
        for line in filter(str.strip, self.work.splitlines()):
            m = SUM.search(line)
            if line.lower().lstrip("-* ").startswith("mine:"):
                self.yours.append(line.split(":", 1)[1].strip())
                self.numbers |= {v for n in re.findall(NUM, line) for v in values(n)}
                self.days |= {(y, a, b) for _, y, a, b in dates(line)}
                self.words |= set(words(line))
            elif m and not right_sum(m):
                self.bad.append(f"work.txt: {m[0].strip()} is wrong")
            elif m and (odd := [n for n in re.findall(NUM, m[1]) if not values(n) & self.numbers and max(values(n)) > 12 and values(n).isdisjoint({52.0, 100.0, 365.0})]):
                self.numbers |= values(m[2].lstrip("-"))
                self.yours.append(f"{m[0].strip()} starts from {odd[0]}")
            elif m:
                self.numbers |= values(m[2].lstrip("-"))

    def near_years(self, month: int, day: int) -> set[int]:
        """The years a day without a year can be in. The one after their last only when that is less than ten months after their last day."""
        far = self.last and weekday(self.after, month, day) and (date(self.after, month, day) - self.last).days > 300
        return self.years - {self.after} if far else self.years

    def slip(self, said: str) -> str:
        """The number of theirs that this one was meant to be: two digits changed over or one that is wrong, missing or doubled. Only long exact numbers:
        3,800 beside 3,600 or 11.49 beside 11.99 is mostly a sum or a price of its own."""
        d, v = digits(max(values(said))), max(values(said))
        for name, text in self.texts.items() if len(d) >= 4 else ():
            for line in text.splitlines():
                for n in re.findall(NUM, line):
                    k = max(values(n))
                    e = digits(k)
                    if 0.5 < v / (k or 1e-9) < 2 and k in self.plain and one_off(d, e):
                        return f"the files have {n.strip()} ({Path(name).name}: {' '.join(line.split())[:90]})"
        return ""


def digits(v: float) -> str:
    return f"{v:.2f}".replace(".", "").rstrip("0")


def one_off(a: str, b: str) -> bool:
    if len(a) == len(b):
        odd = [i for i in range(len(a)) if a[i] != b[i]]
        return len(odd) == 2 and odd[1] == odd[0] + 1 and a[odd[0]] == b[odd[1]] and a[odd[1]] == b[odd[0]] or len(odd) == 1 and len(a) >= 5
    if abs(len(a) - len(b)) == 1 and min(len(a), len(b)) >= 5:
        a, b = sorted((a, b), key=len)
        return any(b[:i] + b[i + 1:] == a for i in range(len(b)))
    return False


def reached(v: float, near: float, line: set[float]) -> bool:
    """One step from numbers that stand in the same line: a sum, a difference, a share, a price times a number, a year of months."""
    for a in line:
        if any(abs(x - v) <= near for x in ((a * 12, a / 12, a * 52, a * 100, a / 100, 100 - a, 1 + a / 100) if a else ())):
            return True
    for a, b in itertools.permutations(line, 2):
        if any(abs(x - v) <= near for x in (a + b, a - b, a * b, a * (100 - b) / 100, a * (100 + b) / 100, a * b / 100)) or b and any(abs(x - v) <= near for x in (a / b, a / b * 100, (a - b) / b * 100)):
            return True
    return False


def check(draft: str, f: Files) -> tuple[list[tuple[str, int]], list[str]]:
    """What goes against the files, and what is in none of them."""
    fix: list[tuple[str, int]] = [(b, 0) for b in f.bad]
    own: list[str] = []
    new_words = False  # inside a table with a column for the new words
    flat = " ".join(words(f.all))
    pieces = [p for p in re.split(r"(?<=[.!?;:])\s+|\n", f.all) if len(p.split()) > 3]
    lower = set(re.findall(r"(?<![^\W_])[^\W\d_A-Z][^\W_]*", draft))
    column: dict[int, dict[int, float]] = {}  # the first number of each cell above, for the total at the end of a table
    for no, line in enumerate(draft.splitlines(), 1):
        for m in ADDRESS.finditer(line):
            a = m[0].rstrip(".,;:")
            if a.lower() not in f.all.lower() + f.work.lower():
                near = difflib.get_close_matches(a, ADDRESS.findall(f.all), 1, 0.6)
                fix.append((f'the address "{a}" is in no file' + (f': did you mean "{near[0]}"?' if near else ""), no))
        rest = re.sub(r"`[^`]*`", lambda m: " " * len(m[0]), ADDRESS.sub(lambda m: " " * len(m[0]), line))
        here = {(m.start(), m.end()): (m, y, mo, d) for m, y, mo, d in dates(rest)}
        for (a, b), (m, y, mo, d) in here.items():
            if any(c <= a and b <= e and (a, b) != (c, e) for c, e in here):
                continue
            day, said = DAY.search(rest[:a]), m[0].strip(" .,")
            real = {w for w in (weekday(yy, mo, d) for yy in ({y} if y else f.near_years(mo, d))) if w}
            if not real:
                fix.append((f"there is no {said}", no))
            elif day and (y or f.sure) and not any(w.startswith(day[1].lower()) for w in real):
                fix.append((f"{said} is a {' or '.join(sorted(w.title() for w in real))}{f' in {y}' if y else ''}, not a {day[0].strip(' ,.')}", no))
            elif not {(y, mo, d), (None, mo, d)} & f.days and (y or not any(k[1:] == (mo, d) for k in f.days)):
                own.append(said + (f" ({max(real).title()})" if len({weekday(y or k, mo, d) for k in f.years}) == 1 and not day and (y or f.sure) else ""))
        for a, b in here:
            rest = rest[:a] + " " * (b - a) + rest[b:]
        for m in SUM.finditer(rest):
            if not right_sum(m):
                fix.append((f"the sum {m[0].strip()} is wrong", no))
        rest = re.sub(r"\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*\.?,? (?:the )?\d{1,2}(?:st|nd|rd|th)?\b(?![.,:]\d)", lambda m: " " * len(m[0]), rest)  # "Thu 19" in a plan
        rest = re.sub(r"^\s*[#>*\-| ]*\d+[.)](?=\s)", lambda m: " " * len(m[0]), rest)
        cells = [m for m in FREE.finditer(rest)]
        known = {v for m in cells for v in values(m[0]) if v in f.numbers or v <= 12}
        if not line.lstrip().startswith("|"):
            column = {}
        for m in cells:
            ways, col = values(m[0]), rest[:m.start()].count("|")
            after = re.match(r"[ -]?(%|percent|[^\W\d_]+)?", rest[m.end():])[1] or ""
            near = 0.5 * 10 ** -places(m[0]) + 1e-6
            ok = bool(ways & f.numbers) or max(ways) <= 12 and max(ways) == int(max(ways)) and after not in ("%", "percent") or after.lower() in ("words", "characters") \
                or max(ways) in (15, 20, 30) and after.lower().startswith("min") or 1990 <= max(ways) <= 2100 and any(abs(max(ways) - y) <= 1 for y in f.years) \
                or any(abs(v - w) <= near for v in ways for w in f.numbers if near >= 0.5 and w != int(w) or near > 0.01 and w != round(w, 1)) \
                or any(reached(v, near, known - ways) or any(abs(a * b - v) <= near for a in known - ways for b in f.prices) for v in ways) or any(abs(sum(column.get(col, {}).values()) - v) <= 0.011 for v in ways)
            if ok:
                column.setdefault(col, {}).setdefault(no, max(ways & f.numbers or ways))
                known |= ways
                f.numbers |= {v for v in ways if v > 12}
            elif near_one := f.slip(m[0]):
                fix.append((f'the number "{m[0].strip()}": {near_one}. Yours? "mine: {m[0].strip()}, why" in work.txt', no))
            else:
                own.append(m[0].strip())
        if not line.lstrip().startswith("|"):
            new_words = False
        elif re.search(NEW, line) and not QUOTE.search(line):
            new_words = True
        for m in QUOTE.finditer(line):
            said = words(m[1])
            if len(said) < 4 or all(" ".join(words(p)) in flat for p in re.split(r"\[?\.\.\.\]?|…", m[1])) or " ".join(said) in " ".join(words(f.work)):
                continue
            best, near = 0.0, ""
            for p in pieces:
                w = words(p)
                r = max((difflib.SequenceMatcher(None, said, w[i:i + len(said) + 1], autojunk=False).ratio() for i in range(0, max(1, len(w) - len(said) + 1), 2)), default=0) if set(said) & set(w) else 0
                if r > best:
                    best, near = r, p
            if draft.count(m[1]) > 1:  # it stands in the draft as a text of its own, "the page says" is about that one
                continue
            theirs = max((difflib.SequenceMatcher(None, said, w, autojunk=False).ratio() for w in f.quotes if set(said) & set(w)), default=0) >= 0.8  # somebody's words, also on a page
            told = theirs or SAID.search(line[:m.start()][-25:]) and not re.search(r"(?i)\b(?:anyone|anybody|nobody|never|you) (?:says?|said|wrote|writes) $", line[:m.start()]) or re.match(r"[,.]? ?(?:says|said|wrote|writes)\b", line[m.end():])
            if best >= 0.8 and (told or not (new_words or re.search(NEW, line[:m.start()][-60:]))):  # a better sentence is not a wrong quote
                fix.append((f'not word for word: "{m[1][:80]}". The file says: "{" ".join(near.split())[:200]}"', no))
            elif told:
                fix.append((f'nobody says this in the files: "{m[1][:80]}"', no))
        for m in re.finditer(r"(?<![^\W_])[^\W\d_a-z][^\W\d_]{3,}", re.sub(r"['’]s\b", "  ", ADDRESS.sub(lambda m: " " * len(m[0]), line))):
            w = fold(m[0])
            if w in f.words or w in COMMON or w in f.glued or w.translate(UMLAUT) in f.glued or w.endswith(("ed", "ing", "ly")) or m[0].lower() in lower or any(w + e in f.words or e and w.endswith(e) and w[:-len(e)] in f.words for e in ("s", "es", "n", "en", "e")):
                continue
            inside = bool(re.search(r"[a-z,] $", line[:m.start()]))
            near = next((n for n in difflib.get_close_matches(w, f.names, 3, f.like if inside else max(f.like, 0.85)) if n[0] == w[0] and not n.startswith(w) and not w.startswith(n)
                         and not (w.endswith(("an", "ian", "ish", "ese", "ic")) and w[:4] == n[:4])), None)  # Canada, Canadian
            if near:
                fix.append((f'the name "{m[0]}": did you mean {f.names[near]}?', no))
            elif re.search(r"(?:\b(?:Mr|Ms|Mrs|Dr|Prof|Professor)\.? |\bDr\. [\w-]+ )$", line[:m.start()]) or re.match(r"-[A-Z]", line[m.end():]) and inside:
                fix.append((f'the name "{m[0]}" is in no file', no))
    return fix, own


def limits(text: str) -> list[tuple[str, int, str, int, int]]:
    """Each limit in a text: "at most", "about" or "at least", the number, words or characters or page, where it stands."""
    out = []
    for m in LIMIT.finditer(text):
        before, after = text[max(0, m.start() - 22):m.start()], text[m.end():m.end() + 14]
        n = 250 if m[3] else int(re.sub(r"\D", "", m[1])) if m[1][0].isdigit() else {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "eighty": 80}.get(m[1].lower(), 100)
        kind = ("at least" if re.search(r"(?i)\b(?:at least|min(?:imum|\.)?|more than|no less than)\W*$", before) and not re.search(r"(?i)\bno(?:t)? more than\W*$", before) or re.match(r"(?i)\W*(?:min\b|minimum|or more|at least)", after)
                else "about" if m[3] or re.search(rf"(?i)(?:^|\W)(?:{ABOUT})\s*$", before)
                else "at most" if re.search(rf"(?i)(?:^|\W)(?:{ATMOST})\W*$", before) or re.match(r"(?i) ?(?:max|or (?:less|fewer)|at most|limit)", after) else "")
        out.append((kind, n, "page" if m[3] else "characters" if re.match(r"(?i)ch|z|car|t", m[2]) else "words", m.start(), m.end()))
    if out:
        out += [("at most", int(m[1]), out[0][2], m.start(), m.end()) for m in BARE.finditer(text)]
    return out


def labelled(draft: str) -> list[tuple[int, str, list[str]]]:
    """Each text under a label: line, label, its paragraphs. It ends at the next label, line, table or, when it stands in > or ```, with that."""
    lines, out = draft.splitlines(), []
    for i, line in enumerate(lines):
        row = [c.strip() for c in line.strip().strip("|").split("|")] if line.lstrip().startswith("|") else []
        m = None if row else LABEL.match(line)
        if len(row) > 1 and limits(row[0]):
            out.append((i + 1, row[0].strip("* "), [row[1]]))
        if not m:
            continue
        label, rest = m["h"] or (m["b"] or "") + (m["p"] or "") or m["t"], (m["rest"] or "").strip()
        if len(rest.split()) > 1:
            out.append((i + 1, label, [rest]))
            continue
        j, text = i + 1, [""]
        while j < len(lines) and not lines[j].strip():
            j += 1
        fence, quote = j < len(lines) and lines[j].lstrip().startswith("```"), j < len(lines) and lines[j].lstrip().startswith(">")
        for x in lines[j + fence:]:
            x = x.strip()
            if fence and x.startswith("```") or quote and not x.startswith(">") or not fence and not quote and (re.match(r"[|#`]|([-*_])(?:\s*\1){2,}$", x) or (k := LABEL.match(x)) and (k["b"] or k["h"])):
                break
            x = x.lstrip("> ") if quote else x
            text = [*text, ""] if not x else [*text[:-1], f"{text[-1]} {x}".strip()]
        if any(text):
            out.append((i + 1, label, [t for t in text if t]))
    return out


def count(text: list[str], n: int, unit: str) -> int:
    """Words or characters of a text. Of a line that has to be short only the first paragraph counts, what follows is a note."""
    short = n <= (200 if unit == "characters" else 30)
    t = re.sub(r"\*\*|__|`|^[\"\u201c\u201e]|[\"\u201d]$|(?<!\w)[*_]|[*_](?!\w)", "", " ".join(text[:1] if short else text)).strip()
    return len(t) if unit == "characters" else sum(any(c.isalnum() for c in w) for w in t.split())


NO_NAME = set("the for and one line text words word max about with characters their your you what why from this that how short long new page".split())


def numbered(text: str) -> dict[str, set[str]]:
    """"Field 7" is another field than "Field 8": the numbers behind each word. The number of a limit is none of them."""
    out = {}
    for m in re.finditer(rf"([^\W\d_]{{3,}}) ?(\d{{1,3}})\b(?![.,]\d)(?![ -]?{UNIT})", text, re.I):
        out.setdefault(fold(m[1]), set()).add(m[2])
    return out


def counted(draft: str, f: Files) -> tuple[list[tuple[str, int]], list[str]]:
    """Every text with a limit against its real count: what is over it, and what to print. First the limits in their files, then those in its label."""
    fix, say, texts, asked, over, fits = [], [], labelled(draft), set(), set(), set()
    own = [limits(label) for _, label, _ in texts]
    names = [{w for w in words(re.sub(r"\d+", " ", re.sub(r"\(.*", "", label))) if len(w) > 2} - NO_NAME for _, label, _ in texts]
    which = [numbered(re.sub(r"\(.*", "", label)) for _, label, _ in texts]

    def hold(i, kind, n, unit, who):
        no, label, text = texts[i]
        got = count(text, n, unit)
        loose = 50 if unit == "page" else {"about": max(5, n * (0.05 if who == "its label" else 0.15)), "": max(2, n * 0.03)}.get(kind, 0)
        name = " ".join(re.sub(r"\s*\(.*", "", label).strip(" *:,").split())[:60] or label[:60]
        what, limit = f"{got} {'words' if unit == 'page' else unit}", "about half a page, 250 words" if unit == "page" else f"{kind} {n}".strip()
        if got >= n if kind == "at least" else got <= n + loose:
            say.append(f'"{name}": {what}, {limit} ({who})')
            fits.add((i, unit))
        elif i not in over:
            over.add(i)
            fix.append((f'"{name}" is {what}, {who} says {limit}' + ("" if kind == "at least" else ". Cut it. A note in it belongs above it"), no))

    for file, all_ in f.texts.items():
        for line in all_.splitlines() if not file.lower().endswith(".csv") else ():
            found = sorted((x for x in limits(line) if x[0] or line[x[4]:x[4] + 1] == ")" or re.search(r"(?i)\b(?:in|to) $", line[max(0, x[3] - 4):x[3]])), key=lambda x: x[3])
            for k, (kind, n, unit, a, b) in enumerate(found):
                stop = re.search(r"[.!?;]\s", line[b:])
                start, end = found[k - 1][4] if k else 0, min(found[k + 1][3] if k + 1 < len(found) else len(line), b + stop.start() if stop else len(line))
                near = {}  # the label whose word stands nearest to the limit, when the line has more than half of the words of that label
                for i, name in enumerate(names):
                    at = {x: min(abs(a - start - w.end()) if w.end() <= a - start else w.start() + start - b for w in ws) for x in name
                          if (ws := [w for w in re.finditer(r"[^\W\d_]{3,}", line[start:end]) if (y := fold(w[0])) == x or min(len(x), len(y)) > 3 and (x.startswith(y) or y.startswith(x))])}
                    there = numbered(line[start:end])
                    if at and len(at) * 2 > len(name) and not any(w in there and not n_ & there[w] for w, n_ in which[i].items()):
                        near[i] = min(at.values())
                hits = [i for i in near if near[i] == min(near.values())]
                for i in hits:
                    if not any(x[2] == unit and (x[1] == n or x[0] == "at most" and kind == "about") for x in own[i]):
                        hold(i, kind or "at most", n, unit, Path(file).name)
                if not hits and (n, unit) not in asked | {(x[1], x[2]) for o in own for x in o}:
                    asked.add((n, unit))
                    what = "half a page" if unit == "page" else f"{kind or 'at most'} {n} {unit}"
                    say.append(f'LIMIT nobody counted: "{what}" ({Path(file).name}: {" ".join(line[max(0, a - 50):b + 20].split())}). For a text of yours? Write it into its label')
    for i, mine in enumerate(own):
        for kind, n, unit, _, _ in mine:
            if kind in ("", "about") and (i, unit) in fits:  # it keeps their limit: a count of yours that is a little off costs nobody anything
                continue
            hold(i, kind, n, unit, "its label")
    return fix, list(dict.fromkeys(say))


KINDS = {".txt", ".md", ".csv", ".html", ".eml", ".json", ".docx"}


def in_folder(folder: Path, own: Path) -> tuple[list[Path], list[Path]]:
    """The files of a folder that are read and those that are left out, without the draft itself. A link counts as the file it leads to."""
    take, leave, root = [], [], folder.resolve()
    for p in sorted(folder.rglob("*")):
        if any(x.startswith(".") for x in p.relative_to(folder).parts) or not (p.is_file() or p.is_symlink()) or p.is_symlink() and p.is_dir():
            continue
        try:
            real = p.resolve()
        except (OSError, RuntimeError):  # a link that leads to itself
            real = Path("/")
        if real == own:
            continue
        inside = real.is_file() and real.is_relative_to(root) and not any(x.startswith(".") for x in real.relative_to(root).parts)
        (take if inside and {p.suffix.lower(), real.suffix.lower()} <= KINDS else leave).append(p)
    return take, leave


def show(path) -> str:
    """A file name without line ends or terminal codes."""
    return "".join(c if c.isprintable() else "?" for c in str(path))


def main(argv=None) -> int:
    args = [a for a in (sys.argv[1:] if argv is None else argv) if a != "--from"]
    if len(args) < 2 or args[0] in ("-h", "--help"):
        print(__doc__)
        return 0 if args[:1] in (["-h"], ["--help"]) else 2
    texts, unread, missed = {}, [], 0
    for a in map(Path, args[1:]):
        take, leave = in_folder(a, Path(args[0]).resolve()) if a.is_dir() else ([a], [])
        for p in take:
            try:
                texts[str(p)] = cells(read(p)) if p.suffix.lower() == ".csv" else read(p)
            except (OSError, ValueError, KeyError, zipfile.BadZipFile) as e:
                missed += 1
                unread.append(f"{show(p.name)}: {e.strerror if isinstance(e, OSError) else e}")
        if leave:
            missed, leave = missed + len(leave), [show(p.relative_to(a)) for p in leave]
            unread.append(f"{', '.join(leave[:20])}{f' and {len(leave) - 20} more' if len(leave) > 20 else ''}: not a kind of file I open in a folder, or a link to another place")
    if texts:
        print("READ  " + ", ".join(map(show, texts)))
    for u in unread:
        print(f"NOT READ  {u}" + ("" if "No such" in u else ". Copy its text into a .txt file"))
    try:
        draft = read(Path(args[0]))
    except (OSError, ValueError, KeyError, zipfile.BadZipFile) as e:
        draft = print(f"The draft: {e}") or ""
    if not draft.strip() or not any(t.strip() for n, t in texts.items() if Path(n).name.lower() != "work.txt"):
        print("NOTHING CHECKED: an empty draft or no file of theirs that could be read. Do not show it as checked.")
        return 2
    f, seen = Files(texts), {}
    for _ in range(2):  # a total that is explained in one line is known in the others
        check(draft, f)
    fix, own = check(draft, f)
    long, told = counted(draft, f)
    for text, no in fix + long:
        seen.setdefault(text, []).append(no)
    for text, lines in list(seen.items())[:40]:
        print("FIX  " + (f"line {', '.join(map(str, dict.fromkeys(lines)))}: " if lines[0] else "") + text)
    if len(seen) > 40:
        print(f"and {len(seen) - 40} more")
    if done := [x for x in told if not x.startswith("LIMIT")]:
        print("COUNTED  " + "; ".join(done[:12]))
    for x in [x for x in told if x.startswith("LIMIT")][:5]:
        print(show(x))
    own = list(dict.fromkeys(own))
    if own:
        print("YOURS, in none of their files: " + ", ".join(own[:30]) + (f" and {len(own) - 30} more" if len(own) > 30 else "") + ". Each sum right? A price, date or guess of yours: does the answer say that it is yours?")
    if f.yours:
        print("YOURS, from work.txt: " + "; ".join(f.yours))
    print(f"{len(seen)} FIX. Mend the draft and run me again." if seen else
          f"No FIX against {len(texts)} files. " + (f"But {missed} could not be read: read those yourself." if unread else "Show it."))
    return 1 if seen or unread else 0


if __name__ == "__main__":
    sys.exit(main())
