#!/usr/bin/env python3
"""Can the branches of several coding agents be merged together? Reads git, changes nothing in the repo.

  land_check.py --base main BRANCH BRANCH ...     the branches you name
  land_check.py --base main --worktrees           every branch that has its own worktree
  land_check.py --base main --plan plan.txt T1=BRANCH T2=BRANCH   also: did each task stay inside its write paths?
  land_check.py demo                              an invented repo with planted mistakes, in a temporary folder

STOP lines (merge nothing before they are settled):
  CONFLICT       git cannot merge two branches, or a branch and the base, by itself
  SAME NUMBER    two branches add a numbered file with one number (0007_a.sql and 0007_b.sql). Git merges that in silence
  GONE           one branch deletes or renames a file that a file changed in the other branch still names
  VERSION        two branches set one package to two versions in package.json or requirements*.txt
  OUTSIDE        a task changed a file outside its write paths (needs --plan)
  NOT COMMITTED  a worktree holds work that is in no commit, so nothing here has seen it
LOOK lines (open them once):
  TEST CUT       a branch deletes a test file or adds a skip mark
  SAME FILE      two branches change one file and git can merge it. Read the result
  LOCK FILE      two branches change one lock file: take either one and run the install command again
  WRITTEN TWICE  two branches add a function or class with one name in different files

Exit 0 no STOP line, 1 a STOP line, 2 nothing was checked, 3 no STOP line but a part could not be checked.
It starts no program that the repo's own git config names. So it merges without the repo's own merge drivers, and a file behind a
filter that is not Git LFS is NOT CHECKED for work that is in no commit.
It does not run the tests and does not know whether the code is right. Standard library and git only.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path, PurePosixPath

LOCKS = {"package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock", "bun.lockb", "poetry.lock", "uv.lock", "Pipfile.lock",
         "Cargo.lock", "go.sum", "Gemfile.lock", "composer.lock"}
TEST = re.compile(r"(^|/)(tests?|__tests__|spec|e2e)/|(^|/)test_[^/]*$|[._-](test|spec)\.\w+$", re.I)
SKIP = re.compile(r"\b(?:it|test|describe|suite)\.(?:skip|todo)\b|\bx(?:it|describe|test)\s*\(|\bmark\.(?:skip|skipif|xfail)\b"
                  r"|\bunittest\.skip|\bt\.Skip\(|#\[ignore|@Disabled\b|@Ignore\b")
DEF = re.compile(r"^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:pub\s+)?(?:function\*?|class|def|fn|func)\s+([A-Za-z_]\w{4,})"
                 r"|^export\s+(?:const|let)\s+([A-Za-z_]\w{4,})")
ORDINARY = {"setup", "setUp", "tearDown", "handler", "default", "config", "index", "Props", "props", "metadata", "dynamic", "revalidate",
            "loader", "action", "render", "upgrade", "downgrade", "beforeEach", "generateMetadata", "forward"}
CODE = re.compile(r"\.(?:[cm]?[jt]sx?|py|go|rs|rb|php|java|kt|swift|vue|svelte|css|scss|html|json|toml|ya?ml|sql)$", re.I)


class Stop(Exception):
    pass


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


def behind_filter(folder):
    """Files that git changes on the way in and that are not the committed ones, as far as we can tell without starting that filter."""
    names = [n for n in safe_git(folder, "ls-files", "-z").stdout.split(b"\0") if n]
    values = safe_git(folder, "check-attr", "-z", "--stdin", "filter", data=b"\0".join(names)).stdout.split(b"\0")[2::3]
    out = []
    for n in (os.fsdecode(n) for n, value in zip(names, values) if value not in (b"unspecified", b"unset")):
        kept, path = safe_git(folder, "cat-file", "blob", "HEAD:./" + n).stdout, Path(folder, n)
        try:
            body = path.read_bytes()
        except OSError:  # deleted: not_committed names it
            continue
        if body != kept and b"oid sha256:" + hashlib.sha256(body).hexdigest().encode() not in kept[:1000]:
            out.append(n)
    return out


def shown(text):
    """Names from the repo as one line, so a file name cannot write a line of its own or hide text."""
    text = "".join(c if c.isprintable() else "?" for c in text)
    return text if len(text) <= 1000 else text[:1000] + "..."


class Git:
    def __init__(self, repo):
        self.repo = str(repo)
        self.tmp = tempfile.TemporaryDirectory(prefix="land-check-")
        store, shallow, kind = self.run("rev-parse", "--path-format=absolute", "--git-path", "objects", "--git-path", "shallow", "--show-object-format").splitlines()
        # The trial merge happens in an empty repo that only borrows the objects. The repo stays as it is and no merge driver from its config starts.
        self.raw("init", "-q", "--bare", "--template=", "--object-format=" + kind, folder=self.tmp.name)
        Path(self.tmp.name, "objects", "info").mkdir(parents=True, exist_ok=True)
        Path(self.tmp.name, "objects", "info", "alternates").write_bytes(os.fsencode(store) + b"\n")
        if os.path.exists(shallow):
            Path(self.tmp.name, "shallow").write_bytes(Path(shallow).read_bytes())

    def raw(self, *args, folder=None):
        r = safe_git(folder or self.repo, "-c", "core.quotepath=false", *args)
        if r.returncode == 127:
            raise Stop("git did not run")
        return r

    def run(self, *args):
        r = self.raw(*args)
        if r.returncode:
            raise Stop(f"git {args[0]}: {r.stderr.decode('utf-8', 'replace').strip()[:200]}")
        return r.stdout.decode("utf-8", "replace")

    def commit(self, name):
        if not name or name.startswith("-"):
            raise Stop(f"not a branch name: {name!r}")
        r = self.raw("rev-parse", "--verify", "--quiet", "--end-of-options", name + "^{commit}")
        if r.returncode:
            raise Stop(f"no branch or commit called {name}")
        return r.stdout.decode().strip()

    def text(self, commit, path):
        r = self.raw("cat-file", "blob", f"{commit}:{path}")
        return None if r.returncode or len(r.stdout) > 2_000_000 or b"\0" in r.stdout[:4000] else r.stdout.decode("utf-8", "replace")

    def conflicts(self, a, b):
        """Files git cannot merge by itself. None when this git is too old to try (before 2.38)."""
        r = self.raw("-c", "attr.tree=" + a, "merge-tree", "--write-tree", "--name-only", "--no-messages", "-z", a, b, folder=self.tmp.name)
        if r.returncode == 0:
            return []
        if r.returncode != 1:
            return None
        return sorted({x for x in r.stdout.decode("utf-8", "replace").split("\0")[1:] if x})


class Branch:
    def __init__(self, git, label, name, base, task=None):
        self.label, self.name, self.task, self.id = label, name, task, git.commit(name)
        r = git.raw("merge-base", base, self.id)
        if r.returncode:
            raise Stop(f"{name} shares no history with the base")
        start = r.stdout.decode().strip()
        parts = git.run("diff", "--no-ext-diff", "--no-textconv", "--no-relative", "--name-status", "-M", "-z", start, self.id).split("\0")
        self.added, self.changed, self.gone = [], [], []
        i = 0
        while i < len(parts) and parts[i]:
            kind = parts[i][0]
            if kind in "RC":
                old, new = parts[i + 1], parts[i + 2]
                self.added.append(new)
                if kind == "R":
                    self.gone.append(old)
                i += 3
                continue
            {"A": self.added, "D": self.gone}.get(kind, self.changed).append(parts[i + 1])
            i += 2
        self.files = sorted(set(self.added + self.changed + self.gone))
        self.start = start
        self.defs, self.skips = {}, []
        where = None
        for line in git.run("diff", "--no-ext-diff", "--no-textconv", "--no-relative", "--src-prefix=a/", "--dst-prefix=b/", "--no-color", "-M", "-U0", start, self.id).splitlines():
            if line.startswith("+++ "):
                where = line[6:].rstrip("\t") if line.startswith("+++ b/") else None
            elif line.startswith("+") and where:
                if TEST.search(where):
                    if SKIP.search(line) and where not in self.skips:
                        self.skips.append(where)
                    continue
                m = DEF.match(line[1:])
                name = m and (m.group(1) or m.group(2))
                if name and name not in ORDINARY:
                    self.defs.setdefault(name, where)


def packages(git, commit, path):
    text = git.text(commit, path)
    if text is None:
        return {}
    if path.endswith(".json"):
        try:
            data = json.loads(text)
        except ValueError:
            return None
        out = {}
        for key in ("dependencies", "devDependencies", "optionalDependencies", "peerDependencies"):
            if isinstance(data, dict) and isinstance(data.get(key), dict):
                out.update({str(k): str(v) for k, v in data[key].items()})
        return out
    out = {}
    for line in text.splitlines():
        m = re.match(r"\s*([A-Za-z0-9][\w.-]*)(?:\[[^\]]*\])?\s*((?:[=<>~!]=?|===)[^#;]*)", line)
        if m:
            out[m.group(1).lower().replace("_", "-")] = m.group(2).strip()
    return out


def number_of(path):
    m = re.match(r"(\d{2,})[_\-.]", PurePosixPath(path).name)
    return m and (str(PurePosixPath(path).parent), int(m.group(1)))


def names_it(text, gone, holder):
    """Does this text still name the file? By its path, or by an import that ends in its name."""
    p = PurePosixPath(gone)
    stem = p.parent.name if p.stem in ("index", "__init__", "mod") else p.stem
    if gone in text or not stem:
        return gone in text
    s = re.escape(stem)
    quoted = re.compile(r"(?:from|import|require|url|src|href|include)\b[^\n]{0,120}?[\"'(](?:[^\"'()\n]*/)?" + s + r"(?:\.\w+)?[\"')]")
    if quoted.search(text):
        return True
    return holder.endswith(".py") and p.suffix == ".py" and bool(
        re.search(rf"^[ \t]*(?:from\s+[\w.]*\b{s}\s+import|import\s+[\w.]*\b{s}\b|from\s+[\w.]+\s+import\s+[^\n]*\b{s}\b)", text, re.M))


def look(git, base_name, branches, tasks=None, overlap=None):
    base = git.commit(base_name)
    stop, see, open_ = [], [], []
    for b in branches:
        if not b.files:
            open_.append(f"{b.label}: no change against {base_name}. Wrong branch, or the work was never committed?")
        bad = git.conflicts(base, b.id)
        if bad is None:
            open_.append(f"{b.label}: the trial merge with {base_name} did not run (it needs git 2.38 or newer)")
        elif bad:
            stop.append(("CONFLICT", f"{b.label} with {base_name}: {', '.join(bad[:4])}"))
        if tasks is not None and b.task:
            allowed = tasks[b.task]["writes"]
            out = [f for f in b.files if not any(overlap(w, f) for w in allowed)]
            if out:
                stop.append(("OUTSIDE", f"{b.label} may write {', '.join(allowed) or 'nothing'} and changed {', '.join(out[:5])}"
                             + (f" and {len(out) - 5} more" if len(out) > 5 else "")))
        cut = [f for f in b.gone if TEST.search(f)]
        if cut or b.skips:
            see.append(("TEST CUT", f"{b.label}: " + ", ".join([f"{f} is gone" for f in cut[:3]] + [f"skip mark in {f}" for f in b.skips[:3]])))
    for i, a in enumerate(branches):
        for b in branches[i + 1:]:
            pair, both = f"{a.label} and {b.label}", sorted(set(a.files) & set(b.files))
            bad = git.conflicts(a.id, b.id)
            if bad is None:
                open_.append(f"{pair}: the trial merge did not run (it needs git 2.38 or newer)")
                bad = []
            hard = [f for f in bad if PurePosixPath(f).name not in LOCKS]
            if hard:
                stop.append(("CONFLICT", f"{pair}: {', '.join(hard[:4])}"))
            for f in both:
                if PurePosixPath(f).name in LOCKS:
                    see.append(("LOCK FILE", f"{pair}: {f}. Keep one and run the install command again"))
                elif f not in bad:
                    see.append(("SAME FILE", f"{pair}: {f}"))
            for fa in a.added:
                for fb in b.added:
                    if fa != fb and number_of(fa) and number_of(fa) == number_of(fb):
                        stop.append(("SAME NUMBER", f"{a.label} adds {fa}, {b.label} adds {PurePosixPath(fb).name}"))
            for x, y in ((a, b), (b, a)):
                for g in x.gone:
                    for f in y.added + y.changed:
                        if f != g and CODE.search(f) and names_it(git.text(y.id, f) or "", g, f):
                            stop.append(("GONE", f"{x.label} removes {g}, {b.label if y is b else a.label} still names it in {f}"))
            sheets = {f for f in a.changed + a.added + b.changed + b.added
                      if PurePosixPath(f).name == "package.json" or re.search(r"(^|/)requirements[^/]*\.txt$", f)}
            for f in sorted(sheets):
                old, pa, pb = (packages(git, c, f) for c in (base, a.id, b.id))
                if None in (old, pa, pb):
                    open_.append(f"{pair}: {f} could not be read as JSON")
                    continue
                for name in sorted(set(pa) & set(pb)):
                    if pa[name] != pb[name] and pa[name] != old.get(name) and pb[name] != old.get(name):
                        stop.append(("VERSION", f"{name} is {pa[name]} in {a.label} and {pb[name]} in {b.label} ({f})"))
            for name in sorted(set(a.defs) & set(b.defs)):
                if a.defs[name] != b.defs[name]:
                    see.append(("WRITTEN TWICE", f"{name}: {a.label} in {a.defs[name]}, {b.label} in {b.defs[name]}"))
    return stop, see, open_


def worktrees(git):
    out, cur = [], {}
    for line in git.run("worktree", "list", "--porcelain").splitlines() + [""]:
        if not line:
            if cur:
                out.append(cur)
            cur = {}
        else:
            k, _, v = line.partition(" ")
            cur[k] = v
    return [w for w in out if "bare" not in w]


def loose(git, branches):
    """Worktrees of these branches with work that is in no commit."""
    stop, open_ = [], []
    for w in worktrees(git):
        name = w.get("branch", "").replace("refs/heads/", "", 1)
        hit = [b for b in branches if b.name == name]
        if not hit:
            continue
        here = w["worktree"]
        lost = not_committed(here) if os.path.isdir(here) else None
        if lost is None:
            open_.append(f"{hit[0].label}: its worktree could not be read")
            continue
        lost |= {os.fsdecode(n) for n in safe_git(here, "diff", "--cached", "--no-ext-diff", "--no-textconv", "--no-relative", "--name-only", "-z", "HEAD").stdout.split(b"\0") if n}
        for line in safe_git(here, "ls-tree", "-r", "-z", "HEAD").stdout.split(b"\0"):  # a submodule that stands on another commit
            info, _, name = line.partition(b"\t")
            sub = Path(here, os.fsdecode(name))
            if b" commit " in info and (sub / ".git").exists() and safe_git(sub, "rev-parse", "HEAD").stdout.split() != info.split()[2:]:
                lost.add(os.fsdecode(name))
        if lost:
            stop.append(("NOT COMMITTED", f"{hit[0].label}: {len(lost)} file(s) in its worktree, for example {min(lost)}"))
        unknown = behind_filter(here)
        if unknown:
            open_.append(f"{hit[0].label}: {len(unknown)} file(s) in its worktree go through a git filter, so nobody knows whether they are committed, for example {unknown[0]}")
    return stop, open_


def report(base, branches, stop, see, open_):
    print(f"base {base}. Checked: " + shown(", ".join(f"{b.label} ({len(b.files)} files)" for b in branches)))
    for word, rows in (("STOP", stop), ("LOOK", see)):
        for kind, text in rows:
            print(f"{word}  {kind:<14} {shown(text)}")
    for text in open_:
        print(f"NOT CHECKED  {shown(text)}")
    clean = [b.label for b in branches if not any(re.search(rf"(?<![\w/-]){re.escape(b.label)}(?![\w/-])", t) for _, t in stop)]
    if clean and stop:
        print("Can land first, no STOP line names them: " + shown(", ".join(clean)))
    print(f"{len(stop)} STOP, {len(see)} LOOK, {len(open_)} not checked. The tests were not run: run them after each merge.")
    return 1 if stop else 3 if open_ else 0


def demo(folder):
    """An invented bakery shop with three branches and six planted mistakes."""
    root = Path(folder) / "bakery"
    env = dict(os.environ, GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")

    def git(*args):
        subprocess.run(["git", "-c", "user.name=Demo", "-c", "user.email=demo", "-c", "commit.gpgsign=false", *args], cwd=root, env=env,
                       check=True, capture_output=True)

    def put(path, text):
        p = root / path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
    root.mkdir()
    git("init", "-b", "main")
    put("package.json", '{"dependencies": {"zod": "3.22.0"}}\n')
    put("lib/price.ts", "export function priceOf(cake) {\n  return cake.price\n}\n")
    put("lib/tax.ts", "export const vat = 0.2\n")
    put("db/0006_cakes.sql", "create table cakes (id int);\n")
    put("tests/price.test.ts", "test('price', () => {})\n")
    git("add", "-A")
    git("commit", "-m", "start")
    for name, files in {
        "orders": {"db/0007_orders.sql": "create table orders (id int);\n", "lib/orders.ts": "import { priceOf } from './price'\nexport function formatMoney(x) {}\n",
                   "package.json": '{"dependencies": {"zod": "3.25.0"}}\n'},
        "coupons": {"db/0007_coupons.sql": "create table coupons (id int);\n", "lib/coupons.ts": "export function formatMoney(x) {}\n",
                    "lib/tax.ts": "export const vat = 0.2\nexport const vatCakes = 0\n", "package.json": '{"dependencies": {"zod": "4.0.0"}}\n'},
        "tidy": {"lib/money/price.ts": "export function priceOf(cake) {\n  return cake.price\n}\n", "lib/price.ts": None, "tests/price.test.ts": "test.skip('price', () => {})\n"},
    }.items():
        git("checkout", "-b", name, "main")
        for path, text in files.items():
            (root / path).unlink() if text is None else put(path, text)
        git("add", "-A")
        git("commit", "-m", name)
    git("checkout", "main")
    return root


def main(argv=None):
    ap = argparse.ArgumentParser(description="Can the branches of several agents be merged together? Changes nothing.")
    ap.add_argument("branches", nargs="*", help="branch names (TASK=BRANCH with --plan) or the word demo")
    ap.add_argument("--base", default="main")
    ap.add_argument("--repo", default=".")
    ap.add_argument("--worktrees", action="store_true", help="every branch that has its own worktree")
    ap.add_argument("--plan", help="plan file of plan_check.py")
    a = ap.parse_args(argv)
    keep = None
    try:
        if a.branches == ["demo"]:
            keep = tempfile.TemporaryDirectory(prefix="land-demo-")
            a.repo, a.branches, a.base = demo(keep.name), ["orders", "coupons", "tidy"], "main"
        git = Git(a.repo)
        base = git.commit(a.base)
        tasks = overlap = None
        if a.plan:
            sys.path.insert(0, str(Path(__file__).resolve().parent))
            import plan_check
            try:
                raw = Path(a.plan).read_bytes()
                plan = plan_check.parse(raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig"))
            except (OSError, UnicodeError) as e:
                raise Stop(f"the plan could not be read: {e}")
            errors = plan_check.check(plan)[0]
            if errors:
                raise Stop(f"the plan has {len(errors)} error(s). Run plan_check.py check first: {errors[0]}")
            tasks, overlap = plan["tasks"], plan_check.overlaps
        names = list(a.branches)
        if a.worktrees:
            names += [w["branch"].replace("refs/heads/", "", 1) for w in worktrees(git) if w.get("branch")]
        branches = []
        for n in dict.fromkeys(names):
            task, _, name = n.rpartition("=") if tasks is not None else ("", "", n)
            if tasks is not None and task not in tasks:
                raise Stop(f"write each branch as TASK=BRANCH, with a task of the plan: {n}")
            if a.worktrees and git.commit(name) == base:
                continue
            if name != a.base:
                branches.append(Branch(git, f"{task} ({name})" if task else name, name, base, task))
        if not branches:
            raise Stop("no branch to check. Name them, or use --worktrees")
        stop, see, open_ = look(git, a.base, branches, tasks, overlap)
        more, more_open = loose(git, branches)
        if a.worktrees:
            for w in worktrees(git):
                if "detached" in w:
                    more_open.append(f"the worktree {Path(w['worktree']).name} is on no branch")
        if tasks is not None:
            seen = {b.task for b in branches}
            open_ += [f"{t}: no branch was given" for t in tasks if tasks[t]["writes"] and t not in seen]
        return report(a.base, branches, more + stop, see, open_ + more_open)
    except Stop as e:
        print(f"land_check: nothing was checked: {shown(str(e))}", file=sys.stderr)
        return 2
    except subprocess.CalledProcessError as e:
        print(f"land_check: the demo could not be made: {e}", file=sys.stderr)
        return 2
    finally:
        if keep:
            keep.cleanup()


if __name__ == "__main__":
    sys.exit(main())
