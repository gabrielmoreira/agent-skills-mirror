---
name: sculta
description: Create, modify, inspect, convert, render, and export watertight 3D polyhedral models in milliseconds using Sculta (a ~1.7 MB native / ~0.8 MB WASM pure-Rust headless 3D modeling engine). Use whenever a task involves 3D mesh/CAD generation, mechanical parts, gears, enclosures, brackets, threads, lofts, pipes, booleans, 20-format 3D/2D conversion, .glb/analytic B-Rep .step/.3mf/.stl/.obj/.blend export, 4-view .png studio previews, or dimensioned .svg engineering blueprints.
---

# Sculta — Headless 3D Modeling Skill

Pure-Rust headless 3D modeling engine (~1.7 MB native / ~0.8 MB WASM). Evaluates `Sculta-Pipe` into strict, watertight solid geometry in milliseconds with zero GPU. For multi-engine pipelines (rendering, rigging, retopo), route through the goal planner (`achieve`); for standalone CAD, call Sculta directly.

## 1. Interface & On-Demand Reference

- **MCP (preferred):** `sculta-mcp --root <project-dir>` or `npx -y -p sculta-3d sculta-mcp --root <project-dir>` (`eval`, `inspect`, `tx`, `export`; optional `--log <path>` / `SCULTA_MCP_LOG` JSONL journal; `--root` / `SCULTA_MCP_ROOT` confines file I/O). `tools/list` already embeds the compact `Sculta-Pipe` reference. Load advanced topics only when needed: `inspect({ topic: "patterns"|"deform"|"curves"|"uv"|"remesh"|"scene"|"stdlib"|"limits" })` or MCP `resources/read` (`sculta://spec/...`).
- **CLI:** `sculta spec`, `sculta spec --topic <name>`, `sculta spec --gbnf`, `sculta lint --json <file>`, `sculta ledger <session.jsonl>`, `sculta convert <in> -o <out>`, or single-shot:
  ```bash
  sculta eval --strict --critique --profile visual --scene --out scene.glb --render preview.png --view quad --size 1024 < script.sculta
  ```

## 2. Choose Your Workflow Mode

