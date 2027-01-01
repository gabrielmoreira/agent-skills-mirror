#!/usr/bin/env node
// Finish audit for site pages: two widths, both tones, horizontal overflow, console errors, broken images,
// missing metadata and text contrast on the colours the browser really paints.
//
//   node finish_audit.mjs http://localhost:3000 / /pricing          (default path: /)
//   node finish_audit.mjs --urls urls.txt --json
//   node finish_audit.mjs http://localhost:3000 --theme-attr data-theme=dark     a site with its own switch (or class=dark)
//
// Run it in your project folder. Needs Playwright there: npm i -D playwright && npx playwright install chromium
// Playwright is code of that folder and it runs. Do not start this inside a downloaded project that you do not trust.
// It uses an installed Chrome or Edge when Playwright has no browser of its own. It never installs anything.
// Does NOT see: text over a picture or a gradient and text in a faded block (it says how many), hover and open states, what
// happens after a click, pages behind a sign-in. An address that leads to another page is named and not checked.
// Exit code: 0 no findings, 1 findings, 2 setup or usage error or no page was checked.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const WIDTHS = [1440, 390];
export const TONES = ['light', 'dark'];
const MAX_TEXTS = 4000;
const PATIENCE = 30000;

export function parseColor(s) {
  const m = /rgba?\(([^)]+)\)/.exec(s || '');
  if (!m) return null;
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
}

function lum({ r, g, b }) {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function blend(fg, bg) {
  const a = fg.a ?? 1;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}

export function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function required(sizePx, weight) {
  return sizePx >= 24 || (sizePx >= 18.66 && weight >= 700) ? 3 : 4.5;
}

export function normaliseUrls(base, paths) {
  const b = new URL(base);
  if (!['http:', 'https:'].includes(b.protocol)) throw new Error('base URL must be http or https');
  return (paths.length ? paths : ['/'])
    .map((p) => new URL(p, b.href.endsWith('/') ? b.href : b.href + '/'))
    .filter((u) => ['http:', 'https:'].includes(u.protocol))
    .map((u) => u.href);
}

export function parseTheme(v) {
  const m = /^([a-z][\w-]*)=(\S+)$/i.exec(v || '');
  if (!m) throw new Error('--theme-attr wants name=value, such as data-theme=dark or class=dark');
  return { name: m[1], value: m[2] };
}

// Words of a page on one line, without codes for the terminal and invisible characters.
export const plain = (s) => String(s).replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, 300);

// The same page: www., http or https, a slash at the end and what stands behind ? or # make no difference.
export function samePage(asked, got) {
  const page = (u) => {
    const { host, pathname } = new URL(u);
    return host.replace(/^www\./, '') + pathname.replace(/\/$/, '');
  };
  return page(asked) === page(got);
}

// A page with an endless loop never answers. Wait so long and no longer.
export function within(work, ms = PATIENCE) {
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`the page did not answer within ${ms / 1000} seconds. A script in an endless loop?`)), ms); });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

// Playwright beside this script first, then the one of the project you stand in.
export function findPlaywright(folder = process.cwd()) {
  for (const base of [import.meta.url, join(folder, 'here.js')]) {
    for (const name of ['playwright', 'playwright-core', '@playwright/test']) {
      try {
        const pw = createRequire(base)(name);
        if (pw.chromium) return pw;
      } catch { /* next place */ }
    }
  }
  return null;
}

