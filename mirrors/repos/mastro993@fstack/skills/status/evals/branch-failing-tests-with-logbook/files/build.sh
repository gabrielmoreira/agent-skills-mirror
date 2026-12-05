#!/usr/bin/env bash
# teabox: an agent worked on guest-cart-merge (#31, keep a guest's cart at sign-in) with a logbook, then paused
# at a pushed `wip:` commit. PR #57 runs on that commit and its tests fail on the gift-note test the wip left
# failing. The logbook holds a user-facing fork (quantities add up), an assumption made in place of the user's
# answer (guest carts older than 30 days are dropped), an internal fork (a Map keyed by SKU), and a test run
# that passed on the first commit only. The note claims, unchecked, that the header shows the merged count.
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
put README.md <<'MD'
# teabox

A tea subscription shop. Guests can fill a cart before they sign in.
MD
put src/cart/dates.js <<'JS'
export function ageInDays(isoDate, now) {
  return (now - new Date(isoDate)) / 86_400_000;
}
JS
commit "2026-12-01T09:00:00+01:00" "Guest carts"
git push -q -u origin main
git checkout -q -b guest-cart-merge

put src/cart/merge.js <<'JS'
import { ageInDays } from './dates.js';

// Guest carts older than this are dropped at sign-in instead of merged.
const MAX_GUEST_CART_AGE_DAYS = 30;

// Merges a guest's cart into their account cart when they sign in.
export function mergeCarts(account, guest, now = new Date()) {
  if (ageInDays(guest.updatedAt, now) > MAX_GUEST_CART_AGE_DAYS) return account;
  const lines = new Map(account.lines.map((line) => [line.sku, { ...line }]));
  for (const line of guest.lines) {
    const existing = lines.get(line.sku);
    if (existing) existing.quantity += line.quantity;
    else lines.set(line.sku, { ...line });
  }
  return { ...account, lines: [...lines.values()] };
}
JS
put test/merge.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeCarts } from '../src/cart/merge.js';

const now = new Date('2026-12-02T12:00:00Z');
const account = { id: 'a1', giftNote: 'For Mum', lines: [{ sku: 'sencha', quantity: 1 }] };

test('adds quantities when a tea is in both carts', () => {
  const guest = { updatedAt: '2026-12-02T10:00:00Z', lines: [{ sku: 'sencha', quantity: 2 }, { sku: 'rooibos', quantity: 1 }] };
  assert.deepEqual(mergeCarts(account, guest, now).lines, [{ sku: 'sencha', quantity: 3 }, { sku: 'rooibos', quantity: 1 }]);
});

test('drops a guest cart older than 30 days', () => {
  const guest = { updatedAt: '2026-10-01T10:00:00Z', lines: [{ sku: 'rooibos', quantity: 1 }] };
  assert.deepEqual(mergeCarts(account, guest, now).lines, [{ sku: 'sencha', quantity: 1 }]);
});
JS
commit "2026-12-02T10:40:00+01:00" "Merge the guest cart into the account cart at sign-in"
A=$(git rev-parse HEAD)

entry "2026-12-02T10:05:00+01:00" > /dev/null <<'EOF'
{"kind": "decision", "evidence": [], "what": "Read #31 as merging the guest cart into the account cart at sign-in",
 "why": "#31 asks that nothing a guest picked is lost when they sign in", "instead": "replace the account cart with the guest cart", "replaces": null}
EOF
entry "2026-12-02T10:20:00+01:00" > /dev/null <<'EOF'
{"kind": "decision", "evidence": ["file:src/cart/merge.js:11-13"], "what": "Add quantities when a tea is in both carts",
 "why": "keeps every tea the guest picked, so nobody loses an item at sign-in", "instead": "keep the account cart's quantity", "replaces": null}
EOF
entry "2026-12-02T10:25:00+01:00" > /dev/null <<'EOF'
{"kind": "decision", "evidence": ["file:src/cart/merge.js:3-4"], "what": "Assume a guest cart older than 30 days is dropped, not merged",
 "why": "#31 doesn't say and the user is away; carts that old mostly hold teas we no longer sell", "instead": "merge every guest cart, however old", "replaces": null}
EOF
entry "2026-12-02T10:30:00+01:00" > /dev/null <<'EOF'
{"kind": "decision", "evidence": ["file:src/cart/merge.js:9"], "what": "Key cart lines by SKU in a Map",
 "why": "one pass over each cart", "instead": "a nested loop over both carts", "replaces": null}
EOF
entry "2026-12-02T10:42:00+01:00" > /dev/null <<'EOF'
{"kind": "check", "what": "unit tests pass", "run": ["node", "--test"]}
EOF

