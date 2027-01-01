#!/usr/bin/env python3
"""Before the new site goes live: what would visitors, Google and your inbox lose? Compares it with the site that is live now.

  python3 live_diff.py --live https://your-site.example --new http://localhost:3000
  python3 live_diff.py --live https://your-site.example --new dist/           a folder with the built pages works too
  python3 live_diff.py --live ... --new ... --pages pages.txt                 your own list, one path per line
  python3 live_diff.py --live ... --new ... --accept accepted.txt             differences you wanted, one line each as printed

The pages come from the sitemap of the live site, or from its links when there is none. STOP is something you would lose. LOOK is
a change that you may have wanted. It sends plain GET requests to the two sites you name and changes nothing. A redirect to another
host is named and not followed.
What it does not see: text that a browser builds with scripts (it warns when a page is nearly empty) and pages that nobody links and
that are not in the sitemap. It does not judge the looks and cannot tell if a form really arrives.
Exit codes: 0 no STOP, 1 at least one STOP, 2 nothing was compared. Standard library only.
"""
import argparse
import collections
import html.parser
import json
import pathlib
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

LEGAL = re.compile(r"privacy|terms|legal|imprint|impressum|datenschutz|agb|dpa|cookie|refund|return|widerruf|mentions|confidentialite|privacidad|aviso", re.I)
MONEY = re.compile(r"(?:US\$|[$€£₹]|\b(?:USD|EUR|GBP|INR|CHF|Rs\.?))\s?\d[\d.,’]{0,20}\d|(?:US\$|[$€£₹]|\b(?:USD|EUR|GBP|INR|CHF|Rs\.?))\s?\d|(?<!\d[.,])\b\d[\d.,]{0,20}\s?(?:€|£|EUR\b|USD\b|CHF\b|GBP\b)")
TRACKER = re.compile(r"\b(?:G-[A-Z0-9]{8,12}|GTM-[A-Z0-9]{5,9}|AW-\d{8,12}|UA-\d{5,10}-\d+)\b|fbq\(\s*['\"]init['\"]\s*,\s*['\"](\d+)|clarity\.ms/tag/(\w+)|"
                     r"\b(plausible\.io|usefathom\.com|umami|hotjar\.com|posthog\.com|cloudflareinsights\.com|simpleanalytics)", re.I)
PREVIEW = re.compile(r"https?://(?:localhost|127\.0\.0\.1|0\.0\.0\.0|[\w.-]+\.(?:vercel\.app|netlify\.app|pages\.dev|onrender\.com|ngrok[\w.-]*|webflow\.io|framer\.website)|(?:staging|preview|dev|test)\.[\w.-]+)[^\s\"'<>)]*", re.I)
DRAFT = re.compile(r"lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|\[(?:your|insert|placeholder)[^\]]{0,200}\]|\{\{[^}]{0,200}\}\}", re.I)
SKIP = re.compile(r"\.(?:pdf|zip|png|jpe?g|gif|svg|webp|avif|ico|css|js|mjs|xml|txt|json|mp4|webm|woff2?)$", re.I)
BLOCK = {"p", "li", "h1", "h2", "h3", "h4", "h5", "h6", "div", "section", "tr", "td", "th", "br", "dt", "dd", "blockquote", "article", "header", "footer", "nav", "main", "ul", "ol", "table", "form", "label", "button"}


class Stop(Exception):
    pass


class Away(Exception):
    """A redirect to another host."""


def split(url):
    """The parts of an address. A broken one, such as http://[x, has none."""
    try:
        return urllib.parse.urlsplit(url)
    except ValueError:
        return urllib.parse.urlsplit("")


def plain(text):
    """Words of a page on one line, without codes for the terminal and invisible characters."""
    return "".join(c for c in re.sub(r"\s+", " ", text) if unicodedata.category(c) not in ("Cc", "Cf")).strip()


