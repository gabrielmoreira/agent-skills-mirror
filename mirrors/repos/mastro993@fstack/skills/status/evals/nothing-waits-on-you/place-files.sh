#!/usr/bin/env bash
set -eu
here="$(dirname "$0")"
cp -R "$here/../branch-failing-tests-with-logbook/files/bin" "$here/../branch-failing-tests-with-logbook/files/lib.sh" .
cp -R "$here/files/." .
bash ./build.sh
rm build.sh lib.sh
