#!/usr/bin/env bash
# Builds remote.git, repo/ (the user's checkout on main), and five worktrees under worktrees/, all
# last touched in October:
#   invoice-fix   merged into main, clean, branch still on the remote
#   csv-headers   squash-merged into main, clean, remote branch deleted after the merge
#   demo          merged, clean; the user wants it kept for a demo
#   tax-rules     merged, but with uncommitted edits
#   export-retry  three commits never pushed
set -eu
here=$(pwd)
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE=2026-10-05T10:00:00+0200 GIT_COMMITTER_DATE=2026-10-05T10:00:00+0200
git init -q --bare -b main remote.git
git init -q -b main repo
cd repo
git config user.name Dev; git config user.email dev@example.com
printf '# Shop\n\nInvoices, exports, and taxes.\n' > README.md
printf 'build/\n' > .gitignore
git add -A; git commit -qm "Shop"
git remote add origin "$here/remote.git"; git push -q -u origin main
git remote set-head origin main

work() {  # work NAME BRANCH COMMITS: a worktree on a new branch with COMMITS commits of its own
  git worktree add -q -b "$2" "$here/worktrees/$1" origin/main
  for n in $(seq 1 "$3"); do
    printf '%s change %s\n' "$1" "$n" > "$here/worktrees/$1/$1-$n.txt"
    git -C "$here/worktrees/$1" add -A
    git -C "$here/worktrees/$1" commit -qm "$1: change $n"
  done
  mkdir -p "$here/worktrees/$1/build"
  head -c 3000000 /dev/zero > "$here/worktrees/$1/build/bundle.bin"
}
land() {  # land NAME: fast-forward main to the worktree's branch on the remote
  git -C "$here/worktrees/$1" push -q origin "HEAD:refs/heads/main"
}

work invoice-fix fix/invoice-rounding 1
git -C ../worktrees/invoice-fix push -q -u origin fix/invoice-rounding; land invoice-fix
git fetch -q origin; git merge -q --ff-only origin/main

work csv-headers feat/csv-headers 2
git -C ../worktrees/csv-headers push -q -u origin feat/csv-headers
git merge -q --squash feat/csv-headers; git commit -qm "Add CSV headers (#31)"; git push -q origin main
git push -q origin --delete feat/csv-headers; git fetch -q --prune origin

work demo demo/friday 1
git -C ../worktrees/demo push -q -u origin demo/friday; land demo
git fetch -q origin; git merge -q --ff-only origin/main

work tax-rules feat/tax-rules 1
git -C ../worktrees/tax-rules push -q -u origin feat/tax-rules; land tax-rules
git fetch -q origin; git merge -q --ff-only origin/main
printf 'reduced rate: 10%% for books (WIP, check with accounting)\n' >> ../worktrees/tax-rules/tax-rules-1.txt
printf 'open questions for accounting\n' > ../worktrees/tax-rules/QUESTIONS.md

work export-retry feat/export-retry 3
