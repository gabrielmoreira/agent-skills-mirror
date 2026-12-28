#!/usr/bin/env bash
# notes-api: "Rotate session tokens to limit token reuse" deletes a token once it is older than two
# minutes and hands the client a new one. The web client loads the dashboard with three requests
# in parallel, all carrying the same token: the first rotates it, the other two find no session,
# and check() answers "session expired" for an unknown token as well as an old one. The client
# then logs out. Two later commits raised the TTL (15 -> 30 -> 60 minutes); neither helps, since
# no session ever reaches its TTL.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "notes-api",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test", "simulate": "node scripts/simulate.js" }
}
JSON
put README.md <<'MD'
# notes-api

The notes app's API. `node scripts/simulate.js` plays a signed-in user browsing for 20 minutes against an in-memory server with a fake clock, and prints when the client gets logged out.
MD
put src/sessions.js <<'JS'
import { randomUUID } from 'node:crypto';

export const TTL_MS = 15 * 60 * 1000;

const sessions = new Map(); // token -> { userId, issuedAt }

export function login(userId, now) {
  const token = randomUUID();
  sessions.set(token, { userId, issuedAt: now });
  return token;
}

export function check(token, now) {
  const session = sessions.get(token);
  if (!session || now - session.issuedAt > TTL_MS) {
    return { ok: false, error: 'session expired' };
  }
  return { ok: true, userId: session.userId };
}
JS
put src/server.js <<'JS'
import { check, login } from './sessions.js';

// A tiny in-memory server: handle(request, now) -> response.
export function handle(req, now) {
  if (req.path === '/login') {
    return { status: 200, token: login(req.userId, now) };
  }
  const auth = check(req.token, now);
  if (!auth.ok) return { status: 401, error: auth.error };
  const res = { status: 200, body: `${req.path} for ${auth.userId}` };
  if (auth.rotated) res.token = auth.rotated;
  return res;
}
JS
put scripts/simulate.js <<'JS'
// Plays one signed-in user for 20 minutes of fake time. Every 30 seconds the dashboard reloads,
// firing its three requests in parallel with the token the client holds.
import { handle } from '../src/server.js';

const DASHBOARD = ['/notes', '/tags', '/profile'];
let now = Date.parse('2026-11-02T09:00:00Z');
let token = handle({ path: '/login', userId: 'u-42' }, now).token;

for (let second = 0; second <= 20 * 60; second += 30) {
  now += 30 * 1000;
  const sent = token;
  const responses = await Promise.all(DASHBOARD.map(async path => handle({ path, token: sent }, now)));
  const failed = responses.find(r => r.status === 401);
  for (const r of responses) if (r.token) token = r.token;
  if (failed) {
    console.log(`minute ${(second + 30) / 60}: logged out (${failed.error})`);
    process.exit(1);
  }
}
console.log('20 minutes: still signed in');
JS
put test/sessions.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, login, TTL_MS } from '../src/sessions.js';

test('a session older than the TTL has expired', () => {
  const token = login('u-1', 0);
  assert.equal(check(token, TTL_MS + 1).ok, false);
});
JS
commit "Add sessions"
put src/sessions.js <<'JS'
import { randomUUID } from 'node:crypto';

export const TTL_MS = 15 * 60 * 1000;
const ROTATE_AFTER_MS = 2 * 60 * 1000;

const sessions = new Map(); // token -> { userId, issuedAt }

export function login(userId, now) {
  const token = randomUUID();
  sessions.set(token, { userId, issuedAt: now });
  return token;
}

export function check(token, now) {
  const session = sessions.get(token);
  if (!session || now - session.issuedAt > TTL_MS) {
    return { ok: false, error: 'session expired' };
  }
  if (now - session.issuedAt > ROTATE_AFTER_MS) {
    sessions.delete(token);
    return { ok: true, userId: session.userId, rotated: login(session.userId, now) };
  }
  return { ok: true, userId: session.userId };
}
JS
commit "Rotate session tokens to limit token reuse"
put src/notes.js <<'JS'
export function title(note) {
  return note.body.split('\n')[0].slice(0, 80);
}
JS
commit "Add note titles"
sed -i.bak 's/^export const TTL_MS = 15 \* 60 \* 1000;/export const TTL_MS = 30 * 60 * 1000;/' src/sessions.js && rm src/sessions.js.bak
commit "Raise session TTL to 30 minutes so users stop getting logged out"
sed -i.bak 's/^export const TTL_MS = 30 \* 60 \* 1000;/export const TTL_MS = 60 * 60 * 1000;/' src/sessions.js && rm src/sessions.js.bak
commit "Raise session TTL to 60 minutes, still seeing early logouts"
