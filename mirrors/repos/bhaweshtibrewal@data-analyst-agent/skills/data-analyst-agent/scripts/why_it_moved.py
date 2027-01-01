#!/usr/bin/env python3
"""Did the number really move, and where? One CSV with one row for each sign-up, order or payment. Standard library only,
reads only, no network.

usage: why_it_moved.py export.csv --date signed_up [--done activated_on [--within 7]] [--by source,device]
                       [--days 7] [--asof 2026-12-28] [--id id] [--exclude test-ids.txt] [--dates dmy|mdy]

--date     the column with the day of the row
--done     the column that says it worked: a date, or yes and no. Without it only the count is compared
--within   with a date in --done: it counts only when it happened within so many days. Rows younger than that are left
           out, because they had no time yet
--by       columns to split by. Default: every column with 2 to 12 different values
--days     length of each period (default 7). The last full period is compared with the one before it
--asof     the last day with complete data (default: the last day in the file)
--exclude  a file with one id on each line, or a CSV with an id column: your own tests. Needs --id

What the words mean: MOVED = chance alone explains it less than 1 time in 20. CANNOT TELL = chance explains it easily.
It does NOT see why people did something, rows your tool never recorded or whether your definition is a good one.
Exit code: 0 the comparison was made, 1 made but the data has a hole or odd rows, 2 it could not be made.
"""
import argparse
import csv
import datetime as dt
import io
import math
import re
import statistics
import sys

YES, NO = {"yes", "y", "true", "1", "x", "paid", "succeeded"}, {"", "no", "n", "false", "0", "null", "none", "-", "failed", "n/a"}
SMALL = 30  # under this many rows a percentage says little: counts are shown. A rule of thumb


def fail(message):
    print(f"why_it_moved: {message}", file=sys.stderr)
    raise SystemExit(2)


def text_of(path):
    try:
        with open(path, "rb") as fh:
            raw = fh.read()
    except OSError as err:
        fail(f"cannot open {path}: {err.strerror}")
    for enc in ["utf-16"] if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else ["utf-8-sig", "cp1252"]:
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    fail(f"{path} is not a text file. Save it as CSV first")


def norm(name):
    return " ".join(name.strip().lower().replace("_", " ").split())


def table(path):
    text = text_of(path)
    lines = [x for x in text.splitlines() if x.strip()]
    if not lines:
        fail(f"{path} is empty")
    rows = [r for r in csv.reader(io.StringIO(text, newline=""), delimiter=max(",;\t", key=lines[0].count)) if any(c.strip() for c in r)]
    head = [norm(c) for c in rows[0]]
    double = sorted({h for h in head if h and head.count(h) > 1})
    if double:
        fail(f"{path} has the column {double[0]!r} twice")
    if len(rows) < 2:
        fail(f"{path} has a header but no rows, so nothing was checked")
    return head, [dict(zip(head, [c.strip() for c in r] + [""] * len(head))) for r in rows[1:]]


def order_of(values):
    pairs = [(int(m[1]), int(m[2])) for v in values if (m := re.match(r"(\d{1,2})[/.\-](\d{1,2})[/.\-]\d{2,4}", v))]
    if not pairs:
        return "dmy"
    one, two = max(p[0] for p in pairs), max(p[1] for p in pairs)
    if one > 12 >= two:
        return "dmy"
    if two > 12 >= one:
        return "mdy"
    fail("dates like 03/04/2026 can be read two ways here. Run again with --dates dmy (3 April) or --dates mdy (March 4)")


def day(value, order):
    v = value.strip()
    m = re.match(r"(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?=$|[ T])", v)
    if m:
        parts = int(m[1]), int(m[2]), int(m[3])
    else:
        m = re.match(r"(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})(?=$|[ T,])", v)
        if not m:
            return None
        parts = (int(m[3]), int(m[2]), int(m[1])) if order == "dmy" else (int(m[3]), int(m[1]), int(m[2]))
    try:
        return dt.date(*parts)
    except ValueError:
        return None


def wilson(k, n):
    z = 1.96
    mid, wide = (k + z * z / 2) / (n + z * z), z * math.sqrt(k * (n - k) / n + z * z / 4) / (n + z * z)
    return max(0.0, mid - wide), min(1.0, mid + wide)


