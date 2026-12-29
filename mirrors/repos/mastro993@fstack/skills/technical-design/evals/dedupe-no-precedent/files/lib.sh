# Helpers for build.sh, which builds the $REPO repo. Sourced from the sandbox root.
set -eu
ROOT=$(pwd)

# start_repo BRANCH: an empty repo at $REPO on BRANCH; cd into it.
start_repo() {
  git init -q -b "$1" "$ROOT/$REPO"
  cd "$ROOT/$REPO"
  git config user.name "repo-dev"; git config user.email "dev@example.com"
}

# put PATH: writes stdin to PATH in the repo, creating directories.
put() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

# commit MSG: commits everything.
commit() { git add -A; git commit -qm "$1"; }
