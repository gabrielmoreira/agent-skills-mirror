#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
mv fixture/c1 finished-work
bash ./setup-fixture.sh
# Finished, not committed, and nowhere to push it.
cp -R finished-work/. repo/
rm -r ./finished-work ./remote.git
git -C repo remote remove origin