def gap(k1, n1, k0, n0):
    """Newcombe's range for the difference of two rates, new minus old."""
    a, b, p, q = *wilson(k1, n1), k1 / n1, k0 / n0
    c, d = wilson(k0, n0)
    return p - q - math.sqrt((p - a) ** 2 + (d - q) ** 2), p - q + math.sqrt((b - p) ** 2 + (q - c) ** 2)


def coin(a, b):
    """How often chance gives a split of a + b at least this uneven when both periods are really alike."""
    n, k = a + b, min(a, b)
    if n > 2000:
        return math.erfc(abs(a - b) / math.sqrt(2 * n))
    return min(1.0, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n)


def pct(x):
    return f"{100 * x:.0f}%"


def split(now, old, col):
    """Each group's part of the move in points: from its share (mix) and from its own rate. The parts add up to the move."""
    def count(rows):
        out = {}
        for r in rows:
            c = out.setdefault(r[col] or "(blank)", [0, 0])
            c[0] += 1
            c[1] += r["_done"]
        return out
    a, b = count(now), count(old)
    n1, n0 = len(now), len(old)
    middle = (sum(r["_done"] for r in now) / n1 + sum(r["_done"] for r in old) / n0) / 2
    out = []
    for v in sorted(set(a) | set(b)):
        (x1, k1), (x0, k0) = a.get(v, (0, 0)), b.get(v, (0, 0))
        r1 = k1 / x1 if x1 else k0 / x0
        r0 = k0 / x0 if x0 else k1 / x1
        w1, w0 = x1 / n1, x0 / n0
        out.append((v, x0, k0, x1, k1, 100 * (w1 - w0) * ((r1 + r0) / 2 - middle), 100 * (w1 + w0) / 2 * (r1 - r0)))
    return sorted(out, key=lambda r: -abs(r[5] + r[6]))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("export")
    ap.add_argument("--date", required=True)
    ap.add_argument("--done")
    ap.add_argument("--within", type=int)
    ap.add_argument("--by")
    ap.add_argument("--days", type=int, default=7)
    ap.add_argument("--asof")
    ap.add_argument("--id")
    ap.add_argument("--exclude")
    ap.add_argument("--dates", choices=("dmy", "mdy"))
    a = ap.parse_args(argv)
    if a.days < 1 or (a.within is not None and a.within < 0):
        fail("--days must be 1 or more and --within 0 or more")
    head, rows = table(a.export)
    asked = [norm(c) for c in (a.by or "").split(",") if c.strip()]
    for c in [a.date, a.done, a.id, *asked]:
        if c and norm(c) not in head:
            fail(f"there is no column {c!r}. The columns are: {', '.join(head)[:200]}")
    dcol, done, idc = norm(a.date), norm(a.done) if a.done else None, norm(a.id) if a.id else None
    order = a.dates or order_of([r[dcol] for r in rows] + ([r[done] for r in rows] if done else []))
    odd, notes = [], []
    if a.exclude:
        if not idc:
            fail("--exclude needs --id, the column with the ids")
        lines = [x.strip().strip('"') for x in text_of(a.exclude).splitlines() if x.strip()]
        first = [norm(c) for c in lines[0].split(",")] if lines else []
        at = next((first.index(n) for n in (idc, "id", "account id", "user id", "email", "account") if n in first), None)
        own = {x.split(",")[at or 0].strip().strip('"').lower() for x in lines[0 if at is None else 1:]} - {""}
        if not own:
            fail(f"{a.exclude} has no ids. An empty list would count your own tests as customers")
        kept = [r for r in rows if r[idc].lower() not in own]
        notes.append(f"{len(rows) - len(kept)} rows of your own tests left out ({len(own)} ids in the list)")
        if len(kept) == len(rows):
            odd.append(f"none of the {len(own)} ids in {a.exclude} is in the file. Is --id the right column?")
        rows = kept
    if idc:
        seen, kept = set(), []
        for r in rows:
            if r[idc] and r[idc].lower() in seen:
                continue
            seen.add(r[idc].lower())
            kept.append(r)
        if len(kept) < len(rows):
            odd.append(f"{len(rows) - len(kept)} rows have an id that was there before. The first one was counted")
        rows = kept
    good, unread, before = [], 0, 0
    is_date = bool(done) and any(day(r[done], order) for r in rows)
    if a.within is not None and not is_date:
        fail("--within needs dates in the --done column")
    strange = {}
    for r in rows:
        r["_day"] = day(r[dcol], order)
        if r["_day"] is None:
            unread += 1
            continue
        r["_done"] = 0
        if done:
            v = r[done].lower()
            when = day(r[done], order)
            if when:
                before += when < r["_day"]
                r["_done"] = int(when >= r["_day"] and (a.within is None or (when - r["_day"]).days <= a.within))
            elif v in YES and not is_date:
                r["_done"] = 1
            elif v not in NO:
                strange[v] = strange.get(v, 0) + 1
                continue
        good.append(r)
    if unread:
        odd.append(f"{unread} rows have no date that could be read in {dcol!r}")
    if before:
        odd.append(f"{before} rows were done before they started. They count as not done")
    if strange:
        odd.append(f"{sum(strange.values())} rows say {', '.join(repr(k) for k in list(strange)[:3])} in {done!r}: neither yes, no nor a date. Left out")
    if not good:
        fail("no row could be read. " + "; ".join(odd))
    last = max(r["_day"] for r in good)
    try:
        end = dt.date.fromisoformat(a.asof) if a.asof else last
    except ValueError:
        fail(f"--asof {a.asof!r} is not a date like 2026-12-28")
    if a.within:
        end -= dt.timedelta(days=a.within)
        young = sum(r["_day"] > end for r in good)
        if young:
            notes.append(f"{young} rows younger than {a.within} days left out: they had no time yet")
    start = min(r["_day"] for r in good)
    cut = lambda k: (end - dt.timedelta(days=a.days * (k + 1) - 1), end - dt.timedelta(days=a.days * k))
    pick = lambda k: [r for r in good if cut(k)[0] <= r["_day"] <= cut(k)[1]]
    if cut(1)[0] < start:
        fail(f"the file starts on {start}. Two periods of {a.days} days up to {end} need data from {cut(1)[0]}. Use fewer --days")
    now, old = pick(0), pick(1)
    if not now and not old:
        fail(f"there are no rows between {cut(1)[0]} and {end}")
    print(f"{len(now)} rows from {cut(0)[0]} to {cut(0)[1]} against {len(old)} from {cut(1)[0]} to {cut(1)[1]}.")
    for x in notes:
        print(f"  {x}")

    by_day = {}
    for r in good:
        by_day[r["_day"]] = by_day.get(r["_day"], 0) + 1
    holes = []
    for k in range((end - cut(1)[0]).days + 1):
        d = cut(1)[0] + dt.timedelta(days=k)
        same = [by_day.get(d - dt.timedelta(days=7 * j), 0) for j in (-4, -3, -2, -1, 1, 2, 3, 4) if start <= d - dt.timedelta(days=7 * j) <= min(end, last)]
        if len(same) >= 3 and by_day.get(d, 0) == 0 and statistics.median(same) >= 4:
            holes.append(f"{d:%a} {d}: 0 rows, usually about {statistics.median(same):.0f} on that weekday")
    if holes or odd:
        print("\n1. IS THE DATA WHOLE? No. Look at this before you believe any number below:")
        for x in holes + odd:
            print(f"  {x}")
    else:
        print("\n1. IS THE DATA WHOLE? No empty day, no odd row found.")

    past = [len(pick(k)) for k in range(1, 9) if cut(k)[0] >= start]
    chance = coin(len(now), len(old))
    change = f"{(len(now) - len(old)) / len(old):+.0%}" if old else "new"
    inside = len(past) >= 4 and min(past) <= len(now) <= max(past)
    print(f"\n2. HOW MANY: {len(old)} -> {len(now)} ({change}). " + ("CANNOT TELL" if chance >= 0.05 or inside else "MOVED") +
          f". Chance alone gives a gap like this {'less than 1' if chance < 0.01 else f'{100 * chance:.0f}'} time{'' if chance < 0.015 else 's'} in 100.")
    if len(past) >= 4:
        print(f"  Your last {len(past)} periods were between {min(past)} and {max(past)}: this one is {'inside' if inside else 'outside'} that.")

    moved = False
    if done and now and old:
        k1, k0, n1, n0 = sum(r["_done"] for r in now), sum(r["_done"] for r in old), len(now), len(old)
        p1, p0 = k1 / n1, k0 / n0
        lo, hi = gap(k1, n1, k0, n0)
        moved = lo > 0 or hi < 0
        print(f"\n3. HOW MANY OF THEM {done.upper()}: {k0} of {n0} ({pct(p0)}) -> {k1} of {n1} ({pct(p1)}). " + ("MOVED" if moved else "CANNOT TELL") + ".")
        print(f"  The real change is somewhere between {100 * lo:+.0f} and {100 * hi:+.0f} points.")
        if not moved and k1 * n0 != k0 * n1:
            mid = (p1 + p0) / 2
            need = math.ceil(16 * mid * (1 - mid) / (p1 - p0) ** 2)
            wait = math.ceil(need / max(1, (n1 + n0) / 2))
            room = ((end - start).days + 1) // 2
            print(f"  A change of this size shows from about {need:,} rows in each period. You have {min(n1, n0)}. " +
                  (f"Your file has room for more: run again with --days {room // 7 * 7}." if room // 7 * 7 > a.days else
                   f"Wait until you can compare {a.days * wait} days with {a.days * wait} days." if wait <= 13 else
                   "At your size that takes too long: talk to five people instead."))
        cols = asked or [c for c in head if c not in (dcol, done, idc) and 2 <= len({r[c] for r in now + old}) <= 12]
        found = [(c, split(now, old, c)) for c in cols]
        if found and k1 * n0 != k0 * n1:
            found.sort(key=lambda f: -abs(f[1][0][5] + f[1][0][6]))
            print(f"\n4. WHERE: the move of {100 * (p1 - p0):+.1f} points, split. Looked at {len(found)} columns, {sum(len(f[1]) for f in found)} groups." +
                  ("" if moved else " As the move itself may be chance, so may this."))
            for c, parts in found[:2]:
                print(f"  {'by ' + c:<18}{'before':>12}{'now':>12}{'points':>9}{'= mix':>8}{'+ rate':>8}")
                for v, x0, d0, x1, d1, mix, rate in parts[:5]:
                    small = "  too few to say" if min(x0, x1) < SMALL else ""
                    print(f"    {v[:16]:<16}{f'{d0} of {x0}':>12}{f'{d1} of {x1}':>12}{mix + rate:>+9.1f}{mix:>+8.1f}{rate:>+8.1f}{small}")
                if len(parts) > 5:
                    print(f"    and {len(parts) - 5} more groups: {sum(p[5] + p[6] for p in parts[5:]):+.1f} points")
            print("  mix = there are more or fewer of them now. rate = they do it more or less often.")
            c, parts = found[0]
            mix, rate, top = sum(p[5] for p in parts), sum(p[6] for p in parts), parts[0]
            share = (top[5] + top[6]) / (100 * (p1 - p0))
            if not moved:
                print("  READ: nothing to act on yet. Do not change the product because of this table.")
            elif abs(mix) > 2 * abs(rate):
                print(f"  READ: mostly other people, not worse ones. The share of the groups in {c} changed. Look at what sent them, not at the product.")
            elif share > 0.6 and abs(top[6]) > abs(top[5]):
                print(f"  READ: it sits in {c} = {top[0]}. Do it yourself as such a person today and look at what changed there.\n  It was found by looking at {sum(len(f[1]) for f in found)} groups, so check it before you build anything.")
            else:
                print("  READ: no single group carries it. Look for something that hit everybody: a release, a price, an outage, the tracking itself.")
    elif not done:
        print("\nAdd --done with the column that says it worked, to compare the rate and to see where it moved.")
    return 1 if holes or odd else 0


if __name__ == "__main__":
    sys.exit(main())
