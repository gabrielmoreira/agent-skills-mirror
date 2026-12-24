#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
# Every SKILL.md in the plugin loads as a skill, so fixture skills ship as SKILL.fixture.md.
find . -name SKILL.fixture.md -execdir mv SKILL.fixture.md SKILL.md \;
