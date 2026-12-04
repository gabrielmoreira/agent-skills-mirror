// Record your demo app (real deployment, real agent) to video and log named time marks for edit.py.
// TEMPLATE: adapt URL and the steps to your app. Keep one mark per moment you want to fast-forward from/to or stop on.
// Prereq: your demo app running (e.g. http://localhost:8765). Output: raw/<stamp>.webm + raw/<stamp>.marks.json
//   node record.cjs && python edit.py
const path = require('path'), fs = require('fs');
const { browser } = require('../lib.cjs');
const APP = process.env.DEMO_URL || 'http://localhost:8765/';
(async () => {
  const raw = path.resolve(__dirname, 'raw'); fs.mkdirSync(raw, { recursive: true });
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1, recordVideo: { dir: raw, size: { width: 1600, height: 900 } } });
  const page = await ctx.newPage(); const t0 = Date.now(); const marks = []; const errs = [];
  const mark = (name) => { marks.push({ name, t: (Date.now() - t0) / 1000 }); console.log(name, ((Date.now() - t0) / 1000).toFixed(1)); };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(APP); await page.waitForTimeout(2500); mark('open');

  // ---- act 1 · ground: ask the question, wait for the agent (this part is fast-forwarded by edit.py) ----
  await page.click('#q'); await page.waitForTimeout(1500);
  await page.click('#go'); mark('ask');
  await page.waitForFunction(() => /Answered/.test(document.querySelector('#status')?.textContent || ''), null, { timeout: 300000 }); mark('answer_done');
  await page.waitForTimeout(2500);
  for (let i = 0; i < 5; i++) { await page.evaluate(() => document.querySelector('#answer')?.scrollBy({ top: 110, behavior: 'smooth' })); await page.waitForTimeout(1300); }
  mark('read_done');
  // ---- act 2 · measure ----
  await page.click('[data-tab="trace"]'); mark('trace'); await page.waitForTimeout(6000);
  // ---- act 3 · govern ----
  await page.click('[data-tab="gov"]'); mark('gov'); await page.waitForTimeout(4000);
  await page.click('#trydeploy'); await page.waitForSelector('#deny', { state: 'visible', timeout: 60000 }); mark('denied'); await page.waitForTimeout(6000);
  mark('end');

  const video = page.video(); await ctx.close(); await b.close();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dest = path.join(raw, stamp + '.webm'); fs.renameSync(await video.path(), dest);
  fs.writeFileSync(path.join(raw, stamp + '.marks.json'), JSON.stringify({ video: dest, marks, errs }, null, 2));
  console.log('take', dest, errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
})();
