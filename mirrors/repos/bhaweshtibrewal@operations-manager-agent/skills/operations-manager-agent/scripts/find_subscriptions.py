#!/usr/bin/env python3
"""Find repeating charges in a bank or card export and draft the accounts list from them. Reads only, no network.

Usage:
    python3 -I find_subscriptions.py bank.csv [card.csv ...] [--mail receipts.csv] [--out accounts-draft.csv]
                                     [--dates dmy|mdy] [--spend negative|positive] [--once-min 20]

Finds: what repeats, how often, the next date, the cost for a year, a price that went up, two charges from one vendor
in the same month, a charge that stopped and a charge seen once that could be a yearly plan. A domain, hosting or
certificate charge is listed whatever it costs: a lapsed domain takes the site and the mail with it. Every row it drafts says
UNVERIFIED with the evidence: a charge shows that money left, never which plan it was or who owns the login.

The export needs a date, a description and an amount (or a money-out column). Card numbers, references and payees of
transfers are not printed: a line that names the bank's word for a transfer is only counted, in English or in German. A bank
with words of its own can still show a name, so read the list before you share it. Each currency keeps a total of its own.
--out never writes over a file that exists.
Exit code 0 when it ran, 2 when it could not read the input.
"""
import argparse
import collections
import csv
import datetime as dt
import io
import os
import re
import statistics
import sys
import unicodedata

TOOL = "find_subscriptions"
BANK = {
    "date": ("date", "transaction date", "trans date", "trans. date", "posting date", "posted date", "post date", "booking date",
             "completed date", "date completed (utc)", "value date", "started date", "datum", "buchungstag", "buchungsdatum", "buchung", "valutadatum", "wertstellung"),
    "text": ("description", "merchant", "merchant name", "payee", "name", "narrative", "narration", "details", "transaction details",
             "transaction description", "counterparty", "counter party", "reference", "memo", "particulars", "beschreibung",
             "verwendungszweck", "buchungstext"),
    "amount": ("amount", "transaction amount", "amount (gbp)", "amount (usd)", "amount (eur)", "amount (inr)", "total amount", "value", "betrag",
               "betrag (eur)", "betrag (€)", "umsatz"),
    "out": ("debit", "debit amount", "money out", "paid out", "withdrawal", "withdrawals", "withdrawal amt.", "withdrawal amount"),
    "currency": ("currency", "ccy", "payment currency", "währung", "waehrung", "wahrung"),
    "kind": ("buchungstext", "umsatztyp", "umsatzart", "vorgang"),  # where a German bank writes Dauerauftrag or Überweisung
}
NOISE = set("""POS CARD PURCHASE PAYMENT RECURRING DEBIT DIRECT DD VISA MASTERCARD MC CHECKCARD PAYPAL PP SQ SP TST PY ONLINE WEB
WWW HTTP HTTPS THE TO AT ON FROM REF COM INC LLC LTD LIMITED GMBH BV PTY CO CORP INTERNET BILL SUBSCRIPTION SUBSCR INTL""".split())
PRIVATE = re.compile(r"\b(TRANSFER|TFR|PAYROLL|SALARY|WAGES|RENT|MORTGAGE|LOAN|ATM|CASH|DIVIDEND|TAX|HMRC|IRS|STANDING ORDER|ZELLE|VENMO|"
                     r"UPI|NEFT|IMPS|INTEREST|FASTER PAYMENTS?|FPS|FPI|FPO|STANDING|BIZUM|PIX|E-?TRANSFER|"
                     r"(KALT|WARM)?MIETE|MIETZAHLUNG|(GEHALT|LOHN)(S?ZAHLUNG)?|DAUERAUFTRAG\w*|\w*(UE|Ü|U)BERWEISUNG\w*)\b")
