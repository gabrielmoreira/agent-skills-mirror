#!/usr/bin/env python3
"""Analyze a competitor UGC video's pacing, cuts, silences, loudness, and keyframes.

Pure Python 3 stdlib + ffmpeg/ffprobe. Extracts:
  - pacing.json : video specs, scene cut timestamps, cuts_per_10s, silence/speech stats, loudness
  - report.md   : crisp summary for quick agent or human reading
  - frames/     : evenly spaced + post-cut JPEG frames so an agent can inspect fonts, captions & emojis

Usage:
  python3 analyze_ref.py competitor.mp4 --out-dir ref-study/comp-1/
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import statistics
import subprocess
import sys
from pathlib import Path


def require_bin(name: str) -> str:
    path = shutil.which(name)
    if not path:
        raise RuntimeError(f"Required binary not found in PATH: {name}")
    return path


def run_capture(cmd: list[str]) -> tuple[str, str]:
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"{Path(cmd[0]).name} failed ({proc.returncode}): {(proc.stderr or '').strip()[-500:]}")
    return proc.stdout or "", proc.stderr or ""


def probe_video(path: Path) -> dict:
    ffprobe = require_bin("ffprobe")
    stdout, _ = run_capture([ffprobe, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)])
    data = json.loads(stdout)
    streams = data.get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video"), {})
    a = next((s for s in streams if s.get("codec_type") == "audio"), None)
    num, _, den = str(v.get("r_frame_rate", "30/1")).partition("/")
    fps = round(float(num) / float(den or 1), 3) if num else 30.0
    return {
        "duration_s": round(float(data.get("format", {}).get("duration") or 0.0), 3),
        "width": int(v.get("width") or 0),
        "height": int(v.get("height") or 0),
        "fps": fps,
        "has_audio": a is not None,
    }


def detect_cuts(path: Path, scene_threshold: float) -> list[float]:
    ffmpeg = require_bin("ffmpeg")
    _, stderr = run_capture([
        ffmpeg, "-hide_banner", "-i", str(path),
        "-vf", f"select='gt(scene,{scene_threshold})',showinfo",
        "-an", "-f", "null", "-",
    ])
    times = [round(float(m.group(1)), 3) for m in re.finditer(r"pts_time:(\d+(?:\.\d+)?)", stderr)]
    deduped: list[float] = []
    for t in times:
        if t > 0.15 and (not deduped or t - deduped[-1] >= 0.25):
            deduped.append(t)
    return deduped


def detect_silences(path: Path, noise_db: float, min_silence_s: float) -> list[dict]:
    ffmpeg = require_bin("ffmpeg")
    _, stderr = run_capture([
        ffmpeg, "-hide_banner", "-i", str(path),
        "-af", f"silencedetect=noise={noise_db}dB:d={min_silence_s}",
        "-vn", "-f", "null", "-",
    ])
    silences: list[dict] = []
    current_start: float | None = None
    for line in stderr.splitlines():
        m_start = re.search(r"silence_start:\s*(-?[\d.]+)", line)
        if m_start:
            current_start = max(0.0, float(m_start.group(1)))
            continue
        m_end = re.search(r"silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)", line)
        if m_end:
            end_s = float(m_end.group(1))
            dur_s = float(m_end.group(2))
            start_s = current_start if current_start is not None else max(0.0, end_s - dur_s)
            silences.append({"start_s": round(start_s, 3), "end_s": round(end_s, 3), "duration_s": round(dur_s, 3)})
            current_start = None
    return silences


def measure_loudness(path: Path) -> dict | None:
    ffmpeg = require_bin("ffmpeg")
    try:
        _, stderr = run_capture([ffmpeg, "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"])
    except RuntimeError:
        return None
    summary = stderr[stderr.rfind("Summary:") :]
    lufs = re.search(r"I:\s+(-?[\d.]+) LUFS", summary)
    peak = re.search(r"Peak:\s+(-?[\d.]+) dBFS", summary)
    if not lufs:
        return None
    return {"lufs": round(float(lufs.group(1)), 1), "true_peak_db": round(float(peak.group(1)), 1) if peak else None}


def extract_frames(path: Path, timestamps: list[float], out_dir: Path, width: int = 540) -> list[dict]:
    ffmpeg = require_bin("ffmpeg")
    out_dir.mkdir(parents=True, exist_ok=True)
    saved: list[dict] = []
    for idx, t in enumerate(timestamps, 1):
        dest = out_dir / f"frame_{idx:02d}_{t:06.2f}s.jpg"
        run_capture([
            ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
            "-ss", f"{t:.3f}", "-i", str(path),
            "-frames:v", "1", "-vf", f"scale={width}:-2", "-q:v", "4",
            str(dest),
        ])
        if dest.exists():
            saved.append({"at_s": round(t, 2), "file": str(dest)})
    return saved


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Analyze competitor UGC video pacing, cuts, silences, and frames.")
    parser.add_argument("video", help="Path to competitor reference video")
    parser.add_argument("--out-dir", default="ref-study", help="Output folder (default: ref-study)")
    parser.add_argument("--frames", type=int, default=10, help="Target number of visual frames to extract (default: 10)")
    parser.add_argument("--scene-threshold", type=float, default=0.30, help="ffmpeg scene change threshold (default: 0.30)")
    parser.add_argument("--noise-db", type=float, default=-35.0, help="Silence threshold in dB (default: -35.0)")
    parser.add_argument("--min-silence", type=float, default=0.25, help="Minimum silence duration in seconds (default: 0.25)")
    args = parser.parse_args(argv)

    video = Path(args.video).resolve()
    if not video.is_file():
        raise FileNotFoundError(f"Video not found: {video}")

    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    info = probe_video(video)
    dur = max(info["duration_s"], 0.1)
    cuts = detect_cuts(video, args.scene_threshold)
    boundaries = [0.0, *cuts, dur]
    shot_lengths = [round(boundaries[i + 1] - boundaries[i], 3) for i in range(len(boundaries) - 1) if boundaries[i + 1] - boundaries[i] > 0.05]

    silences = detect_silences(video, args.noise_db, args.min_silence) if info["has_audio"] else []
    total_silence = round(sum(s["duration_s"] for s in silences), 3)
    speech_ratio = round(max(0.0, 1.0 - total_silence / dur), 3) if info["has_audio"] else 0.0
    loudness = measure_loudness(video) if info["has_audio"] else None

    target_n = max(4, min(args.frames, 24))
    uniform = [round(((i + 0.5) / target_n) * dur, 2) for i in range(target_n)]
    post_cuts = [round(min(dur - 0.1, c + 0.2), 2) for c in cuts]
    merged: list[float] = []
    for t in sorted(set(post_cuts + uniform)):
        if not merged or t - merged[-1] >= max(0.4, dur / (target_n * 1.6)):
            merged.append(t)
    if len(merged) > target_n:
        step = len(merged) / target_n
        merged = [merged[int(i * step)] for i in range(target_n)]

    frames = extract_frames(video, merged, out_dir / "frames")

    pacing = {
        "source": str(video),
        "video": info,
        "loudness": loudness,
        "cuts": {
            "count": len(cuts),
            "timestamps_s": cuts,
            "cuts_per_10s": round((len(cuts) / dur) * 10.0, 2),
            "avg_shot_s": round(statistics.mean(shot_lengths), 2) if shot_lengths else round(dur, 2),
            "median_shot_s": round(statistics.median(shot_lengths), 2) if shot_lengths else round(dur, 2),
            "shot_lengths_s": shot_lengths,
        },
        "silences": {
            "count": len(silences),
            "total_silence_s": total_silence,
            "speech_ratio": speech_ratio,
            "avg_pause_s": round(statistics.mean(s["duration_s"] for s in silences), 3) if silences else 0.0,
            "max_pause_s": round(max((s["duration_s"] for s in silences), default=0.0), 3),
            "events": silences,
        },
        "frames": frames,
    }

    pacing_path = out_dir / "pacing.json"
    pacing_path.write_text(json.dumps(pacing, indent=2) + "\n", encoding="utf-8")

    report = "\n".join([
        f"# Reference Pacing Study — {video.name}",
        "",
        f"- **Specs:** {info['width']}x{info['height']} @ {info['fps']} fps · **Duration:** {info['duration_s']}s",
        f"- **Loudness:** {loudness['lufs']} LUFS / {loudness['true_peak_db']} dBTP" if loudness else "- **Loudness:** n/a (no audio)",
        f"- **Cut cadence:** {pacing['cuts']['count']} cuts ({pacing['cuts']['cuts_per_10s']} cuts / 10s) · avg shot {pacing['cuts']['avg_shot_s']}s (median {pacing['cuts']['median_shot_s']}s)",
        f"- **Speech density:** {int(speech_ratio * 100)}% voiced · {len(silences)} pauses >= {args.min_silence}s (avg {pacing['silences']['avg_pause_s']}s, max {pacing['silences']['max_pause_s']}s)",
        "",
        "## Extracted Frames (inspect for caption font, placement, stroke & emojis)",
        "",
        *[f"- `{f['at_s']:05.2f}s` — `{Path(f['file']).name}`" for f in frames],
        "",
    ])
    report_path = out_dir / "report.md"
    report_path.write_text(report, encoding="utf-8")
    print(f"Wrote {pacing_path}")
    print(f"Wrote {report_path}")
    print(f"Extracted {len(frames)} frames into {out_dir / 'frames'}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as exc:
        print(f"analyze_ref error: {exc}", file=sys.stderr)
        sys.exit(1)
