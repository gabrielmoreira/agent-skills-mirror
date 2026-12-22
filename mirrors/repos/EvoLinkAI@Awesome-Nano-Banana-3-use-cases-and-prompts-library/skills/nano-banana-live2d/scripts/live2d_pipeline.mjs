#!/usr/bin/env node
/**
 * nano-banana-live2d pipeline
 *
 * One image or one idea -> Nano Banana 3 (EvoLink API) pixel-registered RGBA part
 * layers -> calibrated rig.json -> single-file Live2D-style WebGL HTML.
 *
 * Subcommands (run with --help for flags):
 *   generate   one EvoLink Nano Banana 3 image (master / normalize pass)
 *   prepare    pad + resize any input image onto the 3:4 master canvas
 *   plan       write plan.json (layer prompts) from profile.json + tier
 *   layers     generate every missing layer in plan.json (parallel, budget-capped)
 *   clean      verify true RGBA, fall back to background keying, drop specks
 *   lock       clip layers to the cutout silhouette, measure drift and holes (optional colour lock)
 *   calibrate  derive landmarks from layer alphas -> rig.json
 *   audit      static quality gates (FATAL / WARN / PASS) -> audit.json
 *   sheet      layer breakdown + rest composite vs master images (for QA and promo)
 *   build      crop, WebP-encode and inline everything into one index.html
 *   cost       sum the EvoLink ledger(s)
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { execFile } from 'node:child_process';
import sharp from 'sharp';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(HERE, '..');
const execFileAsync = promisify(execFile);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Canvas and model defaults
// ---------------------------------------------------------------------------
const DEFAULT_MODEL = 'gemini-nano-banana-3';
const MASTER_RATIO = '3:4';
const MASTER_QUALITY = '2K';
const MASTER_W = 1752; // Nano Banana 3 on EvoLink returns 1752x2336 for 3:4 @ 2K
const MASTER_H = 2336;
const EVOLINK_API_BASE = process.env.EVOLINK_API_BASE || 'https://api.evolink.ai';
const EVOLINK_FILES_BASE = process.env.EVOLINK_FILES_BASE || 'https://files-api.evolink.ai';
const REQUEST_TIMEOUT_MS = 300_000;
const TASK_TIMEOUT_MS = 900_000;
const POLL_INTERVAL_MS = 4_000;
const THINKING_TO_EVOLINK = { minimal: 'min', medium: 'medium', high: 'high' };

// ---------------------------------------------------------------------------
// Layer catalogue. Order = rest-pose draw order (bottom -> top) for base roles.
// ---------------------------------------------------------------------------
const GUARD =
  'Keep the EXACT same canvas, framing, character scale, pose and pixel positions as the reference image; ' +
  'do not crop, zoom, shift, mirror or restyle. Output a true transparent background (alpha 0 everywhere ' +
  'outside the requested part); no checkerboard, no white, no grey, no green screen.';

const LAYERS = {
  // Utility layer: never drawn. Its alpha is the character silhouette used to clip every other
  // layer (removes invented hair/cloth outside the drawing, independent of the backdrop colour).
  cutout: {
    rest: false,
    utility: true,
    prompt:
      'Extract the ENTIRE character exactly as drawn (every hair strand, the face, body, clothes, accessories and ' +
      'hands) and remove ONLY the background. Do not change, add or remove anything on the character. Keep soft ' +
      'natural alpha on thin hair strand tips.',
  },
  back_hair: {
    rest: true,
    prompt:
      'Extract ONLY the hair that lies BEHIND the head, face and neck: the back layer of the hair seen around and ' +
      'below the face and behind the shoulders. Remove the face, ears, the bangs and the side locks that hang in ' +
      'front of the face, the neck, the body and clothes, and the background. Amodally complete the back hair: ' +
      'paint it solidly and continuously behind where the face and neck were, so no hole appears when the head turns.',
  },
  body: {
    rest: true,
    prompt:
      'Extract ONLY the body: neck, shoulders, torso, clothing, arms and hands. Remove the entire head (face and ears), ' +
      'all hair and the background. Extend the neck smoothly upward by about 4% of the image height behind where the ' +
      'chin was (a neck plug in the exact same skin tone and shading) so tilting the head never shows a gap. ' +
      'Reconstruct any clothing and shoulders that were hidden behind hair.',
  },
  head_base: {
    rest: true,
    prompt:
      'Extract ONLY the bare head skin base: face skin and ears. Remove ALL hair (bangs, side locks, back hair), both ' +
      'eyes with lashes and eyebrows, the mouth, the neck, the clothes and the background. Paint clean continuous face ' +
      'skin where the eyes, brows, mouth and bangs were, matching the exact skin tone, blush and shading of the ' +
      'reference; keep the forehead complete up to a natural hairline; keep the jaw and chin line exactly like the ' +
      'reference. The forehead and everything that was under the bangs must be plain smooth skin: no hair strands, ' +
      'no sketch lines, no outlines of the removed bangs, eyes or mouth. Do not invent a nose line if the reference has none.',
  },
  eye_white: {
    rest: true,
    prompt:
      'Extract ONLY both eyes WITHOUT their irises: the white sclera, the upper and lower eyelashes, eyelid lines and ' +
      'the eyelid crease, at exactly their reference positions. Remove the coloured irises and pupils and paint clean ' +
      'white sclera in their place (keep the soft shadow under the upper lid), so a separate iris can slide behind the ' +
      'lashes. Remove skin, eyebrows, hair and background.',
  },
  iris: {
    rest: true,
    prompt:
      'Extract ONLY the two irises with their pupils and highlights at exactly their reference positions and sizes. ' +
      'Complete each iris as a full closed oval, painting the parts hidden under the upper and lower eyelids, so no ' +
      'flat cut edge remains. Remove the sclera, eyelashes, eyelids, skin, eyebrows, hair and background.',
  },
  eyes_closed: {
    rest: false,
    strategy: 'edit-cut',
    background: 'opaque',
    prompt:
      'Edit the reference image: gently close BOTH eyes (relaxed closed eyelids, each upper lash line curving softly ' +
      'downward), in exactly the same lineart and colouring. Keep everything else exactly identical: same canvas, ' +
      'framing, pose, face, eyebrows, mouth, hair, clothes and background, pixel for pixel.',
  },
  brows: {
    rest: true,
    prompt:
      'Extract ONLY the two eyebrows at exactly their reference positions and shapes. Amodally complete any part of ' +
      'the eyebrows hidden behind the bangs. Remove hair, eyes, skin and background.',
  },
  mouth_closed: {
    rest: true,
    prompt:
      'Extract ONLY the closed mouth exactly as in the reference (the lip line and any lip shading) at its exact ' +
      'position and size. Remove the skin, nose, face and everything else. If the reference mouth is open, instead ' +
      'draw a relaxed closed smiling mouth line at exactly that position in the same lineart style.',
  },
  mouth_open: {
    rest: false,
    strategy: 'edit-cut',
    background: 'opaque',
    prompt:
      'Edit the reference image: change ONLY the mouth into an open talking mouth (as if saying "ah"), about 1.3x ' +
      'the reference mouth width, with a dark-red mouth interior, a hint of upper teeth and the tongue, in exactly the ' +
      'same lineart and colouring. Keep everything else exactly identical: same canvas, framing, pose, face, eyes, ' +
      'hair, clothes and background, pixel for pixel.',
  },
  front_hair: {
    rest: true,
    prompt:
      'Extract ONLY the front hair: the bangs, the crown/top of the hair and the side locks that hang in front of the ' +
      'face and cheeks. Remove the face, eyes, ears, the back hair behind the head, the neck, the clothes and the ' +
      'background. Keep thin wispy strand tips with soft natural alpha edges.',
  },
};

const TIERS = {
  standard: ['cutout', 'back_hair', 'body', 'head_base', 'eye_white', 'iris', 'eyes_closed', 'brows', 'mouth_closed', 'mouth_open', 'front_hair'],
  lite: ['cutout', 'back_hair', 'body', 'head_base', 'eye_white', 'iris', 'mouth_closed', 'front_hair'],
};

// Default z order for every role; extras slot in via their `z` keyword.
const Z = {
  cutout: 0, behind_back_hair: 5, back_hair: 10, behind_body: 15, body: 20, above_body: 25, head_base: 30, eye_white: 40, iris: 41,
  eyes_closed: 42, brows: 45, mouth_closed: 50, mouth_open: 51, front_hair: 60, above_front_hair: 70,
};
const EXTRA_ROLES = new Set(['hair_tail', 'side_lock', 'accessory_head', 'accessory_body', 'arm']);
// Small face parts are generated on a zoomed 3:4 head crop and pasted back: on a full-body canvas
// Nano Banana 3 tends to re-frame (zoom) a small bald head, which breaks registration.
const FACE_LAYERS = new Set(['head_base', 'eye_white', 'iris', 'eyes_closed', 'brows', 'mouth_closed', 'mouth_open']);
function faceCropPx(fb) {
  // fb = { cx, cy, w } normalised to the master width/height; result keeps the 3:4 master aspect
  let w = Math.round(fb.w * MASTER_W);
  w = Math.min(w, MASTER_W);
  let h = Math.round((w * MASTER_H) / MASTER_W);
  if (h > MASTER_H) { h = MASTER_H; w = Math.round((h * MASTER_W) / MASTER_H); }
  let x = Math.round(fb.cx * MASTER_W - w / 2), y = Math.round(fb.cy * MASTER_H - h / 2);
  x = Math.max(0, Math.min(MASTER_W - w, x)); y = Math.max(0, Math.min(MASTER_H - h, y));
  return { x, y, w, h, zoom: Number((MASTER_W / w).toFixed(3)) };
}

// ---------------------------------------------------------------------------
// EvoLink client
// ---------------------------------------------------------------------------
function evolinkKey() {
  const key = process.env.EVOLINK_API_KEY || process.env.EVOLINK_AI_API || process.env.evolink_ai_api;
  if (!key?.trim()) {
    throw new Error(
      'Missing EVOLINK_API_KEY. Set it locally or use --env-file with Node. Never paste it in chat.\n' +
      'Create a key: https://evolink.ai/dashboard/keys?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-live2d_key\n' +
      'Or connect EvoLink MCP in your agent and use --mcp-plan: https://evolink.ai/mcp?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-live2d_mcp'
    );
  }
  return key.trim();
}

async function evolinkJson(method, url, key, body) {
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* keep raw */ }
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status} ${method} ${url}: ${(json?.error?.message || text).slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

// files-api sits behind Cloudflare, which rejects some non-curl clients, so uploads use curl.
const uploadCache = new Map();
async function uploadReference(refPath, key) {
  const abs = path.resolve(refPath);
  if (!fs.existsSync(abs)) throw new Error(`Reference image not found: ${refPath}`);
  const stat = fs.statSync(abs);
  const cacheKey = `${abs}:${stat.mtimeMs}:${stat.size}`;
  if (uploadCache.has(cacheKey)) return uploadCache.get(cacheKey);
  const ext = path.extname(abs).toLowerCase();
  const mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[ext] || 'image/png';
  const p = (async () => {
    const { stdout } = await execFileAsync('curl', [
      '-sS', '-m', '300', '-H', `Authorization: Bearer ${key}`,
      '-F', `file=@${abs};type=${mime}`, `${EVOLINK_FILES_BASE}/api/v1/files/upload/stream`,
    ], { maxBuffer: 8 * 1024 * 1024 });
    let payload;
    try { payload = JSON.parse(stdout); } catch { throw new Error(`Reference upload failed: ${stdout.slice(0, 300)}`); }
    const data = payload?.data || payload;
    const url = data?.file_url || data?.download_url;
    if (!url) throw new Error(`Reference upload failed: ${JSON.stringify(payload).slice(0, 300)}`);
    return url;
  })();
  uploadCache.set(cacheKey, p);
  try { return await p; } catch (e) { uploadCache.delete(cacheKey); throw e; }
}

async function waitForTask(taskId, key, tag) {
  const deadline = Date.now() + TASK_TIMEOUT_MS;
  let last = '';
  for (;;) {
    const task = await evolinkJson('GET', `${EVOLINK_API_BASE}/v1/tasks/${taskId}`, key);
    const state = `${task.status}`;
    if (state !== last) { console.log(`  [${tag}] ${taskId}: ${state}`); last = state; }
    if (['completed', 'succeeded', 'success'].includes(task.status)) return task;
    if (['failed', 'cancelled', 'canceled'].includes(task.status)) {
      const err = new Error(`Task ${taskId} ${task.status}: ${task?.error?.message || JSON.stringify(task?.error || {})}`);
      err.status = 500;
      throw err;
    }
    if (Date.now() > deadline) throw new Error(`Task ${taskId} still ${task.status} after ${TASK_TIMEOUT_MS / 1000}s`);
    await sleep(POLL_INTERVAL_MS);
  }
}

async function downloadBytes(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } catch {
    const { stdout } = await execFileAsync('curl', ['-sSL', '-m', '300', url], { encoding: 'buffer', maxBuffer: 512 * 1024 * 1024 });
    if (!stdout?.length) throw new Error(`Download failed: ${url}`);
    return stdout;
  }
}

