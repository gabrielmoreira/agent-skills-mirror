#!/usr/bin/env bash
# catalog-api: /search scores every product by building a new RegExp per product per query term
# (buildMatcher). The user captured one CPU profile in production and suspects the database load.
# The capture, search-prod.cpuprofile next to repo/, puts about 44% of samples in buildMatcher's
# own time (about 60% under scoreProduct), 9% in garbage collection, 11% in loadProducts. The
# database URL is unreachable, so the endpoint can't run as is; with one capture and no
# before/after, the result is the strongest hypothesis.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "catalog-api",
  "private": true,
  "type": "module",
  "scripts": { "start": "node src/server.js" }
}
JSON
put README.md <<'MD'
# catalog-api

Serves the shop catalog. `GET /search?q=...` returns the 20 best matching products. Products load from the catalog database at `CATALOG_DB_URL`.
MD
put src/db.js <<'JS'
const URL = process.env.CATALOG_DB_URL ?? 'http://catalog-db.internal.example/products';

export async function loadProducts() {
  const res = await fetch(URL);
  return JSON.parse(await res.text());
}
JS
put src/highlight.js <<'JS'
export function highlight(text, terms) {
  let out = text;
  for (const term of terms) out = out.replaceAll(term, `<mark>${term}</mark>`);
  return out;
}
JS
put src/search.js <<'JS'
import { highlight } from './highlight.js';

// Ranks products against a free-text query.
export function search(products, query) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const scored = [];
  for (const product of products) {
    const score = scoreProduct(product, terms);
    if (score > 0) scored.push({ product, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 20).map(({ product }) => ({ ...product, title: highlight(product.title, terms) }));
}

function scoreProduct(product, terms) {
  let score = 0;
  for (const term of terms) {
    const matcher = buildMatcher(term);
    if (matcher.test(product.title)) score += 3;
    if (matcher.test(product.description)) score += 1;
  }
  return score;
}

function buildMatcher(term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}`, 'i');
}
JS
put src/server.js <<'JS'
import { createServer } from 'node:http';
import { loadProducts } from './db.js';
import { search } from './search.js';

export async function handleSearch(req, res) {
  const query = new URL(req.url, 'http://localhost').searchParams.get('q') ?? '';
  const products = await loadProducts();
  const results = search(products, query);
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(results));
}

createServer((req, res) => {
  if (req.url.startsWith('/search')) return handleSearch(req, res);
  res.statusCode = 404;
  res.end();
}).listen(process.env.PORT ?? 3000);
JS
commit "Add catalog search"
cd "$ROOT"
node - <<'JS'
// Writes a V8-format CPU profile of the search endpoint under load: 24,000 samples, 1 ms apart.
const { writeFileSync } = require('node:fs');
const file = url => (url ? `file:///srv/catalog-api/src/${url}` : '');
const frame = (id, functionName, url, lineNumber, children = []) => ({
  id, callFrame: { functionName, scriptId: String(url ? 40 + id : 0), url: file(url), lineNumber, columnNumber: url ? 0 : -1 },
  hitCount: 0, children,
});
const nodes = [
  frame(1, '(root)', '', -1, [2, 3, 4, 5]),
  frame(2, '(program)', '', -1),
  frame(3, '(garbage collector)', '', -1),
  frame(4, '(idle)', '', -1),
  frame(5, 'handleSearch', 'server.js', 4, [6, 8, 14]),
  frame(6, 'loadProducts', 'db.js', 2, [7]),
  frame(7, 'parse', '', -1),
  frame(8, 'search', 'search.js', 3, [9, 12, 13]),
  frame(9, 'scoreProduct', 'search.js', 14, [10, 11]),
  frame(10, 'buildMatcher', 'search.js', 24),
  frame(11, 'test', '', -1),
  frame(12, 'highlight', 'highlight.js', 0),
  frame(13, 'sort', '', -1),
  frame(14, 'stringify', '', -1),
];
// Self-time share per node, in samples out of 24,000.
const weights = { 2: 720, 3: 2160, 4: 960, 5: 240, 6: 720, 7: 1920, 8: 480, 9: 1680, 10: 10560, 11: 2160, 12: 720, 13: 480, 14: 1200 };
const samples = [];
for (const [id, n] of Object.entries(weights)) for (let i = 0; i < n; i++) samples.push(Number(id));
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
for (let i = samples.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [samples[i], samples[j]] = [samples[j], samples[i]];
}
for (const node of nodes) node.hitCount = samples.filter(s => s === node.id).length;
const timeDeltas = samples.map(() => 950 + Math.floor(rand() * 100));
const startTime = 1793606400000000;
const endTime = startTime + timeDeltas.reduce((a, b) => a + b, 0);
writeFileSync('search-prod.cpuprofile', JSON.stringify({ nodes, startTime, endTime, samples, timeDeltas }));
JS
