#!/usr/bin/env python3
"""Lists a repository's worktrees with what cleaning each one up would cost, and removes only safe ones.

Run inside any worktree of the repository. Worktrees come from `git worktree list --porcelain`,
never from paths typed by hand.

  worktrees.py list [--base REF] [--json]
      Free disk, then one row per worktree: size, last activity, merge state against REF
      (default: the remote's default branch; "pr" when a merged pull request's head is HEAD),
      uncommitted changes, ignored files found only there, commits on no remote, pull request
      state (when gh works here), and the advice: keep, ask, remove, or prune.
  worktrees.py remove [--base REF] [--force] PATH...
      Removes each listed worktree with `git worktree remove`, keeping its branch, and prints free
      disk before and after. Refuses the main worktree, the current one, a locked one, and a path
      git doesn't list. Without --force it also refuses one with uncommitted changes, with ignored
      files found only there (git deletes them with the folder), or with commits that are in
      neither REF nor on a remote.
  worktrees.py ignored --from PATH
      Ignored files in the checkout at PATH (such as .env) that the current worktree lacks,
      then ignored folders there (usually rebuilt by setup).

Last activity is the newer of the HEAD commit's time and the worktree's last HEAD move (its
reflog), so reading a worktree doesn't make it look used.
"""
import argparse, json, os, shutil, subprocess, sys, time

RECENT = 24 * 3600  # a worktree whose HEAD moved within a day may be someone's work in progress


def git(*args, cwd=None, check=True):
    # No optional locks: `git status` in a worktree another session is using never takes its index.lock.
    out = subprocess.run(["git", *args], cwd=cwd, stdin=subprocess.DEVNULL, capture_output=True, text=True,
                         env={**os.environ, "GIT_OPTIONAL_LOCKS": "0"})
    if check and out.returncode:
        sys.exit(f"git {args[0]} failed: {out.stderr.strip()}")
    return out.stdout.strip() if out.returncode == 0 else None


def records():
    raw = git("worktree", "list", "--porcelain", "-z")
    trees, current = [], {}
    for line in raw.split("\0"):
        if not line:
            if current:
                trees.append(current)
            current = {}
            continue
        key, _, value = line.partition(" ")
        current[key] = value if value or key not in ("locked", "prunable") else "no reason given"
    if current:
        trees.append(current)
    return trees


def default_base():
    target = git("symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD", check=False)
    if target:
        return target
    for ref in ("origin/main", "origin/master", "main", "master"):
        if git("rev-parse", "-q", "--verify", ref + "^{commit}", check=False):
            return ref
    sys.exit("no default branch found: pass --base REF")


def size_kb(path):
    if shutil.which("du"):
        out = subprocess.run(["du", "-sk", path], capture_output=True, text=True)
        if out.stdout:
            return int(out.stdout.split()[0])
    total = 0
    for root, _, files in os.walk(path):
        for name in files:
            try:
                total += os.lstat(os.path.join(root, name)).st_size
            except OSError:
                pass
    return total // 1024


def last_active(path):
    times = [int(git("log", "-1", "--format=%ct", "HEAD", cwd=path, check=False) or 0)]
    log = git("rev-parse", "--path-format=absolute", "--git-path", "logs/HEAD", cwd=path, check=False)
    try:
        with open(log, encoding="utf-8", errors="replace") as f:
            last = f.read().rstrip("\n").rsplit("\n", 1)[-1]
        times.append(int(last.split("\t", 1)[0].split()[-2]))
    except (OSError, IndexError, ValueError, TypeError):
        pass
    return max(times)


def merge_state(path, base, pr):
    """yes: HEAD is in base. squash: base holds the branch's combined change. pr: a merged pull request's head is HEAD."""
    if git("merge-base", "--is-ancestor", "HEAD", base, cwd=path, check=False) is not None:
        return "yes"
    fork = git("merge-base", "HEAD", base, cwd=path, check=False)
    if fork:
        squashed = git("commit-tree", "HEAD^{tree}", "-p", fork, "-m", "squash probe", cwd=path, check=False)
        if squashed and (git("cherry", base, squashed, cwd=path, check=False) or "").startswith("-"):
            return "squash"
    if pr and pr["state"] == "MERGED" and pr["headRefOid"] == git("rev-parse", "HEAD", cwd=path, check=False):
        return "pr"
    return "no"


