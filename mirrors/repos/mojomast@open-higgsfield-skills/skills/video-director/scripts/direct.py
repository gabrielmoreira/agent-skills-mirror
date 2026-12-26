#!/usr/bin/env python3
"""video-director driver (Python stdlib only).

Chains the collection's per-skill scripts (comfy_client.py, preflight.py,
judge.py, assemble.py, make_srt.py) around ONE resumable production manifest,
enforcing tiers, gates and caps. Every step updates the manifest, so a killed
run resumes where it stopped. Steps whose status is "done" are skipped.

  python direct.py routes                              # parsed routing table
  python direct.py validate manifest.json              # schema + routing + LTX/caps rules
  python direct.py tier manifest.json                  # pick draft/standard/max from VRAM, preflight, budget
  python direct.py licenses manifest.json              # licence terms of the planned routes, and what gets skipped
  python direct.py run manifest.json --dry-run         # print the full plan; NO network, NO subprocess
  python direct.py run manifest.json --url $COMFY_URL  # execute (resumable)
  python direct.py approve manifest.json plan          # pass a human gate (bible|plan|spend|final)
  python direct.py package --target google-colab manifest.json         # Google Colab bundle + notebook
  python direct.py run manifest.json --target google-colab --url $TUNNEL # drive a Google Colab ComfyUI

Env: COMFY_URL, VLM_ENDPOINT, VLM_MODEL (judge). Nothing here calls a closed API.
"""
import argparse, json, math, os, re, shlex, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HERE)
SKILLS = os.path.dirname(SKILL)
ROUTING = os.path.join(SKILL, "references", "routing.md")
SCHEMA = os.path.join(SKILL, "references", "manifest.schema.json")
LICENSES = json.load(open(os.path.join(SKILL, "references", "model-licenses.json")))
LUTS = os.path.join(SKILLS, "camera-lens-lut", "assets", "comfyui-backlot", "luts")

# Tier presets. width/height are the LTX two-pass *base* latent (final = 2x).
TIERS = {
    "draft":    {"min_vram": 16, "still_route": "still.klein", "video_route": "video.i2v", "still_wh": (1024, 576), "video_wh": (512, 288),
                 "caps": {"still_retries": 1, "still_variants": 1, "video_retries": 0, "continuity_regens": 0, "pass_mean": 3.0, "pass_min": 2},
                 "transition": "transition.cut", "upscale": False, "grade": False},
    "standard": {"min_vram": 24, "still_route": "still.klein", "video_route": "video.i2v", "still_wh": (1280, 704), "video_wh": (640, 352),
                 "caps": {"still_retries": 2, "still_variants": 1, "video_retries": 1, "continuity_regens": 1, "pass_mean": 3.5, "pass_min": 3},
                 "transition": "transition.cut", "upscale": False, "grade": True},
    "max":      {"min_vram": 40, "still_route": "still.klein_base", "video_route": "video.dfr", "still_wh": (1280, 704), "video_wh": (768, 448),
                 "caps": {"still_retries": 3, "still_variants": 2, "video_retries": 2, "continuity_regens": 2, "pass_mean": 4.0, "pass_min": 3},
                 "transition": "transition.flf", "upscale": True, "grade": True},
}
ORDER = ["draft", "standard", "max"]
# Seconds per render on a 24 GB-class GPU. PLACEHOLDER ASSUMPTIONS (unverified); override in manifest.cost.rates_s_per_render.
RATES = {"still": 20, "still.klein_base": 70, "still-fix": 30, "video": 180, "video@max": 420, "video@draft": 90,
         "qa": 8, "audio": 40, "post": 60, "transition": 360, "vfx": 300, "video-fix": 300}
TRANSITION_S = 2  # length of a generated bridge between two shots
STATIC = re.compile(r"\b(static|locked|tripod|still camera|no camera move)\b", re.I)


# ---------------------------------------------------------------- routing
def load_routes(path=ROUTING):
    routes, header = {}, None
    for line in open(path):
        if not line.startswith("| "):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) != 9:
            continue
        if cells[0] == "id":
            header = cells; continue
        if header is None or set(cells[0]) <= set("-"):
            continue
        r = dict(zip(header, cells))
        inputs = {}
        if r["inputs"] not in ("-", ""):
            for pair in r["inputs"].split("; "):
                role, _, targets = pair.partition("=")
                inputs[role.strip()] = [t.strip() for t in targets.split(",")]
        r["inputs"] = inputs
        r["tiers"] = ORDER if r["tiers"] == "*" else [t for t in r["tiers"].split(",") if t and t != "-"]
        routes[r["id"]] = r
    return routes


PH = re.compile(r"\{\{([A-Z_]+)\}\}")


def sidecar(r):
    """Optional workflows/<file>.defaults.json: {"placeholders": {...}, "fps": 16, "frame_rule": "4n+1", "duration_placeholder": "DURATION"}."""
    if r["workflow"] in ("-",) or r["workflow"].startswith("script:"): return {}
    p = os.path.join(SKILLS, r["skill"], "workflows", r["workflow"].replace(".api.json", ".defaults.json"))
    return json.load(open(p)) if os.path.isfile(p) else {}


def placeholders(wf):
    loc = {}
    for nid, n in wf.items():
        if isinstance(n, dict):
            for k, v in n.get("inputs", {}).items():
                if isinstance(v, str):
                    for ph in PH.findall(v): loc.setdefault(ph, []).append(f"{nid}.{k}")
    return loc


def check_routes(routes):
    errs = []
    for rid, r in routes.items():
        d = os.path.join(SKILLS, r["skill"])
        if not os.path.isfile(os.path.join(d, "SKILL.md")):
            errs.append(f"{rid}: skill '{r['skill']}' not in collection")
            continue
        w = r["workflow"]
        if w.startswith("script:"):
            if not os.path.isfile(os.path.join(d, "scripts", w[7:])):
                errs.append(f"{rid}: missing script {w}")
        elif w != "-":
            p = os.path.join(d, "workflows", w)
            if not os.path.isfile(p):
                errs.append(f"{rid}: missing workflow {w}"); continue
            wf = json.load(open(p))
            for role, tg in r["inputs"].items():
                for t in tg:
                    nid, _, inp = t.rpartition(".")
                    if nid not in wf:
                        errs.append(f"{rid}: input {role} -> node {nid} not in {w}")
        if r["fallback"] != "-" and r["fallback"] not in routes:
            errs.append(f"{rid}: fallback {r['fallback']} unknown")
    return errs


