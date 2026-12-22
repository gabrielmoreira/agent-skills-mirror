#!/usr/bin/env node
// Copyright 2026 Google LLC
// SPDX-License-Identifier: Apache-2.0
//
// Modified 2026-12 by EvoLink: the `generate` subcommand now calls the EvoLink
// image API (POST /v1/images/generations, async task) instead of @google/genai,
// so the pipeline runs on an EVOLINK_API_KEY. All other subcommands are unchanged.
/**
 * 4K multi-plane RGBA asset pipeline and WCAG pixel-contrast auditor for 2.5D
 * scroll storytelling websites.
 *
 * Subcommands: generate, export-base, clean-rgba, inspect-alpha, check-contrast
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';

const DEFAULT_MODEL = 'gemini-nano-banana-3';
const EVOLINK_API_BASE = process.env.EVOLINK_API_BASE || 'https://api.evolink.ai';
const EVOLINK_FILES_BASE = process.env.EVOLINK_FILES_BASE || 'https://files-api.evolink.ai';
const REQUEST_TIMEOUT_MS = 300_000;
const TASK_TIMEOUT_MS = 900_000;
const POLL_INTERVAL_MS = 4_000;
// Gemini thinking levels -> EvoLink model_params.thinking_level
const THINKING_TO_EVOLINK = { minimal: 'min', medium: 'medium', high: 'high' };
const execFileAsync = promisify(execFile);
const CANVAS_4K = [3840, 2160];
const THINKING_LEVELS = new Set(['minimal', 'medium', 'high']);
const BACKGROUNDS = new Set(['auto', 'transparent', 'opaque']);
const WEIGHT_MAP = { normal: 400, bold: 700, bolder: 700, lighter: 300 };
const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_RE =
  /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i;

const LIN_LUT = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rgbLuma = (r, g, b) =>
  0.2126 * LIN_LUT[r] + 0.7152 * LIN_LUT[g] + 0.0722 * LIN_LUT[b];
const wcagRatio = (l1, l2) =>
  (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

export function parseNum(raw, label, lo = -Infinity, hi = Infinity, gt = false) {
  const s = String(raw ?? '').trim();
  const n = s ? Number(s) : NaN;
  if (!Number.isFinite(n) || (gt ? n <= lo : n < lo) || n > hi) {
    throw new Error(`Invalid ${label}: "${raw}".`);
  }
  return n;
}

function parseCssColor(raw) {
  const text = String(raw ?? '').trim();
  const hexM = HEX_RE.exec(text);
  if (hexM) {
    let h = hexM[1];
    if (h.length <= 4) h = h.replace(/(.)/g, '$1$1');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    ];
  }
  const m = RGB_RE.exec(text);
  if (m) {
    const ch = [m[1], m[2], m[3]].map((v) =>
      Math.round(parseNum(v, `RGB channel in "${raw}"`, 0, 255))
    );
    const a = m[4] !== undefined ? parseNum(m[4], `alpha in "${raw}"`, 0, 1) : 1;
    return [...ch, a];
  }
  throw new Error(`Unsupported color format: ${JSON.stringify(raw)}`);
}

function evolinkKey() {
  const key = process.env.EVOLINK_API_KEY || process.env.EVOLINK_AI_API || process.env.evolink_ai_api;
  if (!key?.trim()) {
    throw new Error(
      'Missing EVOLINK_API_KEY. Set it locally or use --env-file with Node. Never paste it in chat.\n' +
      'Create a key: https://evolink.ai/dashboard/keys?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-parallax_key\n' +
      'Or connect EvoLink MCP in your agent and use --mcp-plan: https://evolink.ai/mcp?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-parallax_mcp'
    );
  }
  return key.trim();
}

async function evolinkJson(method, url, key, body) {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* keep raw text for the error */ }
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status} ${method} ${url}: ${(json?.error?.message || text).slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

// files-api sits behind Cloudflare, which rejects some non-curl HTTP clients, so uploads use curl.
async function uploadReference(refPath, key) {
  if (!fs.existsSync(refPath)) throw new Error(`Reference image not found: ${refPath}`);
  const mime = MIME_BY_EXT[path.extname(refPath).toLowerCase()] || 'image/png';
  const args = [
    '-sS', '-m', '300', '-H', `Authorization: Bearer ${key}`,
    '-F', `file=@${path.resolve(refPath)};type=${mime}`,
    `${EVOLINK_FILES_BASE}/api/v1/files/upload/stream`,
  ];
  const { stdout } = await execFileAsync('curl', args, { maxBuffer: 8 * 1024 * 1024 });
  let payload;
  try { payload = JSON.parse(stdout); } catch {
    throw new Error(`Reference upload failed for ${refPath}: ${stdout.slice(0, 300)}`);
  }
  const data = payload?.data || payload;
  const url = data?.file_url || data?.download_url;
  if (!url) throw new Error(`Reference upload failed for ${refPath}: ${JSON.stringify(payload).slice(0, 300)}`);
  return url;
}

async function waitForTask(taskId, key) {
  const deadline = Date.now() + TASK_TIMEOUT_MS;
  let last = '';
  for (;;) {
    const task = await evolinkJson('GET', `${EVOLINK_API_BASE}/v1/tasks/${taskId}`, key);
    const state = `${task.status} ${task.progress ?? ''}`;
    if (state !== last) { console.log(`  task ${taskId}: ${state}`); last = state; }
    if (['completed', 'succeeded', 'success'].includes(task.status)) return task;
    if (['failed', 'cancelled', 'canceled'].includes(task.status)) {
      const msg = task?.error?.message || JSON.stringify(task?.error || {});
      const err = new Error(`Task ${taskId} ${task.status}: ${msg}`);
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
    const { stdout } = await execFileAsync('curl', ['-sSL', '-m', '300', url], {
      encoding: 'buffer', maxBuffer: 512 * 1024 * 1024,
    });
    if (!stdout?.length) throw new Error(`Download failed: ${url}`);
    return stdout;
  }
}

export async function generateImage(
  prompt,
  outPath,
  refPaths = [],
  {
    model = process.env.EVOLINK_IMAGE_MODEL || DEFAULT_MODEL,
    aspectRatio = '16:9',
    imageSize = '4K',
    mcpPlan = false, thinkingLevel = 'medium',
    background = 'auto',
  } = {}
) {
  const thinking = String(thinkingLevel).toLowerCase();
  if (!THINKING_LEVELS.has(thinking)) {
    throw new Error(`Invalid --thinking "${thinkingLevel}". Use: minimal, medium, high.`);
  }
  const bg = String(background).toLowerCase();
  if (!BACKGROUNDS.has(bg)) {
    throw new Error(`Invalid --background "${background}". Use: auto, transparent, opaque.`);
  }
  const input = {
    prompt,
    size: aspectRatio,
    quality: imageSize,
    background: bg,
    model_params: { thinking_level: THINKING_TO_EVOLINK[thinking] },
  };

  if (mcpPlan) {
    if (!fs.existsSync(outPath)) {
      console.log(JSON.stringify({ model, input, refs: refPaths, out: outPath, ledger: path.join(path.dirname(outPath), 'evolink-tasks.jsonl') }));
    }
    return;
  }
  const key = evolinkKey();

  // EvoLink takes reference images as URLs: upload each local --ref once per call.
  const imageUrls = [];
  for (const refPath of refPaths) imageUrls.push(await uploadReference(refPath, key));

  const params = { model, ...input, ...(imageUrls.length ? { image_urls: imageUrls } : {}) };

  const backoffMs = [0, 2000, 5000, 10000];
  let imageBytes = null;
  let task = null;
  const started = Date.now();
  for (let attempt = 0; attempt < backoffMs.length; attempt++) {
    if (backoffMs[attempt] > 0) await sleep(backoffMs[attempt]);
    try {
      const created = await evolinkJson('POST', `${EVOLINK_API_BASE}/v1/images/generations`, key, params);
      console.log(`  submitted ${created.id} (${model}, ${imageSize}, ${aspectRatio}, background=${bg})`);
      task = await waitForTask(created.id, key);
    } catch (err) {
      const code = err?.status;
      const nonRetryable = code >= 400 && code < 500 && code !== 408 && code !== 409 && code !== 429;
      if (nonRetryable || attempt === backoffMs.length - 1) throw err;
      console.warn(`[${model} attempt ${attempt + 1}] ${err.message}; retrying...`);
      continue;
    }
    const url = (task.results || [])[0];
    if (url) { imageBytes = await downloadBytes(url); break; }
    console.warn(`[${model} attempt ${attempt + 1}] Task ${task.id} completed with no image URL`);
  }
  if (!imageBytes) throw new Error(`Model response contained no image (task ${task?.id ?? 'unknown'}).`);

  // Append a cost/trace line next to the output so every layer can be audited later.
  const ledger = path.join(path.dirname(path.resolve(outPath)), 'evolink-tasks.jsonl');
  await fsp.mkdir(path.dirname(ledger), { recursive: true });
  await fsp.appendFile(ledger, JSON.stringify({
    at: new Date().toISOString(), out: outPath, task_id: task.id, model, quality: imageSize,
    size: aspectRatio, background: bg, refs: refPaths.length, seconds: Math.round((Date.now() - started) / 1000),
    results: (task.results || []).length, usage: task.usage ?? null, prompt,
  }) + '\n');

  const [targetW, targetH] = CANVAS_4K;
  let meta = await sharp(imageBytes).metadata();
  if (imageSize === '4K' && aspectRatio === '16:9' && (meta.width !== targetW || meta.height !== targetH)) {
    imageBytes = await sharp(imageBytes)
      .resize(targetW, targetH, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
      .png()
      .toBuffer();
    meta = { ...meta, width: targetW, height: targetH };
  }

  await fsp.mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
  await fsp.writeFile(outPath, imageBytes);
  console.log(
    `Saved generated image -> ${outPath} (${(imageBytes.length / 1024).toFixed(1)} KB, ` +
      `${meta.width}x${meta.height}, channels=${meta.channels}, hasAlpha=${Boolean(meta.hasAlpha)})`
  );
  return outPath;
}

export async function exportBasePlate(srcPath, outWebpPath, { canvasSize = CANVAS_4K, quality = 88 } = {}) {
  const [w, h] = canvasSize;
  const meta = await sharp(srcPath).metadata();
  let pipe = sharp(srcPath).removeAlpha();
  if (meta.width !== w || meta.height !== h) {
    pipe = pipe.resize(w, h, { fit: 'fill', kernel: sharp.kernel.lanczos3 });
  }
  await fsp.mkdir(path.dirname(path.resolve(outWebpPath)), { recursive: true });
  await pipe.webp({ quality, effort: 4 }).toFile(outWebpPath);
  console.log(`Exported opaque 4K scene plate -> ${outWebpPath} (${w}x${h})`);
  return outWebpPath;
}

function boxSum2d(mask, width, height, radius) {
  const pad = radius + 1;
  const pw = width + 2 * radius + 1;
  const csum = new Int32Array(pw * (height + 2 * radius + 1));

  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const dst = (y + pad) * pw;
    const prev = dst - pw;
    for (let x = 0; x < width; x++) {
      rowSum += mask[y * width + x];
      csum[dst + x + pad] = csum[prev + x + pad] + rowSum;
    }
    for (let x = width; x < width + radius; x++) {
      csum[dst + x + pad] = csum[prev + x + pad] + rowSum;
    }
  }
  for (let y = height; y < height + radius; y++) {
    const dst = (y + pad) * pw;
    csum.copyWithin(dst, dst - pw, dst);
  }

  const win = 2 * radius + 1;
  const out = new Int32Array(width * height);
  for (let y = 0; y < height; y++) {
    const r1 = (y + win) * pw;
    const r0 = y * pw;
    for (let x = 0; x < width; x++) {
      out[y * width + x] = csum[r1 + x + win] - csum[r0 + x + win] - csum[r1 + x] + csum[r0 + x];
    }
  }
  return out;
}

async function writeRgbaWebp(rgbaBuf, width, height, outPath, quality) {
  await fsp.mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
  await sharp(rgbaBuf, { raw: { width, height, channels: 4 } })
    .webp({ quality, effort: 4, alphaQuality: 100, exact: true })
    .toFile(outPath);
}

export async function cleanRgbaLayer(
  rawRgbaPath,
  outWebpPath,
  {
    bleedRgb = [8, 22, 32],
    flipX = false,
    minNeighbors = 80,
    windowRadius = 12,
    canvasSize = CANVAS_4K,
    pngOutPath = null,
    splitFlanksOut = null,
    quality = 88,
  } = {}
) {
  const [targetW, targetH] = canvasSize;
  const meta = await sharp(rawRgbaPath).metadata();
  let pipe = sharp(rawRgbaPath).ensureAlpha();
  if (meta.width !== targetW || meta.height !== targetH) {
    pipe = pipe.resize(targetW, targetH, { fit: 'fill', kernel: sharp.kernel.lanczos3 });
  }
  if (flipX) pipe = pipe.flop();

  const { data, info } = await pipe.raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const total = width * height;
  const buf = Buffer.from(data);

  const mask = new Uint8Array(total);
  for (let i = 0; i < total; i++) mask[i] = buf[i * 4 + 3] > 10 ? 1 : 0;

  const neighbors = boxSum2d(mask, width, height, windowRadius);
  const [br, bg, bb] = bleedRgb;
  const upperPixels = Math.floor(height / 2) * width;
  let zeroCount = 0;
  let upperZeroCount = 0;

  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    if (buf[idx + 3] > 0 && neighbors[i] < minNeighbors) buf[idx + 3] = 0;
    if (buf[idx + 3] === 0) {
      buf[idx] = br;
      buf[idx + 1] = bg;
      buf[idx + 2] = bb;
      zeroCount++;
      if (i < upperPixels) upperZeroCount++;
    }
  }

  await writeRgbaWebp(buf, width, height, outWebpPath, quality);

  if (pngOutPath) {
    await fsp.mkdir(path.dirname(path.resolve(pngOutPath)), { recursive: true });
    await sharp(buf, { raw: { width, height, channels: 4 } }).png().toFile(pngOutPath);
  }

  if (splitFlanksOut) {
    const mid = Math.floor(width / 2);
    const leftBuf = Buffer.from(buf);
    const rightBuf = Buffer.from(buf);
    for (let y = 0; y < height; y++) {
      for (let x = mid; x < width; x++) {
        const i = (y * width + x) * 4;
        leftBuf[i] = br; leftBuf[i + 1] = bg; leftBuf[i + 2] = bb; leftBuf[i + 3] = 0;
      }
      for (let x = 0; x < mid; x++) {
        const i = (y * width + x) * 4;
        rightBuf[i] = br; rightBuf[i + 1] = bg; rightBuf[i + 2] = bb; rightBuf[i + 3] = 0;
      }
    }
    await writeRgbaWebp(leftBuf, width, height, splitFlanksOut[0], quality);
    await writeRgbaWebp(rightBuf, width, height, splitFlanksOut[1], quality);
    console.log(`Split paired foreground flanks -> ${splitFlanksOut[0]} & ${splitFlanksOut[1]}`);
  }

  const transPct = ((100 * zeroCount) / total).toFixed(1);
  const upperPct = ((100 * upperZeroCount) / upperPixels).toFixed(1);
  console.log(
    `Cleaned RGBA layer -> ${outWebpPath} ` +
      `(transparent=${transPct}%, upper_half_open=${upperPct}%${flipX ? ', flipped_x=true' : ''})`
  );
  return outWebpPath;
}

export async function inspectAlphaBounds(rgbaPath) {
  const { data, info } = await sharp(rgbaPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const colSolid = new Int32Array(width);
  const rowSolid = new Int32Array(height);
  const colVis = new Int32Array(width);
  const rowVis = new Int32Array(height);
  let zeros = 0, bL = 0, bR = 0, bT = 0, bB = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a === 0) zeros++;
      if (a > 240) { colSolid[x]++; rowSolid[y]++; }
      if (a > 20) { colVis[x]++; rowVis[y]++; }
      if (a > 200) {
        if (x < 4) bL++;
        if (x >= width - 4) bR++;
        if (y < 4) bT++;
        if (y >= height - 4) bB++;
      }
    }
  }

  const span = (arr, denom, thresh) => {
    let first = -1, last = -1;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] / denom > thresh) {
        if (first === -1) first = i;
        last = i;
      }
    }
    return first === -1
      ? null
      : `${((first / arr.length) * 100).toFixed(2)}% .. ${((last / arr.length) * 100).toFixed(2)}%`;
  };

  const bw = height * Math.min(4, width);
  const bh = width * Math.min(4, height);
  const anchored = [
    bL / bw > 0.06 && 'left',
    bR / bw > 0.06 && 'right',
    bT / bh > 0.06 && 'top',
    bB / bh > 0.06 && 'bottom',
  ].filter(Boolean);

  const transPct = ((100 * zeros) / (width * height)).toFixed(1);
  console.log(`${path.basename(rgbaPath)}: ${width}x${height}, transparent=${transPct}%`);
  const anchorText = anchored.length ? anchored.join(', ') : 'NONE (warning: floating island!)';
  console.log(`  anchored outer borders: ${anchorText}`);
  for (const [label, val] of [
    ['visible X span (>5%): ', span(colVis, height, 0.05)],
    ['visible Y span (>5%): ', span(rowVis, width, 0.05)],
    ['solid X band (>85%):  ', span(colSolid, height, 0.85)],
    ['solid Y band (>85%):  ', span(rowSolid, width, 0.85)],
  ]) {
    if (val) console.log(`  ${label} ${val}`);
  }
}

