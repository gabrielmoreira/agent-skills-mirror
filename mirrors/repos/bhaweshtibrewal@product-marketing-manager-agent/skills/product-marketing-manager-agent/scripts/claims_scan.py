#!/usr/bin/env python3
"""Find every claim on a page that somebody could ask you to prove. Python standard library only.

It reads saved pages (HTML, Markdown or text) and prints the exact words, the kind of claim, whether a proof stands beside it
and what to do. It also finds the same thing counted differently on two pages. It writes nothing. No network.

    python3 claims_scan.py home.html about.html pricing.html

It does NOT see: text that JavaScript writes after loading, words inside pictures, claims in another language than English,
whether a proof is true. A page with no hits is not a page with true claims.
Exit code: 0 nothing found, 1 claims to look at, 2 nothing was checked.
"""
from __future__ import annotations

import argparse
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

NUM = r"\d{1,3}(?:[,.]\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?"
# kind: (what it looks like, what to do without a proof)
KINDS = [
    ("RESULT", rf"(?:{NUM})\s?(?:%|percent\b|x\b|times\b)|\b(?:save|saves|saved|cut|cuts|gain|grow|grew|boost)\w*\b[^.]*?(?:{NUM})|\b(?:twice|half|double|triple)s?\b",
     "Show the source with its date beside it. No source? Say what it does without the number."),
    ("USERS", rf"\b(?:trusted|loved|used|chosen) by\b|\bjoin (?:over |more than )?(?:{NUM})|(?:{NUM})\+?k?\+? (?:happy )?(?:customers|users|teams|companies|businesses|people|shops|freelancers|developers|founders|clients)\b",
     "Give the real count and the month it was counted. A logo needs written permission."),
    ("BEST", r"\b(?:the best|best[- ](?:in|of)[- ]\w+|number one|#\s?1|no\.? 1|leading|fastest|easiest|simplest|cheapest|smartest|most \w+|world[- ]class|the only|the first (?:and only|\w+ (?:to|that)\b)|unmatched|award[- ]winning)\b",
     "Nobody can check it. Replace it with the one fact behind it."),
    ("ALWAYS", r"\b(?:never|always|guarantee[sd]?|100\s?%|zero|instant(?:ly)?|in seconds|everything|any \w+|every single|no matter|all your)\b",
     "One exception makes it false. Say when it holds."),
    ("SAFETY", r"\b(?:secure|securely|private|compliant|compliance|certified|gdpr|hipaa|soc ?2|iso ?27001|encrypted|encryption|bank[- ](?:grade|level)|military[- ]grade|unhackable|safe)\b",
     "Name how: what is encrypted, where, who can read it. Name only a certificate you hold."),
    ("COMPARED", r"\b(?:better|faster|cheaper|easier|simpler|more \w+|less \w+) than\b|\bunlike\b|\balternative to\b|\bversus\b|\bvs\.?(?=\s)",
     "Name the page and the date you compared with. Check it again each quarter."),
    ("FREE", r"\bfree\b|\bno (?:credit )?card\b|\bcancel any ?time\b|\bmoney[- ]back\b",
     "Say what is free, for whom and until when. Try it yourself today."),
    ("SAID", r"[“\"][^”\"]{25,}[”\"]", "A real person, with written permission, in their own words. Otherwise cut it."),
    ("EMPTY", r"\b(?:seamless(?:ly)?|effortless(?:ly)?|revolution\w+|cutting[- ]edge|next[- ]gen\w*|game[- ]chang\w+|supercharge\w*|unlock\w*|empower\w*|powerful|robust|innovative|state[- ]of[- ]the[- ]art|all[- ]in[- ]one|transform\w*)\b",
     "It says nothing a rival could not say. Cut it."),
]
KINDS = [(k, re.compile(p, re.I), d) for k, p, d in KINDS]
PROOF = re.compile(r"\b(?:source|measured|as of|counted (?:in|on)|according to|see how|case study|test log|checked on|report)\b", re.I)
COUNTED = re.compile(rf"({NUM})(k?)\+? (?:happy )?(customers|users|teams|companies|businesses|people|shops|freelancers|developers|founders|clients|countries|integrations|templates)\b", re.I)
SKIP = {"script", "style", "noscript", "template", "svg"}
BLOCK = {"p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "td", "th", "section", "header", "footer", "br", "blockquote", "figcaption", "button", "title", "article", "nav", "main", "dt", "dd", "tr", "ul"}


class Page(HTMLParser):
    """Text blocks with the line they start on and whether a link stands in them."""

    def __init__(self):
        super().__init__()
        self.blocks: list[list] = []
        self.off = 0
        self.new()

    def new(self):
        if not self.blocks or self.blocks[-1][1].strip():
            self.blocks.append([0, "", False])

    def handle_starttag(self, tag, attrs):
        at = dict(attrs)
        if tag in SKIP:
            self.off += 1
        elif tag in BLOCK:
            self.new()
        if tag == "a" and re.match(r"https?:|/", at.get("href") or "") and not self.off:
            self.blocks[-1][2] = True
        said = at.get("content") if tag == "meta" and (at.get("name") or at.get("property") or "").lower() in ("description", "og:description", "og:title") else at.get("alt") if tag == "img" else None
        if said:
            self.new()
            self.blocks[-1][:2] = [self.getpos()[0], said]
            self.new()

    def handle_endtag(self, tag):
        if tag in SKIP and self.off:
            self.off -= 1
        elif tag in BLOCK:
            self.new()

    def handle_data(self, data):
        if self.off or not data.strip():
            if not self.off and self.blocks[-1][1]:
                self.blocks[-1][1] += " "
            return
        if not self.blocks[-1][0]:
            self.blocks[-1][0] = self.getpos()[0] + len(data) - len(data.lstrip("\n"))
        self.blocks[-1][1] += data


def blocks(path: Path) -> list[tuple[int, str, bool]]:
    raw = path.read_bytes()
    text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", "replace")
    if path.suffix.lower() in (".html", ".htm") or re.search(r"<(?:html|body|p|div|h1)\b", text[:4000], re.I):
        p = Page()
        p.feed(text)
        p.close()
        got = p.blocks
    else:
        got, line = [], 1
        for para in re.split(r"(\n\s*\n)", text):
            if para.strip():
                got.append([line + len(para) - len(para.lstrip("\n")), re.sub(r"^[#>*\s-]+", "", para), bool(re.search(r"\]\(https?:|https?://", para))])
            line += para.count("\n")
    return [(n, " ".join(t.split()), link) for n, t, link in got if t.strip()]


def scan(path: Path) -> tuple[list[dict], int, list]:
    hits, words, counts, seen = [], 0, [], set()
    for line, text, link in blocks(path):
        words += len(text.split())
        for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9“\"])", text):
            for m in COUNTED.finditer(s):
                n = float(re.sub(r"[,.](?=\d{3}\b)", "", m[1])) * (1000 if m[2] else 1)
                counts.append((m[3].lower(), n, path.name, line))
            kinds = [(k, d) for k, rx, d in KINDS if rx.search(s)]
            if kinds and s.casefold() not in seen:
                seen.add(s.casefold())
                hits.append({"file": path.name, "line": line, "words": s, "kinds": kinds, "proof": "words" if PROOF.search(s) else "link" if link else ""})
    return hits, words, counts


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pages", nargs="+", help="saved pages: .html, .md or .txt")
    a = ap.parse_args(argv)
    hits, read, counts, skipped = [], [], [], []
    for name in a.pages:
        p = Path(name)
        if not p.is_file():
            skipped.append(f"{name}: not found")
            continue
        h, words, c = scan(p)
        if words < 15:
            skipped.append(f"{p.name}: only {words} words in the file. The page is probably written by JavaScript. Copy the visible text into a .txt file")
            continue
        hits += h
        counts += c
        read.append(f"{p.name} ({words} words)")
    if not read:
        print("NOTHING CHECKED. " + "; ".join(skipped))
        return 2
    print("Read: " + ", ".join(read))
    for s in skipped:
        print("NOT READ: " + s)
    for n, h in enumerate(hits, 1):
        proof = {"": "no proof beside it", "link": "a link stands beside it: open it", "words": "names a source: open it"}[h["proof"]]
        print(f"\n{n}. \"{h['words']}\"\n   {h['file']}, line {h['line']}. {' + '.join(k for k, _ in h['kinds'])}. {proof}")
        print("   Do: " + " ".join(d for _, d in h["kinds"][:2]))
    differ = {}
    for noun, value, f, line in counts:
        differ.setdefault(noun, {}).setdefault(value, f"{value:,.0f} in {f}, line {line}")
    differ = {k: v for k, v in differ.items() if len(v) > 1}
    for noun, v in differ.items():
        print(f"\nTWO NUMBERS FOR THE SAME THING, {noun}: " + "; ".join(v.values()))
    bare = sum(1 for h in hits if not h["proof"])
    print(f"\nClaims: {len(hits)}. Without a proof beside them: {bare}." + (f" Counts that disagree: {len(differ)}." if differ else ""))
    if not hits:
        print("That is not proof that the page is true. It means no known pattern was found.")
    return 1 if hits or differ or skipped else 0


if __name__ == "__main__":
    sys.exit(main())