def license_check(rid, brief):
    """(blocked, notes) for a route under this brief. Territory-limited weights are blocked until the territory is stated."""
    blocked, notes = [], []
    where = (brief.get("territory") or "").upper(); where = "GB" if where == "UK" else where
    for fam in LICENSES["routes"].get(rid, []):
        f = LICENSES["families"][fam]; ex = f.get("excluded_territories", [])
        if ex and not where: blocked.append(f"{f['name']}: not licensed in {', '.join(ex)}; set brief.territory (where you work and publish) to use it")
        elif where in ex or ("EU" in ex and where in LICENSES["eu"]): blocked.append(f"{f['name']}: not licensed in {where}")
        if brief.get("commercial_use"):
            cap, rev = f.get("revenue_cap_usd"), brief.get("annual_revenue_usd")
            if f["commercial"] == "no": blocked.append(f"{f['name']}: non-commercial weights")
            elif f["commercial"] == "cap" and rev is not None and rev >= cap: blocked.append(f"{f['name']}: free commercial use ends at ${cap:,} annual revenue")
            elif f["commercial"] == "cap" and rev is None: notes.append(f"{f['name']}: commercial use is free only below ${cap:,} annual revenue ({f['license']})")
    return blocked, notes


def reachable(routes, m):
    """Every route this manifest can end up using: planned routes, the driver's own repairs, tier steps and all fallbacks."""
    ids = [r for t in ORDER[:ORDER.index(m["tier"]) + 1] for r in (TIERS[t]["still_route"], TIERS[t]["video_route"], TIERS[t]["transition"])]
    ids += ["fix.identity"] + (["post.upscale"] if TIERS[m["tier"]]["upscale"] else [])
    for s in m["shots"]: ids += [s["still"]["route"], s["video"]["route"]] + [x["route"] for x in s.get("extra", [])]
    au = m["audio"]; ids += [au[k]["route"] for k in ("voiceover", "music") if isinstance(au.get(k), dict)]
    ids += [x["route"] for x in au.get("sfx", []) + m.get("post", [])]
    out = []
    for rid in ids:
        while rid in routes and rid not in out: out.append(rid); rid = routes[rid]["fallback"]
    return out


def resolve(routes, rid, m):
    """Follow fallbacks until a route is licensed for this brief and preflight says it is ready (unknown = assume ready)."""
    ready = m["target"].get("preflight", {}).get("ready", {})
    seen = []
    while rid and rid != "-" and rid not in seen:
        seen.append(rid)
        r = routes.get(rid, {})
        ui_only = r.get("workflow") == "-" and r.get("stage") in ("still", "still-fix", "video", "video-fix", "vfx", "post", "transition")
        if ready.get(rid, True) and not ui_only and not license_check(rid, m["brief"])[0]:
            return rid, seen
        rid = routes[rid]["fallback"]
    return None, seen


# ---------------------------------------------------------------- schema (subset validator)
def validate(inst, schema, root=None, path="$"):
    root = root or schema; errs = []
    if "$ref" in schema:
        node = root
        for part in schema["$ref"].lstrip("#/").split("/"):
            node = node[part]
        return validate(inst, node, root, path)
    t = schema.get("type")
    if t:
        types = t if isinstance(t, list) else [t]
        ok = any({"string": isinstance(inst, str), "boolean": isinstance(inst, bool), "null": inst is None,
                  "object": isinstance(inst, dict), "array": isinstance(inst, list),
                  "integer": isinstance(inst, int) and not isinstance(inst, bool),
                  "number": isinstance(inst, (int, float)) and not isinstance(inst, bool)}[x] for x in types)
        if not ok:
            return [f"{path}: expected {t}"]
    if "enum" in schema and inst not in schema["enum"]:
        errs.append(f"{path}: {inst!r} not in {schema['enum']}")
    if isinstance(inst, str) and "pattern" in schema and not re.search(schema["pattern"], inst):
        errs.append(f"{path}: does not match {schema['pattern']}")
    if isinstance(inst, (int, float)) and not isinstance(inst, bool):
        if "minimum" in schema and inst < schema["minimum"]: errs.append(f"{path}: < {schema['minimum']}")
        if "maximum" in schema and inst > schema["maximum"]: errs.append(f"{path}: > {schema['maximum']}")
    if isinstance(inst, dict):
        for k in schema.get("required", []):
            if k not in inst: errs.append(f"{path}: missing '{k}'")
        props = schema.get("properties", {})
        for k, v in inst.items():
            if k in props:
                errs += validate(v, props[k], root, f"{path}.{k}")
            elif schema.get("additionalProperties") is False:
                errs.append(f"{path}: unexpected '{k}'")
            elif isinstance(schema.get("additionalProperties"), dict):
                errs += validate(v, schema["additionalProperties"], root, f"{path}.{k}")
    if isinstance(inst, list):
        if len(inst) < schema.get("minItems", 0): errs.append(f"{path}: fewer than {schema['minItems']} items")
        if "items" in schema:
            for i, v in enumerate(inst): errs += validate(v, schema["items"], root, f"{path}[{i}]")
    return errs


def rules(m, routes):
    """Production rules beyond the schema."""
    errs = []
    total = sum(s["duration_s"] for s in m["shots"])
    if abs(total - m["brief"]["length_s"]) > max(1.0, 0.1 * m["brief"]["length_s"]):
        errs.append(f"shot durations sum to {total:.1f}s, brief says {m['brief']['length_s']}s")
    t = 0.0
    for s in m["shots"]:
        if abs(s["start_s"] - t) > 0.05: errs.append(f"{s['id']}: start_s {s['start_s']} != running total {t:.2f}")
        t += s["duration_s"]
        for part in ("still", "video"):
            j = s[part]
            if j["route"] not in routes: errs.append(f"{s['id']}.{part}: unknown route {j['route']}")
            elif part == "video":
                need = [r for r in ("video", "audio") if r in routes[j["route"]]["inputs"] and r != "image"
                        and not (r == "audio" and j["route"].startswith("video.lipsync"))]
                miss = [r for r in need if not (j.get("params") or {}).get(r)]
                if "last_image" in routes[j["route"]]["inputs"] and not s.get("chain_from") and not (j.get("params") or {}).get("last_image"):
                    errs.append(f"{s['id']}.video: route {j['route']} needs an end frame: set chain_from or params.last_image")
                if miss: errs.append(f"{s['id']}.video: route {j['route']} needs params {miss} (control clip / audio stem)")
        v = s["video"]
        if routes.get(v["route"], {}).get("skill") in ("ltx25-image-to-video", "lip-sync", "one-take-vfx", "shot-transitions", "ltx-iclora-utils") and not sidecar(routes[v["route"]]):
            if "frames" in v and (v["frames"] - 1) % 8: errs.append(f"{s['id']}: frames {v['frames']} not 8n+1")
            for k in ("width", "height"):
                if k in v and v[k] % 32: errs.append(f"{s['id']}: {k} {v[k]} not a multiple of 32")
        for x in s.get("extra", []):
            if x["route"] not in routes: errs.append(f"{s['id']}.extra: unknown route {x['route']}")
    for k in ("voiceover", "music"):
        if isinstance(m["audio"].get(k), dict) and m["audio"][k].get("route") not in routes: errs.append(f"audio.{k}: unknown route")
    return errs


