#!/usr/bin/env bash
set -eu
cp -RL "$(dirname "$0")/files/." .
bash ./build.sh
rm -f build.sh edit.py
