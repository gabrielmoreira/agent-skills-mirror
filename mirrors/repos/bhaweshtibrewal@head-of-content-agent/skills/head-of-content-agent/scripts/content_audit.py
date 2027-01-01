#!/usr/bin/env python3
"""Mark every page of a site fine, title, push, slipping, fix, merge or retire. Standard library only, no network.

usage: content_audit.py Pages.csv [--log posts.csv] [--before OlderPages.csv] [--only /blog/] [--out audit.csv]

Pages.csv  Google Search Console: Performance, Search results, Export. The .zip it gives works as it is.
--log      your own list of posts, any of these columns: url, question, published, facts_ok (yes or no).
           Dates as YYYY-MM-DD. Without it there is no fix or retire mark.
--before   the same export for an earlier period of the same length. Finds pages that slip.
--only     look at addresses that contain this text.
--out      writes the table as CSV. It never replaces a file that exists.
A page is compared with your own pages at a similar position, never with somebody else's averages.
Exit code: 0 nothing to do, 1 pages to work on, 2 the file could not be read.
"""
import argparse
import csv
import datetime
import io
import math
import pathlib
import re
import statistics
import sys
import zipfile
import zlib
from urllib.parse import urlsplit

ROW_LIMIT = 1000  # a Search Console export stops here: https://support.google.com/webmasters/answer/12919797
NEAR = 2.5        # pages this many positions away count as similar
PEERS = 4         # fewer similar pages than this: no comparison
BIG = 50_000_000  # bytes. A CSV in a .zip that unpacks to more is refused: a real export has 1,000 rows
MIN_IMP = 100     # fewer impressions than this: no mark from search numbers
OLD = 180         # days without one impression before a post is a retire candidate
ORDER = ["fix", "title", "slipping", "push", "merge", "retire"]
DO = {"fix": "Correct the facts today. Traffic does not matter here.",
      "title": "Rewrite title, description and first paragraph. Keep the address.",
      "slipping": "Search the main phrase. Add what the pages above now answer and you do not.",
      "push": "Close to page one. Answer the question more fully and link to it from your three most read pages.",
      "merge": "Look at both. If they answer one question, move the best parts into the first and redirect the other.",
      "retire": "Nobody found it. Rewrite it for a question people ask, or redirect it to the closest page."}


class Bad(Exception):
    """The input cannot be read. The message goes to the user as it is."""


def decode(raw, name):
    for codec in ("utf-16",) if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else ("utf-8-sig", "cp1252"):
        try:
            return raw.decode(codec)
        except UnicodeDecodeError:
            continue
    raise Bad(f"{name} is not readable text")


def read(path):
    try:
        raw = pathlib.Path(path).read_bytes()
    except OSError as e:
        raise Bad(f"cannot open {path}: {e.strerror}")
    if raw[:4] == b"PK\x03\x04":
        try:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                for info in z.infolist():
                    name = info.filename
                    if not name.lower().endswith(".csv"):
                        continue
                    if info.file_size > BIG:
                        raise Bad(f"{name!r} in {path} unpacks to {info.file_size:,} bytes. That is no Search Console export")
                    text = decode(z.read(info), name)
                    if re.search(r"^\"?https?://", text, re.M):
                        return table(text, name)
        except (zipfile.BadZipFile, zlib.error, RuntimeError, EOFError) as e:
            raise Bad(f"{path} is a damaged or locked .zip ({e})")
        raise Bad(f"{path} holds no CSV with page addresses. Export the Performance report and pick CSV")
    return table(decode(raw, path), path)


def table(text, name):
    if not text.strip():
        raise Bad(f"{name} is empty")
    head = text.splitlines()[0]
    rows = [r for r in csv.reader(io.StringIO(text, newline=""), delimiter=max(",\t;", key=head.count)) if any(c.strip() for c in r)]
    return [c.strip().lower() for c in rows[0]], rows[1:]


def num(text, where):
    t = re.sub(r"[\s%  ]", "", text)
    if re.fullmatch(r"\d+,\d{1,2}", t):
        t = t.replace(",", ".")
    try:
        return float(t.replace(",", "") or 0)
    except ValueError:
        raise Bad(f"\"{text}\" in {where} is not a number")


def key(url):
    """One name for http, https, www, a slash at the end, #part and ?tags of the same page."""
    p = urlsplit(url.strip() if "//" in url else "//" + url.strip().lstrip("/") if "." in url.split("/")[0] else url.strip())
    return (p.hostname or "").removeprefix("www."), p.path.rstrip("/") or "/"


