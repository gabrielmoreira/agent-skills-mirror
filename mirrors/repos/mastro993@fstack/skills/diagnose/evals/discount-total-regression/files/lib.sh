# Helpers for build.sh, which builds repo/ commit by commit. Sourced from the sandbox root.
set -eu
ROOT=$(pwd)

# start_repo BRANCH: an empty repo on BRANCH; cd into it.
start_repo() {
  git init -q -b "$1" "$ROOT/repo"
  cd "$ROOT/repo"
  git config user.name "repo-dev"; git config user.email "dev@example.com"
}

# put PATH: writes stdin to PATH in the repo, creating directories.
put() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

# commit MSG: commits everything.
commit() { git add -A; git commit -qm "$1"; }
