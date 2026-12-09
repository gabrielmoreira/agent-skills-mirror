// Render an HTML overlay template frame by frame to transparent PNGs with headless Chrome.
// Usage: node render_overlay.mjs <template.html> <timeline.json> <outDir> [--frames 0,30,60]
//
// Template contract:
//   window.setup(timeline) once, then window.render(t) per frame returning a deterministic
//   state signature string. Consecutive identical signatures are hard-linked for speed.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [, , htmlPath, timelinePath, outDir, flag, frameList] = process.argv;
if (!htmlPath || !timelinePath || !outDir) {
  console.error('usage: node render_overlay.mjs <template.html> <timeline.json> <outDir> [--frames 0,30,60]');
  process.exit(2);
}
const only = flag === '--frames' && frameList ? frameList.split(',').map(Number) : null;

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  for (const pkg of ['playwright-core', 'playwright']) {
    try { return require(pkg); } catch {}
  }
  const roots = ['/opt/homebrew/lib/node_modules', '/usr/local/lib/node_modules'];
  try {
    const globalRoot = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (globalRoot) roots.unshift(globalRoot);
  } catch {}
  for (const root of roots) {
    for (const pkg of ['playwright-core', 'playwright']) {
      try { return require(path.join(root, pkg)); } catch {}
    }
  }
  throw new Error('playwright-core not found (install with: npm i -g playwright-core)');
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find(p => fs.existsSync(p));
  if (!found) throw new Error('Chrome/Chromium not found (set CHROME_PATH)');
  return found;
}

const CHROME_ARGS = ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-gpu'];
const { chromium } = loadPlaywright();
const tl = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: CHROME_ARGS });

try {
  const page = await browser.newPage({ viewport: { width: tl.width, height: tl.height }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.resolve(htmlPath)).href);
  await page.evaluate(t => window.setup(t), tl);
  await page.evaluate(() => document.fonts.ready);

  fs.mkdirSync(outDir, { recursive: true });
  const total = Math.max(1, Math.round(tl.duration * tl.fps));
  const frames = only ?? [...Array(total).keys()];
  let prevSig = null;
  let prevFile = null;
  let rendered = 0;
  const t0 = Date.now();

  for (const f of frames) {
    const file = path.join(outDir, String(f).padStart(5, '0') + '.png');
    const sig = await page.evaluate(t => window.render(t), f / tl.fps);
    if (!only && sig === prevSig && prevFile) {
      fs.rmSync(file, { force: true });
      fs.linkSync(prevFile, file);
    } else {
      await page.screenshot({ path: file, omitBackground: true, type: 'png' });
      prevSig = sig;
      prevFile = file;
      rendered++;
    }
    if (f % 30 === 0) {
      process.stdout.write(`  frame ${f}/${total} (${rendered} unique, ${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
    }
  }
  console.log(`  done: ${frames.length} frames, ${rendered} unique renders, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
} finally {
  await browser.close();
}
