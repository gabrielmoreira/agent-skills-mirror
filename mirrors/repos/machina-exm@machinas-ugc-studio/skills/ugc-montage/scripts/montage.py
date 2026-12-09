#!/usr/bin/env python3
"""Standalone organic UGC montage builder (Python 3 stdlib + ffmpeg/ffprobe).

Builds a normalized 9:16 (1080x1920 @ 30fps) final cut from an edit.json manifest:
  1. Smart cuts: 20ms RMS envelope (-38 dBFS gate) trims dead lead-ins/tails and
     optionally removes sluggish internal pauses (> max_pause_s), frame-snapped.
  2. Words & captions: aligns canonical script onto Whisper word timestamps when
     mlx_whisper or whisper is installed, or falls back cleanly to speech-envelope timing.
  3. Subtitle rendering:
       --renderer ass  (default: zero browser deps, burns crisp TikTok-native ASS via ffmpeg)
       --renderer html (optional: headless Chrome via render_overlay.mjs for full-color emojis & cards)
  4. Audio mastering: levels voice clips to -14 LUFS, supports external voice swap
     (e.g. MiniMax Speech 02) and ducked background music (e.g. Suno), true-peak limited to -2 dBTP.
  5. Verification: probes specs/loudness and extracts one keyframe PNG per clip for visual QA.

Usage:
  python3 montage.py --config edit.json [--renderer ass|html] [--trim-silences] [--max-pause 0.38] [--no-captions]
"""
from __future__ import annotations

import argparse
import difflib
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import unicodedata
import wave
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
TEMPLATES_DIR = SCRIPT_DIR.parent / "templates"

AUDIO_FADE_IN = 0.012
AUDIO_FADE_OUT = 0.012
BGM_FADE_IN = 0.6
BGM_FADE_OUT = 1.6
ONSET_PAD = 0.12
TAIL_PAD = 0.22

PRESETS = {
    "tiktok-native": dict(max_gap=0.40, target=2 / 3, chunk_cost=45, overflow=False, weak={"my", "so"}),
    "tiktok-highlight": dict(max_gap=0.35, target=0.72, chunk_cost=40, overflow=True, weak=set()),
}
WEAK_WORDS = {
    "a", "an", "the", "and", "or", "for", "to", "of", "with", "in", "on", "at",
    "it", "its", "is", "that", "this", "your",
}


class Fail(Exception):
    pass


def require_bin(name: str) -> str:
    path = shutil.which(name)
    if not path:
        raise Fail(f"Required binary not found in PATH: {name}")
    return path


def run_cmd(cmd: list, capture: bool = False) -> str:
    argv = [str(c) for c in cmd]
    proc = subprocess.run(
        argv,
        stdout=subprocess.PIPE if capture else subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
    )
    if proc.returncode != 0:
        tail = (proc.stderr or "").strip()[-600:]
        raise Fail(f"{Path(argv[0]).name} failed ({proc.returncode}): {tail}")
    return proc.stdout or ""


def ffprobe_json(path: Path) -> dict:
    raw = run_cmd([require_bin("ffprobe"), "-v", "error", "-show_format", "-show_streams", "-of", "json", path], capture=True)
    return json.loads(raw)


