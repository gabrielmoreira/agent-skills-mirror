---
name: 3d-modeling
description: Build or refine Blender props, product geometry and procedural objects with appropriate proportions, topology and detail.
---

# 3D Modeling


## Choose construction for the deliverable

Begin with silhouette and large ratios: width/height/depth, taper, opening, handle and contact points. Inspect front, side and three-quarter views; a convincing camera angle can hide malformed geometry. Establish scene units and measure dimensions before adding bevels, displacement or thickness.

- Product still: prioritize silhouette, highlight continuity and visible construction. Clean nondeforming n-gons can be acceptable on planar regions; all-quads is not an automatic quality target.
- Deforming or subdivided asset: plan edge flow around bending regions and use support loops deliberately. Inspect the evaluated mesh, not only the cage.
- Procedural object: expose parameters that correspond to meaningful shape changes. Test a narrow and wide setting; check instance bounds and transform behavior.
- Runtime asset: budget geometry by screen-space importance; preserve useful pivots and separate materials only when needed.
- Fabrication: evaluate watertightness, thickness and manifoldness specifically; an attractive render is insufficient.

## Construction sequence

Block out large masses with primitives or profiles. Add real thickness at visible openings, seams and transparent shells. Use curve profiles or revolved sections for rotational products when they preserve editable design dimensions. Add bevels according to physical scale and camera distance, not a universal width. Apply or account for nonuniform scale before judging modifier behavior; do not destructively apply transforms on rigged or linked objects without checking dependencies.

Use booleans for appropriate cuts; inspect grazing highlights for pinching and coplanar artifacts. Prefer topology changes over stacking shading modifiers to hide bad shape. Inspect face orientation and intended hard/soft edges. Weighted normals can help particular hard-surface meshes; they do not repair geometry or guarantee correct reflections.

## Functional shapes in the chosen view

Where recognition depends on a mechanism, distinguish attachment, grip, outlet and control. Check the final-camera silhouette alongside a side view: projection can turn a usable-looking handle into a short nozzle, or merge adjacent mechanisms. Revise the smallest responsible part or its orientation while preserving plausible attachment and clearance. Do not invent physical certification or add hidden engineering detail to solve a screen-space problem.

## Acceptance

Check silhouette from multiple sides, contact with supporting surfaces, accidental intersections, bevel continuity, open edges appropriate to the asset, and modifier behavior at final resolution. Nonmanifold geometry is a context-dependent finding, not always a defect. Show a clay or wireframe view alongside the shaded result when useful. For a narrow edit, preserve material, lighting and camera choices unless they prevent evaluation.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
