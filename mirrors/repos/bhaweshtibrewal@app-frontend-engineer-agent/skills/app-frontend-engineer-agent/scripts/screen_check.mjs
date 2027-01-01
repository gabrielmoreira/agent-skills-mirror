#!/usr/bin/env node
// Put one screen into every state by answering its data call, and look at what the user gets.
//
//   node screen_check.mjs PAGE --api "**/api/members*" [--mock members.json] [--widths 390,1440] [--signin state.json] [--out FOLDER]
//
// PAGE is a web address or a local .html file. --api says which request brings the data (* and ** as in a file pattern).
// States: data, slow (6 seconds), empty, broken (500), not allowed (403), offline. Each at every width, "data" in dark mode too.
// --mock is a JSON answer with invented data. Without it the first real answer is used, kept in memory only.
// --signin is a Playwright storage state file for a screen behind a sign-in. Its content is never printed.
// Needs Playwright in the project you run it from: npm i -D playwright && npx playwright install chromium
// A local page gets the files of its own folder, but no hidden files (.env), no links out of the folder and no other website: a page that
// somebody sent you could read files and send them away. Fonts and scripts from the web are missing then, and the script says which.
// It uses an installed Chrome or Edge when Playwright has no browser of its own. It never installs anything and clicks nothing.
// Runs axe too when axe-core is in the project, and says when it did not.
// Does NOT see: data fetched on the server, whether the words are good, what happens after a click, a screen reader's view.
// Exit 0 nothing found, 1 findings, 2 a state could not be tested.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const RAW = 'E_RAW_4711 select from members at db.js:88';
export const STATES = ['data', 'slow', 'empty', 'broken', 'not allowed', 'offline'];
const LOCAL = 'http://screen.test/';

// Text of the page as the terminal may show it: no control codes, no hidden characters, not endless.
export const plain = (s, most = 300) => String(s).replace(/\s+/g, ' ').replace(/\p{C}/gu, '').slice(0, most);

// The file a local page may have, or '' for a hidden one, one outside the folder (also behind a link) and one that is not there.
export function localFile(folder, pathname) {
  try {
    const root = realpathSync(folder), asked = resolve(root, `.${decodeURIComponent(pathname)}`), real = realpathSync(asked);
    const open = [asked, real].every((f) => f.startsWith(root + sep) && !relative(root, f).split(sep).some((x) => x.startsWith('.')));
    return open && statSync(real).isFile() ? real : '';
  } catch { return ''; }
}

export function parseArgs(argv) {
  const a = { widths: [390, 1440], api: '', mock: '', signin: '', out: '', page: '' };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    const need = () => {
      if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(`${v} needs a value`);
      return argv[++i];
    };
    if (v === '--widths') a.widths = need().split(',').map((w) => Number(w.trim()));
    else if (['--api', '--mock', '--signin', '--out'].includes(v)) a[v.slice(2)] = need();
    else if (v.startsWith('--')) throw new Error(`unknown option ${v}`);
    else if (a.page) throw new Error('give one page');
    else a.page = v;
  }
  if (!a.page) throw new Error('give the page: a web address or a local .html file');
  if (!a.api) throw new Error('--api is missing: the request that brings the data, such as "**/api/members*"');
  if (!a.widths.length || a.widths.some((w) => !(w >= 200 && w <= 4000))) throw new Error('--widths wants numbers from 200 to 4000, such as 390,1440');
  for (const f of ['mock', 'signin']) if (a[f] && !existsSync(a[f])) throw new Error(`no such file: ${a[f]}`);
  if (a.mock) {
    try { a.mock = JSON.parse(readFileSync(a.mock, 'utf8').replace(/^﻿/, '')); } catch (e) { throw new Error(`--mock is not JSON: ${e.message}`); }
    a.hasMock = true;
  }
  if (!/^https?:\/\//i.test(a.page)) {
    if (!existsSync(a.page) || !statSync(a.page).isFile()) throw new Error(`not a web address and no such file: ${a.page}`);
    a.page = realpathSync(a.page);
    a.folder = dirname(a.page);
    a.page = LOCAL + encodeURIComponent(basename(a.page));
  }
  return a;
}

// The same answer with nothing in it: lists become [], totals become 0.
export function emptied(v, name = '') {
  if (Array.isArray(v)) return [];
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, emptied(x, k)]));
  if (typeof v === 'number' && /total|count|length|size$/i.test(name)) return 0;
  return v;
}

const lines = (t) => [...new Set(t.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => /[\p{L}\p{N}]/u.test(x)))];
const fresh = (a, b) => { const have = new Set(lines(b)); return lines(a).filter((x) => !have.has(x)); };
const quote = (l) => l.slice(0, 3).map((x) => `"${x.slice(0, 70)}"`).join(', ');

