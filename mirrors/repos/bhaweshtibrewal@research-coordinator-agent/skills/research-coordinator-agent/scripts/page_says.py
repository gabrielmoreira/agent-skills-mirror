#!/usr/bin/env python3
"""Does the page really say it? Puts each claim of a research report beside the passage of the page it cites.

  page_says.py report.md --live                 fetch each cited page once and look for the claim's numbers and words
  page_says.py ledger.csv --pages saved/        the same on pages you saved (first line of each file: the address)
  page_says.py report.md --live --out checked.csv   also write one row for each claim

report.md: any report whose sentences carry a link, or a mark such as [3] with a numbered list of sources at the end.
Results, worst first:
  OTHER NUMBER   the passage about this has another number, and the claim's number is nowhere on the page
  NOT THERE      the page does not hold the number, the quote or the words
  FAR APART      the number is on the page, but not where the page talks about this
  LIMIT          number and words stand together, but the page has a word such as only, not, up to, except, beta or a plan name that
                 the claim lacks. Or the claim says every, all, free or always and the page does not. The words are printed
  THERE          number and words stand together and no such word was found. Read the passage: it can still say the opposite.
                 After ">" comes the next sentence, because the exception often stands there
  NOT READ       the page refused, is a PDF, is empty without a browser or was not saved

It does NOT judge meaning. LIMIT is a list of English words: a limit in other words, in a table, in another language or further down
the page stays THERE. Some LIMIT lines are harmless. It reads digits (also with
million or billion) and English number words up to twelve. Without --live nothing is sent. With --live it sends one plain request to each address and
refuses addresses inside your own network. Standard library only.
Exit code: 0 all THERE, 1 something to look at, 2 nothing was checked.
"""
import argparse
import csv
import html
import http.client
import io
import ipaddress
import re
import socket
import sys
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

URL = re.compile(r"https?\\?://[^\s<>\"'\]|]+")
HEAD = re.compile(r"^\s*(?:#+\s*)?\**(?:sources|works cited|references|bibliography|citations|quellen|fuentes|références|fontes)\**\s*:?\s*$", re.I | re.M)
WORDS = dict(zip("one two three four five six seven eight nine ten eleven twelve".split(), range(1, 13)))
SCALE = {"k": 1e3, "thousand": 1e3, "million": 1e6, "mn": 1e6, "m": 1e6, "billion": 1e9, "bn": 1e9, "b": 1e9, "trillion": 1e12}
NUMBER = re.compile(r"(?<![\w.,-])[$€£₹]?(\d{1,3}(?:[,  ' ]\d{2,3})+(?:\.\d+)?|\d+(?:[.,]\d+)?)(?:\s*(thousand|million|billion|trillion|mn|bn|[kKmMbB])\b)?(?![\w-]*\w@)")
COMMON = set("about above after again also although among because been before being between both could does during each every from have having "
             "here into itself just like made make many more most much only other over same should some such than that their them then there these "
             "they this those through under until using very were what when where which while with within without would your default".split())
ORDER = ["OTHER NUMBER", "NOT THERE", "FAR APART", "LIMIT", "NOT READ", "THERE"]
# Words that make a fact smaller or turn it round. One group is one meaning: the claim may use another word of the same group.
SMALLER = [re.compile(rf"(?:{x})", re.I) for x in (
    r"\b(?:only|solely|exclusively)\b", r"\b(?:not|no|never|cannot|neither|nor|none|unable|without)\b|n't\b",
    r"\b(?:except\w*|exclud\w+|unless|other than|apart from)\b", r"\b(?:up to|at most|at least|no more than|maximum|minimum|or more|or less)\b",
    r"\bfrom (?=[$€£₹]?\d)|\bstart(?:s|ing) (?:at|from)\b", r"\b(?:limited|restricted|some|most|certain|selected|eligible|partly|partially)\b",
    r"\b(?:beta|preview|experimental|coming soon|planned|roadmap)\b", r"\b(?:deprecated|discontinued|retired|formerly|until)\b",
    r"\b(?:billed|paid) (?:yearly|annually)\b|\b(?:annual|yearly) (?:billing|plan|payment|contract)\b", r"\b(?:add-on|extra (?:cost|charge|fee)|on request|contact sales)\b")]