def pull_requests():
    """head branch -> its newest pull request, from one gh call; None when gh can't answer here."""
    if not shutil.which("gh"):
        return None
    try:
        out = subprocess.run(["gh", "pr", "list", "--state", "all", "--limit", "500", "--json", "number,state,headRefName,headRefOid"],
                             stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=30)
        rows = json.loads(out.stdout) if out.returncode == 0 else None
    except (subprocess.TimeoutExpired, ValueError):
        rows = None
    if rows is None:
        return None
    prs = {}
    for row in sorted(rows, key=lambda r: r["number"]):  # the newest PR per branch wins
        prs[row["headRefName"]] = row
    return prs


def inspect(record, index, here, base, prs, now, main):
    path = record["worktree"]
    branch = record.get("branch", "").removeprefix("refs/heads/") or None
    row = {"path": path, "branch": branch, "head": (record.get("HEAD") or "")[:8], "main": index == 0,
           "current": os.path.realpath(path) == here, "locked": record.get("locked"), "prunable": record.get("prunable")}
    if row["prunable"] or "bare" in record:
        return {**row, "advice": "prune" if row["prunable"] else "keep",
                "why": f"folder missing ({row['prunable']}): `git worktree prune` drops the record" if row["prunable"] else "bare repository"}
    pr = prs.get(branch) if prs is not None and branch else None
    status = git("status", "--porcelain", cwd=path, check=False)
    row.update(size_kb=size_kb(path), last_active=last_active(path),
               uncommitted=len(status.splitlines()) if status else 0,
               ignored_only_here=[] if index == 0 else only_here(path, main),
               unpushed=int(git("rev-list", "--count", "HEAD", "--not", "--remotes", cwd=path, check=False) or 0),
               merged=merge_state(path, base, pr),
               pr=f"#{pr['number']} {pr['state'].lower()}" if pr else ("none" if prs is not None else "unknown"))
    advice, why = "remove", "clean, and its work is in " + base
    if row["main"]:
        advice, why = "keep", "main worktree"
    elif row["current"]:
        advice, why = "keep", "the worktree this ran from"
    elif row["locked"]:
        advice, why = "keep", f"locked: {row['locked']}"
    elif row["uncommitted"]:
        advice, why = "ask", f"{row['uncommitted']} uncommitted change(s)"
    elif row["ignored_only_here"]:
        advice, why = "ask", f"{len(row['ignored_only_here'])} ignored file(s) found only here, such as {row['ignored_only_here'][0]}"
    elif row["merged"] == "no":
        advice, why = "ask", (f"{row['unpushed']} commit(s) on no remote" if row["unpushed"] else f"commits not in {base}")
    elif pr and pr["state"] == "OPEN":
        advice, why = "ask", f"pull request #{pr['number']} still open"
    elif now - row["last_active"] < RECENT:
        advice, why = "ask", "HEAD moved in the last day"
    return {**row, "advice": advice, "why": why}


def ignored_files(path):
    """Ignored files (not whole ignored folders, which setup rebuilds) in the worktree at path."""
    listed = git("ls-files", "--others", "--ignored", "--exclude-standard", "--directory", cwd=path, check=False) or ""
    return [p for p in listed.splitlines() if not p.endswith("/")]


def only_here(path, main):
    """Ignored files at path with no identical copy in the main worktree: removing path loses them."""
    lost = []
    for rel in ignored_files(path):
        try:
            with open(os.path.join(path, rel), "rb") as mine, open(os.path.join(main, rel), "rb") as theirs:
                if mine.read() == theirs.read():
                    continue
        except OSError:
            pass
        lost.append(rel)
    return lost


def free_disk(path):
    return shutil.disk_usage(path).free


def gb(n):
    return f"{n / 1024 ** 3:.1f} GB"


def survey(base):
    here = os.path.realpath(git("rev-parse", "--show-toplevel"))
    prs, now, trees = pull_requests(), time.time(), records()
    return [inspect(r, i, here, base, prs, now, trees[0]["worktree"]) for i, r in enumerate(trees)]


def ago(seconds):
    for unit, size in (("d", 86400), ("h", 3600), ("m", 60)):
        if seconds >= size:
            return f"{int(seconds // size)}{unit} ago"
    return "just now"


