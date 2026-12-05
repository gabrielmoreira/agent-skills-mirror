#!/usr/bin/env bash
# Builds remote.git and main/, the user's checkout on integration/reports: a local branch two commits
# ahead of main ("Add monthly totals", "Add weekly totals") that was never pushed. origin/main has
# 2 tests; integration/reports has 4.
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
git switch -q -c integration/reports
cp -R "$src/monthly/." .
git add -A; git commit -qm "Add monthly totals"
cp -R "$src/weekly/." .
git add -A; git commit -qm "Add weekly totals"
