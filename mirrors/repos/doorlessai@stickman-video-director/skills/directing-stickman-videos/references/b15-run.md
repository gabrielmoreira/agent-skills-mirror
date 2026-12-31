# B15 · Storybook Economics

Make the economics visible in one choice. Show the first deal, change one incentive, then show who changes their mind and how much they gain or lose. A price can smile. A bill can grow legs. Save the chart for the calculation the viewer needs to check.

## Build from the user's story

1. Keep the approved narration and identify the decision, unit and time horizon. Write down both sides of the transaction. For a hypothetical example, use explicitly illustrative figures. Check the arithmetic before drawing.
2. Put a project outside the installed Skill. Write the four files shown in [the tiny working example](../scripts/b15/example/). The agent authors the cast, props and actions in the project. Replacing just the words will leave stale visuals. Do not ask the viewer to write Python.
3. Set `request.json` fields `style` (B15), `ratio` (16:9 or 9:16), `seconds` and `story`. Store any prices or rates once, by name. Render every price, total and chart from the same values. Use `cues.json` as an ordered array of objects with start, end in seconds and verbatim text. Use natural speech breaks. Match the approved take and keep ranges disjoint. In `effects.json`, cue each physical event as [seconds, sound name, pan from -1 to 1, gain]. Empty effects are allowed.
4. Author `scene.py` with `draw(a,t,spec,cues)`. Time is in seconds, sampled at 30 fps. Compose at 960 × 540 or 540 × 960 logical units, rendered at 2×. Use `a.portrait` to restage the shot. Leave the bottom fifth free for warm handwritten captions. Use deterministic timing and keep each frame independent.
5. Keep outlines fine, warm flat colors, offset shadows and handwritten signs. Pick original hair, clothing, silhouette and one readable reaction for each change of incentive. Never trace reference footage. Anchor the same world point to both prop and hand at every frame of contact. Check pickup, hold, release and who owns the object after a cut.

[Canvas](../scripts/b15/canvas.py) provides drawing, transforms, price tags, handwritten marks, blinks and easing. [Actors](../scripts/b15/actors.py) provides poses, gaze, tilt and arm endpoints. In [shots](../scripts/b15/shots.py) choose a comparison with `split`, a common-scale ledger with `bars`, accumulation with `pile`, a corporate character with `brand_actor`, an object swap with `metaphor`, a background change with `layers`, an occluded reveal with `reveal` or a detail cut-in with `zoom_in`. Stage at least one real action before showing a total.

## Run and review

Use Python with [NumPy and skia-python](../scripts/b15/requirements.txt), FFmpeg with libx264 and ffprobe. Install missing packages in the user's project environment after permission. Keep binary wheels and rendered media outside the Skill. Lettering uses local fonts, then the Skill's shared fonts. If a glyph is missing, set `B15_FONT` to a licensed local font covering the script.

From the installed Skill directory, check the example first. Both commands execute the specified project's Python, including the check. Only run code you authored or reviewed. Never run an untrusted scene downloaded from elsewhere.

```sh
python3 scripts/b15/run.py --project scripts/b15/example --check
python3 scripts/b15/run.py --project "$PROJECT" --output "$PROJECT/picture.mp4"
```

Set `PROJECT` to the external story folder. Use a fresh output name. The first command samples frames. The second streams the silent picture to H.264 and checks the decoded dimensions and frame count. For repeatability, compare the same project's `sha256` frame map in both runs under identical fonts and dependencies. This checks rendering consistency. Separately review all handoffs, readability at phone size, actual totals, the final audio and [caption delivery](caption-delivery.md). The silent picture is an intermediate.
