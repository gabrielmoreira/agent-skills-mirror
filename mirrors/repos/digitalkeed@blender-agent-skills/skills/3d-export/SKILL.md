---
name: 3d-export
description: Prepare editable Blender scenes and runtime 3D assets with verified transforms, materials and dependencies.
---

# 3D Export


## Match the destination

Establish whether the handoff is an editable .blend, a rendered image/sequence, a glTF/GLB runtime asset, another DCC exchange or fabrication geometry. Do not treat these as interchangeable. Keep a source working copy and export to a separate explicit path.

For editable Blender delivery, preserve meaningful object names, modifier stacks and materials. Pack local textures when appropriate and permitted by their licenses; record assets that remain externally referenced. Check linked libraries and fonts as well as images. Reopen a saved copy in a separate process to verify dependencies when feasible.

For runtime delivery, set scale, axes, origin/pivot and hierarchy intentionally. Export only the intended objects, not lights/cameras/backdrops by accident. Decide which modifiers need evaluation and whether procedural textures need baking. Blender shaders, constraints and custom nodes do not necessarily translate. Verify a supported material path rather than assuming visual parity.

Set polygon and texture budgets from the actual target device and screen size. Preserve silhouettes and shading seams during simplification. Inspect UVs, normals, texture color interpretation, transparency, animation clips and bounds. Bake details only when needed; retain editable source geometry.

## Verify the artifact

Import the exported file into a fresh scene or the actual target viewer. Check dimensions, orientation, pivot, hierarchy, materials, missing textures, clipping and animation. Compare a representative view with the Blender reference. A successful exporter return code is insufficient.

For fabrication, inspect manifoldness, wall thickness, scale and process-specific tolerances; do not claim print or manufacturing readiness without the required checks. For untested destinations state what was verified and what remains target-specific.

Deliver source and export with short usage notes, dependencies, asset attribution and known compromises. Do not add an open-source license for third-party material or assets without checking rights.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
