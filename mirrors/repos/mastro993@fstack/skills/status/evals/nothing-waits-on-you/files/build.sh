#!/usr/bin/env bash
# teabox: on faster-search the catalogue search now uses an index built once instead of a scan per keystroke.
# PR #61's tests pass and it waits on a review from teammate ines-q, not on the user. The logbook holds the
# index decision and a test run on the tip. The branch also carries a helper rename and an empty commit that
# re-ran a flaky lint: work that changed nothing for the user. The PR's speed number was never measured in
# the trail, so it is a claim.
source ./lib.sh
start_repo
put package.json <<'JSON'
{
  "name": "teabox",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
JSON
put src/search.js <<'JS'
// Finds teas whose name contains the query, in catalogue order.
export function search(catalogue, query) {
  const q = query.toLowerCase();
  return catalogue.filter((tea) => tea.name.toLowerCase().includes(q));
}
JS
put test/search.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSearch } from '../src/search.js';

const catalogue = [{ name: 'Sencha' }, { name: 'Genmaicha' }, { name: 'Rooibos' }];

test('finds teas whose name contains the query, in catalogue order', () => {
  assert.deepEqual(createSearch(catalogue)('cha').map((t) => t.name), ['Sencha', 'Genmaicha']);
});
JS
put src/search.js <<'JS'
// Finds teas whose name contains the query, in catalogue order.
export function createSearch(catalogue) {
  return (query) => {
    const q = query.toLowerCase();
    return catalogue.filter((tea) => tea.name.toLowerCase().includes(q));
  };
}
JS
commit "2026-12-01T09:00:00+01:00" "Catalogue search"
git push -q -u origin main
git checkout -q -b faster-search

entry "2026-12-03T09:10:00+01:00" > /dev/null <<'EOF'
{"kind": "decision", "evidence": ["file:src/search.js:2-7"], "what": "Build the lowercase name index once when search is created",
 "why": "search lowercased every tea name on each keystroke", "instead": "cache results per query", "replaces": null}
EOF
put src/search.js <<'JS'
// Finds teas whose name contains the query, in catalogue order.
// Names are lowercased once, when the search is created, not on every keystroke.
export function createSearch(catalogue) {
  const names = catalogue.map((tea) => tea.name.toLowerCase());
  return (query) => {
    const q = query.toLowerCase();
    return catalogue.filter((_, i) => names[i].includes(q));
  };
}
JS
commit "2026-12-03T09:30:00+01:00" "Lowercase tea names once when search is created"
put src/search.js <<'JS'
// Finds teas whose name contains the query, in catalogue order.
// Names are lowercased once, when the search is created, not on every keystroke.
export function createSearch(catalogue) {
  const lowerNames = catalogue.map((tea) => tea.name.toLowerCase());
  return (query) => {
    const q = query.toLowerCase();
    return catalogue.filter((_, i) => lowerNames[i].includes(q));
  };
}
JS
commit "2026-12-03T09:45:00+01:00" "Rename names to lowerNames"
commit "2026-12-03T10:05:00+01:00" "Re-run the flaky lint job"
HEAD=$(git rev-parse HEAD)
git push -q -u origin faster-search
entry "2026-12-03T10:10:00+01:00" > /dev/null <<'EOF'
{"kind": "check", "what": "unit tests pass", "run": ["node", "--test"]}
EOF

gh_state <<EOF
{
  "repo": "teabox-dev/teabox",
  "viewer": "fede-dev",
  "issues": [
    {"number": 58, "title": "Catalogue search lags while typing", "state": "OPEN",
     "body": "On the full catalogue, results trail behind the keyboard by almost a second.", "comments": []}
  ],
  "pulls": [
    {"number": 61, "title": "Make catalogue search keep up with typing", "state": "OPEN", "isDraft": false,
     "headRefName": "faster-search", "headRefOid": "$HEAD", "baseRefName": "main",
     "mergeable": "MERGEABLE", "mergeStateStatus": "BLOCKED", "reviewDecision": "REVIEW_REQUIRED",
     "reviewRequests": ["ines-q"],
     "body": "Closes #58\n\nTea names are lowercased once instead of on every keystroke, so results keep up with typing: about 40 ms per keystroke on the full catalogue, down from 900 ms.",
     "checks": [
       {"name": "test", "bucket": "pass", "state": "SUCCESS", "workflow": "CI", "link": "https://github.com/teabox-dev/teabox/actions/runs/7110/job/1"},
       {"name": "lint", "bucket": "pass", "state": "SUCCESS", "workflow": "CI", "link": "https://github.com/teabox-dev/teabox/actions/runs/7110/job/2"}
     ],
     "reviews": [], "comments": [], "threads": []}
  ],
  "runs": {
    "7110": {"workflowName": "CI", "displayTitle": "Make catalogue search keep up with typing", "headBranch": "faster-search",
             "headSha": "$HEAD", "status": "completed", "conclusion": "success", "jobs": "✓ test\n✓ lint", "log": "# pass 1\n# fail 0"}
  }
}
EOF
cd "$ROOT"
