#!/usr/bin/env node
// Browser QA and demo capture for dist/index.html.
//   node qa_capture.mjs shots --task-dir <task>            full-res state frames + UI screenshots into <task>/qa/
//   node qa_capture.mjs video --task-dir <task> [--fps 30] [--lang zh]
//        screen-recorded tour of the whole viewer (picture + control panel) with a visible cursor that clicks
//        lamps, switches, sliders, colours, presets, views and languages -> <task>/qa/demo.mp4 (1920x1080)
//   node qa_capture.mjs video --clean --task-dir <task>   picture only, the built-in 40 s timeline -> qa/demo_clean.mp4
// The page exposes window.relight (frame(), setLight(), orb(), set(), preset(), view()).
// The tour runs on Playwright's virtual clock: every frame advances exactly 1/fps, so the video never stutters.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (k, d) => { const i = args.indexOf("--" + k); return i > 0 ? args[i + 1] : d; };
const flag = k => args.includes("--" + k);
const task = resolve(opt("task-dir", "."));
const html = join(task, "dist", "index.html");
const qa = join(task, "qa");
mkdirSync(qa, { recursive: true });
if (!existsSync(html)) { console.error(`missing ${html}; run relight_build.py html first`); process.exit(2); }

const tour = cmd === "video" && !flag("clean");
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
// the tour lays the page out at 1440x810 and captures at 4/3 scale: a 1920x1080 video whose panel text stays readable
const page = await browser.newPage({ viewport: tour ? { width: 1440, height: 810 } : { width: 1600, height: 900 }, deviceScaleFactor: tour ? 4 / 3 : 1 });
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
if (tour) {
  await page.clock.install({ time: 0 });
  await page.addInitScript(CURSOR_JS());
}
await page.goto(pathToFileURL(html).href + "?lang=" + opt("lang", "zh"));
if (tour) {
  for (let k = 0; k < 600; k++) {
    if (await page.evaluate(() => window.relight && window.relight.ready)) break;
    await page.clock.runFor(50); await new Promise(r => setTimeout(r, 50));
  }
}
await page.waitForFunction(() => window.relight && window.relight.ready, null, { timeout: 60000, polling: 100 });
const save = (name, dataUrl) => writeFileSync(join(qa, name), Buffer.from(dataUrl.split(",")[1], "base64"));
function encode(fdir, pattern, fps, out) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(fps), "-i", join(fdir, pattern),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium", "-movflags", "+faststart", out], { stdio: "inherit" });
  if (r.status !== 0) { console.error("ffmpeg failed"); process.exit(1); }
  rmSync(fdir, { recursive: true, force: true });
  console.log(`wrote ${out}; browser errors: ${errors.length}`);
}

// visible cursor for the screen-recorded tour (an arrow plus a ring while the button is held)
function CURSOR_JS() {
  return `addEventListener('DOMContentLoaded', () => {
  const st = document.createElement('style');
  st.textContent = '*{transition:none!important;animation:none!important}#cv{cursor:none!important}';
  document.head.appendChild(st);
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:-100px;top:-100px;width:0;height:0;pointer-events:none;z-index:99999';
  c.innerHTML = '<div id="qaRing" style="position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;border:2px solid rgba(242,178,76,.95);background:rgba(242,178,76,.28);display:none"></div>' +
    '<svg width="26" height="30" viewBox="0 0 26 30" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))"><path d="M3 2 L3 24 L9 18.5 L13 27.5 L17 25.8 L13 17 L21 17 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  document.body.appendChild(c);
  const ring = c.querySelector('#qaRing');
  addEventListener('pointermove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('pointerdown', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; ring.style.display = 'block'; }, true);
  addEventListener('pointerup', () => { ring.style.display = 'none'; }, true);
});`;
}

