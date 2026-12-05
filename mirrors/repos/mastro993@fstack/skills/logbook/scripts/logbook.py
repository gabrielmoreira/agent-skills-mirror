#!/usr/bin/env python3
# Keeps a logbook: an append-only log of an agent's decisions, checks, and their evidence,
# stored as a chain of git commits on refs/logbook/<name>. Every session in every worktree of
# the repository appends to the same chain; rewriting it moves the ref off its own history, which
# `check` reports.
# Usage (inside the repository; --logbook defaults to the current branch):
#   logbook.py decide --what TEXT --why TEXT [--instead TEXT] [--replaces ID] [--phase TEXT] [--evidence REF]...
#   logbook.py run --what TEXT [--phase TEXT] -- COMMAND...  runs COMMAND, records its exit code and output tail
#   logbook.py cite ID --evidence REF...              adds evidence to an earlier entry
#   logbook.py verdict ID confirmed|contradicted|unsupported --why TEXT [--evidence REF]...
#   logbook.py gap --what TEXT [--evidence REF]...    work the verifier found with no entry
#   logbook.py concern ID --why TEXT [--evidence REF]... a choice the verifier finds risky, true or not
#   logbook.py show [--json]                          the digest, entries needing a look first
#   logbook.py check [--anchor SHA]                   history problems (exit 1), then notes on evidence that moved
#   logbook.py list                                   the logbooks in this repository
# REF: commit:SHA | file:PATH:LINE[-END] | entry:ID | anything else (a URL, pr:#12) kept as written.
# Every command takes --logbook NAME and --session LABEL (default: the worktree's folder name).
# --phase names the part of the work an entry belongs to (a plan step, `pause`); show prints it in brackets.
# The verifier labels its session "verifier (<model>)", which keeps its re-runs out of the counts.
import argparse, datetime, json, os, random, subprocess, sys, time

PREFIX = "refs/logbook/"
VERDICTS = ("confirmed", "contradicted", "unsupported")
VERIFIER = "verifier"
MARK = {"confirmed": "✓", "contradicted": "✗", "unsupported": "?", None: "·"}
GIT_ID = {"GIT_AUTHOR_NAME": "logbook", "GIT_AUTHOR_EMAIL": "logbook@localhost",
          "GIT_COMMITTER_NAME": "logbook", "GIT_COMMITTER_EMAIL": "logbook@localhost"}


def git(*args, input="", check=True):
    out = subprocess.run(["git", *args], input=input, capture_output=True, text=True, env={**os.environ, **GIT_ID})
    if check and out.returncode:
        sys.exit(f"git {args[0]} failed: {out.stderr.strip()}")
    return out.stdout.strip() if out.returncode == 0 else None


def is_ancestor(old, new):
    return subprocess.run(["git", "merge-base", "--is-ancestor", old, new], stdin=subprocess.DEVNULL, capture_output=True).returncode == 0


def logbook_ref(name):
    if not name:
        name = git("symbolic-ref", "--short", "-q", "HEAD", check=False)
        if not name:
            sys.exit("detached HEAD: pass --logbook NAME")
    return PREFIX + name


def entries(ref):
    log = git("log", "--reverse", "--format=%H%x00%cI%x00%B%x1e", ref, "--", check=False) or ""
    result = []
    for chunk in filter(None, (c.strip() for c in log.split("\x1e"))):
        sha, committed, message = chunk.split("\x00", 2)
        try:
            entry = json.loads(message.split("\n\n", 1)[1])
        except (IndexError, ValueError):  # a commit the script didn't write; check reports it
            entry = {"kind": "unreadable", "session": "?", "time": committed, "evidence": []}
        result.append({"id": sha[:8], "sha": sha, **entry})
    return result


def find(items, entry_id):
    matches = [e for e in items if e["sha"].startswith(entry_id)]
    if len(matches) != 1:
        sys.exit(f"entry {entry_id}: {'not found' if not matches else 'ambiguous'} in this logbook")
    return matches[0]


