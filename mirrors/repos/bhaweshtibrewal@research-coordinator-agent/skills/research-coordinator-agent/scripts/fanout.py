#!/usr/bin/env python3
"""Research Coordinator Agent helper: reader briefs, answer caps and citation checks.

  briefs QUESTIONS_FILE --out DIR [--cap N]
        one question per line -> one brief file per reader in DIR, each with its own scratch folder name.
        Flags questions that are not narrow (two asks in one, or too long).
  check-returns DIR [--cap N]
        each reader answer file (*.md or *.txt) must be within the cap (sources section not counted)
        and cite at least one http(s) link. Exit 1 on any failure.
  cite-check REPORT [--live] [--timeout S]
        compare links used in the body of a research report with its sources list: used but not listed,
        listed but never used, duplicates. With --live, request each link and report its HTTP status.
        Offline by default; --live sends one request per link and nothing else.
  merge DIR [--out ledger.csv]
        build the claim ledger from the reader answers in DIR: one row per claim (a bullet line or a sentence),
        its source link, an id that names the reader (R01-02 = reader 01, claim 2) and a blank status.
        Columns match fact-checker-agent's claim_ledger.py, so `claim_ledger.py check ledger.csv` gates the merge.
Defaults: --cap 1200 characters (env FANOUT_CAP). Tune it so the merged answers fit comfortably in one context.
Standard library only.
"""
import argparse
import csv
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

URL_RE = re.compile(r"https?\\?://[^\s<>\"')\]]+")
SOURCES_HEAD = re.compile(r"^\s*(#+\s*)?(sources|works cited|references|bibliography|citations)\s*:?\s*$", re.I | re.M)
BRIEF = """READER BRIEF {n} of {total}
Question: {q}
Scratch folder: {scratch} (write only here)
Search for the one section that answers this. Do not fetch whole documentation sites or very large pages.
Answer: at most {cap} characters, facts only, each fact with its source link.
Say "not found" rather than guess. Mark anything you could not confirm on a primary page as Unverified.
Format:
ANSWER:
<text>
SOURCES:
- <url> (what it supports)
"""


def default_cap():
    return int(os.environ.get("FANOUT_CAP", "1200"))


def normalise(url):
    url = url.replace("\\://", "://").replace("\\", "")
    url = re.sub(r"\[\d+\]$|\^\d+$", "", url)
    return url.rstrip(".,;:!?*_")


def split_body(text):
    m = SOURCES_HEAD.search(text)
    return (text[:m.start()], text[m.end():]) if m else (text, "")


def urls(text):
    return [normalise(u) for u in URL_RE.findall(text)]


def narrow_issues(q, max_words=30):
    issues = []
    if q.count("?") > 1:
        issues.append("more than one question mark")
    if re.search(r"\?\s*(and|also)\b|\b(and also|as well as)\b", q, re.I):
        issues.append("two asks joined together")
    if len(q.split()) > max_words:
        issues.append(f"over {max_words} words")
    return issues


def cmd_briefs(args):
    qs = [line.strip() for line in Path(args.questions).read_text(encoding="utf-8").splitlines()
          if line.strip() and not line.strip().startswith("#")]
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    flagged = 0
    for n, q in enumerate(qs, 1):
        scratch = f"scratch/reader-{n:02d}"
        (out / f"reader-{n:02d}.txt").write_text(
            BRIEF.format(n=n, total=len(qs), q=q, scratch=scratch, cap=args.cap), encoding="utf-8")
        issues = narrow_issues(q)
        if issues:
            flagged += 1
            print(f"WARN   reader-{n:02d}: not narrow ({'; '.join(issues)}): split it")
    print(f"{len(qs)} brief(s) written to {out} | {flagged} flagged | launch them all in one message")
    return 0


def cmd_check_returns(args):
    files = sorted(p for p in Path(args.dir).iterdir() if p.suffix in (".md", ".txt") and p.is_file())
    bad = 0
    for p in files:
        text = p.read_text(encoding="utf-8")
        body, sources = split_body(text)
        body = re.sub(r"^\s*ANSWER:\s*", "", body.strip())
        problems = []
        if len(body) > args.cap:
            problems.append(f"{len(body)} chars, over the {args.cap} cap")
        if not urls(text):
            problems.append("no source link")
        if not body.strip():
            problems.append("empty answer")
        bad += bool(problems)
        print(f"{'FAIL' if problems else 'ok  '}  {p.name}: {len(body)} chars, {len(set(urls(text)))} link(s)"
              + (f" | {'; '.join(problems)}" if problems else ""))
    print(f"{len(files)} answer(s) | {bad} failing | {'FAIL' if bad or not files else 'PASS'}")
    return 1 if bad or not files else 0