# ---------------------------------------------------------------- planning helpers
def frames_for(dur, fps):
    return 8 * math.ceil(dur * fps / 8) + 1


def frames_lattice(dur, fps, rule="8n+1", least=0):
    """Smallest legal frame count covering dur seconds. Rules: 8n+1 (LTX), 4n+1 (Wan), 17k+5 (MiniMax H3)."""
    step, off = map(int, re.fullmatch(r"(\d+)[nk]\+(\d+)", rule).groups())
    return max(step * max(0, math.ceil((dur * fps - off) / step - 1e-9)) + off, least) if step == 17 else step * math.ceil(dur * fps / step) + off


def fit_model(j, sc, shot, aspect):
    """Apply a graph's sidecar to a video job: its own fps, frame lattice, native canvas, prompt layout and duration text."""
    if sc.get("fps"):
        j["fps"] = sc["fps"]; j["frames"] = frames_lattice(shot["duration_s"], sc["fps"], sc.get("frame_rule", "8n+1"), sc.get("min_frames", 0))
    if sc.get("sizes"): j["width"], j["height"] = sc["sizes"].get(aspect, sc["sizes"]["16:9"])
    if sc.get("duration_placeholder"):
        j.setdefault("params", {}).setdefault(sc["duration_placeholder"], str(max(2, round(shot["duration_s"]))))


def model_prompt(prompt, sc, shot, end_s=0.0):
    """Some models read a fixed prompt layout. A prompt that already uses it (contains prompt_marker) is left alone."""
    if not sc.get("prompt_template") or sc.get("prompt_marker", "\0") in prompt: return prompt
    return sc["prompt_template"].replace("{sound}", shot.get("sfx") or "Quiet natural ambience of the scene.").replace("{end}", f"{end_s:.2f}").replace("{prompt}", prompt)


def sfx_start(m, fx):
    """Where an effect lands: params.at_s, or the start of params.shot (plus params.offset_s)."""
    p = fx.get("params", {})
    if p.get("at_s") is not None: return float(p["at_s"])
    sh = next((x for x in m["shots"] if x["id"] == p.get("shot")), None)
    return (sh["start_s"] if sh else 0.0) + float(p.get("offset_s", 0))


def apply_tier(m):
    tp = TIERS[m["tier"]]; fps = m["brief"].get("fps", 24)
    for k, v in tp["caps"].items():
        m["caps"].setdefault(k, v)
    for s in m["shots"]:
        st, vd = s["still"], s["video"]
        st.setdefault("width", tp["still_wh"][0]); st.setdefault("height", tp["still_wh"][1])
        vd.setdefault("width", tp["video_wh"][0]); vd.setdefault("height", tp["video_wh"][1])
        vd.setdefault("fps", fps); vd.setdefault("frames", frames_for(s["duration_s"], fps))
        vd.setdefault("strength1", 1.0 if STATIC.search(s.get("camera", "")) else 0.7)
        vd.setdefault("strength2", 1.0)
    if m["brief"]["aspect"] == "9:16":
        for s in m["shots"]:
            for j in (s["still"], s["video"]):
                if j["width"] > j["height"]: j["width"], j["height"] = j["height"], j["width"]
    elif m["brief"]["aspect"] in ("1:1",):
        for s in m["shots"]:
            for j in (s["still"], s["video"]):
                side = min(j["width"], j["height"]); j["width"] = j["height"] = side


def estimate(m, tier=None):
    tier = tier or m["tier"]; caps = TIERS[tier]["caps"]; rates = {**RATES, **m["cost"].get("rates_s_per_render", {})}
    n = len(m["shots"])
    still_r = rates["still.klein_base"] if TIERS[tier]["still_route"] == "still.klein_base" else rates["still"]
    vid_r = rates.get(f"video@{tier}", rates["video"])
    exp_still = caps["still_variants"] + caps["still_retries"] * 0.5      # expect half the retries
    exp_vid = 1 + caps["video_retries"] * 0.5 + caps["continuity_regens"] * 0.25
    sec = n * (exp_still * (still_r + rates["qa"]) + exp_vid * (vid_r + 3 * rates["qa"]))
    clips = 1 + len(m["audio"].get("sfx", [])) + (sum(bool(s.get("narration")) for s in m["shots"]) if m["audio"].get("voiceover") else 0)
    sec += rates["audio"] * clips + (n * rates["post"] if TIERS[tier]["upscale"] else 0)
    renders = math.ceil(n * (caps["still_variants"] + caps["still_retries"] + 1 + caps["video_retries"] + caps["continuity_regens"]) + clips + 3)
    return round(sec / 60, 1), renders


def pick_tier(m):
    vram = m["target"].get("vram_gb") or 0
    budget = (m["target"].get("budget") or {}).get("max_gpu_minutes")
    ready = m["target"].get("preflight", {}).get("ready", {})
    chosen, why = "draft", []
    for t in ORDER:
        mins, _ = estimate(m, t)
        if vram and vram < TIERS[t]["min_vram"]: why.append(f"{t}: needs {TIERS[t]['min_vram']} GB, have {vram}"); continue
        if budget is not None and mins > budget: why.append(f"{t}: est {mins} GPU-min > budget {budget}"); continue
        if ready and ready.get(TIERS[t]["still_route"]) is False: why.append(f"{t}: {TIERS[t]['still_route']} not ready"); continue
        chosen = t
    return chosen, "; ".join(why) or "all tiers fit; chose highest"


# ---------------------------------------------------------------- execution
IDENTITY_FIX = ("In <ref_image_0>, change the main subject so that its face, hair, build, wardrobe and materials match the subject in "
                "<ref_image_1>. Keep the pose, framing, background, lighting and everything else in <ref_image_0> unchanged.")


def mean(scores): return sum(scores.values()) / len(scores) if scores else 0.0


