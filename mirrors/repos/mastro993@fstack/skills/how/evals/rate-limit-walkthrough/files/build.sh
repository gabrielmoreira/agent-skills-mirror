#!/usr/bin/env bash
# orders-api: rate limiting is a middleware with a per-plan limit and an in-memory fixed-window
# store. src/index.js forks WORKERS (default 4) cluster workers, each with its own store, so the
# real limit is up to 4x what the README and the test say.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "orders-api",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "node src/index.js",
    "test": "node --test"
  }
}
JSON
put README.md <<'MD'
# orders-api

HTTP API for reading orders. Every request needs an `x-api-key` header.

## Rate limits

Each API key gets its plan's requests per minute: 100 on free, 1,000 on team. Past that, the API
answers 429 with a `Retry-After` header.
MD
put src/index.js <<'JS'
import cluster from 'node:cluster';
import { config } from './config.js';
import { startServer } from './server.js';

if (cluster.isPrimary) {
  for (let i = 0; i < config.workers; i++) cluster.fork();
  cluster.on('exit', () => cluster.fork());
} else {
  startServer(config.port);
}
JS
put src/config.js <<'JS'
export const config = {
  port: Number(process.env.PORT ?? 3000),
  workers: Number(process.env.WORKERS ?? 4),
  rateLimitWindowMs: 60_000,
};
JS
put src/server.js <<'JS'
import http from 'node:http';
import { app } from './app.js';

export function startServer(port) {
  return http.createServer(app).listen(port);
}
JS
put src/http/compose.js <<'JS'
// Runs middleware in order; each one is (req, res, next) and calls next() to pass the request on.
export function compose(middleware) {
  return (req, res) => {
    let i = 0;
    const next = () => middleware[i++]?.(req, res, next);
    next();
  };
}
JS
put src/app.js <<'JS'
import { compose } from './http/compose.js';
import { requestId } from './middleware/request-id.js';
import { auth } from './middleware/auth.js';
import { rateLimit } from './middleware/rate-limit.js';
import { routes } from './routes.js';

// Every request runs through these, in this order.
export const app = compose([requestId, auth, rateLimit, routes]);
JS
put src/middleware/request-id.js <<'JS'
import { randomUUID } from 'node:crypto';

export function requestId(req, res, next) {
  req.id = req.headers['x-request-id'] ?? randomUUID();
  res.setHeader('x-request-id', req.id);
  next();
}
JS
put src/accounts.js <<'JS'
const ACCOUNTS = new Map([
  ['key-north', { id: 'acct_north', plan: 'free' }],
  ['key-harbor', { id: 'acct_harbor', plan: 'team' }],
]);

export function findAccountByKey(key) {
  return ACCOUNTS.get(key);
}
JS
put src/middleware/auth.js <<'JS'
import { findAccountByKey } from '../accounts.js';

export function auth(req, res, next) {
  const account = findAccountByKey(req.headers['x-api-key']);
  if (!account) {
    res.writeHead(401).end();
    return;
  }
  req.account = account;
  next();
}
JS
put src/limits/plans.js <<'JS'
const PER_MINUTE = { free: 100, team: 1000 };

export function limitFor(plan) {
  return PER_MINUTE[plan] ?? PER_MINUTE.free;
}
JS
put src/limits/memory-store.js <<'JS'
const windows = new Map();

export const store = {
  // Counts one hit for key in a fixed window that starts at the key's first hit.
  hit(key, windowMs) {
    const now = Date.now();
    let window = windows.get(key);
    if (!window || now >= window.resetAt) {
      window = { count: 0, resetAt: now + windowMs };
      windows.set(key, window);
    }
    window.count++;
    return window;
  },
};
JS
put src/middleware/rate-limit.js <<'JS'
import { config } from '../config.js';
import { limitFor } from '../limits/plans.js';
import { store } from '../limits/memory-store.js';

// Each account gets its plan's requests per minute. Needs req.account, so it runs after auth.
export function rateLimit(req, res, next) {
  const limit = limitFor(req.account.plan);
  const { count, resetAt } = store.hit(req.account.id, config.rateLimitWindowMs);
  res.setHeader('X-RateLimit-Limit', limit);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - count));
  if (count > limit) {
    res.setHeader('Retry-After', Math.ceil((resetAt - Date.now()) / 1000));
    res.writeHead(429).end();
    return;
  }
  next();
}
JS
put src/routes.js <<'JS'
const ORDERS = [{ id: 'ord_1', total: 4200 }, { id: 'ord_2', total: 1250 }];

export function routes(req, res) {
  if (req.method === 'GET' && req.url === '/orders') {
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(ORDERS));
    return;
  }
  res.writeHead(404).end();
}
JS
commit "Serve orders behind API keys with per-plan rate limits"

put test/rate-limit.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { startServer } from '../src/server.js';

test('a free account gets 429 on its 101st request in a minute', async () => {
  const server = startServer(0);
  await once(server, 'listening');
  const url = `http://localhost:${server.address().port}/orders`;
  const statuses = [];
  for (let i = 0; i < 101; i++) {
    const res = await fetch(url, { headers: { 'x-api-key': 'key-north' } });
    statuses.push(res.status);
  }
  server.close();
  assert.equal(statuses.filter((s) => s === 200).length, 100);
  assert.equal(statuses.at(-1), 429);
});
JS
commit "Test the free plan's rate limit"
git push -q -u origin main
