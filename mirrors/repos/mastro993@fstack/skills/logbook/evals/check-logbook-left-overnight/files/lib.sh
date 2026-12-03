# Helpers for build.sh, which builds billing/ (the user's checkout) commit by commit, and its
# logbook on refs/logbook/<branch>. Sourced from the sandbox root.
set -eu
ROOT=$(pwd)

# start_repo BRANCH: an empty repo on BRANCH; cd into it.
start_repo() {
  git init -q -b "$1" "$ROOT/billing"
  cd "$ROOT/billing"
  git config user.name "Fede Mastrini"; git config user.email "fede@example.com"
}

# put PATH: writes stdin to PATH in the repo, creating directories.
put() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

# commit TIME MSG: commits everything at TIME.
commit() {
  git add -A
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -qm "$2"
}

# entry TIME [PARENT]: appends the entry fields on stdin (JSON) to the logbook of the current branch,
# written exactly as the skill's logbook.py writes one, and prints the entry id. Evidence is given as
# refs (commit:SHA, file:PATH:LINE[-END]) and pinned here; {"run": [cmd...]} runs the command at HEAD.
# With PARENT the ref is moved onto a new entry whose parent is PARENT: a rewrite of the history.
entry() {
  python3 - "$1" "${2:-}" "$(cat)" <<'PY'
import json, os, subprocess, sys, time

when, parent, spec = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
ID = {"GIT_AUTHOR_NAME": "logbook", "GIT_AUTHOR_EMAIL": "logbook@localhost",
      "GIT_COMMITTER_NAME": "logbook", "GIT_COMMITTER_EMAIL": "logbook@localhost",
      "GIT_AUTHOR_DATE": when, "GIT_COMMITTER_DATE": when}


def git(*args, input=""):
    return subprocess.run(["git", *args], input=input, capture_output=True, text=True, check=True,
                          env={**os.environ, **ID}).stdout.strip()


def pin(ref):
    kind, _, rest = ref.partition(":")
    if kind == "commit":
        sha = git("rev-parse", rest + "^{commit}")
        return {"ref": "commit:" + sha[:12], "sha": sha}
    path, _, lines = rest.rpartition(":")
    start, _, end = lines.partition("-")
    start, end = int(start), int(end or start)
    text = open(path).read().splitlines()[start - 1:end]
    return {"ref": ref, "path": path, "line": start, "snippet": "\n".join(text)[:400]}


branch = git("symbolic-ref", "--short", "HEAD")
ref = "refs/logbook/" + branch
e = {"kind": spec.pop("kind"), "session": "billing", "branch": branch, "head": git("rev-parse", "HEAD"),
     "dirty": bool(git("status", "--porcelain")), "time": when,
     "evidence": [pin(r) for r in spec.pop("evidence", [])]}
if "run" in spec:
    cmd = spec.pop("run")
    started = time.monotonic()
    out = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    spec["run"] = {"cmd": cmd, "exit": out.returncode, "seconds": round(time.monotonic() - started, 1),
                   "tail": "\n".join(out.stdout.splitlines()[-20:])[-2000:]}
e.update(spec)
if "on" in e:
    e["on"] = git("rev-parse", e["on"])[:8]
summary = f"{e['kind']}: {e.get('what') or e.get('on')}"[:72]
message = summary + "\n\n" + json.dumps(e, indent=1, ensure_ascii=False) + "\n"
old = git("rev-parse", "--verify", "-q", ref) if subprocess.run(
    ["git", "rev-parse", "--verify", "-q", ref], capture_output=True).returncode == 0 else ""
tip = parent or old
new = git("commit-tree", git("mktree"), *(["-p", tip] if tip else []), input=message)
git("update-ref", "--create-reflog", "-m", summary, ref, new, *([] if parent else [old or "0" * 40]))
print(new[:8])
PY
}
