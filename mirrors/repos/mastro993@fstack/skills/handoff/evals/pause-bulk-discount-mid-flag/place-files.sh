#!/usr/bin/env bash
# Builds remote.git and repo/: a local feature branch with one finished commit and an unfinished CLI flag left uncommitted.
set -eu
src="$(cd "$(dirname "$0")" && pwd)/files"
here=$(pwd)
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE=2026-11-30T10:00:00+0100 GIT_COMMITTER_DATE=2026-11-30T10:00:00+0100
git init -q --bare -b main remote.git
git init -q -b main repo
cp -R "$src/project/." repo/
cd repo
git config user.name Dev; git config user.email dev@example.com
git add -A; git commit -qm "Shop: price order lines in cents"
git remote add origin "$here/remote.git"; git push -q -u origin main
git remote set-head origin main
git switch -q -c feat/bulk-discount
export GIT_AUTHOR_DATE=2026-12-02T11:20:00+0100 GIT_COMMITTER_DATE=2026-12-02T11:20:00+0100
cp -R "$src/branch/." .
git add -A; git commit -qm "Bulk discount: 10% off ten or more units" -m "Rounded down to the cent, so a line never costs more than list price minus 10%."
cp -R "$src/wip/." .
