#!/usr/bin/env python3
"""Which of these companies says in its own job posts that it has the problem you solve? With the sentence, the link and the date.

  job_signals.py companies.csv --say "by hand" --say "spreadsheet" --say "re-key"
  job_signals.py companies.csv --say-file words.txt --out signals.csv
  job_signals.py scripts/sample/companies.csv --say "by hand" --say "spreadsheet"      invented companies, no network

companies.csv: a column company and a column jobs with the address of the job page. Three job systems let everybody read their posts and are
read directly: Greenhouse (job-boards.greenhouse.io/NAME), Lever (jobs.lever.co/NAME) and Ashby (jobs.ashbyhq.com/NAME). For any other page
save its text yourself and put the file name into jobs. The file must be in the folder of companies.csv or below it.

It uses the network: one GET for each company, to these three systems only, at most 25 companies in a run, one a second. It reads posts about jobs, not
people. Mail addresses and phone numbers in a sentence are taken out.

QUOTE: their sentence. EVERY JOB: the sentence stands in all their posts, so it is about the company itself. It may SELL what you sell. OLD: over 180 days.
No quote is not "no problem": it only means that no open post says so in these words. Say the words in the language of the posts.
Exit 0 a quote was found, 1 none was found, 2 nothing was read, 3 none so far and a company could not be read. Standard library only.
"""
import argparse
import csv
import datetime as dt
import html
import io
import json
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import quote, urlsplit

MOST = 25
MAIL = re.compile(r"[^\s@<>()]{1,64}@[^\s@<>()]{1,200}\.\w+")
LONG = re.compile(r"\S{200,}")  # a picture written as text. It would keep the search busy for minutes
PHONE = re.compile(r"\+?\d(?:[\s().-]?\d){8,}")


class Stop(Exception):
    pass


def read_text(path):
    raw = pathlib.Path(path).read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", "replace")


def clean(text):
    """Text from a post as one line without hidden characters or terminal codes, so it cannot write lines of its own."""
    return "".join(c for c in " ".join((text or "").split()) if c.isprintable())


def without_blocks(text, names):
    """The page without comments and without these elements. It is read once from start to end, so a page full of
    openings that never end costs no extra time. One without an end stays in."""
    out, at, endless = [], 0, set()
    for m in re.finditer(rf"(?i)<({names})\b|<!--", text):
        kind = (m.group(1) or "").lower()
        if m.start() < at or kind in endless:
            continue
        end = re.compile(rf"(?i)</{kind}\s*>" if kind else "-->").search(text, m.end())
        if end:
            out += [text[at:m.start()], " "]
            at = end.end()
        else:
            endless.add(kind)
    return "".join(out) + text[at:]


def plain(text):
    """Text of a post. Greenhouse escapes its HTML once more. Blocks become lines."""
    text = html.unescape(text or "")
    if re.search(r"<(p|div|ul|li|br|h\d|span|strong)\b", text, re.I):
        text = without_blocks(text, "script|style")
        text = re.sub(r"(?i)</?(p|div|ul|ol|li|br|h\d|tr|section)\b[^<>]*>", "\n", text)
        text = re.sub(r"<[a-zA-Z/!][^<>]*>", "", text)
    return html.unescape(text)


def sentences(text):
    for line in LONG.sub(" ", text).splitlines():
        for s in re.split(r"(?<=[.!?;])\s+(?=[^a-z])", line):
            s = clean(s).strip("-•* ")
            if s:
                yield PHONE.sub("[number]", MAIL.sub("[mail]", s))


def day(value):
    try:
        if isinstance(value, (int, float)):
            return dt.datetime.fromtimestamp(value / 1000, dt.timezone.utc).date()
        return dt.date.fromisoformat(str(value)[:10])
    except (ValueError, OSError, OverflowError):
        return None


