#!/usr/bin/env python3
"""
Step 2: Capture full vertical pages, seamless horizontal carousel/scroll overflows,
and real body cross-links + unlocalized link inventories for any website.

Usage:
  python3 capture_site.py --routes "./output/routes.json" --out-dir "./output" --media light --session "site-map"
"""
import argparse
import json
import os
import subprocess
import time
from urllib.parse import urlparse
from PIL import Image

SCALE = 1.0
JPEG_QUALITY = 94
MAX_OVERFLOW_PX = 4320
TMP_FULL = "/tmp/stfc_full.png"
TMP_VP = "/tmp/stfc_vp.png"

JS_PREP_AND_FIND = r"""(() => {
  if (!document.getElementById('__stfc_no_sb')) {
    const st = document.createElement('style');
    st.id = '__stfc_no_sb';
    st.textContent = '::-webkit-scrollbar{display:none!important;width:0!important;height:0!important;}html,body{scrollbar-width:none!important;}';
    document.head.appendChild(st);
  }
  document.querySelectorAll('[data-stfc-c]').forEach(e => e.removeAttribute('data-stfc-c'));
  document.querySelectorAll('[data-stfc-track]').forEach(e => e.removeAttribute('data-stfc-track'));
  document.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });

  // Dismiss cookie consent / promo overlays & pause auto-playing carousels for deterministic capture
  for (const btn of document.querySelectorAll('button, [role="button"]')) {
    const t = (btn.innerText || btn.getAttribute('aria-label') || '').trim().toLowerCase();
    if (t === 'accept' || t === 'accept all' || t === 'decline' || t.includes('pause slideshow')) {
      try { btn.click(); } catch {}
    }
  }
  for (const dlg of document.querySelectorAll('[role="dialog"], [class*="cookie"], [id*="cookie"]')) {
    const r = dlg.getBoundingClientRect();
    if (r.width > 200 && r.height > 40 && r.height < 420 && getComputedStyle(dlg).position === 'fixed') {
      dlg.style.setProperty('display', 'none', 'important');
    }
  }
  for (const sw of document.querySelectorAll('.swiper')) {
    try { if (sw.swiper && sw.swiper.autoplay) sw.swiper.autoplay.stop(); } catch {}
    try { if (sw.swiper && typeof sw.swiper.slideTo === 'function') sw.swiper.slideTo(0, 0, false); } catch {}
  }

  // Unlock full-viewport SPA inner vertical scrollers (e.g. height:100vh + inner overflow-y:auto)
  if (document.documentElement.scrollHeight <= window.innerHeight + 60) {
    const innerScrollers = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 120 && el.clientWidth >= 900) {
        innerScrollers.push(el);
      }
    }
    if (innerScrollers.length) {
      innerScrollers.sort((a, b) => b.scrollHeight - a.scrollHeight);
      let cur = innerScrollers[0];
      while (cur && cur !== document) {
        if (cur.style) {
          cur.style.setProperty('height', 'auto', 'important');
          cur.style.setProperty('max-height', 'none', 'important');
          cur.style.setProperty('overflow', 'visible', 'important');
          cur.style.setProperty('overflow-y', 'visible', 'important');
          if (getComputedStyle(cur).position === 'fixed') cur.style.setProperty('position', 'relative', 'important');
        }
        cur = cur.parentElement;
      }
      document.documentElement.style.setProperty('height', 'auto', 'important');
      document.documentElement.style.setProperty('overflow', 'visible', 'important');
      document.body.style.setProperty('height', 'auto', 'important');
      document.body.style.setProperty('overflow', 'visible', 'important');
    }
  }

  const vpW = document.documentElement.clientWidth || window.innerWidth;
  const fullH = document.documentElement.scrollHeight;
  const carousels = [];
  const marked = new Set();
  let cid = 0;

  function registerCarousel(hostEl, trackEl, kind) {
    if (!hostEl || !trackEl || marked.has(hostEl) || marked.has(trackEl)) return;
    const er = hostEl.getBoundingClientRect();
    if (er.height < 64 || er.width < 320 || er.height > 960) return;
    const slides = Array.from(trackEl.children).filter(c => {
      const r = c.getBoundingClientRect();
      return r.width > 40 && r.height > 28;
    });
    if (slides.length < 2) return;
    const rects = slides.map(s => s.getBoundingClientRect());
    const xs = new Set(rects.map(r => Math.round(r.left / 40)));
    if (xs.size < 2) return;
    const minL = Math.min(...rects.map(r => r.left));
    const maxR = Math.max(...rects.map(r => r.right));
    const overflowR = Math.round(Math.max(maxR - er.right, (kind === 'scroll' ? (trackEl.scrollWidth - hostEl.clientWidth) : 0)));
    if (overflowR <= 120) return;

    marked.add(hostEl);
    marked.add(trackEl);
    hostEl.setAttribute('data-stfc-c', String(cid));
    trackEl.setAttribute('data-stfc-track', String(cid));
    const sec = hostEl.closest('section, article, div[class*="section"], div[class*="carousel"]');
    const hd = sec ? sec.querySelector('h1, h2, h3') : null;
    const heading = hd ? (hd.innerText || hd.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    carousels.push({
      cid, kind,
      y: Math.round(er.top + window.scrollY),
      h: Math.round(er.height),
      embLeft: Math.round(Math.max(0, er.left)),
      embRight: Math.round(Math.min(vpW, er.right)),
      totalW: Math.round(Math.max(maxR - minL, trackEl.scrollWidth || 0)),
      overflowR,
      slideCount: slides.length,
      heading
    });
    cid++;
  }

  // Tier 1: Known carousel libraries anywhere in document (Embla / Swiper / Slick)
  for (const emb of document.querySelectorAll('.embla')) {
    const tr = emb.querySelector('.embla__container');
    if (tr) registerCarousel(emb, tr, 'transform');
  }
  for (const sw of document.querySelectorAll('.swiper')) {
    const tr = sw.querySelector(':scope > .swiper-wrapper') || sw.querySelector('.swiper-wrapper');
    if (tr) {
      const isCssMode = sw.classList.contains('swiper-css-mode') || getComputedStyle(tr).overflowX === 'auto' || getComputedStyle(tr).overflowX === 'scroll';
      registerCarousel(isCssMode ? tr : sw, tr, isCssMode ? 'scroll' : 'transform');
    }
  }
  for (const sl of document.querySelectorAll('.slick-list')) {
    const tr = sl.querySelector('.slick-track');
    if (tr) registerCarousel(sl, tr, 'transform');
  }

  // Tier 2: Native CSS overflow-x: auto/scroll horizontal containers
  for (const el of document.querySelectorAll('*')) {
    if (marked.has(el) || el.closest('[data-stfc-c]')) continue;
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 120) {
      registerCarousel(el, el, 'scroll');
    }
  }

  // Tier 3: Generic hidden/clip carousel viewport containing a horizontally overflowing track
  for (const el of document.querySelectorAll('*')) {
    if (marked.has(el) || el.closest('[data-stfc-c]')) continue;
    const cs = getComputedStyle(el);
    if (cs.overflowX !== 'hidden' && cs.overflowX !== 'clip') continue;
    const er = el.getBoundingClientRect();
    if (er.height < 80 || er.height > 960 || er.width < 320) continue;
    for (const ch of el.children) {
      if (marked.has(ch) || ch.children.length < 2) continue;
      const kids = Array.from(ch.children).filter(k => { const r = k.getBoundingClientRect(); return r.width > 40 && r.height > 28; });
      if (kids.length < 2) continue;
      const rects = kids.map(k => k.getBoundingClientRect());
      const maxR = Math.max(...rects.map(r => r.right));
      if (maxR - er.right > 120) {
        registerCarousel(el, ch, 'transform');
        break;
      }
    }
  }

  const main = document.querySelector('main') || document.body;
  const h1El = main.querySelector('h1') || document.querySelector('h1');
  const h2s = Array.from(main.querySelectorAll('h2')).map(e => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 8);
  const bodyLinks = Array.from(new Set(
    Array.from(main.querySelectorAll('a[href]')).map(a => {
      try { const u = new URL(a.href); return u.protocol.startsWith('http') ? (u.origin + u.pathname) : ''; } catch { return ''; }
    }).filter(Boolean)
  )).slice(0, 200);

  return JSON.stringify({
    vpW, fullH,
    title: document.title,
    finalUrl: location.href,
    h1: h1El ? (h1El.innerText || h1El.textContent || '').replace(/\s+/g, ' ').trim() : '',
    h2s,
    bg: getComputedStyle(document.body).backgroundColor,
    htmlClass: document.documentElement.className,
    bodyLinks,
    carousels
  });
})()"""