def status(url, timeout):
    req = urllib.request.Request(url, method="GET", headers={"User-Agent": "research-fan-out-link-check"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return str(resp.status)
    except urllib.error.HTTPError as exc:
        return str(exc.code)
    except (urllib.error.URLError, OSError, ValueError) as exc:
        return "error: " + type(exc).__name__


def cite_report(text):
    body, sources = split_body(text)
    used, listed = urls(body), urls(sources)
    used_set, listed_set = set(used), set(listed)
    dupes = sorted({u for u in listed if listed.count(u) > 1})
    return {"used": used_set, "listed": listed_set, "unlisted": sorted(used_set - listed_set),
            "unused": sorted(listed_set - used_set), "dupes": dupes, "has_sources": bool(sources)}


def cmd_cite_check(args):
    r = cite_report(Path(args.report).read_text(encoding="utf-8"))
    if not r["has_sources"]:
        print("WARN   no sources section found (looked for Sources, Works cited, References)")
    print(f"links used in body: {len(r['used'])} | listed in sources: {len(r['listed'])}")
    for u in r["unlisted"]:
        print(f"UNLISTED  {u}  (used in the body, missing from the sources list)")
    for u in r["unused"]:
        print(f"UNUSED    {u}  (listed, never used in the body)")
    for u in r["dupes"]:
        print(f"DUPLICATE {u}")
    dead = 0
    if args.live:
        for u in sorted(r["used"] | r["listed"]):
            s = status(u, args.timeout)
            dead += not s.startswith(("2", "3"))
            print(f"HTTP {s:<8} {u}")
    problems = len(r["unlisted"]) + dead
    print(f"{'FAIL' if problems else 'PASS'}: {len(r['unlisted'])} unlisted, {len(r['unused'])} unused, "
          f"{len(r['dupes'])} duplicate" + (f", {dead} dead or unreachable" if args.live else ", links not fetched"))
    return 1 if problems else 0


LEDGER_COLUMNS = ["id", "claim", "source", "status", "checked_on", "evidence", "used_as_evidence", "note"]
SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9\"(])")
BULLET = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+")


def claims_from_answer(text):
    """Return [(claim, source)] from one reader answer. Bullets are claims; prose is split into sentences."""
    body, sources = split_body(text)
    body = re.sub(r"^\s*ANSWER:\s*", "", body.strip())
    listed = list(dict.fromkeys(urls(sources)))
    out = []
    for line in body.splitlines():
        if not line.strip():
            continue
        parts = [BULLET.sub("", line).strip()] if BULLET.match(line) else SENTENCE_SPLIT.split(line.strip())
        for part in parts:
            inline = urls(part)
            claim = URL_RE.sub("", part)
            claim = re.sub(r"\(\s*\)|\[\s*\]", "", claim).strip(" -:;,")
            if len(claim) < 3 or claim.lower() == "not found":
                continue
            source = inline[0] if inline else (listed[0] if len(listed) == 1 else "")
            out.append((claim, source))
    return out


def cmd_merge(args):
    files = sorted(p for p in Path(args.dir).iterdir() if p.suffix in (".md", ".txt") and p.is_file())
    rows, nosrc = [], 0
    for r, p in enumerate(files, 1):
        for c, (claim, source) in enumerate(claims_from_answer(p.read_text(encoding="utf-8")), 1):
            nosrc += not source
            rows.append({"id": f"R{r:02d}-{c:02d}", "claim": claim, "source": source, "status": "",
                         "checked_on": "", "evidence": "", "used_as_evidence": "", "note": ""})
    out = open(args.out, "w", newline="", encoding="utf-8") if args.out else sys.stdout
    w = csv.DictWriter(out, fieldnames=LEDGER_COLUMNS, lineterminator="\n")
    w.writeheader()
    w.writerows(rows)
    if args.out:
        out.close()
    print(f"{len(rows)} claim(s) from {len(files)} answer(s) | {nosrc} with no single source | "
          "fill status (Verified, Unverified or Wrong), then run claim_ledger.py check", file=sys.stderr)
    return 0 if rows else 1


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "research-coordinator-agent"
CREW_KEYS = {'brief_cap': ('--cap', ('briefs', 'check-returns'))}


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


def main(argv=None):
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description="Reader briefs, answer caps and citation checks for research fan-out.")
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("briefs")
    b.add_argument("questions")
    b.add_argument("--out", required=True)
    b.add_argument("--cap", type=int, default=default_cap())
    c = sub.add_parser("check-returns")
    c.add_argument("dir")
    c.add_argument("--cap", type=int, default=default_cap())
    k = sub.add_parser("cite-check")
    k.add_argument("report")
    k.add_argument("--live", action="store_true")
    k.add_argument("--timeout", type=float, default=10.0)
    m = sub.add_parser("merge")
    m.add_argument("dir")
    m.add_argument("--out", default="")
    args = ap.parse_args(argv)
    return {"briefs": cmd_briefs, "check-returns": cmd_check_returns, "cite-check": cmd_cite_check,
            "merge": cmd_merge}[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
