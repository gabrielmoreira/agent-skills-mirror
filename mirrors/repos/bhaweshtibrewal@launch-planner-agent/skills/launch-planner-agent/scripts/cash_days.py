#!/usr/bin/env python3
"""Does the money last until the launch has paid for itself? The balance on each day that money moves and the worst day.

    python3 cash_days.py money.txt [what if]

Input: one or more files. The start once, then one line for each payment, each income and each answer you wait for:

    start: 2027-03-01                        the day of the start money. Money moved on that day is not in it yet
    start money: 18500                       in the bank that day
    credit line: 5000                        what the bank lets you go below zero, 0 when you have none
    running cost: 1240                       a month: rent, phone, helper. It is spread over the days
    reserve: 1500                            what you never want to touch
    until: 2027-05-31                        last day of the table. Without it: the day of the last line

    2027-03-12, Goods second half, -9800, sure, after: Safety test result
    2027-03-23, Safety test result, event
    2027-04-12, Sales week 1, +3200, hoped

day, name, sum (- goes out, + comes in, "event" when no money moves), sure or hoped. Then what it hangs on: "after: NAME",
or "after: NAME + NAME". As a table: day,what,out,in,sure or hoped,after. Use ; between the parts when a name
holds a comma. A cost you pay at once on one day, such as rent on the 1st, may stand as a line of its own: then leave it out
of the running cost. Leave out or write ? for what you do not know: it is named and never guessed. Money in without the word
"sure" counts as hoped.

What if:  --drop "Ads"   --move "Goods second half=+14"   --hoped 50   (percent of the hoped money that comes)
--drop and --move may be given more than once. Only the named line moves, not what hangs on it.
--full prints every row. Without it there are at most 35 lines.

Reads only, no network, standard library. Ends with 0, or with 2 and one sentence when it cannot read something.
It does NOT know whether a sum or a day is true, what is not in the list, interest or the tax you owe.
"""

import argparse
import calendar
import csv
import datetime as dt
import re
import sys
import textwrap
from dataclasses import dataclass, field, replace
from decimal import ROUND_HALF_UP, Decimal
from fractions import Fraction

MAX_LINES, WIDTH, MAX_DAYS = 35, 150, 1100
SETTINGS = {
    "start": ("start", "start day", "start date", "today"),
    "money": ("start money", "money", "bank", "bank today", "in the bank", "cash", "cash today"),
    "credit": ("credit line", "credit", "overdraft"),
    "running": ("running cost", "running costs", "running cost per month", "running costs per month", "fixed cost", "fixed costs"),
    "reserve": ("reserve",),
    "until": ("until", "end", "last day"),
}
COLUMNS = {
    "day": ("day", "date", "when"),
    "name": ("what", "name", "item"),
    "out": ("out", "money out"),
    "in": ("in", "money in"),
    "sum": ("sum", "amount", "out or in"),
    "sure": ("sure", "sure or hoped"),
    "after": ("after", "hangs on"),
}
SETTING_OF = {a: k for k, names in SETTINGS.items() for a in names}
COLUMN_OF = {a: k for k, names in COLUMNS.items() for a in names}
SAY = {"start": "start", "money": "start money", "credit": "credit line", "running": "running cost", "reserve": "reserve", "until": "until"}
SURE, HOPED = {"sure", "yes", "certain", "fixed", "agreed"}, {"hoped", "hope", "no", "not sure", "maybe", "expected", "likely"}
UNKNOWN = {"", "?", "-", "n/a", "na", "unknown", "not known"}
EVENT = {"event", "news", "no money"}
MONTHS = {n.lower(): i for i, n in enumerate(calendar.month_name) if n}
MONTHS.update({n.lower(): i for i, n in enumerate(calendar.month_abbr) if n}, sept=9)
DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
WEEKDAY = r"(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?"
PLAIN = r"\d+(?:[.,]\d+)*|\d{1,3}(?:[   ']\d{3})+(?:[.,]\d+)?"
UNITS = {"€": "EUR", "EURO": "EUR", "EUROS": "EUR", "£": "GBP", "POUND": "GBP", "POUNDS": "GBP", "ZŁ": "PLN", "ZL": "PLN", "ZLOTY": "PLN",
         "KČ": "CZK", "R": "ZAR", "RAND": "ZAR", "¥": "JPY", "YEN": "JPY", "₹": "INR", "RS": "INR", "RUPEES": "INR", "DOLLARS": "$", "PESOS": "PESO"}


class InputError(ValueError):
    pass


@dataclass(frozen=True)
class Line:
    name: str
    day: dt.date = None
    sum: Fraction = None      # below zero goes out, above comes in, 0 is an event, None is not known
    hoped: bool = False
    after: tuple = ()
    said: bool = True         # False: money in that does not say sure or hoped