LARGER = [SMALLER[1]] + [re.compile(rf"\b(?:{x})\b", re.I) for x in ("all|every|each|any|everyone|everything|entire|whole", "always", "free|no cost|no charge|at no", "unlimited|no limit",
                                                      "only|solely|exclusively", "fully|completely|100%")]
TURNED = [tuple(re.compile(rf"\b(?:{x})\b", re.I) for x in pair) for pair in (
    ("enabled?", "disabled?"), ("includ\\w+", "exclud\\w+"), ("supported", "unsupported"), ("required|mandatory", "optional"), ("allow\\w*|permit\\w*", "forbid\\w*|prohibit\\w*|ban(?:s|ned)?"),
    ("increas\\w+|rose|grew|grow\\w*|up", "decreas\\w+|fell|dropp?\\w*|shr[aiu]nk\\w*|down"), ("before", "after"), ("more|higher|faster", "less|fewer|lower|slower"), ("opt-in", "opt-out"))]
PLAN = re.compile(r"\b(Free|Basic|Starter|Hobby|Personal|Individual|Pro|Professional|Plus|Premium|Teams?|Business|Growth|Scale|Enterprise)\b|\b(\w+)(?= (?:plan|tier|edition|subscription)s?\b)")
NO_PLAN = set("the this that a an every all paid our your each which any no its their same one two both these those other current new right most some".split())
MAX_BYTES = 4_000_000


def die(message):
    print("page_says: " + message, file=sys.stderr)
    sys.exit(2)


def value(text, scale=""):
    t = re.sub(r"[  ' ]", "", text)
    if re.fullmatch(r"\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?", t):
        t = t.replace(",", "")
    return round(float(t.replace(",", ".")) * SCALE.get(scale.lower(), 1), 6)


def numbers(text):
    """{value: as written}. Names such as GPT-4, v2 or ISO27001 are not numbers."""
    out = {}
    for m in NUMBER.finditer(text):
        try:
            out.setdefault(value(m.group(1), m.group(2) or ""), m.group(0).strip() + "%" * (text[m.end():m.end() + 1] == "%"))
        except ValueError:
            continue
    for m in re.finditer(r"[A-Za-z]+", text):
        if m.group(0).lower() in WORDS and m.group(0).lower() != "one":
            out.setdefault(float(WORDS[m.group(0).lower()]), m.group(0))
    return out


def stems(text):
    return {w[:6] for w in re.findall(r"[^\W\d_]{4,}", text.lower()) if w not in COMMON and w not in WORDS and w not in SCALE}


def plain(text):
    """One line with straight quotes, without control codes and hidden characters."""
    text = re.sub(r"\s+", " ", text.replace("’", "'").replace("“", '"').replace("”", '"')).strip()
    return "".join(c for c in text if unicodedata.category(c) not in ("Cc", "Cf"))


def clean(url):
    url = url.replace("\\", "")
    while url and (url[-1] in ".,;:!?*_" or (url[-1] == ")" and url.count(")") > url.count("("))):
        url = url[:-1]
    return url.split("#:~:text")[0]