def measure_loudness(ffmpeg_input_args: list) -> tuple[float, float]:
    argv = [
        require_bin("ffmpeg"), "-hide_banner", "-nostats",
        *[str(a) for a in ffmpeg_input_args],
        "-af", "ebur128=peak=true", "-f", "null", "-",
    ]
    proc = subprocess.run(argv, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    stderr = proc.stderr or ""
    summary = stderr[stderr.rfind("Summary:") :]
    lufs = re.search(r"I:\s+(-?[\d.]+) LUFS", summary)
    peak = re.search(r"Peak:\s+(-?[\d.]+) dBFS", summary)
    if proc.returncode != 0 or not lufs or not peak:
        raise Fail(f"Could not measure loudness: {stderr.strip()[-300:]}")
    return float(lufs.group(1)), float(peak.group(1))


def extract_wav(src: Path, dst: Path, sr: int = 16000) -> Path:
    dst.parent.mkdir(parents=True, exist_ok=True)
    run_cmd([require_bin("ffmpeg"), "-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", str(sr), dst])
    return dst


def envelope_db(wav_path: Path, hop_s: float = 0.02) -> list[float]:
    with wave.open(str(wav_path)) as w:
        sr, n = w.getframerate(), w.getnframes()
        raw = w.readframes(n)
        if w.getsampwidth() != 2 or w.getnchannels() != 1:
            raise Fail(f"Expected 16-bit mono WAV at {wav_path}")
        data = struct.unpack("<%dh" % n, raw)
    hop = max(1, int(sr * hop_s))
    env: list[float] = []
    for i in range(0, max(0, n - hop + 1), hop):
        seg = data[i : i + hop]
        rms = math.sqrt(sum(x * x for x in seg) / len(seg)) + 1e-9
        env.append(20.0 * math.log10(rms / 32768.0))
    return env


def snap_frame(t: float, fps: float, max_dur: float) -> float:
    return min(max_dur, max(0.0, round(t * fps) / fps))


def find_internal_segments(
    env: list[float],
    t_in: float,
    t_out: float,
    fps: float,
    max_dur: float,
    silence_db: float,
    max_pause_s: float,
    keep_breath_s: float,
    hop_s: float = 0.02,
) -> list[tuple[float, float]]:
    """Split a clip across internal silent gaps longer than max_pause_s."""
    if not env or t_out <= t_in:
        return [(t_in, t_out)]
    i0 = max(0, int(t_in / hop_s))
    i1 = min(len(env), int(math.ceil(t_out / hop_s)))

    gaps: list[tuple[float, float]] = []
    run_start: int | None = None
    for idx in range(i0, i1):
        if env[idx] <= silence_db:
            if run_start is None:
                run_start = idx
        else:
            if run_start is not None:
                dur = (idx - run_start) * hop_s
                if dur > max_pause_s and run_start > i0:
                    gaps.append((run_start * hop_s, idx * hop_s))
                run_start = None

    if not gaps:
        return [(t_in, t_out)]

    half = max(0.02, keep_breath_s / 2.0)
    raw_segs: list[tuple[float, float]] = []
    cursor = t_in
    for gs, ge in gaps:
        cut_end = snap_frame(min(t_out, gs + half), fps, max_dur)
        next_start = snap_frame(max(t_in, ge - half), fps, max_dur)
        if cut_end - cursor >= 0.12:
            raw_segs.append((cursor, cut_end))
        cursor = max(cut_end, next_start)
    if t_out - cursor >= 0.12:
        raw_segs.append((cursor, t_out))

    return raw_segs or [(t_in, t_out)]


def transcribe_words(clip_id: str, wav_path: Path, work_dir: Path) -> list[dict]:
    """Use mlx_whisper or whisper for word timestamps when installed; else return []."""
    whisper_bin = shutil.which("mlx_whisper") or shutil.which("whisper")
    if not whisper_bin:
        return []
    out_dir = work_dir / "words"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_json = out_dir / f"{wav_path.stem}.json"
    if not out_json.exists():
        try:
            if Path(whisper_bin).name == "mlx_whisper":
                run_cmd([
                    whisper_bin, "--model", "mlx-community/whisper-large-v3-turbo",
                    "--word-timestamps", "True", "--language", "en",
                    "--condition-on-previous-text", "False",
                    "--output-format", "json", "--output-dir", out_dir, wav_path,
                ])
            else:
                run_cmd([
                    whisper_bin, wav_path, "--model", "base",
                    "--word_timestamps", "True", "--language", "en",
                    "--output_format", "json", "--output_dir", out_dir,
                ])
        except Fail:
            return []
    if not out_json.exists():
        return []
    data = json.loads(out_json.read_text(encoding="utf-8"))
    words: list[dict] = []
    for seg in data.get("segments", []):
        for w in seg.get("words", []):
            txt = str(w.get("word", "")).strip()
            if txt:
                words.append(dict(text=txt, start=float(w.get("start", 0.0)), end=float(w.get("end", 0.0))))
    return words


def norm_tok(tok: str) -> str:
    tok = unicodedata.normalize("NFKD", tok).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", tok)


def tokenize_script(script: str) -> list[dict]:
    toks: list[dict] = []
    for raw in re.split(r"[ \n\t]+", script.strip()):
        if not raw:
            continue
        if raw in ("—", "–"):
            if toks:
                toks[-1]["brk"] = True
            continue
        toks.append(dict(text=raw, brk=bool(re.search(r"[,.!?;:]$", raw))))
    return toks


def tokenize_lines(lines: list[str]) -> list[dict]:
    toks: list[dict] = []
    for i, line in enumerate(lines):
        words = [w for w in re.split(r"[ \n\t]+", line.strip()) if w]
        for k, word in enumerate(words):
            toks.append(dict(text=word, brk=(k == len(words) - 1), line=i))
    return toks


def align_words(disp: list[dict], asr: list[dict]) -> list[dict]:
    a = [norm_tok(t["text"]) for t in disp]
    b = [norm_tok(w["text"]) for w in asr]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                disp[i1 + k].update(start=asr[j1 + k]["start"], end=asr[j1 + k]["end"])
        elif tag == "replace":
            s, e = asr[j1]["start"], asr[j2 - 1]["end"]
            n = max(1, i2 - i1)
            for k in range(i2 - i1):
                disp[i1 + k].update(start=s + (e - s) * k / n, end=s + (e - s) * (k + 1) / n)
    for i, t in enumerate(disp):
        if "start" not in t:
            prev_end = next((disp[j]["end"] for j in range(i - 1, -1, -1) if "end" in disp[j]), 0.0)
            nxt = next((disp[j]["start"] for j in range(i + 1, len(disp)) if "start" in disp[j]), prev_end + 0.3)
            t.update(start=prev_end, end=max(prev_end + 0.05, nxt))
    return disp


def fallback_align(disp: list[dict], t_in: float, t_out: float) -> list[dict]:
    """Proportional timing across a clip when Whisper is not installed."""
    span = max(0.2, t_out - t_in)
    weights = [max(2, len(norm_tok(t["text"])) or len(t["text"])) for t in disp]
    total_w = float(sum(weights) or 1)
    cur = t_in
    for tok, w in zip(disp, weights):
        dt = span * (w / total_w)
        tok.update(start=round(cur, 3), end=round(cur + dt, 3))
        cur += dt
    return disp


def chunk_words(words: list[dict], max_words: int, max_chars: int, preset: dict) -> list[list[dict]]:
    """DP balanced phrase chunker: even widths, avoids trailing weak words and 1-word orphans."""
    weak = WEAK_WORDS | preset["weak"]
    target = round(max_chars * preset["target"])
    phrases: list[list[dict]] = []
    cur: list[dict] = []
    for w in words:
        if cur and (cur[-1].get("brk") or w["start"] - cur[-1]["end"] > preset["max_gap"]):
            phrases.append(cur)
            cur = []
        cur.append(w)
    if cur:
        phrases.append(cur)

    def cost(ch: list[dict]) -> float:
        chars = sum(len(x["text"]) for x in ch) + len(ch) - 1
        too_many = len(ch) > max_words
        if too_many and preset["overflow"] and len(ch) == max_words + 1 and chars <= 14:
            too_many = False
        if len(ch) > 1 and (too_many or chars > max_chars):
            return math.inf
        c = float((chars - target) ** 2)
        if len(ch) > 1 and norm_tok(ch[-1]["text"]) in weak and not ch[-1].get("brk"):
            c += 200.0
        if len(ch) == 1 and len(ch[0]["text"].rstrip(",.!?")) < 8:
            c += 300.0
        return c

    chunks: list[list[dict]] = []
    for ph in phrases:
        n = len(ph)
        best = [0.0] + [math.inf] * n
        back = [0] * (n + 1)
        for j in range(1, n + 1):
            for i in range(max(0, j - max_words - 1), j):
                c = best[i] + cost(ph[i:j]) + preset["chunk_cost"]
                if c < best[j]:
                    best[j], back[j] = c, i
        parts: list[list[dict]] = []
        j = n
        while j > 0:
            parts.append(ph[back[j] : j])
            j = back[j]
        chunks.extend(parts[::-1])
    return chunks


def by_line(words: list[dict]) -> list[list[dict]]:
    chunks: list[list[dict]] = []
    for w in words:
        if chunks and chunks[-1][0].get("line") == w.get("line"):
            chunks[-1].append(w)
        else:
            chunks.append([w])
    return chunks


def ass_time(seconds: float) -> str:
    cs = max(0, int(round(seconds * 100)))
    h = cs // 360000
    m = (cs % 360000) // 6000
    s = (cs % 6000) // 100
    rem = cs % 100
    return f"{h}:{m:02d}:{s:02d}.{rem:02d}"


def escape_ass_text(text: str) -> str:
    return text.replace("\\", "\\\\").replace("{", "\\{").replace("}", "\\}").replace("\n", "\\N")


def write_ass(timeline: dict, ass_path: Path, font_name: str) -> None:
    style = timeline["style"]
    w = int(timeline["width"])
    h = int(timeline["height"])
    font_px = int(style["font_px"])
    y_px = int(style["y_px"])
    cx = w // 2

    lines = [
        "[Script Info]",
        "ScriptType: v4.00+",
        f"PlayResX: {w}",
        f"PlayResY: {h}",
        "WrapStyle: 2",
        "ScaledBorderAndShadow: yes",
        "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Native,{font_name},{font_px},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,6,0,8,90,90,0,1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    for cap in timeline.get("captions", []):
        text = " ".join(word["text"] for word in cap.get("words", []))
        if not text.strip():
            continue
        lines.append(
            f"Dialogue: 0,{ass_time(cap['start'])},{ass_time(cap['end'])},Native,,0,0,0,,{{\\an8\\pos({cx},{y_px})}}{escape_ass_text(text)}"
        )
    ass_path.parent.mkdir(parents=True, exist_ok=True)
    ass_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def ffmpeg_escape_filter_path(path: Path) -> str:
    return str(path).replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def build_audio(
    cfg_audio: dict,
    segments: list[dict],
    base_dir: Path,
    work_dir: Path,
    total_dur: float,
) -> tuple[Path, dict]:
    voice_lufs = float(cfg_audio.get("voice_lufs", -14.0))
    bgm_lufs = float(cfg_audio.get("bgm_lufs", -22.0))
    final_lufs = float(cfg_audio.get("final_lufs", -14.0))
    final_tp = float(cfg_audio.get("final_tp", -2.0))
    duck = bool(cfg_audio.get("duck", True))

    voice_override_raw = cfg_audio.get("voice_override")
    voice_src: Path
    if voice_override_raw:
        voice_src = (base_dir / voice_override_raw).resolve()
        if not voice_src.is_file():
            raise Fail(f"voice_override file not found: {voice_src}")
    else:
        voice_clean = work_dir / "voice_clean.wav"
        inputs: list = []
        chains: list[str] = []
        for i, seg in enumerate(segments):
            lufs, _ = measure_loudness(["-ss", f"{seg['t_in']:.6f}", "-t", f"{seg['dur']:.6f}", "-i", seg["src"]])
            gain = voice_lufs - lufs
            fade_out_st = max(0.0, seg["dur"] - AUDIO_FADE_OUT)
            inputs += ["-i", seg["src"]]
            chains.append(
                f"[{i}:a]atrim={seg['t_in']:.6f}:{seg['t_out']:.6f},asetpts=PTS-STARTPTS,"
                f"aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume={gain:.2f}dB,"
                f"afade=t=in:d={AUDIO_FADE_IN},afade=t=out:st={fade_out_st:.6f}:d={AUDIO_FADE_OUT}[a{i}]"
            )
        concat_in = "".join(f"[a{i}]" for i in range(len(segments)))
        run_cmd([
            require_bin("ffmpeg"), "-v", "error", "-y", *inputs,
            "-filter_complex", f"{';'.join(chains)};{concat_in}concat=n={len(segments)}:v=0:a=1[vout]",
            "-map", "[vout]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", voice_clean,
        ])
        voice_src = voice_clean

    v_lufs, _ = measure_loudness(["-i", voice_src])
    v_gain = voice_lufs - v_lufs
    voice_chain = (
        f"[0:a]apad,atrim=0:{total_dur:.6f},asetpts=PTS-STARTPTS,aresample=48000,"
        f"aformat=sample_fmts=fltp:channel_layouts=stereo,volume={v_gain:.2f}dB"
    )

    raw_mix = work_dir / "mix_raw.wav"
    bgm_raw = cfg_audio.get("bgm")
    if bgm_raw:
        bgm_path = (base_dir / bgm_raw).resolve()
        if not bgm_path.is_file():
            raise Fail(f"Background music file not found: {bgm_path}")
        b_lufs, _ = measure_loudness(["-t", f"{total_dur:.3f}", "-i", bgm_path])
        b_gain = bgm_lufs - b_lufs
        bed = (
            f"[1:a]atrim=0:{total_dur:.6f},asetpts=PTS-STARTPTS,aresample=48000,"
            f"aformat=sample_fmts=fltp:channel_layouts=stereo,volume={b_gain:.2f}dB,"
            f"afade=t=in:d={BGM_FADE_IN},afade=t=out:st={max(0.0, total_dur - BGM_FADE_OUT):.6f}:d={BGM_FADE_OUT}[bed]"
        )
        if duck:
            graph = ";".join([
                voice_chain + ",asplit=2[voice][sc]",
                bed,
                "[bed][sc]sidechaincompress=threshold=0.04:ratio=3:attack=25:release=350:makeup=1[duck]",
                "[voice][duck]amix=inputs=2:normalize=0:duration=first[mix]",
            ])
        else:
            graph = ";".join([voice_chain + "[voice]", bed, "[voice][bed]amix=inputs=2:normalize=0:duration=first[mix]"])
        run_cmd([
            require_bin("ffmpeg"), "-v", "error", "-y",
            "-i", voice_src, "-stream_loop", "-1", "-i", bgm_path,
            "-filter_complex", graph, "-map", "[mix]", "-t", f"{total_dur:.6f}",
            "-c:a", "pcm_s24le", raw_mix,
        ])
    else:
        run_cmd([
            require_bin("ffmpeg"), "-v", "error", "-y", "-i", voice_src,
            "-filter_complex", voice_chain + "[mix]", "-map", "[mix]",
            "-t", f"{total_dur:.6f}", "-c:a", "pcm_s24le", raw_mix,
        ])

    mix_lufs, _ = measure_loudness(["-i", raw_mix])
    master_gain = final_lufs - mix_lufs
    limit = 10.0 ** (final_tp / 20.0)
    final_mix = work_dir / "mix.wav"
    run_cmd([
        require_bin("ffmpeg"), "-v", "error", "-y", "-i", raw_mix,
        "-af", f"volume={master_gain:.2f}dB,alimiter=limit={limit:.4f}:attack=2:release=60:level=disabled",
        "-c:a", "pcm_s24le", final_mix,
    ])
    out_lufs, out_tp = measure_loudness(["-i", final_mix])
    return final_mix, dict(lufs=round(out_lufs, 1), true_peak_db=round(out_tp, 1))


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Assemble an organic 9:16 UGC ad with smart trims and native captions.")
    parser.add_argument("--config", required=True, help="Path to edit.json manifest")
    parser.add_argument("--renderer", choices=["ass", "html"], default="ass", help="Subtitle renderer: ass (ffmpeg only) or html (headless Chrome)")
    parser.add_argument("--trim-silences", action="store_true", help="Force-enable internal dead-air trimming across clips")
    parser.add_argument("--max-pause", type=float, default=None, help="Override max internal silence duration in seconds (e.g. 0.35)")
    parser.add_argument("--no-captions", action="store_true", help="Disable caption burning")
    args = parser.parse_args(argv)

    cfg_path = Path(args.config).resolve()
    if not cfg_path.is_file():
        raise Fail(f"Config not found: {cfg_path}")
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    base_dir = cfg_path.parent

    w = int(cfg.get("width", 1080))
    h = int(cfg.get("height", 1920))
    fps = int(cfg.get("fps", 30))
    work_dir = (base_dir / cfg.get("work_dir", "work")).resolve()
    out_mp4 = (base_dir / cfg.get("output", "final/final.mp4")).resolve()
    work_dir.mkdir(parents=True, exist_ok=True)
    out_mp4.parent.mkdir(parents=True, exist_ok=True)

    trim_internal = bool(args.trim_silences or cfg.get("trim_internal_silences", False))
    max_pause_s = float(args.max_pause if args.max_pause is not None else cfg.get("max_pause_s", 0.40))
    keep_breath_s = float(cfg.get("keep_breath_s", 0.12))
    silence_db = float(cfg.get("silence_db", -38.0))

    cap_cfg = {
        "enabled": True,
        "preset": "tiktok-native",
        "max_words": 4,
        "max_chars": 24,
        "font_px": 62,
        "y_px": 1410,
        "font_name": "SF Pro Rounded",
        **(cfg.get("captions") or {}),
    }
    if args.no_captions:
        cap_cfg["enabled"] = False
    preset = PRESETS.get(cap_cfg["preset"], PRESETS["tiktok-native"])

    raw_clips = cfg.get("clips") or []
    if not raw_clips:
        raise Fail("edit.json has no clips")

    segments: list[dict] = []
    clip_summaries: list[dict] = []
    tl_words_by_clip: dict[str, list[dict]] = {}
    timeline_cursor = 0.0

    for idx, rc in enumerate(raw_clips, 1):
        cid = str(rc.get("id") or f"clip-{idx:02d}")
        src = (base_dir / rc["file"]).resolve()
        if not src.is_file():
            raise Fail(f"{cid}: clip file not found ({src})")
        info = ffprobe_json(src)
        dur = float(info["format"]["duration"])
        vstream = next((s for s in info["streams"] if s["codec_type"] == "video"), {})
        num, _, den = str(vstream.get("r_frame_rate", f"{fps}/1")).partition("/")
        src_fps = float(num) / float(den or 1) if num else float(fps)

        wav = extract_wav(src, work_dir / "audio" / f"{cid}.wav")
        env = envelope_db(wav)
        voiced = [k for k, db in enumerate(env) if db > silence_db]
        onset = voiced[0] * 0.02 if voiced else 0.0
        asr = transcribe_words(cid, wav, work_dir)
        last_word_end = asr[-1]["end"] if asr else dur
        offset = min((voiced[-1] + 1) * 0.02, last_word_end + TAIL_PAD) if voiced else dur

        t_in = float(rc["in_s"]) if rc.get("in_s") is not None else max(0.0, onset - ONSET_PAD)
        t_in = snap_frame(t_in, src_fps, dur)
        t_out = float(rc["out_s"]) if rc.get("out_s") is not None else min(dur, offset)
        t_out = snap_frame(t_out, src_fps, dur)
        if t_out <= t_in:
            raise Fail(f"{cid}: invalid trim range ({t_in:.2f}s -> {t_out:.2f}s)")

        clip_trim_internal = bool(rc.get("trim_internal_silences", trim_internal))
        sub_ranges = (
            find_internal_segments(env, t_in, t_out, src_fps, dur, silence_db, max_pause_s, keep_breath_s)
            if clip_trim_internal
            else [(t_in, t_out)]
        )

        clip_tl_start = timeline_cursor
        clip_segs: list[dict] = []
        for sub_i, (s_in, s_out) in enumerate(sub_ranges):
            seg = dict(
                id=f"{cid}_{sub_i}" if len(sub_ranges) > 1 else cid,
                clip_id=cid,
                src=src,
                t_in=s_in,
                t_out=s_out,
                dur=round(s_out - s_in, 6),
                start=round(timeline_cursor, 6),
            )
            segments.append(seg)
            clip_segs.append(seg)
            timeline_cursor += seg["dur"]

        clip_dur = timeline_cursor - clip_tl_start
        clip_summaries.append(dict(id=cid, start=round(clip_tl_start, 3), dur=round(clip_dur, 3)))
        print(f"  {cid}: {len(clip_segs)} segment(s), {clip_dur:.2f}s (source {dur:.2f}s)")

        script = str(rc.get("script") or "").strip()
        hand_lines = [ln.strip() for ln in (rc.get("lines") or []) if isinstance(ln, str) and ln.strip()] or None
        if script or hand_lines:
            disp = tokenize_lines(hand_lines) if hand_lines else tokenize_script(script)
            aligned = align_words(disp, asr) if asr else fallback_align(disp, t_in, t_out)
            mapped: list[dict] = []
            for word in aligned:
                mid = (word["start"] + word["end"]) / 2.0
                target_seg = next(
                    (s for s in clip_segs if s["t_in"] <= mid <= s["t_out"]),
                    min(clip_segs, key=lambda s: min(abs(mid - s["t_in"]), abs(mid - s["t_out"]))),
                )
                ws = max(word["start"], target_seg["t_in"]) - target_seg["t_in"] + target_seg["start"]
                we = min(word["end"], target_seg["t_out"]) - target_seg["t_in"] + target_seg["start"]
                if we <= ws:
                    we = ws + 0.08
                mapped.append(dict(word, start=round(ws, 3), end=round(we, 3), clip=cid))
            tl_words_by_clip[cid] = mapped

    total_dur = round(timeline_cursor, 3)

    captions: list[dict] = []
    if cap_cfg["enabled"]:
        for rc, csum in zip(raw_clips, clip_summaries):
            cid = csum["id"]
            ws = tl_words_by_clip.get(cid, [])
            if not ws:
                continue
            hand_lines = bool(rc.get("lines"))
            chunks = by_line(ws) if hand_lines else chunk_words(ws, int(cap_cfg["max_words"]), int(cap_cfg["max_chars"]), preset)
            clip_end = csum["start"] + csum["dur"]
            emoji = str(rc.get("emoji") or "").strip()
            for i, ch in enumerate(chunks):
                st = max(csum["start"], ch[0]["start"] - 0.05)
                nxt = chunks[i + 1][0]["start"] - 0.05 if i + 1 < len(chunks) else clip_end
                en = min(nxt, ch[-1]["end"] + 0.45, clip_end)
                shown = []
                for w_item in ch:
                    txt = w_item["text"] if hand_lines or w_item["text"][-1] not in ",." else w_item["text"].rstrip(",.")
                    shown.append(dict(text=txt, start=w_item["start"], end=w_item["end"]))
                if i == 0 and emoji and shown:
                    shown[-1]["text"] = f"{shown[-1]['text']} {emoji}"
                captions.append(dict(start=round(st, 3), end=round(en, 3), clip=cid, words=shown))

    overlay_cfg = cfg.get("overlay") or {}
    overlays = []
    if overlay_cfg.get("enabled"):
        for ev in overlay_cfg.get("events") or []:
            overlays.append({
                **ev,
                "start": round(float(ev.get("start_s", ev.get("start", 0.0))), 3),
                "end": round(float(ev.get("end_s", ev.get("end", total_dur))), 3),
            })

    timeline = dict(
        width=w,
        height=h,
        fps=fps,
        duration=total_dur,
        style=dict(font_px=int(cap_cfg["font_px"]), y_px=int(cap_cfg["y_px"]), preset=cap_cfg["preset"]),
        clips=clip_summaries,
        captions=captions,
        overlays=overlays,
    )
    timeline_path = work_dir / "timeline.json"
    timeline_path.write_text(json.dumps(timeline, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print("Mixing audio...")
    mix_wav, audio_stats = build_audio(cfg.get("audio") or {}, segments, base_dir, work_dir, total_dur)
    print(f"  mastered audio: {audio_stats['lufs']} LUFS / {audio_stats['true_peak_db']} dBTP")

    inputs: list = []
    vchains: list[str] = []
    for i, seg in enumerate(segments):
        inputs += ["-i", seg["src"]]
        vchains.append(
            f"[{i}:v]trim={seg['t_in']:.6f}:{seg['t_out']:.6f},setpts=PTS-STARTPTS,"
            f"scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos+accurate_rnd+full_chroma_int,"
            f"crop={w}:{h},setsar=1,format=yuv420p[v{i}]"
        )
    n = len(segments)
    base_concat = "".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0,fps={fps},format=yuv420p[base]"

    if cap_cfg["enabled"] and args.renderer == "html":
        print("Rendering HTML overlay frames...")
        ov_frames = work_dir / "overlay_frames"
        if ov_frames.exists():
            shutil.rmtree(ov_frames)
        ov_frames.mkdir(parents=True, exist_ok=True)
        tpl_raw = overlay_cfg.get("template")
        if tpl_raw:
            tpl_path = (base_dir / tpl_raw).resolve()
        else:
            tpl_path = TEMPLATES_DIR / ("captions-cards.html" if overlay_cfg.get("enabled") else "captions-native.html")
        run_cmd([require_bin("node"), SCRIPT_DIR / "render_overlay.mjs", tpl_path, timeline_path, ov_frames])
        inputs += ["-framerate", str(fps), "-i", ov_frames / "%05d.png", "-i", mix_wav]
        ov_idx, mix_idx = n, n + 1
        graph = ";".join([
            *vchains,
            base_concat,
            f"[{ov_idx}:v]format=rgba[ovl]",
            "[base][ovl]overlay=0:0:format=auto:shortest=0:eof_action=pass,format=yuv420p,setsar=1[out]",
        ])
    elif cap_cfg["enabled"]:
        ass_path = work_dir / "captions.ass"
        write_ass(timeline, ass_path, str(cap_cfg.get("font_name") or "SF Pro Rounded"))
        inputs += ["-i", mix_wav]
        mix_idx = n
        graph = ";".join([
            *vchains,
            base_concat,
            f"[base]ass='{ffmpeg_escape_filter_path(ass_path)}',format=yuv420p,setsar=1[out]",
        ])
    else:
        inputs += ["-i", mix_wav]
        mix_idx = n
        graph = ";".join([*vchains, base_concat, "[base]format=yuv420p,setsar=1[out]"])

    print(f"Encoding {out_mp4.name} ({total_dur:.2f}s)...")
    tmp_mp4 = out_mp4.with_name(f".{out_mp4.name}.tmp.mp4")
    try:
        run_cmd([
            require_bin("ffmpeg"), "-v", "error", "-y", *inputs,
            "-filter_complex", graph, "-map", "[out]", "-map", f"{mix_idx}:a",
            "-t", f"{total_dur:.3f}",
            "-c:v", "libx264", "-preset", os.environ.get("MONTAGE_X264_PRESET", "medium"), "-crf", "18",
            "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p", "-r", str(fps), "-g", str(fps * 2),
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart",
            tmp_mp4,
        ])
        tmp_mp4.replace(out_mp4)
    finally:
        tmp_mp4.unlink(missing_ok=True)

    verify_dir = work_dir / "verify"
    verify_dir.mkdir(parents=True, exist_ok=True)
    for old in verify_dir.glob("beat*.png"):
        old.unlink()
    for idx, csum in enumerate(clip_summaries, 1):
        t = min(total_dur - 0.05, csum["start"] + csum["dur"] * 0.5)
        run_cmd([
            require_bin("ffmpeg"), "-v", "error", "-y",
            "-ss", f"{max(0.0, t):.3f}", "-i", out_mp4, "-frames:v", "1",
            verify_dir / f"beat{idx}.png",
        ])

    final_lufs, final_tp = measure_loudness(["-i", out_mp4])
    print(f"Done -> {out_mp4}")
    print(f"  {w}x{h} @ {fps}fps · {total_dur:.2f}s · {final_lufs:.1f} LUFS / {final_tp:.1f} dBTP")
    print(f"  {len(captions)} caption chunks · verify keyframes in {verify_dir}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except Fail as err:
        print(f"montage error: {err}", file=sys.stderr)
        sys.exit(1)