def pages(path, only=""):
    head, rows = read(path)
    col = {n: next((i for i, h in enumerate(head) if re.search(p, h)), None)
           for n, p in (("url", r"page|url|address"), ("clicks", r"^clicks"), ("imp", r"^impressions"), ("pos", r"position"))}
    if None in col.values():
        if len(head) == 5 and rows and re.match(r"https?://", rows[0][0]):  # an export in another language, same order
            col = {"url": 0, "clicks": 1, "imp": 2, "pos": 4}
        else:
            raise Bad(f"{path} has no column for " + ", ".join({"url": "page", "imp": "impressions", "pos": "position"}.get(k, k) for k, v in col.items() if v is None))
    out, joined = {}, 0
    for n, r in enumerate(rows, 2):
        if len(r) <= max(col.values()):
            raise Bad(f"row {n} of {path} has {len(r)} cells and needs {max(col.values()) + 1}")
        k = key(r[col["url"]])
        c, i, p = (num(r[col[x]], f"row {n}") for x in ("clicks", "imp", "pos"))
        if c > i:
            raise Bad(f"row {n} has more clicks than impressions. Are the columns in the right order?")
        if only and only not in r[col["url"]]:
            continue
        if k in out:
            joined += 1
            o = out[k]
            o["pos"] = (o["pos"] * o["imp"] + p * i) / (o["imp"] + i) if o["imp"] + i else p
            o["clicks"] += c
            o["imp"] += i
        else:
            out[k] = {"url": k[1], "host": k[0], "clicks": c, "imp": i, "pos": p}
    return out, joined, len(rows)


def luck(seen, expected):
    """The chance to see this few clicks or fewer when `expected` were due (Poisson)."""
    if expected > 700:
        return 0.0 if seen < expected * 0.9 else 1.0
    term = total = math.exp(-expected)
    for k in range(1, int(seen) + 1):
        term *= expected / k
        total += term
    return total


def words(k):
    return {w for w in re.split(r"[^a-z0-9]+", k[1].rsplit("/", 1)[-1].lower()) if len(w) > 2 and w not in {"the", "and", "for", "how", "your", "with", "what", "html"}}


def read_log(path):
    head, rows = read(path)
    if "url" not in head:
        raise Bad(f"{path} has no column named url")
    log = {}
    for n, r in enumerate(rows, 2):
        d = dict(zip(head, (c.strip() for c in r)))
        for c in ("published",):
            if d.get(c):
                try:
                    d[c] = datetime.date.fromisoformat(d[c])
                except ValueError:
                    raise Bad(f"\"{d[c]}\" in row {n} of {path} is not a date like 2026-03-08")
        log[key(d["url"])] = d
    return log


def find(log, k):
    """A log may hold full addresses or only paths."""
    return log.get(k) or log.get(("", k[1])) or {}


