"""Audit a new VAS article after the normal site build. No network or writes."""
import argparse
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "tests"))
from test_blog_pages import GuideHTML, PRIMARY, _image_dimensions

VAS = "https://github.com/huytran1120/vie-agentic-skills"
SITE = ROOT / "_site"


def require(ok, message):
    if not ok:
        raise ValueError(message)


class Article(GuideHTML):
    def __init__(self, source):
        self.body_links = []
        super().__init__(source)

    def handle_starttag(self, tag, attrs):
        if tag == "a" and self._in_prose():
            self.body_links.append(dict(attrs))
        if tag == "table":
            require(any("guide-table-wrap" in c for c in self.class_stack),
                    "Unwrapped table")
        super().handle_starttag(tag, attrs)


def check_preview(doc, lang, url):
    """Shared checks for new articles and archived pages with older cover formats."""
    require([a.get("lang") for t, a in doc.nodes if t == "html"] == [lang], f"{lang} html lang")
    ids = {a["id"] for _, a in doc.nodes if a.get("id")}
    for tag, attrs in doc.nodes:
        if tag != "a":
            continue
        dest = urlsplit(urljoin(url, (attrs.get("href") or "").strip()))
        if dest.fragment and dest._replace(fragment="", query="").geturl() == url:
            require(unquote(dest.fragment) in ids, f"{lang} missing anchor #{dest.fragment}")

    require(doc.prose_covers and doc.prose_covers[0]["images"], f"{lang} missing cover")
    img = doc.prose_covers[0]["images"][0][0]
    require((img.get("alt") or "").strip(), f"{lang} cover alt")
    expected = {"og:type": "article", "og:title": "".join(doc.title).strip(),
                "og:description": doc.metadata.get("description", "").strip(),
                "og:url": url, "og:image": urlsplit(urljoin(url, img["src"]))._replace(query="").geturl()}
    for key, value in expected.items():
        values = [a.get("content") for t, a in doc.nodes
                  if t == "meta" and a.get("property") == key]
        require(value and values == [value], f"{lang} invalid or missing {key}")


def check_links(doc, url, repo):
    external = 0
    targets = set()
    for tag, attrs in doc.nodes:
        if tag != "a" or "href" not in attrs:
            continue
        raw = attrs["href"].strip()
        require("\\" not in raw, raw)
        dest = urljoin(url, raw)
        if dest.startswith(PRIMARY) or dest == VAS:
            continue
        external += 1
        require(repo and dest == repo and external == 1, f"Unexpected external link {dest}")
        require({"noopener", "noreferrer"} <= set(attrs.get("rel", "").split()), dest)

    for attrs in doc.body_links:
        dest = urljoin(url, attrs.get("href", ""))
        if not dest.startswith(PRIMARY):
            continue
        if "data-catalog-skill" in attrs:
            targets.add(("skill", attrs["data-catalog-skill"]))
        path = urlsplit(dest).path
        if re.match(r"^/(en/)?(blog|skill|packs|hub)/", path) and path != urlsplit(url).path:
            target = SITE / path.lstrip("/")
            require((target / "index.html").is_file(), f"Missing route {path}")
            targets.add(("route", path))
    require(len(targets) >= 3, f"Too few distinct VAS links in article {url}")


def check_cover(file):
    require(file.stat().st_size < 300000, f"Oversize cover {file}")
    require(file.read_bytes().startswith(b"\xff\xd8") and _image_dimensions(file) == (1200, 675),
            f"Expected JPEG 1200x675 at {file}")


def audit(slug, repo):
    require(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug), "Invalid slug")
    if repo:
        require(re.fullmatch(r"https://github.com/[\w.-]+/[\w.-]+", repo), "Use canonical repo URL")
    cover = f"assets/blog/{slug}.jpg"
    check_cover(ROOT / "docs" / cover)
    check_cover(SITE / cover)
    urls = {lang: PRIMARY + prefix + f"blog/{slug}/" for lang, prefix in (("vi", ""), ("en", "en/"))}
    sitemap = ET.parse(SITE / "sitemap.xml")
    for lang, url in urls.items():
        doc = Article((SITE / urlsplit(url).path.lstrip("/") / "index.html").read_text())
        check_preview(doc, lang, url)
        require(0 < len("".join(doc.title).strip()) <= 60, f"{lang} title")
        require(120 <= len(doc.metadata["description"].strip()) <= 155, f"{lang} description")
        require(any(t == "nav" and "guide-toc" in a.get("class", "").split()
                    for t, a in doc.nodes), f"{lang} TOC")
        links = [a for t, a in doc.nodes if t == "link"]
        require([a["href"] for a in links if a.get("rel") == "canonical"] == [url], url)
        for key, href in urls.items():
            require(any(a.get("hreflang") == key and a["href"] == href for a in links), href)
        schema, = (item for item in doc.structured if item.get("@type") == "BlogPosting")
        require(schema["url"] == doc.metadata["og:url"] == url, f"{lang} schema URL")
        require(schema["image"] == doc.metadata["og:image"] == doc.metadata["twitter:image"]
                == PRIMARY + cover, f"{lang} image metadata")
        img = doc.prose_covers[0]["images"][0][0]
        require(urlsplit(urljoin(url, img["src"])).path == "/" + cover and
                all(img.get(k) == v for k, v in dict(width="1200", height="675", loading="eager",
                    decoding="async", fetchpriority="high").items()), f"{lang} cover markup")
        check_links(doc, url, repo)
        feed = ET.parse(SITE / ("en" if lang == "en" else "") / "feed.xml")
        require(url in [n.text for n in feed.findall(".//item/link")], f"Missing feed item {url}")
        require(url in [n.text for n in sitemap.findall(".//{*}loc")], f"Missing sitemap URL {url}")
        print("OK", url)
    print("Cover bytes", (SITE / cover).stat().st_size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug")
    parser.add_argument("--repo", help="Allow one official GitHub link per language")
    args = parser.parse_args()
    try:
        audit(args.slug, args.repo)
    except (ValueError, OSError, KeyError, IndexError) as exc:
        parser.error(str(exc))