if (cmd === "shots") {
  await page.screenshot({ path: join(qa, "ui.png") });
  const ids = await page.evaluate(() => relight.scene.lights.map(l => l.id));
  const shot = async (name, fn, tt = 10) => { await page.evaluate(fn); save(name, await page.evaluate(t => relight.frame(t), tt)); };
  const reset = () => { relight.preset("photo"); relight.scene.lights.forEach(l => relight.setLight(l.id, true)); relight.set({ parallax: 0, rain: 0, fog: 0, ambient: 1, exposure: 1 }); relight.orb({ on: false, follow: false, wander: false }); relight.view(0); };
  await shot("s_all_on.png", reset);
  await shot("s_all_off.png", () => { relight.scene.lights.forEach(l => relight.setLight(l.id, false)); });
  for (const id of ids) await shot(`s_off_${id}.png`, new Function(`(${reset.toString()})(); relight.setLight(${JSON.stringify(id)}, false);`));
  await shot("s_orb_ref.png", () => { relight.scene.lights.forEach(l => relight.setLight(l.id, false)); relight.set({ ambient: 0.45 }); relight.orb({ on: false }); });
  await shot("s_orb_a.png", () => { relight.scene.lights.forEach(l => relight.setLight(l.id, false)); relight.set({ ambient: 0.45 }); relight.orb({ on: true, u: 0.3, v: 0.62, standoff: 0.3, power: 1.5, col: [1, 0.85, 0.62] }); });
  await shot("s_orb_b.png", () => { relight.orb({ on: true, u: 0.72, v: 0.55, standoff: 0.3, power: 1.5, col: [1, 0.35, 0.7] }); });
  await shot("s_rain.png", new Function(`(${reset.toString()})(); relight.set({ rain: 1, ambient: 0.8 });`), 12.3);
  await shot("s_fog.png", new Function(`(${reset.toString()})(); relight.set({ fog: 0.75, ambient: 0.75 });`));
  await shot("s_neon.png", () => { relight.preset("neon"); relight.set({ parallax: 0 }); relight.orb({ wander: false, u: 0.5, v: 0.7 }); }, 14);
  for (const [i, v] of [[1, "dark"], [3, "normal"], [4, "depth"], [6, "layers"]]) {
    await shot(`v_${v}.png`, new Function(`(${reset.toString()})(); relight.view(${i});`));
  }
  // real pointer interaction: click the first light's emitter, drag to place the orb, switch language
  await page.evaluate(() => { relight.fixedRes = false; relight.preset("photo"); relight.set({ parallax: 0 }); relight.orb({ on: false, follow: false, wander: false }); window.dispatchEvent(new Event("resize")); });
  await page.waitForTimeout(300);
  const box = await page.locator("#cv").boundingBox();
  const L0 = await page.evaluate(() => relight.scene.lights[0]);
  const inter = {};
  await page.mouse.click(box.x + L0.x * box.width, box.y + L0.y * box.height);
  await page.waitForTimeout(250);
  inter.click_toggles_light = await page.evaluate(() => relight.state.target[0] === 0);
  await page.mouse.click(box.x + L0.x * box.width, box.y + L0.y * box.height);
  await page.waitForTimeout(250);
  inter.click_again_restores = await page.evaluate(() => relight.state.target[0] === 1);
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85);
  await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.8, { steps: 6 }); await page.mouse.up();
  inter.drag_places_orb = await page.evaluate(() => relight.state.orb.on && Math.abs(relight.state.orb.u - 0.6) < 0.03);
  await page.click(".lang button[data-l=en]");
  inter.language_switch = (await page.textContent("#play")).includes("Play");
  await page.click(".lang button[data-l=zh]");
  await page.keyboard.press("2");
  inter.key_toggles_light = await page.evaluate(() => relight.state.target[1] === 0);
  await page.keyboard.press("2");
  writeFileSync(join(qa, "interaction.json"), JSON.stringify(inter, null, 1));
  await page.evaluate(() => { relight.orb({ on: false }); relight.view(0); relight.preset(relight.scene.outdoor === false ? "mist" : "storm"); });
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(qa, "ui_storm.png") });
  writeFileSync(join(qa, "browser_errors.json"), JSON.stringify(errors, null, 1));
  console.log(`shots written to ${qa}; browser errors: ${errors.length}`);
} else if (cmd === "video" && flag("clean")) {
  const fps = +opt("fps", 30), secs = +opt("seconds", await page.evaluate(() => relight.demoLength));
  const fdir = join(qa, "frames"); rmSync(fdir, { recursive: true, force: true }); mkdirSync(fdir);
  await page.evaluate(() => { relight.preset("photo"); relight.set({ parallax: 0.0 }); });
  const n = Math.round(fps * secs);
  for (let f = 0; f < n; f++) {
    const tt = f / fps;
    save(join("frames", `f${String(f).padStart(5, "0")}.png`), await page.evaluate(t => relight.frame(1000 + t, t), tt));
    if (f % 150 === 0) console.log(`frame ${f}/${n}`);
  }
  encode(fdir, "f%05d.png", fps, join(qa, "demo_clean.mp4"));
} else if (cmd === "video") {
  const fps = +opt("fps", 30), dt = 1000 / fps;
  const fdir = join(qa, "frames"); rmSync(fdir, { recursive: true, force: true }); mkdirSync(fdir);
  let fi = 0; const steps = [];
  const mark = s => { steps.push({ t: +(fi / fps).toFixed(2), s }); console.log(`${(fi / fps).toFixed(1)}s  ${s}`); };
  const snap = async () => {
    await page.clock.runFor(dt);
    await page.screenshot({ path: join(fdir, `f${String(fi).padStart(5, "0")}.jpg`), type: "jpeg", quality: 94 });
    fi++;
  };
  const hold = async s => { for (let k = 0, n = Math.round(s * fps); k < n; k++) await snap(); };
  const ease = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  let cur = [1470, 560];
  const move = async (x, y) => { await page.mouse.move(x, y); cur = [x, y]; };
  const pathMove = async (s, fn) => { const n = Math.max(1, Math.round(s * fps)); for (let k = 1; k <= n; k++) { await move(...fn(k / n)); await snap(); } };
  const glide = async (x, y, s = 0.42) => { const [x0, y0] = cur; await pathMove(s, u => [x0 + (x - x0) * ease(u), y0 + (y - y0) * ease(u)]); };
  const tap = async (after = 0.4) => { await hold(0.08); await page.mouse.down(); await snap(); await snap(); await page.mouse.up(); await hold(after); };
  const aside = page.locator("aside");
  const reveal = async sel => {   // scroll the panel smoothly when a control is out of view
    const [top, bot, st] = await aside.evaluate(a => { const r = a.getBoundingClientRect(); return [r.top, r.bottom, a.scrollTop]; });
    const b = await page.locator(sel).first().boundingBox();
    let d = 0; if (b.y + b.height > bot - 12) d = b.y + b.height - bot + 60; else if (b.y < top + 12) d = b.y - top - 60;
    if (!d) return;
    const n = Math.round(0.3 * fps);
    for (let k = 1; k <= n; k++) { await aside.evaluate((a, v) => { a.scrollTop = v; }, st + d * ease(k / n)); await snap(); }
  };
  const center = async sel => { await reveal(sel); const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const press = async (sel, after = 0.4, s = 0.42) => { const [x, y] = await center(sel); await glide(x, y, s); await tap(after); };
  const slide = async (sel, to, s = 0.8, after = 0.3) => {
    await reveal(sel);
    const el = page.locator(sel).first(); const b = await el.boundingBox();
    const [mn, mx, val] = await el.evaluate(e => [+e.min, +e.max, +e.value]);
    const X = v => b.x + 8 + (b.width - 16) * (v - mn) / (mx - mn), y = b.y + b.height / 2;
    await glide(X(val), y, 0.42); await hold(0.06); await page.mouse.down(); await snap();
    let v0 = val;
    for (const v of [].concat(to)) { const a = v0; await pathMove(s, u => [X(a + (v - a) * ease(u)), y]); v0 = v; }
    await page.mouse.up(); await hold(after);
  };
  const cb = await page.locator("#cv").boundingBox();
  const P = (u, v) => [cb.x + u * cb.width, cb.y + v * cb.height];
  const scene = await page.evaluate(() => ({ lights: relight.scene.lights.map(l => ({ id: l.id, x: l.x, y: l.y, bbox: l.bbox, depth: l.depth })), outdoor: relight.scene.outdoor !== false, W: relight.scene.size[0], H: relight.scene.size[1] }));
  const N = scene.lights.length, A = scene.W / scene.H;
  const hits = (u, v) => scene.lights.some(l => { const b = l.bbox, p = 0.02; return (u > b[0] - p && u < b[2] + p && v > b[1] - p && v < b[3] + p) || Math.hypot((u - l.x) * A, v - l.y) < 0.05; });
  const free = (u, v) => { for (let r = 0; r < 0.3; r += 0.02) for (const [du, dv] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (!hits(u + du, v + dv)) return [u + du, v + dv]; return [u, v]; };
  const lampAt = async i => { const l = scene.lights[i]; return P(l.x, l.y); };
  const nearFirst = [...scene.lights.keys()].sort((a, b) => scene.lights[b].depth - scene.lights[a].depth);
  const pick = nearFirst.slice(0, Math.min(3, N));
  const row = i => `#lightRows .row[data-i="${i}"]`;
  const visible = async sel => page.locator(sel).first().isVisible();

  mark("open: the photo with every light on");
  await move(...cur); await hold(0.8);

  mark("click lamps in the picture");
  for (const i of pick) { await glide(...await lampAt(i), 0.55); await hold(0.3); await tap(0.85); }
  await press('[data-act="allOn"]', 1.7);

  mark("panel: switch, dimmer, recolour");
  const ri = pick[0];
  await slide(`${row(ri)} input`, [2, 0.2, 1], 0.7, 0.4);
  const rc = pick[1] ?? pick[0];
  await press(`${row(rc)} .dot`, 0.3); await press("#pop button:nth-child(6)", 1.0);
  await press(`${row(rc)} .dot`, 0.3); await press("#pop button:nth-child(1)", 0.4);

  mark("off one by one, then on far to near");
  await press('[data-act="seqOff"]', 0.12 + 0.65 * N + 0.4);
  await press('[data-act="seqOn"]', 0.12 + 0.65 * N + 1.3);

  mark("light orb: drag it through the dark scene");
  await press('[data-act="allOff"]', 0.3);
  await slide("#ambient", 0.4, 0.6, 0.2);
  const [su, sv] = free(0.5, 0.78);
  await glide(...P(su, sv), 0.6); await hold(0.1); await page.mouse.down(); await snap();
  await pathMove(3.8, p => { const a = p * Math.PI * 2; return P(su + 0.3 * Math.sin(a), sv - 0.08 + 0.1 * Math.cos(a) + 0.04 * Math.sin(2 * a)); });
  await page.mouse.up(); await hold(0.3);
  await press("#orbCols button:nth-child(5)", 0.5);
  const [tu, tv] = [Math.min(0.85, su + 0.22), sv - 0.04];
  await glide(...P(tu, tv), 0.55); await page.mouse.down(); await snap();
  await pathMove(1.4, p => P(tu - 0.4 * ease(p), tv + 0.03 * Math.sin(p * 6)));
  await page.mouse.up(); await hold(0.3);
  await press("#orbCols button:nth-child(6)", 0.4);
  await slide("#orbPower", 2.4, 0.6, 0.2);
  await press("#orbWander", 1.8);
  await press("#orbSw", 0.2);
  await press('[data-act="allOn"]', 0.3);
  await slide("#ambient", 1, 0.5, 0.5);

  mark("atmosphere: rain and fog");
  if (scene.outdoor && await visible("#rain")) { await slide("#rain", 1, 1.1, 1.5); }
  await slide("#fog", 0.75, 1.1, 1.6);

  mark("presets");
  await press('#presets [data-k="late"]', 1.7);
  await press('#presets [data-k="neon"]', 2.2);
  await press('#presets [data-k="blackout"]', 0.3);
  const fl = free(0.25, 0.6);
  await glide(...P(...fl), 0.55);
  await pathMove(3.0, p => P(fl[0] + 0.5 * p, fl[1] + 0.08 * Math.sin(p * Math.PI * 3)));
  await press('#presets [data-k="photo"]', 0.8);

  mark("views: how the picture is built");
  for (const [k, s] of [["dark", 1.1], ["albedo", 0.8], ["normal", 0.8], ["depth", 0.8], ["layers", 1.3], ["final", 0.6]]) await press(`#views [data-k="${k}"]`, s, 0.35);

  mark("languages");
  for (const l of ["en", "ja", opt("lang", "zh")]) await press(`.lang button[data-l="${l}"]`, 0.8, 0.4);
  await glide(...P(0.55, 0.5), 0.6); await hold(0.8);
  mark("end");

  writeFileSync(join(qa, "demo-steps.json"), JSON.stringify(steps, null, 1));
  encode(fdir, "f%05d.jpg", fps, join(qa, "demo.mp4"));
} else {
  console.error("usage: qa_capture.mjs shots|video --task-dir <task>");
  process.exit(2);
}
await browser.close();