@dataclass
class Plan:
    start: dt.date = None
    money: Fraction = None
    credit: Fraction = None
    running: Fraction = None
    reserve: Fraction = None
    until: dt.date = None
    lines: list = field(default_factory=list)
    unused: list = field(default_factory=list)
    doubts: list = field(default_factory=list)


# ---------- reading ----------

def clean(text, width=30):
    t = " ".join("".join(c if c.isprintable() else " " for c in str(text)).split())
    return t if len(t) <= width else t[:width - 3].rstrip() + "..."


def norm(text):
    return " ".join(re.sub(r"[_\-]+", " ", str(text)).lower().split())


def number(text, where):
    """A number without a sign. What can be read two ways is refused."""
    n = re.sub(r"[   ']", "", text)
    marks = re.findall(r"[.,]", n)
    if len(set(marks)) == 2:
        whole, part = n.rsplit(marks[-1], 1)
        if marks.count(marks[-1]) > 1 or not re.fullmatch(r"\d{1,3}(?:[.,]\d{3})+", whole):
            raise InputError(f'{where}: "{clean(text)}" is not a plain number')
        n = re.sub(r"[.,]", "", whole) + "." + part
    elif len(marks) > 1:
        if not re.fullmatch(r"\d{1,3}(?:[.,]\d{3})+", n):
            raise InputError(f'{where}: "{clean(text)}" is not a plain number')
        n = re.sub(r"[.,]", "", n)
    elif marks:
        whole, part = re.split(r"[.,]", n)
        if len(part) == 3 and len(whole) <= 3 and whole.strip("0"):
            raise InputError(f'{where}: "{clean(text)}" can be read two ways. Write {whole}{part} or {whole}.{part[:2]}')
        n = whole + "." + part
    return Fraction(n)


def signed(text, where, units):
    """(sign, number) of a sum of money, or None when it is not known. The sign is "", "-" or "+"."""
    t = str(text).strip().replace("−", "-").replace("–", "-")
    if t.lower() in UNKNOWN:
        return None
    m = re.fullmatch(rf"((?:out|in)\s+)?([^\d%+()\-\s]*)\s*([+-]?)\s*([^\d%+()\-\s]*)\s*({PLAIN})\s*([^\d%+()\-\s]*)", t, re.I)
    around = [w.upper().strip(".") for w in m.group(2, 4, 6) if w] if m else []
    if not m or len(around) > 1 or any(w in ("K", "M") or (len(w) > 3 and w not in UNITS) for w in around) or (m.group(1) and m.group(3)):
        raise InputError(f'{where}: "{clean(t)}" is not a plain sum of money')
    units.update(UNITS.get(w, w) for w in around)
    word = (m.group(1) or "").strip().lower()
    return {"out": "-", "in": "+"}.get(word, m.group(3)), number(m.group(5), where)


def amount(text, where, units):
    """Below zero for money out, above for money in, 0 for an event, None when it is not known."""
    if norm(text) in EVENT:
        return Fraction(0)
    got = signed(text, where, units)
    if got is None:
        return None
    sign, n = got
    if n and not sign:
        raise InputError(f'{where}: does "{clean(text)}" go out or come in? Write -{clean(text)} or +{clean(text)}')
    return -n if sign == "-" else n


def day_of(text, where, start, doubts):
    """A date, None when it is not known. Without a year: the one that is nearest to the start."""
    t = " ".join(str(text).split())
    if t.lower() in UNKNOWN:
        return None
    m = re.match(rf"({WEEKDAY})\.?,?\s+(?=\S)", t, re.I)
    said, rest = (m.group(1).lower(), t[m.end():]) if m else ("", t)
    no_day = InputError(f'{where}: "{clean(t)}" is no day. Write it as 2027-03-22 or 22 March 2027')
    y = None
    if re.fullmatch(r"\+\d{1,4}", rest) and start:
        return start + dt.timedelta(int(rest))
    if m := re.fullmatch(r"(\d{4})-(\d{1,2})-(\d{1,2})", rest):
        y, mo, d = map(int, m.groups())
    elif m := re.fullmatch(r"(\d{1,2})([./])(\d{1,2})\2(\d{4})", rest):
        d, mo, y = int(m.group(1)), int(m.group(3)), int(m.group(4))
        if m.group(2) == "/" and d != mo:
            if d <= 12 and mo <= 12:
                raise InputError(f'{where}: "{clean(t)}" can be read two ways. Write {y}-{mo:02}-{d:02} or {y}-{d:02}-{mo:02}')
            d, mo = (mo, d) if mo > 12 else (d, mo)
    else:
        m = re.fullmatch(r"(\d{1,2})(?:st|nd|rd|th)?\.?\s+([a-z]+)\.?,?(?:\s+(\d{4}))?", rest, re.I)
        parts = m.group(1, 2, 3) if m else None
        if not m and (m := re.fullmatch(r"([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?(?:\s+(\d{4}))?", rest, re.I)):
            parts = m.group(2, 1, 3)
        if not parts or parts[1].lower() not in MONTHS:
            raise no_day
        d, mo, y = int(parts[0]), MONTHS[parts[1].lower()], int(parts[2]) if parts[2] else None
        if y is None and start is None:
            raise InputError(f'{where}: "{clean(t)}" has no year')
    near = []
    for year in [y] if y else [start.year - 1, start.year, start.year + 1]:
        try:
            near.append(dt.date(year, mo, d))
        except ValueError:
            pass
    if not near:
        raise InputError(f'{where}: there is no such day as "{clean(t)}"')
    day = min(near, key=lambda x: abs((x - start).days)) if len(near) > 1 else near[0]
    if said and not DAYS[day.weekday()].startswith(said[:3]):
        doubts.append(f"{where}: {day.day} {calendar.month_name[day.month]} {day.year} is a {DAYS[day.weekday()].capitalize()}, not a {said.capitalize()}. The date was used.")
    return day


