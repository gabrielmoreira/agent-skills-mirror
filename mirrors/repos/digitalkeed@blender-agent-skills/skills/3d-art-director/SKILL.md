---
name: 3d-art-director
description: Create and refine complete Blender product shots, stylized objects and small scenes from a brief. Use for work spanning multiple 3D production stages; use a specialist skill for a narrow edit.
---

# 3D Art Director


Turn the brief into a coherent image and an editable scene. Start with the intended use: an image, animation, interactive asset or fabrication model needs different geometry and validation. Initial scope is product visualization, stylized props and small composed scenes. Character rigging, production simulation and fabrication certification need specialist validation beyond this package.

## Establish direction

Extract subject, reference, mood, materials, deliverable, aspect ratio and constraints. Infer reversible details; ask only when ambiguity changes the subject or deliverable. Describe the visual concept in a few sentences: focal subject, silhouette, palette, light behavior and camera. Respect explicit references instead of imposing a house style. References guide visual relationships; they do not justify copying a protected asset or inventing product specifications.

## Load only the needed guidance

The modules are siblings in this repository. Resolve paths relative to this file, not the working directory. For a narrow task, load the matching module and keep the rest of the scene intact. Each module also works independently.

| Decision | Read |
| --- | --- |
| Silhouette, shape, topology, procedural construction | [Modeling](../3d-modeling/SKILL.md) |
| Surface behavior and textures | [Materials](../3d-materials/SKILL.md) |
| Light, reflections and separation | [Lighting](../3d-lighting/SKILL.md) |
| Camera, framing and staging | [Composition](../3d-composition/SKILL.md) |
| Sampling, color management and finishing | [Rendering](../3d-rendering/SKILL.md) |
| Diagnosing visible weaknesses | [Review](../3d-review/SKILL.md) |
| Editable handoff or runtime asset | [Export](../3d-export/SKILL.md) |

If a sibling is missing, use the installed specialist when available; otherwise state the limitation and continue with the capabilities actually present. Do not invent tool names or silently install dependencies.

## Required features must survive the final camera

For a scene with several named subjects or mechanisms, keep a compact brief-to-image checklist: required feature, its intended view, and evidence from the preview. Presence in the object list is not evidence that a viewer can recognize it. Check distinctive functional parts as well as whole objects; a handle can be present but foreshortened or confused with a neighboring tube. Resolve those ambiguities in blockout or an inexpensive shaded preview before adding detail. Do not add arbitrary prop counts or a fixed scene layout.

When the brief calls for contrasting light sources, verify their visible effects on receiving surfaces, not just their configured colors or visible emitter. Treat feature readability and lighting intent as separate checks from successful rendering.

## Production loop

1. Inspect the scene and establish an editable working copy. Record assumptions and any source assets.
2. Block out the major masses at plausible scale. Choose the camera early; judge silhouette, crop and overlaps with neutral materials.
3. Resolve the subject's large shapes before adding details. Develop materials and lighting together because reflections determine how surfaces read.
4. Render a modest preview. Inspect the actual image at thumbnail and detail scale. For reflective or transparent work, inspect a real render rather than relying on solid viewport shading.
5. Name the largest visible problem, make a targeted revision, and compare under the same camera and exposure. Change coupled variables together only when necessary to test a clear hypothesis.
6. Produce the requested final files after the preview supports the brief. Verify final framing, texture dependencies and output settings. Include a brief account of what was inspected and what remains untested.

Stop when the result meets the brief and remaining changes are preference rather than defects. If two targeted revisions do not improve a problem, revisit the diagnosis instead of adding detail or increasing samples blindly. Never use a numerical technical audit as proof of artistic quality.

## Helpers and examples

When this full repository is present, [scene_audit.py](../../shared/blender-scripts/scene_audit.py) produces read-only scene evidence and [build_examples.py](../../shared/blender-scripts/build_examples.py) creates isolated demonstration scenes in background Blender. Neither is required to invoke this skill. See [example briefs](../../evaluations/briefs.md) for unfamiliar tasks and scope-preservation checks.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
