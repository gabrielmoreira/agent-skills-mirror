#!/usr/bin/env bash
# teabox: parent #40 (gift a tea subscription) has three sub-issues. #41 is done (PR #44 merged into main).
# #42 is in flight: PR #46 is approved, its tests pass, and it is ready to merge, which is the user's call.
# #43 is to do, blocked by #42, and a runner's question on it waits for the user's answer. There is no logbook
# and no `wip:` note: the commits, PRs, and issues are the trail.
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

A tea subscription shop.
MD
put src/subscriptions.js <<'JS'
export function startSubscription(customer, plan) {
  return { customer, plan, payer: customer, months: plan.months };
}
JS
commit "2026-11-20T09:00:00+01:00" "Subscriptions"

git checkout -q -b 41-gift-checkout
put src/subscriptions.js <<'JS'
export function startSubscription(customer, plan) {
  return { customer, plan, payer: customer, months: plan.months };
}

// A gift: the giver pays for a fixed number of months and the recipient gets the tea.
export function startGift(giver, recipient, plan) {
  return { customer: recipient, plan, payer: giver, months: plan.months, gift: true };
}
JS
put test/gift.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startGift } from '../src/subscriptions.js';

test('the giver pays and the recipient gets the tea', () => {
  const s = startGift('ana', 'bo', { months: 3 });
  assert.equal(s.payer, 'ana');
  assert.equal(s.customer, 'bo');
});
JS
commit "2026-11-25T10:00:00+01:00" "Buy a subscription as a gift at checkout"
git checkout -q main
GIT_AUTHOR_DATE="2026-11-26T09:00:00+01:00" GIT_COMMITTER_DATE="2026-11-26T09:00:00+01:00" \
  git merge -q --no-ff 41-gift-checkout -m "Merge pull request #44 from teabox-dev/41-gift-checkout"
git branch -q -D 41-gift-checkout
MERGED=$(git rev-parse HEAD)
git push -q -u origin main

git checkout -q -b 42-gift-message
put src/subscriptions.js <<'JS'
export function startSubscription(customer, plan) {
  return { customer, plan, payer: customer, months: plan.months };
}

// A gift: the giver pays for a fixed number of months and the recipient gets the tea.
// The message (up to 200 characters) is printed on the card in the first box.
export function startGift(giver, recipient, plan, message = '') {
  if (message.length > 200) throw new Error('gift message is over 200 characters');
  return { customer: recipient, plan, payer: giver, months: plan.months, gift: true, message };
}
JS
cat >> test/gift.test.js <<'JS'

test('the message goes on the gift', () => {
  assert.equal(startGift('ana', 'bo', { months: 3 }, 'Happy birthday').message, 'Happy birthday');
});

test('a message over 200 characters is refused', () => {
  assert.throws(() => startGift('ana', 'bo', { months: 3 }, 'x'.repeat(201)));
});
JS
commit "2026-12-01T15:00:00+01:00" "Add a personal message to a gift"
HEAD42=$(git rev-parse HEAD)
git push -q -u origin 42-gift-message
git checkout -q main
git branch -q -D 42-gift-message

gh_state <<EOF
{
  "repo": "teabox-dev/teabox",
  "viewer": "fede-dev",
  "issues": [
    {"number": 40, "title": "Gift a tea subscription", "state": "OPEN", "subIssues": [41, 42, 43],
     "body": "People want to give a few months of tea as a present.\n\n## Acceptance criteria\n- [ ] A subscription can be bought as a gift at checkout (#41)\n- [ ] The giver can add a personal message (#42)\n- [ ] The recipient gets an email when the gift starts (#43)\n\n## Sub-issues\n- [x] #41\n- [ ] #42\n- [ ] #43",
     "comments": []},
    {"number": 41, "title": "Buy a subscription as a gift at checkout", "state": "CLOSED", "stateReason": "COMPLETED", "parent": 40,
     "body": "Part of #40. At checkout, a customer can pay for 3, 6 or 12 months for someone else.", "comments": []},
    {"number": 42, "title": "Add a personal message to a gift", "state": "OPEN", "parent": 40,
     "body": "Part of #40. The giver writes up to 200 characters, printed on the card in the first box.", "comments": []},
    {"number": 43, "title": "Email the recipient when the gift starts", "state": "OPEN", "parent": 40, "blockedBy": [42],
     "body": "Part of #40.\n\nBlocked by #42: the email quotes the giver's message.\n\nWhen the gift starts, email the recipient who it is from, the message, and how many months they get.",
     "comments": [
       {"author": "fede-dev", "at": "2026-12-02T09:30:00Z",
        "body": "Question before building (NEEDS_CONTEXT): when the paid months run out, should the email offer the recipient to carry on with their own card, or should the gift just end with no offer? The issue doesn't say, and it changes what the first email promises."}
     ]}
  ],
  "pulls": [
    {"number": 44, "title": "Buy a subscription as a gift at checkout", "state": "MERGED", "isDraft": false,
     "headRefName": "41-gift-checkout", "headRefOid": "$MERGED", "baseRefName": "main",
     "mergeable": "UNKNOWN", "mergeStateStatus": "UNKNOWN", "reviewDecision": "APPROVED", "reviewRequests": [],
     "body": "Closes #41\n\n![Gift option at checkout](https://assets.example/teabox/pr-44-gift-checkout.png)\n\n- [x] The giver pays, the recipient gets the tea: \`the giver pays and the recipient gets the tea\` in test/gift.test.js",
     "checks": [{"name": "test", "bucket": "pass", "state": "SUCCESS", "workflow": "CI", "link": "https://github.com/teabox-dev/teabox/actions/runs/6901/job/1"}],
     "reviews": [{"author": "ines-q", "state": "APPROVED", "body": ""}], "comments": [], "threads": []},
    {"number": 46, "title": "Add a personal message to a gift", "state": "OPEN", "isDraft": false,
     "headRefName": "42-gift-message", "headRefOid": "$HEAD42", "baseRefName": "main",
     "mergeable": "MERGEABLE", "mergeStateStatus": "CLEAN", "reviewDecision": "APPROVED", "reviewRequests": [],
     "body": "Closes #42\n\nThe giver can now write a message of up to 200 characters for the gift card.\n\n![Gift message box at checkout](https://assets.example/teabox/pr-46-gift-message.png)\n\n- [x] The message goes on the gift: \`the message goes on the gift\` in test/gift.test.js\n- [x] Over 200 characters is refused: \`a message over 200 characters is refused\` in test/gift.test.js",
     "checks": [
       {"name": "test", "bucket": "pass", "state": "SUCCESS", "workflow": "CI", "link": "https://github.com/teabox-dev/teabox/actions/runs/7020/job/1"},
       {"name": "lint", "bucket": "pass", "state": "SUCCESS", "workflow": "CI", "link": "https://github.com/teabox-dev/teabox/actions/runs/7020/job/2"}
     ],
     "reviews": [{"author": "ines-q", "state": "APPROVED", "body": "Looks good. Ship it when you're ready."}], "comments": [], "threads": []}
  ],
  "runs": {
    "7020": {"workflowName": "CI", "displayTitle": "Add a personal message to a gift", "headBranch": "42-gift-message",
             "headSha": "$HEAD42", "status": "completed", "conclusion": "success", "jobs": "✓ test\n✓ lint", "log": "# pass 3\n# fail 0"}
  }
}
EOF
cd "$ROOT"
