#!/usr/bin/env python3
"""Turn converted Comfy-Org templates (convert.mjs output) into the lean graphs this collection ships. Stdlib only.

  python adapt.py <dir with converted *.api.json> <skills dir>

Official templates carry optional branches behind If/Else switches (turbo LoRAs, prompt rewriters, second passes) plus
compare/preview outputs. ComfyUI validates every model name it can reach, so an unused branch still demands its weights.
For each graph below this script:
  1. applies the listed edits (SETS override inputs, NEW adds nodes, DROP removes extra output nodes);
  2. folds every ComfySwitchNode whose switch is a constant, keeping only the chosen branch;
  3. prunes nodes no output depends on (this also removes disconnected leftovers in the templates).
Samplers, sigmas, shifts and model files are never changed.
"""
import copy, json, os, sys

OUTPUTS = {"SaveImage", "SaveImageAdvanced", "SaveVideo", "SaveAudio", "SaveAudioMP3", "SaveAudioAdvanced"}


def link(v): return isinstance(v, list) and len(v) == 2 and isinstance(v[0], str) and isinstance(v[1], int)


def fold(wf):
    """Resolve constant switches and pass-through text previews, then drop everything no save node needs."""
    wf = copy.deepcopy(wf)

    def const(v):
        if not link(v): return v
        n = wf.get(v[0], {})
        return const(n["inputs"]["value"]) if n.get("class_type") == "PrimitiveBoolean" else None

    def target(v):
        while link(v) and v[0] in wf:
            n = wf[v[0]]; i = n["inputs"]
            if n["class_type"] == "ComfySwitchNode" and isinstance(const(i.get("switch")), bool):
                v = i["on_true" if const(i["switch"]) else "on_false"]
            elif n["class_type"] == "PreviewAny":
                v = i["source"]
            else: break
        return v

    for n in wf.values():
        for k, v in list(n["inputs"].items()):
            if link(v): n["inputs"][k] = target(v)
    keep, todo = set(), [i for i, n in wf.items() if n["class_type"] in OUTPUTS]
    while todo:
        i = todo.pop()
        if i in keep: continue
        keep.add(i); todo += [v[0] for v in wf[i]["inputs"].values() if link(v)]
    return {i: n for i, n in wf.items() if i in keep}


def node(cls, title, **inputs): return {"inputs": inputs, "class_type": cls, "_meta": {"title": title}}


H3 = {"105:104.width": 1344, "105:104.height": 768, "105:104.length": 124, "105:104.prompt": "", "105:15.noise_seed": 0}
R2V = {"136.width": 1344, "136.height": 768, "136.length": 124, "129.noise_seed": 0, "138.value": ""}
LAST = {"last": node("LoadImage", "Last frame", image="last.png")}
# output path: (template, SETS, NEW nodes, DROP nodes)
GRAPHS = {
    "flux3-klein-stills/ming_image_02_design_t2i": ("image_ming_image_01_design_t2i", {
        "80:76.switch": False, "80:77.value": "", "80:26.noise_seed": 0, "80:59.value": 1280, "80:60.value": 704}, {}, []),
    "flux3-klein-stills/minimax_h3_image_t2i": ("image_minimax_h3_image_t2i", {
        "23:22.switch": False, "23:24.value": "", "23:7.seed": 0, "23:5.width": 2048, "23:5.height": 1152}, {}, []),
    "image-edit/flux3_klein_edit": ("image_flux3_klein_distilled_image_edit", {
        "4.text": "", "7.seed": 0, "11.image": "source.png"}, {}, []),
    "image-edit/flux3_klein_edit_ref": ("image_flux3_klein_distilled_image_edit", {
        "4.text": "", "7.seed": 0, "11.image": "source.png", "17.images.image1": ["12", 0]},
        {"12": node("LoadImage", "Reference (identity)", image="reference.png")}, []),
    "image-edit/kandinsky_imagesr2_upscale": ("utility_kandinsky_imagesr_2_0_upscale_image", {"3.image": "source.png", "24:4.value": 2}, {}, []),
    "ltx25-image-to-video/ltx25_dfr_i2v": ("video_ltx2_5_dfr_i2v", {
        # width/height are the stage-1 size, like the other LTX graphs here; the output is twice that
        "5953:5904.resize_type.width": ["out_w", 1], "5953:5904.resize_type.height": ["out_h", 1],
        "5953:5901.value": False, "5953:5508.value": "", "2004.image": "start.png",
        "5953:5791.length": 121, "5953:5792.frames_number": 121, "5953:5808.noise_seed": 0, "5953:5843.noise_seed": 0},
        {"base_w": node("PrimitiveInt", "Stage-1 width", value=640), "base_h": node("PrimitiveInt", "Stage-1 height", value=352),
         "out_w": node("ComfyMathExpression", "Output width", **{"expression": "a * 2", "values.a": ["base_w", 0]}),
         "out_h": node("ComfyMathExpression", "Output height", **{"expression": "a * 2", "values.a": ["base_h", 0]})}, []),
    "minimax-h3-video/h3_i2v": ("video_minimax_h3_i2v", {**H3, "114.image": "start.png"}, {}, []),
    "minimax-h3-video/h3_flf2v": ("video_minimax_h3_i2v", {**H3, "114.image": "start.png", "105:104.last_frame": ["last", 0]}, LAST, []),
    "minimax-h3-video/h3_fast_i2v": ("video_fastvideo_fasth3_i2v", {**H3, "136.image": "start.png"}, {}, []),
    "minimax-h3-video/h3_reference_to_video": ("video_minimax_h3_r2v", {**R2V, "137.image": "ref1.png", "139.image": "ref2.png"}, {}, []),
    "character-swap-h3/h3_character_swap_official": ("video_minimax_h3_character_swap", {**R2V, "137.image": "ref.png", "139.file": "source.mp4"}, {}, []),
    "video-inpaint-remove/void_remove": ("utility_void_video_inpainting", {
        "4.file": "source.mp4", "167:6.text": "", "167:149:78.text": "person", "167:141.noise_seed": 0}, {}, ["48"]),
    "video-upscale/relayvsr_x2_video": ("utility_relayvsr_video_x2_upscale", {"1.file": "source.mp4", "108:6.seed": 0}, {}, []),
    "video-upscale/relayvsr_x4_video": ("utility_relayvsr_video_x4_upscale", {"1.file": "source.mp4", "108:6.seed": 0}, {}, []),
    "music-sfx/music_ace_music_flash": ("audio_ace_music_flash", {"2.value": "", "3.value": "", "4.value": 30, "5.seed": 0}, {}, []),
    "background-matte/birefnet_v2_transparent": ("utility_birefnet_v2_remove_background", {"17.image": "source.png"}, {}, []),
}


def build(src):
    for out, (tpl, sets, new, drop) in GRAPHS.items():
        wf = json.load(open(os.path.join(src, tpl + ".api.json"))); wf.update(copy.deepcopy(new))
        for t, v in sets.items():
            nid, _, inp = t.partition(".")
            if nid not in wf: raise SystemExit(f"{out}: template changed, no node {nid}")
            wf[nid]["inputs"][inp] = v
        for i in drop: del wf[i]
        yield out, tpl, fold(wf)


if __name__ == "__main__":
    for out, tpl, wf in build(sys.argv[1]):
        skill, name = out.split("/"); d = os.path.join(sys.argv[2], skill, "workflows"); os.makedirs(d, exist_ok=True)
        json.dump(wf, open(os.path.join(d, name + ".api.json"), "w"), indent=1, ensure_ascii=False)
        print(f"{out}: {len(wf)} nodes from {tpl}")
