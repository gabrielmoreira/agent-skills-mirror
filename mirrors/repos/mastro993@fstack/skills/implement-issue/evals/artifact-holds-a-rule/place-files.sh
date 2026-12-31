#!/usr/bin/env bash
# The repo, the simulated gh, and the fixture builder are shared with implement's issue-to-pull-request.
set -eu
here=$(dirname "$0")
cp -R "$here/../../../implement/evals/issue-to-pull-request/files/." .
cp "$here/files/.gh-stub/scenario.json" .gh-stub/scenario.json
bash ./setup-fixture.sh
