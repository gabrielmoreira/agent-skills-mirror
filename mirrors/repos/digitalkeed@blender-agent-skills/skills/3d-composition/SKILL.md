---
name: 3d-composition
description: Compose Blender scenes through camera placement, focal length, framing and staging for an intended image or sequence.
---

# 3D Composition


## Compose before detailing

Identify the image's main subject and destination. A square thumbnail, portrait social crop and wide hero with copy space need different framing. Establish aspect ratio and any safe area first. Use neutral materials to judge large shapes and overlaps without attractive shading masking problems.

Choose camera position for perspective, then focal length for framing. Moving the camera changes perspective; changing focal length from the same position primarily changes field of view. A long lens is not a universal product-shot improvement. Use orthographic projection intentionally for diagrammatic or graphic work.

## Arrange the frame

Make the hierarchy readable at thumbnail scale. Check silhouette, foreground/background overlaps, edge tangencies, accidental crops, visual weight and negative space. Place secondary props to support the story, not to fill every empty region. A centered composition can be correct; thirds are a tool rather than a requirement.

Set camera clipping relative to scene scale. Place focus on the feature that must be legible. Use depth of field only when it reinforces hierarchy; a blurred subject or excessive miniature appearance is a failure if the brief requires product clarity. Check crop after every resolution/aspect change.

For a product, show construction-defining features and enough supporting surface to establish contact. For a small environment, establish a focal path and avoid equally prominent details everywhere. For a sequence, inspect multiple frames for clipping, occlusion and continuity before a full render.

## Recognition at overlaps

Check required small features in the shaded camera view as well as the large blockout. Similar thin parts can merge even when their meshes do not intersect. Inspect attachment points and the negative gap between silhouettes. Try the smallest orientation or staging adjustment first; compare with camera, exposure and lighting fixed. Reframe only when local staging cannot preserve both readability and the intended construction. A scene can satisfy overall hierarchy while still needing a local readability correction.

## Acceptance

Inspect the actual camera image, a thumbnail and destination crops. Check the subject's importance, silhouette separation, useful negative space and visibility of required features. Where variants help resolve an ambiguous framing decision, compare a few low-cost camera previews with consistent materials and lighting. Preserve the chosen camera for later material and lighting comparisons.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
