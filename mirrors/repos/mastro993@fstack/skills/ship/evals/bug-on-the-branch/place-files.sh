#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
bash ./setup-fixture.sh
# The user is halfway through a README section about something else.
printf '\n## Gift cards\n\nTODO: how a card is paid out\n' >> repo/README.md
