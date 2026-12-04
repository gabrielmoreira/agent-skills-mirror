"""Find and download the demo media of a public blog post (GIFs, MP4s, WebP/PNG screenshots) into media/raw,
and the YouTube thumbnails listed in media/manifest.json.

    python harvest.py --list  https://devblogs.microsoft.com/foundry/<post>/     # show candidates (size, alt text)
    python harvest.py --get   https://.../<post>/ 3 5 7                          # download candidates 3, 5 and 7
    python harvest.py --youtube                                                  # thumbnails for the manifest's "youtube" ids

Only public pages; keep the post URL as the source of the slide (sources.json). Product GIFs are usually the best
"captures": they show the real UI. Prefer the full-resolution file (strip -WxH suffixes, prefer data-src/srcset largest).
"""
import json, pathlib, re, sys, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "media" / "raw"
RAW.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (deck media harvest)"}
EXT = (".gif", ".mp4", ".webm", ".webp", ".png", ".jpg", ".jpeg")


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def candidates(page_url):
    html = fetch(page_url).decode("utf-8", "replace")
    found = []
    for m in re.finditer(r'<(img|source|video)\b[^>]*>', html, re.I):
        tag = m.group(0)
        alt = (re.search(r'\balt="([^"]*)"', tag) or [None, ""])[1]
        urls = re.findall(r'(?:data-src|src|data-lazy-src|poster)="([^"]+)"', tag)
        for s in re.findall(r'srcset="([^"]+)"', tag):
            urls += [u.strip().split(" ")[0] for u in s.split(",")]
        for u in urls:
            u = urllib.parse.urljoin(page_url, u.replace("&amp;", "&"))
            path = urllib.parse.urlparse(u).path.lower()
            if path.endswith(EXT) and not re.search(r"(avatar|logo|icon|emoji|gravatar|\d+x\d+\.(png|jpg|webp)$)", path):
                full = re.sub(r"-\d+x\d+(\.\w+)$", r"\1", u)  # WordPress size suffix -> original
                if full not in [f[0] for f in found]:
                    found.append((full, alt))
    return found


def main():
    if "--youtube" in sys.argv:
        m = json.loads((HERE / "media" / "manifest.json").read_text(encoding="utf-8"))
        for k, vid in m.get("youtube", {}).items():
            if k.startswith("_"):
                continue
            for q in ("maxresdefault", "hqdefault"):
                try:
                    (RAW / f"yt_{vid}.jpg").write_bytes(fetch(f"https://i.ytimg.com/vi/{vid}/{q}.jpg"))
                    print("thumbnail", k, vid, q)
                    break
                except Exception:
                    continue
        return
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    url = sys.argv[2]
    c = candidates(url)
    if sys.argv[1] == "--list":
        for i, (u, alt) in enumerate(c, 1):
            print(f"{i:3}  {u}\n     alt: {alt[:100]}")
    else:
        for n in map(int, sys.argv[3:]):
            u, _ = c[n - 1]
            name = urllib.parse.unquote(pathlib.Path(urllib.parse.urlparse(u).path).name)
            (RAW / name).write_bytes(fetch(u))
            print("saved", name, "<-", u)


main()