JS_SHIFT = r"""((cid, kind, deltaX) => {
  const host = document.querySelector(`[data-stfc-c="${cid}"]`);
  const track = document.querySelector(`[data-stfc-track="${cid}"]`);
  if (!host || !track) return -1;
  if (kind === 'scroll') {
    host.style.setProperty('scroll-snap-type', 'none', 'important');
    host.style.setProperty('scroll-behavior', 'auto', 'important');
    host.scrollLeft = deltaX;
  } else {
    if (track.dataset.origStyle === undefined) track.dataset.origStyle = track.style.transform || '';
    if (track.dataset.baseTx === undefined) {
      const m = getComputedStyle(track).transform;
      let tx = 0;
      if (m && m !== 'none') {
        const vals = m.match(/matrix\(([^)]+)\)/);
        if (vals) tx = parseFloat(vals[1].split(',')[4]) || 0;
      }
      track.dataset.baseTx = String(tx);
    }
    track.style.transition = 'none';
    track.style.transform = `translate3d(${parseFloat(track.dataset.baseTx) - deltaX}px, 0px, 0px)`;
  }
  return Math.round(host.getBoundingClientRect().top);
})"""

JS_RESTORE = r"""((cid, kind) => {
  const host = document.querySelector(`[data-stfc-c="${cid}"]`);
  const track = document.querySelector(`[data-stfc-track="${cid}"]`);
  if (!host || !track) return;
  if (kind === 'scroll') host.scrollLeft = 0;
  else if (track.dataset.origStyle !== undefined) track.style.transform = track.dataset.origStyle;
})"""

