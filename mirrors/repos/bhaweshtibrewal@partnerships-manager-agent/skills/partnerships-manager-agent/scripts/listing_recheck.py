#!/usr/bin/env python3
"""Recheck listings from the register CSV and record timestamped proof. Standard library only.

  listing_recheck.py register.csv [--out recheck.csv] [--timeout 15]

Register columns (case does not matter): directory (or name), url. Optional: api_url, expect.
- url: the public listing page. Its HTTP status is recorded.
- expect: a text that must appear in the answer (your name or id). It is looked for in the api_url answer, or on the
  listing page when the row has no api_url. Without it, live means only that the page answered 200.
- api_url: a public registry JSON endpoint.
State per row: live (200 and, when given, expect found), missing (404 or 410, or expect not found),
blocked (401, 403, 429, 503 or a bot challenge page), error (anything else, with the reason).
Never writes "listed" from a guess: blocked rows stay unverified.
Only http and https addresses on the open internet are asked, also after a redirect: never a file and never a machine in your
own network. When the answer came from another host than the one in the register, the column ended_at says where. Look at that
row yourself. --out must be a new file: last month's proof is never replaced.
Exit 0 when every listing is live, 1 when one is not, 2 when nothing was checked (no file, no url column, no rows).
"""
import argparse
import csv
import datetime as dt
import html
import io
import ipaddress
import os
import re
import socket
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

UA = "listing-recheck/1.0 (+https://github.com/bhaweshtibrewal/partnerships-manager-agent)"
CHALLENGE = ("cf-chl", "captcha", "challenge-platform", "are you a robot", "verify you are human")


class Stop(Exception):
    """Nothing could be checked: exit 2 and one line that says why."""


def read_rows(path):
    """Register rows with lower-case column names. Reads files saved by Excel: a byte order mark, semicolons or tabs."""
    with open(path, "rb") as f:
        raw = f.read()
    text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    first = text.lstrip().split("\n", 1)[0]
    table = csv.reader(io.StringIO(text, newline=""), delimiter=max(",;\t", key=first.count))
    head = [re.sub(r"[\s-]+", "_", h.strip().lower()) for h in next(table, [])]
    if "url" not in head and "api_url" not in head:
        raise Stop(f"{path} has no column url (found: {', '.join(h for h in head if h) or 'nothing'})")
    rows = [dict(zip(head, line)) for line in table if any(c.strip() for c in line)]
    if not rows:
        raise Stop(f"{path} has no rows")
    return rows


def allowed(url):
    """Raises ValueError for anything but http and https to the open internet."""
    p = urllib.parse.urlsplit(url)
    if p.scheme not in ("http", "https") or not p.hostname:
        raise ValueError("not an http or https address")
    try:
        found = [ipaddress.ip_address(a[4][0].split("%")[0]) for a in socket.getaddrinfo(p.hostname, None)]
    except OSError:
        return  # no such name: the request itself says so
    if any(not (getattr(a, "ipv4_mapped", None) or a).is_global for a in found):
        raise ValueError("it is on this machine or in a private network")