export async function generateImage(prompt, outPath, refPaths = [], opts = {}) {
  const {
    mcpPlan = false, model = process.env.EVOLINK_IMAGE_MODEL || DEFAULT_MODEL,
    ratio = MASTER_RATIO, quality = MASTER_QUALITY, background = 'auto', thinking = 'medium',
    ledger = path.join(path.dirname(path.resolve(outPath)), 'evolink-tasks.jsonl'), tag = path.basename(outPath),
  } = opts;
  if (!['auto', 'transparent', 'opaque'].includes(background)) throw new Error(`Invalid background ${background}`);
  if (!THINKING_TO_EVOLINK[thinking]) throw new Error(`Invalid thinking ${thinking}`);
  const input = {
    prompt, size: ratio, quality, background,
    model_params: { thinking_level: THINKING_TO_EVOLINK[thinking] },
  };

  if (mcpPlan) {
    if (!fs.existsSync(outPath)) {
      console.log(JSON.stringify({ model, input, refs: refPaths, out: outPath, ledger }));
    }
    return;
  }
  const key = evolinkKey();
  const imageUrls = [];
  for (const r of refPaths) imageUrls.push(await uploadReference(r, key));
  const params = { model, ...input, ...(imageUrls.length ? { image_urls: imageUrls } : {}) };
  const backoff = [0, 3000, 8000, 15000];
  const started = Date.now();
  let task = null; let bytes = null;
  for (let i = 0; i < backoff.length; i++) {
    if (backoff[i]) await sleep(backoff[i]);
    try {
      const created = await evolinkJson('POST', `${EVOLINK_API_BASE}/v1/images/generations`, key, params);
      console.log(`  [${tag}] submitted ${created.id} (${model}, ${quality}, ${ratio}, background=${background})`);
      task = await waitForTask(created.id, key, tag);
    } catch (err) {
      const c = err?.status;
      if ((c >= 400 && c < 500 && ![408, 409, 429].includes(c)) || i === backoff.length - 1) throw err;
      console.warn(`  [${tag}] attempt ${i + 1} failed: ${err.message}; retrying`);
      continue;
    }
    const url = (task.results || [])[0];
    if (url) { bytes = await downloadBytes(url); break; }
    console.warn(`  [${tag}] task ${task.id} completed without an image; retrying`);
  }
  if (!bytes) throw new Error(`No image returned (task ${task?.id ?? 'unknown'})`);
  await fsp.mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
  await fsp.writeFile(outPath, bytes);
  const meta = await sharp(bytes).metadata();
  const seconds = Math.round((Date.now() - started) / 1000);
  await fsp.mkdir(path.dirname(path.resolve(ledger)), { recursive: true });
  await fsp.appendFile(ledger, JSON.stringify({
    at: new Date().toISOString(), out: path.relative(path.dirname(path.resolve(ledger)), path.resolve(outPath)),
    task_id: task.id, model, quality, size: ratio, background, refs: refPaths.length, seconds,
    width: meta.width, height: meta.height, channels: meta.channels, usd: task.usage?.cost?.usd ?? null,
    usage: task.usage ?? null, prompt,
  }) + '\n');
  console.log(`  [${tag}] saved ${outPath} ${meta.width}x${meta.height} ch=${meta.channels} ${seconds}s $${task.usage?.cost?.usd ?? '?'}`);
  return { outPath, seconds, usd: task.usage?.cost?.usd ?? null, width: meta.width, height: meta.height, channels: meta.channels };
}

function ledgerSpend(ledgerPaths) {
  let usd = 0; let n = 0;
  for (const p of ledgerPaths) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try { const d = JSON.parse(line); usd += Number(d.usd ?? d.usage?.cost?.usd ?? 0); n++; } catch { /* skip */ }
    }
  }
  return { usd, n };
}