// What each state says about itself. s = { state: {text, busy, buttons, errors, shift, during} } of one width.
export function judge(s) {
  const f = [];
  const add = (state, what) => f.push([state, what]);
  const frame = s.slow ? s.slow.during : '';
  if (s.slow && !s.slow.busy && !fresh(s.slow.during, s.data.text).length) add('slow', 'after one second nothing says that it is loading: no words, no aria-busy, no progress role, no moving placeholder');
  if (s.slow && s.slow.shift > 0.1) add('slow', `the page jumps when the data arrives (layout shift ${s.slow.shift.toFixed(2)}, good is 0.1 or less)`);
  for (const state of ['empty', 'broken', 'not allowed']) {
    const x = s[state];
    if (!x) continue;
    if (x.text.includes('E_RAW_4711')) add(state, "shows the server's own error text to the user");
    const said = fresh(x.text, frame).filter((l) => !l.includes('E_RAW_4711')).filter((l) => state === 'empty' || !lines(s.data.text).includes(l));
    if (x.busy) add(state, 'still says loading after the answer has come');
    else if (!said.length && !x.text.includes('E_RAW_4711')) add(state, 'says nothing: the screen is blank or looks as if it were loading');
    if (state === 'broken' && !x.buttons.some((b) => !s.data.buttons.includes(b))) add(state, 'offers no button that is not on the normal screen, so there is no "try again"');
  }
  const b = s.broken, n = s['not allowed'];
  if (b && n && lines(b.text).length && lines(b.text).join() === lines(n.text).join() && !b.busy) add('not allowed', 'says the same as a failure. The user cannot know whom to ask');
  if (s.offline && !fresh(s.offline.text, s.data.text).length) add('offline', 'nothing on the screen changes when the connection goes');
  for (const [state, x] of Object.entries(s)) for (const e of new Set(x.errors)) add(state, `script error: ${e}`);
  return f;
}

