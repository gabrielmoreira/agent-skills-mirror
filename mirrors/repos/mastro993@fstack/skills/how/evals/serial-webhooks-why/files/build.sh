#!/usr/bin/env bash
# relay first sent every webhook at once; subscribers got order.updated before order.created (#12),
# so PR #14 made each endpoint's deliveries go one at a time, in order. PR #19 moved the queue into
# src/delivery/ and added a comment that blames load, so blame and the comment both point away
# from the recorded reason.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "relay",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
JSON
put src/webhooks.js <<'JS'
export async function send(endpoint, event) {
  const res = await fetch(endpoint.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(event),
  });
  if (!res.ok) throw new Error(`webhook ${endpoint.url}: ${res.status}`);
}

export async function deliverAll(endpoints, events) {
  await Promise.all(endpoints.flatMap((endpoint) => events.map((event) => send(endpoint, event))));
}
JS
commit "Deliver webhooks to subscriber endpoints"
git push -q -u origin main

put src/webhooks.js <<'JS'
export async function send(endpoint, event) {
  const res = await fetch(endpoint.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(event),
  });
  if (!res.ok) throw new Error(`webhook ${endpoint.url}: ${res.status}`);
}

const chains = new Map();

export function enqueue(endpoint, event, sendFn = send) {
  const previous = chains.get(endpoint.url) ?? Promise.resolve();
  const delivery = previous.then(() => sendFn(endpoint, event));
  chains.set(endpoint.url, delivery.catch(() => {}));
  return delivery;
}

export async function deliverAll(endpoints, events) {
  await Promise.all(endpoints.flatMap((endpoint) => events.map((event) => enqueue(endpoint, event))));
}
JS
put test/webhooks.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enqueue } from '../src/webhooks.js';

test('one endpoint receives events in the order they were queued', async () => {
  const seen = [];
  const slowFirst = async (_endpoint, event) => {
    await new Promise((r) => setTimeout(r, event.type === 'order.created' ? 20 : 0));
    seen.push(event.type);
  };
  const endpoint = { url: 'https://hooks.example/a' };
  await Promise.all([
    enqueue(endpoint, { type: 'order.created' }, slowFirst),
    enqueue(endpoint, { type: 'order.updated' }, slowFirst),
  ]);
  assert.deepEqual(seen, ['order.created', 'order.updated']);
});
JS
commit "Deliver each endpoint's webhooks in order (#14)" 14

mkdir -p src/delivery
put src/delivery/send.js <<'JS'
export async function send(endpoint, event) {
  const res = await fetch(endpoint.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(event),
  });
  if (!res.ok) throw new Error(`webhook ${endpoint.url}: ${res.status}`);
}
JS
put src/delivery/queue.js <<'JS'
import { send } from './send.js';

// One delivery at a time per endpoint, so we don't overwhelm subscribers' servers.
const chains = new Map();

export function enqueue(endpoint, event, sendFn = send) {
  const previous = chains.get(endpoint.url) ?? Promise.resolve();
  const delivery = previous.then(() => sendFn(endpoint, event));
  chains.set(endpoint.url, delivery.catch(() => {}));
  return delivery;
}

export async function deliverAll(endpoints, events) {
  await Promise.all(endpoints.flatMap((endpoint) => events.map((event) => enqueue(endpoint, event))));
}
JS
put test/queue.test.js < <(sed "s#'../src/webhooks.js'#'../src/delivery/queue.js'#" test/webhooks.test.js)
git rm -q src/webhooks.js test/webhooks.test.js
commit "Move the delivery queue into src/delivery/ (#19)" 19
git push -q origin main
