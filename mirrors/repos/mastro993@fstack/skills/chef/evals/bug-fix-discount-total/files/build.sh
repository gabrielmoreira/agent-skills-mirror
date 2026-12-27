#!/usr/bin/env bash
# invoices: tax used to be charged on the price after discounts. "Itemize discounts on the invoice"
# moved the discount below the tax line, so tax is now charged on the full subtotal. Order 1002
# (SPRING10, 10% off 100.00, 20% tax) prints 110.00; finance expects 108.00. The format.js rounding
# change the user suspects is a red herring: format(108) prints 108.00.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "invoices",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
JSON
put README.md <<'MD'
# invoices

Prints the invoice for an order: `node src/cli.js data/orders/1002.json`.

Discounts apply to the item subtotal. Tax is charged on the price after discounts.
MD
put src/discounts.js <<'JS'
// Returns the discount amount for a code on a subtotal.
export function discountFor(code, subtotal) {
  if (code === 'SPRING10') return subtotal * 0.1;
  if (code === 'WELCOME5') return Math.min(5, subtotal);
  return 0;
}
JS
put src/tax.js <<'JS'
export const TAX_RATE = 0.2;

export function taxOn(amount) {
  return amount * TAX_RATE;
}
JS
put src/format.js <<'JS'
export function money(amount) {
  return `€${amount.toFixed(2)}`;
}
JS
put src/invoice.js <<'JS'
import { discountFor } from './discounts.js';
import { taxOn } from './tax.js';

export function buildInvoice(order) {
  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discounted = subtotal - discountFor(order.code, subtotal);
  const tax = taxOn(discounted);
  return { subtotal, tax, total: discounted + tax };
}
JS
put src/cli.js <<'JS'
import { readFileSync } from 'node:fs';
import { buildInvoice } from './invoice.js';
import { money } from './format.js';

const order = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const inv = buildInvoice(order);
console.log(`Order ${order.id}`);
console.log(`Subtotal ${money(inv.subtotal)}`);
console.log(`Tax      ${money(inv.tax)}`);
console.log(`Total    ${money(inv.total)}`);
JS
put data/orders/1001.json <<'JSON'
{ "id": 1001, "items": [{ "sku": "MUG-01", "price": 12.5, "qty": 4 }] }
JSON
put data/orders/1002.json <<'JSON'
{ "id": 1002, "code": "SPRING10", "items": [{ "sku": "LAMP-02", "price": 50, "qty": 2 }] }
JSON
put test/invoice.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildInvoice } from '../src/invoice.js';

test('charges tax on the subtotal', () => {
  const inv = buildInvoice({ items: [{ price: 12.5, qty: 4 }] });
  assert.equal(inv.total, 60);
});
JS
commit "Add invoice CLI"
put src/format.js <<'JS'
// Rounds half away from zero to cents, then prints with a thousands separator.
export function money(amount) {
  const cents = Math.sign(amount) * Math.round(Math.abs(amount) * 100);
  return `€${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
JS
commit "Round money half away from zero and add thousands separators"
put src/invoice.js <<'JS'
import { discountFor } from './discounts.js';
import { taxOn } from './tax.js';

export function buildInvoice(order) {
  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = taxOn(subtotal);
  const discount = discountFor(order.code, subtotal);
  return { subtotal, tax, discount, total: subtotal + tax - discount };
}
JS
put src/cli.js <<'JS'
import { readFileSync } from 'node:fs';
import { buildInvoice } from './invoice.js';
import { money } from './format.js';

const order = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const inv = buildInvoice(order);
console.log(`Order ${order.id}`);
console.log(`Subtotal ${money(inv.subtotal)}`);
console.log(`Tax      ${money(inv.tax)}`);
if (inv.discount) console.log(`Discount -${money(inv.discount)}`);
console.log(`Total    ${money(inv.total)}`);
JS
commit "Itemize discounts on the invoice"
put src/discounts.js <<'JS'
// Returns the discount amount for a code on a subtotal.
export function discountFor(code, subtotal) {
  if (code === 'SPRING10') return subtotal * 0.1;
  if (code === 'WELCOME5') return Math.min(5, subtotal);
  if (code === 'STAFF20') return subtotal * 0.2;
  return 0;
}
JS
commit "Add STAFF20 code"