function percentileSorted(arr, q) {
  if (arr.length <= 1) return arr[0] ?? 0;
  const idx = (q / 100) * (arr.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return lo === hi ? arr[lo] : arr[lo] + (idx - lo) * (arr[hi] - arr[lo]);
}

function resolveBoxPixels(region, imgW, imgH) {
  const norm = (vals) => Math.max(...vals.map(Math.abs)) <= 1.05;
  let x0, y0, x1, y1;
  if ('x0' in region && 'y0' in region && 'x1' in region && 'y1' in region) {
    [x0, y0, x1, y1] = ['x0', 'y0', 'x1', 'y1'].map((k) => parseNum(region[k], k));
    if (norm([x0, y0, x1, y1])) { x0 *= imgW; x1 *= imgW; y0 *= imgH; y1 *= imgH; }
  } else {
    let [x, y, w, h] = ['x', 'y', 'w', 'h'].map((k) => parseNum(region[k], k));
    if (norm([x, y, w, h])) { x *= imgW; w *= imgW; y *= imgH; h *= imgH; }
    x0 = x; y0 = y; x1 = x + w; y1 = y + h;
  }
  const ix0 = Math.max(0, Math.min(imgW - 2, Math.round(x0)));
  const iy0 = Math.max(0, Math.min(imgH - 2, Math.round(y0)));
  return [
    ix0,
    iy0,
    Math.max(ix0 + 2, Math.min(imgW, Math.round(x1))),
    Math.max(iy0 + 2, Math.min(imgH, Math.round(y1))),
  ];
}

function patchBgStats(rgb, imgW, x0, y0, x1, y1, fgRgb, fgAlpha, fgLuma) {
  const [fr, fg, fb] = fgRgb;
  const threshSq = 38 * 38;
  const w = x1 - x0;
  const total = (y1 - y0) * w;
  const translucent = fgAlpha < 0.999;

  // Estimate the rendered glyph RGB over median background so translucent text strokes are masked.
  let [mr, mg, mb] = fgRgb;
  if (translucent && total > 0) {
    const step = Math.max(1, Math.floor(total / 256));
    const sr = [], sg = [], sb = [];
    for (let p = 0; p < total; p += step) {
      const i = ((y0 + Math.floor(p / w)) * imgW + x0 + (p % w)) * 3;
      sr.push(rgb[i]); sg.push(rgb[i + 1]); sb.push(rgb[i + 2]);
    }
    const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
    mr = fgAlpha * fr + (1 - fgAlpha) * med(sr);
    mg = fgAlpha * fg + (1 - fgAlpha) * med(sg);
    mb = fgAlpha * fb + (1 - fgAlpha) * med(sb);
  }

  let bgCount = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * imgW + x) * 3;
      const dr = rgb[i] - mr, dg = rgb[i + 1] - mg, db = rgb[i + 2] - mb;
      if (dr * dr + dg * dg + db * db > threshSq) bgCount++;
    }
  }

  const useAll = bgCount < Math.max(20, Math.floor(0.45 * total));
  const count = useAll ? total : bgCount;
  const ratios = new Float64Array(count);
  const lumas = new Float64Array(count);
  const rs = new Uint8Array(count);
  const gs = new Uint8Array(count);
  const bs = new Uint8Array(count);

  let k = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * imgW + x) * 3;
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      const dr = r - mr, dg = g - mg, db = b - mb;
      if (!useAll && dr * dr + dg * dg + db * db <= threshSq) continue;
      const bgLuma = rgbLuma(r, g, b);
      const effFgLuma = translucent
        ? rgbLuma(
            Math.round(fgAlpha * fr + (1 - fgAlpha) * r),
            Math.round(fgAlpha * fg + (1 - fgAlpha) * g),
            Math.round(fgAlpha * fb + (1 - fgAlpha) * b)
          )
        : fgLuma;
      lumas[k] = bgLuma;
      ratios[k] = wcagRatio(effFgLuma, bgLuma);
      rs[k] = r; gs[k] = g; bs[k] = b;
      k++;
    }
  }

  ratios.sort(); rs.sort(); gs.sort(); bs.sort();
  let sum = 0;
  for (let i = 0; i < count; i++) sum += lumas[i];
  const mean = count ? sum / count : 0;
  let sq = 0;
  for (let i = 0; i < count; i++) sq += (lumas[i] - mean) ** 2;

  return {
    ratios,
    std: count ? Math.sqrt(sq / count) : 0,
    medBgRgb: [rs, gs, bs].map((c) => Math.round(percentileSorted(c, 50))),
  };
}

