#!/usr/bin/env python3
"""
Step 1: Discover top-nav & footer routes and probe light/dark theme support
on any target website via agent-browser.

Usage:
  python3 discover_routes.py --url "https://example.com/" --out "./output/routes.json" --session "site-map"
"""
import argparse
import json
import os
import re
import subprocess
from urllib.parse import urlparse

JS_EXTRACT_SHELL = r"""(() => {
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const headerLinks = [];
  const seenH = new Set();
  for (const a of document.querySelectorAll('header a[href], nav a[href]')) {
    if (a.closest('footer')) continue;
    const href = a.href;
    if (!href || href.startsWith('javascript') || href.startsWith('#')) continue;
    const text = clean(a.innerText || a.textContent);
    const key = href + '|' + text;
    if (!seenH.has(key)) {
      seenH.add(key);
      headerLinks.push({ text, href });
    }
  }
  const footerLinks = [];
  const seenF = new Set();
  for (const a of document.querySelectorAll('footer a[href]')) {
    const href = a.href;
    if (!href || href.startsWith('javascript') || href.startsWith('#')) continue;
    if (!seenF.has(href)) {
      seenF.add(href);
      footerLinks.push({ text: clean(a.innerText || a.textContent), href });
    }
  }
  return JSON.stringify({
    title: document.title,
    url: location.href,
    bg: getComputedStyle(document.body).backgroundColor,
    htmlClass: document.documentElement.className,
    headerLinks,
    footerLinks
  });
})()"""

def ab(session, *args, timeout=35):
    cmd = ["agent-browser", "--session", session, "--auto-connect", *args]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    return res.returncode, res.stdout.strip(), res.stderr.strip()

def parse_json(out):
    v = json.loads(out.strip())
    return json.loads(v) if isinstance(v, str) else v

def slugify(s):
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s.strip().lower()).strip("-")
    return s[:28] or "page"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True, help="Entry URL of the target website")
    ap.add_argument("--out", required=True, help="Output routes.json path")
    ap.add_argument("--session", default="site-map", help="agent-browser session name")
    ap.add_argument("--restore-media", default="dark", choices=["dark", "light"], help="Theme to restore after probing")
    args = ap.parse_args()

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    origin = urlparse(args.url).netloc

    try:
        ab(args.session, "set", "viewport", "1440", "900", "1")
        # Probe light mode
        ab(args.session, "set", "media", "light")
        ab(args.session, "open", args.url, timeout=45)
        ab(args.session, "wait", "--load", "networkidle", timeout=25)
        _, out_l, _ = ab(args.session, "eval", JS_EXTRACT_SHELL, timeout=20)
        light_info = parse_json(out_l)

        # Probe dark mode
        ab(args.session, "set", "media", "dark")
        ab(args.session, "open", args.url, timeout=45)
        ab(args.session, "wait", "--load", "networkidle", timeout=25)
        _, out_d, _ = ab(args.session, "eval", "JSON.stringify({bg:getComputedStyle(document.body).backgroundColor,htmlClass:document.documentElement.className})", timeout=15)
        dark_info = parse_json(out_d)
    finally:
        ab(args.session, "set", "media", args.restore_media)

    dual_theme = (light_info["bg"] != dark_info["bg"]) or (light_info["htmlClass"] != dark_info["htmlClass"])

    # Deduplicate same-origin candidate routes grouped by first path segment
    seen = set()
    root_norm = args.url.rstrip("/")
    seen.add(root_norm)
    pages = [{
        "id": "00-home",
        "section": "Home",
        "label": "Home",
        "subtitle": light_info.get("title", "Entry Page"),
        "url": args.url,
        "source": "entry"
    }]

    groups = {}
    external_links = []
    for src_name, lst in (("header", light_info["headerLinks"]), ("footer", light_info["footerLinks"])):
        for item in lst:
            href = item["href"].split("#")[0].split("?")[0]
            norm = href.rstrip("/")
            u = urlparse(norm)
            if not u.scheme.startswith("http"):
                continue
            if u.netloc != origin:
                external_links.append({"text": item["text"], "url": norm, "host": u.netloc, "source": src_name})
                continue
            if norm in seen:
                continue
            seen.add(norm)
            parts = [p for p in u.path.split("/") if p]
            seg = parts[0] if parts else "home"
            groups.setdefault(seg, []).append({
                "label": (item["text"][:32] or (parts[-1].replace("-", " ").title() if parts else "Page")),
                "subtitle": u.path or "/",
                "url": href,
                "source": src_name
            })

    idx = 1
    for seg, items in groups.items():
        sec_name = seg.replace("-", " ").title()
        for it in items:
            pid = f"{idx:02d}-{slugify(seg)}-{slugify(it['label'])}"
            pages.append({
                "id": pid,
                "section": sec_name,
                "label": it["label"],
                "subtitle": it["subtitle"],
                "url": it["url"],
                "source": it["source"]
            })
            idx += 1

    payload = {
        "siteUrl": args.url,
        "siteOrigin": origin,
        "siteTitle": light_info.get("title", origin),
        "themeProbe": {
            "supportsDualTheme": dual_theme,
            "light": {"bg": light_info["bg"], "htmlClass": light_info["htmlClass"]},
            "dark": dark_info
        },
        "pages": pages,
        "externalShellLinks": external_links
    }
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Discovered {len(pages)} internal routes ({len(groups)} sections) + {len(external_links)} external shell links; dualTheme={dual_theme} -> {args.out}")

if __name__ == "__main__":
    main()