def put_setting(plan, raw, key, value, where):
    if key in raw:
        raise InputError(f"{where}: {SAY[key]} is given twice")
    raw[key] = (value.strip().strip('"'), where)


def settings(plan, raw, units):
    if "start" not in raw or raw["start"][0].lower() in UNKNOWN:
        raise InputError('no start day. Write "start: 2027-03-01", the day of the start money')
    plan.start = day_of(raw["start"][0], f"{raw['start'][1]}, start", None, plan.doubts)
    if "until" in raw:
        plan.until = day_of(raw["until"][0], f"{raw['until'][1]}, until", plan.start, plan.doubts)
        if plan.until and not 0 <= (plan.until - plan.start).days <= MAX_DAYS:
            raise InputError(f"{raw['until'][1]}: the last day must be after the start and within three years")
    for key in ("money", "credit", "running", "reserve"):
        if key not in raw:
            continue
        text, where = raw[key]
        where += f", {SAY[key]}"
        if key == "running":
            text = re.sub(r"\s*(?:(?:a|per|each|every)\s+month|/\s*month|monthly)$", "", text, flags=re.I)
            if re.search(r"week|year|day|annual", text, re.I):
                raise InputError(f'{where}: "{clean(text)}" must be the cost of a month')
        got = signed("0" if norm(text) in ("none", "no") else text, where, units)
        if got and got[0] == "-" and key != "money":
            raise InputError(f"{where}: write it without a minus")
        setattr(plan, key, None if got is None else -got[1] if got[0] == "-" else got[1])


def put_line(plan, units, where, day, name, total, sure, after):
    name = clean(name, 80)
    if not name:
        raise InputError(f"{where}: this line has no name")
    if norm(sure) not in SURE | HOPED | UNKNOWN:
        raise InputError(f'{where}: "{clean(sure)}" is not "sure", "hoped" or "after: NAME". A name with a comma needs ; between the parts, or quotes in a table')
    if norm(sure) in HOPED and total is not None and total < 0:
        plan.doubts.append(f'{where}: {clean(name)} goes out, so it is counted in full although it says "{clean(sure)}".')
    if day and (day - plan.start).days > MAX_DAYS:
        raise InputError(f"{where}: {day} is more than three years after the start")
    known = norm(sure) in SURE | HOPED
    comes = total is not None and total > 0
    plan.lines.append(Line(name, day, total, (comes or total is None and norm(sure) in HOPED) and norm(sure) not in SURE, tuple(clean(a, 80) for a in after if a.strip()), known or not comes))


def short_line(plan, units, text, where):
    cells = [c.strip().strip('"').strip() for c in re.split(r"[;\t]" if re.search(r"[;\t]", text) else r",\s+", text)]
    if len(cells) < 3 and not re.search(r"[;\t]", text):
        cells = [c.strip() for c in next(csv.reader([text], skipinitialspace=True))]
    if len(cells) > 1 and (re.fullmatch(WEEKDAY, cells[0], re.I) or (re.fullmatch(r"\d{4}", cells[1]) and re.search("[a-z]", cells[0], re.I))):
        cells[:2] = [f"{cells[0]}, {cells[1]}"]
    day = day_of(cells[0], where, plan.start, plan.doubts)
    if len(cells) < 2:
        raise InputError(f"{where}: a line needs a day, a name and a sum")
    rest, after, sure = [], [], ""
    for c in cells[2:]:
        m = re.match(r"after\b\s*:?\s*(.+)$", c, re.I)
        if m:
            after += re.split(r"\s+\+\s+", m.group(1))
        else:
            rest.append(c)
    if len(rest) > 2:
        raise InputError(f'{where}: too many parts at "{clean(rest[2])}". A name with a comma in it needs ; between the parts')
    total = amount(rest[0], where, units) if rest else None
    put_line(plan, units, where, day, cells[1], total, rest[1] if len(rest) > 1 else sure, after)