def where(address):
    """(system, api address) or None when the page belongs to none of the three."""
    u = urlsplit(address if "//" in address else "https://" + address)
    host, parts = (u.hostname or "").lower(), [p for p in u.path.split("/") if p]
    q = dict(x.split("=", 1) for x in u.query.split("&") if "=" in x)
    if host in ("boards.greenhouse.io", "job-boards.greenhouse.io", "boards.eu.greenhouse.io", "job-boards.eu.greenhouse.io"):
        name = q.get("for") if parts[:1] == ["embed"] else (parts or [None])[0]
        return name and ("greenhouse", f"https://boards-api.greenhouse.io/v1/boards/{quote(name, safe='')}/jobs?content=true")
    if host in ("jobs.lever.co", "jobs.eu.lever.co") and parts:
        return "lever", f"https://api{'.eu' if '.eu.' in host else ''}.lever.co/v0/postings/{quote(parts[0], safe='')}?mode=json"
    if host == "jobs.ashbyhq.com" and parts:
        return "ashby", f"https://api.ashbyhq.com/posting-api/job-board/{quote(parts[0].replace('%20', ' '), safe='')}"
    return None


def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "job-signals/1", "Accept": "application/json"}), timeout=30) as r:
            return json.loads(r.read(30_000_000))
    except urllib.error.HTTPError as e:
        raise Stop("no such job page there" if e.code == 404 else f"the job system answered {e.code}")
    except (OSError, ValueError) as e:
        raise Stop(f"no usable answer: {type(e).__name__}")


def jobs_of(system, data):
    """[(title, day, link, text)]"""
    rows = data if system == "lever" else data.get("jobs") if isinstance(data, dict) else None
    if not isinstance(rows, list):
        raise Stop("the answer has another shape than the documentation says")
    if system == "greenhouse":
        return [(j.get("title", ""), day(j.get("first_published") or j.get("updated_at")), j.get("absolute_url", ""), plain(j.get("content"))) for j in rows]
    if system == "ashby":
        return [(j.get("title", ""), day(j.get("publishedAt")), j.get("jobUrl", ""), j.get("descriptionPlain") or plain(j.get("descriptionHtml"))) for j in rows if j.get("isListed", True)]
    return [(j.get("text", ""), day(j.get("createdAt")), j.get("hostedUrl", ""), "\n".join([j.get("descriptionPlain") or ""] + [plain(x.get("content")) for x in j.get("lists") or []] + [j.get("additionalPlain") or ""])) for j in rows]


def companies(path):
    text = read_text(path)
    first = text.lstrip().split("\n", 1)[0]
    rows = [r for r in csv.reader(io.StringIO(text, newline=""), delimiter=max(",;\t", key=first.count)) if any(c.strip() for c in r)]
    if not rows:
        raise Stop(f"{path} is empty")
    head = [h.strip().lower() for h in rows[0]]
    if "company" not in head or "jobs" not in head:
        raise Stop(f"{path} needs the columns company and jobs (found: {', '.join(head)})")
    c, j = head.index("company"), head.index("jobs")
    out = [(r[c].strip() if c < len(r) else "", r[j].strip() if j < len(r) else "") for r in rows[1:]]
    if not out:
        raise Stop(f"{path} has no company")
    if len(out) > MOST:
        raise Stop(f"{len(out)} companies, at most {MOST} in a run. Ten that fit are worth more than a hundred")
    return out


def finder(words):
    """Words match in any case and over any space or hyphen. An ending may follow: spreadsheet finds spreadsheets."""
    parts = [r"[\s -]+".join(re.escape(p) for p in re.split(r"[\s-]+", w.strip()) if p) for w in words if w.strip(" -")]
    if not parts:
        raise Stop('give the words of the problem: --say "by hand"')
    return re.compile(r"(?<!\w)(?:" + "|".join(parts) + r")", re.I)


def guard(v):
    return "'" + v if v and v[0] in "=+-@\t\r" else v


