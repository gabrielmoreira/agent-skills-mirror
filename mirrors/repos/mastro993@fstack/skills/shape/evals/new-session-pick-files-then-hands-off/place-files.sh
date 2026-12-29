#!/usr/bin/env bash
set -eu
bash "$(dirname "$0")/../issues-pick-plans-issues/place-files.sh"
cp "$(dirname "$0")/../../../create-issues/evals/splits-spec-and-waits-for-approval/files/bin/gh" bin/gh