def from_report(text):
    """[(claim, [addresses])]: sentences with a link, or with [n] marks that point into the list of sources."""
    m = None
    for m in HEAD.finditer(text):
        pass
    body, listed = (text[:m.start()], text[m.end():]) if m else (text, "")
    numbered = {}
    for line in listed.splitlines():
        n, url = re.match(r"\s*(?:[-*]\s*)?\[?\^?(\d{1,3})[\]).:]", line), URL.search(line)
        if n and url:
            numbered[n.group(1)] = clean(url.group(0))
    out, unlinked = [], 0
    for block in re.split(r"\n\s*\n|\n(?=\s*(?:[-*+]|\d+[.)]|\|)\s)", body):
        if block.lstrip().startswith("#"):
            block = block.partition("\n")[2]
        block = " ".join(block.split())
        for part in re.split(r"(?<=[.!?])\s+(?=[A-Z\d\"À-ɏ])|(?<=[.!?]\))\s+|(?<=\)[.!?])\s+", block):
            urls = [clean(u) for u in URL.findall(re.sub(r"\]\(", "] ", part))]
            marks = re.findall(r"\[\^?(\d{1,3})\](?!\()", part)
            urls += [numbered[n] for n in marks if n in numbered]
            claim = re.sub(r"\(?\[([^\]]*)\]\([^)]*\)\)?", lambda k: "" if re.fullmatch(r"[\d\W]*|[\w-]+(\.[\w-]+)+|docs?|source|link", k.group(1), re.I) or k.group(0)[0] == "(" else k.group(1), part)
            claim = re.sub(r"\[\^?\d{1,3}\]|\*\*|^\s*(?:[-*+]|\d+[.)])\s+", "", URL.sub("", claim))
            claim = re.sub(r"\s+([.,;:!?])", r"\1", claim).strip(" -:;|()")
            if len(stems(claim)) < 1 and not numbers(claim):
                if urls and out:
                    out[-1][1].extend(u for u in urls if u not in out[-1][1])
                continue
            if urls:
                out.append((claim, list(dict.fromkeys(urls))))
            elif numbers(claim):
                unlinked += 1
    return out, unlinked


def from_ledger(text):
    rows = list(csv.DictReader(io.StringIO(text)))
    names = {(k or "").strip().lower(): k for k in (rows[0] if rows else {})}
    if "claim" not in names or "source" not in names:
        die("the CSV needs the columns claim and source" + (f". It has: {', '.join(names)}" if names else ""))
    out = [((r[names["claim"]] or "").strip(), [clean(u) for u in URL.findall(r[names["source"]] or "")]) for r in rows]
    return [(c, u) for c, u in out if c and u], sum(1 for c, u in out if c and not u)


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


def to_text(raw):
    raw = without_blocks(raw, "script|style|noscript|svg|template")
    raw = replace_tags(r"(?i)</?(p|div|li|h\d|tr|br|section|article|table|dt|dd|pre)\b[^>]*>", "\n", raw)
    return html.unescape(replace_tags(r"<[^>]+>", " ", raw))


def is_public(url):
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        return False
    try:
        found = {i[4][0] for i in socket.getaddrinfo(parts.hostname, parts.port or (443 if parts.scheme == "https" else 80))}
    except (OSError, UnicodeError, ValueError):
        return False
    return bool(found) and all(ipaddress.ip_address(a.split("%")[0]).is_global for a in found)


class PublicOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not is_public(newurl):
            raise urllib.error.URLError("redirect to an address that is not public")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, timeout):
    """(text, problem)"""
    if not is_public(url):
        return "", "no public address behind this link"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "research-page-check/1.0", "Accept": "text/html,text/plain,*/*;q=0.1"})
        with urllib.request.build_opener(PublicOnly).open(req, timeout=timeout) as r:
            kind, raw = r.headers.get_content_type(), r.read(MAX_BYTES)
            charset = r.headers.get_content_charset() or "utf-8"
    except urllib.error.HTTPError as exc:
        return "", f"the page answers {exc.code}" + (" (gone)" if exc.code in (404, 410) else " (open it yourself)")
    except (OSError, ValueError, http.client.HTTPException) as exc:
        return "", f"no answer ({type(exc).__name__})"
    if kind == "application/pdf" or raw[:5] == b"%PDF-":
        return "", "a PDF: open it yourself"
    try:
        text = raw.decode(charset, "replace")
    except (LookupError, UnicodeError):
        text = raw.decode("utf-8", "replace")
    text = to_text(text) if "<" in text[:2000] else text
    return (text, "") if len(text.split()) >= 60 else ("", f"only {len(text.split())} words without a browser: open it yourself")


