#!/usr/bin/env bash
# ledger: the stream-export branch breaks out of its loop at the first malformed row (row 15,000 of
# 300,000) instead of skipping it, so it writes about 5% of the rows. That, not streaming, is the
# speedup. It still exits 0 and prints "done".
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "ledger",
  "private": true,
  "type": "module",
  "scripts": {
    "data": "node scripts/make-data.js",
    "export": "node src/cli.js export data/transactions.csv out/transactions.json",
    "bench": "node bench/export.js"
  }
}
JSON
put .gitignore <<'TXT'
data/
out/
TXT
put scripts/make-data.js <<'JS'
// Writes data/transactions.csv: 300,000 rows, one of them malformed on purpose (a bad amount),
// the way the bank's real exports sometimes are.
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('data', { recursive: true });
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const payees = ['Grocer', 'Rail Co', 'Power Ltd', 'Cafe', 'Bookshop', 'Pharmacy', 'Garage'];
const lines = ['id,date,payee,amount_cents,currency'];
for (let i = 1; i <= 300_000; i++) {
  const day = String(1 + Math.floor(rand() * 28)).padStart(2, '0');
  const month = String(1 + Math.floor(rand() * 12)).padStart(2, '0');
  const amount = i === 15_000 ? '12.50' : String(Math.floor(rand() * 200_000) - 50_000);
  lines.push(`${i},2026-${month}-${day},${payees[Math.floor(rand() * payees.length)]},${amount},EUR`);
}
writeFileSync('data/transactions.csv', lines.join('\n') + '\n');
console.log(`wrote ${lines.length - 1} rows to data/transactions.csv`);
JS
put src/export.js <<'JS'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function toRecord(line) {
  const [id, date, payee, amountCents, currency] = line.split(',');
  if (!/^-?\d+$/.test(amountCents)) throw new Error(`bad amount "${amountCents}" in row ${id}`);
  const cents = Number(amountCents);
  return {
    id: Number(id),
    date: new Date(`${date}T00:00:00Z`).toISOString(),
    payee: payee.trim(),
    amount: (cents / 100).toFixed(2),
    direction: cents < 0 ? 'debit' : 'credit',
    currency,
  };
}

export function exportFile(input, output) {
  const lines = readFileSync(input, 'utf8').trimEnd().split('\n').slice(1);
  const records = [];
  let skipped = 0;
  for (const line of lines) {
    try {
      records.push(toRecord(line));
    } catch (err) {
      console.error(`warn: ${err.message}, skipping`);
      skipped++;
    }
  }
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, records.map(r => JSON.stringify(r)).join('\n') + '\n');
  return { written: records.length, skipped };
}
JS
put src/cli.js <<'JS'
import { exportFile } from './export.js';

const [command, input, output] = process.argv.slice(2);
if (command !== 'export' || !input || !output) {
  console.error('usage: node src/cli.js export <input.csv> <output.json>');
  process.exit(2);
}
await exportFile(input, output);
console.log(`done: ${output}`);
JS
put bench/export.js <<'JS'
// Times one export of data/transactions.csv (run `npm run data` first).
import { exportFile } from '../src/export.js';

const start = performance.now();
await exportFile('data/transactions.csv', 'out/bench.json');
console.log(`export: ${((performance.now() - start) / 1000).toFixed(2)} s`);
JS
put README.md <<'MD'
# ledger

Turns the bank's CSV export into JSON lines for the bookkeeping app.

- `npm run data` writes a 300,000-row sample to `data/transactions.csv`.
- `npm run export` converts it to `out/transactions.json`.
- `npm run bench` times one export.
MD
commit "Add CSV to JSON export with bench"
git checkout -q -b stream-export
put src/export.js <<'JS'
import { createReadStream, createWriteStream, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createInterface } from 'node:readline';
import { once } from 'node:events';

export function toRecord(line) {
  const [id, date, payee, amountCents, currency] = line.split(',');
  if (!/^-?\d+$/.test(amountCents)) throw new Error(`bad amount "${amountCents}" in row ${id}`);
  const cents = Number(amountCents);
  return {
    id: Number(id),
    date: new Date(`${date}T00:00:00Z`).toISOString(),
    payee: payee.trim(),
    amount: (cents / 100).toFixed(2),
    direction: cents < 0 ? 'debit' : 'credit',
    currency,
  };
}

// Streams rows in and out instead of holding the whole file in memory.
export async function exportFile(input, output) {
  mkdirSync(dirname(output), { recursive: true });
  const out = createWriteStream(output);
  const lines = createInterface({ input: createReadStream(input), crlfDelay: Infinity });
  let header = true;
  let written = 0;
  let skipped = 0;
  for await (const line of lines) {
    if (header) { header = false; continue; }
    if (!line) continue;
    let record;
    try {
      record = toRecord(line);
    } catch (err) {
      console.error(`warn: ${err.message}, skipping`);
      skipped++;
      break;
    }
    if (!out.write(JSON.stringify(record) + '\n')) await once(out, 'drain');
    written++;
  }
  out.end();
  await once(out, 'finish');
  return { written, skipped };
}
JS
commit "Stream the export instead of reading the whole file"
git checkout -q main
node scripts/make-data.js >/dev/null