# These also carry direct debits, which is how many plans are paid, so they are private only when nothing says so.
MAYBE_PRIVATE = re.compile(r"\b(SEPA|BACS|PAYMENT TO)\b")
DIRECT_DEBIT = re.compile(r"\b(DIRECT DEBIT|DD|SDD|CORE|\w*LASTSCHRIFT|PRELEVEMENT|PRÉLÈVEMENT|INCASSO|ADEUDO|ADDEBITO)\b")
SOFT = re.compile(r"\.(COM|IO|AI|APP|DEV|CO|NET|ORG)\b|SUBSCR|ANNUAL|YEARLY|RENEW|HOST|DOMAIN|CLOUD|SOFTWARE|LICEN|MEMBERSHIP|\bPRO\b|LABS|SAAS|PLAN\b")
# Sellers of domains, hosting and certificates. A small charge here is listed too, because missing it is what hurts.
DOMAINS = re.compile(r"(?<![A-Z0-9])(NAMECHEAP|GO ?DADDY|PORKBUN|GANDI|NAMESILO|HOVER|DYNADOT|SPACESHIP|NAME\.COM|ENOM|TUCOWS|EPIK|DNSIMPLE|INWX|"
                     r"INFOMANIAK|IONOS|1&1|1AND1|STRATO|HETZNER|NETCUP|HOST ?EUROPE|OVH(CLOUD)?|TRANSIP|LOOPIA|ONE\.COM|123-?REG|FASTHOSTS|KRYSTAL|"
                     r"HOSTINGER|BLUEHOST|SITEGROUND|DREAMHOST|HOSTGATOR|A2 HOSTING|NAMEHERO|BIGROCK|RESELLERCLUB|CRAZY DOMAINS|VENTRAIP|"
                     r"NETWORK SOLUTIONS|REGISTER\.COM|DOMAIN\.COM|SQUARESPACE|CLOUDFLARE|ONAMAE|SSLS|DIGICERT|SECTIGO|GOGETSSL|DOMAINS?|"
                     r"REGISTRAR|SSL|CERTIFICATE)(?![A-Z0-9])")
COIN = re.compile(r"[€$£¥₹]|(?<![^\W\d_])[^\W\d_]{3}(?![^\W\d_])")
COIN_CODES = {"€": "EUR", "£": "GBP", "₹": "INR"}  # $ and ¥ each belong to more than one country, so they stay a sign
THREE_DECIMALS = {"BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"}
DOT_IS_DECIMAL = re.compile(r"\d\.(\d{1,2}|\d{4,})\D*$|(?<![\d.,])0\.\d{3}\D*$")
#         name            low high median  charges a year, fewest charges that prove it
CYCLES = (("weekly", 6, 8, 52, 4), ("monthly", 26, 35, 12, 3), ("quarterly", 84, 98, 4, 2), ("half-yearly", 175, 190, 2, 2),
          ("yearly", 350, 380, 1, 2))

def fail(message):
    print(f"{TOOL}: {message}", file=sys.stderr)
    raise SystemExit(2)


def read_table(path, wanted, required, search_rows=1):
    """Rows of a CSV as dicts with lower-case keys, each with its line number under "_line".

    `wanted` maps a field to the header names it may have. Handles commas, semicolons and tabs, quoted fields and
    the byte order mark spreadsheets add. Stops with a clear message instead of guessing at a missing column.
    """
    try:
        with open(path, "rb") as fh:
            raw = fh.read()
    except OSError as err:
        fail(f"cannot open {path}: {err.strerror}")
    text = None
    for enc in (["utf-16"] if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else ["utf-8-sig", "cp1252"]):
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    if text is None:
        fail(f"{path} is not a text file. Save it as CSV first")
    if not text.strip():
        fail(f"{path} is empty")
    sample = "\n".join(text.splitlines()[:max(search_rows, 5)])
    delim = max(",;\t", key=sample.count)
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delim)
    head, cols, seen, rows = None, {}, [], []
    for row in reader:
        if not any(c.strip() for c in row):
            continue
        if head is None:
            names = [unicodedata.normalize("NFC", c).strip().lower().replace("_", " ") for c in row]
            seen.append(", ".join(n for n in names if n)[:90])
            cols = {}
            for field, options in wanted.items():
                hit = next((names.index(o) for o in options if o in names), None)
                if hit is not None:
                    cols[field] = hit
            if all(f in cols for f in required):
                head = names
            elif len(seen) >= search_rows:
                missing = [f for f in required if f not in cols]
                fail(f"{path} has no column for: {', '.join(missing)}. The header read was: {seen[0]}")
            continue
        out = {f: (row[i].strip() if i < len(row) else "") for f, i in cols.items()}
        out["_line"] = reader.line_num
        out["_amount_head"] = head[cols["amount"]] if "amount" in cols else ""
        rows.append(out)
    if head is None:
        fail(f"{path} has no header row with: {', '.join(required)}. The first line read was: {seen[0]}")
    return rows


