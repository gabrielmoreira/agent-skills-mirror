#!/usr/bin/env node
// Compare an approved page with the built one, section by section. One HTML page out, with both side by side.
//
//   node parity.mjs SOURCE BUILT [--widths 1440,390] [--dark] [--limit 2] [--sections "main > div"] [--out FOLDER]
//
// SOURCE and BUILT are web addresses or local .html files. For each width it matches the sections, takes both pictures,
// measures how many pixels differ and lists words, buttons and graphics that exist on one side only.
// Needs Playwright in the project you run it from: npm i -D playwright && npx playwright install chromium
// It uses an installed Chrome or Edge when Playwright has no browser of its own. It never installs anything.
// Does NOT see: pages behind a sign-in, hover and open states, what happens after a click, motion while it runs.
// Exit 0 no difference above the limit, 1 differences, 2 something could not be compared.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseArgs(argv) {
  const a = { widths: [1440, 390], dark: false, limit: 2, sections: '', out: '', pages: [] };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    const need = () => {
      if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(`${v} needs a value`);
      return argv[++i];
    };
    if (v === '--widths') a.widths = need().split(',').map((w) => Number(w.trim()));
    else if (v === '--dark') a.dark = true;
    else if (v === '--limit') a.limit = Number(need().replace('%', ''));
    else if (v === '--sections') a.sections = need();
    else if (v === '--out') a.out = need();
    else if (v.startsWith('--')) throw new Error(`unknown option ${v}`);
    else a.pages.push(v);
  }
  if (a.pages.length !== 2) throw new Error('give two pages: the approved one, then the built one');
  if (!a.widths.length || a.widths.some((w) => !(w >= 200 && w <= 4000))) throw new Error('--widths wants numbers from 200 to 4000, such as 1440,390');
  if (!(a.limit >= 0)) throw new Error('--limit wants a number of percent');
  a.pages = a.pages.map(toUrl);
  return a;
}

