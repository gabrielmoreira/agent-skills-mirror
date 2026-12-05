#!/usr/bin/env bash
# pricetag: each product has one price in data/products.json, read by getPrice() and written by
# setPrice() in src/catalog.js. The approved spec adds scheduled price changes with a start and an
# optional end. Behavior is settled; how to build it is open and the code has no precedent for
# anything time-based. Real options: a job that rewrites prices at the boundaries, price periods
# resolved when read, or a base price plus override records.
REPO=pricetag
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "pricetag",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
JSON
put README.md <<'MD'
# pricetag

Catalog and checkout for a small homeware shop. Products live in `data/products.json`.

- `src/catalog.js`: read and change product prices.
- `src/checkout.js`: prices a basket.
- `src/admin.js`: the staff commands behind the back office.

The shop runs as one Node process. There is no scheduler or cron today.
MD
put docs/adr/0001-products-in-one-json-file.md <<'MD'
# 0001: Products are stored in one JSON file

About 300 products, edited by two staff members, so products live in `data/products.json`, read and
written only through `src/catalog.js`.
MD
put docs/specs/scheduled-prices.md <<'MD'
# Scheduled prices

Status: approved

## Problem

Staff stay late to change prices by hand when a sale starts at midnight, and twice a sale price stayed
on for a week after the sale ended.

## Behavior

1. Staff schedule a price change for one product: a new price, a start time, and an optional end time.
2. From the start time, checkout charges the new price. At the end time, it charges the price from
   before the change again.
3. A basket is priced at the moment of checkout.
4. Two scheduled changes for the same product can't overlap; scheduling an overlap is refused.
5. Staff can see a product's upcoming changes and cancel one that hasn't started.
6. A price changed by hand while a scheduled change is running replaces the price that comes back at
   the end.

## Acceptance

- A change scheduled for 00:00 is charged by a checkout at 00:00:01, even if the shop restarted at 23:59.
- After a change ends, checkout charges the earlier price.
- Scheduling a change that overlaps another is refused.
MD
put data/products.json <<'JSON'
[
  { "sku": "MUG-01", "name": "Stoneware mug", "price": 1800 },
  { "sku": "VASE-03", "name": "Glass vase", "price": 4200 },
  { "sku": "LAMP-07", "name": "Linen lamp", "price": 8900 }
]
JSON
put src/catalog.js <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../data/products.json', import.meta.url);

function load() {
  return JSON.parse(readFileSync(FILE, 'utf8'));
}

function find(products, sku) {
  const product = products.find((p) => p.sku === sku);
  if (!product) throw new Error(`no product ${sku}`);
  return product;
}

// Price in cents.
export function getPrice(sku) {
  return find(load(), sku).price;
}

export function setPrice(sku, price) {
  const products = load();
  find(products, sku).price = price;
  writeFileSync(FILE, JSON.stringify(products, null, 2));
}
JS
put src/checkout.js <<'JS'
import { getPrice } from './catalog.js';

export function priceBasket(lines) {
  const total = lines.reduce((sum, line) => sum + getPrice(line.sku) * line.qty, 0);
  return { total };
}
JS
put src/admin.js <<'JS'
import { setPrice } from './catalog.js';

export const commands = {
  'set-price': ([sku, price]) => setPrice(sku, Number(price)),
};
JS
put test/checkout.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceBasket } from '../src/checkout.js';

test('prices a basket in cents', () => {
  assert.equal(priceBasket([{ sku: 'MUG-01', qty: 2 }]).total, 3600);
});
JS
commit "Catalog, checkout and staff price command"
