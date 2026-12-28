#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
git -C readwell init -q -b main
git -C readwell add -A
git -C readwell -c user.name=fixture -c user.email=fixture@example.org commit -qm "Readwell"