def saved(folder):
    out = {}
    root = Path(folder)
    if not root.is_dir():
        die(f"--pages: {folder} is not a folder")
    for p in sorted(root.iterdir()):
        if p.is_file() and not p.name.startswith("."):
            head, _, body = p.read_text(encoding="utf-8-sig", errors="replace").partition("\n")
            m = URL.search(head)
            if m:
                out[key(clean(m.group(0)))] = to_text(body) if "<" in body[:2000] else body
    if not out:
        die(f"--pages: no file in {folder} starts with an address. Nothing was checked.")
    return out


def key(url):
    p = urlsplit(url)
    return (p.hostname or "").removeprefix("www.") + p.path.rstrip("/") + ("?" + p.query if p.query else "")


def excerpt(text, marks, size=300):
    """At most `size` characters, cut around the first mark when there is one."""
    if len(text) <= size:
        return text
    at = min([text.find(m) for m in marks if m in text] or [0])
    start = max(0, min(at - size // 2, len(text) - size))
    return ("..." if start else "") + text[start:start + size].strip() + ("..." if start + size < len(text) else "")


def limits(claim, passage, after):
    """What the page says smaller or the other way round than the claim, in words. Empty when nothing was found."""
    claim, near = plain(claim), passage + " " + after
    page_only = [m[0] for rx in SMALLER if (m := rx.search(near)) and not rx.search(claim)]
    claim_only = [m[0] for rx in LARGER if (m := rx.search(claim)) and not rx.search(near)]

    plans = lambda text: {w.lower(): w for m in PLAN.finditer(text) if (w := m[1] or m[2]).lower() not in NO_PLAN}
    here, there = plans(claim), plans(passage)
    page_only += [w for k, w in there.items() if not re.search(rf"\b{re.escape(k)}\b", claim, re.I)]
    claim_only += [w for k, w in here.items() if not re.search(rf"\b{re.escape(k)}\b", passage, re.I) and w not in claim_only]
    for pair in TURNED:
        for one, other in (pair, pair[::-1]):
            mine, theirs = one.search(claim), other.search(passage)
            if mine and theirs and not one.search(passage) and not other.search(claim):
                page_only.append(theirs[0])
    say = lambda words: ", ".join(f'"{w.strip()}"' for w in dict.fromkeys(words))
    return "; ".join(x for x in ((f"the page says {say(page_only)}, the claim does not" if page_only else ""),
                                 (f"the claim says {say(claim_only)}, the page does not say it here" if claim_only else "")) if x)


def judge(claim, page):
    """(result, passage, detail)"""
    lines = [plain(x) for x in re.split(r"\n+|(?<=[.!?])\s+", page)]
    lines = [x for x in lines if x]
    whole = plain(page)
    quotes = [q for q in re.findall(r'"([^"]{12,})"', plain(claim))]
    lost = [q for q in quotes if q.casefold().rstrip(".,") not in whole.casefold()]
    want, words = numbers(claim), stems(claim)
    best, score = "", (-1, 0)
    width = 3
    page_words = [stems(x) for x in lines]
    page_numbers = [numbers(x) for x in lines]
    where = 0
    for i in range(len(lines)):
        for w in range(1, width + 1):
            got = set().union(*page_words[i:i + w])
            nums = set().union(*page_numbers[i:i + w])
            s = (2 * len(words & got) + 2 * len(set(want) & nums), -w)
            if s > score:
                best, score, where = " ".join(lines[i:i + w]), s, (i, w)
    near_words = set().union(*page_words[where[0]:where[0] + where[1]]) if lines else set()
    near_numbers = {k: v for d in page_numbers[where[0]:where[0] + where[1]] for k, v in d.items()} if lines else {}
    share = len(words & near_words) / len(words) if words else 1.0
    everywhere = set().union(*page_numbers) if lines else set()
    after = lines[where[0] + where[1]] if lines and where[0] + where[1] < len(lines) else ""
    passage = excerpt(best, [near_numbers[n] for n in want if n in near_numbers]) + (" > " + excerpt(after, [], 160) if after else "")
    if lost:
        return "NOT THERE", passage, f"the quote is not on the page: \"{lost[0][:80]}\""
    missing = [want[n] for n in want if n not in everywhere]
    if missing:
        others = [v for k, v in near_numbers.items() if k not in want]
        if share >= 0.4 and others:
            return "OTHER NUMBER", passage, f"claim: {', '.join(missing)}. Passage: {', '.join(others[:4])}"
        return "NOT THERE", passage if share >= 0.4 else "", f"{', '.join(missing)} is nowhere on the page"
    if share < 0.4:
        return "NOT THERE", passage, f"the page has {len(words & near_words)} of {len(words)} words of the claim in one place"
    apart = [want[n] for n in want if n not in near_numbers]
    if apart:
        return "FAR APART", passage, f"{', '.join(apart)} stands elsewhere on the page"
    less = limits(claim, best, after)
    return ("LIMIT", passage, less) if less else ("THERE", passage, "")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("report")
    how = ap.add_mutually_exclusive_group(required=True)
    how.add_argument("--live", action="store_true")
    how.add_argument("--pages")
    ap.add_argument("--out")
    ap.add_argument("--timeout", type=float, default=15.0)
    args = ap.parse_args(argv)
    try:
        text = Path(args.report).read_text(encoding="utf-8-sig")
    except (OSError, UnicodeDecodeError) as exc:
        die(f"cannot read {args.report} ({type(exc).__name__})")
    claims, unlinked = from_ledger(text) if args.report.lower().endswith(".csv") else from_report(text)
    if not claims:
        die("no claim with a link found. Nothing was checked." + (f" {unlinked} sentence(s) with a number have no link." if unlinked else ""))
    if args.out and Path(args.out).exists():
        die(f"{args.out} is already there. Choose another name.")
    store, pages = saved(args.pages) if args.pages else {}, {}
    results = []
    for claim, urls in claims:
        tries = []
        for url in urls:
            if url not in pages:
                pages[url] = (store[key(url)], "") if key(url) in store else fetch(url, args.timeout) if args.live else ("", "not among the saved pages")
            page, problem = pages[url]
            tries.append((*(("NOT READ", "", problem) if problem else judge(claim, page)), url))
        results.append((claim, *max(tries, key=lambda t: ORDER.index(t[0]) if t[0] != "NOT READ" else -1)))
    for name in ORDER:
        for claim, result, passage, detail, url in results:
            if result == name:
                print(f"{name}\n  claim  {plain(claim)}\n" + (f"  page   {passage}\n" if passage else "") + (f"  why    {plain(detail)}\n" if detail else "") + f"  {plain(url)}\n")
    if args.out:
        with open(args.out, "x", newline="", encoding="utf-8") as fh:
            w = csv.writer(fh)
            w.writerow(["id", "claim", "source", "status", "checked_on", "evidence", "used_as_evidence", "note"])
            for i, (claim, result, passage, detail, url) in enumerate(results, 1):
                w.writerow([f"C{i:02d}", *[("'" + x if x[:1] in "=+-@" else x) for x in (claim, url)], "", "", passage and "'" + passage if passage[:1] in "=+-@" else passage, "", result + (": " + detail if detail else "")])
    count = {n: sum(1 for r in results if r[1] == n) for n in ORDER}
    print(f"{len(results)} claims, {len(pages)} pages: " + ", ".join(f"{v} {k.lower()}" for k, v in count.items() if v)
          + f". {unlinked} sentence(s) with a number but no link were not checked." + " THERE is not verified: read the passage.")
    return 0 if count["THERE"] == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
