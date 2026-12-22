// Render <out>/html/*.html (from build_set.py) to PNG, then a one-image overview of the whole set.
//   node scripts/render.mjs <kit dir>/out [name ...]
// Needs: npm install && npx playwright install chromium (or a local Chrome: CHROME=chrome).
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const OUT = path.resolve(process.argv[2] || 'out');
const pick = process.argv.slice(3);
const jobs = JSON.parse(fs.readFileSync(path.join(OUT, 'html/jobs.json'), 'utf8'));
const browser = await chromium.launch(process.env.CHROME ? { channel: process.env.CHROME } : {});
const shot = async (file, w, h, png) => {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto('file://' + file, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: png });
  await page.close();
};
for (const j of jobs.filter((j) => !pick.length || pick.includes(j.name))) {
  const dir = path.join(OUT, j.group);
  fs.mkdirSync(dir, { recursive: true });
  await shot(path.join(OUT, 'html', j.name + '.html'), j.w, j.h, path.join(dir, j.name + '.png'));
  console.log('ok', j.group + '/' + j.name);
}
// overview: pages in two rows of six, ads in one row
const tile = (j, h) => `<img src="file://${path.join(OUT, j.group, j.name + '.png')}" style="height:${h}px;border-radius:4px">`;
const rows = [jobs.filter((j) => j.group === 'pages').slice(0, 6), jobs.filter((j) => j.group === 'pages').slice(6), jobs.filter((j) => j.group === 'ads')];
const html = `<!doctype html><html><body style="margin:0;background:#181512;width:3000px;padding:40px;box-sizing:border-box;display:flex;flex-direction:column;gap:30px">${rows
  .map((r, i) => `<div style="display:flex;flex-wrap:wrap;gap:24px;justify-content:center">${r.map((j) => tile(j, i < 2 ? 600 : 360)).join('')}</div>`).join('')}</body></html>`;
fs.writeFileSync(path.join(OUT, 'html/overview.html'), html);
const page = await browser.newPage({ viewport: { width: 3000, height: 1000 } });
await page.goto('file://' + path.join(OUT, 'html/overview.html'), { waitUntil: 'networkidle' });
await page.screenshot({ path: path.join(OUT, 'overview.png'), fullPage: true });
await browser.close();
console.log('ok overview.png');
