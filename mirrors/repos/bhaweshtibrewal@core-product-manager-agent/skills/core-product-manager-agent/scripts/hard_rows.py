#!/usr/bin/env python3
"""Twenty rows that break imports, forms and exports. Put them in, take them out, see what changed. Standard library, no network.

    python3 hard_rows.py make hard.csv        writes the rows (a new file, never over one that exists)
    (import hard.csv into a TEST account of the product, then export the same records)
    python3 hard_rows.py check back.csv       compares the export with what went in
    python3 hard_rows.py sample               the same for an invented export, to see what it finds

No import in the product? Type rows 02, 05, 07 and 13 into the form by hand and export those: only rows that come back are judged,
the missing ones are listed. Columns in your export may have any name and order: rows are found by their address (h01 to h20 at
example.com, a domain nobody owns), so the export needs the email column.

It does NOT see: what the screen shows, what a mail or a PDF makes of the text, speed and whether another account can see the rows.
A zero in another column of the export can hide that the amount of row 10 is empty: look at that row yourself.
Exit code: 0 every row came back unchanged, 1 something changed or is missing, 2 nothing was compared.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import html
import re
import sys
import tempfile
from pathlib import Path

AT = "@"
HEAD = ("name", "email", "phone", "amount", "date", "note")
BASE = {"name": "Test Row", "phone": "5550100", "amount": "10.00", "date": "2026-05-20", "note": "plain"}
# number: (field, value, what it tests)
ROWS = {
    1: ("name", "Plain Control", "a normal row"),
    2: ("name", 'Anna "Ann" Lee, Ltd', "comma and quotes"),
    3: ("note", "first line\nsecond line", "line break"),
    4: ("name", "Zo\u00eb M\u00fcller \u5317\u4eac \u0645\u062d\u0645\u062f", "accents and other scripts"),
    5: ("name", "Rita \U0001F469\u200D\U0001F469\u200D\U0001F467", "emoji of several signs"),
    6: ("name", "Null", "a real family name that code reads as empty"),
    7: ("phone", "00" + "5550123", "zeros in front"),
    8: ("note", "12345678" * 2 + "987", "a number longer than 15 digits"),
    9: ("amount", "1234.50", "cents"),
    10: ("amount", "0", "zero is not empty"),
    11: ("date", "2026-03-04", "day and month can be swapped"),
    12: ("date", "2028-02-29", "29 February"),
    13: ("name", "=1+1", "a formula in a spreadsheet"),
    14: ("note", "@home and -5 degrees", "starts like a formula"),
    15: ("note", "<b>5 & 6</b>", "marks that HTML uses"),
    16: ("name", "  Tom Space  ", "spaces around a name"),
    17: ("note", "long " * 1000 + "end", "5,003 characters"),
    18: ("name", "O'Brien", "apostrophe"),
    19: ("name", "Same Person", "the same address twice, first in small letters"),
    20: ("name", "Same Person", "the same address twice, then in capitals"),
}


class Stop(Exception):
    """Nothing was compared. The message says what to fix."""


def address(n: int) -> str:
    return f"H19{AT}EXAMPLE.COM" if n == 20 else f"h{n:02d}{AT}example.com"


def record(n: int) -> dict:
    field, value, _ = ROWS[n]
    return dict(BASE, email=address(n), **{field: value})


def make(path: str) -> int:
    try:
        with open(path, "x", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, HEAD)
            w.writeheader()
            w.writerows(record(n) for n in ROWS)
    except FileExistsError:
        raise Stop(f"{path} exists. Give a new name, nothing is overwritten.") from None
    print(f"Wrote {len(ROWS)} rows to {path}. Import them into a test account, export and run: hard_rows.py check <export>")
    return 0


def load(path: str) -> tuple[list[list[str]], list[str]]:
    p = Path(path)
    if not p.is_file():
        raise Stop(f"File not found: {path}")
    raw, notes = p.read_bytes(), []
    if raw[:2] == b"PK":
        raise Stop(f"{p.name} is an Excel file. Export as CSV.")
    try:
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp1252", "replace")
        notes.append("The export is not UTF-8. Names in other scripts cannot survive this")
    csv.field_size_limit(10_000_000)
    first = text.lstrip("\r\n").splitlines()[0] if text.strip() else ""
    rows = [r for r in csv.reader(text.splitlines(keepends=True), delimiter=max(",;\t", key=first.count)) if any(c.strip() for c in r)]
    if not rows:
        raise Stop(f"{p.name} is empty.")
    return rows, notes


def as_number(text: str) -> float | None:
    m = re.fullmatch(r"[^\d.,-]{0,4}\s*(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?)\s*\D{0,4}", text.strip())
    return float(m[1].replace(",", "")) if m else None


def as_date(text: str) -> dt.date | None:
    for f in ("%Y-%m-%d", "%Y/%m/%d", "%d %b %Y", "%d %B %Y", "%b %d, %Y", "%B %d, %Y"):
        try:
            return dt.datetime.strptime(re.sub(r"[T ]\d\d:\d\d.*$", "", text.strip()), f).date()
        except ValueError:
            pass
    return None


def judge(n: int, cells: list[str]) -> tuple[str, str]:
    """('ok' | 'note' | 'CHANGED', what happened) for one row that came back."""
    field, want, _ = ROWS[n]
    norm = [c.replace("\r\n", "\n") for c in cells]
    joined = "\n".join(norm)
    if n in (13, 14):
        if want in norm:
            return "CHANGED", "came back as it went in: a spreadsheet can run it as a formula. Export it with a tab in front, inside the quotes"
        if any(c.strip("\t' ") == want for c in norm):
            return "ok", "made safe for a spreadsheet"
    if field == "amount":
        if any(as_number(c) == float(want) for c in cells):
            return "ok", ""
        return "CHANGED", "zero came back empty" if n == 10 else f"no cell holds {want}"
    if field == "date":
        good, dates = dt.date.fromisoformat(want), [d for d in map(as_date, cells) if d]
        if good in dates:
            return "ok", ""
        flat = [re.sub(r"\D+", "/", c.strip()).strip("/") for c in cells]
        if n == 11 and (dt.date(2026, 4, 3) in dates):
            return "CHANGED", "day and month are swapped"
        if any(f in ("03/04/2026", "3/4/2026", "04/03/2026", "4/3/2026") for f in flat):
            return "CHANGED", "the export writes a date that reads as March or April, by country. Write 2026-03-04"
        if n == 12 and any(f in ("29/02/2028", "29/2/2028", "02/29/2028", "2/29/2028") for f in flat):
            return "note", "right, but written so that another country can misread other dates"
        return "CHANGED", f"no cell holds {want}" + (f", found {dates[0]}" if dates else "")
    if want in norm:
        return "ok", ""
    if n == 16 and want.strip() in norm:
        return "ok", "spaces removed"
    if n == 7 and any(re.sub(r"\D", "", c) == want.lstrip("0") for c in cells):
        return "CHANGED", "the zeros in front are gone: the field is stored as a number"
    if n == 8 and re.search(rf"1\.{want[1:8]}\d*E\+?18|{want[:14]}\d{{5}}", joined):
        return "CHANGED", "the last digits are gone: the field is stored as a number"
    if n == 17:
        longest = max(norm, key=len)
        return "CHANGED", f"cut at {len(longest):,} characters. Was the person told?"
    if want in html.unescape(joined):
        return "CHANGED", "came back with HTML codes inside (&lt; or &amp;): it is stored escaped"
    if n == 15 and "5 & 6" in joined:
        return "CHANGED", "the marks were removed without a word"
    if n == 3 and "first line" in joined:
        return "CHANGED", "the line break is gone"
    if n in (4, 5) and re.search("\u00c3|\u00e2|\ufffd|\\?\\?", joined):
        return "CHANGED", "letters turned into signs: one step does not use UTF-8"
    return "CHANGED", f'no cell holds "{want[:30]}"'


def check(path: str) -> int:
    rows, notes = load(path)
    back: dict[int, list[list[str]]] = {}
    for r in rows:
        m = re.search(r"\bh(\d\d)@example\.com", " ".join(r), re.I)
        if m and int(m[1]) in ROWS:
            back.setdefault(20 if f"H19{AT}" in " ".join(r) else int(m[1]), []).append(r)
    if not back:
        raise Stop(f"None of the test addresses (h01{AT}example.com and so on) is in {Path(path).name}. Export the email column too.")
    bad = 0
    for n, (_, _, what) in ROWS.items():
        got = back.get(n)
        if n in (19, 20):
            continue
        if not got:
            state, why = "MISSING", "did not come back. Did the import say so?"
        else:
            state, why = judge(n, got[0])
            if len(got) > 1:
                state, why = "CHANGED", f"came back {len(got)} times"
        bad += state in ("MISSING", "CHANGED")
        print(f"  {n:02d} {state:<8} {what}" + (f": {why}" if why else ""))
    same = len(back.get(19, [])) + len(back.get(20, []))
    print(f"  19 {'note' if same else 'MISSING':<8} one address in small and in capital letters: {same} record(s) came back. Decide: one person or two?")
    bad += not same
    for x in notes:
        print(f"  !! {x}")
    found = sum(1 for n in ROWS if n in back and n < 19)
    print(f"\nRead: {len(rows)} lines. Test rows found: {found} of 18 and the double address. Changed or missing: {bad}. Delete the test records now.")
    return 1 if bad or notes else 0


def sample() -> int:
    """The invented export. The emoji of row 05 holds invisible joining signs, which the crew's hub refuses in a file, so it is put in here."""
    with tempfile.TemporaryDirectory() as t:
        back = Path(t, "back.csv")
        kept = Path(__file__).resolve().parent / "sample" / "back.csv"
        if not kept.is_file():
            raise Stop(f"File not found: {kept}")
        back.write_bytes(kept.read_bytes().replace(b"{name of row 05}", ROWS[5][1].encode("utf-8")))
        return check(str(back))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("what", choices=("make", "check", "sample"))
    ap.add_argument("file", nargs="?")
    a = ap.parse_args(argv)
    if (a.what == "sample") == bool(a.file):
        ap.error("make and check need a file, sample takes none")
    try:
        if a.what == "sample":
            return sample()
        return make(a.file) if a.what == "make" else check(a.file)
    except (Stop, csv.Error) as e:
        print(f"NOTHING {'WRITTEN' if a.what == 'make' else 'COMPARED'}. {e}")
        return 2


if __name__ == "__main__":
    sys.exit(main())