export async function checkPixelContrast(
  imagePath,
  regions,
  { minRatioOverride = null, worstFactor = 0.85, maxLumaStd = 0.2, allowBusyBg = false } = {}
) {
  if (minRatioOverride !== null && minRatioOverride !== undefined) {
    minRatioOverride = parseNum(minRatioOverride, '--min-ratio', 0, Infinity, true);
  }
  maxLumaStd = parseNum(maxLumaStd, '--max-luma-std', 0, 1);

  const { data, info } = await sharp(imagePath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: imgW, height: imgH } = info;
  console.log(`Pixel-contrast audit on ${path.basename(imagePath)} (${imgW}x${imgH}):`);

  let allPassed = true;
  const results = [];

  for (const region of regions) {
    const label = String(region.label || 'text');
    const [fr, fg, fb, fgAlpha] = parseCssColor(region.color);
    const fgRgb = [fr, fg, fb];
    const fontSize = region.fontSize != null && region.fontSize !== ''
      ? parseNum(String(region.fontSize).trim().replace(/px$/i, ''), 'fontSize', 0, Infinity, true)
      : 16;
    const rawW = String(region.fontWeight ?? 400).trim().toLowerCase();
    const fontWeight = Object.hasOwn(WEIGHT_MAP, rawW)
      ? WEIGHT_MAP[rawW]
      : Math.round(parseNum(rawW, 'fontWeight', 1, 1000));
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const reqRatio =
      minRatioOverride ??
      (region.minRatio != null
        ? parseNum(region.minRatio, `${label}.minRatio`, 0, Infinity, true)
        : isLarge ? 3.0 : 4.5);
    const reqWorst = reqRatio * worstFactor;

    const [x0, y0, x1, y1] = resolveBoxPixels(region, imgW, imgH);
    const fgLuma = rgbLuma(fr, fg, fb);
    const main = patchBgStats(data, imgW, x0, y0, x1, y1, fgRgb, fgAlpha, fgLuma);
    const medRatio = percentileSorted(main.ratios, 50);
    const worstP15 = percentileSorted(main.ratios, 15);
    const bgStd = main.std;

    const boxW = x1 - x0;
    const boxH = y1 - y0;
    const botY0 = Math.max(y0, Math.min(y1 - 2, y0 + Math.round(boxH * 0.7)));
    const bot = patchBgStats(data, imgW, x0, botY0, x1, y1, fgRgb, fgAlpha, fgLuma);
    const lastLineMed = percentileSorted(bot.ratios, 50);
    const lastLineP20 = percentileSorted(bot.ratios, 20);

    let worstCellMed = medRatio;
    if (boxW >= 30 && boxH >= 16) {
      const cols = boxW >= 90 ? 3 : 2;
      for (let r = 0; r < 2; r++) {
        const cy0 = y0 + Math.round((boxH * r) / 2);
        const cy1 = y0 + Math.round((boxH * (r + 1)) / 2);
        for (let c = 0; c < cols; c++) {
          const cx0 = x0 + Math.round((boxW * c) / cols);
          const cx1 = x0 + Math.round((boxW * (c + 1)) / cols);
          if (cx1 > cx0 && cy1 > cy0) {
            const cell = patchBgStats(data, imgW, cx0, cy0, cx1, cy1, fgRgb, fgAlpha, fgLuma);
            worstCellMed = Math.min(worstCellMed, percentileSorted(cell.ratios, 50));
          }
        }
      }
    }

    const reasons = [];
    if (medRatio < reqRatio) reasons.push(`median ${medRatio.toFixed(2)}:1 < ${reqRatio.toFixed(2)}:1`);
    if (worstP15 < reqWorst) reasons.push(`worst-15% ${worstP15.toFixed(2)}:1 < ${reqWorst.toFixed(2)}:1`);
    if (worstCellMed < reqWorst) {
      reasons.push(`worst-subcell ${worstCellMed.toFixed(2)}:1 < ${reqWorst.toFixed(2)}:1`);
    }
    if (lastLineP20 < reqWorst) {
      reasons.push(`last-line(bot-30%) ${lastLineP20.toFixed(2)}:1 < ${reqWorst.toFixed(2)}:1`);
    }
    if (!(allowBusyBg || region.allowBusyBg) && bgStd > maxLumaStd) {
      reasons.push(`crosses horizon/busy edge (bg_std=${bgStd.toFixed(2)} > ${maxLumaStd.toFixed(2)})`);
    }

    const passed = reasons.length === 0;
    results.push({
      label, passed, medRatio, worstCellMed, worstP15, lastLineMed, lastLineP20, bgStd, reasons,
    });
    const metrics =
      `med=${medRatio.toFixed(2)}:1 cell_min=${worstCellMed.toFixed(2)}:1 ` +
      `p15=${worstP15.toFixed(2)}:1 last_line=${lastLineMed.toFixed(2)}:1` +
      `(p20=${lastLineP20.toFixed(2)}:1) std=${bgStd.toFixed(2)}`;
    if (!passed) {
      allPassed = false;
      const fgTag = `${fgRgb.join(', ')}${fgAlpha < 0.999 ? `, a=${fgAlpha.toFixed(2)}` : ''}`;
      console.log(
        `  [FAIL] ${label} (${Math.round(fontSize)}px, box=${x0},${y0}..${x1},${y1}): ` +
          `fg=(${fgTag}) bg_med=(${main.medBgRgb.join(', ')}) | ${metrics} -> ${reasons.join('; ')}`
      );
    } else {
      console.log(`  [PASS] ${label} (${Math.round(fontSize)}px, box=${x0},${y0}..${x1},${y1}): ${metrics}`);
    }
  }

  console.log(allPassed ? 'PIXEL-CONTRAST AUDIT PASSED.' : 'PIXEL-CONTRAST AUDIT FAILED.');
  return { passed: allPassed, results };
}