def table_row(plan, units, head, cells, where, delim):
    if any(cells[len(head):]):
        raise InputError(f'{where}: more cells than the first row has names. A name or number with "{delim}" in it needs quotes')
    got = {k: c for k, c in zip(head, cells) if k}
    if norm(got["name"]) in ("total", "totals", "sum"):
        plan.unused.append(f'{where} "{clean(got["name"])}"')
        return
    if "sum" in got:
        total = amount(got["sum"], where, units)
    else:
        sums = []
        for key, sign in (("out", -1), ("in", 1)):
            text = got.get(key, "")
            if norm(text) in EVENT:
                sums.append(Fraction(0))
            elif (one := signed(text, f"{where}, {key}", units)) is not None:
                if one[0]:
                    raise InputError(f'{where}: write the sum in the column "{key}" without + or -')
                sums.append(sign * one[1])
        if sum(1 for s in sums if s) > 1:
            raise InputError(f"{where}: one row is one move, so give out or in and not both")
        total = sum(sums, Fraction(0)) if sums else None
    put_line(plan, units, where, day_of(got["day"], where, plan.start, plan.doubts), got["name"], total, got.get("sure", ""),
             re.split(r"\s+\+\s+", got.get("after", "")))


def parse(texts):
    """texts: [(file name, text)]. The settings may stand in another file than the lines."""
    plan, raw, units, todo = Plan(), {}, set(), []
    for label, text in texts:
        head = delim = None
        for i, line in enumerate(text.splitlines(), 1):
            where = f"{label}, line {i}"
            line = re.sub(r"(^|\s)#(\s.*)?$", "", line)
            bare = line.strip().strip(",;\t ")
            if not bare or bare.startswith("#"):
                continue
            m = re.match(rf'"?([^:=,;\t"]+?)"?\s*{"[:=]" if head else "[:=,;" + chr(9) + "]"}\s*(.*)$', bare)
            key = norm(m.group(1)) if m else ""
            if norm(bare) in SETTING_OF or (norm(bare.strip(":=")) in SETTING_OF and not head):
                continue  # a setting without a value is not known
            if head is None:
                d = max(",;\t", key=line.count)
                cells = next(csv.reader([line], delimiter=d))
                kinds = [COLUMN_OF.get(norm(c)) for c in cells]
                if "day" in kinds and "name" in kinds:
                    if not {"out", "in", "sum"} & set(kinds):
                        raise InputError(f'{where}: the table has no column "out" or "in"')
                    for k in kinds:
                        if k and kinds.count(k) > 1:
                            raise InputError(f"{where}: two columns mean the same: {k}")
                    head, delim = kinds, d
                    plan.unused += [f'column "{clean(c)}"' for c, k in zip(cells, kinds) if c.strip() and not k]
                    continue
            if key in SETTING_OF:
                put_setting(plan, raw, SETTING_OF[key], m.group(2), where)
            elif head is None:
                todo.append((where, None, bare, None))
            else:
                if line.count('"') % 2:
                    raise InputError(f"{where}: a quote is open. A cell must not go over two lines")
                todo.append((where, head, [c.strip() for c in next(csv.reader([line], delimiter=delim, skipinitialspace=True))], delim))
    settings(plan, raw, units)
    for where, head, what, delim in todo:
        if head is None:
            short_line(plan, units, what, where)
        else:
            table_row(plan, units, head, what, where, delim)
    if len(units) > 1:
        raise InputError(f"the sums are in {' and '.join(sorted(units)[:3])}. Change them into one currency first")
    if not plan.lines:
        raise InputError('no line with money found. Write for example "2027-03-12, Goods second half, -9800, sure"')
    things = by_name(plan)
    for line in plan.lines:
        for a in line.after:
            if len({x.day for x in things.get(norm(a), [])}) > 1:
                raise InputError(f'{clean(line.name)} hangs on "{clean(a)}", but two lines on different days have that name. Give each its own name')
    return plan


def by_name(plan):
    out = {}
    for line in plan.lines:
        out.setdefault(norm(line.name), []).append(line)
    return out


# ---------- sums ----------

def running(plan, day):
    """The running cost from the start until the morning of that day: whole months plus the part of a month by its days."""
    place = lambda d: d.year * 12 + d.month + Fraction(d.day - 1, calendar.monthrange(d.year, d.month)[1])
    return (plan.running or 0) * (place(day) - place(plan.start))


def last_day(plan):
    return plan.until or max([x.day for x in plan.lines if x.day] + [plan.start])


def counted(plan, end):
    return [x for x in plan.lines if x.day and plan.start <= x.day <= end]


