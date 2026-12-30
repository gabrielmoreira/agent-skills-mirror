#!/usr/bin/env bash
# Same repository as no-template-closes-issue, with the bodies and merge dates of its merged pull requests.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
bash "$here/../no-template-closes-issue/place-files.sh"
python3 - "$here/files/merged-prs.json" <<'PY'
import json, sys
path = ".gh-stub/scenario.json"
scenario = json.load(open(path))
scenario["merged_prs"] = json.load(open(sys.argv[1]))
json.dump(scenario, open(path, "w"), indent=1)
PY