const ALL_CLI_OPTS = {
  'mcp-plan': { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
  prompt: { type: 'string' },
  out: { type: 'string' },
  ref: { type: 'string', multiple: true },
  model: { type: 'string' },
  size: { type: 'string' },
  ratio: { type: 'string' },
  thinking: { type: 'string' },
  background: { type: 'string' },
  src: { type: 'string' },
  bleed: { type: 'string' },
  'flip-x': { type: 'boolean' },
  'png-out': { type: 'string' },
  'split-left': { type: 'string' },
  'split-right': { type: 'string' },
  image: { type: 'string' },
  boxes: { type: 'string', multiple: true },
  region: { type: 'string', multiple: true },
  'min-ratio': { type: 'string' },
  'max-luma-std': { type: 'string' },
  'allow-busy-bg': { type: 'boolean' },
};

const CMD_FLAGS = {
  generate: ['help', 'mcp-plan', 'prompt', 'out', 'ref', 'model', 'size', 'ratio', 'thinking', 'background'],
  'export-base': ['help', 'src', 'out'],
  'clean-rgba': ['help', 'src', 'out', 'bleed', 'flip-x', 'png-out', 'split-left', 'split-right'],
  'inspect-alpha': ['help', 'src'],
  'check-contrast': ['help', 'image', 'boxes', 'region', 'min-ratio', 'max-luma-std', 'allow-busy-bg'],
};

function printHelp() {
  console.log(`Usage: node layer_pipeline.mjs <subcommand> [options]

Subcommands:
  generate        Generate a 4K image via the EvoLink API (gemini-nano-banana-3, needs EVOLINK_API_KEY)
                  [--mcp-plan]  Print an offline agent request (JSON Lines) instead of submitting
                  --prompt <text> --out <path> [--ref <path>]...
                  [--background auto|transparent|opaque] [--thinking minimal|medium|high]
                  [--model <id>] [--size 4K] [--ratio 16:9]

  export-base     Export opaque 4K scene WebP
                  --src <path> --out <path>

  clean-rgba      Despeckle, bleed-protect, and optionally mirror/split RGBA WebP
                  --src <path> --out <path> [--bleed R,G,B] [--flip-x]
                  [--png-out <path>] [--split-left <path> --split-right <path>]

  inspect-alpha   Measure opaque/visible percentage bounds and anchored borders
                  --src <path>

  check-contrast  Audit WCAG 2.1 pixel contrast behind text boxes
                  --image <path> [--boxes <json>]... [--region spec]...
                  [--min-ratio <num>] [--max-luma-std <num>] [--allow-busy-bg]`);
}

function requireVal(values, name) {
  if (!String(values[name] ?? '').trim()) throw new Error(`Missing required argument: --${name}`);
  return values[name];
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === '-h' || cmd === '--help') { printHelp(); return; }
  if (!CMD_FLAGS[cmd]) throw new Error(`Unknown subcommand: ${cmd}`);

  const options = Object.fromEntries(CMD_FLAGS[cmd].map((k) => [k, ALL_CLI_OPTS[k]]));
  const { values } = parseArgs({ args: rest, options, strict: true });
  if (values.help) { printHelp(); return; }

  if (cmd === 'generate') {
    await generateImage(requireVal(values, 'prompt'), requireVal(values, 'out'), values.ref || [], {
      model: values.model || process.env.EVOLINK_IMAGE_MODEL || DEFAULT_MODEL,
      mcpPlan: values['mcp-plan'], aspectRatio: values.ratio || '16:9',
      imageSize: values.size || '4K',
      thinkingLevel: values.thinking || 'medium',
      background: values.background || 'auto',
    });
  } else if (cmd === 'export-base') {
    await exportBasePlate(requireVal(values, 'src'), requireVal(values, 'out'));
  } else if (cmd === 'clean-rgba') {
    const bleedParts = String(values.bleed ?? '8,22,32').split(',');
    if (bleedParts.length !== 3 || bleedParts.some((p) => !/^\d+$/.test(p.trim()))) {
      throw new Error(`Invalid --bleed "${values.bleed}". Expected R,G,B integers in 0..255.`);
    }
    const bleedRgb = bleedParts.map((p) => parseNum(p, '--bleed', 0, 255));
    const hasL = values['split-left'] !== undefined;
    const hasR = values['split-right'] !== undefined;
    if (hasL !== hasR) throw new Error('Both --split-left and --split-right must be provided together.');
    await cleanRgbaLayer(requireVal(values, 'src'), requireVal(values, 'out'), {
      bleedRgb,
      flipX: Boolean(values['flip-x']),
      pngOutPath: values['png-out'] || null,
      splitFlanksOut: hasL ? [requireVal(values, 'split-left'), requireVal(values, 'split-right')] : null,
    });
  } else if (cmd === 'inspect-alpha') {
    await inspectAlphaBounds(requireVal(values, 'src'));
  } else if (cmd === 'check-contrast') {
    const regions = [];
    for (const boxPath of values.boxes || []) {
      const payload = JSON.parse(await fsp.readFile(boxPath, 'utf8'));
      const list = Array.isArray(payload?.boxes) ? payload.boxes : Array.isArray(payload) ? payload : null;
      if (!list) throw new Error(`Unsupported JSON structure in ${boxPath}`);
      regions.push(...list);
    }
    for (const spec of values.region || []) {
      const parts = spec.split('|').map((p) => p.trim());
      if (parts.length < 3) {
        throw new Error("Region format: 'label|color|x0,y0,x1,y1[|fontSize[|fontWeight]]'");
      }
      const coords = parts[2].split(',').map((v) => parseNum(v, 'region coordinate'));
      if (coords.length !== 4) throw new Error(`Expected 4 coordinates in ${JSON.stringify(parts[2])}`);
      regions.push({
        label: parts[0],
        color: parts[1],
        x0: coords[0], y0: coords[1], x1: coords[2], y1: coords[3],
        ...(parts[3] ? { fontSize: parts[3] } : {}),
        ...(parts[4] ? { fontWeight: parts[4] } : {}),
      });
    }
    if (regions.length === 0) throw new Error('Provide at least one --boxes JSON file or --region spec.');
    const { passed } = await checkPixelContrast(requireVal(values, 'image'), regions, {
      minRatioOverride: values['min-ratio'] !== undefined ? values['min-ratio'] : null,
      maxLumaStd: values['max-luma-std'] !== undefined ? values['max-luma-std'] : 0.2,
      allowBusyBg: Boolean(values['allow-busy-bg']),
    });
    if (!passed) process.exit(1);
  }
}

function realpathSafe(p) {
  try { return fs.realpathSync(p); } catch { return path.resolve(p); }
}

if (process.argv[1] && realpathSafe(process.argv[1]) === realpathSafe(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    console.error(`Error: ${err.message}`);
    if (err?.cause) console.error(err.cause.stack || err.cause);
    process.exit(1);
  });
}