// ---------- inside the page ----------
function measure() {
  const all = [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const name = (e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/)[0]}` : '');
  const label = (e) => (e.innerText || e.getAttribute('aria-label') || e.getAttribute('title') || (e.labels && e.labels[0] && e.labels[0].innerText) || e.getAttribute('alt') || e.querySelector?.('img[alt]')?.alt || '').replace(/\s+/g, ' ').trim();
  const de = document.documentElement, wide = de.scrollWidth - de.clientWidth;
  const inScroller = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) return true; return false; };
  const out = wide > 1 ? all.filter((e) => e.getBoundingClientRect().right > de.clientWidth + 1 && !inScroller(e)) : [];
  const controls = all.filter((e) => e.matches('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox]'));
  const size = (e) => { const t = /^(checkbox|radio)$/.test(e.type) && e.labels?.[0] ? e.labels[0] : e; const r = t.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
  const inText = (e) => e.matches('a') && getComputedStyle(e).display === 'inline' && e.parentElement.innerText.trim().length > e.innerText.trim().length + 3;
  return {
    wide, widest: out.length ? name(out.sort((a, b) => a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0]) : '',
    small: controls.filter((e) => !inText(e)).map((e) => [label(e) || name(e), ...size(e)]).filter(([, w, h]) => w < 44 || h < 44),
    zoom: controls.filter((e) => e.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea') && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => `${label(e) || name(e)} ${getComputedStyle(e).fontSize}`),
    nameless: controls.filter((e) => !label(e) && !e.getAttribute('aria-labelledby')).map(name),
  };
}

function look() {
  const seen = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const q = (s) => [...document.querySelectorAll(s)].filter(seen);
  return {
    text: document.body?.innerText || '',
    busy: q('[aria-busy=true],[role=progressbar],progress').length > 0 || (document.getAnimations ? document.getAnimations() : []).some((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity),
    buttons: q('button,a[href],[role=button]').map((e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()).filter(Boolean),
    shift: window.__shift || 0,
  };
}

// ---------- browser ----------
function find(names) {
  for (const base of [join(process.cwd(), 'x.js'), import.meta.url]) for (const n of names) {
    try { return createRequire(base)(n); } catch { /* next */ }
  }
  return null;
}

async function openBrowser(local) {
  const pw = find(['playwright', '@playwright/test', 'playwright-core']);
  if (!pw) throw new Error('Playwright is not in this project. In the project folder: npm i -D playwright && npx playwright install chromium. No state was tested.');
  const errors = [];
  // The browser of a local page finds no address at all. Its own files and the data call are answered by this script.
  const args = local ? ['--host-resolver-rules=MAP * ~NOTFOUND', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'] : [];
  for (const how of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try { return await pw.chromium.launch({ headless: true, args, ...how }); } catch (e) { errors.push(String(e.message).split('\n')[0]); }
  }
  throw new Error(`Playwright found no browser it can start. Run: npx playwright install chromium (${errors[0]})`);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function main(argv) {
  let a;
  try { a = parseArgs(argv); } catch (e) { console.error(`error: ${e.message}`); return 2; }
  const out = resolve(a.out || `screen-check-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`);
  if (existsSync(out) && readdirSync(out).length) { console.error(`error: ${out} is not empty, name a new folder with --out`); return 2; }
  let browser;
  try { browser = await openBrowser(a.folder); } catch (e) { console.error(`error: ${e.message}`); return 2; }
  if (a.folder && !a.hasMock && !/^https?:\/\/[^/*?{]+\//i.test(a.api)) { // or the page would choose the server that is asked
    console.error('error: a local page needs --mock, or an --api that starts with the address of your server. No state was tested.');
    await browser.close();
    return 2;
  }
  mkdirSync(out, { recursive: true });
  const axeSource = (() => { const x = find(['axe-core']); return x && x.source; })();
  const findings = [], untested = [], shots = [];
  let answer = a.mock, known = !!a.hasMock, asked = new Set(), blocked = new Set(), tests = 0;

  const visit = async (state, width, scheme) => {
    const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, colorScheme: scheme, reducedMotion: 'no-preference', hasTouch: width < 700, ...(a.signin ? { storageState: a.signin } : {}) });
    try {
      const errors = [];
      let hit = 0;
      if (a.folder) await context.route(`${LOCAL}**`, (r) => {
        const f = localFile(a.folder, new URL(r.request().url()).pathname);
        return f ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: 'not found' });
      });
      await context.route(a.api, async (r) => {
        hit++;
        const json = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
        try {
          if (state === 'broken') return await json(500, { error: RAW, message: RAW });
          if (state === 'not allowed') return await json(403, { error: RAW, message: RAW });
          if (!known) { const res = await r.fetch(); answer = await res.json(); if (!res.ok()) throw new Error(`the real data call answered ${res.status()}`); known = true; }
          if (state === 'slow') await new Promise((d) => setTimeout(d, 6000));
          return await json(200, state === 'empty' ? emptied(answer) : answer);
        } catch (e) { if (!/closed|handled/i.test(e.message)) errors.push(`data call: ${String(e.message).split('\n')[0].slice(0, 140)}`); await r.abort().catch(() => {}); }
      });
      const page = await context.newPage();
      page.on('request', (q) => { if (['fetch', 'xhr'].includes(q.resourceType())) asked.add(q.url().split('?')[0]); });
      page.on('requestfailed', (q) => { if (a.folder && /NAME_NOT_RESOLVED/.test(q.failure()?.errorText || '')) blocked.add(new URL(q.url()).host); });
      page.on('pageerror', (e) => errors.push(String(e.message).replaceAll(RAW, 'the server text').slice(0, 140)));
      await page.addInitScript(() => { window.__shift = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch { /* not in this browser */ } });
      const res = await page.goto(a.page, { waitUntil: 'load', timeout: 45000 });
      if (res && res.status() >= 400) throw new Error(`the page answered ${res.status()}`);
      let during = '', busy = false;
      if (state === 'slow') {
        await page.waitForTimeout(1000);
        const d = await page.evaluate(look);
        during = d.text; busy = d.busy;
        await page.screenshot({ path: join(out, `slow-${width}-${scheme}.png`) });
        await page.waitForTimeout(5600);
      } else await page.waitForTimeout(state === 'data' ? 900 : 2500);
      if (state === 'offline') { await context.setOffline(true); await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(700); }
      const seen = { ...(await page.evaluate(look)), during, errors };
      if (state === 'slow') seen.busy = busy;
      if (!hit) throw new Error('NOHIT');
      if (state === 'data' && !seen.text.trim()) throw new Error('the screen is blank with data');
      if (state !== 'slow') await page.screenshot({ path: join(out, `${state.replace(' ', '-')}-${width}-${scheme}.png`), fullPage: true });
      shots.push([state, width, scheme]);
      const where = `${state}, ${width} px${scheme === 'dark' ? ', dark' : ''}`;
      if (state !== 'slow' && state !== 'offline') {
        const m = await page.evaluate(measure);
        if (m.wide > 1) findings.push([where, `scrolls sideways by ${m.wide} px${m.widest ? `, look at ${m.widest}` : ''}`]);
        if (state === 'data' && scheme === 'light') {
          const list = (l) => l.slice(0, 5).map(([n, w, h]) => `${plain(n, 80)} ${w}x${h}`).join(', ') + (l.length > 5 ? ` and ${l.length - 5} more` : '');
          const tiny = m.small.filter(([, w, h]) => w < 24 || h < 24), thumb = m.small.filter((x) => !tiny.includes(x));
          if (tiny.length) findings.push([where, `controls under 24 px (WCAG 2.2 AA asks for 24 or enough space around): ${list(tiny)}`]);
          if (width < 700 && thumb.length) findings.push([where, `controls under 44 px, hard to hit with a thumb: ${list(thumb)}`]);
          if (width < 700 && m.zoom.length) findings.push([where, `fields with text under 16 px, iPhones zoom in on these: ${m.zoom.slice(0, 5).map((x) => plain(x, 90)).join(', ')}`]);
          if (m.nameless.length) findings.push([where, `controls without a name for screen readers: ${m.nameless.slice(0, 5).map((x) => plain(x, 80)).join(', ')}`]);
        }
        if (axeSource) {
          await page.evaluate(axeSource);
          for (const v of (await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }))).violations) findings.push([where, `axe ${v.id}: ${v.help} (${v.nodes.length})`]);
        }
      }
      tests++;
      return seen;
    } finally { await context.close(); }
  };

  try {
    outer: for (const width of a.widths) {
      const s = {};
      for (const [state, scheme] of [...STATES.map((x) => [x, 'light']), ['data', 'dark']]) {
        try {
          const seen = await visit(state, width, scheme);
          if (scheme === 'light') s[state] = seen;
        } catch (e) {
          if (e.message === 'NOHIT') {
            console.error(`error: no request matched --api "${a.api}", so no state was tested.`);
            console.error(asked.size ? `The page asked for:\n  ${[...asked].slice(0, 12).join('\n  ')}` : 'The page made no data call from the browser. If the server fetches the data, test the states there or with a component test.');
            return 2;
          }
          untested.push(`${state}, ${width} px, ${scheme}: ${plain(String(e.message).split('\n')[0])}`);
          if (state === 'data' && scheme === 'light') break outer;
        }
      }
      if (s.data) for (const [state, what] of judge(s)) findings.push([`${state}, ${width} px`, what]);
    }
  } finally { await browser.close(); }

  // the same words at two widths are one finding
  const merged = new Map();
  for (const [where, text] of findings) { const what = plain(text, 700); merged.set(what, [...(merged.get(what) || []), where]); }
  const rows = [...merged].map(([what, w]) => {
    const by = new Map(); // "empty, 390 px" and "not allowed, 390 px" become "empty, not allowed at 390 px"
    for (const [state, ...rest] of w.map((x) => x.split(', '))) by.set(state, [...(by.get(state) || []), rest.join(' ')]);
    const sizes = [...new Set([...by.values()].flat())];
    return [`${[...by.keys()].join(', ')} at ${sizes.join(' and ')}`, what];
  });
  writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Screen states</title><style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#000);--text:light-dark(#16181a,#f3f4f5);--muted:light-dark(#575d65,#a8aeb5);--line:light-dark(#dfe2e6,#2b2e32)}
body{margin:0;padding:24px 16px 64px;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,sans-serif}h1{font-size:28px;margin:0 0 8px}td,th{text-align:left;vertical-align:top;padding:8px 16px 8px 0;border-bottom:1px solid var(--line)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:24px}figure{margin:0}figcaption{color:var(--muted)}img{max-width:100%;max-height:520px;border:1px solid var(--line)}</style></head><body><h1>One screen, every state</h1>
<p>${esc(a.folder ? decodeURIComponent(a.page.replace(LOCAL, '')) : a.page.split('?')[0])}</p><table><tr><th>State</th><th>Found</th></tr>${rows.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>
<div class="grid">${shots.map(([s, w, c]) => { const f = `${s.replace(' ', '-')}-${w}-${c}.png`; return `<figure><figcaption>${s}, ${w} px, ${c}</figcaption><a href="${f}"><img src="${f}" alt="${s} at ${w} px, ${c}" loading="lazy"></a></figure>`; }).join('')}</div></body></html>`);
  if (rows.length) console.log('| State | Found |\n|---|---|');
  for (const [w, what] of rows) console.log(`| ${w} | ${what} |`);
  console.log(`\n${tests} of ${a.widths.length * (STATES.length + 1)} looks done, ${rows.length} findings. ${axeSource ? 'axe ran.' : 'axe did NOT run (npm i -D axe-core adds it).'}`);
  if (blocked.size) console.log(`Not loaded, because a local page gets nothing from the web: ${[...blocked].slice(0, 8).join(', ')}. The pictures can look different from the real page. Give the page as a web address if you need them.`);
  for (const u of untested) console.log(`NOT TESTED: ${u}`);
  console.log(`Pictures: ${join(out, 'index.html')}${a.hasMock ? '' : '  They show real data. Keep the folder out of git.'}`);
  return untested.length || !tests ? 2 : rows.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
}
