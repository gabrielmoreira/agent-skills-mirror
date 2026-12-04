"""Edit the latest raw take (raw/<stamp>.webm + .marks.json from record.cjs) into the deck's demo video, driven by edit.json.

Timeline
- real time, except the slow part (e.g. ask -> answer done): fast-forward at an adaptive speed, labelled on screen
- act captions at the bottom (1 · Ground, 2 · Measure, 3 · Govern)
- stops: freeze the frame, zoom smoothly on a region, show a title + explanation panel and a PAUSE badge, hold, continue
Outputs: the MP4 (1600x900, H.264, silent) and chapters.json (time of each stop: the deck auto-pauses there).
Run: python edit.py [raw/<take>.webm]      then set deck.json "demo.ffWindow" to the printed fast-forward window.
"""
import json, math, pathlib, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
C = json.loads((HERE / "edit.json").read_text(encoding="utf-8"))
take = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else sorted((HERE / "raw").glob("*.webm"))[-1]
M = {m["name"]: m["t"] for m in json.loads(take.with_suffix(".marks.json").read_text(encoding="utf-8"))["marks"]}
OUT = HERE / C["out"]
FONT, FONT_R = C["fonts"]["bold"], C["fonts"]["regular"]
FPS, HOLD, ZOOM_IN = 30, float(C.get("hold", 6.0)), 0.8
TXT = HERE / "_txt"
TXT.mkdir(exist_ok=True)
_n = [0]


def txtf(text):
    """drawtext textfile= (avoids escaping quotes, colons and commas)."""
    _n[0] += 1
    f = TXT / f"t{_n[0]}.txt"
    f.write_text(text, encoding="utf-8")
    return "textfile='" + str(f).replace("\\", "/").replace(":", "\\:") + "'"


FF = C.get("fastForward")
end = M[C.get("end", "end")]
if FF:
    a, b = M[FF["from"]] + FF.get("fromOffset", 0), M[FF["to"]] + FF.get("toOffset", 0)
    SPEED = max(FF.get("minSpeed", 4), math.ceil((b - a) / FF.get("targetSeconds", 20)))
else:
    a = b = 0
    SPEED = 1
FOCUS = [(M[s["at"]] + s.get("offset", 0), s["x"], s["y"], s["w"], s["title"], s["text"]) for s in C["stops"]]

cuts = sorted([(f[0], f) for f in FOCUS], key=lambda x: x[0])
points = sorted(set(([a, b] if FF else []) + [c[0] for c in cuts]))
segs, t = [], 0.0
for p in points:
    if p > t:
        segs.append(("play", t, p, SPEED if FF and a <= t < b else 1))
        t = p
    for f in [c[1] for c in cuts if abs(c[0] - p) < 1e-6]:
        segs.append(("focus",) + f)
if end > t:
    segs.append(("play", t, end, 1))

filters, labels, out_t, chapters, ff_window = [], [], 0.0, [], None
for i, s in enumerate(segs):
    if s[0] == "play":
        _, t0, t1, sp = s
        filters.append(f"[0:v]trim={t0:.3f}:{t1:.3f},setpts=(PTS-STARTPTS)/{sp},fps={FPS}[s{i}]")
        dur = (t1 - t0) / sp
        if sp > 1:
            ff_window = (out_t, out_t + dur, round(t1 - t0))
        out_t += dur
    else:
        _, tf, x, y, w, title, text = s
        n_in, n = int(ZOOM_IN * FPS), int(HOLD * FPS)
        pe = f"(1-pow(1-min(1,on/{n_in}),3))"  # ease-out
        ww = f"(3200-(3200-{2 * w})*{pe})"
        zp = f"zoompan=z='3200/{ww}':x='{2 * x}*{pe}':y='{2 * y}*{pe}':d={n}:s=1600x900:fps={FPS}"
        box = (f"drawbox=x=0:y=ih-150:w=iw:h=150:color=0x03042a@0.88:t=fill:enable='gte(t,{ZOOM_IN})',"
               f"drawtext=fontfile='{FONT}':{txtf(title)}:fontsize=40:fontcolor=0x5fe08a:x=48:y=h-128:enable='gte(t,{ZOOM_IN})',"
               f"drawtext=fontfile='{FONT_R}':{txtf(text)}:fontsize=34:fontcolor=white:x=48:y=h-74:enable='gte(t,{ZOOM_IN})',"
               f"drawtext=fontfile='{FONT}':{txtf('PAUSE')}:fontsize=22:fontcolor=0xffc83d:box=1:boxcolor=0x000000@0.6:boxborderw=10:x=w-tw-30:y=26")
        filters.append(f"[0:v]trim=start={tf:.3f}:duration=0.2,setpts=PTS-STARTPTS,select='eq(n\\,0)',scale=3200:1800,{zp},{box},setsar=1[s{i}]")
        chapters.append({"t": round(out_t + ZOOM_IN + 0.3, 2), "title": title, "text": text})
        out_t += HOLD
    labels.append(f"[s{i}]")


def out_time(raw):
    tt = 0.0
    for s in segs:
        if s[0] == "play":
            _, t0, t1, sp = s
            if raw <= t1:
                return tt + max(0, raw - t0) / sp
            tt += (t1 - t0) / sp
        elif s[1] < raw:
            tt += HOLD
    return tt


focus_spans, tt = [], 0.0
for s in segs:
    if s[0] == "play":
        tt += (s[2] - s[1]) / s[3]
    else:
        focus_spans.append((tt, tt + HOLD))
        tt += HOLD
not_focus = "*".join(f"not(between(t,{f0:.2f},{f1:.2f}))" for f0, f1 in focus_spans) or "1"
draws = []
for act in C.get("acts", []):
    t0, t1 = out_time(M[act["from"]]), (out_t if act["to"] == "END" else out_time(M[act["to"]]))
    draws.append(f"drawtext=fontfile='{FONT}':{txtf(act['text'])}:fontsize=30:fontcolor=white:box=1:boxcolor=0x0a0c52@0.85:"
                 f"boxborderw=16:x=36:y=812:enable='{not_focus}*between(t,{t0:.2f},{t1:.2f})'")
if ff_window:
    f0, f1, rs = ff_window
    draws.append(f"drawtext=fontfile='{FONT}':{txtf(f'FAST-FORWARD x{SPEED}  ·  real time {rs} s')}:fontsize=28:fontcolor=0xffc83d:"
                 f"box=1:boxcolor=0x000000@0.6:boxborderw=12:x=w-tw-36:y=812:enable='between(t,{f0:.2f},{f1:.2f})'")
fc = ";".join(filters) + ";" + "".join(labels) + f"concat=n={len(labels)}:v=1:a=0,format=yuv420p" + ("," + ",".join(draws) if draws else "") + "[out]"
(HERE / "edit.filter.txt").write_text(fc, encoding="utf-8")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(take), "-/filter_complex", str(HERE / "edit.filter.txt"), "-map", "[out]",
                "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-movflags", "+faststart", str(OUT)], check=True)
(HERE / C["chapters"]).write_text(json.dumps(chapters, indent=2, ensure_ascii=False), encoding="utf-8")
print(OUT.name, OUT.stat().st_size // 1024, "KB | stops:", [c["t"] for c in chapters],
      "| fast-forward window (deck.json demo.ffWindow):", [round(ff_window[0], 1), round(ff_window[1], 1)] if ff_window else None)