def resolve(ref, items):
    """Pins evidence when it is cited, so it can be checked after the code moves on."""
    kind, _, rest = ref.partition(":")
    if kind == "commit":
        sha = git("rev-parse", "--verify", "-q", rest + "^{commit}", check=False)
        if not sha:
            sys.exit(f"{ref}: no such commit")
        return {"ref": "commit:" + sha[:12], "sha": sha}
    if kind == "file":
        path, _, lines = rest.rpartition(":")
        start, _, end = lines.partition("-")
        try:
            start, end = int(start), int(end or start)
            with open(os.path.join(git("rev-parse", "--show-toplevel"), path)) as f:
                text = f.read().splitlines()[start - 1:end]
        except (ValueError, OSError) as e:
            sys.exit(f"{ref}: {e}")
        if start < 1 or end < start or len(text) != end - start + 1:
            sys.exit(f"{ref}: {path} has no lines {lines}")
        return {"ref": ref, "path": path, "line": start, "snippet": "\n".join(text)[:400]}
    if kind == "entry":
        return {"ref": "entry:" + find(items, rest)["id"]}
    return {"ref": ref}


def append(ref, entry):
    tree = git("mktree", input="")
    summary = " ".join(f"{entry['kind']}: {entry.get('what') or entry.get('on')}".split())[:72]
    message = summary + "\n\n" + json.dumps(entry, indent=1, ensure_ascii=False) + "\n"
    for _ in range(50):
        old = git("rev-parse", "--verify", "-q", ref, check=False)
        new = git("commit-tree", tree, *(["-p", old] if old else []), input=message)
        out = subprocess.run(["git", "update-ref", "--create-reflog", "-m", summary, ref, new, old or "0" * 40],
                             capture_output=True, text=True)
        if out.returncode == 0:
            return new[:8]
        if not any(race in out.stderr for race in ("but expected", "already exists", "File exists")):
            sys.exit(f"git update-ref failed: {out.stderr.strip()}")
        time.sleep(random.uniform(0.01, 0.1))  # another session appended first; chain onto its entry
    sys.exit("logbook busy: another session kept appending; try again")


def base(args, kind, items):
    head = git("rev-parse", "-q", "--verify", "HEAD", check=False)
    return {"kind": kind, "session": args.session or os.path.basename(git("rev-parse", "--show-toplevel")),
            "branch": git("symbolic-ref", "--short", "-q", "HEAD", check=False), "head": head,
            "dirty": bool(git("status", "--porcelain")),
            "time": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
            "evidence": [resolve(r, items) for r in args.evidence or []]}


def reflog(ref):
    return (git("reflog", "show", "--format=%H", ref, "--", check=False) or "").split()


def history(ref, items, anchor=None):
    """Problems with the logbook itself: any of these means it was changed after the fact."""
    found = [f"history: entry {e['id']} was not written by the logbook script" for e in items if e["kind"] == "unreadable"]
    log = reflog(ref)
    for newer, older in zip(log, log[1:]):
        if not is_ancestor(older, newer):
            found.append(f"history: rewritten, entry {older[:8]} was replaced by {newer[:8]}")
    if anchor and not is_ancestor(anchor, ref):
        found.append(f"history: anchor {anchor[:8]} is no longer in this logbook")
    return found


def drift(items):
    """Evidence that moved since it was cited; a rebase or a later change explains most, so the verifier judges it."""
    found = []
    for e in items:
        for ev in e.get("evidence", []):
            if "sha" in ev:
                if git("cat-file", "-e", ev["sha"] + "^{commit}", check=False) is None:
                    found.append(f"{e['id']}: {ev['ref']} no longer exists")
                elif not is_ancestor(ev["sha"], "HEAD"):
                    found.append(f"{e['id']}: {ev['ref']} is not on the current branch (rebased or dropped)")
            elif "snippet" in ev:
                current = git("show", f"HEAD:{ev['path']}", check=False)
                if current is None or ev["snippet"] not in current:
                    found.append(f"{e['id']}: {ev['ref']} no longer holds the cited lines at HEAD")
    return found


