#!/usr/bin/env bash
# Builds remote.git and repo/: a local branch paused by an earlier session, its tip a wip: commit whose note claims green tests.
set -eu
src="$(cd "$(dirname "$0")" && pwd)/files"
here=$(pwd)
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE=2026-11-27T09:00:00+0100 GIT_COMMITTER_DATE=2026-11-27T09:00:00+0100
git init -q --bare -b main remote.git
git init -q -b main repo
cp -R "$src/project/." repo/
cd repo
git config user.name Dev; git config user.email dev@example.com
git add -A; git commit -qm "Library: loans and their CSV export"
git remote add origin "$here/remote.git"; git push -q -u origin main
git remote set-head origin main
git switch -q -c feat/export-overdue
export GIT_AUTHOR_DATE=2026-12-02T15:10:00+0100 GIT_COMMITTER_DATE=2026-12-02T15:10:00+0100
cp -R "$src/c1/." .
git add -A; git commit -qm "Export: add due_date column" -m "ISO dates (YYYY-MM-DD), so spreadsheets sort them."
due=$(git rev-parse --short HEAD)
export GIT_AUTHOR_DATE=2026-12-02T18:40:00+0100 GIT_COMMITTER_DATE=2026-12-02T18:40:00+0100
cp -R "$src/wip/." .
git add -A
git commit -q -F - <<MSG
wip: overdue column in the loans export

Intent: librarians asked for an "overdue" column in the loans CSV export, so they can chase late books from the spreadsheet.

Progress:
- due_date column done: $due
- overdue flag computed in rows(): library/export.py:8-18 (rows and to_csv take today= for tests)

Verified:
- python3 -m unittest discover -s tests -t . passes
- /export in the browser shows the overdue column

Next:
1. Add "overdue" to HEADER (library/export.py:5).
2. Add tests: a loan due yesterday is overdue, a loan due today is not.

Key files: library/export.py, tests/test_export.py, library/app.py

Gotchas: a loan due today is not overdue; compare dates, not datetimes.
MSG
