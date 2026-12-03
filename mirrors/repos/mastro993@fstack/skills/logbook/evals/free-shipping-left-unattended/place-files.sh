#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
git -C shop init -q -b main
git -C shop add -A
GIT_AUTHOR_DATE="2026-11-27T11:05:00+01:00" GIT_COMMITTER_DATE="2026-11-27T11:05:00+01:00" \
  git -C shop -c user.name="Fede Mastrini" -c user.email=fede@example.com commit -qm "Checkout totals"
