#!/usr/bin/env python3
"""Lint an embeddable tool's front-end files for common embed mistakes. Standard library only.

usage: embed_lint.py <folder or file> [...]
Scans .html .htm .js .mjs .cjs .jsx .ts .tsx .css .vue .svelte files. Exit 1 when any problem is found, 2 when nothing
was read (a missing path or no front-end file). A node_modules folder below the path is skipped.
"""
import pathlib
import re
import sys

EXT = {".html", ".htm", ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".css", ".vue", ".svelte"}
CHECKS = [
    (re.compile(r"documentElement\.(scrollHeight|offsetHeight)|document\.body\.(scrollHeight|offsetHeight)"),
     "height measured from the document: measure a content wrapper instead"),
    (re.compile(r"((?<![\w-])sk[-_][A-Za-z0-9_-]{16,}|service_role|SERVICE_ROLE|(?i:api[_-]?key)['\"]?\s*[:=]\s*['\"`][A-Za-z0-9_\-]{16,})"),
     "looks like a secret in browser code: move it to the server"),
]
FONT = re.compile(r"\bfont-size\s*:\s*(\d*\.?\d+)(px|rem)\b|\bfontSize\s*:\s*(?:['\"](\d*\.?\d+)(px|rem)['\"]|(\d+(?:\.\d+)?)(?=\s*[,}\n]))")
ANY_ORIGIN = re.compile(r"(?:,|\btargetOrigin\s*:)\s*(['\"`])\*\1\s*(?:,|\}|$)")
LISTENER = re.compile(r"addEventListener\(\s*['\"`]message['\"`]|\bonmessage\s*=(?!=)")
# The sender's origin: event.origin or a destructured { origin }. The page's own location.origin is no check.
ORIGIN = re.compile(r"(?<!location)\.origin\b|\{[^{}]*\borigin\b[^{}]*\}\s*(?:\)\s*(?:=>|\{)|=\s*\w)")
VIEWPORT = re.compile(r"<meta[^>]+name=['\"]viewport['\"]", re.I)


class Stop(Exception):
    """Nothing was read: exit 2 and one line that says why."""


def read_text(path):
    """UTF-8 with or without a byte order mark, or UTF-16 with one."""
    raw = path.read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", errors="ignore")


def files(paths):
    for p in map(pathlib.Path, paths):
        if not p.exists():
            raise Stop(f"{p} does not exist")
        if p.is_dir():
            yield from (f for f in sorted(p.rglob("*")) if f.is_file() and f.suffix.lower() in EXT
                        and "node_modules" not in f.relative_to(p).parts)
        elif p.suffix.lower() in EXT:
            yield p
        else:
            raise Stop(f"{p} is not a front-end file")


def calls(text, name):
    """(line, arguments) of every call, also over several lines and with brackets inside."""
    for m in re.finditer(re.escape(name) + r"\s*\(", text):
        depth, end = 1, m.end()
        while end < len(text) and depth:
            depth += (text[end] == "(") - (text[end] == ")")
            end += 1
        yield text.count("\n", 0, m.start()) + 1, text[m.end():end - 1]


def too_small(line):
    for m in FONT.finditer(line):
        size, unit = (m.group(1) or m.group(3) or m.group(5)), (m.group(2) or m.group(4) or "px")
        if float(size) * (16 if unit == "rem" else 1) < 16:
            return True
    return False


def lint_text(name, text):
    found = [(line, 0, "postMessage to any origin: name the exact host origin")
             for line in sorted({n for n, args in calls(text, "postMessage") if ANY_ORIGIN.search(args.strip())})]
    for i, line in enumerate(text.splitlines(), 1):
        found += [(i, k, msg) for k, (rx, msg) in enumerate(CHECKS, 1) if rx.search(line)]
        if too_small(line):
            found.append((i, 9, "font size under 16px: inputs this small make phones zoom"))
    probs = [f"{name}:{i}: {msg}" for i, _, msg in sorted(found)]
    if LISTENER.search(text) and not ORIGIN.search(text):
        probs.append(f"{name}: message listener without an origin check")
    if name.lower().endswith((".html", ".htm")) and "<head" in text.lower() and not VIEWPORT.search(text):
        probs.append(f"{name}: no viewport meta tag")
    return probs


def main(argv):
    if not argv:
        print(__doc__)
        return 2
    probs, count = [], 0
    try:
        for f in files(argv):
            probs += lint_text(str(f), read_text(f))
            count += 1
        if not count:
            raise Stop(f"no front-end file in {', '.join(argv)}")
    except (Stop, OSError) as e:
        print(f"embed_lint: nothing was checked: {e}")
        return 2
    print(f"embed_lint: {count} file(s) read", file=sys.stderr)
    for p in probs:
        print(p)
    print(f"embed_lint: {len(probs)} problem(s)")
    return 1 if probs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