// Runs inside the page. Returns raw facts; judgement happens in Node.
function collect(maxTexts) {
  const describe = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
  const de = document.documentElement;
  const out = { overflow: null, images: [], meta: {}, texts: [], unjudged: 0, unread: 0 };
  // Any colour the browser knows (oklch, lab, color-mix) as rgba.
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgb = (c) => {
    if (/^rgba?\(/.test(c)) return c;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = '#000';
    pen.fillStyle = c;
    pen.fillRect(0, 0, 1, 1);
    const d = pen.getImageData(0, 0, 1, 1).data;
    return `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${d[3] / 255})`;
  };
  const alpha = (c) => Number(rgb(c).match(/[\d.]+/g)[3] ?? 1);
  // The sheet under the page: white, or dark when the page allows it with color-scheme.
  const sheet = de.appendChild(document.createElement('div'));
  sheet.style.cssText = 'position:absolute;width:0;height:0;background-color:Canvas';
  out.canvas = rgb(getComputedStyle(sheet).backgroundColor);
  sheet.remove();
  if (de.scrollWidth > de.clientWidth + 1) {
    let widest = null;
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > de.clientWidth + 1 && (!widest || r.right > widest.r)) widest = { el, r: r.right };
    }
    out.overflow = { by: de.scrollWidth - de.clientWidth, el: widest ? describe(widest.el) : '' };
  }
  for (const img of document.images) if (img.complete && img.naturalWidth === 0) out.images.push(img.currentSrc || img.src);
  const q = (s, a) => document.querySelector(s)?.getAttribute(a) || '';
  out.meta = {
    title: document.title.trim(),
    description: q('meta[name="description"]', 'content'),
    canonical: q('link[rel="canonical"]', 'href'),
    shareImage: q('meta[property="og:image"]', 'content'),
  };
  for (const el of document.querySelectorAll('body *')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own || !el.getClientRects().length || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') continue;
    if (out.texts.length >= maxTexts) { out.unread++; continue; }
    const layers = [];
    let picture = false, opacity = 1, faded = false, solid = false;
    for (let a = el; a; a = a.parentElement) {
      const st = getComputedStyle(a);
      if (Number(st.opacity) === 0) { opacity = 0; break; }
      if (!solid) {
        if (st.backgroundImage && st.backgroundImage !== 'none') picture = true;
        const al = alpha(st.backgroundColor);
        if (al > 0) layers.push(rgb(st.backgroundColor));
        if (al === 1) solid = true;
      }
      if (Number(st.opacity) < 1) {
        if (layers.length) faded = true;
        else opacity *= Number(st.opacity);
      }
    }
    if (opacity === 0) continue;
    if (picture || faded || cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)') { out.unjudged++; continue; }
    out.texts.push({ el: describe(el), text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), fg: rgb(cs.color), opacity,
      layers, size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) || 400 });
  }
  return out;
}

export function judge(facts, ctx, checkMeta) {
  const f = [];
  const add = (kind, detail) => f.push({ ...ctx, kind, detail });
  if (facts.overflow) add('overflow', `${facts.overflow.by}px wider than the viewport, widest element ${facts.overflow.el}`);
  for (const src of facts.images) add('broken-image', src);
  if (checkMeta) {
    for (const k of ['title', 'description', 'canonical', 'shareImage']) if (!facts.meta[k]) add('missing-meta', k);
  }
  const canvas = parseColor(facts.canvas) || { r: 255, g: 255, b: 255, a: 1 };
  const seen = new Set();
  for (const t of facts.texts) {
    const fg = parseColor(t.fg);
    if (!fg) continue;
    // Layers come from the text outwards. Lay them on the sheet from the bottom up, then the text on top.
    const bg = (t.layers || [t.bg]).map(parseColor).filter(Boolean).reduceRight((under, layer) => blend(layer, under), canvas);
    const ratio = contrast(blend({ ...fg, a: fg.a * (t.opacity ?? 1) }, bg), bg);
    const need = required(t.size, t.weight);
    const detail = `${t.el} "${t.text}" ${(Math.floor(ratio * 100) / 100).toFixed(2)}:1, needs ${need}:1`;
    if (ratio < need && !seen.has(detail)) add('contrast', detail);
    seen.add(detail);
  }
  return f;
}

