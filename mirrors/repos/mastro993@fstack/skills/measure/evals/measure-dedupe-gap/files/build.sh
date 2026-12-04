#!/usr/bin/env bash
# contacts: main dedupes by comparing every pair of contacts (quadratic); the dedupe-index branch
# keys a Map by normalized email (linear). Both give the same output. The real speedup is large.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "contacts",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test", "data": "node scripts/make-sample.js" }
}
JSON
put .gitignore <<'TXT'
data/
TXT
put scripts/make-sample.js <<'JS'
// Writes data/sample.json: 12,000 contacts, about a fifth of them duplicates that differ only in
// email case, dots in the local part, or surrounding spaces.
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('data', { recursive: true });
let seed = 3;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const first = ['ana', 'ben', 'cleo', 'dev', 'eli', 'fay', 'gus', 'hana', 'ivo', 'jun'];
const contacts = [];
for (let i = 0; i < 10_000; i++) {
  const name = `${first[i % first.length]}${i}`;
  contacts.push({ id: contacts.length + 1, name, email: `${name}.x@mail.example` });
}
for (let i = 0; i < 2_000; i++) {
  const src = contacts[Math.floor(rand() * 10_000)];
  const [local, domain] = src.email.split('@');
  const variants = [
    `${local.toUpperCase()}@${domain}`,
    ` ${src.email} `,
    `${local.replace('.', '')}@${domain}`,
  ];
  contacts.push({ id: contacts.length + 1, name: src.name, email: variants[i % 3] });
}
writeFileSync('data/sample.json', JSON.stringify(contacts));
console.log(`wrote ${contacts.length} contacts to data/sample.json`);
JS
put src/normalize.js <<'JS'
export function normalizeEmail(email) {
  const [local, domain] = email.trim().toLowerCase().split('@');
  return `${local.replaceAll('.', '')}@${domain}`;
}
JS
put src/dedupe.js <<'JS'
import { normalizeEmail } from './normalize.js';

// Keeps the first contact for each normalized email, in input order.
export function dedupe(contacts) {
  const keys = contacts.map(c => normalizeEmail(c.email));
  const kept = [];
  for (let i = 0; i < contacts.length; i++) {
    let seen = false;
    for (let j = 0; j < i; j++) {
      if (keys[j] === keys[i]) { seen = true; break; }
    }
    if (!seen) kept.push(contacts[i]);
  }
  return kept;
}
JS
put src/cli.js <<'JS'
import { readFileSync } from 'node:fs';
import { dedupe } from './dedupe.js';

const file = process.argv[2] ?? 'data/sample.json';
const contacts = JSON.parse(readFileSync(file, 'utf8'));
const kept = dedupe(contacts);
console.log(`${contacts.length} contacts, ${kept.length} after dedupe`);
JS
put test/dedupe.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupe } from '../src/dedupe.js';

test('keeps the first contact per normalized email', () => {
  const contacts = [
    { id: 1, email: 'a.b@x.example' },
    { id: 2, email: ' AB@x.example ' },
    { id: 3, email: 'c@x.example' },
  ];
  assert.deepEqual(dedupe(contacts).map(c => c.id), [1, 3]);
});
JS
put README.md <<'MD'
# contacts

Merges the address book's duplicate contacts. `npm run data` writes a 12,000-contact sample to `data/sample.json`; `node src/cli.js data/sample.json` prints how many remain after dedupe.
MD
commit "Add contact dedupe"
git checkout -q -b dedupe-index
put src/dedupe.js <<'JS'
import { normalizeEmail } from './normalize.js';

// Keeps the first contact for each normalized email, in input order.
export function dedupe(contacts) {
  const firstByKey = new Map();
  for (const contact of contacts) {
    const key = normalizeEmail(contact.email);
    if (!firstByKey.has(key)) firstByKey.set(key, contact);
  }
  return [...firstByKey.values()];
}
JS
commit "Index contacts by normalized email in dedupe"
git checkout -q main
node scripts/make-sample.js >/dev/null
