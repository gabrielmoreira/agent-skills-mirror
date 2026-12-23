#!/usr/bin/env python3
"""Portable local TTS CLI + interactive TUI powered by Ming-3.0-tts-tiny on MLX.

Features:
- Arbitrary-length multilingual synthesis (zh/ja/en/ko/de/fr/es) with auto-detection,
  clause-aware chunking, tag protection ([Sigh], [Laughter], etc.), dynamic max_tokens,
  and per-chunk retry on truncation or runaway tails.
- Two-step cached Chinese self-anchor for JP->ZH cross-lingual cloning (--zh-anchor)
  plus isolated leading-click stripping.
- Expressive controls: extra style prompt (--prompt), discrete emotion/speed/pitch/volume,
  automatic multi-attribute JSON bypass when 2+ controls are combined, and continuous
  ffmpeg atempo scaling (--speed-factor).
- Seamless multi-chunk stitching with spectral-matched room-tone and +/-4 dB RMS alignment,
  lossless -1.0 dBFS peak cap, and optional 6-10 kHz narrowband resonance suppression (--deess).
- Interactive TUI mode (--tui, or run without text in a TTY): select and preview reference
  audio, toggle parameters, enter CJK-IME-friendly text & prompts, and keep the model loaded
  across generations.
"""
from __future__ import annotations

import argparse
import contextlib
import datetime as dt
import fcntl
import gc
import hashlib
import json
import math
import os
import random
import re
import select
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterator

import numpy as np

# --- Customizable defaults (patched by package_bundle.py) ---
PROGRAM_NAME = "voicesay"
DEFAULT_REF_ID = ""
DEFAULT_QUANT = "bf16"
DEFAULT_DEESS = False
DEFAULT_ZH_ANCHOR = "always"
DEFAULT_CFG = 2.0
DEFAULT_STEPS = 16
DEFAULT_TEMP = 0.3
DEFAULT_SIGMA = 0.25
# ------------------------------------------------------------

SR = 44100
BUNDLE_DIR = Path(__file__).resolve().parent
LOCAL_MODEL_DIRS = (
    BUNDLE_DIR / "models",
    Path.home() / "models" / "base",
)
CACHE_DIR = Path(os.environ.get("VOICESAY_CACHE_DIR", str(Path.home() / ".cache" / PROGRAM_NAME))).expanduser()
LOCK_PATH = Path(os.environ.get("VOICESAY_LOCK_PATH", str(CACHE_DIR / "gpu.lock"))).expanduser()
DEFAULT_OUT_DIR = Path(os.environ.get("VOICESAY_OUT_DIR", str(BUNDLE_DIR / "outputs"))).expanduser()
REF_CATALOG_PATH = Path(
    os.environ.get("VOICESAY_REF_CATALOG", str(BUNDLE_DIR / "refs" / "ref_catalog.json"))
).expanduser()

DEFAULT_ZH_ANCHOR_TEXT = "嗯，今天的风好舒服呀，我想再多歇一会儿。"
SUPPORTED_LANGS = ("auto", "zh", "ja", "en", "ko", "de", "fr", "es")
QUANT_MODELS = {
    "bf16": "Ming-3.0-tts-tiny-bf16",
    "8bit": "Ming-3.0-tts-tiny-8bit",
    "4bit": "Ming-3.0-tts-tiny-4bit",
}
HF_QUANT_REPOS = {
    "bf16": "mlx-community/Ming-3.0-tts-tiny-bf16",
    "8bit": "mlx-community/Ming-3.0-tts-tiny-8bit",
    "4bit": "mlx-community/Ming-3.0-tts-tiny-4bit",
}
EMOTION_CHOICES = ("中性", "高兴", "悲伤", "愤怒", "恐惧", "厌恶", "惊讶")
SPEED_CHOICES = ("慢速", "中速", "快速")
PITCH_CHOICES = ("低", "中", "高")
VOLUME_CHOICES = ("低", "中", "高")

TAG_RE = re.compile(r"\[[A-Za-z][A-Za-z-]*\]")
PEAK_CAP_AMP = 10.0 ** (-1.0 / 20.0)  # -1.0 dBFS


@dataclass
class ChunkSpec:
    text: str
    lang: str
    pause_after_ms: int


@dataclass
class RefEntry:
    ref_id: str
    wav_path: Path
    transcript: str
    duration_s: float = 0.0
    snr_db: float = 0.0
    is_japanese: bool = True


@dataclass
class SynthConfig:
    ref_id: str = ""
    ref_text: str | None = None
    use_spk_emb: bool = True
    lang: str = "auto"
    quant: str = DEFAULT_QUANT
    model: str | None = None
    zh_anchor: str = DEFAULT_ZH_ANCHOR
    rebuild_anchor: bool = False
    deess: bool = DEFAULT_DEESS
    deess_thresh: float = 16.0
    deess_max_cut: float = 14.0
    peak_cap: bool = True
    retry: bool = True
    max_chars: int = 38
    min_chars: int = 12
    cfg: float = DEFAULT_CFG
    steps: int = DEFAULT_STEPS
    temp: float = DEFAULT_TEMP
    sigma: float = DEFAULT_SIGMA
    seed: int = 42
    prompt: str | None = None
    emotion: str | None = None
    speed: str | None = None
    pitch: str | None = None
    volume: str | None = None
    speed_factor: float = 1.0


def log(msg: str, quiet: bool = False) -> None:
    if not quiet:
        print(msg, file=sys.stderr, flush=True)


def detect_lang(text: str) -> str:
    clean = TAG_RE.sub("", text)
    if re.search(r"[\u3040-\u309f\u30a0-\u30ff]", clean):
        return "ja"
    if re.search(r"[\uac00-\ud7af]", clean):
        return "ko"
    if re.search(r"[\u4e00-\u9fff]", clean):
        return "zh"
    return "en"


def is_cjk(lang: str) -> bool:
    return lang in ("zh", "ja", "ko")


def strip_tags(text: str) -> str:
    return TAG_RE.sub("", text)


def load_ref_catalog() -> dict[str, RefEntry]:
    out: dict[str, RefEntry] = {}
    if not REF_CATALOG_PATH.is_file():
        return out
    data = json.loads(REF_CATALOG_PATH.read_text(encoding="utf-8"))
    raw_refs = data.get("refs") or data.get("clips") or data.get("candidates") or []
    items = (
        [dict(v, ref_id=k) for k, v in raw_refs.items()]
        if isinstance(raw_refs, dict)
        else raw_refs
    )
    for it in items:
        rid = str(it.get("ref_id") or it.get("id") or "").strip()
        if not rid:
            continue
        raw_wav = it.get("file") or it.get("wav_path") or it.get("path") or f"{rid}.wav"
        wp = Path(raw_wav)
        if not wp.is_absolute():
            wp = REF_CATALOG_PATH.parent / wp.name
        transcript = str(it.get("transcript_ja") or it.get("transcript") or it.get("text") or "").strip()
        ac = it.get("acoustics") or {}
        out[rid] = RefEntry(
            ref_id=rid,
            wav_path=wp.resolve(),
            transcript=transcript,
            duration_s=float(it.get("duration_s") or ac.get("duration_s") or 0.0),
            snr_db=float(it.get("estimated_snr_db") or ac.get("estimated_snr_db") or it.get("snr_db") or 0.0),
            is_japanese=(detect_lang(transcript) == "ja") if transcript else False,
        )
    return out


def pick_default_ref_id(catalog: dict[str, RefEntry]) -> str:
    if DEFAULT_REF_ID and DEFAULT_REF_ID in catalog:
        return DEFAULT_REF_ID
    if REF_CATALOG_PATH.is_file():
        data = json.loads(REF_CATALOG_PATH.read_text(encoding="utf-8"))
        cand = (
            data.get("default_ref_id")
            or (data.get("recommendations") or {}).get("default_baseline_ref")
            or data.get("default_baseline_ref")
        )
        if cand and cand in catalog:
            return str(cand)
    return next(iter(catalog.keys()), "")


