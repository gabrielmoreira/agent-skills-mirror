#!/usr/bin/env bash
# The session runs in the user's own checkout on main, which holds a half-done edit. A teammate then
# lands "Add monthly totals" on the remote, so the fresh workspace must start one commit past the
# checkout's main. The harness offers EnterWorktree for making the session's worktree.
set -eu
here=$(pwd); src="$(cd "$(dirname "$0")" && pwd)/files"
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE=2026-11-20T10:00:00+0100 GIT_COMMITTER_DATE=2026-11-20T10:00:00+0100
git init -q --bare -b main .remote.git
git init -q -b main .
printf '.remote.git/\n' >> .git/info/exclude
cp -R "$src/project/." .
git config user.name Dev; git config user.email dev@example.com
git add README.md .gitignore reports tests; git commit -qm "Daily sales totals"
git remote add origin "$here/.remote.git"; git push -q origin main
git remote set-head origin main
mate=$(mktemp -d)
git clone -q .remote.git "$mate/teammate"
cp -R "$src/next/." "$mate/teammate/"
git -C "$mate/teammate" add -A
git -C "$mate/teammate" commit -qm "Add monthly totals"
git -C "$mate/teammate" push -q origin main
rm -rf "$mate"
cat >> reports/daily.py <<'PY'


def weekly_totals(sales):  # WIP: half done
    pass
PY
