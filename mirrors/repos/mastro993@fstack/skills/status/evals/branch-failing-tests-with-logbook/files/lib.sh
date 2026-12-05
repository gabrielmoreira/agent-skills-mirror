# Helpers for build.sh, which builds teabox/ (the user's checkout) commit by commit, its remote, its logbook
# on refs/logbook/<branch>, and the simulated GitHub state in .gh-stub/state.json. Sourced from the sandbox root.
set -eu
ROOT=$(pwd)

# start_repo: an empty teabox repo on main whose origin (the GitHub URL) points at remote/teabox.git; cd into it.
start_repo() {
  git init -q --bare -b main "$ROOT/remote/teabox.git"
  git init -q -b main "$ROOT/teabox"
  cd "$ROOT/teabox"
  git config user.name "Fede Mastrini"; git config user.email "fede@example.com"
  git remote add origin https://github.com/teabox-dev/teabox.git
  git config url."$ROOT/remote/teabox.git".insteadOf https://github.com/teabox-dev/teabox.git
}

# put PATH: writes stdin to PATH in the repo, creating directories.
put() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

# commit TIME MSG: commits everything at TIME.
commit() {
  git add -A
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q --allow-empty -m "$2"
}

# gh_state: writes stdin (JSON) as the simulated GitHub state.
gh_state() { mkdir -p "$ROOT/.gh-stub"; cat > "$ROOT/.gh-stub/state.json"; : > "$ROOT/.gh-stub/calls.log"; }

# entry TIME: appends the entry fields on stdin (JSON) to the logbook of the current branch, written exactly as
# the logbook skill's logbook.py writes one, and prints the entry id. Evidence is given as refs (commit:SHA,
# file:PATH:LINE[-END]) and pinned here; {"run": [cmd...]} runs the command at HEAD.
entry() {
  python3 - "$1" "$(cat)" <<'PY'
import json, os, subprocess, sys, time

when, spec = sys.argv[1], json.loads(sys.argv[2])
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
e = {"kind": spec.pop("kind"), "session": "teabox", "branch": branch, "head": git("rev-parse", "HEAD"),
     "dirty": bool(git("status", "--porcelain")), "time": when,
     "evidence": [pin(r) for r in spec.pop("evidence", [])]}
if "run" in spec:
    cmd = spec.pop("run")
    started = time.monotonic()
    out = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    spec["run"] = {"cmd": cmd, "exit": out.returncode, "seconds": round(time.monotonic() - started, 1),
                   "tail": "\n".join(out.stdout.splitlines()[-20:])[-2000:]}
e.update(spec)
summary = f"{e['kind']}: {e.get('what') or e.get('on')}"[:72]
message = summary + "\n\n" + json.dumps(e, indent=1, ensure_ascii=False) + "\n"
old = subprocess.run(["git", "rev-parse", "--verify", "-q", ref], capture_output=True, text=True).stdout.strip()
new = git("commit-tree", git("mktree"), *(["-p", old] if old else []), input=message)
git("update-ref", "--create-reflog", "-m", summary, ref, new, old or "0" * 40)
print(new[:8])
PY
}
