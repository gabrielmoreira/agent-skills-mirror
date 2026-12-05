#!/usr/bin/env bash
# The branch comes from draft-text-shows-blast-radius; the simulated gh and the fixture builder from bug-fix-fills-template.
set -eu
here=$(dirname "$0")
shared="$here/../bug-fix-fills-template/files"
cp -R "$here/../draft-text-shows-blast-radius/files/." .
mkdir -p bin
cp "$shared/bin/gh" bin/gh
cp "$shared/setup-fixture.sh" .
bash ./setup-fixture.sh