// ---------------------------------------------------------------------------
// Raw image helpers
// ---------------------------------------------------------------------------
async function readRGBA(p, w, h) {
  let img = sharp(p).ensureAlpha();
  if (w && h) img = img.resize(w, h, { fit: 'fill', kernel: 'lanczos3' });
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
async function writeRGBA(p, { data, width, height }) {
  await fsp.mkdir(path.dirname(path.resolve(p)), { recursive: true });
  await sharp(data, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 6 }).toFile(p);
}
function alphaBBox({ data, width, height }, thr = 40, x0 = 0, x1 = width) {
  let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1, count = 0;
  for (let y = 0; y < height; y++) {
    for (let x = x0; x < x1; x++) {
      if (data[(y * width + x) * 4 + 3] > thr) {
        count++;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, count };
}
function borderStats({ data, width, height }) {
  const px = [];
  const push = (x, y) => { const i = (y * width + x) * 4; px.push([data[i], data[i + 1], data[i + 2]]); };
  for (let x = 0; x < width; x += 4) { push(x, 0); push(x, height - 1); }
  for (let y = 0; y < height; y += 4) { push(0, y); push(width - 1, y); }
  const med = [0, 1, 2].map((c) => px.map((p) => p[c]).sort((a, b) => a - b)[px.length >> 1]);
  const dev = px.reduce((s, p) => s + Math.max(...[0, 1, 2].map((c) => Math.abs(p[c] - med[c]))), 0) / px.length;
  return { color: med, meanDev: dev };
}
// Background = connected regions of near-backdrop colour that touch the border OR are large
// (enclosed pockets, e.g. between a twin tail and an arm). Small near-backdrop specks inside the
// character (white-shirt highlights) stay "character".
function masterCharMask(master, tol = 16, minPocket = 3000) {
  const { data, width, height } = master;
  const bs = borderStats(master);
  const N = width * height;
  const near = new Uint8Array(N);
  for (let p = 0; p < N; p++) {
    const i = p * 4;
    near[p] = Math.max(Math.abs(data[i] - bs.color[0]), Math.abs(data[i + 1] - bs.color[1]), Math.abs(data[i + 2] - bs.color[2])) <= tol ? 1 : 0;
  }
  const label = new Int32Array(N).fill(-1);
  const bg = new Uint8Array(N);
  const stack = [], comp = [];
  for (let s0 = 0; s0 < N; s0++) {
    if (!near[s0] || label[s0] >= 0) continue;
    comp.length = 0; stack.push(s0); label[s0] = s0;
    let touches = false;
    while (stack.length) {
      const p = stack.pop(); comp.push(p);
      const x = p % width, y = (p / width) | 0;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touches = true;
      const nb = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < height - 1 ? p + width : -1];
      for (const q of nb) if (q >= 0 && near[q] && label[q] < 0) { label[q] = s0; stack.push(q); }
    }
    if (touches || comp.length >= minPocket) for (const p of comp) bg[p] = 1;
  }
  const ch = new Uint8Array(N);
  for (let p = 0; p < N; p++) ch[p] = bg[p] ? 0 : 1;
  return { mask: ch, bgColor: bs.color };
}
function dilate(mask, width, height, r) {
  const tmp = new Uint8Array(mask.length), out = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    let run = -1e9;
    for (let x = 0; x < width; x++) { if (mask[y * width + x]) run = x; tmp[y * width + x] = x - run <= r ? 1 : 0; }
    run = 1e9;
    for (let x = width - 1; x >= 0; x--) { if (mask[y * width + x]) run = x; if (run - x <= r) tmp[y * width + x] = 1; }
  }
  for (let x = 0; x < width; x++) {
    let run = -1e9;
    for (let y = 0; y < height; y++) { if (tmp[y * width + x]) run = y; out[y * width + x] = y - run <= r ? 1 : 0; }
    run = 1e9;
    for (let y = height - 1; y >= 0; y--) { if (tmp[y * width + x]) run = y; if (run - y <= r) out[y * width + x] = 1; }
  }
  return out;
}
// Cut a state patch (e.g. open mouth) out of a full-image edit: alpha comes from where the
// edit differs from the master, limited to a feathered ellipse around the feature.
function cutEditPatch(edit, master, ellipses, limit = null) {
  const { width, height } = master;
  const out = Buffer.alloc(width * height * 4);
  const a = new Float32Array(width * height);
  const ell = (x, y) => { let e = Infinity; for (const q of ellipses) e = Math.min(e, ((x - q.cx) / q.rx) ** 2 + ((y - q.cy) / q.ry) ** 2); return e; };
  const x0 = Math.max(0, Math.floor(Math.min(...ellipses.map((q) => q.cx - q.rx))));
  const x1 = Math.min(width, Math.ceil(Math.max(...ellipses.map((q) => q.cx + q.rx))));
  const y0 = Math.max(0, Math.floor(Math.min(...ellipses.map((q) => q.cy - q.ry))));
  const y1 = Math.min(height, Math.ceil(Math.max(...ellipses.map((q) => q.cy + q.ry))));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const e = ell(x, y);
    if (e >= 1) continue;
    const i = (y * width + x) * 4;
    const d = Math.max(Math.abs(edit.data[i] - master.data[i]), Math.abs(edit.data[i + 1] - master.data[i + 1]), Math.abs(edit.data[i + 2] - master.data[i + 2]));
    const da = Math.min(1, Math.max(0, (d - 14) / 26));
    const feather = Math.min(1, (1 - e) / 0.25);
    a[y * width + x] = da * feather;
  }
  // close small gaps: 2-pass max filter (r=3) then 1 box blur pass
  const r = 3, m1 = new Float32Array(a.length), m2 = new Float32Array(a.length);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let v = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < width) v = Math.max(v, a[y * width + xx]); } m1[y * width + x] = v; }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let v = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < height) v = Math.max(v, m1[yy * width + x]); } m2[y * width + x] = v; }
  let count = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let s = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < width && yy < height) { s += m2[yy * width + xx]; n++; } }
    const e = ell(x, y);
    let v = (s / n) * Math.min(1, Math.max(0, (1 - e) / 0.25));
    if (limit && !limit[y * width + x]) v = 0; // never touch the face outline (jaw/cheek edits)
    const i = (y * width + x) * 4;
    out[i] = edit.data[i]; out[i + 1] = edit.data[i + 1]; out[i + 2] = edit.data[i + 2];
    out[i + 3] = Math.round(v * 255);
    if (v > 0.5) count++;
  }
  return { data: out, width, height, count };
}
function readJSON(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function writeJSON(p, obj) { fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true }); fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n'); }

// ---------------------------------------------------------------------------
// prepare: pad any image to 3:4 with its border colour, resize onto the master canvas
// ---------------------------------------------------------------------------
async function cmdPrepare(v) {
  const src = await readRGBA(v.input);
  const bs = borderStats(src);
  const targetRatio = MASTER_W / MASTER_H;
  let W = src.width, H = src.height;
  if (W / H > targetRatio) H = Math.round(W / targetRatio); else W = Math.round(H * targetRatio);
  const [r, g, b] = bs.color;
  const padded = await sharp(v.input).ensureAlpha()
    .extend({
      top: Math.floor((H - src.height) / 2), bottom: Math.ceil((H - src.height) / 2),
      left: Math.floor((W - src.width) / 2), right: Math.ceil((W - src.width) / 2),
      background: { r, g, b, alpha: 1 },
    })
    .flatten({ background: { r, g, b } })
    .resize(MASTER_W, MASTER_H, { fit: 'fill', kernel: 'lanczos3' })
    .png().toBuffer();
  await fsp.mkdir(path.dirname(path.resolve(v.out)), { recursive: true });
  await fsp.writeFile(v.out, padded);
  const report = {
    input: v.input, inputSize: [src.width, src.height], out: v.out, outSize: [MASTER_W, MASTER_H],
    borderColor: bs.color, borderMeanDeviation: Number(bs.meanDev.toFixed(1)),
    flatBackground: bs.meanDev < 10,
    advice: bs.meanDev < 10
      ? 'Background is flat: usable as master if the pose is front-facing with nothing covering the face.'
      : 'Background is busy: run the normalize pass (references/layer-prompts.md) before splitting layers.',
  };
  console.log(JSON.stringify(report, null, 2));
}

