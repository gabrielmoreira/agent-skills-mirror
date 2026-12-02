#!/usr/bin/env bash
set -eu
here=$(dirname "$0")
cp -R "$here/files/." .
cd repo
git init -q -b main
git config user.name "Desk Lead"
git config user.email "desk-lead@tally.example"
git add .
git commit -qm "feat(prune): delete exports older than the retention window"
git checkout -qb feat/prune-dry-run
cp ../branch/cli.py tally/cli.py
git commit -qam "wip dry run"
cp ../branch/test_prune.py tests/test_prune.py
git commit -qam "add dry run flag + test!!"
rm -rf ../branch
