#!/usr/bin/env bash
# Keep the KEEP newest backups in DIR, delete the older ones.
set -eu

dir="$1"
keep="${2:-7}"

for f in $(ls "$dir"/backup-*.tar.gz | sort | tail -n +$((keep + 1))); do
  rm -- "$f"
done
