#!/usr/bin/env python3
# Collects the user's own pull requests updated since a date into Markdown files for the readers:
# each PR's commits (where a squash-merging repo keeps its fix commits), reviews, comments, and
# inline review comments. Files split at PR boundaries near --max-kb, one reader batch each.
# Usage: prs.py --since YYYY-MM-DD --out DIR [--author LOGIN] [--max-kb 60]   (run inside the repository)
# --author defaults to @me, the account gh is signed in as.
# Prints each file written, then the counts: PRs, reviews, comments, inline comments.
import argparse, json, os, re, subprocess, sys

CLIP = 3000


def gh(*args):
    out = subprocess.run(["gh", *args], capture_output=True, text=True)
    if out.returncode:
        sys.exit(f"gh {' '.join(args[:2])} failed: {out.stderr.strip()}")
    return json.loads(out.stdout or "null")


def text(body):
    body = re.sub(r"<!--.*?-->", "", body or "", flags=re.S).strip()
    return body if len(body) <= CLIP else body[:CLIP] + " […]"


def login(who):
    return (who or {}).get("login") or "ghost"


def section(pr, inline):
    lines = [f"## PR #{pr['number']} [{pr['state']}] {pr['title']}", pr["url"], "", "commits:"]
    lines += [f"- {c['oid'][:7]} {c['messageHeadline']}" for c in pr.get("commits") or []]
    for r in pr.get("reviews") or []:
        if text(r["body"]):
            lines += ["", f"REVIEW {login(r.get('author'))} {r['state']} {(r.get('submittedAt') or '')[:10]}:", text(r["body"])]
    for c in pr.get("comments") or []:
        lines += ["", f"COMMENT {login(c.get('author'))} {c['createdAt'][:10]}:", text(c["body"])]
    for c in inline:
        lines += ["", f"INLINE {login(c.get('user'))} {c['path']}:{c.get('line') or c.get('original_line')} {c['created_at'][:10]}:", text(c["body"])]
    return "\n".join(lines) + "\n\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--since", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--author", default="@me")
    ap.add_argument("--max-kb", type=int, default=60)
    a = ap.parse_args()
    repo = gh("repo", "view", "--json", "nameWithOwner")["nameWithOwner"]
    prs = gh("pr", "list", "--state", "all", "--limit", "500", "--search", f"author:{a.author} updated:>={a.since}",
             "--json", "number,title,state,url,reviews,comments")
    os.makedirs(a.out, exist_ok=True)
    files, chunk, inline_total = [], "", 0
    for pr in sorted(prs, key=lambda p: p["number"]):
        pr["commits"] = gh("pr", "view", str(pr["number"]), "--json", "commits")["commits"]
        pages = gh("api", "--paginate", "--slurp", f"repos/{repo}/pulls/{pr['number']}/comments")
        inline = [c for page in pages for c in page]
        inline_total += len(inline)
        part = section(pr, inline)
        if chunk and len(chunk) + len(part) > a.max_kb * 1024:
            files.append(chunk)
            chunk = ""
        chunk += part
    if chunk:
        files.append(chunk)
    for i, chunk in enumerate(files, 1):
        path = os.path.join(a.out, f"prs-{i}.md")
        with open(path, "w") as f:
            f.write(chunk)
        print(path)
    print(f"{len(prs)} PRs, {sum(len(p.get('reviews') or []) for p in prs)} reviews, "
          f"{sum(len(p.get('comments') or []) for p in prs)} comments, {inline_total} inline comments")


if __name__ == "__main__":
    main()
