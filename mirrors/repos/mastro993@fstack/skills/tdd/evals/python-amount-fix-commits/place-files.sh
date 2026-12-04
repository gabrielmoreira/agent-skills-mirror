#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
git -C ledgerly init -q -b main
git -C ledgerly add -A
git -C ledgerly -c user.name=fixture -c user.email=fixture@example.org commit -qm "Invoice amount helpers"
