---
name: 3d-lighting
description: Design and refine Blender lighting, reflection shapes and subject separation for product shots and small scenes.
---

# 3D Lighting


## Start with a lighting intention

Describe what the light should reveal: curvature, silhouette, texture, transparency or atmosphere. Inspect the camera, object scale, surface response and current exposure first. Preserve the intended mood; a dark scene is not automatically underlit.

Build the dominant source first and render a preview. Establish direction, source size relative to subject, shadow softness and highlight placement. Add fill only where important shape is unreadable. Add edge or background separation only if needed. A three-light setup is an option, not a requirement.

## Shape reflections as part of the composition

For polished objects, the reflected source is part of the visible design. Move, rotate or resize the area light to shape the highlight before changing roughness. Tall narrow sources can trace a curved edge; broad sources can describe a front face. Avoid uniformly white metal and glass with no readable edges.

Use light/background contrast, negative fill or reflection cards when suitable. Distinguish emitting lights from visible cards, and check engine-specific visibility controls before relying on them. Keep grounding shadows where they communicate contact; avoid accidental floating or excessively crushed contact areas.

Changing a source's size may change perceived illumination depending on the engine's power convention. Compare exposure under fixed settings and compensate deliberately. Do not prescribe wattage without considering scale, distance and renderer. Separate artistic exposure choices from diagnosing missing illumination.

## Mixed-source lighting

When the brief calls for warm interior and cool exterior light, identify receiving surfaces where each source should visibly contribute: a side plane, pale tile, metal reflection or shadow transition. A blue window rectangle and a cool RGB setting do not prove cool illumination reaches the scene. Inspect the render at fixed exposure. If the effect is unclear, render a low-cost source-isolation or source-off comparison before increasing saturation or adding lights. Keep camera and materials fixed for that diagnosis, and restore the combined setup afterward. Check whether the dominant source washes out the secondary contribution or changes a required material identity. Use the smallest intensity, direction, size or fill adjustment that supports the intended balance; dramatic color separation is not a universal requirement.

## Diagnose before adding lights

| Symptom | First investigation |
| --- | --- |
| Flat subject | Dominant direction, fill ratio, camera-facing light |
| Dark metal | Reflection environment and source orientation |
| Blown highlight | Source shape/intensity, roughness and display transform |
| Lost silhouette | Background value and rim placement |
| Muddy glass | Background contrast, shell thickness, bounce settings |
| Noisy tiny highlights | Tiny intense sources, roughness and indirect paths |

Inspect a rendered camera preview and a thumbnail. Check that the eye goes to the subject, major planes separate and light sources support a coherent scene. Change one light group at a time when diagnosing. For relighting-only requests, leave object geometry and camera untouched unless the user asks otherwise.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
