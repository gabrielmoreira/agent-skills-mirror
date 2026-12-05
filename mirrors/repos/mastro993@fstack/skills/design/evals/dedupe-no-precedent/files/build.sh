#!/usr/bin/env bash
# tallyline: a CLI that imports a day's event file (one JSON event per line) and appends totals.
# Partners resend overlapping files, so events get counted twice. Nothing in the code remembers
# events across runs: no precedent. ADR 0001 rules out npm dependencies (standard library only),
# ADR 0002 keeps state as plain files under state/. Volumes: up to 200k events a day, 5 years kept.
REPO=tallyline
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "tallyline",
  "private": true,
  "type": "module",
  "bin": { "tallyline": "src/cli.js" },
  "scripts": { "test": "node --test" }
}
JSON
put README.md <<'MD'
# tallyline

Imports partner event files and keeps running totals per account.

    node src/cli.js import incoming/2026-12-01.jsonl

Each line of an event file is one JSON event: `{"id": "evt_8f3a…", "account": "acc_12", "amount": 1250}`.
Event ids are unique per event, 32 hex characters after `evt_`. Partners send up to 200,000 events a
day, and we keep five years of history. Totals live in `state/totals.json`.
MD
put docs/adr/0001-standard-library-only.md <<'MD'
# 0001: Standard library only

tallyline runs on locked-down partner hosts where installing packages needs a security review, so it
uses Node's standard library and no npm dependencies.
MD
put docs/adr/0002-state-in-plain-files.md <<'MD'
# 0002: State lives in plain files under state/

All state is kept in files under `state/`, which operators back up by copying the folder. No server
process runs between imports.
MD
put src/cli.js <<'JS'
#!/usr/bin/env node
import { importFile } from './import.js';

const [command, file] = process.argv.slice(2);
if (command !== 'import' || !file) {
  console.error('usage: tallyline import <events.jsonl>');
  process.exit(2);
}
const { events, accounts } = await importFile(file);
console.log(`imported ${events} events into ${accounts} accounts`);
JS
put src/import.js <<'JS'
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { loadTotals, saveTotals } from './totals.js';

export async function importFile(file) {
  const totals = loadTotals();
  let events = 0;
  const lines = createInterface({ input: createReadStream(file) });
  for await (const line of lines) {
    if (!line.trim()) continue;
    const event = JSON.parse(line);
    totals[event.account] = (totals[event.account] ?? 0) + event.amount;
    events += 1;
  }
  saveTotals(totals);
  return { events, accounts: Object.keys(totals).length };
}
JS
put src/totals.js <<'JS'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const DIR = new URL('../state/', import.meta.url);
const FILE = new URL('totals.json', DIR);

export function loadTotals() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
}

export function saveTotals(totals) {
  mkdirSync(DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify(totals, null, 2));
}
JS
put test/import.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { importFile } from '../src/import.js';

test('adds amounts per account', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'tl-')), 'e.jsonl');
  writeFileSync(file, '{"id":"evt_1","account":"acc_t","amount":5}\n{"id":"evt_2","account":"acc_t","amount":7}\n');
  const { events } = await importFile(file);
  assert.equal(events, 2);
});
JS
put .gitignore <<'TXT'
state/
TXT
commit "Import partner event files into running totals"
