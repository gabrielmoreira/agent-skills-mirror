#!/usr/bin/env node
/**
 * Browser QA for a built Live2D-style index.html.
 *   node qa_capture.mjs --html dist/index.html --out qa [--video] [--video-seconds 24]
 * Writes screenshots, contact sheets (turn matrix, gaze, expressions, languages),
 * qa.json (console errors, FPS) and optionally a scripted demo recording (MP4).
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const { values: v } = parseArgs({
  options: {
    html: { type: 'string' }, out: { type: 'string' }, video: { type: 'boolean' },
    'video-seconds': { type: 'string' }, 'video-only': { type: 'boolean' }, 'video-lang': { type: 'string' },
  },
});
if (!v.html || !v.out) { console.log('usage: qa_capture.mjs --html <index.html> --out <dir> [--video] [--video-only]'); process.exit(1); }
const OUT = path.resolve(v.out);
fs.mkdirSync(OUT, { recursive: true });
const url = (q = '') => pathToFileURL(path.resolve(v.html)).href + q;
const GL_ARGS = ['--use-gl=angle', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, viewport, q = '?lang=en', extra = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: extra.dsf || 1, ...extra.ctx });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => errors.push(`requestfailed ${r.url().slice(0, 80)}`));
  await page.goto(url(q));
  await page.waitForFunction(() => window.live2d && window.live2d.ready, null, { timeout: 30000 });
  await sleep(300);
  return { ctx, page, errors };
}
async function still(page, params, expr = 'normal') {
  await page.evaluate(([p, e]) => {
    window.live2d.setAuto({ blink: false, breath: false });
    window.live2d.setExpression(e);
    window.live2d.setParams(p, { reset: true, instant: true });
    window.live2d.settle(1.2);
  }, [params, expr]);
  await sleep(120);
}
async function headShot(page, file) {
  const b = await page.evaluate(() => window.live2d.headBox());
  const vp = page.viewportSize();
  const clip = { x: Math.max(0, b.x), y: Math.max(0, b.y), width: Math.min(vp.width - Math.max(0, b.x), b.w), height: Math.min(vp.height - Math.max(0, b.y), b.h) };
  await page.screenshot({ path: file, clip });
  return file;
}
async function grid(files, labels, cols, outFile, cellW = 300) {
  const metas = await Promise.all(files.map((f) => sharp(f).metadata()));
  const cellH = Math.round(cellW * (metas[0].height / metas[0].width));
  const lh = 30;
  const rows = Math.ceil(files.length / cols);
  const comps = [];
  for (let i = 0; i < files.length; i++) {
    const x = (i % cols) * cellW, y = Math.floor(i / cols) * (cellH + lh);
    comps.push({ input: await sharp(files[i]).resize(cellW, cellH, { fit: 'contain', background: '#e9ecf6' }).png().toBuffer(), left: x, top: y });
    const esc = labels[i].replace(/&/g, '&amp;').replace(/</g, '&lt;');
    comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cellW}" height="${lh}"><rect width="100%" height="100%" fill="#111318"/><text x="${cellW / 2}" y="20" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#e8e8ee" text-anchor="middle">${esc}</text></svg>`), left: x, top: y + cellH });
  }
  await sharp({ create: { width: cols * cellW, height: rows * (cellH + lh), channels: 4, background: '#111318' } }).composite(comps).jpeg({ quality: 90 }).toFile(outFile);
  return outFile;
}

async function stills(browser) {
  const report = { scenarios: {}, errors: [] };
  const D = path.join(OUT, 'shots'); fs.mkdirSync(D, { recursive: true });
  const { ctx, page, errors } = await open(browser, { width: 1440, height: 900 });

  // R1 neutral full + head
  await still(page, {});
  await page.screenshot({ path: path.join(OUT, 'R1-neutral-desktop.png') });
  await headShot(page, path.join(D, 'neutral-head.png'));

  // R2 head turn matrix
  const turn = [];
  for (const ay of [1, 0, -1]) for (const ax of [-1, 0, 1]) {
    const f = path.join(D, `turn_${ax}_${ay}.png`);
    await still(page, { ax, ay, ebx: ax * 0.8, eby: ay * 0.8, bx: ax * 0.4 });
    turn.push({ f, l: `ax ${ax} / ay ${ay}` });
    await headShot(page, f);
  }
  await grid(turn.map((x) => x.f), turn.map((x) => x.l), 3, path.join(OUT, 'R2-turn-matrix.jpg'));
  // tilt
  const tilt = [];
  for (const az of [-12, 0, 12]) { const f = path.join(D, `tilt_${az}.png`); await still(page, { az }); await headShot(page, f); tilt.push({ f, l: `az ${az}°` }); }
  await grid(tilt.map((x) => x.f), tilt.map((x) => x.l), 3, path.join(OUT, 'R2b-tilt.jpg'));

  // R3 gaze
  const gaze = [];
  for (const [x, y] of [[-1, 1], [0, 1], [1, 1], [-1, 0], [0, 0], [1, 0], [-1, -1], [0, -1], [1, -1]]) {
    const f = path.join(D, `gaze_${x}_${y}.png`); await still(page, { ebx: x, eby: y }); await headShot(page, f); gaze.push({ f, l: `gaze ${x},${y}` });
  }
  await grid(gaze.map((x) => x.f), gaze.map((x) => x.l), 3, path.join(OUT, 'R3-gaze.jpg'));

  // R4 eyes, mouth, expressions
  const states = [];
  for (const [name, p] of [['eyes 1.0', {}], ['eyes 0.5', { eyeL: 0.5, eyeR: 0.5 }], ['eyes 0', { eyeL: 0, eyeR: 0 }], ['mouth 0.5', { mOpen: 0.5 }], ['mouth 1.0', { mOpen: 1 }], ['blush', { cheek: 1 }]]) {
    const f = path.join(D, `state_${name.replace(/\W+/g, '_')}.png`); await still(page, p); await headShot(page, f); states.push({ f, l: name });
  }
  await grid(states.map((x) => x.f), states.map((x) => x.l), 3, path.join(OUT, 'R4-eyes-mouth.jpg'));
  const exprs = [];
  for (const e of ['normal', 'smile', 'tsun', 'shy', 'wink', 'surprised', 'sleepy', 'angry']) {
    const f = path.join(D, `expr_${e}.png`);
    await page.evaluate((ex) => { window.live2d.setAuto({ blink: false, breath: false }); window.live2d.setMode('follow'); window.live2d.state.pointer = null; window.live2d.setExpression(ex); window.live2d.frozen = false; }, e);
    await page.evaluate(() => { window.live2d.state.t = 0; window.live2d.settle(1.5); window.live2d.frozen = true; });
    await sleep(80);
    await headShot(page, f); exprs.push({ f, l: e });
    await page.evaluate(() => { window.live2d.frozen = false; });
  }
  await grid(exprs.map((x) => x.f), exprs.map((x) => x.l), 4, path.join(OUT, 'R4b-expressions.jpg'));

  // R5 layer breakdown + wireframe
  await still(page, {});
  await page.evaluate(() => { window.live2d.toggle('layers', true); window.live2d.settle(1.5); });
  await sleep(150);
  await page.screenshot({ path: path.join(OUT, 'R5-layers-exploded.png') });
  await page.evaluate(() => { window.live2d.toggle('wire', true); window.live2d.settle(0.1); });
  await sleep(100);
  await page.screenshot({ path: path.join(OUT, 'R5-layers-exploded-wire.png') });
  await page.evaluate(() => { window.live2d.toggle('layers', false); window.live2d.settle(1.5); });
  await sleep(150);
  await page.screenshot({ path: path.join(OUT, 'R5-wireframe.png') });
  await page.evaluate(() => window.live2d.toggle('wire', false));

  // FPS in follow mode with a moving pointer
  await page.evaluate(() => { window.live2d.setAuto({ blink: true, breath: true }); window.live2d.setMode('follow'); window.live2d.setExpression('normal'); window.live2d.frozen = false; });
  const t0 = Date.now();
  let k = 0;
  while (Date.now() - t0 < 3000) { await page.mouse.move(720 + 500 * Math.cos(k / 8), 450 + 300 * Math.sin(k / 8)); k++; await sleep(16); }
  report.fpsDesktop = await page.evaluate(() => window.live2d.fps());
  report.errors.push(...errors);
  await ctx.close();

  // R6 languages
  const langs = [];
  for (const lang of ['zh', 'en', 'ja']) {
    const o = await open(browser, { width: 1440, height: 900 }, `?lang=${lang}`);
    await still(o.page, {}, 'normal');
    await o.page.evaluate(() => window.live2d.setMode('follow'));
    const f = path.join(OUT, `R6-ui-${lang}.png`);
    await o.page.screenshot({ path: f });
    langs.push({ f, l: lang });
    const texts = await o.page.evaluate(() => [...document.querySelectorAll('[data-i18n]')].map((e) => e.textContent).filter((s) => !s.trim()).length);
    report.scenarios[`emptyStrings_${lang}`] = texts;
    report.errors.push(...o.errors);
    await o.ctx.close();
  }
  await grid(langs.map((x) => x.f), langs.map((x) => x.l), 3, path.join(OUT, 'R6-languages.jpg'), 480);

  // R7 mobile
  const mob = await open(browser, { width: 390, height: 844 }, '?lang=ja', { dsf: 2, ctx: { isMobile: true, hasTouch: true } });
  await still(mob.page, {});
  await mob.page.evaluate(() => window.live2d.setMode('follow'));
  await mob.page.screenshot({ path: path.join(OUT, 'R7-mobile-ja.png') });
  report.fpsMobileEmu = await mob.page.evaluate(async () => { window.live2d.setMode('idle'); await new Promise((r) => setTimeout(r, 1500)); return window.live2d.fps(); });
  report.errors.push(...mob.errors);
  await mob.ctx.close();
  return report;
}

// Rig-viewer UI (assets/viewer): a scripted tour with a visible cursor, ~50 s
const CURSOR = `addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(90,140,255,.38);border:2px solid rgba(160,190,255,.9);pointer-events:none;z-index:99999;transition:transform .12s, background .12s';
  document.body.appendChild(c);
  addEventListener('pointermove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('pointerdown', () => { c.style.transform = 'scale(.7)'; c.style.background = 'rgba(255,125,157,.5)'; }, true);
  addEventListener('pointerup', () => { c.style.transform = ''; c.style.background = 'rgba(90,140,255,.38)'; }, true);
});`;
async function demoVideoRig(browser, lang) {
  const vdir = path.join(OUT, 'video-raw'); fs.mkdirSync(vdir, { recursive: true });
  const size = { width: 1920, height: 1080 };
  const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: vdir, size } });
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  await page.goto(url(`?lang=${lang}`));
  await page.waitForFunction(() => window.live2d && window.live2d.ready);
  await sleep(600);
  const steps = [];
  const start = Date.now();
  const mark = (s) => steps.push({ t: Number(((Date.now() - start) / 1000).toFixed(2)), s });
  let cur = [size.width / 2, size.height / 2];
  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const glide = async (x, y, ms = 360) => {
    const [x0, y0] = cur, t0 = Date.now();
    while (Date.now() - t0 < ms) { const u = ease((Date.now() - t0) / ms); await page.mouse.move(x0 + (x - x0) * u, y0 + (y - y0) * u); await sleep(16); }
    await page.mouse.move(x, y); cur = [x, y];
  };
  const path_ = async (ms, fn) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const [x, y] = fn((Date.now() - t0) / ms); await page.mouse.move(x, y); cur = [x, y]; await sleep(16); } };
  const center = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
  const press = async (sel, hold = 0) => { const [x, y] = await center(sel); await glide(x, y); await page.mouse.down(); await sleep(90); await page.mouse.up(); if (hold) await sleep(hold); };
  const drag = async (sel, fracs, msEach = 700) => {
    const [, , b] = await center(sel);
    const at = (f) => [b.x + b.width * f, b.y + b.height / 2];
    await glide(...at(fracs[0])); await page.mouse.down();
    for (const f of fracs.slice(1)) { const [x0] = cur, [x1, y1] = at(f); await path_(msEach, (u) => [x0 + (x1 - x0) * ease(u), y1]); }
    await page.mouse.up();
  };
  const head = await page.evaluate(() => { const b = window.live2d.headBox(); return [b.x + b.w / 2, b.y + b.h * 0.45]; });
  const body = [head[0], size.height * 0.62];
  const row = (k) => `#params .srow:has(span[data-i18n="${k}"]) input`;

  mark('mouse follow');
  await glide(head[0] + 400, head[1] - 120, 700);
  await path_(5200, (p) => [head[0] + 520 * Math.cos(p * Math.PI * 3), head[1] + 230 * Math.sin(p * Math.PI * 3)]);
  mark('click: hop + reaction');
  await glide(...body); await page.mouse.down(); await sleep(80); await page.mouse.up(); await sleep(1300);
  await page.mouse.down(); await sleep(80); await page.mouse.up(); await sleep(1300);
  mark('expressions');
  for (const e of ['smile', 'tsun', 'shy', 'wink', 'surprised', 'sleepy', 'normal']) await press(`#exprs [data-expr="${e}"]`, 820);
  mark('motions');
  await press('#motions [data-motion="nod"]', 1700);
  await press('#motions [data-motion="tilt"]', 2500);
  await press('#motions [data-motion="breeze"]', 4200);
  await press('#motions [data-motion="hop"]', 1300);
  if (await page.isVisible('#motions [data-motion="talk"]')) { await press('#motions [data-motion="talk"]', 3200); await press('#motions [data-motion="talk"]', 300); }
  mark('parameter sliders (drag pins a parameter)');
  await page.evaluate(() => window.live2d.setMode('idle'));
  await drag(row('p_ax'), [0.5, 0.05, 0.95, 0.5], 800);
  await drag(row('p_az'), [0.5, 0.1, 0.9, 0.5], 700);
  await drag(row('p_ebx'), [0.5, 0.0, 1.0, 0.5], 600);
  await drag(row('p_eyeL'), [0.83, 0.0, 0.83], 500);
  if (await page.isVisible(row('p_mOpen'))) await drag(row('p_mOpen'), [0.0, 0.9, 0.3, 0.8, 0.0], 380);
  await drag(row('p_cheek'), [0.0, 1.0], 700); await sleep(500);
  await drag(row('p_bz'), [0.5, 0.05, 0.95, 0.5], 800);
  await press('#btn-preset', 900);
  mark('physics: wind');
  await drag(row('s_wind'), [0.0, 0.8], 900); await sleep(3200);
  await drag(row('s_wind'), [0.8, 0.0], 500);
  mark('part layers on/off');
  await page.locator('#params').evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })); await sleep(700);
  for (const id of ['front_hair', 'side_lock_L', 'side_lock_R']) { if (await page.isVisible(`.layer[data-id="${id}"]`)) await press(`.layer[data-id="${id}"] input`, 500); }
  await sleep(900);
  for (const id of ['side_lock_R', 'side_lock_L', 'front_hair']) { if (await page.isVisible(`.layer[data-id="${id}"]`)) await press(`.layer[data-id="${id}"] input`, 350); }
  await page.locator('#params').evaluate((el) => el.scrollTo({ top: 0, behavior: 'smooth' }));
  mark('mesh + layer breakdown');
  await page.evaluate(() => window.live2d.setMode('follow'));
  await press('[data-act="wire"]', 1800);
  await press('[data-act="layers"]', 3200);
  await press('[data-act="wire"]', 1200);
  await press('[data-act="layers"]', 1500);
  mark('backgrounds');
  for (let i = 0; i < 4; i++) await press('#btn-bg', 1100);
  mark('languages');
  await press('#langs [data-lang="zh"]', 1100);
  await press('#langs [data-lang="en"]', 1100);
  await press(`#langs [data-lang="${lang}"]`, 500);
  await path_(2200, (p) => [head[0] - 450 + 900 * p, head[1] + 120 * Math.sin(p * 6)]);
  mark('end');
  const vpath = await page.video().path();
  await ctx.close();
  return { vpath, steps };
}

async function demoVideo(browser, seconds) {
  const vdir = path.join(OUT, 'video-raw'); fs.mkdirSync(vdir, { recursive: true });
  const size = { width: 1920, height: 1080 };
  const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: vdir, size } });
  const page = await ctx.newPage();
  await page.goto(url('?lang=en'));
  await page.waitForFunction(() => window.live2d && window.live2d.ready);
  if (await page.$('#motions')) {
    // new rig-viewer UI: record the scripted tour instead
    await ctx.close();
    const { vpath, steps } = await demoVideoRig(browser, v['video-lang'] || 'ja');
    fs.writeFileSync(path.join(OUT, 'demo-steps.json'), JSON.stringify(steps, null, 2));
    const mp4 = path.join(OUT, 'demo-1080p.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vpath, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-movflags', '+faststart', mp4]);
    return { mp4, steps };
  }
  const steps = [];
  const mark = (s) => steps.push({ t: Number(((Date.now() - start) / 1000).toFixed(2)), s });
  const start = Date.now();
  const move = async (ms, fn) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const [x, y] = fn((Date.now() - t0) / ms); await page.mouse.move(x, y); await sleep(16); } };
  const cx = size.width / 2, cy = size.height * 0.35;
  mark('follow: pointer circles the head');
  await move(4200, (p) => [cx + 620 * Math.cos(p * Math.PI * 2.5), cy + 260 * Math.sin(p * Math.PI * 2.5)]);
  mark('click: hop + reaction');
  await page.mouse.click(cx, size.height * 0.55); await sleep(1400);
  await page.mouse.click(cx, size.height * 0.55); await sleep(1400);
  mark('expressions');
  for (const e of ['smile', 'wink', 'surprised', 'shy', 'angry', 'normal']) {
    await page.click(`#exprs [data-expr="${e}"]`); await move(900, (p) => [cx + 300 * Math.sin(p * 3), cy + 60 * Math.cos(p * 2)]);
  }
  mark('talk mode');
  if (await page.isVisible('#modes [data-mode="talk"]')) { await page.click('#modes [data-mode="talk"]'); await sleep(3200); }
  else { await page.click('#modes [data-mode="idle"]'); await sleep(3200); }
  mark('language: zh -> ja');
  await page.click('#langs [data-lang="zh"]'); await sleep(1200);
  await page.click('#langs [data-lang="ja"]'); await sleep(1200);
  await page.click('#langs [data-lang="en"]');
  mark('layer breakdown');
  await page.click('#modes [data-mode="idle"]');
  await page.click('#btn-layers'); await sleep(3000);
  mark('wireframe');
  await page.click('#btn-wire'); await sleep(1800);
  await page.click('#btn-layers'); await sleep(2200);
  await page.click('#btn-wire');
  mark('green screen');
  await page.click('#modes [data-mode="follow"]'); await page.click('[data-bg="green"]');
  await move(2500, (p) => [cx - 500 + 1000 * p, cy + 100 * Math.sin(p * 6)]);
  await page.click('[data-bg="studio"]');
  const left = seconds * 1000 - (Date.now() - start);
  if (left > 0) await move(left, (p) => [cx + 400 * Math.cos(p * 4), cy + 150 * Math.sin(p * 4)]);
  mark('end');
  const vpath = await page.video().path();
  await ctx.close();
  const mp4 = path.join(OUT, 'demo-1080p.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vpath, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', mp4]);
  fs.writeFileSync(path.join(OUT, 'demo-steps.json'), JSON.stringify(steps, null, 2));
  return { mp4, steps };
}

const browser = await chromium.launch({ headless: true, args: GL_ARGS });
const prevPath = path.join(OUT, 'qa.json');
const report = v['video-only'] && fs.existsSync(prevPath)
  ? JSON.parse(fs.readFileSync(prevPath, 'utf8'))
  : { html: v.html, at: new Date().toISOString() };
try {
  if (!v['video-only']) Object.assign(report, await stills(browser));
  if (v.video || v['video-only']) report.video = await demoVideo(browser, Number(v['video-seconds'] || 26));
  if (report.video && report.video.rig) delete report.video.rig;
} finally { await browser.close(); }
report.verdict = (report.errors?.length || 0) === 0 ? 'PASS' : 'FAIL';
fs.writeFileSync(path.join(OUT, 'qa.json'), JSON.stringify(report, null, 2));
console.log(`QA ${report.verdict}: errors=${report.errors?.length ?? 0} fpsDesktop=${report.fpsDesktop} fpsMobileEmu=${report.fpsMobileEmu}${report.video ? ` video=${report.video.mp4}` : ''}`);
