#!/usr/bin/env python3
"""Assemble a film from shot clips + narration + music + effects with ffmpeg (stdlib only).
Prints the ffmpeg command; add --run to execute it (needs ffmpeg/ffprobe on PATH).

  python assemble.py --clips s01.mp4 s02.mp4 s03.mp4 --narration vo.wav \
      --music bed.mp3 --aspect 16:9 --xfade 0.4 --out film.mp4 [--beats beats.txt] [--run]

Timing: each clip is cut to its --durations value (and starts at its --ins value), so models that round clip length
up to a frame grid (LTX 8n+1, H3 17k+5) cannot push later shots, narration or captions out of sync.
--voice START:FILE and --sfx START:FILE place a line or an effect at a time in the film (repeatable).
--keep-audio lists clip indexes (0-based) whose own soundtrack stays in the mix (LTX-2.5 and H3 make synced audio).
--lut applies a .cube grade, blended by --lut-mix. The mix is loudness-normalised to --lufs (0 turns that off).

--beats: a text file of beat times in seconds (one per line, e.g. from a beat
tracker). Crossfades are snapped to the nearest beat: idea adapted from
jalajbhandula/motionfield beat-cut recipe (MIT); see NOTICE.
Music is ducked under narration with sidechaincompress.
"""
# Web-safe H.264: 4:2:0 + High profile play in browsers, GitHub and Discord; faststart moves the index up front.
WEB_SAFE = ["-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart"]
import argparse, json, shlex, subprocess

SIZES = {"9:16": (1080, 1920), "1:1": (1080, 1080), "16:9": (1920, 1080), "4:5": (1080, 1350)}
AFMT = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    return float(json.loads(out)["format"]["duration"])


def has_audio(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", path],
                       capture_output=True, text=True)
    return bool(r.stdout.strip())


def snap(t, beats):
    return min(beats, key=lambda b: abs(b - t)) if beats else t


def placed(spec):
    """START:FILE, or START@TEMPO:FILE to speed a line up slightly."""
    head, _, path = spec.partition(":")
    at, _, tempo = head.partition("@")
    if not path: raise SystemExit(f"expected START:FILE, got {spec!r}")
    return float(at), float(tempo or 1), path


