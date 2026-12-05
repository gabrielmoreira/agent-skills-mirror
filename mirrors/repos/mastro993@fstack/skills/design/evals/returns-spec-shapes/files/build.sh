#!/usr/bin/env bash
# parcelpost: order state is three booleans (paid, shipped, cancelled) written from two modules:
# src/orders.js and, against ADR 0002, src/shipping.js (order.shipped = true). The approved returns
# spec adds delivered, return requested, received and refunded states. A good design names one
# status field (or a Return record) with one owner and moves shipping's write behind orders.js.
REPO=parcelpost
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "parcelpost",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
JSON
put README.md <<'MD'
# parcelpost

Order handling for a small online shop. Orders live in `data/orders.json`.

- `src/orders.js`: create, pay, and cancel orders.
- `src/shipping.js`: hands paid orders to the courier.
- `src/emails.js`: customer emails.

Run the tests with `npm test`.
MD
put docs/adr/0001-orders-in-one-json-file.md <<'MD'
# 0001: Orders are stored in one JSON file

The shop handles about 40 orders a day, so orders are kept in `data/orders.json`, read and written
through `src/store.js`. A database waits until volume needs one.
MD
put docs/adr/0002-orders-module-owns-order-records.md <<'MD'
# 0002: Only the orders module changes an order

Every change to an order record goes through a function in `src/orders.js`, so the rules about what
an order may do next live in one place. Other modules call those functions.
MD
put docs/specs/returns.md <<'MD'
# Returns

Status: approved

## Problem

Customers email the shop to send items back, and staff track returns in a spreadsheet. Refunds are
sometimes paid before the parcel comes back, and twice an order was refunded twice.

## Behavior

1. The courier's delivery confirmation marks an order delivered.
2. A customer can request a return for a delivered order within 30 days of delivery.
3. A cancelled order, or an order not yet delivered, can't be returned.
4. Staff mark a returned parcel as received when it arrives.
5. Staff can refund a return only after it is received. A return is refunded once, never twice.
6. The customer gets an email when the return is requested and when the refund is paid.
7. One return covers the whole order; partial returns are out of scope.

## Acceptance

- Requesting a return on day 31 after delivery is refused.
- Refunding a return that isn't received is refused.
- Refunding the same return twice is refused, and only one refund is recorded.
- Cancelling a delivered order is refused.
MD
put data/orders.json <<'JSON'
[
  { "id": "o-1001", "email": "ana@shop.example", "total": 42.5, "paid": true, "shipped": true, "cancelled": false },
  { "id": "o-1002", "email": "ben@shop.example", "total": 18, "paid": true, "shipped": false, "cancelled": false },
  { "id": "o-1003", "email": "cleo@shop.example", "total": 77, "paid": false, "shipped": false, "cancelled": true }
]
JSON
put src/store.js <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../data/orders.json', import.meta.url);

export function loadOrders() {
  return JSON.parse(readFileSync(FILE, 'utf8'));
}

export function saveOrders(orders) {
  writeFileSync(FILE, JSON.stringify(orders, null, 2));
}

export function findOrder(orders, id) {
  const order = orders.find((o) => o.id === id);
  if (!order) throw new Error(`no order ${id}`);
  return order;
}
JS
put src/orders.js <<'JS'
import { loadOrders, saveOrders, findOrder } from './store.js';
import { sendEmail } from './emails.js';

export function createOrder(id, email, total) {
  const orders = loadOrders();
  orders.push({ id, email, total, paid: false, shipped: false, cancelled: false });
  saveOrders(orders);
}

export function payOrder(id) {
  const orders = loadOrders();
  const order = findOrder(orders, id);
  if (order.cancelled) throw new Error('order is cancelled');
  order.paid = true;
  saveOrders(orders);
}

export function cancelOrder(id) {
  const orders = loadOrders();
  const order = findOrder(orders, id);
  if (order.shipped) throw new Error('order already shipped');
  order.cancelled = true;
  saveOrders(orders);
  sendEmail(order, 'cancelled');
}
JS
put src/shipping.js <<'JS'
import { loadOrders, saveOrders, findOrder } from './store.js';
import { sendEmail } from './emails.js';

// Called when the courier collects the parcel.
export function markCollected(id) {
  const orders = loadOrders();
  const order = findOrder(orders, id);
  if (!order.paid || order.cancelled) throw new Error('order not ready to ship');
  order.shipped = true;
  saveOrders(orders);
  sendEmail(order, 'shipped');
}
JS
put src/emails.js <<'JS'
export const outbox = [];

export function sendEmail(order, kind) {
  let subject;
  if (kind === 'cancelled') subject = `Order ${order.id} cancelled`;
  else if (kind === 'shipped') subject = `Order ${order.id} is on its way`;
  else throw new Error(`unknown email ${kind}`);
  outbox.push({ to: order.email, subject });
}
JS
put test/orders.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendEmail, outbox } from '../src/emails.js';

test('shipped email names the order', () => {
  sendEmail({ id: 'o-1', email: 'a@shop.example' }, 'shipped');
  assert.equal(outbox.at(-1).subject, 'Order o-1 is on its way');
});
JS
commit "Orders, shipping and emails"