class Runner:
    def __init__(s, path, url, dry, routes, only=None):
        s.path, s.url, s.dry, s.routes = path, url, dry, routes
        s.only = set(only or [])  # worker mode (multi-gpu-dispatch): stills+video for these shots only
        s.m = json.load(open(path)); s.step = 0
        s.work = os.path.join(os.path.dirname(os.path.abspath(path)), s.m["id"])

    def save(s):
        if not s.dry:
            tmp = s.path + ".tmp"; json.dump(s.m, open(tmp, "w"), indent=1); os.replace(tmp, s.path)

    def log(s, event, detail=None):
        s.m["log"].append({"t": time.strftime("%Y-%m-%dT%H:%M:%S"), "event": event, **({"detail": detail} if detail else {})})

    def sh(s, cmd, label):
        s.step += 1
        print(f"[{s.step:03}] {label}\n      $ {' '.join(shlex.quote(str(c)) for c in cmd)}")
        if s.dry:
            return {"status": "done", "files": [f"<{label}>"], "verdict": "pass", "name": "<upload>", "texts": []}
        r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
        if r.returncode not in (0, 1):
            raise RuntimeError(f"{label}: {r.stderr[-800:]}")
        try:
            return json.loads(r.stdout[r.stdout.index("{") if r.stdout.lstrip()[0] == "{" else r.stdout.index("["):])
        except Exception:
            return {"raw": r.stdout[-2000:], "returncode": r.returncode}

    def budget_ok(s, kind):
        c = s.m["cost"]; caps = s.m["caps"]
        if c["renders"] >= caps["max_renders"]:
            s.log("cap_hit", {"cap": "max_renders", "at": kind}); return False
        lims = [x for x in (caps.get("max_gpu_minutes"), (s.m["target"].get("budget") or {}).get("max_gpu_minutes")) if x is not None]
        lim = min(lims) if lims else None
        if lim is not None and (c.get("actual_gpu_minutes") or 0) >= lim:
            s.log("cap_hit", {"cap": "max_gpu_minutes", "at": kind}); return False
        return True

    def client(s, skill):
        return [sys.executable, os.path.join(SKILLS, skill, "scripts", "comfy_client.py"), "--url", s.url]

    def render(s, rid, values, label, out):
        r = s.routes[rid]; sets = []; sc = sidecar(r)
        for role, val in values.items():
            val = sc.get("role_map", {}).get(role, {}).get(val, val) if isinstance(val, str) else val
            if val is None or role not in r["inputs"]:
                continue
            if role in ("image", "image2", "last_image", "ref_image", "video", "audio", "voice", "mask") and not str(val).startswith("<"):
                val = s.sh(s.client(r["skill"]) + ["upload", val], f"upload {os.path.basename(str(val))}").get("name", val)
            for t in r["inputs"][role]:
                sets += ["--set", f"{t}={json.dumps(val) if not isinstance(val, str) else val}"]
        for role, ts in sc.get("unset", {}).items():  # optional inputs whose default file does not exist on the server
            if values.get(role) is None: sets += [y for t in ts for y in ("--set", f"{t}=null")]
        wf = os.path.join(SKILLS, r["skill"], "workflows", r["workflow"])
        loc = placeholders(json.load(open(wf)))
        if loc:  # {{PLACEHOLDER}} graphs (motionfield, forkfield): sidecar defaults, then UPPERCASE params, must cover all
            fill = dict(sc.get("placeholders", {}))
            fill.update({k: v for k, v in values.items() if k.isupper() and v is not None})
            done = {x.split("=", 1)[0] for x in sets[1::2]}
            for ph, ts in loc.items():
                if ph in fill:
                    for tg in ts:
                        if tg not in done: sets += ["--set", f"{tg}={json.dumps(fill[ph]) if not isinstance(fill[ph], str) else fill[ph]}"]; done.add(tg)
            left = sorted(ph for ph, ts in loc.items() if any(tg not in done for tg in ts))
            if left:
                s.log("unfilled_placeholders", {"route": rid, "left": left})
                if not s.dry: raise RuntimeError(f"{rid}: unfilled placeholders {left} - add them to the sidecar or job params")
                print(f"      ! dry-run: unfilled placeholders {left}")
        t0 = time.time()
        res = s.sh(s.client(r["skill"]) + ["run", wf, "--out", out, *sets], label)
        s.m["cost"]["renders"] += 1
        s.m["cost"]["actual_gpu_minutes"] = round((s.m["cost"].get("actual_gpu_minutes") or 0) + (0 if s.dry else (time.time() - t0) / 60), 2)
        files = res.get("files") or []
        return files[0] if files else None

    def length(s, media):
        """Seconds of a media file, or None when unknown (dry run, unreadable)."""
        if s.dry or not media: return None
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(media)], capture_output=True, text=True)
        try: return round(float(r.stdout.strip()), 3)
        except ValueError: return None

    def judge(s, image, prompt, ref=None):
        cmd = [sys.executable, os.path.join(SKILLS, "still-qa", "scripts", "judge.py"), "--image", image, "--prompt", prompt]
        bible = (s.m.get("bible") or {}).get("path")
        if bible: cmd += ["--bible", bible]
        if ref: cmd += ["--ref", ref]
        return s.sh(cmd, f"judge {os.path.basename(str(image))}")

    def qc(s, video, sh):
        cmd = [sys.executable, os.path.join(SKILLS, "shot-qc", "scripts", "shot_qc.py"), video, "--duration", str(sh["duration_s"]), "--json"]
        if re.search(r"static|locked|tripod", sh.get("camera", ""), re.I): cmd.append("--static")
        return s.sh(cmd, f"shot-qc {sh['id']}")

    def passed(s, j):
        caps = s.m["caps"]; sc = j.get("scores") or {}
        if j.get("verdict") == "pass" and not sc: return True
        return bool(sc) and min(sc.values()) >= caps.get("pass_min", 3) and sum(sc.values()) / len(sc) >= caps.get("pass_mean", 3.5)

    def frame(s, video, where, out):
        args = ["-sseof", "-0.05"] if where == "last" else (["-ss", "50%"] if where == "mid" else [])
        if where == "mid":  # seek to half the probed duration (the select filter has no n_frames constant)
            half = "0"
            if not s.dry:
                pr = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)], capture_output=True, text=True)
                try: half = f"{float(pr.stdout.strip()) / 2:.3f}"
                except ValueError: pass
            cmd = ["ffmpeg", "-y", "-loglevel", "error", "-ss", half, "-i", video, "-frames:v", "1", out]
        elif not isinstance(where, str):
            cmd = ["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{where:.3f}", "-i", video, "-frames:v", "1", out]
        else:
            cmd = ["ffmpeg", "-y", "-loglevel", "error", *args, "-i", video, "-frames:v", "1", out]
        s.sh(cmd, f"frame {where} of {os.path.basename(str(video))}")
        return out

    def cut_frame(s, sh, out):
        """The last frame the film shows of a shot. Clips are cut to duration_s, and models often render slightly past it."""
        v = sh["video"]["approved"]; n = s.length(v)
        return s.frame(v, max(0.0, min(sh["duration_s"], n if n else sh["duration_s"]) - 0.06), out)

    def gate(s, name):
        g = s.m["gates"].get(name, "auto")
        if g == "human":
            s.log("awaiting_approval", {"gate": name}); s.save()
            print(f"== GATE '{name}': waiting for human approval. Run: direct.py approve {s.path} {name}")
            return s.dry  # dry-run continues to show the rest of the plan
        return g != "rejected"

    # ---- stages
    def run(s):
        m = s.m; os.makedirs(s.work, exist_ok=True) if not s.dry else None
        errs = validate(m, json.load(open(SCHEMA))) + rules(m, s.routes)
        if errs:
            print("manifest invalid:\n  " + "\n  ".join(errs)); return 2
        apply_tier(m)
        mins, renders = estimate(m)
        m["cost"]["estimate_gpu_minutes"] = mins
        m["caps"].setdefault("max_renders", renders)
        print(f"== {m['id']}: tier={m['tier']} shots={len(m['shots'])} est={mins} GPU-min (rates are assumptions) caps={m['caps']}")
        for rid in reachable(s.routes, m):
            blocked, notes = license_check(rid, m["brief"])
            for x in blocked: print(f"   licence: skipping {rid} -> {s.routes[rid]['fallback']}: {x}")
            for x in notes: print(f"   licence: {rid}: {x}")
        st = m["stages"]
        if st.get("preflight") != "done":
            wfs = sorted({os.path.join(SKILLS, r["skill"], "workflows", r["workflow"]) for r in (s.routes[x] for x in reachable(s.routes, m))
                          if r["workflow"] not in ("-",) and not r["workflow"].startswith("script:")})
            pf = [sys.executable, os.path.join(SKILLS, "comfyui-preflight", "scripts", "preflight.py"), "--url", s.url]
            ready = m["target"].setdefault("preflight", {"ran": False, "ready": {}, "missing_nodes": [], "missing_weights": []})
            if s.dry:
                s.sh(pf + [f"<{len(wfs)} routed workflows>"], "preflight (one call per workflow)")
            else:
                for rid in reachable(s.routes, m):
                    r = s.routes[rid]
                    if r["workflow"] == "-" or r["workflow"].startswith("script:"): continue
                    res = s.sh(pf + [os.path.join(SKILLS, r["skill"], "workflows", r["workflow"])], f"preflight {rid}")
                    ready["ready"][rid] = bool(res.get("ready"))
                    ready["missing_nodes"] = sorted(set(ready["missing_nodes"]) | set(res.get("missing_node_types", [])))
                    ready["missing_weights"] = sorted(set(ready["missing_weights"]) | {w["file"] for w in res.get("missing_weight_files", [])})
                ready["ran"] = True
                t_, why = pick_tier(m)
                if ORDER.index(t_) < ORDER.index(m["tier"]):
                    s.log("tier_downgrade", {"from": m["tier"], "to": t_, "why": why}); m["tier"], m["tier_reason"] = t_, why
                    apply_tier(m)
            st["preflight"] = "done"
        for g, stage in (("bible", "bible"), ("plan", "plan")):
            if st.get(stage) != "done":
                if not s.gate(g): return 3
                st[stage] = "done"
        if not s.gate("spend"): return 3
        if s.only:  # worker mode: no stage-level status writes; the coordinator run does continuity onward
            for stage, fn in (("stills", s.stills), ("video", s.videos)):
                print(f"-- worker stage: {stage} {sorted(s.only)}"); r = fn() or "done"; s.save()
                if r != "done": print(f"worker stopped at {stage}: {r}"); return 4
            return 0
        for stage, fn in (("stills", s.stills), ("video", s.videos), ("continuity", s.continuity), ("audio", s.audio),
                          ("post", s.post), ("assembly", s.assemble), ("critique", s.critique)):
            if st.get(stage) == "done":
                print(f"-- {stage}: done (resume skip)"); continue
            if stage == "critique" and not s.gate("final"): return 3
            print(f"-- stage: {stage}")
            st[stage] = "running"; s.save()
            st[stage] = fn() or "done"; s.save()
            if st[stage] in ("blocked", "failed", "awaiting_approval"):
                print(f"stopped at {stage}: {st[stage]}"); return 4
        if s.dry:
            print(f"== dry run complete: {s.step} steps planned, est {mins} GPU-min, render cap {m['caps']['max_renders']}. No network calls were made.")
        return 0

    def stills(s):
        caps, out = s.m["caps"], os.path.join(s.work, "stills"); blocked = False
        for sh in s.m["shots"]:
            j = sh["still"]
            if j["status"] == "done" or (s.only and sh["id"] not in s.only): continue
            rid, chain = resolve(s.routes, j["route"], s.m)
            if not rid: j["status"] = "blocked"; s.log("no_route", {"shot": sh["id"], "tried": chain}); blocked = True; continue
            j.setdefault("attempts", []); prompt = j.get("prompt", ""); seed = j.get("seed") or 1000 + int(sh["id"][1:3]) * 7
            ref = j.get("ref"); repair = None
            for n in range(len(j["attempts"]) + 1, 2 + caps["still_retries"] + caps.get("still_variants", 1) - 1):
                if not s.budget_ok("still"): j["status"] = "blocked"; return "blocked"
                if repair:  # identity drift: edit the failed still against the cast reference instead of re-rolling it
                    used, (src, rp) = fix_id, repair
                    f = s.render(fix_id, {"image": src, "ref_image": ref, "prompt": rp, "seed": seed}, f"still {sh['id']} #{n} identity repair ({fix_id})", out)
                else:
                    used = rid
                    f = s.render(rid, {"prompt": prompt, "seed": seed, "width": j["width"], "height": j["height"]}, f"still {sh['id']} #{n} ({rid})", out)
                v = s.judge(f, prompt, ref)
                ok = s.passed(v)
                j["attempts"].append({"n": n, "route": used, "seed": seed, "prompt": repair[1] if repair else prompt, "ref": ref, "file": f,
                                      "scores": v.get("scores", {}), "verdict": "pass" if ok else "retry", "fix": v.get("fix")})
                s.save()
                if ok and n >= caps.get("still_variants", 1):
                    break
                # judge loop: identity goes to an edit with the reference; everything else gets the judge's fix and a new seed
                repair = None
                if f and (any("identity" in str(i).lower() for i in v.get("issues", [])) or (v.get("scores") or {}).get("identity", 5) < caps.get("pass_min", 3)):
                    ref = next((c.get("ref_image") for c in s.m.get("bible", {}).get("cast", []) if c["id"] in sh.get("cast", []) and c.get("ref_image")), ref)
                    fix_id, _ = resolve(s.routes, "fix.identity", s.m)
                    if ref and fix_id and "ref_image" in s.routes[fix_id]["inputs"]: repair = (f, IDENTITY_FIX)
                fix = v.get("fix") or ""
                if fix and not repair and not s.dry: prompt = f"{prompt} {fix}".strip()
                seed += 1
            best = max(j["attempts"], key=lambda a: (a["verdict"] == "pass", sum((a.get("scores") or {}).values())))
            if best["verdict"] == "pass" or s.m["tier"] == "draft":
                j["approved"], j["seed"], j["status"] = best["file"], best["seed"], "done"
            else:
                j["status"] = "awaiting_approval"; blocked = True
                s.log("still_cap_reached", {"shot": sh["id"], "best": best["file"]})
        return "awaiting_approval" if blocked else "done"

    def video_one(s, sh, why):
        j = sh["video"]; caps = s.m["caps"]; out = os.path.join(s.work, "video")
        rid, chain = resolve(s.routes, j["route"], s.m)
        if not rid: j["status"] = "blocked"; return False
        sc = sidecar(s.routes[rid])
        fit_model(j, sc, sh, s.m["brief"]["aspect"])
        prev = next((x for x in s.m["shots"] if x["id"] == sh.get("chain_from")), None)
        start_img, last = sh["still"].get("approved"), None
        if prev and prev["video"].get("approved"):
            # keyframe chaining: shot N's last frame starts shot N+1; the approved still becomes the end target if the route takes one
            chained = s.cut_frame(prev, f"{prev['video']['approved']}.chain.png")
            if "last_image" in s.routes[rid]["inputs"]:
                start_img, last = chained, sh["still"].get("approved")
            else:
                start_img = chained
        j.setdefault("attempts", []); seed = j.get("seed") or 5000 + int(sh["id"][1:3]) * 11
        start = len([a for a in j["attempts"]]) + 1
        for n in range(start, start + 1 + caps["video_retries"]):
            if not s.budget_ok("video"): return False
            vals = {"image": start_img, "last_image": last, "prompt": model_prompt(j.get("prompt", ""), sc, sh, j["frames"] / (j.get("fps") or 24)), "seed": seed,
                    "width": j["width"], "height": j["height"], "frames": j["frames"],
                    "strength1": j.get("strength1"), "strength2": j.get("strength2"), "fps": j.get("fps"),
                    "audio": (sh.get("extra") or [{}])[0].get("params", {}).get("audio") if rid.startswith("video.lipsync") else None,
                    "negative": ""}
            vals.update(j.get("params") or {})  # e.g. {"video": control clip, "audio": stem} for control/audio-driven routes
            f = s.render(rid, vals, f"video {sh['id']} #{n} ({rid}) [{why}]", out)
            q = s.qc(f, sh)  # shot-qc measurements: freeze/black = failed attempt (numbers beat the VLM)
            frames = [s.frame(f, w, f"{f}.{w}.png") for w in ("first", "mid", "last")]
            verdicts = [s.judge(fr, j.get("prompt", ""), sh["still"].get("approved")) for fr in frames]
            ok = all(s.passed(v) for v in verdicts) and q.get("pass", True)
            j["attempts"].append({"n": n, "route": rid, "seed": seed, "prompt": vals["prompt"], "file": f,
                                  "scores": {k: round(mean({i: v["scores"][k] for i, v in enumerate(verdicts) if k in (v.get("scores") or {})}), 2)
                                             for k in {k for v in verdicts for k in (v.get("scores") or {})}},
                                  "verdict": "pass" if ok else "retry", "fix": next((v.get("fix") for v in verdicts if v.get("fix")), None)})
            s.save()
            if ok: j["approved"], j["seed"], j["status"] = f, seed, "done"; return True
            seed += 1
        best = max(j["attempts"], key=lambda x: mean(x.get("scores") or {})); j["approved"], j["seed"] = best["file"], best["seed"]
        j["status"] = "done" if s.m["tier"] == "draft" else "awaiting_approval"
        return j["status"] == "done"

    def videos(s):
        bad = False
        for sh in s.m["shots"]:
            if s.only and sh["id"] not in s.only: continue
            if sh["video"]["status"] != "done":
                bad |= not s.video_one(sh, "first pass")
            for x in sh.get("extra", []):
                if x["status"] != "done":
                    rid, _ = resolve(s.routes, x["route"], s.m)
                    if rid:
                        x["file"] = s.render(rid, {**x.get("params", {}), "video": sh["video"].get("approved")}, f"extra {sh['id']} ({rid})", os.path.join(s.work, "extra"))
                        x["status"] = "done"
            sh["status"] = "done" if sh["video"]["status"] == "done" else sh["video"]["status"]
        return "awaiting_approval" if bad else "done"

    def continuity(s):
        caps = s.m["caps"]; shots = s.m["shots"]
        for a, b in zip(shots, shots[1:]):
            c = b.setdefault("continuity", {"status": "pending", "regens": 0, "findings": []})
            if c["status"] == "done": continue
            while True:
                fa = s.cut_frame(a, f"{a['video']['approved']}.last.png")
                fb = s.frame(b["video"]["approved"], "first", f"{b['video']['approved']}.first.png")
                v = s.judge(fb, "Same characters, wardrobe, props, lighting and screen direction as the reference frame?", fa)
                c["findings"].append({"join": f"{a['id']}->{b['id']}", "verdict": v.get("verdict"), "fix": v.get("fix")})
                if s.passed(v) or b.get("transition_in") in ("flf",):
                    c["status"] = "done"; break
                if c["regens"] >= caps["continuity_regens"]:
                    c["status"] = "done"; s.log("continuity_cap", {"join": f"{a['id']}->{b['id']}"}); break
                c["regens"] += 1; b["video"]["status"] = "pending"; b["video"]["seed"] = (b["video"].get("seed") or 0) + 101
                s.video_one(b, f"continuity regen {c['regens']}")
            if b.get("transition_in") == "flf":
                rid, _ = resolve(s.routes, TIERS[s.m["tier"]]["transition"], s.m)
                if rid and s.routes[rid]["workflow"] != "-" and not b.get("transition"):
                    # the bridge replaces the end of A and the start of B, so the film keeps its planned length
                    T = min(TRANSITION_S, a["duration_s"], b["duration_s"]) ; half = T / 2
                    ca, cb = a["video"]["approved"], b["video"]["approved"]
                    fa = s.frame(ca, a["duration_s"] - half, f"{ca}.out.png"); fb = s.frame(cb, half, f"{cb}.in.png")
                    f = s.render(rid, {"image": fa, "last_image": fb, "seconds": TRANSITION_S, "width": 2 * a["video"].get("width", 640), "height": 2 * a["video"].get("height", 352),
                                       "prompt": f"One continuous camera move that carries the first image into the last image. {b['video'].get('prompt', '')}"},
                                 f"transition {a['id']}->{b['id']} ({rid})", os.path.join(s.work, "transitions"))
                    if f: b["transition"] = {"file": f, "duration_s": T}
            s.save()
        return "done"

    def audio(s):
        au, out = s.m["audio"], os.path.join(s.work, "audio")
        vo = au.get("voiceover")
        if vo and vo["status"] != "done":
            # one render per line, so each line sits on its own shot instead of drifting through one long read
            lines = {x["shot"]: x for x in vo.setdefault("lines", [])}; rid, _ = resolve(s.routes, vo["route"], s.m)
            if not rid: vo["status"] = "blocked"; s.log("no_route", {"audio": "voiceover"}); return "blocked"
            for x in s.m["shots"]:
                if not x.get("narration") or x["id"] in lines: continue
                f = s.render(rid, {"text": x["narration"], "seconds": 120, "seed": vo.get("seed") or 7, **vo.get("params", {})}, f"voiceover {x['id']}", os.path.join(out, x["id"]))
                vo["lines"].append({"shot": x["id"], "file": f, "seconds": s.length(f)}); s.save()
            vo["status"] = "done"
        mu = au.get("music")
        if mu and mu["status"] != "done":
            p = {"seconds": s.m["brief"]["length_s"] + 2, "seed": mu.get("seed") or 11, **mu.get("params", {})}
            rid = None if p.get("file") else resolve(s.routes, mu["route"], s.m)[0]
            if not rid and not p.get("file"): s.log("no_route", {"audio": "music"}); mu["status"] = "blocked"
            else: mu["file"] = p.get("file") or s.render(rid, p, "music", out); mu["status"] = "done"
        for i, fx in enumerate(au.get("sfx", [])):
            if fx["status"] != "done":
                rid, _ = resolve(s.routes, fx["route"], s.m)
                if not rid: s.log("no_route", {"audio": f"sfx {i+1}"}); fx["status"] = "blocked"; continue
                fx["file"] = s.render(rid, {"seed": 20 + i, **fx.get("params", {})}, f"sfx {i+1}", out); fx["status"] = "done"
        return "done"

    def post(s):
        tp = TIERS[s.m["tier"]]
        for sh in s.m["shots"]:
            if tp["upscale"] and not any(p.get("params", {}).get("shot") == sh["id"] for p in s.m.get("post", [])):
                s.m.setdefault("post", []).append({"route": "post.upscale", "status": "pending", "params": {"shot": sh["id"]}})
        for p in s.m.get("post", []):
            if p["status"] == "done": continue
            sh = next((x for x in s.m["shots"] if x["id"] == p.get("params", {}).get("shot")), None)
            rid, _ = resolve(s.routes, p["route"], s.m)
            if rid and sh:
                p["file"] = s.render(rid, {**p["params"], "video": sh["video"]["approved"]}, f"post {rid} {sh['id']}", os.path.join(s.work, "post"))
                sh["video"]["approved"] = p["file"] or sh["video"]["approved"]
            p["status"] = "done"
        return "done"

    def assemble(s):
        m, a = s.m, s.m["assembly"]; out = os.path.join(s.work, f"{m['id']}.mp4")
        clips, durs, ins, keep, at = [], [], [], [], {}; xf = a.get("xfade", 0); shots = m["shots"]
        clock = lambda: sum(durs) - xf * len(durs)  # film time where the next clip starts
        for i, x in enumerate(shots):
            head = (x.get("transition") or {}).get("duration_s", 0) / 2
            tail = ((shots[i + 1].get("transition") or {}).get("duration_s", 0) / 2) if i + 1 < len(shots) else 0
            if head: clips.append(x["transition"]["file"]); durs.append(2 * head); ins.append(0)
            at[x["id"]] = clock() - head
            if x["video"].get("keep_audio"): keep.append(len(clips))
            clips.append(x["video"]["approved"]); durs.append(x["duration_s"] - head - tail); ins.append(head)
        cmd = [sys.executable, os.path.join(SKILLS, "film-assembly", "scripts", "assemble.py"), "--clips", *clips,
               "--aspect", m["brief"]["aspect"], "--fps", str(m["brief"].get("fps", 24)), "--xfade", str(xf),
               "--durations", *[f"{d:.3f}" for d in durs], "--ins", *[f"{d:.3f}" for d in ins], "--out", out, "--run"]
        if keep: cmd += ["--keep-audio", *map(str, keep)]
        lut = (m.get("bible") or {}).get("lut")
        if lut and TIERS[m["tier"]]["grade"]:
            lut = next((p for p in (lut, os.path.join(LUTS, lut)) if os.path.isfile(p)), None)
            if lut: cmd += ["--lut", lut]
            else: s.log("lut_missing", {"lut": m["bible"]["lut"]})
        vo = m["audio"].get("voiceover") or {}
        for ln in vo.get("lines", []):
            if ln.get("seconds") is None: ln["seconds"] = s.length(ln.get("file"))
            sh = next(x for x in shots if x["id"] == ln["shot"]); room = sh["duration_s"] - 0.2; tempo = 1.0
            if ln.get("seconds") and ln["seconds"] > room:  # up to 15% faster is hard to hear; beyond that the line is too long
                tempo = min(1.15, ln["seconds"] / room)
                if ln["seconds"] / tempo > room + 0.3: s.log("narration_overrun", {"shot": ln["shot"], "seconds": ln["seconds"], "room": room})
            if ln.get("file"): cmd += ["--voice", f"{at[ln['shot']] + 0.1:.3f}@{tempo:.3f}:{ln['file']}"]
        if vo.get("file"): cmd += ["--narration", vo["file"]]  # one pre-recorded read supplied by the user
        for fx in m["audio"].get("sfx", []):
            if fx.get("file"): cmd += ["--sfx", f"{sfx_start(m, fx):.3f}:{fx['file']}"]
        if (m["audio"].get("music") or {}).get("file"): cmd += ["--music", m["audio"]["music"]["file"]]
        if a.get("beats_file"): cmd += ["--beats", a["beats_file"]]
        s.sh(cmd, "assemble")
        cap = a.get("captions", m["brief"].get("captions", "sidecar"))
        if cap != "off":
            srt = out.replace(".mp4", ".srt")
            c = [sys.executable, os.path.join(SKILLS, "subtitles-captions", "scripts", "make_srt.py"), "--manifest", s.path, "--out", srt]
            if cap in ("burned", "both"): c += ["--burn", out, "--burned", out.replace(".mp4", "_captioned.mp4"), "--run"]
            s.sh(c, "captions")
            burn = cap in ("burned", "both")
        for e in a.get("exports", []):
            if e["aspect"] != m["brief"]["aspect"]:
                if e.get("method") == "reframe":
                    print(f"      (export {e['aspect']}: reframe route post.reframe per shot, then re-assemble)")
                else:
                    ec = list(cmd); ec[ec.index("--aspect") + 1] = e["aspect"]
                    ec[ec.index("--out") + 1] = out.replace(".mp4", f"_{e['aspect'].replace(':', 'x')}.mp4")
                    s.sh(ec, f"export {e['aspect']}")
                    if cap != "off" and burn:
                        ef = ec[ec.index("--out") + 1]
                        s.sh([sys.executable, os.path.join(SKILLS, "subtitles-captions", "scripts", "make_srt.py"), "--manifest", s.path, "--out", srt,
                              "--burn", ef, "--burned", ef.replace(".mp4", "_captioned.mp4"), "--run"], f"captions {e['aspect']}")
        a["output"] = out
        return "done"

    def critique(s):
        m = s.m; rep = os.path.join(s.work, "REPORT.md")
        mid = [s.frame(m["assembly"]["output"], "mid", rep.replace("REPORT.md", "final_mid.png"))]
        v = s.judge(mid[0], m["brief"]["prompt"] + " | style: " + m["brief"]["style"])
        m.setdefault("critique", {})["scores"] = v.get("scores", {})
        lines = [f"# {m['id']}: production report", f"- tier: {m['tier']} ({m.get('tier_reason', '')})",
                 f"- renders: {m['cost']['renders']} / cap {m['caps']['max_renders']}; GPU-min est {m['cost'].get('estimate_gpu_minutes')} actual {m['cost'].get('actual_gpu_minutes')}",
                 "", "| shot | still route/seed | video route/seed | attempts | continuity regens |", "|---|---|---|---|---|"]
        for x in m["shots"]:
            lines.append(f"| {x['id']} | {x['still']['route']}/{x['still'].get('seed')} | {x['video']['route']}/{x['video'].get('seed')} | "
                         f"{len(x['still'].get('attempts', []))}+{len(x['video'].get('attempts', []))} | {x.get('continuity', {}).get('regens', 0)} |")
        fams = sorted({f for x in m["shots"] for p in ("still", "video") for t in x[p].get("attempts", []) for f in LICENSES["routes"].get(t.get("route"), [])})
        lines += ["", "## Weight licences used", *[f"- {LICENSES['families'][f]['name']}: {LICENSES['families'][f]['license']}. {LICENSES['families'][f].get('note', '')} {LICENSES['families'][f]['source']}" for f in fams]]
        events = [x for x in m["log"] if x["event"] in ("cap_hit", "still_cap_reached", "continuity_cap", "narration_overrun", "lut_missing", "no_route", "tier_downgrade")]
        if events: lines += ["", "## Compromises", *[f"- {x['event']}: {json.dumps(x.get('detail'))}" for x in events]]
        lines += ["", "Weight licenses: see each skill's references/requirements.md. LTX weights: Lightricks LTX license (not OSI)."]
        if not s.dry:
            open(rep, "w").write("\n".join(lines) + "\n")
        print("      (report) " + rep)
        m["critique"]["report"] = rep
        return "done"


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("routes")
    for c in ("validate", "tier", "licenses"):
        sp.add_parser(c).add_argument("manifest")
    r = sp.add_parser("run"); r.add_argument("manifest"); r.add_argument("--url", default=os.environ.get("COMFY_URL", "http://127.0.0.1:8188"))
    r.add_argument("--dry-run", action="store_true")
    r.add_argument("--target", choices=["comfyui", "google-colab"], default="comfyui",
                   help="google-colab: drive a running Google Colab ComfyUI (CU estimate, spend gate, hard cap, resume)")
    r.add_argument("--max-cu", type=float, help="google-colab: hard compute-unit cap (default target.budget.max_credits)")
    r.add_argument("--teardown", choices=["offer", "on-cap", "auto"], default="offer")
    pk = sp.add_parser("package", help="build a self-contained bundle for another runtime")
    pk.add_argument("--target", choices=["google-colab"], required=True); pk.add_argument("manifest")
    pk.add_argument("--out", default="dist"); pk.add_argument("--no-zip", action="store_true")
    r.add_argument("--only", default="", help="comma shot ids: worker mode for multi-gpu-dispatch (stills+video only)")
    ap = sp.add_parser("approve"); ap.add_argument("manifest"); ap.add_argument("gate", choices=["bible", "plan", "spend", "final"])
    a = p.parse_args()
    routes = load_routes()
    if a.cmd == "routes":
        for rid, rr in routes.items():
            print(f"{rid:20} {rr['stage']:11} {rr['skill']:22} {rr['workflow']:45} -> {rr['fallback']}")
        errs = check_routes(routes); print("route errors:", errs or "none"); return 1 if errs else 0
    if a.cmd == "package" or (a.cmd == "run" and a.target == "google-colab" and not a.dry_run):
        sys.path.insert(0, os.path.join(SKILLS, "google-colab-runner", "scripts"))
        import colab
        if a.cmd == "package":
            return colab.main(["package", a.manifest, "--out", a.out] + (["--no-zip"] if a.no_zip else []))
        return colab.main(["orchestrate", a.manifest, "--url", a.url, "--teardown", a.teardown] + (["--max-cu", str(a.max_cu)] if a.max_cu is not None else []))
    m = json.load(open(a.manifest))
    if a.cmd == "validate":
        errs = validate(m, json.load(open(SCHEMA))) + rules(m, routes) + check_routes(routes)
        print(json.dumps({"manifest": a.manifest, "valid": not errs, "errors": errs}, indent=1)); return 1 if errs else 0
    if a.cmd == "licenses":
        rows = {rid: dict(zip(("blocked", "notes"), license_check(rid, m["brief"]))) for rid in reachable(routes, m) if rid in LICENSES["routes"]}
        print(json.dumps({"checked": LICENSES["checked"], "territory": m["brief"].get("territory"), "commercial_use": bool(m["brief"].get("commercial_use")), "routes": rows}, indent=1)); return 0
    if a.cmd == "tier":
        t, why = pick_tier(m); print(json.dumps({"tier": t, "reason": why, "estimates": {k: estimate(m, k) for k in ORDER}})); return 0
    if a.cmd == "approve":
        m["gates"][a.gate] = "approved"; json.dump(m, open(a.manifest, "w"), indent=1); print(f"gate {a.gate} approved"); return 0
    return Runner(a.manifest, a.url, a.dry_run, routes, [x for x in a.only.split(",") if x]).run()


if __name__ == "__main__":
    sys.exit(main())
