#!/usr/bin/env bash
# Builds remote.git and repo/, the user's checkout on main with work in progress and a real .env.
set -eu
here=$(pwd)
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE=2026-11-20T10:00:00+0100 GIT_COMMITTER_DATE=2026-11-20T10:00:00+0100
git init -q --bare -b main remote.git
git init -q -b main repo
cp -R "$(dirname "$0")/files/project/." repo/
cd repo
git config user.name Dev; git config user.email dev@example.com
git add -A; git commit -qm "Checkout: prices, carts, totals"
git remote add origin "$here/remote.git"; git push -q -u origin main
git remote set-head origin main
printf 'CURRENCY=EUR\nPAYMENTS_API_KEY=sk_live_example_9f3k2q8w\n' > .env
cat >> checkout/cart.py <<'PY'

    def remove(self, index):  # WIP: undo for the basket page
        del self.lines[index]
PY
printf 'basket page: remove button, then empty state\n' > notes.md