def main(argv=None, fetch=get, wait=time.sleep):
    ap = argparse.ArgumentParser(description="Which of these companies says in its own job posts that it has the problem you solve?")
    ap.add_argument("companies")
    ap.add_argument("--say", action="append", default=[], metavar="WORDS", help="how a job post would say it, repeat it")
    ap.add_argument("--say-file", help="the same, one a line")
    ap.add_argument("--each", type=int, default=2, help="quotes for each company (default 2)")
    ap.add_argument("--out", help="a new CSV file with every quote")
    ap.add_argument("--today", help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    try:
        look = finder(a.say + (read_text(a.say_file).splitlines() if a.say_file else []))
        if a.out and pathlib.Path(a.out).exists():
            raise Stop(f"{a.out} is there already: name a new file")
        today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
        found, unread, read, posts, asked = [], [], 0, 0, False
        for name, page in companies(a.companies):
            name = clean(name)
            try:
                hit = where(page) if page else None
                if hit:
                    if asked:
                        wait(1)
                    asked = True
                    jobs = jobs_of(hit[0], fetch(hit[1]))
                elif page and not re.match(r"https?:", page) and (pathlib.Path(a.companies).parent / page).is_file():
                    f = pathlib.Path(a.companies).parent / page
                    if not f.resolve().is_relative_to(pathlib.Path(a.companies).resolve().parent):
                        raise Stop("the saved file is not in the folder of the list, so it was not opened")
                    jobs = [(f.stem, None, page, plain(read_text(f)))]
                else:
                    raise Stop("no job page" if not page else "none of the three job systems and no saved file. Save the text of the page and name the file")
                if not any(t.strip() for *_, t in jobs):
                    raise Stop("no open post there" if not jobs else "the posts have no text")
            except Stop as e:
                unread.append(f"{name or '(no name)'}: {e}")
                continue
            read, posts = read + 1, posts + len(jobs)
            quotes = {}
            for title, when, link, text in jobs:
                title, link = clean(str(title or ""))[:200], clean(str(link or ""))[:500]
                for s in dict.fromkeys(sentences(text)):
                    if look.search(s):
                        quotes.setdefault(s, []).append((title, when, link))
            rows = []
            for s, places in quotes.items():
                title, when, link = max(places, key=lambda p: p[1] or dt.date.min)
                kind = "EVERY JOB" if len(jobs) >= 3 and len(places) >= 0.8 * len(jobs) else "OLD" if when and (today - when).days > 180 else "QUOTE"
                rows.append((kind, name, title, when.isoformat() if when else "no date", link, s))
            rows.sort(key=lambda r: ({"QUOTE": 0, "OLD": 1, "EVERY JOB": 2}[r[0]], r[3] == "no date", [-ord(c) for c in r[3]]))
            found += rows
            print(f"{name}: {len(jobs)} post{'s' * (len(jobs) != 1)} read, {len(rows)} sentence{'s' * (len(rows) != 1)}")
            for kind, _, title, when, link, s in rows[:a.each]:
                print(f'  {kind:<9} "{s[:260]}{"..." if len(s) > 260 else ""}"\n            "{title}", {when}, {link}')
        for u in unread:
            print(f"NOT READ  {u}")
        if not read:
            raise Stop("no job page could be read")
        good = {r[1] for r in found if r[0] == "QUOTE"}
        print(f"\n{read} companies and {posts} posts read, {len(good)} with a quote" + (": " + ", ".join(sorted(good)) if good else "") + f". {len(unread)} not read.")
        if a.out:
            with open(a.out, "x", newline="", encoding="utf-8") as fh:
                csv.writer(fh).writerows([("kind", "company", "job", "date", "link", "quote"), *[[guard(c) for c in r] for r in found]])
            print(f"{len(found)} sentences in {a.out}")
        return 0 if good else 3 if unread else 1
    except (Stop, OSError, ValueError, csv.Error) as e:
        print(f"job_signals: nothing was found out: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