def share_of(line, part):
    """The sum that is counted: of hoped money only that part."""
    return Fraction(line.sum or 0) * (part if line.hoped else 1)


def pays(line):
    """Money that goes out, or may go out: a sum that is not known and not hoped for."""
    return not line.hoped if line.sum is None else line.sum < 0


def balance(plan, day, part=Fraction(1)):
    """In the bank on the evening of that day."""
    return (plan.money or 0) + sum((share_of(x, part) for x in counted(plan, day)), Fraction(0)) - running(plan, day)


def scan(plan, part, end):
    """The worst day, and the first day below the reserve, below zero and below the credit line."""
    moves = {}
    for x in counted(plan, end):
        moves[x.day] = moves.get(x.day, Fraction(0)) + share_of(x, part)
    out = {"day": None, "left": None, "reserve": None, "zero": None, "credit": None, "low": None}
    limits = [("zero", Fraction(0))] + ([("reserve", plan.reserve)] if plan.reserve is not None else []) + ([("credit", -plan.credit)] if plan.credit is not None else [])
    total = Fraction(plan.money or 0)
    for n in range((end - plan.start).days + 1):
        day = plan.start + dt.timedelta(n)
        total += moves.get(day, 0)
        left = total - running(plan, day)
        if out["left"] is None or left < out["left"]:
            out["day"], out["left"] = day, left
        for name, limit in limits:
            if out[name] is None and left < limit:
                out[name] = day
    return out


def open_end(plan, end):
    """True when a cost is missing, so that each balance is at most what is said."""
    return plan.running is None or any(pays(x) and (x.day is None or plan.start <= x.day <= end) for x in plan.lines if x.sum is None or x.day is None)


# ---------- what if ----------

def find(plan, name, option):
    hit = [x for x in plan.lines if norm(x.name) == norm(name)]
    if not hit:
        some = list(dict.fromkeys(clean(x.name) for x in plan.lines))
        raise InputError(f'{option}: there is no line "{clean(name)}". There is: {", ".join(some[:6])}' + (f" and {len(some) - 6} more" if len(some) > 6 else ""))
    return hit


def changed(plan, a):
    """The plan after the change and what was done, in words."""
    lines, said = list(plan.lines), []
    many = lambda hit: f" ({len(hit)} lines)" if len(hit) > 1 else ""
    for text in a.move or []:
        name, eq, to = text.rpartition("=")
        to = to.strip().replace("−", "-")
        if not eq or re.fullmatch(r"\d+", to):
            raise InputError('--move wants "name=+14", "name=-3" or "name=2027-03-22"')
        hit = find(plan, name, "--move")
        by = int(to) if re.fullmatch(r"[+-]\d{1,4}", to) else None
        fixed = day_of(to, "--move", plan.start, []) if by is None else None
        for x in hit:
            if by is None and fixed is None or by is not None and x.day is None:
                raise InputError(f'--move: {clean(x.name)} has no day. Write "name=2027-03-22"')
            day = fixed or x.day + dt.timedelta(by)
            if day < plan.start or (day - plan.start).days > MAX_DAYS:
                raise InputError(f"--move: {clean(x.name)} would be on {day}, " + ("before the start" if day < plan.start else "more than three years after the start"))
            lines = [replace(y, day=day) if y is x else y for y in lines]
        said.append(f"{clean(hit[0].name)} moved to {show_day(day)}" if len(hit) == 1 else f"{clean(hit[0].name)}{many(hit)} moved")
        plan = replace(plan, lines=lines)
    for name in a.drop or []:
        hit = find(plan, name, "--drop")
        lines = [y for y in lines if y not in hit]
        said.append(f"without {clean(hit[0].name)}{many(hit)}")
    if a.hoped is not None:
        said.append(f"{plain(a.hoped)}% of the hoped money comes")
    return replace(plan, lines=lines), said


# ---------- printing ----------

def money(x, sign=False):
    t = (Decimal(x.numerator) / Decimal(x.denominator)).quantize(Decimal("0.01"), ROUND_HALF_UP)
    return f"{t + 0:+,.2f}" if sign and t else f"{t + 0:,.2f}"


def plain(x):
    return f"{float(x):.4f}".rstrip("0").rstrip(".")


def show_day(d):
    return f"{calendar.day_abbr[d.weekday()]} {d.day} {calendar.month_abbr[d.month]} {d.year}"


def short_day(d):
    return show_day(d).split(" ", 1)[1]


def days(n):
    return f"{n} day" + ("" if n == 1 else "s")


def names(some, limit=2):
    some = list(dict.fromkeys(clean(n) for n in some))
    return ", ".join(some[:limit]) + (f" and {len(some) - limit} more" if len(some) > limit else "")