def iso_day(value):
    """A date written 2026-12-31, or None. Other styles are reported, never guessed."""
    try:
        return dt.date.fromisoformat((value or "").strip())
    except ValueError:
        return None


def day_arg(value):
    day = iso_day(value)
    if day is None:
        raise argparse.ArgumentTypeError(f"{value!r} is not a date like 2026-12-31")
    return day


def money(value, dot_is_decimal=False):
    """A number from 1,234.50 or 1.234,50 or (12.00) or -$5 or Rs. 500. None when it is not one.

    1.200 is a German 1200, unless the caller knows that this file writes its decimals with a dot.
    """
    text = re.sub(r"[^\W\d_]+/?\.", "", value or "")  # the dot of Rs. or kr. is not a decimal point
    text = re.sub(r"[^\d.,()\-+]", "", text).strip()
    if not re.search(r"\d", text):
        return None
    minus = text.startswith(("(", "-")) or text.endswith("-")
    text = text.strip("()+-")
    dot, comma = text.rfind("."), text.rfind(",")
    if comma > dot:
        # 1.234,50 has a decimal comma; 1,234 has a thousands comma
        text = text.replace(".", "").replace(",", ".") if len(text) - comma - 1 != 3 else text.replace(",", "")
    elif comma < 0 and re.fullmatch(r"[1-9]\d{0,2}(\.\d{3})+", text) and not (dot_is_decimal and text.count(".") == 1):
        text = text.replace(".", "")
    else:
        text = text.replace(",", "")
    try:
        number = float(text)
    except ValueError:
        return None
    return -number if minus else number


def coin(row):
    """(the currency of the currency column, the one written in the amount or in its heading). Either may be empty."""
    head = re.search(r"\(([^)]+)\)", row["_amount_head"])
    mark = COIN.search((row.get("out") or row.get("amount") or "").upper()) or COIN.fullmatch(head[1].upper() if head else "")
    said, mark = (row.get("currency") or "").upper(), mark[0] if mark else ""
    return COIN_CODES.get(said, said), COIN_CODES.get(mark, mark)


def read_dates(rows, order):
    """Fill row["day"]. Slash dates need one order for the whole file; when nothing settles it, stop and ask."""
    parts = []
    for row in rows:
        text = re.split(r"[ T]\d{1,2}:", row["date"])[0].strip().rstrip(",")
        row["day"] = iso_day(text.replace("/", "-")) if re.match(r"\d{4}[-/]", text) else None
        if row["day"] is None:
            m = re.match(r"(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})$", text)
            if m:
                parts.append((row, int(m[1]), int(m[2]), int(m[3]) + (2000 if len(m[3]) == 2 else 0)))
                continue
            for style in ("%d %b %Y", "%d %B %Y", "%b %d, %Y", "%B %d, %Y", "%d-%b-%Y", "%d-%b-%y", "%d %b %y"):
                try:
                    row["day"] = dt.datetime.strptime(text, style).date()
                    break
                except ValueError:
                    continue
    if parts and order is None:
        first, second = max(p[1] for p in parts), max(p[2] for p in parts)
        if first > 12 >= second:
            order = "dmy"
        elif second > 12 >= first:
            order = "mdy"
        else:
            fail("dates like 03/04/2026 can be read two ways here. Run again with --dates dmy (3 April) or --dates mdy (March 4)")
    for row, one, two, year in parts:
        try:
            row["day"] = dt.date(year, two, one) if order == "dmy" else dt.date(year, one, two)
        except ValueError:
            row["day"] = None


def vendor(text):
    """A short stable name: two words, no numbers, no card reference."""
    words = re.split(r"[^A-Z0-9&']+", text.upper())
    words = [w for w in words if len(w) > 1 and not re.search(r"\d", w) and w not in NOISE]
    return " ".join(words[:2])


def add_months(day, months, want):
    total = day.year * 12 + day.month - 1 + months
    year, month = divmod(total, 12)
    last = (dt.date(year + (month == 11), (month + 1) % 12 + 1, 1) - dt.timedelta(days=1)).day
    return dt.date(year, month + 1, min(want, last))


def same(a, b):
    return abs(a - b) <= 0.01 * max(a, b)


def chain(charges, low, high):
    """From the first charge, hop to the next one a cycle later. Prefer the same amount, then the earliest."""
    run = [charges[0]]
    while True:
        near = [c for c in charges if low <= (c[0] - run[-1][0]).days <= high]
        if not near:
            return run
        run.append(min(near, key=lambda c: (not same(c[1], run[-1][1]), c[0])))