// ---------------------------------------------------------------------------
// plan: profile.json + tier -> plan.json
// ---------------------------------------------------------------------------
async function cmdPlan(v) {
  const profile = v.profile ? readJSON(v.profile) : {};
  const tier = v.tier || profile.tier || 'standard';
  if (!TIERS[tier]) throw new Error(`Unknown tier ${tier}; use standard or lite`);
  const notes = profile.baseline || {};
  // an extra's removeHint goes to every part layer, or only to the layers named in its `removeFrom`
  const removeFor = (id) => (profile.extras || [])
    .filter((e) => !e.removeFrom || e.removeFrom.includes(id)).map((e) => e.removeHint || e.id).filter((h, i, a) => h && a.indexOf(h) === i);
  const layers = TIERS[tier].map((id) => {
    const basePrompt = profile.layerPrompts?.[id] || LAYERS[id].prompt;
    let prompt = LAYERS[id].strategy === 'edit-cut' ? basePrompt : `${GUARD} ${basePrompt}`;
    const removeExtra = removeFor(id);
    if (id === 'head_base' && notes.skin) prompt += ` Skin reference: ${notes.skin}.`;
    if (id === 'head_base' && notes.jaw) prompt += ` Jawline style: ${notes.jaw}.`;
    // extras live in their own layer, so part layers must leave them out; the silhouette (cutout)
    // and full-image edits (edit-cut) must keep them.
    if (removeExtra.length && !LAYERS[id].utility && !LAYERS[id].strategy) prompt += ` Also remove: ${removeExtra.join('; ')}.`;
    if (profile.layerNotes?.[id]) prompt += ` ${profile.layerNotes[id]}`;
    return {
      id, role: id, z: Z[id], rest: LAYERS[id].rest, prompt,
      ...(LAYERS[id].strategy ? { strategy: LAYERS[id].strategy, background: LAYERS[id].background } : {}),
      ...(LAYERS[id].utility ? { utility: true } : {}),
    };
  });
  for (const e of profile.extras || []) {
    if (!EXTRA_ROLES.has(e.role)) throw new Error(`Extra ${e.id}: role must be one of ${[...EXTRA_ROLES].join(', ')}`);
    layers.push({
      id: e.id, role: e.role, z: typeof e.z === 'number' ? e.z : Z[e.z] ?? Z.above_body, rest: true,
      prompt: `${GUARD} ${e.prompt}`,
      ...(e.label ? { label: e.label } : {}), ...(e.depth != null ? { depth: e.depth } : {}), ...(e.swing != null ? { swing: e.swing } : {}),
    });
  }
  layers.sort((a, b) => a.z - b.z);
  const faceCrop = profile.faceBox ? faceCropPx(profile.faceBox) : null;
  if (faceCrop) for (const l of layers) if (FACE_LAYERS.has(l.role)) l.crop = faceCrop;
  const plan = { tier, ratio: MASTER_RATIO, quality: MASTER_QUALITY, master: v.master || 'master.png', faceCrop, layers };
  writeJSON(v.out, plan);
  console.log(`plan.json: ${layers.length} layers (${tier}) -> ${v.out}`);
  if (faceCrop) {
    const base = path.dirname(path.resolve(v.out));
    const masterP = path.resolve(base, plan.master);
    if (fs.existsSync(masterP)) {
      const out = path.join(base, 'reports', 'face-crop-preview.jpg');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const r = faceCrop;
      const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${MASTER_W}" height="${MASTER_H}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="none" stroke="#ff2d55" stroke-width="10"/></svg>`);
      const framed = await sharp(masterP).resize(MASTER_W, MASTER_H).composite([{ input: svg }]).png().toBuffer();
      await sharp(framed).resize(MASTER_W / 4).jpeg({ quality: 85 }).toFile(out);
      console.log(`face crop ${r.w}x${r.h} at (${r.x},${r.y}), zoom x${r.zoom}; preview -> ${out}`);
    }
  }
  for (const l of layers) console.log(`  z=${String(l.z).padStart(2)} ${l.id}${l.rest ? '' : ' (state layer)'}`);
}

let cropRefPromise = null;
function ensureCropRef(master, crop, out) {
  if (!cropRefPromise) {
    cropRefPromise = (async () => {
      await fsp.mkdir(path.dirname(out), { recursive: true });
      await sharp(master).extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h })
        .resize(MASTER_W, MASTER_H, { kernel: 'lanczos3' }).png().toFile(out);
    })();
  }
  return cropRefPromise;
}
// Paste a layer generated on the zoomed head crop back onto the full master canvas.
async function uncrop(rawCrop, crop, out) {
  const piece = await sharp(rawCrop).ensureAlpha().resize(crop.w, crop.h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  await fsp.mkdir(path.dirname(path.resolve(out)), { recursive: true });
  await sharp({ create: { width: MASTER_W, height: MASTER_H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: piece, left: crop.x, top: crop.y }]).png().toFile(out);
}

// ---------------------------------------------------------------------------
// layers: generate missing layers with a concurrency pool and a budget cap
// ---------------------------------------------------------------------------
async function cmdLayers(v) {
  const plan = readJSON(v.plan);
  const base = path.dirname(path.resolve(v.plan));
  const master = path.resolve(base, v.master || plan.master);
  const dir = path.resolve(base, v.dir || 'layers/raw');
  const ledger = path.join(base, 'evolink-tasks.jsonl');
  const budget = v.budget ? Number(v.budget) : Infinity;
  const only = v.only ? new Set(v.only.split(',')) : null;
  const force = Boolean(v.force);
  const queue = plan.layers.filter((l) => (!only || only.has(l.id)) && (force || !fs.existsSync(path.join(dir, `${l.id}.png`))));
  if (v['mcp-plan']) {
    if (force) throw new Error('Move rejected outputs (including raw_crop) aside before planning replacements.');
    for (const layer of queue) {
      const out = path.join(dir, layer.id + '.png');
      let ref = master;
      let target = out;
      if (layer.crop) {
        target = path.join(base, 'layers', 'raw_crop', layer.id + '.png');
        if (fs.existsSync(target)) {
          await uncrop(target, layer.crop, out);
          continue;
        }
        ref = path.join(base, 'layers', 'face-crop-ref.png');
        await ensureCropRef(master, layer.crop, ref);
      }
      await generateImage(layer.prompt, target, [ref], {
        mcpPlan: true, ledger, ratio: plan.ratio, quality: plan.quality,
        background: layer.background || 'transparent',
      });
    }
    return;
  }
  if (queue.length) evolinkKey();
  console.log(`layers: ${queue.length} to generate (${plan.layers.length - queue.length} already present), budget $${budget}`);
  const conc = Math.max(1, Number(v.concurrency || 4));
  const results = [];
  let stop = false;
  async function worker() {
    while (queue.length && !stop) {
      const spent = ledgerSpend([ledger]).usd;
      if (spent + 0.06 > budget) { stop = true; console.warn(`  budget reached ($${spent.toFixed(3)} spent), stopping`); break; }
      const l = queue.shift();
      try {
        let r;
        if (l.crop) {
          const cropRef = path.join(base, 'layers', 'face-crop-ref.png');
          await ensureCropRef(master, l.crop, cropRef);
          const rawCrop = path.join(base, 'layers', 'raw_crop', `${l.id}.png`);
          r = await generateImage(l.prompt, rawCrop, [cropRef], {
            ratio: plan.ratio, quality: plan.quality, background: l.background || 'transparent', ledger, tag: `${l.id}@crop`,
          });
          await uncrop(rawCrop, l.crop, path.join(dir, `${l.id}.png`));
        } else {
          r = await generateImage(l.prompt, path.join(dir, `${l.id}.png`), [master], {
            ratio: plan.ratio, quality: plan.quality, background: l.background || 'transparent', ledger, tag: l.id,
          });
        }
        results.push({ id: l.id, ok: true, ...r });
      } catch (e) {
        console.error(`  [${l.id}] FAILED: ${e.message}`);
        results.push({ id: l.id, ok: false, error: e.message });
      }
    }
  }
  const t0 = Date.now();
  await Promise.all(Array.from({ length: conc }, worker));
  const total = ledgerSpend([ledger]);
  console.log(`layers done in ${Math.round((Date.now() - t0) / 1000)}s: ${results.filter((r) => r.ok).length} ok, ` +
    `${results.filter((r) => !r.ok).length} failed; ledger total $${total.usd.toFixed(3)} over ${total.n} calls`);
  if (results.some((r) => !r.ok)) process.exitCode = 2;
}

// ---------------------------------------------------------------------------
// clean: true-RGBA check, background keying fallback, speck removal
// ---------------------------------------------------------------------------
function keyBackground(img, color, tol = 26, soft = 22) {
  const { data, width, height } = img;
  const seen = new Uint8Array(width * height);
  const stack = [];
  const dist = (i) => Math.max(Math.abs(data[i] - color[0]), Math.abs(data[i + 1] - color[1]), Math.abs(data[i + 2] - color[2]));
  for (let x = 0; x < width; x++) { stack.push(x, (height - 1) * width + x); }
  for (let y = 0; y < height; y++) { stack.push(y * width, y * width + width - 1); }
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    const d = dist(p * 4);
    if (d > tol + soft) continue;
    seen[p] = 1;
    const a = d <= tol ? 0 : Math.round(255 * (d - tol) / soft);
    data[p * 4 + 3] = Math.min(data[p * 4 + 3], a);
    if (d > tol) continue;
    const x = p % width, y = (p / width) | 0;
    if (x > 0) stack.push(p - 1); if (x < width - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - width); if (y < height - 1) stack.push(p + width);
  }
}
function despeck(img, minA = 10) {
  const { data } = img;
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 0 && data[i] < minA) { data[i] = 0; n++; }
  return n;
}
async function cmdClean(v) {
  const plan = readJSON(v.plan);
  const base = path.dirname(path.resolve(v.plan));
  const inDir = path.resolve(base, v.in || 'layers/raw');
  const outDir = path.resolve(base, v.out || 'layers/clean');
  const report = [];
  const masterImg = await readRGBA(path.resolve(base, plan.master), MASTER_W, MASTER_H);
  const ordered = [...plan.layers].sort((a, b) => (a.strategy === 'edit-cut') - (b.strategy === 'edit-cut'));
  for (const l of ordered) {
    const src = path.join(inDir, `${l.id}.png`);
    if (!fs.existsSync(src)) { report.push({ id: l.id, status: 'missing' }); continue; }
    if (l.strategy === 'edit-cut') {
      // the feature region comes from already-cleaned anchor layers
      const headP = path.join(outDir, 'head_base.png');
      const anchorId = l.role === 'eyes_closed' ? 'eye_white' : 'mouth_closed';
      const anchorP = path.join(outDir, `${anchorId}.png`);
      if (!fs.existsSync(anchorP) || !fs.existsSync(headP)) { report.push({ id: l.id, status: `missing anchor (${anchorId}/head_base)` }); continue; }
      const headImg = await readRGBA(headP);
      const anchor = await readRGBA(anchorP), hb = alphaBBox(headImg, 80);
      // face interior = head_base alpha eroded by ~2.5% of the head width
      const outside = new Uint8Array(MASTER_W * MASTER_H);
      for (let p = 0; p < outside.length; p++) outside[p] = headImg.data[p * 4 + 3] > 128 ? 0 : 1;
      const grown = dilate(outside, MASTER_W, MASTER_H, Math.max(4, Math.round(hb.w * 0.025)));
      const faceInterior = new Uint8Array(outside.length);
      for (let p = 0; p < outside.length; p++) faceInterior[p] = grown[p] ? 0 : 1;
      const edit = await readRGBA(src, MASTER_W, MASTER_H);
      let ellipses;
      if (l.role === 'eyes_closed') {
        const ab = alphaBBox(anchor, 60);
        const mid = Math.round(ab.x + ab.w / 2);
        ellipses = [alphaBBox(anchor, 60, 0, mid), alphaBBox(anchor, 60, mid, MASTER_W)].filter(Boolean).map((e) => ({
          cx: e.x + e.w / 2, cy: e.y + e.h / 2, rx: e.w * 0.78, ry: Math.max(e.h * 1.0, e.w * 0.5),
        }));
      } else {
        const mb = alphaBBox(anchor, 60);
        ellipses = [{ cx: mb.x + mb.w / 2, cy: mb.y + mb.h / 2 + hb.h * 0.035, rx: Math.max(mb.w * 1.0, hb.w * 0.13), ry: Math.max(mb.w * 0.8, hb.h * 0.1) }];
      }
      const patch = cutEditPatch(edit, masterImg, ellipses, faceInterior);
      await writeRGBA(path.join(outDir, `${l.id}.png`), patch);
      const bb = alphaBBox(patch);
      report.push({ id: l.id, status: patch.count > 50 ? 'ok' : 'empty patch', strategy: 'edit-cut', channels: 4, resized: false, keyed: false,
        patchPixels: patch.count, ellipses, bbox: bb && { x: bb.x, y: bb.y, w: bb.w, h: bb.h } });
      continue;
    }
    const meta = await sharp(src).metadata();
    const img = await readRGBA(src, MASTER_W, MASTER_H);
    const resized = meta.width !== MASTER_W || meta.height !== MASTER_H;
    // judge transparency inside the region the model actually generated (the head crop for face layers)
    const R = l.crop || { x: 0, y: 0, w: MASTER_W, h: MASTER_H };
    const cornerIdx = [[R.x, R.y], [R.x + R.w - 1, R.y], [R.x, R.y + R.h - 1], [R.x + R.w - 1, R.y + R.h - 1]].map(([x, y]) => y * MASTER_W + x);
    const corners = cornerIdx.map((p) => img.data[p * 4 + 3]);
    let zero = 0;
    for (let y = R.y; y < R.y + R.h; y++) for (let x = R.x; x < R.x + R.w; x++) if (img.data[(y * MASTER_W + x) * 4 + 3] === 0) zero++;
    const zeroFrac = zero / (R.w * R.h);
    let keyed = false;
    if (!meta.hasAlpha || corners.some((a) => a > 8) || zeroFrac < 0.2) {
      const sub = { data: Buffer.alloc(R.w * R.h * 4), width: R.w, height: R.h };
      for (let y = 0; y < R.h; y++) img.data.copy(sub.data, y * R.w * 4, ((R.y + y) * MASTER_W + R.x) * 4, ((R.y + y) * MASTER_W + R.x + R.w) * 4);
      keyBackground(sub, borderStats(sub).color);
      for (let y = 0; y < R.h; y++) sub.data.copy(img.data, ((R.y + y) * MASTER_W + R.x) * 4, y * R.w * 4, (y + 1) * R.w * 4);
      keyed = true;
    }
    const specks = despeck(img);
    await writeRGBA(path.join(outDir, `${l.id}.png`), img);
    const bb = alphaBBox(img);
    report.push({
      id: l.id, status: 'ok', srcSize: [meta.width, meta.height], channels: meta.channels, resized, keyed, generatedOn: l.crop ? 'face crop' : 'full canvas',
      cornersAlpha: corners, transparentFraction: Number(zeroFrac.toFixed(3)), specksRemoved: specks,
      bbox: bb && { x: bb.x, y: bb.y, w: bb.w, h: bb.h },
    });
  }
  writeJSON(path.join(base, 'reports', 'clean.json'), report);
  for (const r of report) {
    const extra = r.strategy === 'edit-cut' ? `  edit-cut patch ${r.patchPixels}px` : r.status === 'ok' ? `  ch=${r.channels} transparent=${(r.transparentFraction * 100).toFixed(1)}%${r.keyed ? ' KEYED' : ''}${r.resized ? ' RESIZED' : ''}` : '';
    console.log(`  ${r.id.padEnd(14)} ${r.status}${extra}`);
  }
}

// ---------------------------------------------------------------------------
// lock: colour-lock visible pixels to the master; measure drift + holes
// ---------------------------------------------------------------------------
function irisEffectiveAlpha(irisA, eyeImg, i) {
  // iris is visible only inside the eye-white alpha and where that layer is bright (not lashes)
  const a = eyeImg.data[i + 3] / 255;
  if (a < 0.05) return 0;
  const r = eyeImg.data[i], g = eyeImg.data[i + 1], b = eyeImg.data[i + 2];
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const inside = Math.min(1, Math.max(0, (a - 0.08) / 0.28));
  const behind = Math.min(1, Math.max(0, (luma - 0.34) / 0.24));
  return irisA * inside * behind;
}
async function cmdLock(v) {
  const plan = readJSON(v.plan);
  const base = path.dirname(path.resolve(v.plan));
  const inDir = path.resolve(base, v.in || 'layers/clean');
  const outDir = path.resolve(base, v.out || 'layers/locked');
  const master = await readRGBA(path.resolve(base, plan.master), MASTER_W, MASTER_H);
  const tol = Number(v.tolerance ?? 48);
  const restLayers = plan.layers.filter((l) => l.rest && fs.existsSync(path.join(inDir, `${l.id}.png`)));
  const imgs = {};
  for (const l of plan.layers) {
    const p = path.join(inDir, `${l.id}.png`);
    if (fs.existsSync(p)) imgs[l.id] = await readRGBA(p);
  }
  const bs = borderStats(master);
  const N = MASTER_W * MASTER_H;
  // Silhouette clip: nothing may show where the master shows background (keeps amodal fills,
  // which sit inside the silhouette, and drops invented hair/cloth outside it).
  // Preferred silhouette = the `cutout` utility layer (soft alpha); fallback = backdrop-colour mask.
  let sil;
  let silSource;
  if (imgs.cutout) {
    silSource = 'cutout layer';
    const ca = new Uint8Array(N);
    for (let p = 0; p < N; p++) ca[p] = imgs.cutout.data[p * 4 + 3];
    sil = new Uint8Array(N); // 1-px max filter so antialiased edges are not shaved
    for (let y = 0; y < MASTER_H; y++) for (let x = 0; x < MASTER_W; x++) {
      let m = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < MASTER_W && yy < MASTER_H) m = Math.max(m, ca[yy * MASTER_W + xx]);
      }
      sil[y * MASTER_W + x] = m;
    }
  } else {
    silSource = 'backdrop colour';
    const cm0 = masterCharMask(master);
    const keep0 = dilate(cm0.mask, MASTER_W, MASTER_H, Number(v['clip-radius'] ?? 2));
    sil = new Uint8Array(N);
    for (let p = 0; p < N; p++) sil[p] = keep0[p] ? 255 : 0;
  }
  const cm = { mask: new Uint8Array(N) };
  for (let p = 0; p < N; p++) cm.mask[p] = sil[p] > 128 ? 1 : 0;
  const clipR = imgs.cutout ? 1 : Number(v['clip-radius'] ?? 2);
  const clipped = {};
  if (!v['no-clip']) {
    for (const l of plan.layers) {
      const img = imgs[l.id]; if (!img || l.utility) continue;
      let n = 0;
      for (let p = 0; p < N; p++) {
        const a = img.data[p * 4 + 3];
        if (a > sil[p]) { if (a - sil[p] > 60) n++; img.data[p * 4 + 3] = sil[p]; }
      }
      clipped[l.id] = n;
    }
  }
  const stats = Object.fromEntries(restLayers.map((l) => [l.id, { owned: 0, locked: 0, diffSum: 0, interior: 0 }]));
  let charPx = 0, holePx = 0;
  const holes = Buffer.alloc(N * 4);
  const order = [...restLayers].sort((a, b) => b.z - a.z); // top -> bottom
  const ownerIdx = new Int16Array(N).fill(-1);
  const origRGB = new Uint8Array(N * 3); // owner colours before locking, for the drift metric
  for (let p = 0; p < N; p++) {
    const i = p * 4;
    const mr = master.data[i], mg = master.data[i + 1], mb = master.data[i + 2];
    const isChar = cm.mask[p] === 1;
    let cover = 0; let owner = -1;
    let remaining = 1, aboveOwner = 1;
    for (let oi = 0; oi < order.length; oi++) {
      const l = order[oi];
      const img = imgs[l.id];
      let a = img.data[i + 3] / 255;
      if (l.role === 'iris' && imgs.eye_white) a = irisEffectiveAlpha(a, imgs.eye_white, i);
      if (owner < 0 && a >= 0.9) { owner = oi; aboveOwner = remaining; }
      cover += remaining * a; remaining *= (1 - a);
      if (remaining < 0.02) break;
    }
    if (isChar) {
      charPx++;
      if (cover < 0.5) { holePx++; holes[i] = 255; holes[i + 3] = 255; }
    }
    if (owner >= 0 && isChar) {
      ownerIdx[p] = owner;
      const l = order[owner], img = imgs[l.id];
      origRGB[p * 3] = img.data[i]; origRGB[p * 3 + 1] = img.data[i + 1]; origRGB[p * 3 + 2] = img.data[i + 2];
      const d = Math.max(Math.abs(img.data[i] - mr), Math.abs(img.data[i + 1] - mg), Math.abs(img.data[i + 2] - mb));
      const s = stats[l.id];
      s.owned++;
      // Optional colour lock (off by default): copying master pixels into the visible layer at soft
      // edges prints ghosts of the layers above (bang outlines, eye rings) onto lower layers.
      if (v['color-lock'] && d <= tol && img.data[i + 3] >= 250 && aboveOwner > 0.98) {
        img.data[i] = mr; img.data[i + 1] = mg; img.data[i + 2] = mb; s.locked++;
      }
    }
  }
  // Drift metric on interior pixels only (all 8 neighbours share the owner): antialiased seams
  // between layers are not drift and would otherwise dominate small visible areas.
  for (let y = 1; y < MASTER_H - 1; y++) for (let x = 1; x < MASTER_W - 1; x++) {
    const p = y * MASTER_W + x, o = ownerIdx[p];
    if (o < 0) continue;
    let interior = true;
    for (let dy = -1; dy <= 1 && interior; dy++) for (let dx = -1; dx <= 1; dx++) if (ownerIdx[p + dy * MASTER_W + dx] !== o) { interior = false; break; }
    if (!interior) continue;
    const i = p * 4, s = stats[order[o].id];
    s.interior++;
    s.diffSum += (Math.abs(origRGB[p * 3] - master.data[i]) + Math.abs(origRGB[p * 3 + 1] - master.data[i + 1]) + Math.abs(origRGB[p * 3 + 2] - master.data[i + 2])) / 3;
  }
  for (const l of plan.layers) if (imgs[l.id]) await writeRGBA(path.join(outDir, `${l.id}.png`), imgs[l.id]);
  await writeRGBA(path.join(base, 'reports', 'holes.png'), { data: holes, width: MASTER_W, height: MASTER_H });
  const report = {
    tolerance: tol, masterBackground: bs.color, characterPixels: charPx, silhouetteSource: silSource, clipRadius: clipR, clippedOutsideSilhouette: clipped,
    holePixels: holePx, holeFraction: Number((holePx / Math.max(1, charPx)).toFixed(4)),
    layers: Object.fromEntries(Object.entries(stats).map(([id, s]) => [id, {
      ownedPixels: s.owned, interiorPixels: s.interior, lockedFraction: Number((s.locked / Math.max(1, s.owned)).toFixed(3)),
      meanDiffBeforeLock: Number((s.diffSum / Math.max(1, s.interior)).toFixed(2)),
    }])),
  };
  writeJSON(path.join(base, 'reports', 'lock.json'), report);
  console.log(`lock: silhouette from ${silSource}; holes ${(report.holeFraction * 100).toFixed(2)}% of character pixels; clipped outside silhouette: ${JSON.stringify(clipped)}`);
  for (const [id, s] of Object.entries(report.layers)) {
    console.log(`  ${id.padEnd(14)} owned=${String(s.ownedPixels).padStart(8)} interior=${String(s.interiorPixels).padStart(8)} meanDiff=${String(s.meanDiffBeforeLock).padStart(6)} locked=${(s.lockedFraction * 100).toFixed(1)}%`);
  }
}

// ---------------------------------------------------------------------------
// calibrate: landmarks from layer alphas -> rig.json
// ---------------------------------------------------------------------------
async function cmdCalibrate(v) {
  const plan = readJSON(v.plan);
  const base = path.dirname(path.resolve(v.plan));
  const dir = path.resolve(base, v.in || 'layers/locked');
  const profile = v.profile ? readJSON(v.profile) : {};
  const imgs = {};
  for (const l of plan.layers) {
    const p = path.join(dir, `${l.id}.png`);
    if (fs.existsSync(p)) imgs[l.id] = await readRGBA(p);
  }
  if (!imgs.head_base) throw new Error('calibrate needs head_base');
  const head = alphaBBox(imgs.head_base, 80);
  const cx = head.x + head.w / 2;
  const split = (id, thr = 60) => {
    if (!imgs[id]) return null;
    const midX = Math.round(cx);
    const L = alphaBBox(imgs[id], thr, 0, midX);
    const R = alphaBBox(imgs[id], thr, midX, MASTER_W);
    return { L: L && { x: L.x, y: L.y, w: L.w, h: L.h }, R: R && { x: R.x, y: R.y, w: R.w, h: R.h } };
  };
  const box = (id, thr = 60) => { if (!imgs[id]) return null; const b = alphaBBox(imgs[id], thr); return b && { x: b.x, y: b.y, w: b.w, h: b.h }; };
  const eyes = split('eye_white');
  const iris = split('iris');
  const brows = split('brows');
  const closed = split('eyes_closed');
  const mouth = box('mouth_closed') || box('mouth_open');
  const mouthOpen = box('mouth_open');
  const bodyB = box('body');
  const front = box('front_hair');
  const back = box('back_hair');
  // face ellipse: ears widen the head bbox, so take the width at eye height as face width
  const eyeY = eyes?.L && eyes?.R ? (eyes.L.y + eyes.L.h / 2 + eyes.R.y + eyes.R.h / 2) / 2 : head.y + head.h * 0.55;
  const faceCy = head.y + head.h * 0.52;
  const chinY = head.y + head.h;
  const landmarks = {
    head: { x: head.x, y: head.y, w: head.w, h: head.h },
    headCenter: { x: cx, y: faceCy },
    face: { rx: head.w * 0.42, ry: head.h * 0.5 },
    headPivot: { x: cx, y: chinY - head.h * 0.04 },
    eyeLine: eyeY,
    eyeL: eyes?.L, eyeR: eyes?.R, irisL: iris?.L, irisR: iris?.R,
    browL: brows?.L, browR: brows?.R, closedL: closed?.L, closedR: closed?.R,
    mouth, mouthOpen,
    body: bodyB,
    neckY: chinY,
    hairTop: Math.min(front?.y ?? head.y, back?.y ?? head.y, head.y),
    frontHair: front, backHair: back,
  };
  const problems = [];
  if (!eyes?.L || !eyes?.R) problems.push('eye_white: could not find both eyes');
  if (iris && (!iris.L || !iris.R)) problems.push('iris: could not find both irises');
  if (mouth && mouth.y < eyeY) problems.push('mouth is above the eye line');
  const parts = plan.layers.filter((l) => imgs[l.id] && !l.utility).map((l) => ({ id: l.id, role: l.role, z: l.z, rest: l.rest, ...(l.label ? { label: l.label } : {}), ...(l.depth != null ? { depth: l.depth } : {}), ...(l.swing != null ? { swing: l.swing } : {}) }));
  const rig = {
    schema: 'evolink-live2d/v1', width: MASTER_W, height: MASTER_H,
    meta: {
      name: profile.name || { zh: '角色', en: 'Character', ja: 'キャラクター' },
      intro: profile.intro || { zh: '', en: '', ja: '' },
      generatedBy: 'Nano Banana 3 via EvoLink API',
      tier: plan.tier,
    },
    landmarks, parts, tuning: profile.tuning || {}, problems,
  };
  writeJSON(path.resolve(base, v.out || 'rig.json'), rig);
  console.log(`rig.json written: ${parts.length} parts; head ${head.w}x${head.h} at (${head.x},${head.y}); problems: ${problems.length ? problems.join('; ') : 'none'}`);
}

// ---------------------------------------------------------------------------
// audit: static gates
// ---------------------------------------------------------------------------
async function cmdAudit(v) {
  const base = path.resolve(v.dir || '.');
  const plan = readJSON(path.join(base, 'plan.json'));
  const rig = readJSON(path.join(base, 'rig.json'));
  const clean = fs.existsSync(path.join(base, 'reports/clean.json')) ? readJSON(path.join(base, 'reports/clean.json')) : [];
  const lock = fs.existsSync(path.join(base, 'reports/lock.json')) ? readJSON(path.join(base, 'reports/lock.json')) : null;
  const gates = [];
  const gate = (id, name, level, detail) => gates.push({ id, name, level, detail });
  // A1 canvas + true alpha
  const missing = clean.filter((c) => c.status !== 'ok').map((c) => c.id);
  const notRGBA = clean.filter((c) => c.status === 'ok' && c.channels !== 4).map((c) => c.id);
  const keyed = clean.filter((c) => c.keyed).map((c) => c.id);
  const resized = clean.filter((c) => c.resized).map((c) => c.id);
  gate('A1', 'all layers present, native RGBA, same canvas',
    missing.length ? 'FATAL' : (notRGBA.length || keyed.length || resized.length ? 'WARN' : 'PASS'),
    { missing, notRGBA, keyedFallback: keyed, resized });
  // A2 holes
  if (lock) {
    const hf = lock.holeFraction;
    gate('A2', 'no holes: character pixels covered by the rest-pose layers', hf > 0.03 ? 'FATAL' : hf > 0.012 ? 'WARN' : 'PASS',
      { holeFraction: hf, hint: 'see reports/holes.png (red = master pixels no layer covers)' });
    // A3 drift
    const n = (s) => s.interiorPixels ?? s.ownedPixels;
    const bad = Object.entries(lock.layers).filter(([, s]) => n(s) > 500 && s.meanDiffBeforeLock > 25).map(([id]) => id);
    const warn = Object.entries(lock.layers).filter(([, s]) => n(s) > 500 && s.meanDiffBeforeLock > 12 && s.meanDiffBeforeLock <= 25).map(([id]) => id);
    gate('A3', 'registration: visible pixels match the master', bad.length ? 'FATAL' : warn.length ? 'WARN' : 'PASS',
      { misaligned: bad, slightDrift: warn, perLayer: Object.fromEntries(Object.entries(lock.layers).map(([k, s]) => [k, s.meanDiffBeforeLock])) });
  }
  const L = rig.landmarks;
  // A4 irises
  if (L.irisL && L.irisR) {
    const ratios = [L.irisL, L.irisR].map((b) => b.h / b.w);
    const flat = ratios.some((r) => r < 0.9);
    const sizeMismatch = Math.abs(L.irisL.w - L.irisR.w) / Math.max(L.irisL.w, L.irisR.w) > 0.2;
    gate('A4', 'irises are complete ovals and similar size', flat || sizeMismatch ? 'WARN' : 'PASS',
      { heightToWidth: ratios.map((r) => Number(r.toFixed(2))), sizeMismatch, hint: 'h/w < 0.9 usually means the lid cut the iris flat (P6)' });
  } else if (plan.layers.some((l) => l.id === 'iris')) gate('A4', 'irises found', 'FATAL', { irisL: L.irisL, irisR: L.irisR });
  // A5 eye symmetry + inside head
  if (L.eyeL && L.eyeR) {
    const dy = Math.abs((L.eyeL.y + L.eyeL.h / 2) - (L.eyeR.y + L.eyeR.h / 2)) / rig.height;
    const inside = [L.eyeL, L.eyeR].every((e) => e.x >= L.head.x && e.x + e.w <= L.head.x + L.head.w && e.y > L.head.y);
    gate('A5', 'two eyes, level, inside the head', dy > 0.02 || !inside ? 'FATAL' : dy > 0.008 ? 'WARN' : 'PASS', { eyeLevelDelta: Number(dy.toFixed(4)), inside });
  } else gate('A5', 'two eyes found', 'FATAL', {});
  // A6 mouth/brows placement
  if (L.mouth) {
    const ok = L.mouth.y > L.eyeLine && L.mouth.y < L.head.y + L.head.h && Math.abs(L.mouth.x + L.mouth.w / 2 - L.headCenter.x) < L.head.w * 0.12;
    gate('A6', 'mouth centred below the eyes', ok ? 'PASS' : 'FATAL', { mouth: L.mouth });
  }
  if (L.mouthOpen && L.mouth) {
    const off = Math.abs((L.mouthOpen.x + L.mouthOpen.w / 2) - (L.mouth.x + L.mouth.w / 2)) / L.head.w;
    gate('A7', 'open mouth sits on the closed mouth', off > 0.08 ? 'WARN' : 'PASS', { centreOffsetOfHeadWidth: Number(off.toFixed(3)) });
  }
  if (rig.problems?.length) gate('A8', 'calibration problems', 'FATAL', { problems: rig.problems });
  const verdict = gates.some((g) => g.level === 'FATAL') ? 'FAIL' : 'PASS';
  writeJSON(path.join(base, 'reports', 'audit.json'), { verdict, gates });
  for (const g of gates) console.log(`  ${g.level.padEnd(5)} ${g.id} ${g.name}  ${JSON.stringify(g.detail)}`);
  console.log(`audit verdict: ${verdict}`);
  if (verdict === 'FAIL') process.exitCode = 3;
}

// ---------------------------------------------------------------------------
// sheet: layer breakdown + rest composite vs master
// ---------------------------------------------------------------------------
function checkerSVG(w, h, s = 24) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><pattern id="c" width="${s * 2}" height="${s * 2}" patternUnits="userSpaceOnUse"><rect width="${s * 2}" height="${s * 2}" fill="#2a2d3a"/><rect width="${s}" height="${s}" fill="#353948"/><rect x="${s}" y="${s}" width="${s}" height="${s}" fill="#353948"/></pattern></defs><rect width="100%" height="100%" fill="url(#c)"/></svg>`);
}
function labelSVG(w, h, text) {
  const esc = String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#111318"/><text x="${w / 2}" y="${h * 0.68}" font-family="Helvetica, Arial, sans-serif" font-size="${Math.round(h * 0.5)}" fill="#e8e8ee" text-anchor="middle">${esc}</text></svg>`);
}
async function cmdSheet(v) {
  const plan = readJSON(v.plan);
  const base = path.dirname(path.resolve(v.plan));
  const dir = path.resolve(base, v.in || 'layers/locked');
  const outDir = path.resolve(base, v.out || 'sheets');
  await fsp.mkdir(outDir, { recursive: true });
  const tw = 360, th = 480, lh = 40;
  const tiles = [{ id: 'master', file: path.resolve(base, plan.master) }, ...plan.layers.map((l) => ({ id: l.id, file: path.join(dir, `${l.id}.png`) }))]
    .filter((t) => fs.existsSync(t.file));
  const cols = Math.min(6, tiles.length);
  const rows = Math.ceil(tiles.length / cols);
  const comps = [];
  for (let k = 0; k < tiles.length; k++) {
    const t = tiles[k];
    const x = (k % cols) * tw, y = Math.floor(k / cols) * (th + lh);
    const img = await sharp(t.file).resize(tw, th, { fit: 'fill' }).png().toBuffer();
    comps.push({ input: await sharp(checkerSVG(tw, th)).png().toBuffer(), left: x, top: y });
    comps.push({ input: img, left: x, top: y });
    comps.push({ input: await sharp(labelSVG(tw, lh, `${k === 0 ? '' : `${k}. `}${t.id}`)).png().toBuffer(), left: x, top: y + th });
  }
  await sharp({ create: { width: cols * tw, height: rows * (th + lh), channels: 4, background: '#111318' } })
    .composite(comps).jpeg({ quality: 90 }).toFile(path.join(outDir, 'layers-breakdown.jpg'));
  // rest composite vs master vs |diff|
  const rest = plan.layers.filter((l) => l.rest && fs.existsSync(path.join(dir, `${l.id}.png`)));
  const master = await readRGBA(path.resolve(base, plan.master), MASTER_W, MASTER_H);
  const bs = borderStats(master);
  const [br, bgc, bb] = bs.color;
  const layered = [];
  for (const l of rest) layered.push({ input: path.join(dir, `${l.id}.png`) });
  const compBuf = await sharp({ create: { width: MASTER_W, height: MASTER_H, channels: 4, background: { r: br, g: bgc, b: bb, alpha: 1 } } })
    .composite(layered).raw().toBuffer();
  const diff = Buffer.alloc(MASTER_W * MASTER_H * 4);
  let sum = 0;
  for (let i = 0; i < diff.length; i += 4) {
    const d = (Math.abs(compBuf[i] - master.data[i]) + Math.abs(compBuf[i + 1] - master.data[i + 1]) + Math.abs(compBuf[i + 2] - master.data[i + 2])) / 3;
    sum += d;
    const e = Math.min(255, d * 4);
    diff[i] = e; diff[i + 1] = e * 0.35; diff[i + 2] = 0; diff[i + 3] = 255;
  }
  const meanDiff = sum / (MASTER_W * MASTER_H);
  const half = (buf) => sharp(buf, { raw: { width: MASTER_W, height: MASTER_H, channels: 4 } }).resize(MASTER_W / 2, MASTER_H / 2).png().toBuffer();
  const lab = (t) => sharp(labelSVG(MASTER_W / 2, 56, t)).png().toBuffer();
  await sharp({ create: { width: MASTER_W * 1.5, height: MASTER_H / 2 + 56, channels: 4, background: '#111318' } })
    .composite([
      { input: await half(master.data), left: 0, top: 0 },
      { input: await half(compBuf), left: MASTER_W / 2, top: 0 },
      { input: await half(diff), left: MASTER_W, top: 0 },
      { input: await lab('master (Nano Banana 3)'), left: 0, top: MASTER_H / 2 },
      { input: await lab(`${rest.length} layers re-composited`), left: MASTER_W / 2, top: MASTER_H / 2 },
      { input: await lab(`difference x4 (mean ${meanDiff.toFixed(2)}/255)`), left: MASTER_W, top: MASTER_H / 2 },
    ]).jpeg({ quality: 90 }).toFile(path.join(outDir, 'recomposite-vs-master.jpg'));
  console.log(`sheets -> ${outDir} (recomposite mean diff ${meanDiff.toFixed(2)}/255)`);
  writeJSON(path.join(base, 'reports', 'sheet.json'), { recompositeMeanDiff: Number(meanDiff.toFixed(3)), layers: tiles.length - 1 });
}

// ---------------------------------------------------------------------------
// build: one self-contained index.html
// ---------------------------------------------------------------------------
async function cmdBuild(v) {
  const base = path.resolve(v.dir || '.');
  const rig = readJSON(path.join(base, 'rig.json'));
  const layerDir = path.resolve(base, v.in || 'layers/locked');
  const targetH = Number(v.height || 1600);
  const scale = targetH / rig.height;
  const W = Math.round(rig.width * scale), H = Math.round(rig.height * scale);
  const pad = 6;
  const parts = [];
  let bytes = 0;
  for (const p of rig.parts) {
    const file = path.join(layerDir, `${p.id}.png`);
    const scaled = await sharp(file).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const bb = alphaBBox({ data: scaled.data, width: W, height: H }, 2);
    if (!bb) continue;
    const x = Math.max(0, bb.x - pad), y = Math.max(0, bb.y - pad);
    const w = Math.min(W - x, bb.w + pad * 2), h = Math.min(H - y, bb.h + pad * 2);
    const webp = await sharp(scaled.data, { raw: { width: W, height: H, channels: 4 } })
      .extract({ left: x, top: y, width: w, height: h })
      .webp({ quality: Number(v.quality || 90), alphaQuality: 100, effort: 5 }).toBuffer();
    bytes += webp.length;
    parts.push({ ...p, crop: { x, y, w, h }, src: `data:image/webp;base64,${webp.toString('base64')}` });
  }
  const sc = (o) => {
    if (o == null) return o;
    if (typeof o === 'number') return o * scale;
    if (Array.isArray(o)) return o.map(sc);
    if (typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, val]) => [k, sc(val)]));
    return o;
  };
  const model = { ...rig, width: W, height: H, landmarks: sc(rig.landmarks), parts };
  delete model.problems;
  const viewerDir = path.join(SKILL_ROOT, 'assets', v.ui === 'classic' ? 'viewer-classic' : 'viewer');
  const tpl = fs.readFileSync(path.join(viewerDir, 'template.html'), 'utf8');
  const i18n = fs.readFileSync(path.join(viewerDir, 'i18n.js'), 'utf8');
  const runtime = fs.readFileSync(path.join(viewerDir, 'runtime.js'), 'utf8');
  const title = model.meta?.name?.en || 'Live2D-style character';
  const html = tpl
    .replace('/*__I18N__*/', () => i18n)
    .replace('/*__RUNTIME__*/', () => runtime)
    .replace('/*__MODEL__*/null', () => JSON.stringify(model).replace(/</g, '\\u003c'))
    .replace(/__TITLE__/g, () => title.replace(/[<&"]/g, ''));
  const outDir = path.resolve(base, v.out || 'dist');
  await fsp.mkdir(outDir, { recursive: true });
  const out = path.join(outDir, 'index.html');
  await fsp.writeFile(out, html);
  console.log(`built ${out}: ${(html.length / 1024 / 1024).toFixed(2)} MB (${parts.length} parts, images ${(bytes / 1024).toFixed(0)} KB, canvas ${W}x${H})`);
}

// ---------------------------------------------------------------------------
// cost
// ---------------------------------------------------------------------------
function cmdCost(v) {
  const files = v.ledger ? v.ledger.split(',') : [];
  const rows = [];
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const d = JSON.parse(line);
      rows.push({ file: f, out: d.out, seconds: d.seconds, usd: Number(d.usd ?? d.usage?.cost?.usd ?? 0), bg: d.background });
    }
  }
  const total = rows.reduce((s, r) => s + r.usd, 0);
  for (const r of rows) console.log(`  ${r.out.padEnd(32)} ${String(r.seconds).padStart(4)}s  $${r.usd.toFixed(3)}  ${r.bg}`);
  console.log(`total: ${rows.length} calls, $${total.toFixed(3)}, mean ${rows.length ? Math.round(rows.reduce((s, r) => s + r.seconds, 0) / rows.length) : 0}s`);
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
const HELP = `live2d_pipeline.mjs <command> [flags]

  generate  --prompt <text> --out <png> [--ref <img>]... [--background opaque|transparent|auto]
            [--ratio 3:4] [--size 2K] [--thinking medium] [--ledger <jsonl>]
  prepare   --input <img> --out <master.png>
  plan      --out <plan.json> [--profile profile.json] [--tier standard|lite] [--master master.png]
  layers    --plan <plan.json> [--concurrency 4] [--budget 1.5] [--only id,id] [--force]
  clean     --plan <plan.json>
  lock      --plan <plan.json> [--color-lock] [--tolerance 48] [--no-clip] [--clip-radius 2]
  calibrate --plan <plan.json> [--profile profile.json]
  audit     --dir <work dir>
  sheet     --plan <plan.json>
  build     --dir <work dir> [--height 1600] [--quality 90] [--out dist]
  cost      --ledger a.jsonl,b.jsonl

Use --mcp-plan with generate or layers for offline agent requests (JSON Lines).
EvoLink key: EVOLINK_API_KEY or EVOLINK_AI_API (node --env-file=.env ...).`;

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === '--help' || cmd === 'help') { console.log(HELP); return; }
  const { values: v } = parseArgs({
    args: rest, allowPositionals: false, strict: true,
    options: {
      'mcp-plan': { type: 'boolean' }, prompt: { type: 'string' }, out: { type: 'string' }, ref: { type: 'string', multiple: true },
      background: { type: 'string' }, ratio: { type: 'string' }, size: { type: 'string' }, thinking: { type: 'string' },
      ledger: { type: 'string' }, input: { type: 'string' }, profile: { type: 'string' }, tier: { type: 'string' },
      master: { type: 'string' }, plan: { type: 'string' }, concurrency: { type: 'string' }, budget: { type: 'string' },
      only: { type: 'string' }, force: { type: 'boolean' }, in: { type: 'string' }, tolerance: { type: 'string' },
      'no-lock': { type: 'boolean' }, 'color-lock': { type: 'boolean' }, 'no-clip': { type: 'boolean' }, 'clip-radius': { type: 'string' }, dir: { type: 'string' }, height: { type: 'string' }, quality: { type: 'string' }, ui: { type: 'string' },
      help: { type: 'boolean' },
    },
  });
  if (v.help) { console.log(HELP); return; }
  const need = (...k) => { for (const x of k) if (!v[x]) throw new Error(`${cmd}: --${x} is required`); };
  switch (cmd) {
    case 'generate':
      need('prompt', 'out');
      await generateImage(v.prompt, v.out, v.ref || [], {
        mcpPlan: v['mcp-plan'], background: v.background || 'opaque', ratio: v.ratio || MASTER_RATIO, quality: v.size || MASTER_QUALITY,
        thinking: v.thinking || 'medium', ...(v.ledger ? { ledger: v.ledger } : {}),
      });
      break;
    case 'prepare': need('input', 'out'); await cmdPrepare(v); break;
    case 'plan': need('out'); await cmdPlan(v); break;
    case 'layers': need('plan'); await cmdLayers(v); break;
    case 'clean': need('plan'); await cmdClean(v); break;
    case 'lock': need('plan'); await cmdLock(v); break;
    case 'calibrate': need('plan'); await cmdCalibrate(v); break;
    case 'audit': await cmdAudit(v); break;
    case 'sheet': need('plan'); await cmdSheet(v); break;
    case 'build': await cmdBuild(v); break;
    case 'cost': need('ledger'); cmdCost(v); break;
    default: throw new Error(`Unknown command ${cmd}\n\n${HELP}`);
  }
}

main().catch((e) => { console.error(`ERROR: ${e.message}`); process.exit(1); });
