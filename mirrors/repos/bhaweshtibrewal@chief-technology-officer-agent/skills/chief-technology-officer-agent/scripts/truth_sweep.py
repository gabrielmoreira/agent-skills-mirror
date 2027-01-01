#!/usr/bin/env python3
"""Is "done" really done? Checks a tracker against the code. Python standard library only.

For each row it says PROVEN LIVE, CODE ONLY or NO EVIDENCE. Then it compares the names of settings the code reads with the
names each deploy config sets, and switches that hold different values in two places. It changes nothing. No network.

    python3 truth_sweep.py --repo . --tracker tracker.md
    python3 truth_sweep.py --repo . --tracker tracker.csv --today 2026-03-31
    python3 truth_sweep.py --sample              an invented shop app on 2026-03-31, read from a temporary copy

Tracker: a CSV or the first Markdown table that has the columns  item, status, path, proof, proof_date.
  path        the file that does the work, src/pay.ts or src/pay.ts:40
  proof       a link or a file in the repo that shows it worked in the live product
  proof_date  the day somebody saw it work, 2026-03-31

Real .env files are never opened. Values are never printed, only on/off words of switches (true, false, on, off, 1, 0).
It does NOT see: whether a link shows what it says, settings typed into a host's web page, names built while the code runs,
whether a file is committed when it goes through a git filter such as Git LFS.
Exit code: 0 nothing to fix, 1 something to look at, 2 nothing was checked.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

NEED = ("item", "status", "path", "proof", "proof_date")
DONE = {"done", "live", "shipped", "released", "complete", "completed", "finished", "yes", "x", "[x]", "true", "ok"}
OPEN = {"todo", "to do", "open", "planned", "in progress", "doing", "wip", "blocked", "no", "[ ]", "", "false", "next", "later", "beta", "paused", "dropped"}
CODE = {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".py", ".go", ".rb", ".php", ".rs", ".java", ".kt", ".svelte", ".vue", ".astro"}
SKIP = {".git", "node_modules", "dist", "build", "out", ".next", ".venv", "venv", "vendor", "__pycache__", "target", "coverage", ".turbo", ".vercel", ".wrangler"}
READS = re.compile(r"""(?:process\.env|import\.meta\.env)(?:\.|\[\s*["'])([A-Z][A-Z0-9_]{2,})|os\.(?:environ(?:\.get\(|\[)|getenv\()\s*["']([A-Z][A-Z0-9_]{2,})|(?:Deno\.env\.get|os\.Getenv|os\.LookupEnv|getenv|env::var|ENV\.fetch)\(\s*["']([A-Z][A-Z0-9_]{2,})|ENV\[\s*["']([A-Z][A-Z0-9_]{2,})""")
GIVEN = {"NODE_ENV", "PORT", "HOME", "PATH", "CI", "TZ", "DEV", "PROD", "MODE", "BASE_URL", "SSR", "PWD", "USER", "HOSTNAME"}
SET = re.compile(r"""^\s*(?:-\s*|export\s+|ENV\s+)?["']?([A-Z][A-Z0-9_]{2,})["']?\s*[:=]\s*["']?([^"'#,\n]*)""", re.M)
SWITCH = {"true": "on", "on": "on", "1": "on", "yes": "on", "false": "off", "off": "off", "0": "off", "no": "off"}
STUB = re.compile(r"\b(?:TODO|FIXME|not implemented|NotImplementedError|coming soon|hard-?coded|dummy|placeholder)\b", re.I)


class Stop(Exception):
    """Nothing was checked. The message says what to fix."""


def is_config(p: Path) -> bool:
    n = p.name.lower()
    if n.startswith(".env"):
        return n.endswith((".example", ".sample", ".template", ".dist"))
    return n in {"wrangler.toml", "wrangler.json", "wrangler.jsonc", "vercel.json", "netlify.toml", "fly.toml", "render.yaml", "railway.toml", "railway.json", "app.yaml",
                 "docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml", "dockerfile"} or p.parent.name == "workflows" and n.endswith((".yml", ".yaml"))


def is_real_env(p: Path) -> bool:
    n = p.name.lower()
    return (n.startswith(".env") or n.endswith(".env")) and not is_config(p)


def text_of(p: Path) -> str:
    raw = p.read_bytes()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", "replace")


def tracker_rows(path: str) -> list[tuple[int, dict]]:
    p = Path(path)
    if not p.is_file():
        raise Stop(f"Tracker not found: {path}")
    text = text_of(p)

    def head_of(cells):
        return [re.sub(r"[\s-]+", "_", c.strip().strip("*`").lower()) for c in cells]

    rows: list[tuple[int, dict]] = []
    head = None
    if p.suffix.lower() == ".csv":
        r = csv.reader(text.splitlines(keepends=True), delimiter=max(",;\t", key=(text.lstrip().splitlines() or [""])[0].count))
        lines = [(r.line_num, c) for c in r]
    else:
        lines = [(n, [c.replace("\\|", "|") for c in re.split(r"(?<!\\)\|", ln.strip().strip("|"))]) if ln.strip().startswith("|") else (n, None) for n, ln in enumerate(text.splitlines(), 1)]
    for n, cells in lines:
        if head is None:
            if cells and {"item", "status"} <= set(head_of(cells)):
                head = head_of(cells)
            continue
        if not cells or not any(c.strip() for c in cells):
            if cells is None:
                break
            continue
        if all(re.fullmatch(r"\s*:?-+:?\s*", c) for c in cells):
            continue
        rows.append((n, dict(zip(head, (c.strip().strip("`") for c in cells)))))
    if head is None:
        raise Stop(f"{p.name}: no table with the columns {', '.join(NEED)}.")
    missing = [c for c in NEED if c not in head]
    if missing:
        raise Stop(f"{p.name}: column {', '.join(missing)} is missing. It has: {', '.join(head)}")
    if not rows:
        raise Stop(f"{p.name}: the table has no rows.")
    return rows


def inside(repo: Path, name: str) -> Path | None:
    p = (repo / name).resolve()
    return p if p.is_relative_to(repo) else None


def safe_git(folder, *args, data=b""):
    """git for a folder that may come from somebody else: no program named in its .git/config starts (fsmonitor, hook, pager,
    signature check, fetch). Not for status, add, checkout or a diff of working files: those start the filters the config names.
    Gives return code 127 when git did not run."""
    env = dict(os.environ, GIT_OPTIONAL_LOCKS="0", GIT_TERMINAL_PROMPT="0", GIT_NO_LAZY_FETCH="1", GIT_ALLOW_PROTOCOL="none", LC_ALL="C")
    cmd = ["git", "--no-pager", "-C", str(folder), "-c", "core.fsmonitor=false", "-c", "core.hooksPath=" + os.devnull,
           "-c", "log.showSignature=false", *args]
    try:
        return subprocess.run(cmd, input=data, capture_output=True, env=env, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        return subprocess.CompletedProcess(cmd, 127, b"", b"git did not run")


def not_committed(folder, names=None):
    """Which of these names (all when none are given) are not in the last commit as they are now. None when git has no list for this
    folder. It compares the content itself, because git status starts the filters a folder's config names. A file that goes through such a filter (Git LFS)
    is left out: nobody knows without starting it."""
    listed = safe_git(folder, "ls-files", "-z", "--cached", "--others", "--exclude-standard")
    if listed.returncode:
        return None
    kept = {}
    for entry in safe_git(folder, "ls-tree", "-r", "-z", "HEAD").stdout.split(b"\0"):
        info, _, name = entry.partition(b"\t")
        if b" blob " in info:
            kept[os.fsdecode(name)] = info.split()[2].decode()
    known = set(kept) | {os.fsdecode(n) for n in listed.stdout.split(b"\0")}
    names = [n for n in (known if names is None else names) if n in known and not Path(folder, n).is_dir()]
    attrs = safe_git(folder, "check-attr", "-z", "--stdin", "filter", "ident", "working-tree-encoding", data=b"\0".join(map(os.fsencode, names))).stdout.split(b"\0")
    filtered = {os.fsdecode(n) for n, value in zip(attrs[::3], attrs[2::3]) if value not in (b"unspecified", b"unset")}
    out = set()
    for n in names:
        p = Path(folder, n)
        try:
            body = os.fsencode(os.readlink(p)) if p.is_symlink() else p.read_bytes()
        except OSError:  # deleted
            out.add(n)
            continue
        sha = hashlib.sha256 if len(kept.get(n, "")) == 64 else hashlib.sha1
        same = {sha(b"blob %d\0" % len(b) + b).hexdigest() for b in (body, body.replace(b"\r\n", b"\n"))}
        if n not in filtered and kept.get(n) not in same:
            out.add(n)
    return out


def judge(repo: Path, r: dict, today: date, days: int) -> tuple[str, list[str]]:
    """Label and reasons for one row that claims to be done."""
    why = []
    m = re.fullmatch(r"(.+?)(?::(\d+))?", re.sub(r"^\[[^\]]*\]\(([^)]*)\)$", r"\1", r.get("path") or ""))
    code = inside(repo, m[1]) if m else None
    if not m:
        why.append("no path given")
    elif code is None:
        why.append(f"{m[1]} points outside the repo")
    elif not code.exists():
        why.append(f"{m[1]} does not exist")
        code = None
    elif is_real_env(code) or is_real_env(repo / m[1]):
        why.append(f"{m[1]} is a real .env file, so it was not opened. Name the code that does the work")
        code = None
    elif code.is_file():
        body = text_of(code).splitlines()
        if m[2] and int(m[2]) > len(body):
            why.append(f"{m[1]} has only {len(body)} lines, not {m[2]}")
        if not any(x.strip() for x in body):
            why.append(f"{m[1]} is empty")
            code = None
        stubs = [n for n, x in enumerate(body, 1) if STUB.search(x)]
        if stubs:
            why.append(f"{m[1]} still says TODO, placeholder or the like on line {', '.join(map(str, stubs[:5]))}")
        if code and not_committed(repo, [code.relative_to(repo).as_posix()]):
            why.append(f"{m[1]} has changes that are not committed")
    proof, when = r.get("proof") or "", r.get("proof_date") or ""
    good = False
    if not proof:
        why.append("no proof given")
    else:
        file = None if re.match(r"https?://", proof) else inside(repo, proof)
        if file is None and not re.match(r"https?://", proof) or file and not file.exists():
            why.append("the proof is not a link and not a file in the repo")
        else:
            try:
                age = (today - date.fromisoformat(when[:10])).days
                good = 0 <= age <= days
                if not good:
                    why.append(f"the proof is {age} days old" if age > 0 else "the proof date is in the future")
            except ValueError:
                why.append(f'proof_date "{when}" is not a date like 2026-03-31')
    if code is None:
        return "NO EVIDENCE", why
    return ("PROVEN LIVE" if good else "CODE ONLY"), why


def settings(repo: Path) -> tuple[dict, dict, int, int]:
    """Names the code reads with the first place, names each config sets with an on/off word if it is one."""
    reads: dict[str, str] = {}
    sets: dict[str, dict[str, str]] = {}
    n_code = real = 0
    for folder, dirs, files in os.walk(repo):
        dirs[:] = sorted(d for d in dirs if d not in SKIP)
        for f in sorted(files):
            p = Path(folder, f)
            rel = p.relative_to(repo).as_posix()
            if p.is_symlink() or p.stat().st_size > 2_000_000:
                continue
            if is_real_env(p):
                real += 1
            elif is_config(p):
                sets[rel] = {m[1]: SWITCH.get(m[2].strip().lower(), "") for m in SET.finditer(text_of(p)) if m[1] not in GIVEN}
            elif p.suffix.lower() in CODE:
                n_code += 1
                for i, line in enumerate(text_of(p).splitlines(), 1):
                    for m in READS.finditer(line):
                        name = next(g for g in m.groups() if g)
                        if name not in GIVEN:
                            reads.setdefault(name, f"{rel}:{i}")
    return reads, sets, n_code, real


def sample(today: str, days: int) -> int:
    """The invented app. The crew's hub refuses a file name with a dot in front, so .env.example is env.example in the skill."""
    kept = Path(__file__).resolve().with_name("sample-app")
    if not kept.is_dir():
        print(f"NOTHING CHECKED. Not a folder: {kept}")
        return 2
    with tempfile.TemporaryDirectory() as t:
        app = Path(shutil.copytree(kept, Path(t, "app")))
        (app / "env.example").rename(app / ".env.example")
        return main(["--repo", str(app), "--tracker", str(app / "tracker.md"), "--today", today, "--days", str(days)])


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", help="folder of the code (default: this folder)")
    ap.add_argument("--tracker", help="CSV or Markdown file with the tracker")
    ap.add_argument("--sample", action="store_true", help="read the invented app instead of yours")
    ap.add_argument("--today", default=None, help="date to count from (default today)")
    ap.add_argument("--days", type=int, default=30, help="a proof older than this does not count (default 30)")
    a = ap.parse_args(argv)
    if a.sample == bool(a.tracker) or a.sample and a.repo:
        ap.error("give --tracker (and --repo), or --sample without them")
    if a.sample:
        return sample(a.today or "2026-03-31", a.days)
    a.repo = a.repo or "."
    repo = Path(a.repo).resolve()
    try:
        if not repo.is_dir():
            raise Stop(f"Not a folder: {a.repo}")
        try:
            today = date.fromisoformat(a.today) if a.today else date.today()
        except ValueError:
            raise Stop(f'--today "{a.today}" is not a date like 2026-03-31.') from None
        rows = tracker_rows(a.tracker)
    except Stop as e:
        print(f"NOTHING CHECKED. {e}")
        return 2
    count: dict[str, int] = {}
    bad = False
    for n, r in rows:
        status = (r.get("status") or "").lower().strip("*")
        if status in OPEN:
            count["not claimed"] = count.get("not claimed", 0) + 1
            continue
        if status not in DONE:
            label, why = "UNKNOWN STATUS", [f'"{r.get("status")}" is not a word this script knows, so the row was not judged']
        else:
            label, why = judge(repo, r, today, a.days)
        count[label] = count.get(label, 0) + 1
        bad |= label != "PROVEN LIVE" or bool(why)
        print(f"{label:<14} {r.get('item') or '(no name)'} (line {n})" + "".join(f"\n               - {w}" for w in why))
    print("\nTracker: " + ", ".join(f"{v} {k}" for k, v in count.items()) + f". {len(rows)} rows read.")
    reads, sets, n_code, real = settings(repo)
    print(f"\nSETTINGS  {n_code} code files, {len(sets)} config files" + (f", {real} real .env file(s) left closed" if real else ""))
    if not n_code:
        print("  NOT CHECKED: no code file found under --repo")
        bad = True
    every = set().union(*sets.values()) if sets else set()
    gone = sorted(set(reads) - every)
    if gone:
        bad = True
        print("  Read by the code, named in no config: " + "; ".join(f"{g} ({reads[g]})" for g in gone))
        print("    Set by hand in the host's page? Then a new server starts without it. Add the name to .env.example.")
    spare = sorted(every - set(reads))
    if spare:
        print("  Named in a config, not found in the code: " + ", ".join(spare))
    for name in sorted(every):
        vals = {f: v[name] for f, v in sets.items() if v.get(name)}
        if len(set(vals.values())) > 1:
            bad = True
            print(f"  SAME SWITCH, TWO VALUES  {name}: " + ", ".join(f"{v} in {f}" for f, v in vals.items()))
    if not bad:
        print("\nNothing to fix in what this script can see. Links were not opened.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
