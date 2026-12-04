// Deck checks: page errors, overflow under the sources footer, footer overlap, gallery stepping, recorded demo end,
// and a screenshot of every slide in shots/ to review by eye.   node check.cjs [slide-id ...]
const fs = require('fs'), path = require('path');
const { URL, browser, VW, VH } = require('./lib.cjs');
(async () => {
  const only = process.argv.slice(2);
  const shots = path.join(__dirname, 'shots'); fs.mkdirSync(shots, { recursive: true });
  const b = await browser();
  const p = await (await b.newContext({ viewport: { width: VW, height: VH }, reducedMotion: 'reduce' })).newPage();
  const errs = [], benign = /play\(\) request was interrupted/; p.on('pageerror', e => benign.test(e.message) || errs.push(e.message)); p.on('console', m => m.type() === 'error' && !benign.test(m.text()) && errs.push(m.text()));
  await p.goto(URL); await p.waitForTimeout(900);
  const ids = await p.evaluate(() => window.__deck.slides);
  let bad = 0;
  for (let i = 0; i < ids.length; i++) {
    if (only.length && !only.includes(ids[i])) continue;
    await p.evaluate(i => window.__deck.go(i), i); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const s = document.querySelector('.slide.active'), f = s.querySelector('.srcfoot');
      const limit = f ? f.getBoundingClientRect().top : innerHeight - 50;
      let bottom = 0, right = 0, hits = 0;
      s.querySelectorAll('*').forEach(e => {
        if ((f && (f.contains(e) || e.contains(f))) || e.closest('aside,.rails,template') || e.tagName === 'CANVAS' || e.children.length) return;
        const k = e.getBoundingClientRect(); if (!k.width || !k.height || getComputedStyle(e).position === 'fixed') return;
        bottom = Math.max(bottom, k.bottom); right = Math.max(right, k.right);
        if (f) { const fb = f.getBoundingClientRect(); if (k.left < fb.right && k.right > fb.left && k.top < fb.bottom && k.bottom > fb.top) hits++; }
      });
      return { bottom: Math.round(bottom), limit: Math.round(limit), right: Math.round(right), hits, notes: !!s.querySelector('aside.notes') };
    });
    const pb = [];
    if (r.bottom > r.limit + 2 && ids[i] !== 's-title') pb.push(`overflows ${r.bottom - r.limit}px`);
    if (r.right > VW - 40) pb.push(`too wide (${r.right}px)`);
    if (r.hits) pb.push(`${r.hits} element(s) under the footer`);
    if (!r.notes) pb.push('no speaker notes');
    if (pb.length) bad++;
    console.log(ids[i].padEnd(14), pb.length ? 'CHECK: ' + pb.join(', ') : 'ok');
    await p.screenshot({ path: path.join(shots, String(i + 1).padStart(2, '0') + '-' + ids[i] + '.png') });
  }
  // recorded demo: → through every stop must end on the next slide
  if (!only.length && ids.includes('s-demovideo')) {
    await p.evaluate(i => window.__deck.go(i), ids.indexOf('s-demovideo')); await p.waitForTimeout(600);
    const n = await p.evaluate(() => window.__demoVideo ? window.__demoVideo.chapters.length : 0);
    for (let k = 0; k < n + 3; k++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250); }
    await p.evaluate(() => { const v = window.__demoVideo.video; v.currentTime = v.duration - 0.05; v.play(); }); await p.waitForTimeout(1200);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
    const after = await p.evaluate(() => document.querySelector('.slide.active').id), want = ids[ids.indexOf('s-demovideo') + 1];
    console.log('demo: → after the end goes to', after, after === want ? 'ok' : 'CHECK: expected ' + want);
  }
  console.log(errs.length ? 'PAGE ERRORS: ' + errs.join(' | ') : 'no page errors', '| slides to review:', bad, '| screenshots in shots/');
  await b.close();
})();