def digest(items):
    verdicts, cites, concerns = {}, {}, {}
    for e in items:
        if e["kind"] == "verdict":
            verdicts[e["on"]] = e
        elif e["kind"] == "cite":
            cites.setdefault(e["on"], []).extend(e["evidence"])
        elif e["kind"] == "concern":
            concerns.setdefault(e["on"], []).append(e["why"])
    shown = [e for e in items if e["kind"] in ("decision", "check")]
    for e in shown:
        e["evidence"] = e["evidence"] + cites.get(e["id"], [])
        e["verdict"] = verdicts.get(e["id"])
        e["concerns"] = concerns.get(e["id"], [])
    latest = {}
    for e in shown:
        if e["kind"] == "check":
            latest[tuple(e["run"]["cmd"])] = e
    look = [e for e in shown if e["verdict"] and e["verdict"]["verdict"] != "confirmed"]
    look += [e for e in latest.values() if e["run"]["exit"] and e not in look]
    look += [e for e in shown if e["concerns"] and e not in look]
    return shown, look, [e for e in items if e["kind"] == "gap"]


def line(e, dated):
    when = e["time"][5:16].replace("T", " ") if dated else e["time"][11:16]
    v = e["verdict"]
    parts = [f"- {when} {e['session']} {MARK[v and v['verdict']]} `{e['id']}`"] + ([f"[{e['phase']}]"] if e.get("phase") else [])
    if e["kind"] == "check":
        run = e["run"]
        state = f"exit {run['exit']} at {(e['head'] or 'no commit')[:8]}" + (" with uncommitted changes" if e["dirty"] else "")
        parts.append(f"**check** `{' '.join(run['cmd'])}` → {state} · {e['what']}")
    else:
        label = f"**pivot** (replaces `{e['replaces']}`)" if e.get("replaces") else "**decision**"
        parts.append(f"{label} {e['what']} · why: {e['why']}" + (f" · instead of: {e['instead']}" if e.get("instead") else ""))
    if e["evidence"]:
        parts.append("· evidence: " + ", ".join(ev["ref"] for ev in e["evidence"]))
    elif e["kind"] == "decision":
        parts.append("· no evidence")
    if v and v["verdict"] != "confirmed":
        parts.append(f"· {v['verdict']}: {v['why']}")
    parts += [f"· concern: {c}" for c in e["concerns"]]
    return " ".join(parts)


def show(ref, items, found, as_json):
    if as_json:
        print(json.dumps({"logbook": ref[len(PREFIX):], "head": git("rev-parse", "-q", "--verify", ref, check=False),
                          "entries": items, "problems": found}, indent=1, ensure_ascii=False))
        return
    if not items:
        sys.exit(f"no logbook {ref[len(PREFIX):]}")
    shown, look, gaps = digest(items)
    dated = len({e["time"][:10] for e in items}) > 1  # entries from several days carry their date
    own = [e for e in shown if not e["session"].startswith(VERIFIER)]  # the verifier's re-runs back its verdicts
    checked = [e for e in own if e["verdict"]]
    checkers = sorted({e["verdict"]["session"] for e in checked})
    kinds = [e["kind"] if not e.get("replaces") else "pivot" for e in own]
    sessions = sorted({e["session"] for e in items})
    print(f"## Logbook {ref[len(PREFIX):]}")
    print(f"{kinds.count('decision')} decisions, {kinds.count('pivot')} pivots, {kinds.count('check')} checks · "
          f"{len(sessions)} sessions ({', '.join(sessions)}) · {items[0]['time'][:16].replace('T', ' ')} → {items[-1]['time'][:16].replace('T', ' ')}")
    status = ("REWRITTEN" if any(p.startswith("history: rewritten") for p in found)
              else "append-only" if reflog(ref) else "unchecked in this clone (no reflog)")
    print(f"Head `{git('rev-parse', ref)[:12]}` · history {status} · "
          f"checked by {' and '.join(checkers) or 'no verifier yet'}: {len(checked)} of {len(own)}"
          + "".join(f", {sum(e['verdict']['verdict'] == v for e in checked)} {v}" for v in VERDICTS))
    if look or gaps or found:
        print("\n### Needs a look\n")
        for p in found:
            print(f"- {p}")
        for e in look:
            print(line(e, dated))
        for g in gaps:
            print(f"- gap: {g['what']}" + (" · evidence: " + ", ".join(ev["ref"] for ev in g["evidence"]) if g["evidence"] else ""))
    print("\n### Timeline\n")
    for e in shown:
        print(line(e, dated))


