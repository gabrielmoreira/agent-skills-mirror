#!/usr/bin/env python3
"""Whom do AI answers trust in your field? Reads saved answers, counts the pages they link and names your next five moves.

  answer_sources.py answers/ --brand "Company A" --domain company-a.example --rival rival.example

One text file per answer, saved with its links. The first lines may say where it comes from (else the file name is used):
  Question: best booking tool for a small dental practice
  Engine: ChatGPT
  Date: 2026-12-31

A page counts once per question, however often it is linked. A site named without a link (Reddit, example.com +2) is
listed apart. Standard library only, no network: it does not open the pages.
Exit codes: 0 done, 2 nothing was counted (no folder, no answer, no link).
"""
import argparse
import html
import re
import sys
import unicodedata
import urllib.parse
from pathlib import Path

KINDS = {
    "forum": "reddit.com quora.com stackoverflow.com stackexchange.com news.ycombinator.com indiehackers.com community.spiceworks.com",
    "encyclopedia": "wikipedia.org wikidata.org",
    "video": "youtube.com youtu.be vimeo.com tiktok.com",
    "reviews": "g2.com capterra.com trustpilot.com getapp.com softwareadvice.com trustradius.com gartner.com producthunt.com alternativeto.net saashub.com sourceforge.net",
    "code": "github.com gitlab.com npmjs.com pypi.org huggingface.co",
    "social": "linkedin.com x.com twitter.com facebook.com instagram.com threads.net pinterest.com",
    "open blog": "medium.com substack.com dev.to hashnode.dev",
    "app store": "apps.apple.com play.google.com chromewebstore.google.com apps.shopify.com wordpress.org marketplace.atlassian.com slack.com/marketplace",
}
MOVES = {
    "own": "It is yours. Check that the first lines answer this question and that the facts are today's",
    "rival": "A rival's own page answers this. Write yours for the same question, with a number only you have",
    "forum": "Read the thread. Answer the question in full, say that you make the product, once. No links dropped elsewhere",
    "encyclopedia": "Do not edit it. A wrong fact: propose the change on the talk page and say who you are",
    "video": "Make one short video that shows the task done, with the question as its title",
    "reviews": "Claim the free profile. Ask every customer of the last 90 days for a review, not only the happy ones",
    "code": "Offer an example, a fix or an entry the list's own rules allow. One pull request",
    "social": "One post that answers the question with your own number. No mass messages",
    "open blog": "Write to the author as you would to any writer, or publish a piece that is no advert",
    "app store": "Is your listing there and true? Then send customers there for reviews",
    "article": "Open it. Are you missing or wrongly described? Send the author the short note with one fact they can check",
}
URL = re.compile(r"https?://[^\s<>\"'\]|\\^`{}]+", re.I)
BARE = re.compile(r"(?<![\w@./-])((?:[a-z0-9-]+\.)+(?:com|org|net|io|ai|dev|co|app|de|fr|in|uk|eu|nl|es|it|br|jp))(?![\w/]|\.\w)", re.I)
HEAD = re.compile(r"\W*(question|q|engine|date)\W*:\s*(.+)$", re.I)      # for a line without spaces at its end
LONGEST = 2000      # signs of an address that are read. Longer ones are no page of an article
WRAPPED = {"google.com": ("q", "url"), "bing.com": ("u",), "duckduckgo.com": ("uddg",), "l.facebook.com": ("u",), "linkedin.com": ("url",)}


def plain(text):
    """Saved answers are other people's words: no codes for the terminal and no invisible characters."""
    return "".join(c for c in text if c in "\n\r\t" or unicodedata.category(c) not in ("Cc", "Cf"))


