# _step.py: what the library's Blender scripts share: their arguments, the licence sidecar, loading a .glb and writing
# one with its sidecar. A script finds it beside itself:
#   sys.path.insert(0, os.path.dirname(__file__))
#   from _step import NAME, fail, argv, opt, sidecar, load, meshes, save
# `raea blender run blender/X.py` copies it into the project's blender/ folder with the first script that imports it.
import bpy, sys, os, json
from mathutils import Vector

# the running script's file name, for its FAILED/APPLIED lines and the sidecar's steps
NAME = os.path.basename(getattr(sys.modules["__main__"], "__file__", "") or "script")


def fail(why):
    print(f"FAILED  {NAME}: {why}", file=sys.stderr)
    sys.exit(1)


def argv():
    return sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(a, k, d=None):
    return a[a.index(k) + 1] if k in a and a.index(k) + 1 < len(a) else d


def sidecar(src):
    for c in (src + ".json", os.path.splitext(src)[0] + ".json"):
        if os.path.isfile(c):
            return json.load(open(c))
    fail(f"no licence sidecar for {src}: write {src}.json as {{\"source\": URL, \"license\": \"CC0\", \"credit\": \"\"}}")


def load(src):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if not src.lower().endswith((".glb", ".gltf")):
        fail(f"{src}: give a .glb (convert.py makes one)")
    bpy.ops.import_scene.gltf(filepath=src)


def meshes():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def b(p):
    # raea (x, y up, z toward the viewer) to Blender (x, y away, z up)
    return Vector((p[0], -p[2], p[1]))


def save(out, side, step, only=None, **gltf):
    # OUT as one .glb (only these objects when given; gltf adds exporter options) and OUT.json: the sidecar with step
    # appended to its steps
    if only is not None:
        bpy.ops.object.select_all(action="DESELECT")
        for o in only:
            o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, use_selection=only is not None, **gltf)
    json.dump({**side, "steps": list(side.get("steps", [])) + [step]}, open(out + ".json", "w"), indent=2)
