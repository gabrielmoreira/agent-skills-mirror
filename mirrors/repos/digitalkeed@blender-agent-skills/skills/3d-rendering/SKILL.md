---
name: 3d-rendering
description: Prepare, troubleshoot and verify local Blender renders, color management and compositing outputs.
---

# 3D Rendering


## Inspect the render contract

Record the active scene, camera, engine, frame/range, resolution, percentage scale, aspect, output path, format, alpha needs, color transform and available device. Inspect supported settings in the installed Blender version; never assume an engine identifier or GPU exists. If a requested feature or renderer is unavailable, explain the limitation before substituting one that changes the result.

## Preview before committing

Use low resolution and modest samples to evaluate composition and light. Increase quality only when that preview passes visual review. EEVEE and Cycles differ in visibility, transmission and indirect illumination; evaluate critical material behavior in the intended final engine. CPU rendering is a valid local fallback when the GPU is unavailable; report significant speed consequences.

Diagnose persistent noise before raising sample counts: tiny intense emitters, difficult glossy paths, thin geometry and indirect light can dominate. Denoising can erase thin details and alter texture; compare representative crops. Avoid hard light clamping that destroys the intended dynamic range just to suppress fireflies.

## Color and finishing

Choose a supported view transform for the output and mood. Display transform, exposure and world/light energy are different controls. Record the transform so comparisons are meaningful. Re-render after changes; do not assume an old Render Result reflects current settings.

Use PNG with alpha where requested; inspect edges against light and dark backgrounds to catch premultiplication or halo issues. For compositing, preserve scene-linear HDR data in an appropriate EXR workflow and inspect the intended display conversion. Avoid sharpening, glare and vignette that hide or compete with the subject. Request only passes useful to the downstream work.

For animation, verify representative early, middle and late frames, motion blur and temporal denoising behavior where relevant. Prefer image sequences for recoverable long jobs; encode only after verifying frame count and dimensions.

## Delivery checks

Save scene and output to explicit paths without overwriting unrelated files. For a portable editable handoff, prefer render paths relative to the saved .blend (for example `//final.png`) once its destination is established; check paths after moving a staged file. Reopen the delivered copy and verify it resolves outputs and dependencies inside the intended handoff rather than an earlier scratch directory. Confirm files exist, image dimensions/alpha and intended camera/frame. Open and inspect the final output, including a detail crop if needed. State renderer, device, key quality settings, color transform and any limitations. Report technical completion separately from artistic assessment.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
