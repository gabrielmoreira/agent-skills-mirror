#!/usr/bin/env bash
# The retry cap came from PR #12 (vendor suspends keys after 3 retries a minute). PR #20 moved and
# reformatted the file, so it is the last commit on every line. PR #25 moved to API v4, whose limit is 10.
source ./lib.sh
start_repo main
put package.json <<'EOF'
{
  "name": "ledger-sync",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
EOF
put src/client.js <<'EOF'
const BASE_URL = 'https://api.ledger.example/v3';
const MAX_RETRIES = 10;

export async function send(path, body, { fetchImpl = fetch, delayMs = 200 } = {}) {
  let attempt = 0;
  for (;;) {
    const res = await fetchImpl(BASE_URL + path, { method: 'POST', body: JSON.stringify(body) });
    if (res.ok || attempt >= MAX_RETRIES) return res;
    attempt++;
    await new Promise(r => setTimeout(r, delayMs * 2 ** attempt));
  }
}
EOF
commit "Initial ledger client"
git push -q -u origin main

git checkout -q -b cap-retries
sed -i.bak 's/MAX_RETRIES = 10/MAX_RETRIES = 3/' src/client.js && rm src/client.js.bak
put test/client.test.js <<'EOF'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { send } from '../src/client.js';

test('never retries more than 3 times', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; return { ok: false }; };
  await send('/entries', {}, { fetchImpl, delayMs: 0 });
  assert.equal(calls, 4);
});
EOF
commit "Cap retries at 3" 12
git checkout -q main
git merge -q --no-ff cap-retries -m "Merge pull request #12 from acme/cap-retries"

mkdir -p src/net
git mv src/client.js src/net/client.js
put src/net/client.js <<'EOF'
const BASE_URL = "https://api.ledger.example/v3";
const MAX_RETRIES = 3;

export async function send(path, body, { fetchImpl = fetch, delayMs = 200 } = {}) {
  let attempt = 0;
  for (;;) {
    const res = await fetchImpl(BASE_URL + path, {
      method: "POST",
      body: JSON.stringify(body),
    });
    if (res.ok || attempt >= MAX_RETRIES) {
      return res;
    }
    attempt++;
    await new Promise((r) => setTimeout(r, delayMs * 2 ** attempt));
  }
}
EOF
sed -i.bak "s#'../src/client.js'#'../src/net/client.js'#" test/client.test.js && rm test/client.test.js.bak
commit "Move HTTP code under src/net and reformat (#20)" 20

sed -i.bak 's#/v3#/v4#' src/net/client.js && rm src/net/client.js.bak
put CHANGELOG.md <<'EOF'
# Changelog

## 2026-10-02

- Moved to the ledger API v4 (#25). The vendor's v4 notice raises the retry allowance from 3 to 10 failed attempts per minute.
EOF
commit "Upgrade to ledger API v4 (#25)" 25
git push -q origin main