def read_text(path):
    raw = Path(path).read_bytes()
    return plain(html.unescape(raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", errors="replace")))


def site(value):
    value = value.strip().lower()
    host = urllib.parse.urlsplit(value if "//" in value else "//" + value).hostname or ""
    return re.sub(r"^(www|m|mobile|old|en|amp)\.(?=[^.]+\.)", "", host)


def is_on(host, domain):
    return bool(domain) and (host == domain or host.endswith("." + domain))


def clean(url):
    """One page is one address: no tracking, no anchor, no redirect of a search engine."""
    url = url[:LONGEST].rstrip(".,;:!?*_")
    while url.endswith(")") and url.count("(") < url.count(")"):
        url = url[:-1].rstrip(".,;:!?*_")
    for _ in range(3):
        try:
            p = urllib.parse.urlsplit(url)
            host = site(url)
        except ValueError:
            return ""
        inner = next((v[0] for k, v in urllib.parse.parse_qs(p.query).items() if k in WRAPPED.get(host, ()) and v[0].startswith("http")), "")
        if not inner:
            break
        url = plain(inner).split()[0]
    if not host:
        return ""
    keep = [(k, v) for k, v in urllib.parse.parse_qsl(p.query) if not re.match(r"utm_|fbclid|gclid|ref$|ref_|source$|srsltid|si$|feature$", k)]
    path = re.sub(r"/(amp|index\.html?)/?$", "/", p.path).rstrip("/")
    return host + path + ("?" + urllib.parse.urlencode(keep) if keep else "")


def kind_of(page, own, rivals):
    host = page.split("/")[0].split("?")[0]
    if is_on(host, own):
        return "own"
    if any(is_on(host, r) for r in rivals):
        return "rival"
    for kind, names in KINDS.items():
        if any(is_on(host, n) if "/" not in n else page.startswith(n) for n in names.split()):
            return kind
    return "article"


def load(folder, names):
    answers, empty = [], []
    for p in sorted(x for x in Path(folder).rglob("*") if x.is_file() and not x.name.startswith(".") and x.suffix.lower() in (".txt", ".md", ".html", "")):
        text = read_text(p)
        if not text.strip():
            empty.append(plain(p.name))
            continue
        info, lines = {}, text.splitlines()
        for line in lines[:6]:
            m = HEAD.match(line.strip())
            if m:
                info["question" if m.group(1).lower() in ("question", "q") else m.group(1).lower()] = m.group(2)
        body = "\n".join(ln for i, ln in enumerate(lines) if i > 5 or not HEAD.match(ln.strip()))
        pages = {c for c in map(clean, URL.findall(body)) if c}
        rest = URL.sub(" ", re.sub(r"\]\([^)]{0,%d}\)" % LONGEST, " ", body))
        bare = {site(b) for b in BARE.findall(rest)} - {pg.split("/")[0].split("?")[0] for pg in pages}
        answers.append({"file": plain(p.name), "question": info.get("question", plain(p.stem)), "engine": info.get("engine", "not said"), "pages": pages, "bare": bare,
                        "named": any(re.search(rf"(?<!\w){re.escape(n)}(?!\w)", rest) for n in map(plain, names) if n)})
    return answers, empty


def rank(answers, own, rivals):
    """Pages by the number of different questions, then of engines."""
    found = {}
    for a in answers:
        for page in a["pages"]:
            f = found.setdefault(page, {"page": page, "questions": set(), "engines": set(), "kind": kind_of(page, own, rivals)})
            f["questions"].add(a["question"].casefold())
            f["engines"].add(a["engine"].casefold())
    return sorted(found.values(), key=lambda f: (-len(f["questions"]), -len(f["engines"]), f["page"]))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder")
    ap.add_argument("--brand", action="append", default=[], help="your name as people write it. Repeat it for another spelling")
    ap.add_argument("--domain", default="", help="your own site")
    ap.add_argument("--rival", action="append", default=[], help="the site of a rival, repeat as needed")
    ap.add_argument("--top", type=int, default=10, help="pages to list (default 10)")
    a = ap.parse_args(argv)
    if not Path(a.folder).is_dir():
        print(f"answer_sources: {a.folder} is not a folder. Save one text file per answer in it", file=sys.stderr)
        return 2
    answers, empty = load(a.folder, a.brand)
    if empty:
        print(f"EMPTY, not counted: {', '.join(empty)}")
    if not answers:
        print(f"answer_sources: no answer with text in {a.folder}", file=sys.stderr)
        return 2
    own, rivals = site(a.domain) if a.domain else "", [site(r) for r in a.rival]
    ranked = rank(answers, own, rivals)
    questions = {x["question"].casefold(): x["question"] for x in answers}
    print(f"{len(answers)} answer(s) to {len(questions)} question(s) from {len({x['engine'].casefold() for x in answers})} engine(s)")
    for key, shown in questions.items():
        mine = [x for x in answers if x["question"].casefold() == key]
        named = f"named in {sum(x['named'] for x in mine)} of {len(mine)}" if a.brand else "name not looked for"
        linked = f"linked in {sum(any(kind_of(p, own, rivals) == 'own' for p in x['pages']) for x in mine)}" if own else "own site not looked for"
        print(f"  {shown[:70]}: {named}, {linked}, {len(set().union(*(x['pages'] for x in mine)))} page(s) used")
    if not ranked:
        print("answer_sources: no link in any answer. Save the answers with their sources, or ask with web search switched on", file=sys.stderr)
        return 2
    print("PAGES THE ANSWERS REST ON")
    for f in ranked[:a.top]:
        print(f"  {len(f['questions'])} question(s), {len(f['engines'])} engine(s)  {f['kind']:<12}  {f['page']}")
    if len(ranked) > a.top:
        print(f"  and {len(ranked) - a.top} more, each no stronger than the last one here")
    print("YOUR NEXT FIVE")
    for i, f in enumerate(ranked[:5], 1):
        print(f"  {i}. {f['page']}\n     {MOVES[f['kind']]}")
    bare = sorted(set().union(*(x["bare"] for x in answers)))
    if bare:
        print(f"Named without a link, so not counted: {', '.join(bare[:12])}" + (f" and {len(bare) - 12} more" if len(bare) > 12 else ""))
    none = [x["file"] for x in answers if not x["pages"]]
    if none:
        print(f"NO LINK in {len(none)} answer(s): {', '.join(none[:8])}. Written from memory, or saved without its sources")
    if len(questions) < 5:
        print("Fewer than 5 questions: one answer can turn the order. Ask more before you act on it")
    return 0


if __name__ == "__main__":
    sys.exit(main())