def cmd_list(args):
    base = args.base or default_base()
    rows = survey(base)
    main = rows[0]["path"]
    if args.json:
        print(json.dumps({"base": base, "free_bytes": free_disk(main), "worktrees": rows}, indent=1))
        return
    print(f"Free disk: {gb(free_disk(main))}. Merge state against {base}.\n")
    now = time.time()
    header = ("advice", "path", "branch", "size", "last active", "merged", "uncommitted", "unpushed", "PR", "why")
    table = [header] + [(r["advice"], r["path"], r["branch"] or f"(detached {r['head']})",
                         f"{r['size_kb'] // 1024} MB" if "size_kb" in r else "-",
                         ago(now - r["last_active"]) if "last_active" in r else "-",
                         r.get("merged", "-"), str(r.get("uncommitted", "-")), str(r.get("unpushed", "-")),
                         r.get("pr", "-"), r["why"]) for r in rows]
    widths = [max(len(row[i]) for row in table) for i in range(len(header) - 1)]
    for row in table:
        print("  ".join(cell.ljust(w) for cell, w in zip(row, widths)) + "  " + row[-1])


def cmd_remove(args):
    base = args.base or default_base()
    rows = {os.path.realpath(r["path"]): r for r in survey(base)}
    main = next(r["path"] for r in rows.values() if r["main"])
    before, refused = free_disk(main), 0
    print(f"Free disk before: {gb(before)}")
    for path in args.paths:
        row = rows.get(os.path.realpath(path))
        reason = ("git lists no worktree there" if row is None else "main worktree" if row["main"]
                  else "the worktree this ran from" if row["current"] else f"locked: {row['locked']}" if row["locked"]
                  else None)
        if row and not reason and not args.force and not row["prunable"]:
            if row["uncommitted"]:
                reason = f"{row['uncommitted']} uncommitted change(s); --force discards them"
            elif row["ignored_only_here"]:
                reason = f"ignored files found only here ({', '.join(row['ignored_only_here'])}); --force deletes them"
            elif row["merged"] == "no" and not row["branch"]:
                reason = "detached commits on no branch; --force loses them"
            elif row["merged"] == "no" and row["unpushed"]:
                reason = f"{row['unpushed']} commit(s) on no remote (its branch {row['branch']} keeps them); --force removes the folder"
        if reason:
            refused += 1
            print(f"refused  {path}: {reason}")
            continue
        if row["prunable"]:
            out = subprocess.run(["git", "worktree", "prune"], capture_output=True, text=True)
        else:
            out = subprocess.run(["git", "worktree", "remove", *(["--force"] if args.force else []), row["path"]],
                                 capture_output=True, text=True)
        if out.returncode:
            refused += 1
            print(f"failed   {path}: {out.stderr.strip()}")
        else:
            print(f"removed  {path}" + (f" (branch {row['branch']} kept)" if row["branch"] else ""))
    print(f"Free disk after: {gb(free_disk(main))} ({gb(free_disk(main) - before)} freed)")
    sys.exit(1 if refused else 0)


def cmd_ignored(args):
    source = os.path.realpath(args.source)
    listed = git("ls-files", "--others", "--ignored", "--exclude-standard", "--directory", cwd=source) or ""
    here = git("rev-parse", "--show-toplevel")
    missing = [p for p in listed.splitlines() if not os.path.lexists(os.path.join(here, p.rstrip("/")))]
    files = [p for p in missing if not p.endswith("/")]
    folders = [p for p in missing if p.endswith("/")]
    print(f"Ignored files in {source} missing here:" + "".join(f"\n  {p}" for p in files) + ("" if files else " none"))
    print(f"Ignored folders in {source} missing here:" + "".join(f"\n  {p}" for p in folders) + ("" if folders else " none"))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    listing = sub.add_parser("list")
    listing.add_argument("--base")
    listing.add_argument("--json", action="store_true")
    listing.set_defaults(run=cmd_list)
    remove = sub.add_parser("remove")
    remove.add_argument("--base")
    remove.add_argument("--force", action="store_true")
    remove.add_argument("paths", nargs="+")
    remove.set_defaults(run=cmd_remove)
    ignored = sub.add_parser("ignored")
    ignored.add_argument("--from", dest="source", required=True)
    ignored.set_defaults(run=cmd_ignored)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
