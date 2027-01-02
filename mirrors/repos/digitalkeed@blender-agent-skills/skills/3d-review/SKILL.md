---
name: 3d-review
description: Critique 3D renders and scene evidence against a brief, prioritize visible defects and guide targeted revisions.
---

# 3D Review


## Evidence first

Read the brief and inspect the image. If only a scene or logs are available, obtain a camera preview or clearly limit the review to technical observations. Do not invent visual findings from object names, sample counts or a successful render log. Respect a deliberate style; photorealism is not the default target for every brief.

Review in this order: subject and hierarchy; silhouette and proportions; camera and composition; lighting and value separation; material identity; small detail; noise and output defects. A sharp, clean render with the wrong subject still fails.

Use two scales: thumbnail for hierarchy and value structure, detail for texture, bevels, intersections, noise and alpha edges. Use clay, wireframe or multiple angles only when they resolve a specific uncertainty. Visible black regions may be reflection or intentional shadow rather than missing material; test before prescribing a fix.

## Compare the brief with visible evidence

Separate overall completion from local weaknesses. For each named mechanism or contrasting light source in the brief, ask what a viewer can recognize in the final image. Do not count an object name, modeled component or configured light color as visual proof. A substantively successful scene can still have a confusing overlap or weak secondary-light contribution; describe its practical effect without declaring the whole scene a failure.

## Give actionable findings

For each meaningful finding, describe the visible evidence, likely cause, smallest useful change and a way to verify improvement. Separate confirmed defects from hypotheses and taste preferences. Prioritize a small number of changes with the largest effect. Do not pad the review with generic advice.

Example: “The left metal edge merges with the background at thumbnail size. Try moving the strip light outward so its reflection reaches that edge; compare at the same exposure.” This is more useful than “improve the lighting.”

If editing is requested, save a comparison image before revision, change the diagnosed factor, and compare at matched camera, exposure and resolution. If reviewing only, deliver findings without modifying the scene. Stop once the brief is met; after two unsuccessful targeted changes revisit the diagnosis. Never present a numerical rubric as objective proof of artistic quality.

## Completion

State what was inspected, the main remaining issue, and whether the result meets the actual brief. Keep technical warnings distinct from visible quality judgments. If a limitation prevents evaluation, identify the missing evidence precisely.

## Execution and evidence

Use an available Blender connector or a separate background Blender process. With the connector, first inspect addon status and scene information; use its image/viewport tool to see the result. If disconnected, report that and use background Blender when installed. Do not imply that available tools prove a live connection.

Before editing an existing file, inspect its scene, active camera, units, renderer, frame and output settings. Preserve unrelated objects and collections. Save a new working copy before destructive edits; never clear a user's scene to run an example. Operate on named targets rather than the current selection. Inspect Blender version and available properties before using version-sensitive features. Find shader nodes by type rather than localized name, set rendered material values on node inputs, and handle unsupported renderer/enum assignments explicitly. A renderer or color transform substitution must be reported.

Use local modeling, procedural materials and local rendering by default. External generation, paid assets and cloud rendering require existing spending authorization. Track source and license for imported assets. Never claim a render was inspected when only settings or logs were checked.
