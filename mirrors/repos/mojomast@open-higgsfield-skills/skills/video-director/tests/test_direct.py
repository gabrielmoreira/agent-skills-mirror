#!/usr/bin/env python3
"""Offline tests for direct.py and film-assembly. No ComfyUI and no GPU; the assembly test needs ffmpeg.

  python tests/test_direct.py
"""
import copy, json, os, re, shutil, subprocess, sys, tempfile

T = os.path.dirname(os.path.abspath(__file__)); SKILL = os.path.dirname(T); SKILLS = os.path.dirname(SKILL)
sys.path.insert(0, os.path.join(SKILL, "scripts"))
import direct as d

EX = os.path.join(SKILL, "references", "examples"); ROUTES = d.load_routes(); OK = []
W = tempfile.mkdtemp(prefix="vd-test-")


def check(cond, msg): print(("PASS " if cond else "FAIL ") + msg); OK.append(bool(cond))
def example(name): return json.load(open(os.path.join(EX, name + ".manifest.json")))


class Fake(d.Runner):
    """Runner whose renders, judge and shell are recorded instead of executed."""
    def __init__(s, m, judge=None):
        p = os.path.join(W, "m.json"); json.dump(m, open(p, "w")); super().__init__(p, "http://x", False, ROUTES)
        os.makedirs(s.work, exist_ok=True); s.calls, s.cmds, s._judge = [], [], judge or (lambda n: {"verdict": "pass", "scores": {"identity": 5}}); s.nj = 0
        d.apply_tier(s.m)
    def render(s, rid, values, label, out): s.calls.append((rid, values)); s.m["cost"]["renders"] += 1; return f"r{len(s.calls)}.mp4"
    def judge(s, *a): s.nj += 1; return s._judge(s.nj)
    def sh(s, cmd, label): s.cmds.append([str(c) for c in cmd]); return {"pass": True}
    def length(s, media): return 5.17


# ---- routing, licences
check(not d.check_routes(ROUTES), "every route resolves to a skill, workflow and node")
lic = d.LICENSES
check(all(r in ROUTES for r in lic["routes"]) and all(f in lic["families"] for fs in lic["routes"].values() for f in fs), "licence table names real routes and families")
h3 = [r for r in ROUTES.values() if "H3" in r["requires"]]
check(h3 and all(any(f.startswith("minimax-h3") for f in lic["routes"].get(r["id"], [])) for r in h3), "every H3 route is licence-gated")
B = {"commercial_use": False}
check(d.license_check("video.h3", B)[0], "H3 is blocked while the territory is unknown")
check(all(d.license_check("video.h3", {**B, "territory": t})[0] for t in ("US", "GB", "uk", "KR", "FR", "de")), "H3 is blocked in US, UK, KR and EU countries")
check(not d.license_check("video.h3", {**B, "territory": "CA"})[0], "H3 is allowed in Canada")
check(d.license_check("still.flux2_9b", {"commercial_use": True})[0] and not d.license_check("still.flux2_9b", B)[0], "non-commercial weights are blocked only for commercial work")
check(d.license_check("video.i2v", {"commercial_use": True, "annual_revenue_usd": 2e7})[0] and d.license_check("video.i2v", {"commercial_use": True})[1], "revenue cap: over is blocked, unknown is a note")
m = example("story-short-30s")
check(d.resolve(ROUTES, "vfx.swap", m)[0] == "vfx.swap_ltx", "H3 swap falls back to LTX without a territory")
check(d.resolve(ROUTES, "still.klein", {**m, "brief": {**m["brief"], "commercial_use": True, "annual_revenue_usd": 6e6}})[0] == "still.flux2_4b", "large companies fall back to Apache-2.0 stills")

# ---- frames and prompt layout
check([d.frames_lattice(x, 24, "17k+5") for x in (5, 10, 15)] == [124, 243, 362], "H3 frames follow 17k+5")
check(d.frames_lattice(5, 24) == 121 and d.frames_lattice(5, 16, "4n+1") == 81 and d.frames_lattice(3, 24, "17k+5", 124) == 124, "LTX, Wan and minimum frame rules")
sc = d.sidecar(ROUTES["video.h3"]); p = d.model_prompt("She turns.", sc, {"sfx": "wind"})
check(p.startswith("For the target video") and "[Shot 1] She turns." in p and "overall_soundscape: wind" in p and d.model_prompt(p, sc, {}) == p, "H3 prompt layout is added once")
j = {}; d.fit_model(j, sc, {"duration_s": 4}, "9:16"); check((j["width"], j["height"], j["frames"]) == (768, 1344, 124), "H3 uses its own canvas and minimum length")
m2 = example("story-short-30s"); m2["shots"][5]["video"]["route"] = "video.i2v_se"
check(any("end frame" in e for e in d.rules(m2, ROUTES)), "a first/last-frame route without an end frame is rejected")

# ---- stills: identity repair
m = example("story-short-30s"); m["shots"] = m["shots"][1:2]; sh = m["shots"][0]; cast = m["bible"]["cast"][0]; cast["ref_image"] = "mara.png"; sh["cast"] = [cast["id"]]
r = Fake(m, lambda n: {"verdict": "retry", "scores": {"identity": 1, "style": 5}, "issues": ["hair differs"], "fix": "x"} if n == 1 else {"verdict": "pass", "scores": {"identity": 5}})
r.stills(); rid, v = r.calls[1]
check(rid == "fix.identity" and v["image"] == "r1.mp4" and v["ref_image"] == "mara.png", "a low identity score edits the still against the cast reference")
check(r.m["shots"][0]["still"]["approved"] == "r2.mp4", "the repaired still is approved")