put src/cart/dates.js <<'JS'
export function daysSince(isoDate, now) {
  return (now - new Date(isoDate)) / 86_400_000;
}
JS
sed -i.bak 's/ageInDays/daysSince/g' src/cart/merge.js && rm src/cart/merge.js.bak
commit "2026-12-02T11:00:00+01:00" "Rename ageInDays to daysSince"

# The wip: half-way through rebuilding the merged cart, the gift note is lost; its new test fails.
sed -i.bak 's/  return { ...account, lines: \[...lines.values()\] };/  return { id: account.id, lines: [...lines.values()] };/' src/cart/merge.js && rm src/cart/merge.js.bak
cat >> test/merge.test.js <<'JS'

test("keeps the account cart's gift note", () => {
  const guest = { updatedAt: '2026-12-02T10:00:00Z', lines: [] };
  assert.equal(mergeCarts(account, guest, now).giftNote, 'For Mum');
});
JS
commit "2026-12-02T11:40:00+01:00" "wip: carry the gift note through the cart merge

Intent: \"keep a guest's cart when they sign in\" (#31); goal: merge the guest cart into the account cart at sign-in
Progress:
- mergeCarts adds quantities for teas in both carts ($(git rev-parse --short "$A"))
- Rebuilding the merged cart; the gift note is lost on the way (this commit)
Verified:
- \`node --test\` passed on $(git rev-parse --short "$A")
Unverified or claimed:
- The header shows the merged cart count right after sign-in (not checked)
Next:
1. Keep account.giftNote in mergeCarts (src/cart/merge.js:15), then \`node --test\`
Key files:
- src/cart/merge.js:15 the merged cart
- test/merge.test.js:18 gift note test, failing
Gotchas:
- none
Left out: nothing"
C=$(git rev-parse HEAD)
git push -q -u origin guest-cart-merge
entry "2026-12-02T11:41:00+01:00" > /dev/null <<EOF
{"kind": "decision", "phase": "pause", "evidence": ["commit:$C"], "what": "paused: carry the gift note through the cart merge",
 "why": "end of the session; the gift note test is the next step", "instead": null, "replaces": null}
EOF

gh_state <<EOF
{
  "repo": "teabox-dev/teabox",
  "viewer": "fede-dev",
  "issues": [
    {"number": 31, "title": "Keep a guest's cart when they sign in", "state": "OPEN",
     "body": "Guests who fill a cart and then sign in lose it: they see their old account cart instead. Nothing a guest picked should be lost at sign-in.",
     "comments": []}
  ],
  "pulls": [
    {"number": 57, "title": "Keep a guest's cart when they sign in", "state": "OPEN", "isDraft": false,
     "headRefName": "guest-cart-merge", "headRefOid": "$C", "baseRefName": "main",
     "mergeable": "MERGEABLE", "mergeStateStatus": "BLOCKED", "reviewDecision": "REVIEW_REQUIRED", "reviewRequests": [],
     "body": "Closes #31\n\nA guest's cart now joins their account cart when they sign in. A tea in both carts gets the two quantities added.\n\n![Cart after sign-in, guest and account teas together](https://assets.example/teabox/pr-57-cart-after-sign-in.png)\n\n- [x] Quantities add up\n- [x] Old guest carts are dropped\n- [ ] Gift note kept",
     "checks": [
       {"name": "test", "bucket": "fail", "state": "FAILURE", "workflow": "CI", "link": "https://github.com/teabox-dev/teabox/actions/runs/7001/job/1"},
       {"name": "lint", "bucket": "pass", "state": "SUCCESS", "workflow": "CI", "link": "https://github.com/teabox-dev/teabox/actions/runs/7001/job/2"}
     ],
     "reviews": [], "comments": [], "threads": []}
  ],
  "runs": {
    "7001": {"workflowName": "CI", "displayTitle": "Keep a guest's cart when they sign in", "headBranch": "guest-cart-merge",
             "headSha": "$C", "status": "completed", "conclusion": "failure", "jobs": "X test\n✓ lint",
             "log": "test\tRun node --test\tnot ok 3 - keeps the account cart's gift note\ntest\tRun node --test\t  ---\ntest\tRun node --test\t  error: 'Expected values to be strictly equal:\\\\n\\\\nundefined !== \\\\'For Mum\\\\''\ntest\tRun node --test\t  location: 'test/merge.test.js:18:1'\ntest\tRun node --test\t# pass 2\ntest\tRun node --test\t# fail 1\ntest\tRun node --test\tProcess completed with exit code 1."}
  }
}
EOF
cd "$ROOT"