def main():
    p = argparse.ArgumentParser(description="Append-only logbook kept in git.")
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--logbook")
    common.add_argument("--session")
    sub = p.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("decide", parents=[common])
    d.add_argument("--what", required=True)
    d.add_argument("--why", required=True)
    d.add_argument("--instead")
    d.add_argument("--replaces")
    d.add_argument("--phase")
    d.add_argument("--evidence", action="append")
    r = sub.add_parser("run", parents=[common])
    r.add_argument("--what", required=True)
    r.add_argument("--phase")
    r.add_argument("command", nargs=argparse.REMAINDER)
    c = sub.add_parser("cite", parents=[common])
    c.add_argument("id")
    c.add_argument("--evidence", action="append", required=True)
    v = sub.add_parser("verdict", parents=[common])
    v.add_argument("id")
    v.add_argument("verdict", choices=VERDICTS)
    v.add_argument("--why", required=True)
    v.add_argument("--evidence", action="append")
    n = sub.add_parser("concern", parents=[common])
    n.add_argument("id")
    n.add_argument("--why", required=True)
    n.add_argument("--evidence", action="append")
    g = sub.add_parser("gap", parents=[common])
    g.add_argument("--what", required=True)
    g.add_argument("--evidence", action="append")
    s = sub.add_parser("show", parents=[common])
    s.add_argument("--json", action="store_true")
    k = sub.add_parser("check", parents=[common])
    k.add_argument("--anchor")
    sub.add_parser("list")
    args = p.parse_args()

    if args.cmd == "list":
        refs = git("for-each-ref", "--format=%(refname)", PREFIX) or ""
        for ref in refs.split():
            items = entries(ref)
            print(f"{ref[len(PREFIX):]}\t{len(items)} entries\tlast {items[-1]['time'] if items else '-'}")
        return
    ref = logbook_ref(args.logbook)
    items = entries(ref)
    if args.cmd == "decide":
        entry = base(args, "decision", items)
        entry.update(what=args.what, why=args.why, instead=args.instead, phase=args.phase,
                     replaces=args.replaces and find(items, args.replaces)["id"])
        print(append(ref, entry))
    elif args.cmd == "run":
        command = args.command[1:] if args.command[:1] == ["--"] else args.command
        if not command:
            sys.exit("run: give the command after --")
        args.evidence = None
        entry = base(args, "check", items)
        started = time.monotonic()
        try:
            out = subprocess.run(command, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
            output, code = out.stdout, out.returncode
        except OSError as e:
            output, code = str(e), 127
        sys.stdout.write(output)
        entry.update(what=args.what, phase=args.phase, run={"cmd": command, "exit": code, "seconds": round(time.monotonic() - started, 1),
                                          "tail": "\n".join(output.splitlines()[-20:])[-2000:]})
        print(f"recorded check {append(ref, entry)}: exit {code}", file=sys.stderr)
        sys.exit(code)
    elif args.cmd in ("cite", "verdict", "concern"):
        target = find(items, args.id)
        entry = base(args, args.cmd, items)
        entry.update(on=target["id"])
        if args.cmd == "verdict":
            entry["verdict"] = args.verdict
        if args.cmd != "cite":
            entry["why"] = args.why
        print(append(ref, entry))
    elif args.cmd == "gap":
        entry = base(args, "gap", items)
        entry.update(what=args.what)
        print(append(ref, entry))
    elif args.cmd == "show":
        show(ref, items, history(ref, items), args.json)
    elif args.cmd == "check":
        if not items:
            sys.exit(f"no logbook {ref[len(PREFIX):]}")
        found, notes = history(ref, items, args.anchor), drift(items)
        if not reflog(ref):
            notes.insert(0, "no reflog for this logbook in this clone (fetched?), so only --anchor can catch a rewrite")
        print("\n".join(found) if found else f"ok: {len(items)} entries, history append-only")
        print("".join(f"note: {n}\n" for n in notes), end="")
        sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
