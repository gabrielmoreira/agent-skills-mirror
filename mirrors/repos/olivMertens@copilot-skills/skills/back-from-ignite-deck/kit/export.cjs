// Export the deck for PDF and PPTX (see export.py for the PPTX).
// One capture per slide (final state, 2400x1350), plus one "zoom" page per zoomable thumbnail (the deck's own enlarged view),
// with every link's rectangle (external URLs, and "+N in References" -> References slide) and every video's rectangle + MP4 file.
// This script also writes the PDF (clickable links, zoom pages, demo stops). Then python export.py builds the PPTX.
//   node export.cjs && python export.py
const { D, OUT: HTML, URL, browser } = require('./lib.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const TMP = path.join(os.tmpdir(), D.slug + '_export'); fs.mkdirSync(TMP, { recursive: true });
for (const f of fs.readdirSync(TMP)) fs.unlinkSync(path.join(TMP, f)); // no stale captures
const VW = 1600, VH = 900, DSF = 1.5;
const FILES = { // videos that exist as files (better quality than the embedded copies)
  demoVideo: D.files && D.files.DEMOVIDEO ? path.resolve(__dirname, D.files.DEMOVIDEO) : null,
};

(async () => {
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1200);
  const ids = await p.evaluate(() => window.__deck.slides);
  await p.mouse.move(VW - 2, VH - 2);
  const vidCache = new Map(); let vn = 0;

  // save a <video>'s source as an MP4 file (data: URI -> file), once per distinct source
  async function saveVideo(handle) {
    const info = await handle.evaluate(v => ({ id: v.id, src: v.currentSrc || v.src }));
    if (FILES[info.id]) return FILES[info.id];
    const key = info.src.length + ':' + info.src.slice(-64);
    if (vidCache.has(key)) return vidCache.get(key);
    let file;
    if (info.src.startsWith('data:')) {
      file = path.join(TMP, 'v' + (++vn) + '.mp4');
      fs.writeFileSync(file, Buffer.from(info.src.slice(info.src.indexOf(',') + 1), 'base64'));
    } else file = decodeURI(info.src.replace(/^file:\/\/\//, ''));
    vidCache.set(key, file); return file;
  }
  // links, videos and the References hint inside the visible area
  const collect = (scope) => p.evaluate((scope) => {
    const root = scope === 'zoom' ? document.getElementById('zoom') : document;
    const vis = r => r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    const shown = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const box = r => ({ x: r.x, y: r.y, w: r.width, h: r.height });
    const links = [];
    for (const a of root.querySelectorAll('a[href]')) {
      const href = a.href; if (!/^(https?|mailto):/.test(href) || !shown(a)) continue;
      const rs = [...a.getClientRects()].filter(vis);
      if (!rs.length) continue;
      if (a.classList.contains('vid') || a.querySelector('img,h3')) links.push({ href, ...box(a.getBoundingClientRect()) }); // card: one box
      else rs.forEach(r => links.push({ href, ...box(r) }));
    }
    const refs = scope === 'zoom' ? [] : [...document.querySelectorAll('.slide.active .sm, .sm')].filter(e => /in References/.test(e.textContent) && shown(e))
      .map(e => e.getBoundingClientRect()).filter(vis).map(box);
    const vids = [...root.querySelectorAll(scope === 'zoom' ? 'video' : '.slide.active video')].filter(v => vis(v.getBoundingClientRect()) && getComputedStyle(v).visibility !== 'hidden')
      .map(v => box(v.getBoundingClientRect()));
    return { links, refs, vids };
  }, scope);

  const pages = [];
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    await p.evaluate(i => window.__deck.go(i), i); await p.waitForTimeout(1100);
    // pause every video on a representative frame (demo: the Fabric IQ stop)
    await p.evaluate(async (id) => {
      const vs = [...document.querySelectorAll('.slide.active video')];
      for (const v of vs) {
        const wait = (ev) => new Promise(r => { v.addEventListener(ev, r, { once: true }); setTimeout(r, 3000); });
        if (v.readyState < 1) await wait('loadedmetadata');
        v.pause(); if (!isFinite(v.duration)) continue;
        let t = v.duration * 0.45;
        if (v.id === 'demoVideo' && window.__demoVideo && window.__demoVideo.chapters.length) { const c = window.__demoVideo.chapters; t = c[Math.min(1, c.length - 1)].t + 0.6; }
        const s = wait('seeked'); v.currentTime = t; await s;
      }
      if (window.__demoVideo && id === 's-demovideo') { window.__demoVideo.theater(false); document.getElementById('demoVideo').style.transform = ''; }
      document.querySelectorAll('.slide.active .dv-state').forEach(e => e.style.visibility = 'hidden');
    }, id);
    await p.waitForTimeout(400);
    const meta = await collect('slide');
    const vh = await p.$$('.slide.active video');
    const vidsVisible = [];
    for (const h of vh) { const r = await h.boundingBox(); if (r && r.width > 2) vidsVisible.push({ ...{ x: r.x, y: r.y, w: r.width, h: r.height }, file: await saveVideo(h) }); }
    const img = path.join(TMP, String(i + 1).padStart(2, '0') + '.jpg');
    fs.writeFileSync(img, await p.screenshot({ type: 'jpeg', quality: 86 }));
    const notes = await p.evaluate(() => { const n = document.querySelector('.slide.active aside.notes'); return n ? n.innerText.trim() : ''; });
    const chaps = id === 's-demovideo' ? await p.$$eval('#s-demovideo .dv-chaps li', ls => ls.map(l => { const r = l.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })) : [];
    const page = { id, img: path.basename(img), links: meta.links, refs: meta.refs, videos: vidsVisible, notes, zooms: [], kind: 'slide', chaps };
    pages.push(page);

    // zoomable thumbnails: open each in the deck's own zoom view and capture it
    const zs = await p.$$eval('.slide.active [data-zoom]', els => els.map(e => { const r = e.getBoundingClientRect(); return { key: e.dataset.zoom, x: r.x, y: r.y, w: r.width, h: r.height, vis: r.width > 2 }; }).filter(z => z.vis));
    for (let z = 0; z < zs.length; z++) {
      await p.click(`.slide.active [data-zoom="${zs[z].key}"]`, { timeout: 5000 }).catch(e => console.log('  click failed', zs[z].key, e.message.split(String.fromCharCode(10))[0])); await p.waitForTimeout(1300);
      const open = await p.evaluate(() => document.getElementById('zoom').classList.contains('show'));
      if (!open) { console.log('  zoom did not open', id, zs[z].key); continue; }
      await p.evaluate(async () => {
        const v = document.querySelector('#zoom video'); if (!v || !document.getElementById('zoom').classList.contains('vidz')) return;
        const wait = (ev) => new Promise(r => { v.addEventListener(ev, r, { once: true }); setTimeout(r, 3000); });
        if (v.readyState < 1) await wait('loadedmetadata');
        v.pause(); if (!isFinite(v.duration)) return; const s = wait('seeked'); v.currentTime = v.duration * 0.55; await s;
      });
      await p.waitForTimeout(350);
      const zm = await collect('zoom');
      const zvh = (await p.evaluate(() => document.getElementById('zoom').classList.contains('vidz'))) ? await p.$('#zoom video') : null;
      const zv = [];
      if (zvh) { const r = await zvh.boundingBox(); if (r && r.width > 2) zv.push({ x: r.x, y: r.y, w: r.width, h: r.height, file: await saveVideo(zvh) }); }
      const zimg = path.join(TMP, String(i + 1).padStart(2, '0') + '-z' + (z + 1) + '.jpg');
      fs.writeFileSync(zimg, await p.screenshot({ type: 'jpeg', quality: 88 }));
      const zp = { id: id + '-z' + (z + 1), parent: id, img: path.basename(zimg), links: zm.links, refs: [], videos: zv, notes: '', kind: 'zoom', thumb: zs[z] };
      page.zooms.push(zp.id); pages.push(zp);
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
      if (await p.evaluate(() => document.getElementById('zoom').classList.contains('show'))) { await p.click('#zoom'); await p.waitForTimeout(400); }
    }
    console.log(id.padEnd(13), 'links', meta.links.length, 'refs', meta.refs.length, 'videos', vidsVisible.length, 'zooms', page.zooms.length);
  }
  // demo stops as extra PDF pages are taken from the MP4 by export_en.py (ffmpeg); pass the chapter times
  await p.evaluate(i => window.__deck.go(i), ids.indexOf('s-demovideo')); await p.waitForTimeout(600);
  const chapters = await p.evaluate(() => window.__demoVideo ? window.__demoVideo.chapters.map(c => ({ t: c.t, title: c.title })) : []);
  fs.writeFileSync(path.join(TMP, 'export.json'), JSON.stringify({ viewport: { w: VW, h: VH }, pages, chapters, demo: FILES.demoVideo }, null, 1));
  console.log('pages', pages.length, 'videos saved', vidCache.size, 'errors', errs);

  // ---- PDF: one 1600x900 page per capture + the 6 demo stops (frames from the MP4), every link clickable ----
  const { execFileSync } = require('child_process');
  const stops = (FILES.demoVideo ? chapters : []).map((c, k) => {
    const f = path.join(TMP, 'stop' + (k + 1) + '.jpg');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(c.t + 1.5), '-i', FILES.demoVideo, '-frames:v', '1', '-q:v', '3', f]);
    return { id: 'demo-stop' + (k + 1), img: path.basename(f), title: c.title };
  });
  const fx = 1600 / VW, fy = 900 / VH;
  const A = (r, href, title) => `<a href="${href}" title="${title || ''}" style="left:${(r.x * fx).toFixed(1)}px;top:${(r.y * fy).toFixed(1)}px;width:${(r.w * fx).toFixed(1)}px;height:${(r.h * fy).toFixed(1)}px"></a>`;
  const b64 = f => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(TMP, f)).toString('base64');
  const out = [];
  for (const pg of pages) {
    const ls = [];
    if (pg.kind === 'zoom') ls.push(A({ x: 0, y: 0, w: VW, h: VH }, '#' + pg.parent, 'Back to the slide'));
    pg.links.forEach(l => ls.push(A(l, l.href.replace(/"/g, '&quot;'), l.href)));
    pg.refs.forEach(r => ls.push(A(r, '#s-refs', 'References')));
    (pg.zooms || []).forEach(zid => { const z = pages.find(q => q.id === zid); ls.push(A(z.thumb, '#' + zid, 'Enlarged view')); });
    (pg.chaps || []).forEach((r, k) => stops[k] && ls.push(A(r, '#' + stops[k].id, stops[k].title)));
    if (pg.id === 's-demovideo' && pg.videos[0] && stops[0]) ls.push(A(pg.videos[0], '#' + stops[0].id, 'Demo stops'));
    out.push(`<section id="${pg.id}"><img src="${b64(pg.img)}">${ls.join('')}</section>`);
    if (pg.id === 's-demovideo') stops.forEach((st, k) => out.push(`<section id="${st.id}"><img src="${b64(st.img)}">${A({ x: 0, y: 0, w: VW, h: VH }, '#s-demovideo', 'Back to the demo slide')}</section>`));
  }
  const html = '<!doctype html><html><head><meta charset="utf-8"><style>@page{size:1600px 900px;margin:0}html,body{margin:0}section{position:relative;width:1600px;height:900px;overflow:hidden;page-break-after:always;break-after:page}section img{display:block;width:1600px;height:900px}section a{position:absolute;display:block}</style></head><body>' + out.join('') + '</body></html>';
  const PDF = HTML.replace(/\.html$/i, '.pdf');
  const pp = await b.newPage(); await pp.setContent(html, { waitUntil: 'load' }); await pp.waitForTimeout(500);
  await pp.pdf({ path: PDF, width: '1600px', height: '900px', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  fs.writeFileSync(path.join(TMP, 'stops.json'), JSON.stringify(stops));
  console.log('pdf', PDF, out.length, 'pages', Math.round(fs.statSync(PDF).size / 1024), 'KB');
  await b.close();
})();