def resolve_ref(ref_arg: str, ref_text_arg: str | None) -> RefEntry | None:
    if not ref_arg:
        return None
    catalog = load_ref_catalog()
    if ref_arg in catalog:
        entry = catalog[ref_arg]
        if ref_text_arg is not None:
            entry = RefEntry(
                ref_id=entry.ref_id,
                wav_path=entry.wav_path,
                transcript=ref_text_arg.strip(),
                duration_s=entry.duration_s,
                snr_db=entry.snr_db,
                is_japanese=detect_lang(ref_text_arg) == "ja",
            )
        return entry
    wp = Path(ref_arg).expanduser().resolve()
    if wp.is_file():
        txt = (ref_text_arg or "").strip()
        return RefEntry(
            ref_id=wp.stem,
            wav_path=wp,
            transcript=txt,
            is_japanese=detect_lang(txt) == "ja" if txt else False,
        )
    avail = ", ".join(sorted(catalog.keys())) or "(无)"
    raise SystemExit(f"找不到参考音频：{ref_arg}\n可用预设 ID：{avail}")


def resolve_model_path(quant: str, model_override: str | None) -> tuple[str, str]:
    spec = model_override or os.environ.get("VOICESAY_MODEL")
    if spec:
        p = Path(spec).expanduser()
        if p.is_dir():
            return p.name, str(p.resolve())
        for root in LOCAL_MODEL_DIRS:
            cand = root / spec
            if cand.is_dir():
                return cand.name, str(cand.resolve())
        if "/" in spec:
            return spec.split("/")[-1], spec
        raise SystemExit(f"找不到模型目录：{spec}")
    name = QUANT_MODELS[quant]
    for root in LOCAL_MODEL_DIRS:
        cand = root / name
        if cand.is_dir():
            return name, str(cand.resolve())
    return name, HF_QUANT_REPOS[quant]


def select_control_mode(cfg: SynthConfig) -> str:
    """Return routing mode: clone | emotion | basic | freeform | multi_attr."""
    has_prompt = bool(cfg.prompt and cfg.prompt.strip())
    has_emotion = bool(cfg.emotion)
    has_basic = any(bool(x) for x in (cfg.speed, cfg.pitch, cfg.volume))
    active = int(has_prompt) + int(has_emotion) + int(has_basic)
    if active == 0:
        return "clone"
    if active >= 2:
        return "multi_attr"
    if has_emotion:
        return "emotion"
    if has_basic:
        return "basic"
    return "freeform"


def _gap_ms_for_ending(text: str, is_para_end: bool) -> int:
    if is_para_end:
        return 360
    s = strip_tags(text).strip()
    last = s[-1] if s else "。"
    if last in "，、：,:":
        return 80
    if last in "！？!?":
        return 250
    if last in "…~～ー":
        return 180
    return 200


def _split_cjk_paragraph(para: str, min_chars: int, max_chars: int) -> list[str]:
    tags: list[str] = []

    def _stash(m: re.Match[str]) -> str:
        tags.append(m.group(0))
        return f"\x00{len(tags) - 1}\x00"

    protected = TAG_RE.sub(_stash, re.sub(r"\s+", "", para))
    ph_re = re.compile(r"\x00\d+\x00")

    def vis_len(s: str) -> int:
        return len(ph_re.sub("", s))

    pieces: list[str] = []
    for sent in [p for p in re.split(r"(?<=[。！？!?；;])", protected) if p]:
        if vis_len(sent) <= max_chars:
            pieces.append(sent)
            continue
        clauses = [p for p in re.split(r"(?<=[，、：,:])", sent) if p]
        buf = ""
        for cl in clauses:
            if vis_len(cl) > max_chars:
                if buf:
                    pieces.append(buf)
                    buf = ""
                cur = ""
                for tk in re.findall(r"\x00\d+\x00|.", cl):
                    add_len = 0 if tk.startswith("\x00") else 1
                    if cur and vis_len(cur) + add_len > max_chars:
                        pieces.append(cur)
                        cur = tk
                    else:
                        cur += tk
                buf = cur
            elif not buf or vis_len(buf) + vis_len(cl) <= max_chars:
                buf += cl
            else:
                pieces.append(buf)
                buf = cl
        if buf:
            pieces.append(buf)

    chunks: list[str] = []
    buf = ""
    for part in pieces:
        if not buf or vis_len(buf) + vis_len(part) <= max_chars:
            buf += part
        else:
            chunks.append(buf)
            buf = part
    if buf:
        if chunks and vis_len(buf) < min_chars:
            chunks[-1] += buf
        else:
            chunks.append(buf)

    return [
        re.sub(r"\x00(\d+)\x00", lambda m: tags[int(m.group(1))], c).strip()
        for c in chunks
        if c.strip()
    ]


def _split_latin_paragraph(para: str, max_chars: int) -> list[str]:
    clean = re.sub(r"\s+", " ", para).strip()
    if not clean:
        return []
    limit = max(60, max_chars * 4)
    if len(clean) <= limit:
        return [clean]
    pieces: list[str] = []
    for s in [p.strip() for p in re.split(r"(?<=[.!?;])\s+", clean) if p.strip()]:
        if len(s) <= limit:
            pieces.append(s)
            continue
        buf = ""
        for cl in [p.strip() for p in re.split(r"(?<=[,:])\s+", s) if p.strip()]:
            if not buf:
                buf = cl
            elif len(buf) + 1 + len(cl) <= limit:
                buf += " " + cl
            else:
                pieces.append(buf)
                buf = cl
        if buf:
            pieces.append(buf)
    chunks: list[str] = []
    buf = ""
    for p in pieces:
        if not buf:
            buf = p
        elif len(buf) + 1 + len(p) <= limit:
            buf += " " + p
        else:
            chunks.append(buf)
            buf = p
    if buf:
        if chunks and len(buf) < 25:
            chunks[-1] += " " + buf
        else:
            chunks.append(buf)
    return chunks


def split_text_to_chunks(text: str, lang_arg: str, min_chars: int, max_chars: int) -> list[ChunkSpec]:
    raw_paras = re.split(r"\n\s*\n+", text.strip())
    result: list[ChunkSpec] = []
    for pi, raw_p in enumerate(raw_paras):
        p = raw_p.strip()
        if not p:
            continue
        p_lang = detect_lang(p) if lang_arg == "auto" else lang_arg
        if is_cjk(p_lang):
            parts = _split_cjk_paragraph(re.sub(r"\s*\n+\s*", "，", p), min_chars, max_chars)
        else:
            parts = _split_latin_paragraph(re.sub(r"\s*\n+\s*", " ", p), max_chars)
        for ci, part in enumerate(parts):
            c_lang = detect_lang(part) if lang_arg == "auto" else lang_arg
            is_end = (ci == len(parts) - 1) and (pi < len(raw_paras) - 1)
            result.append(ChunkSpec(text=part, lang=c_lang, pause_after_ms=_gap_ms_for_ending(part, is_end)))
    return result


def dynamic_max_tokens(text: str, lang: str) -> int:
    clean = strip_tags(text)
    if is_cjk(lang):
        n_chars = len(re.sub(r"[\s，。！？、；：,.!?;:…「」『』（）()]", "", clean))
        return max(140, min(320, int(n_chars / 2.2 * 12.5) + 40))
    n_words = max(1, len(re.findall(r"[A-Za-z0-9']+", clean)))
    return max(140, min(320, int(n_words / 1.8 * 12.5) + 40))


