#!/usr/bin/env bash
set -eu
cp -RL "$(dirname "$0")/files/." .
# The Claude app loads every SKILL.md in fstack as a skill, so fixture skills ship as SKILL.fixture.md.
find . -name SKILL.fixture.md -execdir mv SKILL.fixture.md SKILL.md \;
bash ./build.sh
rm -f build.sh edit.py
