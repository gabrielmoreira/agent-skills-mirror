#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
git -C quotebook init -q -b main
git -C quotebook add -A
git -C quotebook -c user.name=fixture -c user.email=fixture@example.org commit -qm "Quotebook"
