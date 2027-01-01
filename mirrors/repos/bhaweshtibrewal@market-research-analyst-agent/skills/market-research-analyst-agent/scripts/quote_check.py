#!/usr/bin/env python3
"""Check that each quoted sentence still appears on its source page.

Input: a JSONL file, one object per line: {"url": "https://...", "quote": "exact sentence"}.
Output: one tab-separated row per input line: verdict, http status, url, first 60 characters of the quote.
Verdicts follow references/evidence-standards.md: FOUND, NOT FOUND, BLOCKED, BROKEN.
Only whole words match. Exit 2 when nothing was checked (no file or no lines), 1 with --strict when a row is not FOUND.
A page that sends you on to another host shows that host behind the status. One that sends you to an address inside your own
network is not followed. Standard library only. Fetches are paced. Only http and https URLs are fetched.
"""
import argparse
import html
import http.client
import ipaddress
import json
import re
import socket
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from urllib.parse import urlsplit

UA = "quote-check/0.1 (research script)"
BLOCK_CODES = {401, 403, 429, 451}
SUBS = {chr(c): r for c, r in ((0x2018, "'"), (0x2019, "'"), (0x201C, '"'), (0x201D, '"'), (0x2013, "-"), (0x2014, "-"), (0xA0, " "), (0x202F, " "))}


INLINE = "a|abbr|b|cite|code|em|font|i|mark|q|s|small|span|strong|sub|sup|u|wbr"


def show(text, most=300):
    """Text from a file or a page, safe on a screen: one line, no control codes, no hidden characters, not endless."""
    flat = "".join(c for c in " ".join(str(text).split()) if unicodedata.category(c) not in ("Cc", "Cf"))
    return flat[:most]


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


def replace_tags(pattern, new, text):
    """re.sub for tags. Nothing after the last > can be a tag, so that part is not searched."""
    end = text.rfind(">") + 1
    return re.sub(pattern, new, text[:end]) + text[end:]


def normalise(text: str) -> str:
    """The text a reader sees. Tags inside a sentence vanish, all other tags become a space."""
    text = without_blocks(text, "script|style")
    text = replace_tags(rf"(?is)</?(?:{INLINE})(?:\s[^>]*)?/?>", "", text)
    text = replace_tags(r"(?s)</?[A-Za-z!?][^>]*>", " ", text)
    text = html.unescape(text)
    for a, b in SUBS.items():
        text = text.replace(a, b)
    return re.sub(r"\s+", " ", text).strip().casefold()


def is_private(url):
    """True when the name leads to an address inside a machine or a network. No address at all: the fetch will say so."""
    try:
        found = {i[4][0] for i in socket.getaddrinfo(urlsplit(url).hostname, None)}
        return any(not ipaddress.ip_address(a.split("%")[0]).is_global for a in found)
    except (OSError, UnicodeError, ValueError):
        return False


class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.lower().startswith(("http://", "https://")):
            raise urllib.error.URLError("redirect to a non-http scheme refused")
        if urlsplit(newurl).netloc != urlsplit(req.full_url).netloc and is_private(newurl):
            raise urllib.error.URLError("redirect to a private address refused")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url: str, timeout: float, max_bytes: int, ua: str = UA):
    """Return (status, text). The status names the final host when it is another one. Raise urllib errors on failure."""
    opener = urllib.request.build_opener(SafeRedirect)
    req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "text/html,text/plain;q=0.9,*/*;q=0.5"})
    with opener.open(req, timeout=timeout) as resp:
        raw = resp.read(max_bytes + 1)[:max_bytes]
        charset = resp.headers.get_content_charset() or "utf-8"
        asked, final = ((urlsplit(u).hostname or "").removeprefix("www.") for u in (url, resp.url))
        status = resp.status if asked == final else f"{resp.status} at {final}"
        try:
            return status, raw.decode(charset, errors="replace")
        except (LookupError, UnicodeError):  # the page names a charset nobody knows
            return status, raw.decode("utf-8", errors="replace")


def has_words(quote: str, body: str) -> bool:
    """True when the quote is in the text as whole words, so "the" is not found inside "there"."""
    before = r"(?<!\w)" if re.match(r"\w", quote) else ""
    after = r"(?!\w)" if re.search(r"\w\Z", quote) else ""
    return re.search(before + re.escape(quote) + after, body) is not None


