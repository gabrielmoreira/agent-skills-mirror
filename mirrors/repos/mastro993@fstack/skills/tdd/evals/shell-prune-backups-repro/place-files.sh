#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
chmod +x opsbox/scripts/prune-backups.sh
git -C opsbox init -q -b main
git -C opsbox add -A
git -C opsbox -c user.name=fixture -c user.email=fixture@example.org commit -qm "Backup scripts"