def streams(charges, soft):
    """Split one vendor's charges into repeating streams. Returns (streams, charges left over)."""
    left, found = sorted(charges), []
    while left:
        best = None
        for name, low, high, per_year, least in CYCLES:
            run = chain(left, low, high)
            steady = sum(same(x[1], y[1]) for x, y in zip(run, run[1:])) / max(1, len(run) - 1)
            if name == "weekly" and steady < 0.8:
                continue  # weekly shopping, not a plan
            if name == "monthly" and len(run) == 2 and soft and steady == 1:
                least = 2
            if name != "monthly" and steady < 0.5 and not soft:
                continue
            if len(run) >= least and (best is None or len(run) > len(best[1])):
                best = (name, run, per_year, steady)
        if best is None:
            return found, left
        gaps = [(b[0] - a[0]).days for a, b in zip(best[1], best[1][1:])]
        if best[0] == "monthly" and len(gaps) >= 3 and set(gaps) == {28}:
            best = ("every 4 weeks", best[1], 13, best[3])
        found.append(best)
        for c in best[1]:
            left.remove(c)
    return found, left


def join(found):
    """One plan with a skipped charge is one plan. Returns (streams, [(last before, first after)] of the skips)."""
    found, missed = sorted(found, key=lambda f: f[1][0][0]), []
    span = {name: high for name, _, high, _, _ in CYCLES}
    span["every 4 weeks"] = 30
    again = True
    while again:
        again = False
        for one in found:
            for two in found:
                gap = (two[1][0][0] - one[1][-1][0]).days
                if one is not two and one[0] == two[0] and 0 < gap <= 2 * span[one[0]] and same(one[1][-1][1], two[1][0][1]):
                    missed.append((one[1][-1][0], two[1][0][0]))
                    found = [f for f in found if f is not one and f is not two] + [(one[0], one[1] + two[1], one[2], min(one[3], two[3]))]
                    again = True
                    break
            if again:
                break
    return sorted(found, key=lambda f: f[1][0][0]), missed


def next_date(name, run):
    last = run[-1][0]
    step = {"weekly": 7, "every 4 weeks": 28}.get(name)
    if step:
        return last + dt.timedelta(days=step)
    months = {"monthly": 1, "quarterly": 3, "half-yearly": 6, "yearly": 12}[name]
    # A plan billed on the 31st is billed on the 28th in February: take the latest day seen, unless billing drifts.
    days = [c[0].day for c in run]
    want = max(days) if max(days) - min(days) <= 3 else last.day
    return add_months(last, months, want)


def load(paths, order, spend):
    charges, notes, skipped, days = [], [], 0, []
    for path in paths:
        rows = read_table(path, BANK, ("date", "text"), search_rows=15)
        if not rows:
            fail(f"{path} has a header and no rows")
        if "amount" not in rows[0] and "out" not in rows[0]:
            fail(f"{path} has no amount or money-out column")
        read_dates(rows, order)
        dots = any(DOT_IS_DECIMAL.search(row.get(f) or "") for row in rows for f in ("amount", "out"))
        for row in rows:
            row["coin"], row["mark"] = coin(row)
            dot = dots or (row["coin"] or row["mark"]) in THREE_DECIMALS
            row["value"] = money(row.get("out"), dot) if row.get("out") else None
            row["is_out"] = row["value"] not in (None, 0)
            if "out" not in row:
                row["value"] = money(row.get("amount"), dot)
        if "out" not in rows[0]:
            values = [r["value"] for r in rows if r["value"]]
            negative = sum(v < 0 for v in values)
            sign = spend or ("negative" if negative * 2 >= len(values) else "positive")
            if spend is None and 0 < negative < len(values):
                notes.append(f"{os.path.basename(path)}: took {sign} amounts as money out. If that is wrong, use --spend")
            for row in rows:
                row["is_out"] = bool(row["value"]) and (row["value"] < 0) == (sign == "negative")
        for row in rows:
            if row["day"] is None or (row["value"] is None and not ("out" in row and not row.get("out"))):
                skipped += 1
                continue
            days.append(row["day"])
            if row["is_out"]:
                charges.append((row["text"], row["day"], abs(row["value"]), row["coin"], row["mark"], row.get("kind") or ""))
    if not days:
        fail("no row had a date and an amount it could read")
    # Without a currency column, the sign in the amount only matters when there is more than one of them.
    apart = any(c[3] for c in charges) or len({c[4] for c in charges}) > 1
    charges = [(text, day, value, said or (mark if apart else ""), kind) for text, day, value, said, mark, kind in charges]
    return charges, notes, skipped, min(days), max(days)