class Careful(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        allowed(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPEN = urllib.request.build_opener(Careful)
ENDED = {}  # address asked: address that answered, when that is another host


def host(url):
    return (urllib.parse.urlsplit(url).hostname or "").lower().removeprefix("www.")


def cell(value):
    """Text for a CSV that somebody opens in a spreadsheet or prints: no control codes, no invisible characters, no formula."""
    text = "".join(c for c in str(value) if unicodedata.category(c) not in ("Cc", "Cf", "Cs"))[:300]
    return "'" + text if text[:1] in ("=", "+", "-", "@") else text


def fetch(url, timeout=15):
    """Return (status, body_text). Network errors return (None, reason)."""
    try:
        allowed(url)
    except ValueError as e:
        return None, f"not asked: {e}"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/json"})
    try:
        with OPEN.open(req, timeout=timeout) as r:
            if host(r.url) != host(url):
                ENDED[url] = r.url
            return r.status, r.read(2_000_000).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        if host(e.url or url) != host(url):
            ENDED[url] = e.url
        body = e.read(50_000).decode("utf-8", "replace") if e.fp else ""
        return e.code, body
    except Exception as e:  # noqa: BLE001 - the reason is the evidence
        return None, f"{type(e).__name__}: {e}"


def classify(status, body, expect=""):
    low = (body or "").lower()
    if status in (401, 403, 429, 503) or (status == 200 and any(c in low for c in CHALLENGE)):
        return "blocked"
    if status in (404, 410):
        return "missing"
    if status == 200:
        want = " ".join(expect.lower().split())
        if want and not any(want in " ".join(t.split()) for t in (low, html.unescape(low))):
            return "missing"
        return "live"
    return "error"


def recheck(rows, fetcher=fetch, now=None):
    now = now or dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    out = []
    for r in rows:
        r = {k.strip().lower(): (v or "").strip() for k, v in r.items() if k}
        res = {"directory": r.get("directory") or r.get("name", ""), "checked_at": now}
        if r.get("url"):
            s, b = fetcher(r["url"])
            res["page_status"] = s if s is not None else b
            res["page_state"] = classify(s, b, "" if r.get("api_url") else r.get("expect", "")) if s is not None else "error"
        else:
            res["page_status"], res["page_state"] = "", ""
        if r.get("api_url"):
            s, b = fetcher(r["api_url"])
            res["api_status"] = s if s is not None else b
            res["api_state"] = classify(s, b, r.get("expect", "")) if s is not None else "error"
        else:
            res["api_status"], res["api_state"] = "", ""
        states = [x for x in (res["page_state"], res["api_state"]) if x]
        if not states:
            res["state"] = "error"
        elif "missing" in states:
            res["state"] = "missing"
        elif all(x == "live" for x in states):
            res["state"] = "live"
        elif "blocked" in states:
            res["state"] = "unverified (blocked)"
        else:
            res["state"] = "error"
        res["ended_at"] = " and ".join(ENDED[u] for u in dict.fromkeys((r.get("url"), r.get("api_url"))) if u in ENDED)
        out.append(res)
    return out


FIELDS = ["directory", "state", "page_status", "page_state", "api_status", "api_state", "checked_at", "ended_at"]


def main(argv=None):
    try:
        return run(argv)
    except (Stop, OSError, UnicodeError, csv.Error) as e:
        print(f"listing_recheck: nothing was checked: {e}", file=sys.stderr)
        return 2


def run(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("register")
    p.add_argument("--out", default="")
    p.add_argument("--timeout", type=int, default=15)
    a = p.parse_args(argv)
    if a.out and os.path.exists(a.out) and os.path.samefile(a.out, a.register):
        raise Stop("--out is the register itself: choose another file")
    rows = read_rows(a.register)
    try:
        out = open(a.out, "x", newline="", encoding="utf-8") if a.out else sys.stdout
    except FileExistsError:
        raise Stop(f"{a.out} exists already. Give --out a new name, so that the older proof stays") from None
    ENDED.clear()
    res = recheck(rows, lambda u: fetch(u, a.timeout))
    w = csv.DictWriter(out, fieldnames=FIELDS)
    w.writeheader()
    w.writerows([{k: cell(v) for k, v in r.items()} for r in res])
    if a.out:
        out.close()
    bad = sum(1 for r in res if r["state"] != "live")
    bare = sum(1 for r in rows if not (r.get("expect") or "").strip())
    if bare:
        print(f"note: {bare} row(s) have no expect text, so live means only that the page answered", file=sys.stderr)
    moved = sum(1 for r in res if r["ended_at"])
    if moved:
        print(f"look: {moved} row(s) were answered by another host, see ended_at", file=sys.stderr)
    print(f"{len(res)} listings checked, {bad} not proven live", file=sys.stderr)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
