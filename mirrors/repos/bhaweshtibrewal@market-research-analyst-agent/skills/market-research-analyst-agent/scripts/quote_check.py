#!/usr/bin/env python3
"""Check that each quoted sentence still appears on its source page.

Input: a JSONL file, one object per line: {"url": "https://...", "quote": "exact sentence"}.
Output: one tab-separated row per input line: verdict, http status, url, first 60 characters of the quote.
Verdicts follow references/evidence-standards.md: FOUND, NOT FOUND, BLOCKED, BROKEN.
Standard library only. Fetches are paced. Only http and https URLs are fetched.
"""
import argparse
import html
import json
import re
import sys
import time
import urllib.error
import urllib.request

UA = "quote-check/0.1 (research script)"
BLOCK_CODES = {401, 403, 429, 451}
SUBS = {chr(c): r for c, r in ((0x2018, "'"), (0x2019, "'"), (0x201C, '"'), (0x201D, '"'), (0x2013, "-"), (0x2014, "-"), (0xA0, " "), (0x202F, " "))}


def normalise(text: str) -> str:
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", text)
    text = re.sub(r"(?s)<[^>]+>", " ", text)
    text = html.unescape(text)
    for a, b in SUBS.items():
        text = text.replace(a, b)
    return re.sub(r"\s+", " ", text).strip().casefold()


class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.lower().startswith(("http://", "https://")):
            raise urllib.error.URLError("redirect to a non-http scheme refused")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url: str, timeout: float, max_bytes: int, ua: str = UA):
    """Return (status, text). Raise urllib errors on failure."""
    opener = urllib.request.build_opener(SafeRedirect)
    req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "text/html,text/plain;q=0.9,*/*;q=0.5"})
    with opener.open(req, timeout=timeout) as resp:
        raw = resp.read(max_bytes + 1)[:max_bytes]
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.status, raw.decode(charset, errors="replace")


def check_row(row: dict, fetcher) -> tuple[str, str]:
    url, quote = row.get("url", ""), row.get("quote", "")
    if not isinstance(url, str) or not url.lower().startswith(("http://", "https://")):
        return "BROKEN", "bad url"
    if not isinstance(quote, str) or not quote.strip():
        return "BROKEN", "no quote"
    try:
        status, body = fetcher(url)
    except urllib.error.HTTPError as e:
        return ("BLOCKED" if e.code in BLOCK_CODES else "BROKEN"), str(e.code)
    except (TimeoutError, OSError) as e:
        reason = getattr(e, "reason", e)
        if isinstance(reason, TimeoutError) or "timed out" in str(reason):
            return "BLOCKED", "timeout"
        return "BROKEN", "unreachable"
    if normalise(quote) in normalise(body):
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
    with open(a.jsonl, encoding="utf-8") as fh:
        for n, line in enumerate(fh, 1):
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
            print(f"{verdict}\t{status}\t{row.get('url', '')}\t{str(row.get('quote', ''))[:60]}")
    print("summary: " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items())), file=sys.stderr)
    return 1 if a.strict and set(counts) - {"FOUND"} else 0


if __name__ == "__main__":
    sys.exit(main())
