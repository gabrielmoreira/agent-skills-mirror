#!/usr/bin/env bash
# Builds remote.git, main/ (the user's checkout), and work/: a fresh worktree the harness made for
# this session from origin/main. A teammate then lands "Add monthly totals" on the remote, so work/
# is one commit behind the up-to-date default branch until it fetches.
set -eu
here=$(pwd); src="$(cd "$(dirname "$0")" && pwd)/files"
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE=2026-11-20T10:00:00+0100 GIT_COMMITTER_DATE=2026-11-20T10:00:00+0100
git init -q --bare -b main remote.git
git init -q -b main main
cp -R "$src/project/." main/
cd main
git config user.name Dev; git config user.email dev@example.com
git add -A; git commit -qm "Daily sales totals"
git remote add origin "$here/remote.git"; git push -q -u origin main
git remote set-head origin main
git worktree add -q -b session/csv-export "$here/work" origin/main
cd "$here"
git clone -q remote.git teammate
cp -R "$src/next/." teammate/
git -C teammate add -A
git -C teammate commit -qm "Add monthly totals"
git -C teammate push -q origin main
rm -rf teammate