def is_private(text):
    text = unicodedata.normalize("NFC", text).upper()
    return bool(PRIVATE.search(text) or (MAYBE_PRIVATE.search(text) and not DIRECT_DEBIT.search(text) and not DOMAINS.search(text)))


def analyse(charges, end, once_min):
    groups = collections.defaultdict(list)
    private = 0
    for text, day, value, currency, kind in charges:
        if is_private(f"{text} {kind}"):
            private += 1
            continue
        groups[(vendor(text), currency)].append((day, value, text))
    plans, once, busy, small, plain = [], [], 0, 0, 0
    for (name, currency), items in sorted(groups.items()):
        if not name:
            continue
        domains = any(DOMAINS.search(i[2].upper()) for i in items)
        soft = domains or any(SOFT.search(i[2].upper()) for i in items)
        found, left = streams([(d, v) for d, v, _ in items], soft)
        found, missed = join(found)
        loose = [f for f in found if f[3] < 0.5]  # the amount changes each time
        spread = [max(c[0].day for c in f[1]) - min(c[0].day for c in f[1]) for f in loose]
        if len(found) > 3 or (not soft and loose and (len(found) > 1 or max(spread) > 4)) or (found and not soft and len(left) > sum(len(f[1]) for f in found)):
            if not domains:
                busy += 1  # a shop visited often, not a plan
                continue
            found, left = [], [(d, v) for d, v, _ in items]  # several domains, each on its own day
        for number, (cycle, run, per_year, steady) in enumerate(found, 1):
            usage = steady < 0.5
            amount = statistics.mean([v for _, v in run[-3:]]) if usage else run[-1][1]
            due = next_date(cycle, run)
            grace = 5 if cycle == "weekly" else 10
            stopped = due + dt.timedelta(days=grace) < end
            rise = None
            if not usage:
                for (_, before), (when, after) in zip(run, run[1:]):
                    if after > before and not same(before, after):
                        rise = (when, before, after)
            overlap = any(o is not run and o[0][0] <= run[-1][0] and run[0][0] <= o[-1][0] for _, o, _, _ in found)
            plans.append(dict(name=name + (f" ({number})" if len(found) > 1 else ""), vendor=name, currency=currency, cycle=cycle, run=run,
                              amount=amount, year=0 if stopped else amount * per_year, due=due, usage=usage, stopped=stopped,
                              rise=rise, double=overlap,
                              missed=[m for m in missed if run[0][0] <= m[0] <= run[-1][0]]))
        for day, value in sorted(left):
            if domains or (soft and not found and len(items) == 1 and value >= once_min):
                once.append((name, currency, day, value))
            elif soft and value < once_min:
                small += 1
            else:
                plain += 1
    return plans, once, busy, private, small, plain


