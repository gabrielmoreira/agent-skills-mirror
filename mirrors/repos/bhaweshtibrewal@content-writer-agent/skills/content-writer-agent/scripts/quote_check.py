#!/usr/bin/env python3
"""Check that every quotation in a draft appears in a saved source, character for character. Standard library only.

A quotation is text inside double quotes (straight or curly) with at least --min-words words, or a Markdown block
quote line ("> ..."). Each one is searched in every text file under the sources folder.

Usage:
  python3 quote_check.py draft.md --sources sources/
  python3 quote_check.py draft.md --sources sources/ --normalise     curly and straight quotes, dashes and spaces match

Exit 0 when every quotation is found, 1 when any is missing, 2 on a usage error.
"""
import argparse
import re
import sys
from pathlib import Path

TEXT_SUFFIXES = {".txt", ".md", ".html", ".htm", ".csv", ".json", ".xml", ""}
QUOTED = re.compile(r"[\"“]([^\"“”\n]+?)[\"”]")
BLOCK = re.compile(r"^\s*>\s?(.+)$", re.M)


def normalise(text):
    # Built from code points so the source holds no typographic characters.
    table = {chr(0x2018): "'", chr(0x2019): "'", chr(0x201C): '"', chr(0x201D): '"', chr(0x2013): "-",
             chr(0x2014): "-", chr(0x00A0): " "}
    for a, b in table.items():
        text = text.replace(a, b)
    return re.sub(r"\s+", " ", text)


def quotations(draft, min_words=3):
    found = []
    for m in QUOTED.finditer(draft):
        q = m.group(1).strip()
        if len(q.split()) >= min_words:
            found.append(q)
    for m in BLOCK.finditer(draft):
        q = m.group(1).strip()
        if len(q.split()) >= min_words:
            found.append(q)
    return found


def load_sources(folder):
    texts = {}
    for p in sorted(Path(folder).rglob("*")):
        if p.is_file() and p.suffix.lower() in TEXT_SUFFIXES:
            texts[str(p)] = p.read_text(encoding="utf-8", errors="replace")
    return texts


def check(draft, sources, norm=False, min_words=3):
    """Return a list of (quotation, source path or None)."""
    prep = normalise if norm else (lambda t: t)
    srcs = {k: prep(v) for k, v in sources.items()}
    out = []
    for q in quotations(draft, min_words):
        needle = prep(q)
        hit = next((k for k, v in srcs.items() if needle in v), None)
        out.append((q, hit))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("draft")
    ap.add_argument("--sources", default="sources", help="folder of saved source texts (default: sources)")
    ap.add_argument("--normalise", action="store_true", help="treat curly and straight quotes, dashes and runs of spaces as equal")
    ap.add_argument("--min-words", type=int, default=3, help="shorter quoted spans are treated as terms, not quotations")
    a = ap.parse_args(argv)
    if not Path(a.draft).is_file() or not Path(a.sources).is_dir():
        print("draft file and sources folder must both exist", file=sys.stderr)
        return 2
    results = check(Path(a.draft).read_text(encoding="utf-8"), load_sources(a.sources), a.normalise, a.min_words)
    missing = [q for q, hit in results if not hit]
    for q, hit in results:
        print(f"{'ok     ' if hit else 'MISSING'} \"{q[:80]}\"" + (f"  ({hit})" if hit else ""))
    print(f"{len(results)} quotation(s), {len(missing)} not found in {a.sources}")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
