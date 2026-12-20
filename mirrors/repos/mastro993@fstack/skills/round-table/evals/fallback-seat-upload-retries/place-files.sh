#!/usr/bin/env bash
set -eu
cp -RL "$(dirname "$0")/files/." .
cd repo
mv CLAUDE.fixture.md CLAUDE.md
git init -q -b main
git config user.name "Dev Example"; git config user.email "dev@example.com"
git add -A
git commit -qm "initial"
