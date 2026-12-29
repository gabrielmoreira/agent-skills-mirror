#!/usr/bin/env bash
set -eu
here="$(dirname "$0")"
evals="$here/../../.."
bash "$evals/create-issues/evals/agreed-bug-updates-existing-issue/place-files.sh"
cp "$here/files/.gh-stub/state.json" .gh-stub/state.json
mkdir prototypes
cp "$evals/create-issues/evals/splits-spec-and-waits-for-approval/files/readwell/docs/prototypes/renew-confirm.html" prototypes/
sed -i.bak '/^<!-- Approved prototype/,/-->$/d' prototypes/renew-confirm.html
rm prototypes/renew-confirm.html.bak