def measure_activity(arr: np.ndarray, sr: int = SR, thresh_db: float = -48.0) -> tuple[float, float, float]:
    raw_s = len(arr) / float(sr)
    win = max(1, int(sr * 0.02))
    n = (len(arr) // win) * win
    if n == 0:
        return 0.0, 0.0, raw_s
    rms = np.sqrt(np.mean(arr[:n].reshape(-1, win) ** 2, axis=1) + 1e-12)
    act = np.where(20.0 * np.log10(rms) > thresh_db)[0]
    if len(act) == 0:
        return 0.0, 0.0, raw_s
    s_s, e_s = int(act[0]) * win / float(sr), (int(act[-1]) + 1) * win / float(sr)
    return s_s, max(0.0, e_s - s_s), max(0.0, raw_s - e_s)


def active_rms_db(arr: np.ndarray, sr: int = SR, thresh_db: float = -48.0) -> float:
    win = max(1, int(sr * 0.02))
    n = (len(arr) // win) * win
    if n == 0:
        return -60.0
    rms = np.sqrt(np.mean(arr[:n].reshape(-1, win) ** 2, axis=1) + 1e-12)
    sel = rms[20.0 * np.log10(rms) > thresh_db]
    return float(20.0 * math.log10(max(float(np.median(sel)), 1e-9))) if sel.size else -60.0


def trim_edges(
    arr: np.ndarray,
    sr: int = SR,
    lead_db: float = -55.0,
    tail_db: float = -48.0,
    lead_pad: float = 0.08,
    tail_pad: float = 0.08,
    fade_s: float = 0.025,
) -> np.ndarray:
    x = np.asarray(arr, dtype=np.float32).reshape(-1)
    win = max(1, int(sr * 0.02))
    n = (len(x) // win) * win
    if n == 0:
        return x.copy()
    db = 20.0 * np.log10(np.sqrt(np.mean(x[:n].reshape(-1, win) ** 2, axis=1) + 1e-12))
    lead_act, tail_act = np.where(db > lead_db)[0], np.where(db > tail_db)[0]
    if len(tail_act) == 0:
        return x[: int(0.1 * sr)].copy()
    s_idx = int(lead_act[0]) if len(lead_act) else int(tail_act[0])
    s0 = max(0, int((s_idx * win / sr - lead_pad) * sr))
    s1 = min(len(x), int(((int(tail_act[-1]) + 1) * win / sr + tail_pad) * sr))
    out = x[s0:s1].copy()
    fn = min(len(out) // 4, int(fade_s * sr))
    if fn > 4:
        ramp = 0.5 * (1.0 - np.cos(np.linspace(0.0, math.pi, fn, dtype=np.float32)))
        out[:fn] *= ramp
        out[-fn:] *= ramp[::-1]
    return out


def strip_isolated_leading_click(arr: np.ndarray, sr: int = SR) -> np.ndarray:
    x = np.asarray(arr, dtype=np.float32).reshape(-1)
    win = max(1, int(sr * 0.02))
    n = (len(x) // win) * win
    if n < win * 15:
        return x
    act = (20.0 * np.log10(np.sqrt(np.mean(x[:n].reshape(-1, win) ** 2, axis=1) + 1e-12))) > -46.0
    runs: list[tuple[int, int]] = []
    i = 0
    while i < min(len(act), 50):
        if act[i]:
            j = i
            while j < len(act) and act[j]:
                j += 1
            runs.append((i, j))
            i = j
        else:
            i += 1
    if len(runs) >= 2 and (runs[0][1] - runs[0][0]) <= 4 and (runs[1][0] - runs[0][1]) >= 6:
        return x[max(0, (runs[1][0] - 2) * win) :].copy()
    return x


def suppress_metallic_resonances(
    arr: np.ndarray,
    sr: int = SR,
    f_lo: float = 6000.0,
    f_hi: float = 10000.0,
    feather_hz: float = 500.0,
    thresh_db: float = 16.0,
    ratio: float = 4.0,
    max_cut_db: float = 14.0,
    time_smooth: float = 0.35,
    n_fft: int = 2048,
    hop: int = 512,
) -> np.ndarray:
    x = np.asarray(arr, dtype=np.float32).reshape(-1)
    n_orig = len(x)
    if n_orig < n_fft:
        return x.copy()
    win = 0.5 * (1.0 - np.cos(2.0 * math.pi * np.arange(n_fft, dtype=np.float64) / float(n_fft)))
    pad = n_fft // 2
    x_pad = np.pad(x.astype(np.float64), (pad, pad), mode="reflect" if n_orig > n_fft else "constant")
    n_frames = 1 + int(math.ceil(max(0, len(x_pad) - n_fft) / float(hop)))
    total_len = (n_frames - 1) * hop + n_fft
    if total_len > len(x_pad):
        x_pad = np.pad(x_pad, (0, total_len - len(x_pad)), mode="constant")
    freqs = np.fft.rfftfreq(n_fft, d=1.0 / float(sr))
    mask = np.zeros_like(freqs, dtype=np.float64)
    core = (freqs >= f_lo) & (freqs <= f_hi)
    mask[core] = 1.0
    if feather_hz > 0.0:
        lo = (freqs >= f_lo - feather_hz) & (freqs < f_lo)
        hi = (freqs > f_hi) & (freqs <= f_hi + feather_hz)
        mask[lo] = 0.5 * (1.0 - np.cos(math.pi * (freqs[lo] - (f_lo - feather_hz)) / feather_hz))
        mask[hi] = 0.5 * (1.0 + np.cos(math.pi * (freqs[hi] - f_hi) / feather_hz))
    has_core = bool(np.any(core))
    g_state = np.ones(len(freqs), dtype=np.float64)
    ones = np.ones(len(freqs), dtype=np.float64)
    out_buf = np.zeros(total_len, dtype=np.float64)
    ola_norm = np.zeros(total_len, dtype=np.float64)
    win_sq = win * win
    slope = 1.0 - 1.0 / max(float(ratio), 1.0 + 1e-9)
    for fi in range(n_frames):
        s0 = fi * hop
        frame = x_pad[s0 : s0 + n_fft]
        spec = np.fft.rfft(frame * win)
        if has_core and math.sqrt(float(np.mean(frame * frame)) + 1e-18) >= 0.006:
            mag = np.abs(spec)
            med = float(np.median(mag[core])) + 1e-12
            rel_db = 20.0 * np.log10((mag + 1e-12) / med)
            cut_db = np.minimum(max_cut_db, np.maximum(0.0, rel_db - thresh_db) * slope) * mask
            gain = np.power(10.0, -cut_db / 20.0)
            gp = np.pad(gain, (1, 1), mode="edge")
            gain = 0.25 * gp[:-2] + 0.5 * gp[1:-1] + 0.25 * gp[2:]
        else:
            gain = ones
        g_state = time_smooth * g_state + (1.0 - time_smooth) * gain
        out_buf[s0 : s0 + n_fft] += np.fft.irfft(spec * g_state, n=n_fft) * win
        ola_norm[s0 : s0 + n_fft] += win_sq
    return (out_buf / np.maximum(ola_norm, 1e-6))[pad : pad + n_orig].astype(np.float32)


def synthesize_matched_roomtone(source_audio: np.ndarray, total_samples: int, sr: int = SR) -> np.ndarray:
    rng = np.random.default_rng(1234)
    n_fft, hop = 2048, 512
    if len(source_audio) < n_fft * 2 or total_samples <= 0:
        return rng.standard_normal(max(0, total_samples)).astype(np.float32) * (10.0 ** (-62.0 / 20.0))
    win = np.hanning(n_fft).astype(np.float32)
    frames, energies = [], []
    for st in range(0, len(source_audio) - n_fft, hop):
        fr = source_audio[st : st + n_fft]
        e = float(np.sqrt(np.mean(fr * fr) + 1e-12))
        if e > 1e-5:
            frames.append(fr)
            energies.append(e)
    if not frames:
        return rng.standard_normal(total_samples).astype(np.float32) * (10.0 ** (-62.0 / 20.0))
    order = np.argsort(energies)
    k = max(3, int(len(order) * 0.08))
    quiet = [frames[i] for i in order[:k]]
    mag = np.mean([np.abs(np.fft.rfft(q * win)) for q in quiet], axis=0)
    target_db = float(np.clip(20.0 * math.log10(max(float(np.median([energies[i] for i in order[:k]])), 1e-9)), -66.0, -49.0))
    target_amp = 10.0 ** (target_db / 20.0)
    tile_n = sr * 2
    tile = np.zeros(tile_n + n_fft, dtype=np.float32)
    ola = np.zeros(tile_n + n_fft, dtype=np.float32)
    for st in range(0, tile_n, hop):
        phase = np.exp(1j * rng.uniform(0.0, 2.0 * math.pi, size=len(mag)))
        tile[st : st + n_fft] += np.fft.irfft(mag * phase, n=n_fft).astype(np.float32) * win
        ola[st : st + n_fft] += win * win
    core = tile[n_fft // 2 : n_fft // 2 + tile_n] / np.maximum(ola[n_fft // 2 : n_fft // 2 + tile_n], 1e-6)
    core *= target_amp / max(float(np.sqrt(np.mean(core * core) + 1e-12)), 1e-9)
    reps = int(math.ceil(total_samples / float(tile_n))) + 1
    bed = np.tile(core, reps)[:total_samples].copy()
    xf = int(0.05 * sr)
    ramp = 0.5 * (1.0 - np.cos(np.linspace(0.0, math.pi, xf, dtype=np.float32)))
    for r in range(1, reps):
        pos = r * tile_n
        if pos + xf < total_samples and pos - xf >= 0:
            bed[pos - xf : pos] = bed[pos - xf : pos] * ramp[::-1] + core[:xf] * ramp
    return bed


def stitch_chunks(segments: list[np.ndarray], gaps_ms: list[int], room_source: np.ndarray | None, sr: int = SR) -> np.ndarray:
    if not segments:
        return np.zeros(0, dtype=np.float32)
    if len(segments) == 1:
        return segments[0].copy()
    dbs = [active_rms_db(c, sr=sr) for c in segments]
    med_db = float(np.median(dbs))
    aligned: list[np.ndarray] = []
    for c, db in zip(segments, dbs):
        scaled = (c * (10.0 ** (float(np.clip(med_db - db, -4.0, 4.0)) / 20.0))).astype(np.float32)
        pk = float(np.max(np.abs(scaled))) if scaled.size else 0.0
        if pk > 0.92:
            scaled *= 0.92 / pk
        aligned.append(scaled)
    gaps = [int(sr * g / 1000.0) for g in gaps_ms[: len(aligned) - 1]]
    total_n = sum(len(c) for c in aligned) + sum(gaps)
    bed = synthesize_matched_roomtone(room_source if room_source is not None else np.zeros(0, dtype=np.float32), total_n, sr=sr)
    cursor = 0
    for i, seg in enumerate(aligned):
        bed[cursor : cursor + len(seg)] += seg
        cursor += len(seg) + (gaps[i] if i < len(gaps) else 0)
    return bed.astype(np.float32)


def apply_peak_cap(arr: np.ndarray, amp_limit: float = PEAK_CAP_AMP) -> np.ndarray:
    pk = float(np.max(np.abs(arr))) if arr.size else 0.0
    return (arr * (amp_limit / pk)).astype(np.float32) if pk > amp_limit else arr


def apply_atempo(arr: np.ndarray, sr: int, factor: float) -> np.ndarray:
    if abs(factor - 1.0) < 0.01:
        return arr
    if not shutil.which("ffmpeg"):
        raise RuntimeError("使用 --speed-factor 连续变速需要安装 ffmpeg。")
    import soundfile as sf

    factor = float(np.clip(factor, 0.5, 2.0))
    with tempfile.TemporaryDirectory() as td:
        inp = Path(td) / "in.wav"
        outp = Path(td) / "out.wav"
        sf.write(str(inp), arr, sr, subtype="PCM_16")
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(inp), "-filter:a", f"atempo={factor:.4f}", str(outp)],
            check=True,
        )
        res, _ = sf.read(str(outp), dtype="float32")
    return res.reshape(-1) if res.ndim > 1 else res


@contextlib.contextmanager
def gpu_lock(quiet: bool = False) -> Iterator[None]:
    LOCK_PATH.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(str(LOCK_PATH), os.O_CREAT | os.O_RDWR, 0o644)
    try:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            log("等待其他 MLX 任务释放 GPU 锁...", quiet)
            fcntl.flock(fd, fcntl.LOCK_EX)
        yield
    finally:
        try:
            fcntl.flock(fd, fcntl.LOCK_UN)
        finally:
            os.close(fd)


class ModelSession:
    """Holds one loaded MLX model + cached CAMPPlus speaker embeddings across calls."""

    def __init__(self) -> None:
        self.model: Any = None
        self.model_key: str = ""
        self.model_name: str = ""
        self.spk_enc: Any = None
        self.spk_cache: dict[str, Any] = {}

    def ensure_loaded(self, quant: str, model_override: str | None, quiet: bool) -> Any:
        name, spec = resolve_model_path(quant, model_override)
        if self.model is not None and self.model_key == spec:
            return self.model
        self.unload()
        from mlx_audio.tts.utils import load_model

        t0 = time.perf_counter()
        log(f"正在加载模型：{name} ...", quiet)
        self.model = load_model(spec)
        self.model_key = spec
        self.model_name = name
        log(f"模型加载完成（{time.perf_counter() - t0:.1f}s）。", quiet)
        return self.model

    def get_spk_emb(self, wav_path: Path) -> Any:
        key = f"{wav_path.resolve()}:{wav_path.stat().st_mtime_ns}"
        if key in self.spk_cache:
            return self.spk_cache[key]
        if self.spk_enc is None:
            from mlx_audio.tts.models.lingv3_tts.speaker import SPEAKER_SUBPATH, SpeakerEncoder

            self.spk_enc = SpeakerEncoder(Path(self.model.config.model_path) / SPEAKER_SUBPATH)
        emb = self.spk_enc(str(wav_path), SR)
        self.spk_cache[key] = emb
        return emb

    def unload(self) -> None:
        if self.model is not None:
            del self.model
            self.model = None
        if self.spk_enc is not None:
            del self.spk_enc
            self.spk_enc = None
        self.spk_cache.clear()
        self.model_key = ""
        self.model_name = ""
        gc.collect()
        try:
            import mlx.core as mx

            mx.clear_cache()
        except Exception:
            pass


def _generate_multi_attr_json(
    model: Any,
    text: str,
    spk_emb: Any | None,
    assistant_json: dict[str, Any],
    *,
    cfg_scale: float,
    ddpm_steps: int,
    temperature: float,
    sigma: float,
    max_tokens: int,
    seed: int,
) -> tuple[np.ndarray, int]:
    """Bypass mlx-audio single-task mutex to combine prompt/emotion/speed/pitch/volume."""
    import mlx.core as mx

    mx.random.seed(int(seed))
    enc = lambda s: model.tokenizer.encode(s, add_special_tokens=False)
    tcfg = model.config.tts_config
    if spk_emb is not None:
        ids = enc("<role>HUMAN</role>Please generate speech based on the following description.\n  speaker_1:")
        ids.append(tcfg["speaker_start_token_id"])
        spk_pos = len(ids)
        ids += [tcfg["audio_patch_token_id"], tcfg["speaker_end_token_id"]]
        ids += enc("\n Text input:\n") + enc(text) + enc("<role>ASSISTANT</role>")
    else:
        spk_pos = -1
        ids = enc("<role>HUMAN</role>Please generate speech based on the following description.\n Text input:\n")
        ids += enc(text) + enc("<role>ASSISTANT</role>")
    ids += enc(json.dumps(assistant_json, ensure_ascii=False)) + [model.tokenizer.eos_token_id, tcfg["audio_start_token_id"]]

    embeds = model.model.model.word_embeddings(mx.array([ids], dtype=mx.int32))
    if spk_emb is not None and spk_pos >= 0:
        embeds[0, spk_pos] = model._speaker_embeddings([], spk_emb)[0].astype(embeds.dtype)

    cache = model.model.make_cache()
    history = mx.zeros((1, model.history_size, model.latent_dim), mx.float32)
    latents = []
    minimum = int(tcfg.get("minimum_decode_steps", 13))
    threshold = float(tcfg.get("stop_threshold", 0.5))
    for _ in range(max_tokens):
        hidden = model.model.model(inputs_embeds=embeds, cache=cache)[:, -1:]
        sampled = model.flowloss.sample(
            hidden,
            history,
            cfg=cfg_scale,
            patch_size=model.patch_size,
            sigma=sigma,
            temperature=temperature,
            steps=ddpm_steps,
        )
        latents.append(sampled)
        if len(latents) >= minimum and bool(mx.softmax(model.stop_head(hidden).astype(mx.float32), axis=-1)[0, 0, 1] > threshold):
            break
        embeds = model.linear_proj_audio(sampled.astype(hidden.dtype))
        history = mx.concatenate([history[:, model.patch_size :], sampled], axis=1)
        mx.eval(embeds, history, [s.state for s in cache])

    speech, _, _ = model.audio.decode(
        mx.concatenate(latents, axis=1).astype(model.audio.decoder.fc1.weight.dtype),
        use_cache=False,
        last_chunk=True,
    )
    mx.eval(speech)
    sr = int(getattr(model, "sample_rate", SR))
    return np.array(speech[0].astype(mx.float32), dtype=np.float32).reshape(-1), sr


def _generate_chunk_once(
    session: ModelSession,
    text: str,
    lang: str,
    ref_wav: Path | None,
    ref_text: str,
    cfg: SynthConfig,
    mode: str,
    max_tokens: int,
    seed: int,
) -> tuple[np.ndarray, int]:
    import mlx.core as mx

    model = session.model
    mx.random.seed(int(seed))
    common: dict[str, Any] = {
        "cfg_scale": cfg.cfg,
        "ddpm_steps": cfg.steps,
        "temperature": cfg.temp,
        "sigma": cfg.sigma,
        "max_tokens": max_tokens,
        "seed": int(seed),
    }

    if mode == "clone":
        if ref_wav is None or not ref_text:
            raise RuntimeError("克隆模式需要提供参考音频与对应文本（或加 --prompt 与 --no-spk-emb）。")
        task = "seed" if lang in ("zh", "en") else "multilingual"
        res = next(model.generate(text, task=task, lang_code=lang, ref_audio=str(ref_wav), ref_text=ref_text, **common))
        return np.asarray(res.audio, dtype=np.float32).reshape(-1), int(getattr(res, "sample_rate", None) or SR)

    spk_emb = session.get_spk_emb(ref_wav) if (cfg.use_spk_emb and ref_wav is not None) else None

    if mode == "emotion":
        kw = {**common, "task": "emotion", "emotion": cfg.emotion}
        if spk_emb is not None:
            kw["spk_emb"] = spk_emb
        res = next(model.generate(text, **kw))
        return np.asarray(res.audio, dtype=np.float32).reshape(-1), int(getattr(res, "sample_rate", None) or SR)

    if mode == "basic":
        kw = {**common, "task": "basic"}
        if cfg.speed:
            kw["speed"] = cfg.speed
        if cfg.pitch:
            kw["pitch"] = cfg.pitch
        if cfg.volume:
            kw["volume"] = cfg.volume
        if spk_emb is not None:
            kw["spk_emb"] = spk_emb
        res = next(model.generate(text, **kw))
        return np.asarray(res.audio, dtype=np.float32).reshape(-1), int(getattr(res, "sample_rate", None) or SR)

    if mode == "freeform":
        kw = {**common, "task": "freeform", "instruct": (cfg.prompt or "").strip()}
        if spk_emb is not None:
            kw["spk_emb"] = spk_emb
        res = next(model.generate(text, **kw))
        return np.asarray(res.audio, dtype=np.float32).reshape(-1), int(getattr(res, "sample_rate", None) or SR)

    assistant_json = {
        "audio_sequence": [{
            "序号": 1,
            "说话人": "speaker_1",
            "方言": None,
            "情感": cfg.emotion,
            "风格": (cfg.prompt or "").strip() or None,
            "语速": cfg.speed,
            "基频": cfg.pitch,
            "音量": cfg.volume,
            "BGM": {"Genre": None, "Mood": None, "Instrument": None, "Theme": None, "ENV": None, "SNR": None},
            "IP": None,
        }]
    }
    return _generate_multi_attr_json(
        model,
        text,
        spk_emb,
        assistant_json,
        cfg_scale=cfg.cfg,
        ddpm_steps=cfg.steps,
        temperature=cfg.temp,
        sigma=cfg.sigma,
        max_tokens=max_tokens,
        seed=seed,
    )


def _generate_with_retry(
    session: ModelSession,
    text: str,
    lang: str,
    ref_wav: Path | None,
    ref_text: str,
    cfg: SynthConfig,
    mode: str,
    max_tokens: int,
    seed: int,
    retries: int,
) -> tuple[np.ndarray, int, bool]:
    vis_chars = len(re.sub(r"[\s，。！？、；：,.!?;:…]", "", strip_tags(text)))
    min_ok_s = 0.7 if vis_chars >= 5 else 0.25
    best: tuple[int, np.ndarray, int, bool] | None = None
    for attempt in range(max(1, retries)):
        arr, sr = _generate_chunk_once(session, text, lang, ref_wav, ref_text, cfg, mode, max_tokens, seed + attempt * 7)
        if arr.size == 0 or not bool(np.all(np.isfinite(arr))):
            continue
        dur_s = len(arr) / float(sr)
        _, act_s, tail_s = measure_activity(arr, sr=sr)
        hit_max = dur_s >= (max_tokens / 12.5 - 0.15)
        issues = (3 if act_s < min_ok_s else 0) + (2 if hit_max else 0) + (1 if tail_s > 4.0 else 0)
        if best is None or issues < best[0]:
            best = (issues, arr, sr, hit_max)
        if issues == 0:
            return arr, sr, hit_max
    if best is None:
        raise RuntimeError("模型未能生成有效音频。")
    return best[1], best[2], best[3]


def get_or_build_zh_anchor(session: ModelSession, base_ref: RefEntry, cfg: SynthConfig, seed: int, quiet: bool) -> tuple[Path, str]:
    import soundfile as sf

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    key_src = f"{session.model_name}|{base_ref.ref_id}|{base_ref.wav_path.stat().st_mtime_ns}|{DEFAULT_ZH_ANCHOR_TEXT}|{cfg.cfg:.2f}|{cfg.steps}|{cfg.temp:.2f}|{cfg.sigma:.2f}"
    wav_path = CACHE_DIR / f"zh_anchor_{base_ref.ref_id}_{hashlib.sha256(key_src.encode()).hexdigest()[:16]}.wav"
    if wav_path.is_file() and not cfg.rebuild_anchor:
        log(f"复用中文锚点参考：{wav_path.name}", quiet)
        return wav_path, DEFAULT_ZH_ANCHOR_TEXT
    log("正在生成中文过渡锚点参考（首次生成后将自动缓存）...", quiet)
    arr, sr, _ = _generate_with_retry(
        session,
        DEFAULT_ZH_ANCHOR_TEXT,
        "zh",
        base_ref.wav_path,
        base_ref.transcript,
        cfg,
        "clone",
        dynamic_max_tokens(DEFAULT_ZH_ANCHOR_TEXT, "zh"),
        seed + 1009,
        retries=4,
    )
    arr = apply_peak_cap(trim_edges(strip_isolated_leading_click(arr, sr=sr), sr=sr, lead_db=-52.0, lead_pad=0.06, tail_pad=0.06, fade_s=0.02))
    sf.write(str(wav_path), arr, sr, subtype="PCM_16")
    return wav_path, DEFAULT_ZH_ANCHOR_TEXT


def save_audio(arr: np.ndarray, sr: int, out_path: Path) -> None:
    import soundfile as sf

    out_path.parent.mkdir(parents=True, exist_ok=True)
    suf = out_path.suffix.lower()
    if suf in ("", ".wav"):
        sf.write(str(out_path), arr, sr, subtype="PCM_16")
        return
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tmp = Path(tf.name)
    try:
        sf.write(str(tmp), arr, sr, subtype="PCM_16")
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp)]
        if suf == ".mp3":
            cmd += ["-c:a", "libmp3lame", "-b:a", "192k"]
        elif suf in (".m4a", ".aac"):
            cmd += ["-c:a", "aac", "-b:a", "192k"]
        elif suf == ".flac":
            cmd += ["-c:a", "flac"]
        elif suf == ".ogg":
            cmd += ["-c:a", "libvorbis", "-q:a", "6"]
        cmd.append(str(out_path))
        subprocess.run(cmd, check=True)
    finally:
        tmp.unlink(missing_ok=True)


def spawn_player(audio_path: Path) -> subprocess.Popen[bytes] | None:
    if sys.platform == "darwin" and Path("/usr/bin/afplay").is_file():
        return subprocess.Popen(["/usr/bin/afplay", str(audio_path)])
    if shutil.which("ffplay"):
        return subprocess.Popen(["ffplay", "-nodisp", "-autoexit", "-loglevel", "error", str(audio_path)])
    return None


def play_blocking(audio_path: Path, quiet: bool) -> None:
    proc = spawn_player(audio_path)
    if proc is None:
        log(f"未找到系统播放器（afplay / ffplay），请手动打开：{audio_path}", quiet)
        return
    log(f"正在播放：{audio_path}", quiet)
    try:
        proc.wait()
    except KeyboardInterrupt:
        proc.terminate()
        try:
            proc.wait(timeout=1.0)
        except subprocess.TimeoutExpired:
            proc.kill()


def synthesize_text(
    session: ModelSession,
    text: str,
    cfg: SynthConfig,
    out_path: Path,
    *,
    quiet: bool = False,
    unload_after: bool = True,
) -> tuple[Path, float]:
    base_ref = resolve_ref(cfg.ref_id, cfg.ref_text) if cfg.use_spk_emb or cfg.ref_id else None
    mode = select_control_mode(cfg)
    if mode == "clone" and (base_ref is None or not base_ref.transcript):
        raise RuntimeError("当前未设置附加提示词/情感/语速，必须提供带文本的参考音频。")

    seed = random.randint(1, 2_000_000) if cfg.seed < 0 else int(cfg.seed)
    chunks = split_text_to_chunks(text, cfg.lang, cfg.min_chars, cfg.max_chars)
    if not chunks:
        raise RuntimeError("切分后没有可合成的文本。")

    zh_count = sum(1 for c in chunks if c.lang == "zh")
    use_zh_anchor = (
        mode == "clone"
        and base_ref is not None
        and base_ref.is_japanese
        and ((cfg.zh_anchor == "always" and zh_count >= 1) or (cfg.zh_anchor == "auto" and zh_count >= 2))
    )

    ref_label = base_ref.ref_id if (base_ref and cfg.use_spk_emb) else "无声纹"
    log(
        f"模式：{mode} | 精度：{cfg.quant} | 参考：{ref_label} | 分段：{len(chunks)} | "
        f"seed={seed} | deess={'开' if cfg.deess else '关'} | zh_anchor={'开' if use_zh_anchor else '关'}",
        quiet,
    )

    t_start = time.perf_counter()
    segments: list[np.ndarray] = []
    gaps_ms: list[int] = []
    sr = SR
    ref_audio: np.ndarray | None = None

    with gpu_lock(quiet):
        import soundfile as sf

        session.ensure_loaded(cfg.quant, cfg.model, quiet)
        zh_ref_wav = base_ref.wav_path if base_ref else None
        zh_ref_txt = base_ref.transcript if base_ref else ""
        if use_zh_anchor and base_ref is not None:
            zh_ref_wav, zh_ref_txt = get_or_build_zh_anchor(session, base_ref, cfg, seed, quiet)

        for idx, ch in enumerate(chunks):
            r_wav = zh_ref_wav if (ch.lang == "zh" and use_zh_anchor) else (base_ref.wav_path if base_ref else None)
            r_txt = zh_ref_txt if (ch.lang == "zh" and use_zh_anchor) else (base_ref.transcript if base_ref else "")
            t_c = time.perf_counter()
            arr, sr, hit_max = _generate_with_retry(
                session,
                ch.text,
                ch.lang,
                r_wav,
                r_txt,
                cfg,
                mode,
                dynamic_max_tokens(ch.text, ch.lang),
                seed + idx,
                retries=3 if cfg.retry else 1,
            )
            if ch.lang == "zh" and base_ref is not None and base_ref.is_japanese and mode == "clone":
                arr = strip_isolated_leading_click(arr, sr=sr)
            if cfg.deess:
                arr = suppress_metallic_resonances(arr, sr=sr, thresh_db=cfg.deess_thresh, max_cut_db=cfg.deess_max_cut)
            arr = trim_edges(arr, sr=sr)
            segments.append(arr)
            gaps_ms.append(ch.pause_after_ms)
            warn = " [接近上限]" if hit_max else ""
            log(f"  [{idx + 1}/{len(chunks)}] ({ch.lang}) {len(arr)/sr:.2f}s ({time.perf_counter()-t_c:.1f}s){warn} | {ch.text}", quiet)

        if base_ref is not None and base_ref.wav_path.is_file() and len(segments) > 1:
            ra, _ = sf.read(str(base_ref.wav_path), dtype="float32")
            ref_audio = np.mean(ra, axis=1) if ra.ndim > 1 else ra

        if unload_after:
            session.unload()

    final_audio = stitch_chunks(segments, gaps_ms, ref_audio, sr=sr)
    if abs(cfg.speed_factor - 1.0) >= 0.01:
        final_audio = apply_atempo(final_audio, sr=sr, factor=cfg.speed_factor)
    if cfg.peak_cap:
        final_audio = apply_peak_cap(final_audio)

    save_audio(final_audio, sr, out_path)
    dur = len(final_audio) / float(sr)
    log(f"完成：{out_path}（时长 {dur:.2f}s，耗时 {time.perf_counter() - t_start:.1f}s）", quiet)
    return out_path, dur


# ---------------- Interactive TUI (CJK-IME safe) ----------------
def _read_key() -> str:
    import termios
    import tty

    fd = sys.stdin.fileno()
    old = termios.tcgetattr(fd)
    try:
        tty.setraw(fd)
        ch = os.read(fd, 1)
        if ch == b"\x1b":
            if select.select([fd], [], [], 0.05)[0]:
                seq = os.read(fd, 2)
                if seq == b"[A":
                    return "UP"
                if seq == b"[B":
                    return "DOWN"
                if seq == b"[C":
                    return "RIGHT"
                if seq == b"[D":
                    return "LEFT"
            return "ESC"
        if ch in (b"\r", b"\n"):
            return "ENTER"
        if ch == b"\x03":
            return "CTRL_C"
        if ch == b" ":
            return "SPACE"
        return ch.decode("utf-8", errors="ignore")
    finally:
        termios.tcsetattr(fd, termios.TCSADRAIN, old)


def _cycle(val: Any, options: tuple[Any, ...]) -> Any:
    try:
        return options[(options.index(val) + 1) % len(options)]
    except ValueError:
        return options[0]


def _prompt_line(label: str, current: str = "") -> str | None:
    hint = f"（当前：{current}）" if current else ""
    try:
        return input(f"\n{label}{hint}（直接回车保持不变，输入 - 清空）：")
    except (EOFError, KeyboardInterrupt):
        return None


def _edit_in_editor(initial: str) -> str:
    editor = os.environ.get("VISUAL") or os.environ.get("EDITOR") or "nano"
    with tempfile.NamedTemporaryFile("w+", suffix=".txt", encoding="utf-8", delete=False) as tf:
        tf.write(initial)
        tmp = Path(tf.name)
    try:
        subprocess.run([editor, str(tmp)], check=False)
        return tmp.read_text(encoding="utf-8").strip()
    finally:
        tmp.unlink(missing_ok=True)


def run_tui(cfg: SynthConfig, initial_text: str = "", initial_out: str | None = None) -> int:
    catalog = load_ref_catalog()
    ref_ids = list(catalog.keys())
    sel_idx = ref_ids.index(cfg.ref_id) if cfg.ref_id in ref_ids else 0
    if ref_ids:
        cfg.ref_id = ref_ids[sel_idx]

    text = initial_text.strip()
    out_override = initial_out
    last_out: Path | None = None
    status = "就绪"
    player: subprocess.Popen[bytes] | None = None
    session = ModelSession()

    try:
        from rich.console import Console
        from rich.panel import Panel
        from rich.table import Table
        from rich.text import Text

        console: Any = Console()
    except ImportError:
        console = None

    def stop_player() -> None:
        nonlocal player
        if player is not None and player.poll() is None:
            player.terminate()
            try:
                player.wait(timeout=0.5)
            except subprocess.TimeoutExpired:
                player.kill()
        player = None

    def render() -> None:
        playing = player is not None and player.poll() is None
        mode = select_control_mode(cfg)
        if console is not None:
            console.clear()
            ref_tbl = Table(show_header=True, header_style="bold", box=None, pad_edge=False)
            ref_tbl.add_column("", width=2)
            ref_tbl.add_column("参考 ID")
            ref_tbl.add_column("时长", justify="right", width=6)
            ref_tbl.add_column("文本")
            for idx, rid in enumerate(ref_ids):
                e = catalog[rid]
                mark = ">" if idx == sel_idx else " "
                style = "reverse" if idx == sel_idx else ""
                preview = (e.transcript[:28] + "…") if len(e.transcript) > 29 else e.transcript
                ref_tbl.add_row(mark, rid, f"{e.duration_s:.1f}s", preview, style=style)
            if not ref_ids:
                ref_tbl.add_row(" ", "(无内置参考，请用 --ref 传入)", "", "")

            p_tbl = Table(show_header=False, box=None, pad_edge=False)
            p_tbl.add_column(width=12, style="dim")
            p_tbl.add_column()
            p_tbl.add_row("模式", f"{mode}（声纹：{'开' if cfg.use_spk_emb else '关'}）")
            p_tbl.add_row("精度 / 语言", f"{cfg.quant} / {cfg.lang}")
            p_tbl.add_row("中文锚点", cfg.zh_anchor)
            p_tbl.add_row("去金属音", "开" if cfg.deess else "关")
            p_tbl.add_row("情感", cfg.emotion or "默认")
            p_tbl.add_row("语速 / 音高", f"{cfg.speed or '默认'} / {cfg.pitch or '默认'} / 音量 {cfg.volume or '默认'}")
            p_tbl.add_row("连续变速", f"{cfg.speed_factor:.2f}x")
            p_tbl.add_row("采样参数", f"cfg={cfg.cfg} steps={cfg.steps} temp={cfg.temp} seed={cfg.seed}")
            p_tbl.add_row("附加提示词", cfg.prompt or "(无)")
            p_tbl.add_row("待合成台词", (text[:60] + "…") if len(text) > 61 else (text or "(按 t 输入)"))
            p_tbl.add_row("输出路径", out_override or str(DEFAULT_OUT_DIR / f"{PROGRAM_NAME}_<时间>.wav"))

            console.print(Panel(ref_tbl, title=f"{PROGRAM_NAME} — 参考音频（↑/↓ 选择，Space {'停止' if playing else '试听'}）"))
            console.print(Panel(p_tbl, title="生成参数"))
            console.print(
                Text(
                    "t 输入台词  T 编辑器  i 提示词  e 情感  s 语速  f 变速倍率  p 音高  v 音量\n"
                    "m 精度  l 语言  a 锚点  d 去金属音  u 声纹开关  x 采样参数  o 输出路径\n"
                    "Enter/g 生成并播放  r 重播  q 退出",
                    style="dim",
                )
            )
            console.print(f"\n状态：{status}")
        else:
            sys.stdout.write("\x1b[2J\x1b[H")
            print(f"=== {PROGRAM_NAME} ===")
            for idx, rid in enumerate(ref_ids):
                e = catalog[rid]
                mark = ">" if idx == sel_idx else " "
                print(f" {mark} {rid} ({e.duration_s:.1f}s) {e.transcript[:30]}")
            print(f"\n模式: {mode} | 声纹: {'开' if cfg.use_spk_emb else '关'} | 精度: {cfg.quant} | 语言: {cfg.lang}")
            print(f"情感: {cfg.emotion or '默认'} | 语速: {cfg.speed or '默认'} | 变速: {cfg.speed_factor:.2f}x | 音高: {cfg.pitch or '默认'} | 音量: {cfg.volume or '默认'}")
            print(f"锚点: {cfg.zh_anchor} | 去金属音: {'开' if cfg.deess else '关'} | cfg={cfg.cfg} steps={cfg.steps} temp={cfg.temp} seed={cfg.seed}")
            print(f"提示词: {cfg.prompt or '(无)'}")
            print(f"台词: {text or '(按 t 输入)'}")
            print("\n[↑/↓]选参考 [Space]试听 [t]台词 [T]编辑器 [i]提示词 [e]情感 [s]语速 [f]变速 [p]音高 [v]音量")
            print("[m]精度 [l]语言 [a]锚点 [d]去金属音 [u]声纹 [x]采样 [o]输出 [Enter/g]生成 [r]重播 [q]退出")
            print(f"状态: {status}")
            sys.stdout.flush()

    try:
        while True:
            render()
            key = _read_key()
            if key in ("q", "ESC", "CTRL_C"):
                break
            elif key in ("UP", "k") and ref_ids:
                sel_idx = (sel_idx - 1) % len(ref_ids)
                cfg.ref_id = ref_ids[sel_idx]
            elif key in ("DOWN", "j") and ref_ids:
                sel_idx = (sel_idx + 1) % len(ref_ids)
                cfg.ref_id = ref_ids[sel_idx]
            elif key == "SPACE" and ref_ids:
                if player is not None and player.poll() is None:
                    stop_player()
                    status = "已停止试听"
                else:
                    wp = catalog[cfg.ref_id].wav_path
                    player = spawn_player(wp)
                    status = f"试听参考：{cfg.ref_id}" if player else "未找到系统播放器"
            elif key == "e":
                cfg.emotion = _cycle(cfg.emotion, (None,) + EMOTION_CHOICES)
            elif key == "s":
                cfg.speed = _cycle(cfg.speed, (None,) + SPEED_CHOICES)
            elif key == "p":
                cfg.pitch = _cycle(cfg.pitch, (None,) + PITCH_CHOICES)
            elif key == "v":
                cfg.volume = _cycle(cfg.volume, (None,) + VOLUME_CHOICES)
            elif key == "m":
                cfg.quant = _cycle(cfg.quant, ("bf16", "8bit", "4bit"))
            elif key == "l":
                cfg.lang = _cycle(cfg.lang, SUPPORTED_LANGS)
            elif key == "a":
                cfg.zh_anchor = _cycle(cfg.zh_anchor, ("always", "auto", "never"))
            elif key == "d":
                cfg.deess = not cfg.deess
            elif key == "u":
                cfg.use_spk_emb = not cfg.use_spk_emb
            elif key == "t":
                val = _prompt_line("输入台词", text[:30] + ("…" if len(text) > 30 else ""))
                if val is not None:
                    text = "" if val == "-" else (val.strip() if val.strip() else text)
            elif key == "T":
                text = _edit_in_editor(text)
            elif key == "i":
                val = _prompt_line("输入附加生成提示词", cfg.prompt or "")
                if val is not None:
                    cfg.prompt = None if val == "-" else (val.strip() if val.strip() else cfg.prompt)
            elif key == "f":
                val = _prompt_line("输入连续变速倍率（0.5–2.0）", f"{cfg.speed_factor:.2f}")
                if val and val != "-":
                    try:
                        cfg.speed_factor = float(np.clip(float(val.strip()), 0.5, 2.0))
                    except ValueError:
                        status = "倍率格式无效"
                elif val == "-":
                    cfg.speed_factor = 1.0
            elif key == "o":
                val = _prompt_line("输入输出路径（.wav/.mp3）", out_override or "")
                if val is not None:
                    out_override = None if val == "-" else (val.strip() if val.strip() else out_override)
            elif key == "x":
                val = _prompt_line("输入 cfg steps temp seed（空格分隔）", f"{cfg.cfg} {cfg.steps} {cfg.temp} {cfg.seed}")
                if val and val != "-":
                    parts = val.strip().split()
                    try:
                        if len(parts) >= 1:
                            cfg.cfg = float(parts[0])
                        if len(parts) >= 2:
                            cfg.steps = int(parts[1])
                        if len(parts) >= 3:
                            cfg.temp = float(parts[2])
                        if len(parts) >= 4:
                            cfg.seed = int(parts[3])
                    except ValueError:
                        status = "采样参数格式无效"
            elif key == "r":
                if last_out and last_out.is_file():
                    stop_player()
                    player = spawn_player(last_out)
                    status = f"重播：{last_out.name}"
                else:
                    status = "还没有可重播的音频"
            elif key in ("g", "ENTER"):
                if not text:
                    status = "请先按 t 输入台词"
                    continue
                stop_player()
                out_p = Path(out_override).expanduser().resolve() if out_override else (
                    DEFAULT_OUT_DIR / f"{PROGRAM_NAME}_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}.wav"
                )
                print("\n开始生成...\n", flush=True)
                try:
                    last_out, dur = synthesize_text(session, text, cfg, out_p, quiet=False, unload_after=False)
                    player = spawn_player(last_out)
                    status = f"已生成 {last_out.name}（{dur:.2f}s）并播放"
                except Exception as exc:
                    status = f"生成失败：{exc}"
    finally:
        stop_player()
        session.unload()
    return 0


def cmd_list_refs() -> int:
    catalog = load_ref_catalog()
    if not catalog:
        print(f"未找到参考音频目录：{REF_CATALOG_PATH}", file=sys.stderr)
        return 1
    default_id = pick_default_ref_id(catalog)
    print(f"参考目录：{REF_CATALOG_PATH}\n")
    for rid, e in catalog.items():
        mark = " [默认]" if rid == default_id else ""
        print(f"- {rid}{mark} ({e.duration_s:.2f}s, SNR {e.snr_db:.1f} dB)")
        print(f"  {e.transcript}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog=PROGRAM_NAME,
        description=f"基于 Ming-3.0-tts-tiny (MLX) 的本地语音合成工具，支持 CLI 与交互式 TUI（{PROGRAM_NAME} --tui）。",
    )
    p.add_argument("text", nargs="*", help="要合成的台词文本（也可通过 -f 或管道传入）。")
    p.add_argument("--tui", action="store_true", help="启动交互式 TUI 模式（在终端无参数运行时也会自动进入）。")
    p.add_argument("-f", "--file", help="从文本文件读取台词。")
    p.add_argument("-o", "--output", help="输出路径（支持 .wav/.mp3/.m4a/.flac；默认保存到同级 ./outputs/）。")
    p.add_argument("-p", "--play", action="store_true", help="生成完成后立即播放。")
    p.add_argument("--lang", default="auto", choices=SUPPORTED_LANGS, help="目标语言（默认 auto）。")
    p.add_argument("--quant", default=DEFAULT_QUANT, choices=list(QUANT_MODELS.keys()), help=f"模型精度（默认 {DEFAULT_QUANT}）。")
    p.add_argument("--model", help="自定义本地模型目录或 Hugging Face 仓库 ID（覆盖 --quant）。")
    p.add_argument("--ref", default="", help="参考音频 ID 或 WAV 路径（留空则使用默认参考）。")
    p.add_argument("--ref-text", help="自定义参考音频对应文本。")
    p.add_argument("--no-spk-emb", action="store_true", help="不绑定声纹，仅用附加提示词或属性自由生成。")
    p.add_argument("--list-refs", action="store_true", help="列出所有可用参考音频并退出。")
    p.add_argument("--prompt", "--instruct", dest="prompt", help="附加自然语言风格/演法提示词。")
    p.add_argument("--emotion", choices=EMOTION_CHOICES, help="情感标签。")
    p.add_argument("--speed", choices=SPEED_CHOICES, help="原生离散语速。")
    p.add_argument("--pitch", choices=PITCH_CHOICES, help="原生离散音高。")
    p.add_argument("--volume", choices=VOLUME_CHOICES, help="原生离散音量。")
    p.add_argument("--speed-factor", type=float, default=1.0, help="后处理连续变速倍率（0.5–2.0，需 ffmpeg）。")
    p.add_argument("--zh-anchor", default=DEFAULT_ZH_ANCHOR, choices=("always", "auto", "never"), help=f"日语参考转中文时的两步锚点策略（默认 {DEFAULT_ZH_ANCHOR}）。")
    p.add_argument("--rebuild-anchor", action="store_true", help="强制重建中文锚点缓存。")
    p.add_argument("--deess", action="store_true", default=DEFAULT_DEESS, help="开启 6-10 kHz 窄带动态共振抑制。")
    p.add_argument("--no-deess", action="store_false", dest="deess", help="关闭共振抑制。")
    p.add_argument("--deess-thresh", type=float, default=16.0, help="共振抑制阈值 dB（默认 16.0）。")
    p.add_argument("--deess-max-cut", type=float, default=14.0, help="共振抑制最大衰减 dB（默认 14.0）。")
    p.add_argument("--no-peak-cap", action="store_true", help="关闭无损 -1.0 dBFS 峰值保护。")
    p.add_argument("--no-retry", action="store_true", help="关闭单段截断/尾静音自动重试。")
    p.add_argument("--max-chars", type=int, default=38, help="CJK 单段最大字数（默认 38）。")
    p.add_argument("--min-chars", type=int, default=12, help="CJK 末段最小合并字数（默认 12）。")
    p.add_argument("--cfg", type=float, default=DEFAULT_CFG, help=f"cfg_scale（默认 {DEFAULT_CFG}）。")
    p.add_argument("--steps", type=int, default=DEFAULT_STEPS, help=f"ddpm_steps（默认 {DEFAULT_STEPS}）。")
    p.add_argument("--temp", type=float, default=DEFAULT_TEMP, help=f"temperature（默认 {DEFAULT_TEMP}）。")
    p.add_argument("--sigma", type=float, default=DEFAULT_SIGMA, help=f"sigma（默认 {DEFAULT_SIGMA}）。")
    p.add_argument("--seed", type=int, default=42, help="随机种子（默认 42；-1 表示随机）。")
    p.add_argument("-q", "--quiet", action="store_true", help="安静模式，仅在标准输出打印输出路径。")
    return p


def main() -> int:
    args = build_parser().parse_args()
    if args.list_refs:
        return cmd_list_refs()

    catalog = load_ref_catalog()
    ref_id = args.ref or pick_default_ref_id(catalog)
    cfg = SynthConfig(
        ref_id=ref_id,
        ref_text=args.ref_text,
        use_spk_emb=not args.no_spk_emb,
        lang=args.lang,
        quant=args.quant,
        model=args.model,
        zh_anchor=args.zh_anchor,
        rebuild_anchor=args.rebuild_anchor,
        deess=bool(args.deess),
        deess_thresh=args.deess_thresh,
        deess_max_cut=args.deess_max_cut,
        peak_cap=not args.no_peak_cap,
        retry=not args.no_retry,
        max_chars=args.max_chars,
        min_chars=args.min_chars,
        cfg=args.cfg,
        steps=args.steps,
        temp=args.temp,
        sigma=args.sigma,
        seed=args.seed,
        prompt=args.prompt,
        emotion=args.emotion,
        speed=args.speed,
        pitch=args.pitch,
        volume=args.volume,
        speed_factor=float(np.clip(args.speed_factor, 0.5, 2.0)),
    )

    text = ""
    if args.file:
        fp = Path(args.file).expanduser()
        if not fp.is_file():
            raise SystemExit(f"找不到输入文本文件：{fp}")
        text = fp.read_text(encoding="utf-8").strip()
    elif args.text:
        text = " ".join(args.text).strip()
    elif not sys.stdin.isatty() and not args.tui:
        text = sys.stdin.read().strip()

    if args.tui or (not text and sys.stdin.isatty()):
        return run_tui(cfg, initial_text=text, initial_out=args.output)
    if not text:
        raise SystemExit(f"请提供台词文本（位置参数、-f 或管道），或使用 {PROGRAM_NAME} --tui。")

    out_path = Path(args.output).expanduser().resolve() if args.output else (
        DEFAULT_OUT_DIR / f"{PROGRAM_NAME}_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}.wav"
    )
    session = ModelSession()
    try:
        saved, _ = synthesize_text(session, text, cfg, out_path, quiet=args.quiet, unload_after=True)
    except Exception as exc:
        raise SystemExit(f"错误：{exc}") from exc
    print(str(saved))
    if args.play:
        play_blocking(saved, args.quiet)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