# ---- video: best attempt wins
m = example("story-short-30s"); m["shots"] = m["shots"][:1]; m["shots"][0]["still"]["approved"] = "s.png"
r = Fake(m, lambda n: {"verdict": "retry", "scores": {"identity": 2.9 if n <= 3 else 1}}); r.videos()
check(len(r.calls) == 2 and r.m["shots"][0]["video"]["approved"] == "r1.mp4", "when retries run out the best take is kept, not the last")

# ---- budget
m = example("story-short-30s"); m["caps"].pop("max_gpu_minutes"); m["target"]["budget"]["max_gpu_minutes"] = 1; m["cost"]["actual_gpu_minutes"] = 2
check(not Fake(m).budget_ok("x"), "the target budget stops renders even without caps.max_gpu_minutes")

# ---- continuity, audio, assembly
m = example("product-spot-15s"); m["shots"][2]["video"]["keep_audio"] = True
for i, s in enumerate(m["shots"]): s["video"].update(approved=f"v{i}.mp4", status="done")
r = Fake(m); r.continuity(); r.audio(); r.assemble(); cmd = next(c for c in r.cmds if c[1].endswith("assemble.py"))
arg = lambda k, n=1: cmd[cmd.index(k) + 1:cmd.index(k) + 1 + n]
nc = cmd.index("--aspect") - cmd.index("--clips") - 1; durs = [float(x) for x in arg("--durations", nc)]
check(nc == len(m["shots"]) + 1 and abs(sum(durs) - 15) < 1e-6, "the generated transition is in the cut and the film keeps its length")
check(cmd.count("--voice") == sum(bool(s.get("narration")) for s in m["shots"]), "each narration line is placed separately")
at = [float(re.split("[@:]", cmd[i + 1])[0]) for i, c in enumerate(cmd) if c == "--voice"]
check(at == [round(s["start_s"] + 0.1, 3) for s in m["shots"] if s.get("narration")], "narration starts with its shot")
check(cmd.count("--sfx") == 1 and arg("--sfx")[0].startswith("8.000:"), "sound effects reach the mix, on their shot")
check(arg("--lut")[0].endswith("scifi_cyan.cube"), "the bible LUT is applied")
check(arg("--keep-audio") == ["3"], "keep_audio points at the right clip after a transition is inserted")
music = next(v for rid, v in r.calls if rid.startswith("audio.music"))
check(music["seconds"] == 17, "music covers the film")

# ---- real render() argument building
m = example("story-short-30s"); r = d.Runner.__new__(d.Runner); r.path = os.path.join(W, "m.json"); r.url, r.dry, r.routes, r.m, r.step, r.work = "u", True, ROUTES, m, 0, W
got = []; r.sh = lambda cmd, label: got.append(cmd) or {"files": ["f"]}
r.render("audio.voice", {"text": "Hi", "seconds": 120}, "vo", W); check("1.audio_prompt=null" in got[-1] and "5.duration=120" in got[-1], "voiceover without a voice clip drops the missing reference and the 40 s cut")
r.render("audio.music", {"lyrics": "[instrumental]", "tags": "piano"}, "mu", W); check("3.value=" in got[-1], "[instrumental] becomes empty lyrics for ACE Music Flash")
sys.path.insert(0, os.path.join(SKILLS, "comfyui-connect", "scripts")); import comfy_client
wf = comfy_client.load_workflow(os.path.join(SKILLS, "voiceover", "workflows", "voice_chatterbox_multilingual.api.json"), ["1.audio_prompt=null"])
check("audio_prompt" not in wf["1"]["inputs"], "comfy_client --set X=null disconnects an input")

# ---- final gate
m = example("story-short-30s"); m["gates"]["final"] = "human"
for k in ("preflight", "bible", "plan", "stills", "video", "continuity", "audio", "post", "assembly"): m["stages"][k] = "done"
r = Fake(m); check(r.run() == 3 and r.m["stages"]["critique"] != "done", "the final gate stops before the report")

# ---- assembly for real
if shutil.which("ffmpeg"):
    ff = ["ffmpeg", "-y", "-loglevel", "error"]
    for i in (0, 1): subprocess.run(ff + ["-f", "lavfi", "-i", "testsrc2=size=320x192:rate=24:duration=5.17", "-f", "lavfi", "-i", f"sine=f={300 + i * 200}:duration=5.17", "-shortest", f"{W}/c{i}.mp4"], check=True)
    subprocess.run(ff + ["-f", "lavfi", "-i", "sine=f=900:duration=1", f"{W}/v.wav"], check=True)
    out = f"{W}/film.mp4"
    a = subprocess.run([sys.executable, os.path.join(SKILLS, "film-assembly", "scripts", "assemble.py"), "--clips", f"{W}/c0.mp4", f"{W}/c1.mp4", "--durations", "5", "4", "--ins", "0", "1",
                        "--voice", f"0.1:{W}/v.wav", "--sfx", f"5:{W}/v.wav", "--music", f"{W}/v.wav", "--keep-audio", "1", "--lut", os.path.join(d.LUTS, "noir.cube"), "--out", out, "--run"], capture_output=True, text=True)
    n = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,duration", "-of", "csv=p=0", out], capture_output=True, text=True).stdout.split()
    check(a.returncode == 0 and len(n) == 2 and all(abs(float(x.split(",")[1]) - 9) < 0.05 for x in n), f"assemble: picture and sound are both 9 s {n or a.stderr[-300:]}")

shutil.rmtree(W); print(f"\n{sum(OK)}/{len(OK)} checks passed"); sys.exit(0 if all(OK) else 1)