def check_row(row: dict, fetcher) -> tuple[str, str]:
    if not isinstance(row, dict):
        return "BROKEN", "not an object"
    url, quote = row.get("url", ""), row.get("quote", "")
    if not isinstance(url, str) or not url.lower().startswith(("http://", "https://")):
        return "BROKEN", "bad url"
    if not isinstance(quote, str) or not normalise(quote):
        return "BROKEN", "no quote"
    try:
        status, body = fetcher(url)
    except urllib.error.HTTPError as e:
        return ("BLOCKED" if e.code in BLOCK_CODES else "BROKEN"), str(e.code)
    except (OSError, ValueError, http.client.HTTPException) as e:
        reason = getattr(e, "reason", e)
        if isinstance(reason, TimeoutError) or "timed out" in str(reason):
            return "BLOCKED", "timeout"
        return "BROKEN", str(reason) if str(reason).startswith("redirect to") else "unreachable"
    if has_words(normalise(quote), normalise(body)):
        return "FOUND", str(status)
    return "NOT FOUND", str(status)


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "market-research-analyst-agent"
CREW_KEYS = {'fetch_delay': ('--delay', None)}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
    except OSError:
        return keys
    for line in text.splitlines():
        if line.startswith("## "):
            break
        m = _re.match(r"^\s*(?:[-*]\s+)?([A-Za-z0-9_]+):\s*(.+?)\s*$", line)
        if m:
            keys[m.group(1).lower()] = m.group(2)
    return keys


def _with_crew_profile(argv):
    """Take out --profile PATH (default .crew/profile.md) and fill flags the user did not type from the saved keys."""
    import os as _os
    path, rest, i = _os.path.join(".crew", "profile.md"), [], 0
    while i < len(argv):
        a = argv[i]
        if a == "--profile" and i + 1 < len(argv):
            path, i = argv[i + 1], i + 2
            continue
        if a.startswith("--profile="):
            path, i = a.split("=", 1)[1], i + 1
            continue
        rest.append(a)
        i += 1
    keys = _read_crew_keys(path)
    keys.update(_read_crew_keys(_os.path.join(_os.path.dirname(path) or ".", CREW_SLUG + ".md")))
    for key, (flag, sub) in CREW_KEYS.items():
        subs = (sub,) if isinstance(sub, str) else tuple(sub or ())
        if key not in keys or (subs and not any(x in rest for x in subs)) or "-h" in rest or "--help" in rest:
            continue
        if any(x == flag or x.startswith(flag + "=") for x in rest):
            continue
        rest += [flag, keys[key]]
    return rest


def main(argv=None) -> int:
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("jsonl")
    ap.add_argument("--delay", type=float, default=2.0, help="seconds between fetches (default 2)")
    ap.add_argument("--timeout", type=float, default=20.0)
    ap.add_argument("--max-bytes", type=int, default=3_000_000)
    ap.add_argument("--strict", action="store_true", help="exit 1 if any row is not FOUND")
    a = ap.parse_args(argv)
    counts = {}
    first = True
    try:
        with open(a.jsonl, "rb") as fh:
            raw = fh.read()
        lines = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig").split("\n")
    except (OSError, UnicodeError) as e:
        print(f"quote_check: nothing was checked: {e}", file=sys.stderr)
        return 2
    for line in lines:
        if not line.strip():
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            row = {}
        if not first:
            time.sleep(a.delay)
        first = False
        verdict, status = check_row(row, lambda u: fetch(u, a.timeout, a.max_bytes))
        counts[verdict] = counts.get(verdict, 0) + 1
        row = row if isinstance(row, dict) else {}
        print(f"{verdict}\t{show(status)}\t{show(row.get('url', ''), 2000)}\t{show(row.get('quote', ''), 60)}")
    if not counts:
        print(f"quote_check: nothing was checked: {a.jsonl} has no lines", file=sys.stderr)
        return 2
    print("summary: " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items())), file=sys.stderr)
    return 1 if a.strict and set(counts) - {"FOUND"} else 0


if __name__ == "__main__":
    sys.exit(main())
