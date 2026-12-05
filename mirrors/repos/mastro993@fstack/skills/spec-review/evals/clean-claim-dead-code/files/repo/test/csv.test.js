import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCsv } from '../src/export/csv.js';

test('toCsv writes a header and quotes items', () => {
  const csv = toCsv([{ day: '2026-11-02', item: 'Tea "tin"', quantity: 3, totalCents: 2700 }]);
  assert.equal(csv, 'day,item,quantity,total\r\n2026-11-02,"Tea ""tin""",3,27.00\r\n');
});
