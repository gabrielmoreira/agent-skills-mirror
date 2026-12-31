#!/usr/bin/env python3
"""Lean review helpers.

  python3 review_tools.py triggers change.diff        which specialist checks the diff needs
  python3 review_tools.py lint findings.txt [--root .] check FILE:LINE | severity | problem | fix lines, print verdict

Use "-" to read from standard input. Standard library only.
Exit codes: triggers 0; lint 0 safe, 1 format problems, 3 Major open, 4 Critical open.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys

# Path signals: a word must equal a folder name or a word of the file name; ".x" must equal the suffix (or the file
# name, or start it, for dot files such as .env.local). Content signals match whole words on changed lines that are
# not comment-only. Edit this table and references/trigger-table.md together.
TRIGGERS = {
    "security": (["auth", "login", "session", "sessions", "middleware", "security", "headers", "csp"],
                 ["password", "token", "cookie", "jwt", "oauth", "csrf", "cors", "authorize", "permission"]),
    "data": (["migrations", "migration", ".sql", "schema", "policies"],
             ["grant", "revoke", "row level security", "create policy", "alter table", "drop table", "drop column"]),
    "money": (["billing", "payment", "payments", "checkout", "pricing", "credits", "webhook", "webhooks"],
              ["price", "charge", "refund", "invoice", "subscription", "signature"]),
    "secrets": ([".env", "secrets"], ["api_key", "secret", "private key", "service role", "service_role"]),
    "uploads": (["upload", "uploads", "storage", "files"], ["multipart", "content-type", "mime", "signed url", "signedurl"]),
    "legal": (["terms", "privacy", "legal", "cookie-policy"], ["terms of service", "privacy policy", "consent"]),
    "brand": ([".svg", "logo", "logos", "brand", "tokens"], ["colour token", "color token", "font-family"]),
    "browser": ([".css", ".scss", ".less", ".html"], []),
}
# Markup files join the browser check only when a changed line touches look or layout.
MARKUP_SUFFIXES = (".tsx", ".jsx", ".vue", ".svelte")
LAYOUT_WORDS = ("classname", "class", "style", "animation", "keyframes", "layout", "grid", "flex", "margin", "padding",
                "transition", "transform")
COMMENT_RE = re.compile(r"^\s*(//|#|--|/\*|\*)")
SEVERITIES = ("Critical", "Major", "Minor")
LINE_RE = re.compile(r"^(?P<file>[^\s|:][^|:]*):(?P<line>\d+)\s*\|\s*(?P<sev>\w+)\s*\|\s*(?P<issue>[^|]+?)\s*\|\s*(?P<fix>.+)$")


def read(path: str) -> str:
    return sys.stdin.read() if path == "-" else pathlib.Path(path).read_text(encoding="utf-8", errors="replace")


def parse_diff(text: str):
    """Return {file: [added or removed lines]} from a unified diff."""
    files, current, old = {}, None, None
    for line in text.splitlines():
        if line.startswith("--- "):
            name = line[4:].strip().split("\t")[0]
            old = name[2:] if name.startswith(("a/", "b/")) else name
        elif line.startswith("+++ "):
            name = line[4:].strip().split("\t")[0]
            if name == "/dev/null" and old and old != "/dev/null":
                name = old  # a deleted file keeps its old path
            current = name[2:] if name.startswith(("a/", "b/")) else name
            files.setdefault(current, [])
        elif current and line[:1] in "+-" and not line.startswith(("+++", "---")):
            files[current].append(line[1:])
    return files


def path_words(path: str):
    p = pathlib.PurePosixPath(path)
    words = {part.lower() for part in p.parts[:-1]}
    stem = re.sub(r"([a-z])([A-Z])", r"\1 \2", p.name.split(".")[0] if not p.name.startswith(".") else p.stem)
    words.update(re.findall(r"[a-z0-9]+", stem.lower()))
    return words


def path_hits(path: str, signal: str) -> bool:
    p = pathlib.PurePosixPath(path.lower())
    if signal.startswith("."):
        return p.suffix == signal or p.name == signal or p.name.startswith(signal + ".")
    return signal in path_words(path) or signal in {part for part in p.parts[:-1]}


def word_hits(body: str, word: str) -> bool:
    return re.search(rf"(?<![a-z0-9_]){re.escape(word)}s?(?![a-z0-9_])", body) is not None


def find_triggers(diff_text: str):
    hits = {}
    for f, lines in parse_diff(diff_text).items():
        code = [ln for ln in lines if ln.strip() and not COMMENT_RE.match(ln)]
        body = "\n".join(code).lower()
        for area, (paths, words) in TRIGGERS.items():
            for p in paths:
                if path_hits(f, p):
                    hits.setdefault(area, set()).add(f"path {f} matches '{p}'")
                    break
            for w in words:
                if word_hits(body, w):
                    hits.setdefault(area, set()).add(f"{f} changes a line with '{w}'")
                    break
        if pathlib.PurePosixPath(f.lower()).suffix in MARKUP_SUFFIXES:
            for w in LAYOUT_WORDS:
                if word_hits(body, w):
                    hits.setdefault("browser", set()).add(f"{f} changes markup with '{w}'")
                    break
    return hits


def lint(text: str, root):
    problems, counts = [], {s: 0 for s in SEVERITIES}
    lines = [ln.strip() for ln in text.splitlines() if ln.strip() and not ln.lstrip().startswith("#")]
    if lines == ["none"]:
        return problems, counts
    for no, ln in enumerate(lines, 1):
        m = LINE_RE.match(ln)
        if not m:
            problems.append(f"finding {no}: not 'FILE:LINE | severity | problem | fix'")
            continue
        sev = m["sev"].capitalize()
        if sev not in SEVERITIES:
            problems.append(f"finding {no}: severity '{m['sev']}' is not Critical, Major or Minor")
            continue
        counts[sev] += 1
        if len(m["fix"].split()) < 3:
            problems.append(f"finding {no}: the fix is too short to act on")
        if root is not None:
            f = pathlib.Path(root) / m["file"].strip()
            if not f.is_file():
                problems.append(f"finding {no}: file not found: {m['file'].strip()}")
            else:
                n = sum(1 for _ in f.open(encoding="utf-8", errors="replace"))
                if not 1 <= int(m["line"]) <= n:
                    problems.append(f"finding {no}: line {m['line']} is outside 1..{n}")
    return problems, counts


def verdict(counts) -> str:
    if counts["Critical"]:
        return f"BLOCKED ({counts['Critical']} Critical)"
    if counts["Major"]:
        return f"MERGE WITH OWNER YES ({counts['Major']} Major)"
    return "SAFE TO MERGE"


def main(argv=None, out=sys.stdout) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    t = sub.add_parser("triggers")
    t.add_argument("diff")
    li = sub.add_parser("lint")
    li.add_argument("findings")
    li.add_argument("--root", help="repo root, to check that each FILE:LINE exists")
    args = p.parse_args(argv)
    if args.cmd == "triggers":
        hits = find_triggers(read(args.diff))
        if not hits:
            print("no specialist triggers: one normal review is enough", file=out)
        for area in sorted(hits):
            print(f"{area}: " + "; ".join(sorted(hits[area])[:3]), file=out)
        return 0
    problems, counts = lint(read(args.findings), args.root)
    for pr in problems:
        print(pr, file=out)
    v = verdict(counts)
    print(f"{counts['Critical']} Critical, {counts['Major']} Major, {counts['Minor']} Minor: {v}", file=out)
    if problems:
        return 1
    return 4 if counts["Critical"] else 3 if counts["Major"] else 0


if __name__ == "__main__":
    sys.exit(main())
