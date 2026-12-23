#!/usr/bin/env python3
"""Interactive blind HITL calibration & synced A/B review panel for voice-clone-forge eval flows.

Features:
  - Modes: h1 (single-clip blind rating) and ab (blind randomized A/B comparison).
  - Gate isolation: rejects POSTs from stale tabs with a mismatched gate (HTTP 409).
  - HTTP Range 206 byte-range streaming for smooth seeking in all browsers.
  - Synced A/B playback: press 1 / 2 (or A / B) to jump seamlessly between A and B
    at the exact same timestamp (optional proportional-time sync toggle).
  - Acoustic difference visualizer: 3-lane interactive retina canvas (A waveform,
    B waveform, and spectral+RMS difference curve) with top-difference hotspot chips.
  - Click/drag anywhere on the waveform or timeline to seek while keeping the
    currently selected 1 / 2 track and its play/pause state.

Default port: 8805.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

import numpy as np
import soundfile as sf

FLOW_DIR = Path(__file__).resolve().parent
HITL_DIR = FLOW_DIR / "hitl"
VIZ_CACHE_DIR = HITL_DIR / "viz_cache"


HTML_TEMPLATE = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>__TITLE__</title>
<style>
  :root {
    --bg:#fafafa; --card:#fff; --ink:#1f2328; --muted:#57606a; --line:#d8dee4;
    --accA:#0969da; --accB:#bf5700; --diff:#cf222e; --ok:#1a7f37;
  }
  * { box-sizing:border-box; }
  body { margin:0; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; background:var(--bg); color:var(--ink); }
  header { padding:12px 20px; background:var(--card); border-bottom:1px solid var(--line); display:flex; justify-content:space-between; align-items:center; }
  header h1 { font-size:15px; margin:0; font-weight:600; }
  header .meta { font-size:13px; color:var(--muted); }
  main { max-width:1060px; margin:16px auto; padding:0 16px 32px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:16px 20px; margin-bottom:14px; }
  .tag { display:inline-block; font-size:12px; padding:2px 8px; border-radius:12px; background:#eaeef2; color:var(--ink); margin-right:6px; }
  .text { font-size:18px; line-height:1.65; color:var(--ink); margin:12px 0 14px; font-weight:500; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:10px 0; }
  .grid.one { grid-template-columns:1fr; }
  .slot { border:2px solid var(--line); border-radius:8px; padding:10px 12px; background:#fcfcfd; transition:border-color .12s, background .12s; cursor:pointer; }
  .slot.active-a { border-color:var(--accA); background:#f0f6ff; }
  .slot.active-b { border-color:var(--accB); background:#fff6ee; }
  .slot-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; }
  .slot-head h3 { margin:0; font-size:14px; display:flex; align-items:center; gap:6px; }
  .dot { width:9px; height:9px; border-radius:50%; display:inline-block; }
  .dot-a { background:var(--accA); }
  .dot-b { background:var(--accB); }
  .badge { font-size:11px; padding:1px 7px; border-radius:10px; background:#eaeef2; color:var(--muted); }
  .slot.active-a .badge { background:var(--accA); color:#fff; }
  .slot.active-b .badge { background:var(--accB); color:#fff; }
  audio { width:100%; height:34px; }

  .viz-wrap { border:1px solid var(--line); border-radius:8px; padding:10px 12px; background:#fff; margin:12px 0; }
  .viz-bar { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px; font-size:12px; color:var(--muted); }
  .viz-controls { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  .time-readout { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; color:var(--ink); font-weight:600; min-width:128px; }
  .legend { display:flex; align-items:center; gap:10px; }
  .legend span { display:inline-flex; align-items:center; gap:4px; }
  canvas#viz { width:100%; height:236px; display:block; cursor:crosshair; border:1px solid #eaeef2; border-radius:6px; background:#fcfcfd; }
  .hotspots { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:8px; font-size:12px; color:var(--muted); min-height:26px; }
  .chip { padding:3px 9px; border-radius:14px; border:1px solid #f0b6ba; background:#fff5f5; color:#9e1c23; cursor:pointer; font-size:12px; }
  .chip:hover { background:#ffebe9; border-color:var(--diff); }

  .btns { display:flex; gap:10px; margin-top:12px; flex-wrap:wrap; align-items:center; }
  button { padding:7px 14px; border:1px solid var(--line); border-radius:6px; background:#fff; cursor:pointer; font-size:13px; color:var(--ink); }
  button:hover { border-color:var(--accA); }
  button.active { background:var(--accA); color:#fff; border-color:var(--accA); }
  button.play-btn { font-weight:600; min-width:86px; }
  textarea { width:100%; margin-top:10px; padding:8px 10px; border:1px solid var(--line); border-radius:6px; font-size:13px; font-family:inherit; resize:vertical; }
  .nav { display:flex; justify-content:space-between; align-items:center; margin-top:12px; gap:10px; flex-wrap:wrap; }
  .status { font-size:12px; color:var(--ok); min-height:18px; margin-top:4px; }
  .status.err { color:var(--diff); }
  .hint { font-size:12px; color:var(--muted); }
  label.chk { display:inline-flex; align-items:center; gap:4px; cursor:pointer; user-select:none; }
  kbd { background:#eaeef2; border:1px solid #d0d7de; border-radius:4px; padding:0 5px; font-family:ui-monospace,monospace; font-size:11px; color:var(--ink); }
</style>
</head>
<body>
<header>
  <h1>__TITLE__</h1>
  <div class="meta" id="prog">0 / 0</div>
</header>
<main>
  <div class="card">
    <div id="tags"></div>
    <div class="text" id="prompt"></div>

    <div class="grid __GRID_CLS__" id="slots"></div>

    <div class="viz-wrap">
      <div class="viz-bar">
        <div class="viz-controls">
          <button class="play-btn" id="btnPlay" onclick="togglePlayPause()">▶ 播放</button>
          <span class="time-readout" id="timeReadout">0:00.0 / 0:00.0</span>
          <label class="chk" id="propWrap" style="display:none;" title="两段总时长差异较大时，按进度百分比而非绝对秒数跳转">
            <input type="checkbox" id="propSync" /> 按比例对齐时间
          </label>
        </div>
        <div class="legend" id="legend"></div>
      </div>
      <canvas id="viz"></canvas>
      <div class="hotspots" id="hotspots">正在加载声音可视化...</div>
    </div>

    <div class="btns" id="rateBtns"></div>
    <textarea id="note" rows="2" placeholder="可选备注（如：不够慵懒、像机器声、尾音金属刺耳、咬字含糊、音色偏离）"></textarea>
    <div class="status" id="status"></div>
    <div class="nav">
      <button onclick="go(-1)">← 上一题</button>
      <span class="hint">__SHORTCUTS__</span>
      <button onclick="go(1)">下一题 →</button>
    </div>
  </div>
</main>
<script>
const ITEMS = __ITEMS_JSON__;
const MODE = "__MODE__";
const GATE = "__GATE__";
let RATINGS = __RATINGS_JSON__;

let idx = 0;
let activeTrack = 'A';
let sharedTime = 0;
let isPlaying = false;
let isDragging = false;
let vizData = null;
const vizCache = new Map();

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

function getEl(track) {
  return document.getElementById(track === 'A' ? 'audA' : 'audB');
}

function getDur(track) {
  const el = getEl(track);
  if (el && Number.isFinite(el.duration) && el.duration > 0) return el.duration;
  if (vizData) return track === 'A' ? (vizData.dur_a || 0) : (vizData.dur_b || 0);
  return 0;
}

function getDurMax() {
  if (MODE === 'h1') return Math.max(getDur('A'), 0.1);
  return Math.max(getDur('A'), getDur('B'), 0.1);
}

function mapTime(t, fromTrack, toTrack) {
  const prop = document.getElementById('propSync')?.checked;
  const dFrom = getDur(fromTrack);
  const dTo = getDur(toTrack);
  if (prop && dFrom > 0.1 && dTo > 0.1) {
    return Math.max(0, Math.min(dTo - 0.03, (t / dFrom) * dTo));
  }
  return dTo > 0.05 ? Math.max(0, Math.min(dTo - 0.03, t)) : Math.max(0, t);
}

function updateSlotStyles() {
  const sA = document.getElementById('slotA');
  const sB = document.getElementById('slotB');
  const bA = document.getElementById('badgeA');
  const bB = document.getElementById('badgeB');
  if (sA) {
    sA.classList.toggle('active-a', activeTrack === 'A');
    bA.textContent = activeTrack === 'A' ? (isPlaying ? '正在播放' : '当前选中') : '按 1 切换';
  }
  if (sB) {
    sB.classList.toggle('active-b', activeTrack === 'B');
    bB.textContent = activeTrack === 'B' ? (isPlaying ? '正在播放' : '当前选中') : '按 2 切换';
  }
  const btn = document.getElementById('btnPlay');
  if (btn) btn.textContent = isPlaying ? '⏸ 暂停' : '▶ 播放';
}

function seekBoth(timelineSec, forcePlay = null) {
  const durMax = getDurMax();
  const t = Math.max(0, Math.min(durMax, timelineSec));
  sharedTime = t;
  const elA = getEl('A');
  const elB = getEl('B');
  const dA = getDur('A');
  const dB = getDur('B');
  if (elA && dA > 0) elA.currentTime = Math.min(t, Math.max(0, dA - 0.03));
  if (elB && dB > 0) elB.currentTime = Math.min(t, Math.max(0, dB - 0.03));
  if (forcePlay === true && !isPlaying) {
    const act = getEl(activeTrack);
    if (act) act.play().catch(() => {});
  } else if (isPlaying) {
    const act = getEl(activeTrack);
    if (act && act.paused) act.play().catch(() => {});
  }
  drawViz();
}

function switchTrack(target, toggleIfSame = true) {
  if (MODE === 'h1' && target === 'B') return;
  const curEl = getEl(activeTrack);
  const tgtEl = getEl(target);
  if (!tgtEl) return;

  if (target === activeTrack) {
    if (!toggleIfSame) {
      if (tgtEl.paused) tgtEl.play().catch(() => {});
      return;
    }
    if (tgtEl.paused) tgtEl.play().catch(() => {});
    else tgtEl.pause();
    return;
  }

  const curT = curEl ? curEl.currentTime : sharedTime;
  const nextT = mapTime(curT, activeTrack, target);
  if (curEl && !curEl.paused) curEl.pause();
  activeTrack = target;
  sharedTime = nextT;
  try { tgtEl.currentTime = nextT; } catch {}
  tgtEl.play().catch(() => {});
  updateSlotStyles();
  drawViz();
}

function togglePlayPause() {
  const el = getEl(activeTrack);
  if (!el) return;
  if (el.paused) el.play().catch(() => {});
  else el.pause();
}

function stopAll() {
  isPlaying = false;
  document.querySelectorAll('audio').forEach(a => { a.pause(); try { a.currentTime = 0; } catch {} });
  sharedTime = 0;
  updateSlotStyles();
}

function bindAudioEvents() {
  ['A', 'B'].forEach(tr => {
    const el = getEl(tr);
    if (!el) return;
    el.addEventListener('play', () => {
      const other = getEl(tr === 'A' ? 'B' : 'A');
      if (other && !other.paused) other.pause();
      activeTrack = tr;
      isPlaying = true;
      updateSlotStyles();
    });
    el.addEventListener('pause', () => {
      if (activeTrack === tr) {
        isPlaying = false;
        updateSlotStyles();
      }
    });
    el.addEventListener('ended', () => {
      if (activeTrack === tr) {
        isPlaying = false;
        updateSlotStyles();
      }
    });
    el.addEventListener('seeked', () => {
      if (activeTrack === tr) {
        sharedTime = el.currentTime;
        drawViz();
      }
    });
    el.addEventListener('loadedmetadata', () => drawViz());
  });
}

async function loadViz(itemId) {
  const hs = document.getElementById('hotspots');
  if (vizCache.has(itemId)) {
    vizData = vizCache.get(itemId);
    renderHotspots();
    drawViz();
    return;
  }
  vizData = null;
  hs.textContent = '正在计算声学波形与差异图...';
  drawViz();
  try {
    const res = await fetch(`/api/viz/${encodeURIComponent(itemId)}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!ITEMS[idx] || ITEMS[idx].item_id !== itemId) return;
    vizCache.set(itemId, data);
    vizData = data;
    renderHotspots();
    drawViz();
  } catch (e) {
    hs.textContent = '可视化加载失败: ' + e.message;
  }
}

function renderHotspots() {
  const hs = document.getElementById('hotspots');
  if (!vizData) { hs.textContent = ''; return; }
  if (MODE === 'h1' || !vizData.hotspots || !vizData.hotspots.length) {
    hs.textContent = MODE === 'h1'
      ? `时长 ${fmtTime(vizData.dur_a)} · 点击上方波形任意位置即可跳转`
      : `A 时长 ${fmtTime(vizData.dur_a)} · B 时长 ${fmtTime(vizData.dur_b)} · 未检测到明显差异热点`;
    return;
  }
  const chips = vizData.hotspots.map((h, i) =>
    `<button class="chip" onclick="seekBoth(${Math.max(0, h.start - 0.15).toFixed(2)}, true)" title="跳到此处并用当前选中的音轨播放">差异 #${i+1} · ${fmtTime(h.start)}–${fmtTime(h.end)} (${Math.round(h.score*100)}%)</button>`
  ).join('');
  hs.innerHTML = `<span>最不一样的地方（点击直达）：</span>${chips}`;
}

function drawViz() {
  const canvas = document.getElementById('viz');
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const W = Math.max(100, Math.floor(rect.width));
  const H = Math.max(100, Math.floor(rect.height));
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const axisH = 22;
  const plotH = H - axisH;
  const durMax = getDurMax();

  ctx.fillStyle = '#f6f8fa';
  ctx.fillRect(0, 0, W, axisH);
  ctx.strokeStyle = '#d8dee4';
  ctx.beginPath(); ctx.moveTo(0, axisH); ctx.lineTo(W, axisH); ctx.stroke();
  const tickStep = durMax > 30 ? 5 : (durMax > 12 ? 2 : (durMax > 4 ? 1 : 0.5));
  ctx.fillStyle = '#57606a';
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  for (let t = 0; t <= durMax + 1e-6; t += tickStep) {
    const x = (t / durMax) * W;
    ctx.strokeStyle = '#d0d7de';
    ctx.beginPath(); ctx.moveTo(x, axisH - 6); ctx.lineTo(x, axisH); ctx.stroke();
    ctx.strokeStyle = '#f0f2f4';
    ctx.beginPath(); ctx.moveTo(x, axisH); ctx.lineTo(x, H); ctx.stroke();
    if (x < W - 32) ctx.fillText(fmtTime(t), x + 3, 14);
  }

  if (vizData) {
    const n = vizData.bins;
    const isAB = MODE === 'ab' && vizData.peak_b;

    if (isAB && vizData.hotspots) {
      vizData.hotspots.forEach(h => {
        const x1 = (h.start / durMax) * W;
        const x2 = (h.end / durMax) * W;
        ctx.fillStyle = 'rgba(207, 34, 46, 0.11)';
        ctx.fillRect(x1, axisH, Math.max(2, x2 - x1), plotH);
      });
    }

    const drawWave = (peaks, dur, yTop, laneH, color, label, isActive) => {
      if (isActive) {
        ctx.fillStyle = color === '#0969da' ? 'rgba(9,105,218,0.045)' : 'rgba(191,87,0,0.045)';
        ctx.fillRect(0, yTop, W, laneH);
      }
      const mid = yTop + laneH / 2;
      const amp = (laneH / 2) * 0.86;
      const endX = (dur / durMax) * W;
      ctx.strokeStyle = '#e5e8ec';
      ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();

      ctx.fillStyle = color;
      const bw = Math.max(1, endX / n);
      for (let i = 0; i < n; i++) {
        const v = peaks[i] || 0;
        const h = Math.max(1, v * amp);
        const x = (i / n) * endX;
        ctx.fillRect(x, mid - h, bw, h * 2);
      }
      ctx.fillStyle = '#57606a';
      ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(label, 6, yTop + 13);
    };

    if (!isAB) {
      drawWave(vizData.peak_a, vizData.dur_a, axisH, plotH, '#0969da', 'A 波形', true);
    } else {
      const hA = Math.floor(plotH * 0.36);
      const hB = Math.floor(plotH * 0.36);
      const hD = plotH - hA - hB;
      drawWave(vizData.peak_a, vizData.dur_a, axisH, hA, '#0969da', `A（1）· ${fmtTime(vizData.dur_a)}`, activeTrack === 'A');
      ctx.strokeStyle = '#d8dee4';
      ctx.beginPath(); ctx.moveTo(0, axisH + hA); ctx.lineTo(W, axisH + hA); ctx.stroke();
      drawWave(vizData.peak_b, vizData.dur_b, axisH + hA, hB, '#bf5700', `B（2）· ${fmtTime(vizData.dur_b)}`, activeTrack === 'B');
      ctx.strokeStyle = '#d8dee4';
      ctx.beginPath(); ctx.moveTo(0, axisH + hA + hB); ctx.lineTo(W, axisH + hA + hB); ctx.stroke();

      const yD = axisH + hA + hB;
      const diff = vizData.diff || [];
      ctx.fillStyle = 'rgba(207, 34, 46, 0.30)';
      ctx.beginPath();
      ctx.moveTo(0, yD + hD);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * W;
        const y = yD + hD - (diff[i] || 0) * (hD - 16);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, yD + hD);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#cf222e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * W;
        const y = yD + hD - (diff[i] || 0) * (hD - 16);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = '#9e1c23';
      ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('A / B 声学差异（频谱 + 能量，越高越不同）', 6, yD + 13);
    }
  } else {
    ctx.fillStyle = '#8c959f';
    ctx.font = '13px -apple-system, sans-serif';
    ctx.fillText('加载波形中...', 14, axisH + 34);
  }

  const px = Math.max(0, Math.min(W, (sharedTime / durMax) * W));
  ctx.strokeStyle = activeTrack === 'A' ? '#0969da' : '#bf5700';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
  ctx.fillStyle = activeTrack === 'A' ? '#0969da' : '#bf5700';
  ctx.beginPath(); ctx.moveTo(px - 5, 0); ctx.lineTo(px + 5, 0); ctx.lineTo(px, 8); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1;

  document.getElementById('timeReadout').textContent = `${fmtTime(sharedTime)} / ${fmtTime(durMax)}`;
}

function tick() {
  if (isPlaying && !isDragging) {
    const el = getEl(activeTrack);
    if (el) sharedTime = el.currentTime;
    drawViz();
  }
  requestAnimationFrame(tick);
}

function setupCanvasPointer() {
  const canvas = document.getElementById('viz');
  const toSec = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
    return frac * getDurMax();
  };
  canvas.addEventListener('pointerdown', ev => {
    isDragging = true;
    canvas.setPointerCapture(ev.pointerId);
    seekBoth(toSec(ev));
  });
  canvas.addEventListener('pointermove', ev => {
    if (!isDragging) return;
    seekBoth(toSec(ev));
  });
  const end = ev => {
    if (!isDragging) return;
    isDragging = false;
    try { canvas.releasePointerCapture(ev.pointerId); } catch {}
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

function render() {
  if (!ITEMS.length) {
    document.getElementById('prompt').textContent = '暂无可评测样本，请先运行对应的 variant。';
    return;
  }
  stopAll();
  activeTrack = 'A';
  const it = ITEMS[idx];
  const ratedCount = Object.keys(RATINGS).filter(k => RATINGS[k].choice != null).length;
  document.getElementById('prog').textContent = `第 ${idx + 1} / ${ITEMS.length} 题 · 已标 ${ratedCount} / ${ITEMS.length}`;

  const tagsEl = document.getElementById('tags');
  tagsEl.textContent = '';
  [it.lang.toUpperCase(), it.topic_label || it.topic, it.split, `rep${it.rep}`].forEach(txt => {
    const sp = document.createElement('span');
    sp.className = 'tag';
    sp.textContent = txt;
    tagsEl.appendChild(sp);
  });
  document.getElementById('prompt').textContent = it.text;

  const slots = document.getElementById('slots');
  const legend = document.getElementById('legend');
  const propWrap = document.getElementById('propWrap');
  if (MODE === 'h1') {
    propWrap.style.display = 'none';
    legend.innerHTML = `<span><i class="dot dot-a"></i>A 波形</span>`;
    slots.innerHTML =
      `<div class="slot active-a" id="slotA" onclick="if(event.target.tagName!=='AUDIO')switchTrack('A')">
         <div class="slot-head"><h3><i class="dot dot-a"></i>样本 A（盲测）</h3><span class="badge" id="badgeA">当前选中</span></div>
         <audio id="audA" controls preload="auto" src="${it.audio_a}"></audio>
       </div>`;
  } else {
    propWrap.style.display = 'inline-flex';
    legend.innerHTML = `<span><i class="dot dot-a"></i>A</span><span><i class="dot dot-b"></i>B</span><span><i class="dot" style="background:#cf222e;"></i>差异</span>`;
    slots.innerHTML =
      `<div class="slot active-a" id="slotA" onclick="if(event.target.tagName!=='AUDIO')switchTrack('A')">
         <div class="slot-head"><h3><i class="dot dot-a"></i>候选 A（盲测 · <kbd>1</kbd>）</h3><span class="badge" id="badgeA">当前选中</span></div>
         <audio id="audA" controls preload="auto" src="${it.audio_a}"></audio>
       </div>
       <div class="slot" id="slotB" onclick="if(event.target.tagName!=='AUDIO')switchTrack('B')">
         <div class="slot-head"><h3><i class="dot dot-b"></i>候选 B（盲测 · <kbd>2</kbd>）</h3><span class="badge" id="badgeB">按 2 切换</span></div>
         <audio id="audB" controls preload="auto" src="${it.audio_b}"></audio>
       </div>`;
  }
  bindAudioEvents();

  const labels = MODE === 'h1'
    ? ['1 / Q · 不行', '2 / W · 凑合', '3 / E · 可爱慵懒']
    : ['Q · A 更好', 'W · 差不多', 'E · B 更好'];
  const cur = RATINGS[it.item_id] || {};
  document.getElementById('rateBtns').innerHTML =
    `<span class="hint" style="margin-right:4px;">评分：</span>` +
    labels.map((lb, i) => `<button class="${cur.choice === i + 1 ? 'active' : ''}" onclick="rate(${i + 1})">${lb}</button>`).join('');
  document.getElementById('note').value = cur.note || '';
  const st = document.getElementById('status');
  st.textContent = '';
  st.classList.remove('err');

  loadViz(it.item_id);
}

async function save(choice, note) {
  const it = ITEMS[idx];
  const st = document.getElementById('status');
  const payload = { gate: GATE, item_id: it.item_id, choice, note };
  const res = await fetch('/api/rate', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
  if (res.ok) {
    RATINGS[it.item_id] = { choice, note };
    st.classList.remove('err');
    st.textContent = '已保存';
    const ratedCount = Object.keys(RATINGS).filter(k => RATINGS[k].choice != null).length;
    document.getElementById('prog').textContent = `第 ${idx + 1} / ${ITEMS.length} 题 · 已标 ${ratedCount} / ${ITEMS.length}`;
    const buttons = document.querySelectorAll('#rateBtns button');
    buttons.forEach((b, i) => b.classList.toggle('active', choice === i + 1));
  } else if (res.status === 409) {
    st.classList.add('err');
    st.textContent = '面板已切换到新轮次，请刷新页面后再标注！';
  }
}

function rate(c) {
  save(c, document.getElementById('note').value);
}

let noteTimer = null;
document.getElementById('note').addEventListener('input', () => {
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    const cur = RATINGS[ITEMS[idx].item_id] || {};
    save(cur.choice ?? null, document.getElementById('note').value);
  }, 450);
});

function go(d) {
  if (!ITEMS.length) return;
  idx = (idx + d + ITEMS.length) % ITEMS.length;
  render();
}

document.addEventListener('keydown', e => {
  if (document.activeElement && (document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'INPUT')) return;
  const k = e.key.toLowerCase();
  if (MODE === 'ab') {
    if (k === '1' || k === 'a') { e.preventDefault(); switchTrack('A'); }
    else if (k === '2' || k === 'b') { e.preventDefault(); switchTrack('B'); }
    else if (k === ' ') { e.preventDefault(); togglePlayPause(); }
    else if (k === 'q') rate(1);
    else if (k === 'w') rate(2);
    else if (k === 'e') rate(3);
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  } else {
    if (k === ' ' || k === 'a') { e.preventDefault(); togglePlayPause(); }
    else if (k === '1' || k === 'q') rate(1);
    else if (k === '2' || k === 'w') rate(2);
    else if (k === '3' || k === 'e') rate(3);
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  }
});

window.addEventListener('resize', drawViz);
setupCanvasPointer();
render();
requestAnimationFrame(tick);
</script>
</body>
</html>
"""