def audit(now, log=None, before=None, today=None, full=False):
    log, today = log or {}, today or datetime.date.today()
    judged = [p for p in now.values() if p["imp"] >= MIN_IMP]
    rate = lambda p: p["clicks"] / p["imp"] if p["imp"] else 0.0
    top = [rate(p) for p in judged if p["pos"] <= 7]
    rows, thin, alone = [], 0, 0
    for k, p in now.items():
        note = find(log, k)
        near = [rate(q) for q in judged if q is not p and abs(q["pos"] - p["pos"]) <= NEAR]
        base = statistics.median(near) if len(near) >= PEERS else None
        mark, gain, why = "fine", 0.0, ""
        if p["imp"] < MIN_IMP:
            thin += 1
        elif base is None:
            alone += 1
        if note.get("facts_ok", "").lower() in ("no", "n", "false", "0"):
            mark, why = "fix", "your log says the facts are wrong"
        elif before and k in before and before[k]["clicks"] >= 10 and p["clicks"] < 0.7 * before[k]["clicks"] and luck(p["clicks"], before[k]["clicks"]) < 0.05:
            mark, gain = "slipping", before[k]["clicks"] - p["clicks"]
            why = f"{before[k]['clicks']:.0f} clicks before, position {before[k]['pos']:.1f} then"
        elif p["imp"] >= MIN_IMP and base and rate(p) < 0.6 * base and luck(p["clicks"], p["imp"] * base) < 0.05:
            mark, gain, why = "title", p["imp"] * base - p["clicks"], f"similar pages get {base:.1%}"
        elif p["imp"] >= MIN_IMP and 8 <= p["pos"] <= 20 and len(top) >= PEERS and statistics.median(top) > rate(p):
            mark, gain = "push", p["imp"] * statistics.median(top) - p["clicks"]
            why = f"your pages at 1 to 7 get {statistics.median(top):.1%}"
        rows.append({"key": k, "url": p["url"], "mark": mark, "impressions": int(p["imp"]), "clicks": int(p["clicks"]),
                     "rate": rate(p), "position": round(p["pos"], 1), "extra_clicks": int(gain), "why": why})
    unknown = []
    for k, d in log.items():
        if any(k[1] == n[1] and k[0] in ("", n[0]) for n in now):
            continue
        age = (today - d["published"]).days if d.get("published") else None
        if d.get("facts_ok", "").lower() in ("no", "n", "false", "0"):
            mark, why = "fix", "your log says the facts are wrong"
        elif full or age is None:
            unknown.append(k[1])
            continue
        elif age >= OLD:
            mark, why = "retire", f"no impression in this export, {age} days old"
        else:
            mark, why = "fine", f"no impression yet, {age} days old"
        rows.append({"key": k, "url": k[1], "mark": mark, "impressions": 0, "clicks": 0, "rate": 0.0, "position": "", "extra_clicks": 0, "why": why})
    size = lambda r: (-r["clicks"], -r["impressions"])
    for i, a in enumerate(sorted(rows, key=size)):
        for b in sorted(rows, key=size)[i + 1:]:
            wa, wb = words(a["key"]), words(b["key"])
            qa, qb = (find(log, x["key"]).get("question", "").lower().strip(" ?") for x in (a, b))
            alike = len(wa & wb) / len(wa | wb) if wa | wb else 0
            if b["mark"] not in ("fix", "merge") and a["mark"] != "merge" and ((qa and qa == qb) or (len(wa & wb) >= 2 and alike >= 0.6)):
                b.update(mark="merge", extra_clicks=0, why=("same question as " if qa and qa == qb else "address much like ") + a["url"])
    rows.sort(key=lambda r: (r["mark"] == "fine", r["mark"] != "fix", -r["extra_clicks"], ORDER.index(r["mark"]) if r["mark"] in ORDER else 9, r["url"]))
    return rows, thin, alone, unknown


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pages")
    for flag in ("--log", "--before", "--out"):
        ap.add_argument(flag)
    ap.add_argument("--only", default="")
    ap.add_argument("--today", type=datetime.date.fromisoformat, help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    try:
        now, joined, n = pages(a.pages, a.only)
        if not now:
            raise Bad(f"{a.pages} has no page" + (f" with {a.only} in its address" if a.only else ""))
        before = pages(a.before, a.only)[0] if a.before else None
        log = read_log(a.log) if a.log else {}
        if a.out and pathlib.Path(a.out).exists():
            raise Bad(f"{a.out} exists. Give another name, nothing was written")
        rows, thin, alone, unknown = audit(now, log, before, a.today, n >= ROW_LIMIT)
    except (Bad, zipfile.BadZipFile) as e:
        print(f"content_audit: {e}", file=sys.stderr)
        return 2
    work = [r for r in rows if r["mark"] != "fine"]
    print(f"{len(rows)} pages, {len(work)} to work on, up to {sum(r['extra_clicks'] for r in work)} more clicks in a period like this one\n")
    for i, r in enumerate(work, 1):
        gain = f"  +{r['extra_clicks']} clicks" if r["extra_clicks"] else ""
        print(f"{i}. {r['mark'].upper()}  {r['url']}{gain}\n   {r['impressions']:,} impressions, {r['clicks']:,} clicks ({r['rate']:.1%})"
              + (f", position {r['position']}" if r["position"] != "" else "") + f": {r['why']}\n   {DO[r['mark']]}")
    print("\nWhat this could not say:")
    print(f"- {thin} pages have under {MIN_IMP} impressions and {alone} have under {PEERS} similar pages. \"Fine\" there means not judged.")
    if joined:
        print(f"- {joined} rows were other spellings of a page (http, www, #part, ?tags) and were added to it.")
    if not log:
        print("- If facts are still true and which posts nobody finds: give your list of posts with --log.")
    if n >= ROW_LIMIT:
        print(f"- The export has {n} rows and Search Console stops at {ROW_LIMIT}. A missing post may still get visits, so none is marked retire.")
    if unknown and n < ROW_LIMIT:
        print("- No publish date in the log, so no retire mark: " + ", ".join(unknown))
    print("- Extra clicks are a sum on your own click rates, not a promise. Do the top three, read the numbers again after 28 days.")
    if a.out:
        with open(a.out, "w", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, ["url", "mark", "impressions", "clicks", "rate", "position", "extra_clicks", "why"], extrasaction="ignore")
            w.writeheader()
            w.writerows({**r, "rate": round(r["rate"], 4)} for r in rows)
        print(f"\nWrote {a.out}")
    return 1 if work else 0


if __name__ == "__main__":
    sys.exit(main())