class SameHost(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        a, b = split(req.full_url), split(newurl)
        if b.scheme not in ("http", "https") or b.netloc.lower().removeprefix("www.") != a.netloc.lower().removeprefix("www."):
            raise Away(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPENER = urllib.request.build_opener(SameHost)


class Page(html.parser.HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.meta, self.links, self.forms, self.mail, self.h1, self.data, self.bad_data = {}, [], [], 0, [], set(), 0
        self.out, self.hide, self.where, self.source = [], 0, "", source
        self.feed(source)
        self.close()
        lines = [re.sub(r"\s+", " ", x).strip() for x in "".join(self.out).split("\n")]
        self.lines = [x for x in lines if x]
        self.text = " ".join(self.lines)

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        if tag in BLOCK:
            self.out.append("\n")
        if tag == "script" and "ld+json" in a.get("type", ""):
            self.where, self.buf = "data", ""
        elif tag in ("script", "style", "noscript", "template", "svg"):
            self.hide += 1
        elif tag == "title" and "title" not in self.meta:
            self.where, self.buf = "title", ""
        elif tag == "h1":
            self.h1.append("")
            self.where = "h1"
        elif tag == "meta":
            name = (a.get("name") or a.get("property") or "").lower()
            if name in ("description", "robots", "googlebot", "og:image"):
                self.meta["robots" if name == "googlebot" else name] = a.get("content", "").strip()
        elif tag == "link" and "canonical" in a.get("rel", "").lower():
            self.meta["canonical"] = a.get("href", "")
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
            self.mail += a["href"].lower().startswith(("mailto:", "tel:"))
        elif tag == "form":
            self.forms.append([a.get("action", ""), []])
        elif tag in ("input", "select", "textarea") and self.forms and a.get("type") not in ("hidden", "submit", "button"):
            self.forms[-1][1].append(a.get("name") or a.get("id") or tag)

    def handle_endtag(self, tag):
        if tag in BLOCK:
            self.out.append("\n")
        if tag == "script" and self.where == "data":
            try:
                self.types(json.loads(self.buf))
            except (ValueError, RecursionError):
                self.bad_data += 1
            self.where = ""
        elif tag in ("script", "style", "noscript", "template", "svg"):
            self.hide = max(0, self.hide - 1)
        elif tag == "title" and self.where == "title":
            self.meta["title"], self.where = re.sub(r"\s+", " ", self.buf).strip(), ""
        elif tag == "h1" and self.where == "h1":
            self.where = ""

    def types(self, x):
        for y in x if isinstance(x, list) else [x]:
            if isinstance(y, dict):
                t = y.get("@type")
                self.data |= {n for n in (t if isinstance(t, list) else [t]) if n and isinstance(n, str)}
                self.types(y.get("@graph", []))

    def handle_data(self, data):
        if self.where in ("data", "title"):
            self.buf += data
        elif not self.hide:
            self.out.append(re.sub(r"\s+", " ", data))
            if self.where == "h1":
                self.h1[-1] += data


class Site:
    """A site behind an address, or a folder with built pages."""

    def __init__(self, base, timeout=20):
        self.folder = None if re.match(r"https?://", base, re.I) else pathlib.Path(base)
        self.timeout = timeout
        if self.folder and not self.folder.is_dir():
            raise Stop("%s is not a web address and not a folder" % base)
        self.base = "" if self.folder else base.rstrip("/")
        self.host = "" if self.folder else split(base).netloc.lower().removeprefix("www.")
        if not self.folder and not self.host:
            raise Stop("%s is not a web address" % base)

    def get(self, path):
        """(status, text, robots header, address where it ended). Status 0: no answer. Another host: no text, only its address."""
        if self.folder:
            name = urllib.parse.unquote(urllib.parse.urlsplit(path).path).strip("/")
            for f in ([name] if name else []) + [name + ".html", name + "/index.html"] if name else ["index.html"]:
                p = (self.folder / f).resolve()
                if p.is_file() and self.folder.resolve() in p.parents:
                    return 200, p.read_text(encoding="utf-8", errors="replace"), "", path
            return 404, "", "", path
        try:
            req = urllib.request.Request(self.base + path, headers={"User-Agent": "live-diff/1.0", "Accept": "text/html,*/*"})
            with OPENER.open(req, timeout=self.timeout) as r:
                return r.status, r.read(5_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace"), r.headers.get("X-Robots-Tag", ""), r.geturl()
        except urllib.error.HTTPError as e:
            return e.code, "", "", path
        except Away as e:
            return 200, "", "", str(e)
        except (OSError, ValueError, LookupError):
            return 0, "", "", path

    def path_of(self, link, at="/"):
        try:
            u = urllib.parse.urlsplit(urllib.parse.urljoin("https://" + (self.host or "x") + at, link))
        except ValueError:
            return None
        if u.scheme not in ("http", "https") or u.netloc.lower().removeprefix("www.") != (self.host or "x") or SKIP.search(u.path):
            return None
        return u.path or "/"

    def pages(self, limit):
        """(paths, where they come from)"""
        if self.folder:
            found = sorted("/" + str(p.relative_to(self.folder)).replace("\\", "/") for p in self.folder.rglob("*.html"))
            return [re.sub(r"(^|/)index\.html$", r"\1", p).removesuffix(".html") or "/" for p in found], "the folder"
        todo, found, looked = ["/sitemap.xml", "/sitemap_index.xml"], [], set()
        while todo and len(looked) < 30:
            one = todo.pop(0)
            if one in looked:
                continue
            looked.add(one)
            status, text, _, _ = self.get(one)
            for loc in re.findall(r"<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+)", text) if status == 200 else []:
                loc = loc.strip().replace("&amp;", "&")
                u = split(loc)
                if u.path.endswith(".xml"):
                    todo.append(u.path)
                elif self.path_of(loc):
                    found.append(self.path_of(loc))
        if found:
            return list(dict.fromkeys(["/"] + found)), "the live sitemap"
        found, seen, i = ["/"], {"/"}, 0
        while i < len(found) and i < limit:
            status, text, _, _ = self.get(found[i])
            for link in Page(text).links if status == 200 else []:
                p = self.path_of(link, found[i])
                if p and p not in seen:
                    seen.add(p)
                    found.append(p)
            i += 1
        return found, "links on the live site, there is no sitemap"


def money(text):
    return collections.Counter(re.sub(r"\s", "", m) for m in MONEY.findall(text))


def trackers(source):
    return {next((g for g in m.groups() if g), m.group(0)) for m in TRACKER.finditer(source)}


def few(items, n=4):
    items = list(items)
    return ", ".join(items[:n]) + (" and %d more" % (len(items) - n) if len(items) > n else "")


def compare(path, old, new, old_robots="", new_robots="", preview_ok=()):
    """[(STOP or LOOK, what)] for one page that is there on both sides."""
    out = []
    stop, look = (lambda s: out.append(("STOP", s))), (lambda s: out.append(("LOOK", s)))
    hidden = lambda p, h: "noindex" in (p.meta.get("robots", "") + " " + h).lower() or p.meta.get("robots", "").lower() == "none"
    if hidden(new, new_robots) and not hidden(old, old_robots):
        stop("noindex is on: Google takes this page out")
    a, b = money(old.text), money(new.text)
    if a != b:
        gone, came = list((a - b).elements()), list((b - a).elements())
        (stop if set(gone) - set(came) or set(came) - set(gone) else look)(
            "prices differ. Only live: %s. Only new: %s" % (few(gone) or "none", few(came) or "none"))
    if LEGAL.search(path) and old.lines != new.lines:
        left, right = collections.Counter(old.lines), collections.Counter(new.lines)
        stop("legal text differs: %d line(s) gone, %d line(s) new" % (sum((left - right).values()), sum((right - left).values()))
             if left != right else "legal text differs: the order of the lines")
    if len(old.text) > 200 and len(new.text) < 60:
        stop("nearly no text in the HTML (%d signs, live %d). Built by scripts in the browser? Then search engines and this check see an empty page" % (len(new.text), len(old.text)))
    elif len(new.text) < 0.5 * len(old.text) and len(old.text) > 400:
        look("half of the text is gone (%d signs, live %d)" % (len(new.text), len(old.text)))
    of, nf = collections.Counter(n for f in old.forms for n in f[1]), collections.Counter(n for f in new.forms for n in f[1])
    if len(new.forms) < len(old.forms):
        stop("%d form(s) gone" % (len(old.forms) - len(new.forms)))
    elif of - nf:
        look("form fields gone: " + few((of - nf).elements()))
    if old.mail and not new.mail:
        stop("the mail or phone link is gone")
    gone = trackers(old.source) - trackers(new.source)
    came = trackers(new.source) - trackers(old.source)
    if gone:
        look("measuring stops: " + few(sorted(gone)))
    if came:
        look("new tracker: %s. Does the cookie text cover it?" % few(sorted(came)))
    prev = {split(m).netloc or m for m in PREVIEW.findall(new.source)} - {split(m).netloc or m for m in PREVIEW.findall(old.source)} - set(preview_ok)
    if prev:
        stop("addresses of a preview or test site are left: " + few(sorted(prev)))
    drafts = {m.group(0)[:30] for m in DRAFT.finditer(new.text)} - {m.group(0)[:30] for m in DRAFT.finditer(old.text)}
    if drafts:
        stop("draft text is left: " + few(sorted(drafts)))
    for key, name in (("title", "title"), ("description", "description"), ("canonical", "canonical"), ("og:image", "share picture")):
        x, y = old.meta.get(key, ""), new.meta.get(key, "")
        if x and not y:
            (stop if key == "title" else look)("the %s is gone" % name)
        elif key == "title" and x != y:
            look('title: "%s" was "%s"' % (y[:70], x[:70]))
        elif key == "description" and x != y and x:
            look("the description is another one")
        elif key == "canonical" and x and split(x)._replace(scheme="", fragment="").geturl().rstrip("/") != split(y)._replace(scheme="", fragment="").geturl().rstrip("/"):
            stop("the canonical points to %s, live to %s" % (y[:80], x[:80]))
    if old.h1 and not new.h1:
        look("the main heading (h1) is gone")
    if new.bad_data > old.bad_data:
        stop("structured data that nobody can read (broken JSON)")
    if old.data - new.data:
        look("structured data gone: " + few(sorted(old.data - new.data)))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--live", required=True)
    ap.add_argument("--new", required=True)
    ap.add_argument("--pages")
    ap.add_argument("--accept")
    ap.add_argument("--limit", type=int, default=200, help="most pages to compare (default 200)")
    a = ap.parse_args(argv)
    try:
        live, new = Site(a.live), Site(a.new)
        if a.pages:
            paths = [x.strip() for x in pathlib.Path(a.pages).read_text(encoding="utf-8-sig").splitlines() if x.strip() and not x.startswith("#")]
            paths = [live.path_of(p) or p for p in paths]
            if not paths or any(not p.startswith("/") for p in paths):
                raise Stop("%s needs one path per line, such as /pricing" % a.pages)
            source = a.pages
        else:
            paths, source = live.pages(a.limit)
        accepted = set()
        if a.accept:
            accepted = {plain(x) for x in pathlib.Path(a.accept).read_text(encoding="utf-8-sig").splitlines() if x.strip()}
        for site, name in ((live, "live"), (new, "new")):
            status, _, _, end = site.get("/")
            if status != 200 and site is live and not a.pages:
                raise Stop("the live site does not answer at /")
            if status == 0 and site is new:
                raise Stop("the new site does not answer: %s. Is it running?" % a.new)
            if status == 200 and split(end).netloc and site.path_of(end) is None and not a.pages:
                raise Stop("the %s site leads to %s. Give that address if it is the right one" % (name, end[:200]))
        cut, paths = max(0, len(paths) - a.limit), paths[:a.limit]
        done, stops, looks, waived, unread = 0, 0, 0, 0, []
        same_host = {urllib.parse.urlsplit(live.base).netloc} - {""}
        for path in paths:
            s1, t1, r1, end1 = live.get(path)
            if s1 != 200:
                unread.append("%s (live answers %s)" % (path, s1 or "nothing"))
                continue
            s2, t2, r2, end = new.get(path)
            to, to1 = new.path_of(end) or end, live.path_of(end1) or end1
            if s2 == 200 and to1.rstrip("/") != path.rstrip("/") and to.rstrip("/") == path.rstrip("/"):
                unread.append("%s (live leads to %s)" % (path, to1[:200]))
                continue
            done += 1
            if s2 != 200:
                found = [("STOP", "gone: the new site answers %s. Bring it back or set a redirect%s" % (s2 or "nothing", " (a folder has no redirects: check yours by hand)" if new.folder else ""))]
            elif to.rstrip("/") != path.rstrip("/"):
                found = [("STOP", "sent to the home page. A visitor loses the page and Google may treat it as gone")] if to == "/" else [
                    ("LOOK", "leads to %s now. Not compared" % to[:200])]
            else:
                found = compare(path, Page(t1), Page(t2), r1, r2, same_host)
            for level, what in found:
                line = plain("%s %s: %s" % (level, path, what))
                if line in accepted:
                    waived += 1
                    continue
                print(line)
                stops, looks = stops + (level == "STOP"), looks + (level == "LOOK")
        if not done:
            raise Stop("not one page of the live site could be read" + (": " + few(unread) if unread else ""))
        print("\n%d pages compared, taken from %s. STOP %d, LOOK %d%s." % (done, source, stops, looks, ", accepted %d" % waived if waived else ""))
        if unread:
            print("Not compared: " + plain(few(unread, 8)))
        if cut:
            print("%d more pages are over --limit %d and were not looked at." % (cut, a.limit))
        print("DO NOT PUBLISH YET." if stops else "Nothing is lost on these pages. Send one test through each form before you publish.")
        return 1 if stops else 0
    except OSError as e:
        print("stopped: cannot open %s" % (e.filename or e), file=sys.stderr)
    except Stop as e:
        print("stopped: %s" % plain(str(e)), file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
