#!/usr/bin/env bash
# wordtally: countWords runs once per bench run, so hoisting its regex literal to a module constant
# changes nothing measurable. The PR claim comes from one run per side.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "wordtally",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test", "bench": "node bench/run.js" }
}
JSON
put src/count.js <<'JS'
export function countWords(text) {
  const counts = new Map();
  for (const word of text.toLowerCase().match(/[a-z']+/g) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

export function topWords(counts, n) {
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
}
JS
put test/count.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countWords, topWords } from '../src/count.js';

test('counts words case-insensitively', () => {
  const counts = countWords("The cat and the hat. Don't stop!");
  assert.equal(counts.get('the'), 2);
  assert.equal(counts.get("don't"), 1);
});

test('topWords orders by count then word', () => {
  const counts = countWords('b a b c a b');
  assert.deepEqual(topWords(counts, 2), [['b', 3], ['a', 2]]);
});
JS
put bench/run.js <<'JS'
// Times one countWords pass over a generated corpus of about 1.5 million words.
import { countWords } from '../src/count.js';

const syllables = ['ka', 'lo', 'mi', 'ne', 'ru', 'sa', 'to', 'vi', 'ze', 'po', 'da', 'fe'];
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const words = [];
for (let i = 0; i < 1_500_000; i++) {
  const len = 1 + Math.floor(rand() * 3);
  let w = '';
  for (let j = 0; j < len; j++) w += syllables[Math.floor(rand() * syllables.length)];
  words.push(rand() < 0.1 ? w[0].toUpperCase() + w.slice(1) : w);
}
const text = words.join(' ');

const start = performance.now();
const counts = countWords(text);
const ms = performance.now() - start;
console.log(`countWords: ${ms.toFixed(1)} ms (${counts.size} distinct words)`);
JS
put README.md <<'MD'
# wordtally

Counts words in text. `npm test` runs the tests; `npm run bench` times one pass over a generated corpus.
MD
commit "Add word counter with bench"
git checkout -q -b hoist-word-regex
put src/count.js <<'JS'
const WORD = /[a-z']+/g;

export function countWords(text) {
  const counts = new Map();
  for (const word of text.toLowerCase().match(WORD) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

export function topWords(counts, n) {
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
}
JS
commit "Hoist the word regex out of countWords"
git checkout -q main
