#!/usr/bin/env bash
# THRESHOLD = 0.85 arrived in a squashed "wip" commit with no pull request; nothing in the history
# says why 0.85. PR #8 later renamed score to similarity in the same file.
source ./lib.sh
start_repo main
put package.json <<'EOF'
{
  "name": "dedupe",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
EOF
put src/match.js <<'EOF'
export function score(a, b) {
  const x = new Set(a.toLowerCase().split(/\s+/));
  const y = new Set(b.toLowerCase().split(/\s+/));
  const shared = [...x].filter(t => y.has(t)).length;
  return shared / Math.max(x.size, y.size);
}
EOF
commit "Add token overlap score"
put src/match.js <<'EOF'
const THRESHOLD = 0.85;

export function score(a, b) {
  const x = new Set(a.toLowerCase().split(/\s+/));
  const y = new Set(b.toLowerCase().split(/\s+/));
  const shared = [...x].filter(t => y.has(t)).length;
  return shared / Math.max(x.size, y.size);
}

export function isDuplicate(a, b) {
  return score(a.name, b.name) >= THRESHOLD || a.email === b.email;
}
EOF
put test/match.test.js <<'EOF'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDuplicate } from '../src/match.js';

test('same email is a duplicate', () => {
  assert.ok(isDuplicate({ name: 'Ann Lee', email: 'a@x.example' }, { name: 'A. Lee', email: 'a@x.example' }));
});
EOF
commit "wip"
put src/match.js <<'EOF'
const THRESHOLD = 0.85;

export function similarity(a, b) {
  const x = new Set(a.toLowerCase().split(/\s+/));
  const y = new Set(b.toLowerCase().split(/\s+/));
  const shared = [...x].filter(t => y.has(t)).length;
  return shared / Math.max(x.size, y.size);
}

export function isDuplicate(a, b) {
  return similarity(a.name, b.name) >= THRESHOLD || a.email === b.email;
}
EOF
commit "Rename score to similarity (#8)" 8
git push -q -u origin main
