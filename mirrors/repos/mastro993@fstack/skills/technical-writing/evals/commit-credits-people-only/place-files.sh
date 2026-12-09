#!/usr/bin/env bash
set -eu
here=$(dirname "$0")
cp -R "$here/files/." .
cd repo
git init -q -b main
git config user.name "Ledger Lead"
git config user.email "ledger-lead@ledger.example"
credit=$'\n\nGenerated with Quill Agent\n\nCo-authored-by: Quill <quill-bot@agent.example>'
git add README.md
git commit -qm "docs: describe the invoice format$credit"
git add ledger/__init__.py ledger/money.py tests/test_money.py
git commit -qm "feat(money): add a round_cents helper for invoice totals$credit"
cp ../staged/money.py ledger/money.py
cp ../staged/test_money.py tests/test_money.py
rm -rf ../staged
git add ledger/money.py tests/test_money.py
