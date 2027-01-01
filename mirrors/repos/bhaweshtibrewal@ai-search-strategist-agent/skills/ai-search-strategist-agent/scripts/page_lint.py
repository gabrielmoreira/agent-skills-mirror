#!/usr/bin/env python3
"""Lint draft pages for answer engines: can an assistant lift a clean answer and trust it?

Python standard library only. Works on Markdown or HTML files. Read-only.

Examples:
    python3 page_lint.py drafts/what-is-example.md
    python3 page_lint.py drafts/*.md --product-links /pricing /product --overlap 0.6

Per page:
    question headings   each heading phrased as a question must be followed by a direct answer of 15 to 90 words
                        that does not open with filler ("In today's world", "When it comes to", ...)
    evidence            numbers per 1,000 words, links to sources, a named author and a date
    headline            one H1 of 70 characters or fewer
    funnel              at least one link to a product or pricing path (when --product-links is given)
    scope               product pages (--product) state what the product does not do
    schema              with --page-type, the JSON-LD @type values must include one that fits the type (WARN only)
Across pages:
    overlap             word-shingle overlap between every pair; pairs above --overlap are near twins
Output: text by default, or one JSON object with --json (for CI).
A page that cannot be read or has no text is a FAIL. Exit code 1 when any page has a FAIL, 2 when no page could be read.
"""
from __future__ import annotations

import argparse
import html
import itertools
import json
import re
import sys
from pathlib import Path

FILLER = ("in today's", "when it comes to", "in the world of", "it's no secret", "have you ever wondered",
          "in this article", "let's dive", "as we all know", "great question")
QUESTION_START = re.compile(r"^(what|how|why|who|which|when|where|can|does|do|is|are|should|will)\b", re.I)


def read_text(path) -> str:
    """UTF-8 with or without a byte order mark, or UTF-16 with one."""
    raw = Path(path).read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", errors="replace")


def opening(text: str) -> str:
    """How an answer starts, in lower case, with one kind of apostrophe and without bold or quote marks."""
    return text.replace(chr(0x2019), "'").lower().lstrip("*_>\"' " + chr(0x201C))


def share(text: str) -> float:
    """0.6, 60% and 60 all mean 60%."""
    try:
        value = float(text.strip().rstrip("%"))
    except ValueError:
        raise argparse.ArgumentTypeError(f"{text!r} is not a number") from None
    value = value / 100 if "%" in text or value > 1 else value
    if not 0 <= value <= 1:
        raise argparse.ArgumentTypeError(f"{text!r} is not between 0 and 1 (or 0% and 100%)")
    return value


def to_blocks(text: str) -> list[tuple[str, str]]:
    """Return a flat list of (kind, text) with kind in h1, h2, h3, p. HTML is reduced to the same shape."""
    if re.search(r"<(h[1-6]|p)\b", text, re.I):
        text = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", text)
        out = []
        for m in re.finditer(r"(?is)<(h[1-6]|p|li)\b[^>]*>(.*?)</\1>", text):
            tag = m.group(1).lower()
            body = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", m.group(2))).split())
            out.append(("p" if tag in ("p", "li") else ("h1" if tag == "h1" else "h2"), body))
        return out
    out, para = [], []
    for line in text.splitlines() + [""]:
        h = re.match(r"^(#{1,6})\s+(.*)", line)
        if h or not line.strip():
            if para:
                out.append(("p", " ".join(para)))
                para = []
            if h:
                out.append(("h1" if len(h.group(1)) == 1 else "h2", h.group(2).strip()))
        else:
            para.append(line.strip())
    return out


# Page type -> schema types that fit it (from references/page-blueprints.md).
PAGE_TYPES = {
    "hub": {"CollectionPage", "ItemList"},
    "guide": {"Article", "BreadcrumbList"},
    "glossary": {"DefinedTerm", "DefinedTermSet"},
    "integration": {"SoftwareApplication"},
    "use-case": {"WebPage", "BreadcrumbList"},
    "product": {"SoftwareApplication", "Product"},
    "pricing": {"Product", "Offer"},
}


def schema_types(text: str, broken: list | None = None) -> set:
    """Collect every @type value found in JSON-LD script blocks. Blocks that do not parse go to broken."""
    found = set()
    for m in re.finditer(r'(?is)<script[^>]+application/ld\+json[^>]*>(.*?)</script>', text):
        try:
            data = json.loads(m.group(1))
        except ValueError:
            if broken is not None:
                broken.append(m.group(1))
            continue
        stack = [data]
        while stack:
            x = stack.pop()
            if isinstance(x, dict):
                v = x.get("@type")
                for item in (v if isinstance(v, list) else [v]):
                    if isinstance(item, str):
                        found.add(item)
                stack.extend(x.values())
            elif isinstance(x, list):
                stack.extend(x)
    return found


def check_schema(text: str, page_type: str) -> list[tuple[str, str]]:
    want = PAGE_TYPES[page_type]
    broken: list = []
    have = schema_types(text, broken)
    if broken:
        return [("WARN", f"{len(broken)} JSON-LD block(s) do not parse, so engines skip them")]
    if not have:
        return [("WARN", f"no JSON-LD found; a {page_type} page usually carries {', '.join(sorted(want))}")]
    if not have & want:
        return [("WARN", f"schema {sorted(have)} does not fit a {page_type} page; expected one of {sorted(want)}")]
    return []