- **Mode A — Exact-Spec CAD Part** (dimensions or tolerances given): batch parametrically into **1–2 `eval` calls** with persistent scalars, `def f(a=1) = expr` macros, `[expr for i in range(n) if cond]` comprehensions, and fused `eval(out=["preview.png", "scene.glb"], scene=true)`. Verify invariants (`WT=ok NM=0 B=0`, `size`, `vol`) and preview once.
- **Mode B — Open-Ended / Complex Multi-Part Hero Prop** (no dimensions given, e.g. tool, watch, camera, vehicle, prop): **do NOT stop at a 1-shot primitive blockout just because `WT=ok` returned in milliseconds.**
  1. Load `sculta spec --topic patterns` (or MCP `inspect({ topic: "patterns" })`).
  2. Decompose into real-world functional sub-parts with distinct `mat(...)` finishes (`color`, `metallic`, `roughness`, `transmission`), `group("sub/part")` hierarchy, contoured `fillet2d([(x,z,r),...])` + `extrude2d(..., plane="xz"|"yz")` profiles, `revolve`/`loft`/`sweep`, conformal `map_surface(...)` curved-surface detailing, and `inst(...)` for repeated fasteners/ticks.
  3. Run a **2–3 pass visual refinement loop**: render `--strict --critique --profile visual --scene --view quad --size 1024`, visually inspect the PNG, and apply **targeted patch edits** (don't rewrite the whole script) to fix silhouette proportions, bevels, contacts, and add secondary/tertiary details. If `--critique` prints no `lint[...]` lines, lint is already clean (`0` findings) — skip any separate `sculta lint` pass.

### Core Rules

1. **Coordinates & units:** Z-up, default meters. Start mm/in parts with `units("mm")` (`--unit mm`). Primitives center at `(0,0,0)` unless `at=(x,y,z)` or `z0=Z` is set. Prefix local helpers with `_` (`_cut = ...`); remove stale parts with `del("name")`.
2. **Skip routine checkpoints & extra PNG embeds:** `eval(strict=true)` auto-rolls back errors and non-manifold results (`WT!=ok`, `NM>0`, `SCULTA_BOOLEAN_APPROXIMATE`). Pass `inline: false` on `eval`/`export` when writing a `.png` to disk without needing it attached as a vision image in chat history. Use `mode: "shaded"|"section"|"wire"|"scale"` for diagnostic previews.
3. **Multi-part scenes:** Always pass `scene: true` (MCP) or `--scene` (CLI) to export/render all named parts with materials intact—never boolean-merge separate objects just to preview them. Without `--scene`, only the last-modified part exports.
4. **Key syntax & pitfalls:** `#` starts comments (`//` is floor division; `/* */` unsupported). A list of meshes acts as its boolean union wherever a mesh is expected (`union([a, b])`, `plate | cut(_holes)`). Make through-cutters taller than the target plate, overlap `add()` joins slightly (`0.02`), and apply `bevel()` before `shell()`.

## 3. Limits (Know Upfront)

- **Statements / eval:** `4,096` (`1,024` on `sculta-server`)
- **Faces / part or prototype:** `200,000` (`subsurf` levels ≤ 4, `icosphere` subdiv 0..5)
- **Lists / `range()` / `at=[...]` / boolean batches:** `512` items/call (`tools * placements <= 512`), `8,192` total comprehension steps/eval
- **Patterns:** `array()` / `radial()` max `256` copies (`64` overlapping CSG unions) — use `inst(proto, at=[...])` for large repeated counts
- **Macros & nesting:** `16` call depth, `2,048` calls/eval, `128` parser levels (~63 nested parens/brackets), `16 MiB` string joins

Run `sculta spec --topic limits` or `inspect({ topic: "limits" })` for full segment/import caps, and see `docs/reference/language-and-formats.md` for complete reference details.

## 4. Verified Recipes

### Meshing Spur Gears (Single-Call Parametric Assembly)
```sculta
units("mm")
m = 2.0
z1 = 12
z2 = 24
h = 8.0
cd = m * (z1 + z2) / 2

def ring(n, r, z=0) = [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), z) for i in range(n)]

_hole = cyl(2.5, h + 4)
pinion = gear(z1, module=m, h=h, bore=3, z0=0)
  | mat("steel", color=(0.62, 0.68, 0.76), metallic=0.9, roughness=0.25)
wheel = gear(z2, module=m, h=h, bore=4, z0=0)
  | cut(_hole, at=ring(6, 13, h / 2))
  | rot(0, 0, 180 / z2)
  | move(cd, 0, 0)
  | mat("brass", color=(0.82, 0.66, 0.28), metallic=0.88, roughness=0.28)
```

### Brushed-Steel 5-Hole Mounting Flange
```sculta
flange = box(4, 2, 0.4)
  | mat("brushed_steel", color=(0.55, 0.68, 0.85), metallic=0.9, roughness=0.25)
  | cut(cyl(0.5, 1.0))
  | cut(cyl(0.25, 1.0), at=[(-1.4,-0.5,0), (-1.4,0.5,0), (1.4,-0.5,0), (1.4,0.5,0)])
section(flange, 0.0)
```

### Beveled Hollow Enclosure
```sculta
enclosure = box(3.0, 2.0, 1.0, z0=0)
  | bevel(vertical, 0.2, segs=3)
  | shell(0.15, open_top=true)
  | mat("anodized_teal", color=(0.18, 0.56, 0.60), metallic=0.7, roughness=0.35)
```

### Helical Threaded Hex Bolt
```sculta
_head = cyl(0.7, 0.4, segs=6, z0=0)
_shank = thread(0.32, 0.42, 0.16, 6) | align_z0(0.38)
bolt = _head | add(_shank)
  | mat("titanium", color=(0.74, 0.78, 0.84), metallic=0.92, roughness=0.22)
```

### Ceramic Mug (Shell + Arc Handle)
```sculta
_body = cyl(0.5, 1.0, segs=32, z0=0) | shell(0.08, open_top=true)
_handle = arc_tube(center=(0.48, 0, 0.5), rx=0.26, rz=0.28, start=-85, end=85, r=0.065)
mug = _body | add(_handle)
  | mat("terracotta", color=(0.72, 0.36, 0.24), metallic=0.0, roughness=0.72)
```

### Multi-Part Rangefinder Camera (Contoured `fillet2d` + `plane="xz"` + Multi-Material `--scene`)
```sculta
units("mm")
w = 132.0
d = 34.0
h = 74.0

_body_plan = fillet2d([(-w/2, -d/2, 9), (w/2, -d/2, 9), (w/2, d/2, 9), (-w/2, d/2, 9)], segs=8)
body_wrap = extrude2d(_body_plan, 7.0, h - 14.0)
  | mat("vulcanite", color=(0.11, 0.11, 0.12), metallic=0.05, roughness=0.82)
top_plate = extrude2d(_body_plan, h - 14.0, h)
  | mat("satin_chrome", color=(0.78, 0.80, 0.82), metallic=0.92, roughness=0.22)
base_plate = extrude2d(_body_plan, 0.0, 7.0)
  | mat("satin_chrome", color=(0.78, 0.80, 0.82), metallic=0.92, roughness=0.22)

lens_barrel = revolve([
  (18, 0), (27, 0), (27, 8), (24, 10), (24, 24), (26, 26), (26, 36), (22, 36), (22, 32), (18, 32)
], segs=48)
  | rot(90, 0, 0) | move(4, -d/2 + 1.0, h * 0.48)
  | mat("black_anodized", color=(0.09, 0.09, 0.10), metallic=0.82, roughness=0.34)
lens_glass = sphere(17.5, segs=32, rings=16) | scale(1.0, 0.28, 1.0)
  | move(4, -d/2 - 31.0, h * 0.48)
  | mat("coated_glass", color=(0.35, 0.52, 0.72, 0.42), metallic=0.05, roughness=0.06, transmission=0.85, ior=1.52)

_crank_profile = fillet2d([(0, 0, 0), (16, 0, 1.5), (20, 6, 1.5), (17, 9, 1.5), (12, 4, 1.0), (0, 4, 0)], segs=4)
rewind_crank = extrude2d(_crank_profile, -2.5, 2.5, plane="xz")
  | move(-48, 0, h)
  | mat("satin_chrome", color=(0.78, 0.80, 0.82), metallic=0.92, roughness=0.22)
```
Render and verify together: `sculta eval --strict --critique --profile visual --scene --render camera.png --view quad --size 1024 --out camera.glb camera.sculta`.