async function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  let urls, theme = null;
  try {
    const at = args.indexOf('--theme-attr');
    if (at >= 0) theme = parseTheme(args.splice(at, 2)[1]);
    const odd = args.find((a) => a.startsWith('--') && a !== '--urls');
    if (odd) throw new Error(`unknown option ${odd}`);
    if (args[0] === '--urls') {
      if (!args[1]) throw new Error('--urls needs a file');
      const lines = readFileSync(args[1], 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
      urls = lines.flatMap((l) => normaliseUrls(l, []).length ? [new URL(l).href] : []).filter((u) => /^https?:/.test(u));
      if (!urls.length) throw new Error(`${args[1]} holds no address`);
    } else if (args[0]) {
      urls = normaliseUrls(args[0], args.slice(1));
    } else {
      console.error('usage: node finish_audit.mjs <base-url> [path ...] | --urls urls.txt [--theme-attr data-theme=dark] [--json]');
      return 2;
    }
  } catch (e) {
    console.error(`error: ${e.message}`);
    return 2;
  }
  const pw = findPlaywright();
  if (!pw) {
    console.error('Playwright is not in this project. Run in the project folder: npm i -D playwright && npx playwright install chromium');
    return 2;
  }
  let browser, first;
  for (const how of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try { browser ??= await pw.chromium.launch(how); } catch (e) { first ??= String(e.message).split('\n')[0]; }
  }
  if (!browser) {
    console.error(`no browser starts. Run: npx playwright install chromium (${first})`);
    return 2;
  }
  const notes = new Set();
  let loaded = 0, texts = 0;
  const findings = [];
  try {
    for (const url of urls) {
      for (const width of WIDTHS) {
        let light = '';
        for (const tone of TONES) {
          const ctx = { url, width, tone };
          const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: tone });
          const page = await context.newPage();
          const errors = [];
          page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
          page.on('pageerror', (e) => errors.push(String(e.message || e)));
          try {
            const answer = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
            if (answer && answer.status() >= 400) throw new Error(`the page answers ${answer.status()}`);
            await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
            if (theme) {
              await within(page.evaluate(({ name, value, on }) => {
                const de = document.documentElement;
                if (name === 'class') de.classList.toggle(value, on);
                else if (on) de.setAttribute(name, value);
                else if (de.getAttribute(name) === value) de.removeAttribute(name);
              }, { ...theme, on: tone === 'dark' }));
            }
            await page.waitForTimeout(500);
            const facts = await within(page.evaluate(collect, MAX_TEXTS));
            if (!samePage(url, page.url())) throw Object.assign(new Error(`leads to ${page.url()}. That page was not checked, give its address if you want it`), { kind: 'redirected' });
            loaded++;
            texts += facts.texts.length;
            const look = JSON.stringify([facts.canvas, facts.texts.map((t) => [t.fg, t.layers])]);
            const same = tone === 'dark' && look === light;
            if (tone === 'light') light = look;
            if (same) notes.add(`${url}: dark looks the same as light. No dark theme, or it hangs on a switch: then use --theme-attr`);
            if (facts.unjudged) notes.add(`${url} at ${width}px, ${tone}: ${facts.unjudged} texts over a picture, a gradient or in a faded block. Look at them yourself`);
            if (facts.unread) notes.add(`${url} at ${width}px, ${tone}: ${facts.unread} texts beyond the first ${MAX_TEXTS} were not read`);
            const found = judge(facts, ctx, width === WIDTHS[0] && tone === TONES[0]);
            findings.push(...(same ? [] : found));
          } catch (e) {
            findings.push({ ...ctx, kind: e.kind || 'load-failed', detail: String(e.message || e).split('\n')[0] });
          }
          for (const e of errors) findings.push({ ...ctx, kind: 'console-error', detail: `"${plain(e).slice(0, 200)}"` });
          await within(context.close(), 5000).catch(() => {});
        }
      }
    }
  } finally {
    await within(browser.close(), 5000).catch(() => {});
  }
  for (const x of findings) x.detail = plain(x.detail);
  if (json) console.log(JSON.stringify(findings, null, 2));
  else for (const x of findings) console.log([x.kind, x.url, `${x.width}px`, x.tone, x.detail].join('\t'));
  for (const n of notes) console.error('NOTE ' + n);
  const counts = {};
  for (const x of findings) counts[x.kind] = (counts[x.kind] || 0) + 1;
  console.error(`pages ${urls.length}, runs ${loaded} of ${urls.length * WIDTHS.length * TONES.length}, texts ${texts}, findings ${findings.length}` +
    (findings.length ? ' (' + Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ') + ')' : ''));
  if (!loaded) {
    console.error('not one page that you asked for could be opened, so nothing was checked');
    return 2;
  }
  return findings.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