USE_AUTO_CONNECT = False

def ab(session, *args, timeout=45):
    cmd = ["agent-browser", "--session", session]
    if USE_AUTO_CONNECT:
        cmd.append("--auto-connect")
    cmd.extend(args)
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    return res.returncode, res.stdout.strip(), res.stderr.strip()

def parse_json(out):
    v = json.loads(out.strip())
    return json.loads(v) if isinstance(v, str) else v

def hydrate(session, scroll_h):
    steps = min(14, max(2, scroll_h // 1600))
    if steps > 1:
        step_y = scroll_h // steps
        for i in range(1, steps + 1):
            ab(session, "eval", f"window.scrollTo(0, {min(scroll_h, i * step_y)})", timeout=10)
            time.sleep(0.15)
    ab(session, "eval", "window.scrollTo(0, 0)", timeout=10)
    time.sleep(0.45)

def capture_vertical_stitched(session, url, scroll_h, vp_w):
    pieces = []
    y = 0
    step = 880
    first = True
    url_path = urlparse(url).path.rstrip("/")
    while y < scroll_h:
        _, cur_u, _ = ab(session, "eval", "location.href", timeout=10)
        if url_path and url_path not in cur_u:
            ab(session, "open", url, timeout=30)
            ab(session, "wait", "--load", "networkidle", timeout=20)
            ab(session, "eval", JS_PREP_AND_FIND, timeout=15)
        ab(session, "eval", f"window.scrollTo(0, {y})", timeout=15)
        time.sleep(0.22)
        if not first:
            ab(session, "eval", "document.querySelectorAll('header, .header, nav').forEach(h => { const p=getComputedStyle(h).position; if(p==='fixed'||p==='sticky') h.style.visibility='hidden'; })", timeout=10)
        if os.path.exists(TMP_VP): os.remove(TMP_VP)
        ab(session, "screenshot", TMP_VP, timeout=25)
        im = Image.open(TMP_VP).convert("RGB")
        dpr = max(1.0, round(im.width / float(vp_w), 2))
        css_h = int(round(im.height / dpr))
        # Downsample 2x Retina tile cleanly to 1x native CSS pixel width (supersampled crispness)
        im = im.crop((0, 0, min(im.width, int(round(vp_w * dpr))), im.height))
        if im.width != vp_w or im.height != css_h:
            im = im.resize((vp_w, css_h), Image.Resampling.LANCZOS)
        actual_y = int(json.loads(ab(session, "eval", "Math.round(window.scrollY)", timeout=10)[1]))
        pieces.append((actual_y, im))
        first = False
        if actual_y + im.height >= scroll_h - 4:
            break
        y = actual_y + step
    ab(session, "eval", "document.querySelectorAll('header, .header, nav').forEach(h => h.style.visibility='')", timeout=10)
    ab(session, "eval", "window.scrollTo(0, 0)", timeout=10)
    total_h = max(ay + p.height for ay, p in pieces)
    canvas = Image.new("RGB", (vp_w, total_h), (255, 255, 255))
    for ay, p in pieces:
        canvas.paste(p, (0, ay))
    return canvas

def capture_overflow(session, pid, c, out_ov_dir, vp_w=1440):
    cid, kind = c["cid"], c["kind"]
    emb_l, emb_r, emb_h, rem = c["embLeft"], c["embRight"], c["h"], c["overflowR"]
    scroll_y = c["y"] if emb_h >= 800 else max(0, c["y"] - 40)
    ab(session, "eval", f"window.scrollTo(0, {scroll_y})", timeout=10)
    # Hide fixed/sticky site header & cookie banners during horizontal overflow capture so they don't repeat over slides 2..N
    ab(session, "eval", "document.querySelectorAll('header, .header, nav[aria-label*=\"Main\"]').forEach(h => { const p=getComputedStyle(h).position; if(p==='fixed'||p==='sticky') h.style.visibility='hidden'; })", timeout=10)
    time.sleep(0.25)
    is_full_bleed = (emb_r - emb_l) >= (vp_w - 8)
    usable_w = (emb_r - emb_l) if is_full_bleed else max(200, emb_r - emb_l - 24)
    cap_target = min(rem, MAX_OVERFLOW_PX)
    pieces = []
    shifted = 0
    while shifted < cap_target:
        take = min(usable_w, cap_target - shifted)
        new_shift = shifted + take
        _, out, _ = ab(session, "eval", f"({JS_SHIFT})({cid}, '{kind}', {new_shift})", timeout=15)
        try: vp_top = int(json.loads(out))
        except Exception: vp_top = 0 if emb_h >= 800 else 40
        time.sleep(0.25)
        if os.path.exists(TMP_VP): os.remove(TMP_VP)
        ab(session, "screenshot", TMP_VP, timeout=20)
        im = Image.open(TMP_VP).convert("RGB")
        dpr = max(1.0, round(im.width / float(vp_w), 2))
        y0 = max(0, int(round(vp_top * dpr)))
        y1 = min(im.height, y0 + int(round(emb_h * dpr)))
        x1 = min(im.width, int(round(emb_r * dpr)))
        x0 = max(0, x1 - int(round(take * dpr)))
        if y1 > y0 and x1 > x0:
            crop = im.crop((x0, y0, x1, y1))
            if dpr > 1.05:
                crop = crop.resize((max(1, int(round(crop.width / dpr))), max(1, int(round(crop.height / dpr)))), Image.Resampling.LANCZOS)
            pieces.append(crop)
        shifted = new_shift
    ab(session, "eval", f"({JS_RESTORE})({cid}, '{kind}')", timeout=10)
    ab(session, "eval", "document.querySelectorAll('header, .header, nav[aria-label*=\"Main\"]').forEach(h => h.style.visibility='')", timeout=10)
    if not pieces:
        return None
    stitched_w = sum(p.width for p in pieces)
    stitched_h = min(p.height for p in pieces)
    stitched = Image.new("RGB", (stitched_w, stitched_h), (255, 255, 255))
    cx = 0
    for p in pieces:
        stitched.paste(p.crop((0, 0, p.width, stitched_h)), (cx, 0))
        cx += p.width
    sw, sh = max(1, int(round(stitched_w * SCALE))), max(1, int(round(stitched_h * SCALE)))
    fname = f"{pid}_c{cid}.jpg"
    out_im = stitched if (sw == stitched_w and sh == stitched_h) else stitched.resize((sw, sh), Image.Resampling.LANCZOS)
    out_im.save(os.path.join(out_ov_dir, fname), "JPEG", quality=JPEG_QUALITY, subsampling=0, optimize=True)
    return {**c, "file": f"overflows/{fname}", "capturedOverflowPx": stitched_w, "scaledW": sw, "scaledH": sh, "truncated": rem > MAX_OVERFLOW_PX}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--routes", required=True, help="Path to routes.json")
    ap.add_argument("--out-dir", required=True, help="Output directory")
    ap.add_argument("--media", default="light", choices=["light", "dark"])
    ap.add_argument("--restore-media", default="dark", choices=["light", "dark"])
    ap.add_argument("--session", default="site-map")
    ap.add_argument("--auto-connect", action="store_true", help="Attach to user's running Chrome instead of isolated headless Chromium")
    ap.add_argument("--dpr", type=int, default=2, help="Device scale factor (2 = Retina 2x supersampled)")
    ap.add_argument("--max-carousels", type=int, default=4)
    args = ap.parse_args()
    global USE_AUTO_CONNECT, TMP_FULL, TMP_VP
    USE_AUTO_CONNECT = bool(args.auto_connect)
    safe_sess = "".join(c if c.isalnum() or c in "-_" else "_" for c in args.session)
    TMP_FULL = f"/tmp/stfc_full_{safe_sess}.png"
    TMP_VP = f"/tmp/stfc_vp_{safe_sess}.png"

    cfg = json.load(open(args.routes, encoding="utf-8"))
    pages_in = cfg["pages"]
    full_dir = os.path.join(args.out_dir, "full")
    ov_dir = os.path.join(args.out_dir, "overflows")
    os.makedirs(full_dir, exist_ok=True)
    os.makedirs(ov_dir, exist_ok=True)
    out_meta = os.path.join(args.out_dir, "sitemap-data.json")

    results = []
    try:
        ab(args.session, "set", "viewport", "1440", "900", str(args.dpr))
        ab(args.session, "set", "media", args.media)
        for idx, p in enumerate(pages_in, 1):
            pid, url = p["id"], p["url"]
            t0 = time.time()
            print(f"[{idx:02d}/{len(pages_in)}] {pid}: {url}", flush=True)
            try:
                ab(args.session, "open", url, timeout=45)
                try:
                    ab(args.session, "wait", "--load", "networkidle", timeout=15)
                except subprocess.TimeoutExpired:
                    time.sleep(2.0)
                _, out0, _ = ab(args.session, "eval", JS_PREP_AND_FIND, timeout=15)
                info0 = parse_json(out0)
                if info0["fullH"] < 14000:
                    hydrate(args.session, info0["fullH"])
                _, out1, _ = ab(args.session, "eval", JS_PREP_AND_FIND, timeout=15)
                info = parse_json(out1)
                vp_w, full_h = info["vpW"], info["fullH"]

                if full_h * args.dpr < 15000:
                    if os.path.exists(TMP_FULL): os.remove(TMP_FULL)
                    ab(args.session, "screenshot", "--full", TMP_FULL, timeout=45)
                    raw_im = Image.open(TMP_FULL).convert("RGB")
                    dpr_actual = max(1.0, round(raw_im.width / float(vp_w), 2))
                    crop_w = min(raw_im.width, int(round(vp_w * dpr_actual)))
                    raw_im = raw_im.crop((0, 0, crop_w, raw_im.height))
                    ow = vp_w
                    oh = max(1, int(round(raw_im.height / dpr_actual)))
                    im = raw_im.resize((ow, oh), Image.Resampling.LANCZOS) if dpr_actual > 1.05 else raw_im
                else:
                    im = capture_vertical_stitched(args.session, url, full_h, vp_w)
                    ow, oh = im.size

                sw, sh = int(round(ow * SCALE)), int(round(oh * SCALE))
                out_im = im if (sw == ow and sh == oh) else im.resize((sw, sh), Image.Resampling.LANCZOS)
                out_im.save(os.path.join(full_dir, f"{pid}.jpg"), "JPEG", quality=JPEG_QUALITY, subsampling=0, optimize=True)

                overflows, used_y = [], []
                for c in info["carousels"]:
                    if any(abs(c["y"] - uy) < 120 for uy in used_y): continue
                    if len(overflows) >= args.max_carousels: break
                    ov = capture_overflow(args.session, pid, c, ov_dir, vp_w=vp_w)
                    if ov:
                        overflows.append(ov)
                        used_y.append(c["y"])

                entry = {
                    **p,
                    "title": info["title"],
                    "finalUrl": info["finalUrl"],
                    "h1": info["h1"],
                    "h2s": info["h2s"],
                    "scrollH": full_h,
                    "bg": info["bg"],
                    "htmlClass": info["htmlClass"],
                    "bodyLinks": info["bodyLinks"],
                    "fullFile": f"full/{pid}.jpg",
                    "fullOrigW": ow,
                    "fullOrigH": oh,
                    "fullScaledW": sw,
                    "fullScaledH": sh,
                    "overflows": overflows,
                    "elapsedSec": round(time.time() - t0, 1)
                }
                results.append(entry)
                print(f"  OK ({entry['elapsedSec']}s) {ow}x{oh}, overflows={len(overflows)}", flush=True)
            except Exception as exc:
                print(f"  ERROR {pid}: {exc}", flush=True)
                results.append({**p, "error": str(exc), "overflows": []})

            with open(out_meta, "w", encoding="utf-8") as f:
                json.dump({"meta": {k: v for k, v in cfg.items() if k != "pages"}, "pages": results}, f, ensure_ascii=False, indent=2)
    finally:
        if USE_AUTO_CONNECT:
            ab(args.session, "set", "media", args.restore_media)
        else:
            ab(args.session, "close", timeout=15)
        for tmp in (TMP_FULL, TMP_VP):
            if os.path.exists(tmp): os.remove(tmp)
    print(f"DONE: {len(results)} pages -> {out_meta}")

if __name__ == "__main__":
    main()