export function toUrl(p) {
  if (/^https?:\/\//i.test(p)) return new URL(p).href;
  if (existsSync(p)) return pathToFileURL(resolve(p)).href;
  throw new Error(`not a web address and no such file: ${p}`);
}

const words = (t) => (t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
const norm = (t) => t.replace(/\s+/g, ' ').trim();
const key = (t) => words(t).join(' ');

export function likeness(a, b) {
  const x = new Set(words(a)), y = new Set(words(b));
  if (!x.size || !y.size) return 0;
  let n = 0;
  for (const w of x) if (y.has(w)) n++;
  return n / (x.size + y.size - n);
}

// Pairs of indexes [source or null, built or null] in the order of the source.
export function matchSections(src, built) {
  const cand = [];
  src.forEach((s, i) => built.forEach((b, j) => {
    let score = likeness(s.text, b.text);
    if (s.heading && key(s.heading) === key(b.heading)) score += 1;
    if (s.id && s.id === b.id) score += 0.5;
    if (score > 0.15) cand.push([score - Math.abs(i - j) * 0.001, i, j]);
  }));
  cand.sort((p, q) => q[0] - p[0]);
  const left = new Map(), used = new Set();
  for (const [, i, j] of cand) if (!left.has(i) && !used.has(j)) { left.set(i, j); used.add(j); }
  // sections without words (only art): next free one that also has no words
  src.forEach((s, i) => {
    if (left.has(i) || words(s.text).length) return;
    const j = built.findIndex((b, k) => !used.has(k) && !words(b.text).length);
    if (j >= 0) { left.set(i, j); used.add(j); }
  });
  const out = src.map((_, i) => [i, left.has(i) ? left.get(i) : null]);
  built.forEach((_, j) => { if (!used.has(j)) out.push([null, j]); });
  return out;
}

function onlyIn(a, b) {
  const have = new Map();
  for (const t of b) have.set(key(t), (have.get(key(t)) || 0) + 1);
  return a.filter((t) => {
    const n = have.get(key(t)) || 0;
    if (n) have.set(key(t), n - 1);
    return !n;
  });
}

export function compareFacts(s, b) {
  const out = [];
  const list = (label, items) => { if (items.length) out.push(`${label}: ${items.slice(0, 8).map((t) => `"${t.slice(0, 80)}"`).join(', ')}${items.length > 8 ? ` and ${items.length - 8} more` : ''}`); };
  list('words missing in the build', onlyIn(s.texts, b.texts));
  list('words only in the build', onlyIn(b.texts, s.texts));
  list('buttons or links missing in the build', onlyIn(s.actions, b.actions).filter((t) => !onlyIn(s.texts, b.texts).includes(t)));
  for (const k of Object.keys(s.graphics)) {
    const d = b.graphics[k] - s.graphics[k];
    if (d) out.push(`${k}: ${s.graphics[k]} approved, ${b.graphics[k]} built`);
  }
  const dh = Math.round(100 * (b.height - s.height) / Math.max(1, s.height));
  if (Math.abs(dh) > 10) out.push(`height: ${Math.round(s.height)} px approved, ${Math.round(b.height)} px built (${dh > 0 ? '+' : ''}${dh}%)`);
  return out;
}

// ---------- inside the page ----------
function collect(selector) {
  const box = (el) => el.getBoundingClientRect();
  const vis = (el) => {
    const r = box(el), c = getComputedStyle(el);
    return r.width > 20 && r.height > 20 && c.display !== 'none' && c.visibility !== 'hidden' && !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(el.tagName);
  };
  const split = (el, depth) => {
    if (depth > 8 || /^(SECTION|HEADER|FOOTER|ARTICLE|NAV|ASIDE)$/.test(el.tagName)) return [el];
    const kids = [...el.children].filter(vis);
    if (!kids.length) return [el];
    if (/^(BODY|MAIN)$/.test(el.tagName) || kids.length === 1 || el.querySelector('section,main,header,footer,article')) return kids.flatMap((k) => split(k, depth + 1));
    return [el];
  };
  let els = selector ? [...document.querySelectorAll(selector)].filter(vis) : split(document.body, 0);
  els = els.filter((e, i) => !els.some((o, j) => j !== i && o.contains(e)));
  const text = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  return {
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    moving: (document.getAnimations ? document.getAnimations() : []).filter((a) => a.playState === 'running').length,
    sections: els.map((el, i) => {
      el.setAttribute('data-parity', i);
      const all = [el, ...el.querySelectorAll('*')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      const q = (s) => all.filter((e) => e.matches(s)).length;
      const r = box(el);
      return {
        i, id: el.id, height: r.height, heading: (el.querySelector('h1,h2,h3')?.innerText || '').trim(),
        text: el.innerText || '', texts: all.filter((e) => !e.closest('svg')).map(text).filter((t) => /[\p{L}\p{N}]/u.test(t)),
        actions: all.filter((e) => e.matches('a[href],button,input[type=submit],[role=button]')).map((e) => (e.innerText || e.getAttribute('aria-label') || e.value || '').replace(/\s+/g, ' ').trim()).filter(Boolean),
        graphics: { images: q('img'), drawings: all.filter((e) => e.matches('svg') && !e.parentElement.closest('svg')).length, canvases: q('canvas'), videos: q('video'),
          backgrounds: all.filter((e) => getComputedStyle(e).backgroundImage !== 'none').length },
        broken: all.filter((e) => e.matches('img') && e.complete && !e.naturalWidth).length,
      };
    }),
  };
}

async function pixels([a, b]) {
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const [x, y] = [await load(a), await load(b)];
  const w = Math.max(x.width, y.width), h = Math.max(x.height, y.height);
  const s = Math.min(1, 1000 / w, 4000 / h), W = Math.max(1, Math.round(w * s)), H = Math.max(1, Math.round(h * s));
  const read = (i) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#ff00ff'; g.fillRect(0, 0, W, H); g.drawImage(i, 0, 0, i.width * s, i.height * s);
    return [c, g, g.getImageData(0, 0, W, H)];
  };
  const [, , p] = read(x), [c, g, q] = read(y);
  let n = 0;
  for (let k = 0; k < p.data.length; k += 4) {
    const d = Math.max(Math.abs(p.data[k] - q.data[k]), Math.abs(p.data[k + 1] - q.data[k + 1]), Math.abs(p.data[k + 2] - q.data[k + 2]));
    const grey = 200 + (q.data[k] + q.data[k + 1] + q.data[k + 2]) / 14;
    if (d > 24) n++;
    q.data[k] = d > 24 ? 214 : grey; q.data[k + 1] = d > 24 ? 40 : grey; q.data[k + 2] = d > 24 ? 40 : grey; q.data[k + 3] = 255;
  }
  g.putImageData(q, 0, 0);
  return { percent: (100 * n) / (W * H), image: c.toDataURL('image/png') };
}

// ---------- browser ----------
export async function openBrowser() {
  let pw = null;
  for (const base of [join(process.cwd(), 'x.js'), import.meta.url]) {
    for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
      if (pw) break;
      try { pw = createRequire(base)(name); } catch { /* try the next one */ }
    }
  }
  if (!pw) throw new Error('Playwright is not in this project. In the project folder: npm i -D playwright && npx playwright install chromium. Nothing was compared.');
  const errors = [];
  for (const how of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try { return await pw.chromium.launch({ headless: true, ...how }); } catch (e) { errors.push(String(e.message).split('\n')[0]); }
  }
  throw new Error(`Playwright found no browser it can start. Run: npx playwright install chromium (${errors[0]})`);
}

async function visit(browser, url, width, scheme) {
  const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, colorScheme: scheme, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)));
  const res = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  if (res && res.status() >= 400) throw new Error(`${url} answered ${res.status()}`);
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.evaluate(async () => { // walk down once so late pictures load
    for (let y = 0; y < Math.min(document.body.scrollHeight, 40000); y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
    scrollTo(0, 0); await document.fonts?.ready; await new Promise((r) => setTimeout(r, 250));
  });
  return { context, page, errors, moved: page.url() !== url ? page.url() : '' };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function report(rows, notes, pages, limit) {
  const pic = (f, label) => `<figure><figcaption>${label}</figcaption>${f ? `<a href="${f}"><img src="${f}" alt="${label}" loading="lazy"></a>` : '<p class="none">not there</p>'}</figure>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Parity</title><style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#000);--card:light-dark(#f5f6f7,#141517);--text:light-dark(#16181a,#f3f4f5);--muted:light-dark(#575d65,#a8aeb5);--line:light-dark(#dfe2e6,#2b2e32)}
body{margin:0;padding:24px 16px 64px;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,sans-serif}main{max-width:1500px;margin:auto}h1{font-size:28px;margin:0 0 8px}h2{font-size:20px;margin:0}
section{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:16px;margin:16px 0}.trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}
figure{margin:0}figcaption,.muted{color:var(--muted);font-size:14px}img{max-width:100%;border:1px solid var(--line)}.none{padding:32px 0;text-align:center;border:1px dashed var(--line)}li{overflow-wrap:anywhere}
@media(max-width:700px){.trio{grid-template-columns:1fr}}</style></head><body><main><h1>Approved against built</h1>
<p>Approved: ${esc(pages[0])}<br>Built: ${esc(pages[1])}</p><p class="muted">Worst first. Red marks pixels that differ. The limit is ${limit}%. Open a picture for full size.</p>
${notes.length ? `<ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
${rows.map((r) => `<section><h2>${esc(r.name)}</h2><p class="muted">${esc(r.where)}. ${r.percent === null ? 'Not compared' : `${r.percent.toFixed(1)}% of the pixels differ`}</p>
${r.facts.length ? `<ul>${r.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}<div class="trio">${pic(r.a, 'Approved')}${pic(r.b, 'Built')}${pic(r.d, 'Difference')}</div></section>`).join('\n')}
</main></body></html>`;
}

async function main(argv) {
  let a;
  try { a = parseArgs(argv); } catch (e) { console.error(`error: ${e.message}`); return 2; }
  const out = resolve(a.out || `parity-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`);
  if (existsSync(out) && readdirSync(out).length) { console.error(`error: ${out} is not empty, name a new folder with --out`); return 2; }
  let browser;
  try { browser = await openBrowser(); } catch (e) { console.error(`error: ${e.message}`); return 2; }
  mkdirSync(out, { recursive: true });
  const rows = [], notes = [];
  let failed = false, compared = 0;
  try {
    const canvas = await (await browser.newContext()).newPage();
    for (const scheme of a.dark ? ['light', 'dark'] : ['light']) for (const width of a.widths) {
      const where = `${width} px, ${scheme}`;
      const open = [];
      try {
        for (const url of a.pages) open.push(await visit(browser, url, width, scheme));
        const facts = [];
        for (const [i, v] of open.entries()) {
          const f = await v.page.evaluate(collect, a.sections);
          const side = i ? 'built' : 'approved';
          if (!f.sections.length || !f.sections.some((s) => words(s.text).length || Object.values(s.graphics).some(Boolean))) throw new Error(`the ${side} page shows nothing${a.sections ? ` for --sections "${a.sections}"` : ''}`);
          if (v.moved) notes.push(`${where}: the ${side} page moved to ${v.moved}. Is it the page you meant?`);
          if (i && f.sideways > 1) notes.push(`${where}: the built page scrolls sideways by ${f.sideways} px`);
          if (i && f.moving) notes.push(`${where}: ${f.moving} animations keep running although reduced motion is asked for`);
          if (i) for (const e of new Set(v.errors)) notes.push(`${where}: script error on the built page: ${e}`);
          facts.push(f);
        }
        const shot = async (side, n) => {
          const name = `${width}-${scheme}-${side ? 'built' : 'approved'}-${n + 1}.png`;
          const buf = await open[side].page.locator(`[data-parity="${n}"]`).screenshot({ path: join(out, name), animations: 'disabled', timeout: 15000 });
          return [name, `data:image/png;base64,${buf.toString('base64')}`];
        };
        for (const [i, j] of matchSections(facts[0].sections, facts[1].sections)) {
          const s = i === null ? null : facts[0].sections[i], b = j === null ? null : facts[1].sections[j];
          const row = { name: (s || b).heading || (s || b).id || norm((s || b).text).slice(0, 50) || `Section ${(i ?? j) + 1} (no words)`, where, facts: [], percent: null, a: '', b: '', d: '' };
          const [pa, da] = s ? await shot(0, i) : ['', ''], [pb, db] = b ? await shot(1, j) : ['', ''];
          Object.assign(row, { a: pa, b: pb });
          if (s && b) {
            const px = await canvas.evaluate(pixels, [da, db]);
            row.percent = px.percent; row.facts = compareFacts(s, b);
            if (b.broken) row.facts.push(`${b.broken} pictures do not load in the build`);
            row.d = pa.replace('approved', 'difference').replace('.png', `-${j + 1}.png`);
            writeFileSync(join(out, row.d), Buffer.from(px.image.split(',')[1], 'base64'));
            compared++;
          } else row.facts.push(s ? 'this section is missing in the build' : 'this section exists only in the build');
          rows.push(row);
        }
      } catch (e) {
        failed = true;
        notes.push(`${where}: NOT COMPARED: ${String(e.message).split('\n')[0]}`);
      } finally {
        for (const v of open) await v.context.close();
      }
    }
  } finally { await browser.close(); }
  const bad = (r) => r.percent === null || r.percent > a.limit || r.facts.length > 0;
  rows.sort((p, q) => (q.percent ?? 1000) - (p.percent ?? 1000));
  writeFileSync(join(out, 'index.html'), report(rows, notes, a.pages, a.limit));
  for (const n of notes) console.log(n);
  for (const r of rows.filter(bad)) {
    console.log(`${r.where} | ${r.name} | ${r.percent === null ? 'no pair' : `${r.percent.toFixed(1)}% differ`}`);
    for (const f of r.facts) console.log(`    ${f}`);
  }
  console.log(`\n${compared} sections compared, ${rows.filter(bad).length} to look at, limit ${a.limit}%`);
  console.log(`Side by side: ${join(out, 'index.html')}`);
  if (failed || !compared) return 2;
  return rows.some(bad) || notes.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
}
