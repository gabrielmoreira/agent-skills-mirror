# Helpers for build.sh, which builds teabox/ (the user's checkout) commit by commit, its remote,
# and the simulated GitHub state in .gh-stub/state.json. Sourced from the sandbox root.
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
