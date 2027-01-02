---
name: 3d-materials
description: Develop and troubleshoot Blender materials, UVs and procedural surfaces for product and stylized rendering.
---

# 3D Materials


## Make the surface read correctly

Identify the physical family and intended abstraction: dielectric coating, metal, glass, fabric, ceramic or stylized graphic material. Determine what is geometric, what is a normal/bump effect, and what belongs in color. Work on a representative object in the actual scene lighting. A neutral test rig can diagnose the surface, but confirm the result in the final camera.

For ordinary opaque materials, use metallic behavior only for exposed metal. Paint over metal is usually a dielectric top surface. Metals need environments or light cards to reflect; a black metal may indicate a missing reflection source. Keep base values plausible before compensating with exposure.

Roughness controls the distribution of reflections; do not treat it as brightness. Establish the broad response first, then introduce restrained variation. Scale procedural coordinates and texture density to the object's real dimensions. Uniform noise on every channel often produces visual dirt rather than material detail.

## Textures and transparent surfaces

Use color textures with appropriate color interpretation; use non-color data for roughness, normal, metallic and displacement maps where appropriate. Connect normal maps through a normal-map node, and height through bump/displacement intentionally. Verify normal orientation and UV seams. Only use true displacement where geometry density, renderer support and the silhouette justify it.

Glass requires a considered shell, thickness, normals and surroundings. Choose a thin-surface approach only for genuinely thin surfaces and renderer support. Inspect transmission, refraction and caustic expectations in the actual engine; do not assume viewport transparency matches the final render. Do not change a liquid's geometry just to hide a shading issue.

For stylized work, simplify the response deliberately: clean broad value zones, controlled highlight shape, restrained microdetail. Keep material identity consistent across the subject.

## Acceptance

Inspect at intended output scale: does the surface read as its intended material, do highlights have useful shape, are seams visible, and does texture scale match the object? If it fails, isolate lighting vs material with a controlled test. Record texture paths, source, license and dependencies; check missing images before delivery. Do not quietly substitute random textures for reference materials.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