def columns(rows, left):
    """Rows as aligned text. The first `left` columns and the last one stand on the left."""
    wide = [max(len(r[n]) for r in rows) for n in range(len(rows[0]))]
    return ["  ".join(c.ljust(w) if n < left or n == len(r) - 1 else c.rjust(w) for n, (c, w) in enumerate(zip(r, wide))).rstrip() for r in rows]


def table(plan, old, part, end, room):
    """One row for each day that something moves, and the worst day."""
    now, sad = scan(plan, part, end), scan(plan, Fraction(0), end)
    hoped = any(x.hoped for x in counted(plan, end)) and part != 0
    at_most = "<=" if open_end(plan, end) else ""
    by_day = {}
    for x in counted(plan, end):
        by_day.setdefault(x.day, []).append(x)
    for d in (now["day"], sad["day"]):
        by_day.setdefault(d, [])
    size = {d: abs(sum((share_of(x, part) for x in xs), Fraction(0))) for d, xs in by_day.items()}
    first = {now["day"]: 0, sad["day"]: 1}
    for s in (now, sad):
        for k in ("credit", "zero", "reserve"):
            if s[k] in by_day:
                first.setdefault(s[k], 2)
    order = sorted(by_day, key=lambda d: (first.get(d, 3), -size[d], d))
    keep = set(order[:max(room - 2, 2)] if room and len(order) > room - 1 else order)
    head = ["day", "what", "out / in"] + (["before", "after"] if old else ["balance" if plan.money is not None else "since start"]) + (["without hoped"] if hoped else []) + [""]
    rows = [head]
    for d in sorted(keep):
        xs = by_day[d]
        what = " + ".join(clean(x.name, 60) for x in xs) or "(running cost only)"
        moved = [x for x in xs if x.sum != 0]
        total = sum((share_of(x, part) for x in xs), Fraction(0))
        rows.append([show_day(d), clean(what, 44), "?" if any(x.sum is None for x in moved) else money(total, True) if moved else "-"]
                    + ([("<=" if open_end(old, end) else "") + money(balance(old, d))] if old else []) + [at_most + money(balance(plan, d, part))]
                    + ([at_most + money(balance(plan, d, Fraction(0)))] if hoped else [])
                    + ["<- worst day" if d == now["day"] else "<- worst without hoped" if hoped and d == sad["day"] else ""])
    out = columns(rows, 2)
    if len(keep) < len(order):
        out.append(f"{len(order) - len(keep)} more days with smaller moves. --full prints them. The balances count them all.")
    return out


def word(plan, s, unsure):
    if s["credit"]:
        return f"NOT ENOUGH from {short_day(s['credit'])}, {money(-s['left'] - plan.credit)} short"
    if s["zero"]:
        return f"{'BELOW ZERO' if plan.credit is None else 'ON THE CREDIT LINE'} from {short_day(s['zero'])}"
    if s["reserve"]:
        return f"UNDER YOUR RESERVE from {short_day(s['reserve'])}"
    return "enough" + (" so far, but a cost or a day is missing" if unsure else "")


def worst(cases, end):
    """cases: [(label, plan, part)]."""
    seen = [(label, plan, scan(plan, part, end)) for label, plan, part in cases]
    plan = cases[0][1]
    if plan.money is None:
        need = lambda s: money(max(Fraction(0), (plan.reserve or 0) - s["left"]))
        return ["START MONEY YOU NEED" + (", your reserve kept" if plan.reserve else " to stay at zero")] + columns(
            [[label, show_day(s["day"]), ("at least " if open_end(p, end) else "") + need(s), ""] for label, p, s in seen], 2)
    line = plan.credit is not None and plan.credit > 0
    rows = [["WORST DAY", "", "left"] + (["with the credit line"] if line else []) + [""]]
    for label, p, s in seen:
        mark = "<=" if open_end(p, end) else ""
        rows.append([label, show_day(s["day"]), mark + money(s["left"])] + ([mark + money(s["left"] + p.credit)] if line else []) + [word(p, s, bool(mark))])
    return columns(rows, 2)


