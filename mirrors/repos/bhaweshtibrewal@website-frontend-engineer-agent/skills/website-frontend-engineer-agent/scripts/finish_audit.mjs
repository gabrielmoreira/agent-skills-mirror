#!/usr/bin/env node
// Finish audit for site pages: two widths, both tones, horizontal overflow, console errors, broken images,
// missing metadata and text contrast on computed colours.
// Playwright is an optional dependency: npm i -D playwright && npx playwright install chromium
// Usage: node finish_audit.mjs <base-url> [path ...]     (default path: /)
//        node finish_audit.mjs --urls urls.txt [--json]
// Exit code: 0 no findings, 1 findings, 2 setup or usage error.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const WIDTHS = [1440, 390];
export const TONES = ['light', 'dark'];
const MAX_TEXTS = 400;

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

// Runs inside the page. Returns raw facts; judgement happens in Node.
function collect(maxTexts) {
  const describe = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
  const de = document.documentElement;
  const out = { overflow: null, images: [], meta: {}, texts: [] };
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
  const pageBg = getComputedStyle(document.body).backgroundColor;
  const rootBg = getComputedStyle(de).backgroundColor;
  for (const el of document.querySelectorAll('body *')) {
    if (out.texts.length >= maxTexts) break;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own || !el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    let bg = '', image = false;
    for (let a = el; a; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.backgroundImage && s.backgroundImage !== 'none') { image = true; break; }
      const m = /rgba?\(([^)]+)\)/.exec(s.backgroundColor);
      const alpha = m ? (m[1].split(/[\s,/]+/).filter(Boolean)[3] ?? '1') : '0';
      if (Number(alpha) > 0) { bg = s.backgroundColor; break; }
    }
    if (image) continue;
    out.texts.push({ el: describe(el), text: el.textContent.trim().slice(0, 40), fg: cs.color,
      bg: bg || rootBg || pageBg, size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) || 400 });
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
  for (const t of facts.texts) {
    const fg = parseColor(t.fg);
    let bg = parseColor(t.bg);
    if (!fg) continue;
    if (!bg || bg.a === 0) bg = ctx.tone === 'dark' ? { r: 0, g: 0, b: 0, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };
    const ratio = contrast(blend(fg, blend(bg, { r: 255, g: 255, b: 255, a: 1 })), blend(bg, { r: 255, g: 255, b: 255, a: 1 }));
    const need = required(t.size, t.weight);
    if (ratio < need) add('contrast', `${t.el} "${t.text}" ${ratio.toFixed(2)}:1, needs ${need}:1`);
  }
  return f;
}

async function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  let urls;
  try {
    if (args[0] === '--urls' && args[1]) {
      const lines = readFileSync(args[1], 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
      urls = lines.flatMap((l) => normaliseUrls(l, []).length ? [new URL(l).href] : []).filter((u) => /^https?:/.test(u));
    } else if (args[0]) {
      urls = normaliseUrls(args[0], args.slice(1));
    } else {
      console.error('usage: node finish_audit.mjs <base-url> [path ...] | --urls urls.txt [--json]');
      return 2;
    }
  } catch (e) {
    console.error(`error: ${e.message}`);
    return 2;
  }
  let pw;
  try {
    pw = await import('playwright');
  } catch {
    console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
    return 2;
  }
  const browser = await pw.chromium.launch();
  const findings = [];
  try {
    for (const url of urls) {
      for (const width of WIDTHS) {
        for (const tone of TONES) {
          const ctx = { url, width, tone };
          const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: tone });
          const page = await context.newPage();
          const errors = [];
          page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
          page.on('pageerror', (e) => errors.push(String(e.message || e)));
          try {
            await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
            await page.waitForTimeout(300);
            const facts = await page.evaluate(collect, MAX_TEXTS);
            findings.push(...judge(facts, ctx, width === WIDTHS[0] && tone === TONES[0]));
          } catch (e) {
            findings.push({ ...ctx, kind: 'load-failed', detail: String(e.message || e).split('\n')[0] });
          }
          for (const e of errors) findings.push({ ...ctx, kind: 'console-error', detail: e.slice(0, 200) });
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  if (json) console.log(JSON.stringify(findings, null, 2));
  else for (const x of findings) console.log([x.kind, x.url, `${x.width}px`, x.tone, x.detail].join('\t'));
  const counts = {};
  for (const x of findings) counts[x.kind] = (counts[x.kind] || 0) + 1;
  console.error(`pages ${urls.length}, runs ${urls.length * WIDTHS.length * TONES.length}, findings ${findings.length}` +
    (findings.length ? ' (' + Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ') + ')' : ''));
  return findings.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