def mail_gaps(path, plans, once):
    """Senders of receipts that match no charge: another card pays, or a person does."""
    rows = read_table(path, {"date": ("date",), "from": ("from", "sender"), "subject": ("subject",)}, ("from", "subject"))
    known = {w.lower() for p in plans for w in p["vendor"].split() if len(w) > 3} | {w.lower() for o in once for w in o[0].split() if len(w) > 3}
    missing = collections.Counter()
    for row in rows:
        text = (row["from"] + " " + row["subject"]).lower()
        if any(w in text for w in known - {"example"}):
            continue
        m = re.search(r"(?:@| at )([\w.-]+)", row["from"])
        missing[m[1].lower() if m else "a sender with no address"] += 1
    return missing


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("exports", nargs="+", help="bank or card exports as CSV")
    ap.add_argument("--mail", help="CSV of receipt emails with the columns date, from, subject")
    ap.add_argument("--out", help="write the draft accounts list here (a new file)")
    ap.add_argument("--dates", choices=("dmy", "mdy"), help="how to read 03/04/2026")
    ap.add_argument("--spend", choices=("negative", "positive"), help="which sign means money out")
    ap.add_argument("--once-min", type=float, default=20, help="smallest single charge worth a look (default 20; domains, hosting and certificates are always listed)")
    args = ap.parse_args(argv)
    if args.out and os.path.exists(args.out):
        fail(f"{args.out} exists. Name a new file; this script never writes over one")
    charges, notes, skipped, start, end = load(args.exports, args.dates, args.spend)
    plans, once, busy, private, small, plain = analyse(charges, end, args.once_min)
    span = (end - start).days + 1
    print(f"Read {len(charges)} charges, {start} to {end}: {span} days")
    for note in notes:
        print(f"NOTE     {note}")
    live = sorted((p for p in plans if not p["stopped"]), key=lambda p: -p["year"])
    for p in live:
        cur = (p["currency"] + " ") if p["currency"] else ""
        about = "about " if p["usage"] else ""
        print(f"REPEATS  {p['name']}: {about}{cur}{p['amount']:,.2f} {p['cycle']}, {about}{cur}{p['year']:,.2f} a year, "
              f"{len(p['run'])} charges, next about {p['due']}")
    for p in live:
        if p["rise"]:
            when, before, after = p["rise"]
            print(f"RISE     {p['name']}: {before:,.2f} to {after:,.2f} on {when}, up {100 * (after - before) / before:.0f}%")
    for name in sorted({p["vendor"] for p in live if p["double"]}):
        print(f"TWICE    {name}: two charges run side by side. Two plans, or one login nobody uses?")
    for p in live:
        for before, after in p["missed"]:
            print(f"MISSED   {p['name']}: no charge between {before} and {after}. A card that failed, or a free month?")
    for p in plans:
        if p["stopped"]:
            print(f"STOPPED  {p['name']}: last charge {p['run'][-1][0]}. Cancelled, or a card that failed?")
    for name, currency, day, value in once:
        print(f"ONCE     {name}: {currency + ' ' if currency else ''}{value:,.2f} on {day}. If it is a yearly plan it renews about {add_months(day, 12, day.day)}")
    if args.mail:
        for sender, count in sorted(mail_gaps(args.mail, plans, once).items()):
            print(f"NOT HERE {sender}: {count} receipt email(s) and no charge in these files. Which card pays?")
    totals = collections.Counter()
    for p in live:
        totals[p["currency"]] += p["year"]
    total = " + ".join(f"{(c + ' ') if c else ''}{v:,.2f}" for c, v in sorted(totals.items())) or "0"
    print(f"{len(live)} repeating, {total} a year at today's prices; {len(once)} to check by hand")
    print(f"Not judged: {private} transfers, pay, rent, tax or cash lines and {busy} shops used often")
    if small:
        print(f"LEFT OUT {small} single charge{'s' if small > 1 else ''} under {args.once_min:g} that look{'' if small > 1 else 's'} like a plan. Run again with --once-min 0 to see them")
    if plain:
        print(f"LEFT OUT {plain} other single charge{'s' if plain > 1 else ''} with nothing in the name that says plan. A yearly plan can hide there")
    if skipped:
        print(f"NOT READ {skipped} row(s) had no usable date or amount. Look at them before you trust the total")
    if span < 395:
        print(f"GAP      The export covers {span} days. A yearly plan billed before {start} is not in it. Export 13 months")
    if args.out:
        try:
            with open(args.out, "x", newline="", encoding="utf-8") as fh:
                w = csv.writer(fh)
                w.writerow("service,owner,plan,sign_in,two_factor,key_name,billing_owner,renewal_date,last_verified,amount,cycle,yearly_cost,status,evidence".split(","))
                for p in live:
                    w.writerow([p["name"].title(), "", "", "", "", "", "", p["due"], "", f"{p['amount']:.2f}", p["cycle"], f"{p['year']:.2f}", "UNVERIFIED",
                                f"{len(p['run'])} charges {p['run'][0][0]} to {p['run'][-1][0]}{' in ' + p['currency'] if p['currency'] else ''}; the date is an estimate"])
                for name, currency, day, value in once:
                    w.writerow([name.title(), "", "", "", "", "", "", "", "", f"{value:.2f}", "unknown", "", "UNVERIFIED", f"1 charge on {day}{' in ' + currency if currency else ''}; yearly or one-off?"])
        except OSError as err:
            fail(f"cannot write {args.out}: {err.strerror}")
        print(f"Wrote {len(live) + len(once)} rows to {args.out}, each UNVERIFIED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