def _read_mono(path: Path) -> tuple[np.ndarray, int]:
    d, sr = sf.read(str(path), dtype="float32")
    if d.ndim > 1:
        d = d.mean(axis=1)
    return d, int(sr)


def _envelope_and_spec(arr: np.ndarray, sr: int, dur_max: float, bins: int = 360) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return (peak_env[bins], rms_db[bins], band_spec[bins, 16]) aligned on [0, dur_max]."""
    peak = np.zeros(bins, dtype=np.float32)
    rms_db = np.full(bins, -80.0, dtype=np.float32)
    n_bands = 16
    spec = np.full((bins, n_bands), -80.0, dtype=np.float32)
    if len(arr) == 0 or dur_max <= 0:
        return peak, rms_db, spec

    step = 2 if sr >= 32000 else 1
    x = arr[::step]
    s = sr / step
    n_fft = 1024
    win = np.hanning(n_fft).astype(np.float32)
    freqs = np.fft.rfftfreq(n_fft, d=1.0 / s)
    edges = np.geomspace(80.0, min(10500.0, s * 0.49), n_bands + 1)
    masks = [(freqs >= edges[b]) & (freqs < edges[b + 1]) for b in range(n_bands)]

    dur = len(arr) / float(sr)
    for i in range(bins):
        t0 = (i / bins) * dur_max
        t1 = ((i + 1) / bins) * dur_max
        if t0 >= dur:
            break
        s0 = int(t0 * sr)
        s1 = min(len(arr), max(s0 + 1, int(t1 * sr)))
        seg = arr[s0:s1]
        peak[i] = float(np.max(np.abs(seg)))
        r = float(np.sqrt(np.mean(seg * seg) + 1e-12))
        rms_db[i] = 20.0 * math.log10(r)

        c = int(((t0 + t1) * 0.5) * s)
        f0 = max(0, c - n_fft // 2)
        f1 = f0 + n_fft
        if f1 <= len(x):
            fr = x[f0:f1] * win
            pw = np.abs(np.fft.rfft(fr)) ** 2 + 1e-16
            for b, m in enumerate(masks):
                if np.any(m):
                    spec[i, b] = 10.0 * math.log10(float(np.mean(pw[m])))

    pk_max = float(np.max(peak))
    if pk_max > 1e-6:
        peak = peak / pk_max
    return peak, rms_db, spec


def _find_hotspots(diff: np.ndarray, dur_max: float, top_k: int = 4) -> list[dict]:
    n = len(diff)
    if n < 6:
        return []
    kernel = np.ones(5, dtype=np.float32) / 5.0
    sm = np.convolve(diff, kernel, mode="same")
    thresh = max(0.38, float(np.percentile(sm, 80.0)))
    regions = []
    i = 0
    while i < n:
        if sm[i] >= thresh:
            j = i
            while j < n and sm[j] >= thresh * 0.82:
                j += 1
            score = float(np.max(sm[i:j]))
            t0 = (i / n) * dur_max
            t1 = (j / n) * dur_max
            regions.append((score, t0, t1))
            i = j
        else:
            i += 1
    regions.sort(key=lambda x: x[0], reverse=True)
    min_sep = 0.8 if dur_max <= 15.0 else 2.5
    chosen = []
    for sc, t0, t1 in regions:
        if all(abs((t0 + t1) * 0.5 - (c["start"] + c["end"]) * 0.5) >= min_sep for c in chosen):
            chosen.append({"start": round(t0, 2), "end": round(max(t1, t0 + 0.3), 2), "score": round(sc, 3)})
        if len(chosen) >= top_k:
            break
    chosen.sort(key=lambda c: c["start"])
    return chosen


def compute_viz(path_a: Path, path_b: Path | None, bins: int = 360) -> dict:
    a, sr_a = _read_mono(path_a)
    dur_a = len(a) / float(sr_a)
    if path_b is None:
        pk_a, _, _ = _envelope_and_spec(a, sr_a, dur_a, bins=bins)
        return {
            "bins": bins,
            "dur_a": round(dur_a, 3),
            "peak_a": [round(float(v), 3) for v in pk_a],
        }
    b, sr_b = _read_mono(path_b)
    dur_b = len(b) / float(sr_b)
    dur_max = max(dur_a, dur_b, 0.1)

    _, rms_a, sp_a = _envelope_and_spec(a, sr_a, dur_max, bins=bins)
    _, rms_b, sp_b = _envelope_and_spec(b, sr_b, dur_max, bins=bins)
    pk_a_own, _, _ = _envelope_and_spec(a, sr_a, dur_a, bins=bins)
    pk_b_own, _, _ = _envelope_and_spec(b, sr_b, dur_b, bins=bins)

    rms_diff = np.clip(np.abs(rms_a - rms_b) / 28.0, 0.0, 1.0)
    weights = np.linspace(0.8, 1.5, sp_a.shape[1], dtype=np.float32)
    weights /= np.sum(weights)
    sp_diff = np.clip(np.sum(np.abs(sp_a - sp_b) * weights[None, :], axis=1) / 24.0, 0.0, 1.0)
    raw_diff = 0.40 * rms_diff + 0.60 * sp_diff
    d_max = float(np.percentile(raw_diff, 98.0))
    diff = np.clip(raw_diff / max(d_max, 0.25), 0.0, 1.0)

    sm_diff = np.convolve(diff, np.array([0.15, 0.2, 0.3, 0.2, 0.15], dtype=np.float32), mode="same")
    hotspots = _find_hotspots(sm_diff, dur_max, top_k=4)
    return {
        "bins": bins,
        "dur_a": round(dur_a, 3),
        "dur_b": round(dur_b, 3),
        "dur_max": round(dur_max, 3),
        "peak_a": [round(float(v), 3) for v in pk_a_own],
        "peak_b": [round(float(v), 3) for v in pk_b_own],
        "diff": [round(float(v), 3) for v in sm_diff],
        "hotspots": hotspots,
    }


def _resolve_audio(variant: str, cid: str, rep: int) -> tuple[str, Path]:
    mp3 = FLOW_DIR / variant / "audio" / f"{cid}_rep{rep}.mp3"
    wav = FLOW_DIR / variant / "audio" / f"{cid}_rep{rep}.wav"
    if mp3.exists():
        return f"/files/{variant}/audio/{cid}_rep{rep}.mp3", mp3
    return f"/files/{variant}/audio/{cid}_rep{rep}.wav", wav


def build_items(mode: str, va: str, vb: str | None, split: str, rep_arg: str, salt: str) -> tuple[list[dict], dict]:
    cases = json.loads((FLOW_DIR / "cases.json").read_text(encoding="utf-8"))
    if split != "all":
        cases = [c for c in cases if c["split"] == split]

    def load_res(v: str) -> dict[tuple[str, int], dict]:
        out: dict[tuple[str, int], dict] = {}
        p = FLOW_DIR / v / "results.jsonl"
        if p.exists():
            for line in p.read_text(encoding="utf-8").splitlines():
                if not line.strip():
                    continue
                r = json.loads(line)
                out[(r["prompt_id"], int(r.get("rep", 0)))] = r
        return out

    ra = load_res(va)
    rb = load_res(vb) if (mode == "ab" and vb) else {}
    if rep_arg == "all":
        rep_list = sorted({r for _, r in ra.keys()}) or [0]
    else:
        rep_list = [int(rep_arg)]

    items = []
    key_map = {}
    for c in cases:
        cid = c["id"]
        for rep in rep_list:
            if (cid, rep) not in ra:
                continue
            iid = f"{cid}_rep{rep}"
            if mode == "h1":
                url_a, path_a = _resolve_audio(va, cid, rep)
                if not path_a.exists():
                    continue
                items.append({
                    "item_id": iid,
                    "lang": c["lang"],
                    "topic": c["topic"],
                    "topic_label": c.get("topic_label", c["topic"]),
                    "split": c["split"],
                    "rep": rep,
                    "text": c["text"],
                    "audio_a": url_a,
                })
                key_map[iid] = {
                    "case_id": cid, "variant": va, "rep": rep,
                    "path_a": str(path_a),
                    "score": ra[(cid, rep)].get("grade", {}).get("score"),
                }
            else:
                if (cid, rep) not in rb:
                    continue
                flip = int(hashlib.sha256(f"{salt}:{iid}".encode()).hexdigest(), 16) % 2 == 1
                left_v, right_v = (vb, va) if flip else (va, vb)
                url_a, path_a = _resolve_audio(left_v, cid, rep)
                url_b, path_b = _resolve_audio(right_v, cid, rep)
                if not path_a.exists() or not path_b.exists():
                    continue
                items.append({
                    "item_id": iid,
                    "lang": c["lang"],
                    "topic": c["topic"],
                    "topic_label": c.get("topic_label", c["topic"]),
                    "split": c["split"],
                    "rep": rep,
                    "text": c["text"],
                    "audio_a": url_a,
                    "audio_b": url_b,
                })
                key_map[iid] = {
                    "case_id": cid, "rep": rep, "A": left_v, "B": right_v,
                    "path_a": str(path_a),
                    "path_b": str(path_b),
                }
    return items, key_map


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--gate", required=True, help="e.g. h1_base, h2_v1, h3_final")
    ap.add_argument("--mode", choices=["h1", "ab"], required=True)
    ap.add_argument("--va", required=True)
    ap.add_argument("--vb", default=None)
    ap.add_argument("--split", choices=["all", "train", "test"], default="all")
    ap.add_argument("--rep", default="0", help="Rep index (e.g. 0, 1) or 'all'")
    ap.add_argument("--port", type=int, default=8805)
    args = ap.parse_args()

    HITL_DIR.mkdir(parents=True, exist_ok=True)
    VIZ_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    items, key_map = build_items(args.mode, args.va, args.vb, args.split, args.rep, salt=args.gate)
    (HITL_DIR / f"{args.gate}_key.json").write_text(json.dumps(key_map, ensure_ascii=False, indent=2), encoding="utf-8")
    out_path = HITL_DIR / f"{args.gate}.json"
    ratings = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
    mem_viz: dict[str, bytes] = {}

    title = f"Voice HITL · {args.gate} ({len(items)} 题)"
    shortcuts = (
        "<kbd>Space</kbd>/<kbd>A</kbd> 播放暂停 · <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> 打分 · <kbd>←</kbd>/<kbd>→</kbd> 切题"
        if args.mode == "h1"
        else "<kbd>1</kbd>/<kbd>2</kbd>（或 <kbd>A</kbd>/<kbd>B</kbd>）同时间切换播放 · <kbd>Space</kbd> 播放暂停 · <kbd>Q</kbd>/<kbd>W</kbd>/<kbd>E</kbd> 评分 · <kbd>←</kbd>/<kbd>→</kbd> 切题 · 点击波形即跳转"
    )
    items_json = json.dumps(items, ensure_ascii=False).replace("<", "\\u003c")
    ratings_json = json.dumps(ratings, ensure_ascii=False).replace("<", "\\u003c")
    html = (
        HTML_TEMPLATE.replace("__TITLE__", title)
        .replace("__GRID_CLS__", "one" if args.mode == "h1" else "")
        .replace("__SHORTCUTS__", shortcuts)
        .replace("__MODE__", args.mode)
        .replace("__GATE__", args.gate)
        .replace("__ITEMS_JSON__", items_json)
        .replace("__RATINGS_JSON__", ratings_json)
    )

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *a):
            pass

        def do_GET(self):
            u = urlparse(self.path)
            if u.path == "/":
                data = html.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            if u.path.startswith("/api/viz/"):
                iid = unquote(u.path[len("/api/viz/"):])
                km = key_map.get(iid)
                if not km:
                    self.send_error(404)
                    return
                if iid not in mem_viz:
                    cache_key = hashlib.sha256(f"{args.gate}:{iid}:{km['path_a']}:{km.get('path_b','')}".encode()).hexdigest()[:16]
                    cp = VIZ_CACHE_DIR / f"{cache_key}.json"
                    if cp.exists():
                        mem_viz[iid] = cp.read_bytes()
                    else:
                        pa = Path(km["path_a"])
                        pb = Path(km["path_b"]) if km.get("path_b") else None
                        payload = json.dumps(compute_viz(pa, pb), separators=(",", ":")).encode("utf-8")
                        cp.write_bytes(payload)
                        mem_viz[iid] = payload
                data = mem_viz[iid]
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            if u.path.startswith("/files/"):
                rel = unquote(u.path[len("/files/"):]).lstrip("/")
                target = (FLOW_DIR / rel).resolve()
                if not str(target).startswith(str(FLOW_DIR.resolve())) or not target.is_file():
                    self.send_error(404)
                    return
                ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
                data = target.read_bytes()
                total = len(data)
                rng = self.headers.get("Range")
                if rng and rng.startswith("bytes="):
                    try:
                        spec = rng[6:].split(",")[0].strip()
                        s_str, e_str = spec.split("-", 1)
                        start = int(s_str) if s_str else 0
                        end = int(e_str) if e_str else total - 1
                        end = min(end, total - 1)
                        if 0 <= start <= end < total:
                            chunk = data[start : end + 1]
                            self.send_response(206)
                            self.send_header("Content-Type", ctype)
                            self.send_header("Accept-Ranges", "bytes")
                            self.send_header("Content-Range", f"bytes {start}-{end}/{total}")
                            self.send_header("Content-Length", str(len(chunk)))
                            self.end_headers()
                            self.wfile.write(chunk)
                            return
                    except Exception:
                        pass
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Length", str(total))
                self.end_headers()
                self.wfile.write(data)
                return
            self.send_error(404)

        def do_POST(self):
            if self.path != "/api/rate":
                self.send_error(404)
                return
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            if body.get("gate") != args.gate:
                self.send_error(409, "Gate mismatch - please refresh")
                return
            ratings[body["item_id"]] = {"choice": body.get("choice"), "note": body.get("note", "")}
            out_path.write_text(json.dumps(ratings, ensure_ascii=False, indent=2), encoding="utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"ok":true}')

    print(f"[HITL] {args.gate} serving {len(items)} items at http://127.0.0.1:{args.port}/ (save -> {out_path})", flush=True)
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()


if __name__ == "__main__":
    main()