def words(s: str) -> list[str]:
    return re.findall(r"[A-Za-z0-9][\w'%-]*", s)


def lint_page(text: str, product_links: list[str], product: bool) -> list[tuple[str, str]]:
    found = []
    blocks = to_blocks(text)
    h1s = [b for k, b in blocks if k == "h1"]
    if len(h1s) != 1:
        found.append(("WARN", f"{len(h1s)} H1 headings; use exactly one"))
    elif len(h1s[0]) > 70:
        found.append(("WARN", f"H1 is {len(h1s[0])} characters; keep it to 70"))
    questions = 0
    for i, (kind, body) in enumerate(blocks):
        if kind != "h2" or not (body.endswith("?") or QUESTION_START.match(body)):
            continue
        questions += 1
        nxt = blocks[i + 1] if i + 1 < len(blocks) else ("", "")
        if nxt[0] != "p":
            found.append(("FAIL", f"question {body!r} has no answer paragraph right under it"))
            continue
        n = len(words(nxt[1]))
        if not 15 <= n <= 90:
            found.append(("WARN", f"answer to {body!r} is {n} words; aim for a self-contained 15 to 90"))
        if opening(nxt[1]).startswith(FILLER):
            found.append(("FAIL", f"answer to {body!r} opens with filler; lead with the answer"))
    if questions == 0:
        found.append(("WARN", "no question headings; add the real questions readers ask"))
    plain = " ".join(b for _, b in blocks)
    total = max(1, len(words(plain)))
    numbers = len(re.findall(r"\b\d[\d,.]*%?", plain))
    if numbers * 1000 / total < 3:
        found.append(("WARN", f"{numbers} numbers in {total} words; add concrete, sourced facts"))
    links = re.findall(r"\]\((https?://[^)]+)\)|href=\"(https?://[^\"]+)\"", text)
    if not links:
        found.append(("WARN", "no links to sources"))
    if not re.search(r"(?im)^(by|author)[:\s]|rel=\"author\"|\"author\"", text):
        found.append(("WARN", "no named author"))
    if not re.search(r"\b(19|20)\d\d-\d\d-\d\d\b|\b(updated|published)\b", text, re.I):
        found.append(("WARN", "no published or updated date"))
    if product_links and not any(p in text for p in product_links):
        found.append(("WARN", "no link to the product or pricing pages"))
    if product and not re.search(r"(?i)(does not|doesn't|won't|not for|limits?|out of scope)", plain):
        found.append(("WARN", "product page does not say what it does not do"))
    return found


def shingles(text: str, k: int = 5) -> set:
    w = [x.lower() for x in words(" ".join(b for _, b in to_blocks(text)))]
    return {" ".join(w[i:i + k]) for i in range(max(0, len(w) - k + 1))}


def overlap(a: set, b: set) -> float:
    return len(a & b) / min(len(a), len(b)) if a and b else 0.0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pages", nargs="+")
    ap.add_argument("--product-links", nargs="*", default=[], help="paths that count as funnel links, e.g. /pricing")
    ap.add_argument("--product", action="store_true", help="treat every page as a product page")
    ap.add_argument("--overlap", type=share, default=0.6, help="near-twin threshold for page pairs, 0.6 or 60 (default 0.6)")
    ap.add_argument("--page-type", choices=sorted(PAGE_TYPES), help="check JSON-LD @type against this page type")
    ap.add_argument("--json", action="store_true", help="print one JSON object instead of text")
    a = ap.parse_args(argv)
    fails, unread, sh, report = 0, 0, {}, {"pages": [], "twins": []}
    for page in a.pages:
        try:
            text = read_text(page)
            why = "" if words(" ".join(b for _, b in to_blocks(text))) else "the page has no text"
        except OSError as e:
            text, why = "", f"cannot be read: {e.strerror or e}"
        unread += bool(why)
        found = [("FAIL", f"nothing was checked: {why}")] if why else lint_page(text, a.product_links, a.product)
        if a.page_type and not why:
            found += check_schema(text, a.page_type)
        sh[page] = shingles(text)
        report["pages"].append({"page": page, "findings": [{"level": lv, "message": m} for lv, m in found]})
        fails += sum(lv == "FAIL" for lv, _ in found)
        if not a.json:
            print(f"== {page}: " + ("clean" if not found else f"{len(found)} findings"))
            for level, msg in found:
                print(f"{level:4}  {msg}")
    for x, y in itertools.combinations(a.pages, 2):
        r = overlap(sh[x], sh[y])
        if r >= a.overlap:
            report["twins"].append({"a": x, "b": y, "share": round(r, 3)})
            if not a.json:
                print(f"TWIN  {x} and {y} share {round(r * 100)}% of their phrasing; merge them or make each distinct")
    report["fails"] = fails
    if a.json:
        print(json.dumps(report, indent=2))
    return 2 if unread == len(a.pages) else 1 if fails else 0


if __name__ == "__main__":
    raise SystemExit(main())
