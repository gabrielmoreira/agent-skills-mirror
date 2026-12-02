#!/usr/bin/env bash
set -eu
here=$(dirname "$0")
cp -R "$here/files/." .
cd repo
git init -q -b main
git config user.name "Desk Lead"
git config user.email "desk-lead@tally.example"
git add README.md
git commit -qm "docs: describe the config file"
git add tally/__init__.py tally/export.py
git commit -qm "feat(export): add a CSV export for daily totals"
git add tally/dates.py tests/test_dates.py
git commit -qm "fix(import): skip blank rows in uploaded files"
cp ../staged/dates.py tally/dates.py
cp ../staged/test_dates.py tests/test_dates.py
rm -rf ../staged
git add tally/dates.py tests/test_dates.py