def build(a, durations):
    W, H = SIZES[a.aspect]
    n = len(a.clips); ins = a.ins or [0.0] * n
    if len(durations) != n or len(ins) != n: raise SystemExit("--durations and --ins need one value per clip")
    beats = [float(x) for x in open(a.beats).read().split()] if a.beats else []
    inputs, filt = [], []

    def add(*args):
        inputs.extend(args); return inputs.count("-i") - 1

    for i, c in enumerate(a.clips):
        add("-i", c)
        # tpad holds the last frame if a clip is shorter than planned; trim then makes the length exact
        filt.append(f"[{i}:v]scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},setsar=1,"
                    f"fps={a.fps},trim=start={ins[i]:.3f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={durations[i]:.3f},"
                    f"trim=duration={durations[i]:.3f},settb=AVTB,format=yuv420p[v{i}]")
    cur, t, starts = "v0", durations[0], [0.0]
    for i in range(1, n):
        if a.xfade > 0:
            off = max(0.0, min(snap(t, beats), t) - a.xfade)
            filt.append(f"[{cur}][v{i}]xfade=transition=fade:duration={a.xfade:.3f}:offset={off:.3f}[j{i}]")
            starts.append(off); t = off + durations[i]
        else:
            filt.append(f"[{cur}][v{i}]concat=n=2:v=1:a=0,settb=AVTB[j{i}]"); starts.append(t); t += durations[i]
        cur = f"j{i}"
    total = t
    if a.lut:
        lut = a.lut.replace("\\", "/").replace("'", r"\'").replace(":", r"\:")
        filt.append(f"[{cur}]format=gbrp,split=2[ga][gb];[gb]lut3d=file='{lut}'[gc];"
                    f"[ga][gc]blend=all_mode=normal:all_opacity={1 - a.lut_mix:.3f},format=yuv420p[graded]")
        cur = "graded"

    # ---- sound: speech bus (ducks the music), effects, clips' own audio, music
    def at(idx, start, extra, label):
        ms = int(round(start * 1000)); filt.append(f"[{idx}:a]{AFMT},{extra}adelay={ms}:all=1[{label}]"); return f"[{label}]"

    def mix(labels, out):
        filt.append("".join(labels) + (f"amix=inputs={len(labels)}:duration=longest:normalize=0" if len(labels) > 1 else "anull") + f"[{out}]")

    speech, rest = [], []
    if a.narration: speech.append(at(add("-i", a.narration), 0, "", "nar"))
    for k, s in enumerate(a.voice):
        st, tempo, path = placed(s); speech.append(at(add("-i", path), st, f"atempo={tempo:.3f}," if tempo != 1 else "", f"vo{k}"))
    for k, s in enumerate(a.sfx):
        st, _, path = placed(s); rest.append(at(add("-i", path), st, f"volume={a.sfx_gain},", f"fx{k}"))
    for i in a.keep_audio:
        d = durations[i]; f = min(0.05, d / 4)  # short fades stop clicks at the cuts
        rest.append(at(i, starts[i], f"atrim=start={ins[i]:.3f}:duration={d:.3f},asetpts=PTS-STARTPTS,volume={a.clip_gain},"
                                     f"afade=t=in:d={f:.3f},afade=t=out:st={d - f:.3f}:d={f:.3f},", f"ca{i}"))
    if a.music:
        m = add("-stream_loop", "-1", "-i", a.music)
        filt.append(f"[{m}:a]{AFMT},volume={a.music_gain},atrim=0:{total:.3f}[mus]")
    if speech:
        mix(speech, "speech")
        if a.music:  # apad: without it the ducking (and the music) would stop when the last line ends
            filt.append(f"[speech]asplit=2[vo][sc0];[sc0]apad=whole_dur={total:.3f}[sc];"
                        "[mus][sc]sidechaincompress=threshold=0.05:ratio=8:attack=20:release=400[duck]")
            rest += ["[vo]", "[duck]"]
        else: rest.append("[speech]")
    elif a.music: rest.append("[mus]")
    amap = []
    if rest:
        mix(rest, "bus")
        norm = f"loudnorm=I={a.lufs}:TP=-1.5:LRA=11,aresample=48000," if a.lufs else ""
        filt.append(f"[bus]{norm}apad=whole_dur={total:.3f},atrim=0:{total:.3f},afade=t=out:st={max(0, total - 1.5):.3f}:d=1.5[aout]")
        amap = ["-map", "[aout]"]
    return (["ffmpeg", "-hide_banner", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", f"[{cur}]", *amap,
             "-t", f"{total:.3f}", "-c:v", "libx264", "-crf", "16", "-preset", "medium", *WEB_SAFE, "-c:a", "aac", "-b:a", "192k",
             a.out])


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--clips", nargs="+", required=True); p.add_argument("--narration"); p.add_argument("--music")
    p.add_argument("--voice", action="append", default=[], metavar="START[@TEMPO]:FILE"); p.add_argument("--sfx", action="append", default=[], metavar="START:FILE")
    p.add_argument("--keep-audio", nargs="*", type=int, default=[], metavar="CLIP_INDEX")
    p.add_argument("--clip-gain", type=float, default=0.8); p.add_argument("--sfx-gain", type=float, default=0.7)
    p.add_argument("--music-gain", type=float, default=0.35); p.add_argument("--lufs", type=float, default=-14.0)
    p.add_argument("--lut"); p.add_argument("--lut-mix", type=float, default=0.6)
    p.add_argument("--aspect", default="16:9", choices=SIZES)
    p.add_argument("--fps", type=int, default=24); p.add_argument("--xfade", type=float, default=0.0)
    p.add_argument("--beats"); p.add_argument("--durations", nargs="*", type=float, help="seconds of each clip to use; default is the probed length")
    p.add_argument("--ins", nargs="*", type=float, help="where each clip starts, in seconds (default 0)")
    p.add_argument("--out", default="film.mp4"); p.add_argument("--run", action="store_true")
    a = p.parse_args()
    if a.run:
        a.keep_audio = [i for i in a.keep_audio if has_audio(a.clips[i])]
    d = a.durations or [probe(c) - (a.ins[i] if a.ins else 0) for i, c in enumerate(a.clips)]
    cmd = build(a, d)
    print(" ".join(shlex.quote(x) for x in cmd))
    if a.run:
        subprocess.run(cmd, check=True)


if __name__ == "__main__":
    main()
