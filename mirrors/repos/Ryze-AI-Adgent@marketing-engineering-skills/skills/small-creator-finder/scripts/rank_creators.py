#!/usr/bin/env python3
"""Rank creators by typical views per post. Input: CSV or JSON, one row per post.

Required columns: creator, followers, url, date, views. Used when present: comments, format (short or long; each is ranked on its own).
Without format, YouTube links that contain /shorts/ count as short and other YouTube links as long.
"""
import argparse
import csv
import json
import sys
from collections import defaultdict
from datetime import date, datetime
from statistics import median
from urllib.parse import unquote

ORDER = ["strong", "uneven", "low reach", "not enough posts", "inactive", "outside size"]
REQUIRED = ["creator", "followers", "url", "date", "views"]


def number(value):
    text = str(value if value is not None else "").replace(",", "").strip()
    return float(text) if text else None


def load(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = json.load(f) if path.endswith(".json") else list(csv.DictReader(f))
    missing = [c for c in REQUIRED if not rows or c not in rows[0]]
    if missing:
        sys.exit("Missing columns: " + ", ".join(missing) + ". Ask for them; do not estimate.")
    return rows


def format_of(row):
    if row.get("format"):
        return row["format"].strip().lower()
    if "youtube.com/" in row["url"]:
        return "short" if "/shorts/" in row["url"] else "long"
    return "all"


def rank(rows, as_of, args):
    posts, seen, dropped = defaultdict(list), set(), defaultdict(int)
    for r in rows:
        if r["url"] in seen:
            dropped["duplicate"] += 1
            continue
        seen.add(r["url"])
        views, followers = number(r["views"]), number(r["followers"])
        if views is None or not followers or not r["date"]:
            dropped["no views, followers or date"] += 1
            continue
        age = (as_of - datetime.fromisoformat(str(r["date"])[:10]).date()).days
        posts[(unquote(r["creator"]), format_of(r))].append({"age": age, "views": views, "followers": followers, "comments": number(r.get("comments"))})

    out = []
    for (creator, fmt), all_posts in posts.items():
        window = [p for p in all_posts if args.min_age <= p["age"] <= args.max_age]
        followers = min(all_posts, key=lambda p: p["age"])["followers"]
        v = [p["views"] for p in window]
        typical, total = (median(v) if v else 0), sum(v)
        reach = typical / followers
        steady = sum(x >= typical / 2 for x in v) / len(v) if v else 0
        hit = max(v) / total if total else 0
        known = [p for p in window if p["comments"] is not None and p["views"]]
        comments = 1000 * sum(p["comments"] for p in known) / sum(p["views"] for p in known) if known else None
        if not args.min_followers <= followers <= args.max_followers:
            verdict = "outside size"
        elif not any(p["age"] <= args.max_age for p in all_posts):
            verdict = "inactive"
        elif len(v) < args.min_posts:
            verdict = "not enough posts"
        elif typical < args.min_views:
            verdict = "low reach"
        elif steady >= 0.6 and hit <= 0.5:
            verdict = "strong"
        else:
            verdict = "uneven"
        out.append({
            "creator": creator, "format": fmt, "followers": int(followers), "posts": len(v), "typical_views": round(typical),
            "reach_ratio": round(reach, 2), "steadiness": round(steady, 2), "hit_share": round(hit, 2),
            "comments_per_1000": None if comments is None else round(comments, 1),
            "highest_fair_price": round(typical / 1000 * args.max_cpm), "verdict": verdict,
        })
    out.sort(key=lambda r: (ORDER.index(r["verdict"]), -r["typical_views"], r["creator"], r["format"]))
    return out, dict(dropped)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("file")
    p.add_argument("--as-of", required=True, help="export date, YYYY-MM-DD")
    p.add_argument("--max-cpm", type=float, default=20)
    p.add_argument("--min-followers", type=int, default=1000)
    p.add_argument("--max-followers", type=int, default=50000)
    p.add_argument("--min-posts", type=int, default=8)
    p.add_argument("--min-views", type=int, default=1000)
    p.add_argument("--min-age", type=int, default=7)
    p.add_argument("--max-age", type=int, default=90)
    p.add_argument("--json", action="store_true", help="print every creator, rejected ones included")
    args = p.parse_args()

    rows = load(args.file)
    ranked, dropped = rank(rows, date.fromisoformat(args.as_of), args)
    if args.json:
        print(json.dumps(ranked, ensure_ascii=False, indent=1))
        return
    counts = {v: sum(r["verdict"] == v for r in ranked) for v in ORDER}
    print(f"rows {len(rows)} | creators {len({r['creator'] for r in ranked})} | ranked lines {len(ranked)} | dropped {dropped or 0} | " + " | ".join(f"{k} {n}" for k, n in counts.items()))
    if ranked:
        print("\t".join(ranked[0]))
        for r in ranked:
            if r["verdict"] in ("strong", "uneven"):
                print("\t".join("" if x is None else str(x) for x in r.values()))
        print("largest rejected, by followers:")
        for r in sorted((r for r in ranked if r["verdict"] in ("low reach", "inactive")), key=lambda r: -r["followers"])[:3]:
            print(f'{r["creator"]}\t{r["followers"]} followers\t{r["typical_views"]} typical views\t{r["verdict"]}')


if __name__ == "__main__":
    main()