def too_early(plan, limit):
    """Payments that go out before the thing they hang on, the biggest first. Then anything else that stands too early."""
    things, found, any_after = by_name(plan), [], False
    for x in plan.lines:
        if x.day is None or x.day < plan.start:
            continue
        for a in x.after:
            t = things.get(norm(a), [None])[0]
            any_after = True
            if t is None or t.day is None:
                if pays(x):
                    found.append((0, x.sum or 0, x, f"You pay {'' if x.sum is None else money(-x.sum) + ' '}for {clean(x.name)} on {show_day(x.day)} and it is not known when {clean(a)} comes."))
                continue
            gap = (t.day - x.day).days
            thing = f"{clean(t.name)} ({show_day(t.day)})"
            if gap > 0 and pays(x):
                how = "you know" if t.sum == 0 else "the money is there" if t.sum is None or t.sum > 0 else "this is paid"
                found.append((0, x.sum or 0, x, f"You pay {'' if x.sum is None else money(-x.sum) + ' '}for {clean(x.name)} on {show_day(x.day)}, {days(gap)} before {how}: {thing}."))
            elif gap == 0 and pays(x):
                found.append((1, x.sum or 0, x, f"You pay {'' if x.sum is None else money(-x.sum) + ' '}for {clean(x.name)} on the same day as {thing}: no day left if it is late."))
            elif gap > 0:
                found.append((2, 0, x, f"{clean(x.name)}{f' ({money(x.sum, True)})' if x.sum else ''} stands on {show_day(x.day)}, {days(gap)} before the thing it hangs on: {thing}."))
    found.sort(key=lambda f: f[:2])
    if not found:
        return ["Nothing is paid before the thing it hangs on." if any_after else 'No line says what it hangs on ("after: NAME"), so that is not checked.']
    out = [f[3] for f in (found if limit is None else found[:limit])]
    if len(out) < len(found):
        early = list({id(f[2]): f[2] for f in found if f[0] == 0}.values())
        out.append(f"{len(found) - len(out)} more like this. --full prints them." + (f" In all {money(-sum((x.sum or 0 for x in early), Fraction(0)))} goes out too early." if early else ""))
    return out


def by_hand(plan, part, end):
    s = scan(plan, part, end)
    xs = [share_of(x, part) for x in counted(plan, s["day"])]
    come, go, cost = sum((x for x in xs if x > 0), Fraction(0)), -sum((x for x in xs if x < 0), Fraction(0)), running(plan, s["day"])
    parts = [Fraction(plan.money or 0), come, go, cost, s["left"]]
    a, b, c, d, e = (Decimal(money(x).replace(",", "")) for x in parts)
    return (f"By hand, {short_day(s['day'])}: {money(parts[0])} + {money(come)} in - {money(go)} out - {money(cost)} running cost of {days((s['day'] - plan.start).days)} = {money(s['left'])}."
            + ("" if a + b - c - d == e else " (Rounded, so a cent may differ.)"))


def one_day_order(plan, part, end):
    """The lowest point inside a day on which money goes out and comes in, when it is below every evening."""
    low = scan(plan, part, end)["left"]
    worst_in = None
    out = {}
    for x in counted(plan, end):
        s = share_of(x, part)
        out.setdefault(x.day, [Fraction(0), Fraction(0)])[s > 0] += s
    for d, (goes, comes) in sorted(out.items()):
        if goes and comes:
            inside = balance(plan, d, part) - comes
            if inside < low and (worst_in is None or inside < worst_in[1]):
                worst_in = d, inside
    return [f"On {show_day(worst_in[0])} money goes out and comes in on the same day. If it goes out first, {money(worst_in[1])} is left for some hours."] if worst_in else []


def notes(plan, part, end, brief):
    sad = scan(plan, Fraction(0), end)
    out = [by_hand(plan, part, end)] if plan.money is not None else []
    out += one_day_order(plan, part, end)
    loose = [x for x in plan.lines if x.day is None and x.sum is not None and x.sum < 0]
    if loose and plan.money is not None:
        total = -sum((x.sum for x in loose), Fraction(0))
        out.append(f"No day is given for {names([x.name for x in loose], 1)}, {money(total)} out. Before the worst day it would leave {money(sad['left'] - total)}, hoped money not counted.")
    free = sad["left"] - (plan.reserve or 0)
    if plan.money is not None and free > 0 and not loose:
        out.append(f"Free to promise on top until {short_day(end)}, " + ("no hoped money counted" if any(x.hoped for x in counted(plan, end)) else "all counted")
                   + (" and the reserve kept" if plan.reserve else "") + f": {'at most ' if open_end(plan, end) else ''}{money(free)}.")
    if plan.running:
        out.append(f"Running cost is spread over the days. If a month is paid at once at its start, a day can be up to {money(plan.running)} lower.")
    if open_end(plan, end):
        out.append("<= means at most, because a cost or a day is missing.")
    gaps = [f"sum of {names([x.name for x in plan.lines if x.sum is None])}"] if any(x.sum is None for x in plan.lines) else []
    gaps += [f"day of {names([x.name for x in plan.lines if x.day is None])}"] if any(x.day is None for x in plan.lines) else []
    things = by_name(plan)
    lost = [a for x in plan.lines for a in x.after if norm(a) not in things]
    gaps += [f"day of {names(lost)}, on which something hangs"] if lost else []
    gaps += [w for w, v in (("start money", plan.money), ("running cost per month", plan.running), ("credit line", plan.credit), ("reserve", plan.reserve)) if v is None]
    said = ["Not given, so not guessed: " + "; ".join(gaps) + "."] if gaps else ["Nothing is missing in the input."]
    unsaid = [x.name for x in plan.lines if not x.said]
    said += [f"Counted as hoped, because the line does not say sure: {names(unsaid)}."] if unsaid else []
    early, late = [x.name for x in plan.lines if x.day and x.day < plan.start], [x.name for x in plan.lines if x.day and x.day > end]
    said += [f"Before the start day, so not counted: {names(early)}."] if early else []
    said += [f"After the last day, so not counted: {names(late)}."] if late else []
    said += ["Not used: " + "; ".join(plan.unused[:2]) + (f" and {len(plan.unused) - 2} more" if len(plan.unused) > 2 else "") + "."] if plan.unused else []
    said += ["Check: " + d for d in plan.doubts[:1 if brief else 3]] + ([f"{len(plan.doubts) - (1 if brief else 3)} more to check like this."] if len(plan.doubts) > (1 if brief else 3) else [])
    return out, said


def render(plan, new=None, said=(), part=Fraction(1), full=False):
    now = new or plan
    end = max(last_day(plan), last_day(now))
    known = [f"start money {money(plan.money)}" if plan.money is not None else "start money not given"]
    known += [f"{w} {money(v)}" for w, v in (("credit line", plan.credit), ("running cost a month", plan.running), ("reserve", plan.reserve)) if v is not None]
    head = textwrap.wrap(f"Cash table, {show_day(plan.start)} to {show_day(end)}: {', '.join(known)}.", WIDTH)
    if new:
        head.append(clean("Changed: " + "; ".join(said), WIDTH - 1) + ".")
    hoped = any(x.hoped for p in (plan, now) for x in counted(p, end))
    if new:
        cases = [("As written, all money", plan, Fraction(1))] + ([("As written, without hoped", plan, Fraction(0))] if hoped else [])
        cases += [("Changed, all money" if part == 1 else f"Changed, {plain(part * 100)}% of hoped", now, part)] + ([("Changed, without hoped", now, Fraction(0))] if hoped and part else [])
    else:
        cases = [("All money as written" if hoped else "As written", plan, Fraction(1))] + ([("Without hoped money", plan, Fraction(0))] if hoped else [])
    for limit in (4, 2, 1):
        sums, rest = notes(now, part, end, limit < 4)
        gap = [""] if limit > 1 else []
        below = gap + worst(cases, end) + gap + too_early(now, None if full else limit) + gap
        below += [w for t in sums + rest for w in textwrap.wrap(t, WIDTH)]
        below.append("It is arithmetic from your list. It cannot know if a sum or a day is true, what is not in the list, interest or the tax you owe.")
        room = MAX_LINES - len(head) - 1 - len(below)
        if room >= 6 or full:
            break
    rows = table(now, plan if new else None, part, end, None if full else room)
    return "\n".join(head + [""] + rows + below) + "\n"


def read_text(path):
    with open(path, "rb") as fh:
        raw = fh.read(5_000_001)
    if len(raw) > 5_000_000:
        raise InputError(f"{path} is too big for a list of payments")
    if raw[:2] == b"PK" or raw[:4] == b"\xd0\xcf\x11\xe0" or raw[:4] == b"%PDF":
        raise InputError(f"{path} is no text file. Save the table as CSV first")
    if raw[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return raw.decode("utf-16")
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return raw.decode("cp1252", "replace")


class Args(argparse.ArgumentParser):
    def error(self, message):
        raise InputError(message + ". How to call it: --help")


def main(argv=None) -> int:
    ap = Args(prog="cash_days.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter, allow_abbrev=False)
    ap.add_argument("files", nargs="+")
    ap.add_argument("--drop", action="append", metavar="NAME")
    ap.add_argument("--move", action="append", metavar="NAME=+14")
    ap.add_argument("--hoped", metavar="PERCENT")
    ap.add_argument("--full", action="store_true")
    try:
        a = ap.parse_args(argv)
        if a.hoped is not None:
            m = re.fullmatch(r"\s*(\d{1,3}(?:\.\d+)?)\s*%?\s*", a.hoped)
            if not m or Fraction(m.group(1)) > 100:
                raise InputError("--hoped wants a percent from 0 to 100")
            a.hoped = Fraction(m.group(1))
        plan = parse([(str(f).replace("\\", "/").rsplit("/", 1)[-1], read_text(f)) for f in a.files])
        new, said = changed(plan, a) if a.drop or a.move or a.hoped is not None else (None, ())
        text = render(plan, new, said, Fraction(1) if a.hoped is None else a.hoped / 100, a.full)
    except OSError as e:
        print(f"error: cannot read {e.filename}: {(e.strerror or 'no reason given').lower()}", file=sys.stderr)
        return 2
    except (ValueError, csv.Error) as e:
        print("error: " + " ".join(str(e).split()), file=sys.stderr)
        return 2
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
