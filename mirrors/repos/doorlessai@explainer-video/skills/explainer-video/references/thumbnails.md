# Thumbnails for Explainer Video

Find the full checkout at `../../..` from this file or at `$HOME/.cache/doorlessai/explainer-video`. Use the **same checkout** for `docs/thumbnails/` and the script. If neither contains the gallery assets, provide a brief and five headline options and explain that rendering requires the full project. Do not bootstrap the video engine, run TTS, or install services for cover-only work.

## Choose a moment before choosing words

1. Read the topic, audience, approved title and script. If a clip is supplied, inspect relevant frames and the supplied transcript. Pick a decisive visible moment, a consequence, and a contrast or clue. Record what actually supports each promise, with seconds where available. Keep simulations and fictional examples clear. No invented prices, durations, outcomes or performance guarantees.
2. Write **five** distinct, short, idiomatic hooks in the requested language. Default to English for English material. Test one concrete outcome, visual mystery, surprising contrast, exact number if supported, and action. Replace a weak or unsupported angle. Preserve quantities and units. Let the image answer part of the question. Compare against the approved title to avoid repeating it. Do not change video titles, descriptions or masters.
3. Choose **three** distinct visual ideas. Compare the action, the visible outcome and a revealing detail. Use different assets or materially different shots where available. A repeated frame with new gradients, palette or typography counts as a layout study. Label it accordingly. Inspect the sources side by side and leave near-duplicates out of the recommended set. Use the brief below for original work. The local topic-only generator gives rough suggestions without understanding video or verifying claims. Improve them before final delivery. Each candidate may have its own evidence and one may deliberately omit text.
4. Use an actual still, three video timestamps, or a relevant code drawing. Cover art can be generated separately when requested and permitted. Generate only a clean base plate with negative space, using the exported `art-prompt.txt` or the editor prompt. Supply it via `--image`. Keep type in SVG. Never count a stock JPG with baked text as an editable master. Do not call a paid provider without authorization. No uploading, posting or account changes are part of this workflow.
5. Inspect the exported images at 168 pixels wide, on desktop and on mobile. Check the subject, legibility, edge cropping, baked titles, safe lower right, punctuation, and evidence. Adjust frames, pan, zoom, layout or words. For portrait use `--vertical`, inspect the 1080×1920 result and reframe. For a one-variable test keep the same image, crop and layout, change only the words.

## Inputs and commands

Run from the repository root, using a fresh output directory each time. All assets are local. Each render writes A/B/C SVG, a contact page, five hook options and evidence, a reusable project, and an optional artwork prompt. Add `--jpeg` on macOS with Swift and WebKit for three JPGs. Other platforms can use the editor's JPG button. SVG typography uses system fonts, so deliver checked JPGs for pixel consistency.

```sh
node skills/explainer-video/scripts/thumbnail.mjs --reference 014 --topic "Recovering deleted files" --hooks hooks.json --image clean.jpg --out covers/new-story
node skills/explainer-video/scripts/thumbnail.mjs --case 046 --mode art --out covers/vault
node skills/explainer-video/scripts/thumbnail.mjs --case blackhole-glsl --out covers/blackhole
node skills/explainer-video/scripts/thumbnail.mjs --brief brief.json --video demo.mp4 --at 1.2,4.5,8 --out covers/frames
node skills/explainer-video/scripts/thumbnail.mjs --brief brief.json --image clean.png --out covers/painted
node skills/explainer-video/scripts/thumbnail.mjs --project covers/painted/project.json --vertical --out covers/vertical
```

For a demonstration without clean artwork, the default command writes only `art-prompt.txt` and `choices.txt`. Supply a clean local image with `--image` to render the design. The gallery and default CLI never substitute demo screenshots. Only use `--mode code` to explicitly inspect drafts made from the original video frames.

A topic can be passed as `--topic` with `--evidence` and an optional `--hooks` file (a five-string JSON array). For a full brief use UTF-8 JSON. The following is an example about a **fictional** battery demo. Replace all claims and scene notes to match the actual source.

```json
{
  "topic": "Battery life experiment",
  "title": "How I changed my battery settings",
  "evidence": "In this fictional test the recorded runtime rose from 6 to 18 hours after one setting changed.",
  "hooks": ["6 → 18 HOURS", "ONE SETTING?", "WHAT CHANGED?", "THE BATTERY TEST", "TRIPLE THE TIME?"],
  "layouts": [3, 2, 7],
  "variants": [
    {"hook":"6 → 18 HOURS", "evidence":"Opening and closing runtime readouts."},
    {"hook":"ONE SETTING?", "evidence":"The single settings change."},
    {"hook":"WHAT CHANGED?", "color":"#e73223", "evidence":"Final result after the change."}
  ]
}
```

Layout IDs are 1 cinematic tension, 2 big number, 3 split contrast, 4 scale shift, 5 blueprint, 6 comic clash, 7 type first, 8 map trail, 9 miniature, 10 close-up, 11 whiteboard, 12 surreal. Optional variant keys include `frame` (0–2, or −1 for a code illustration), `zoom` (1–3), `pan` and `focus` (0–100). For layout 6 an imported subject uses a comic cutout. Set `fullComic` to true for a full-bleed illustrated scene with its own burst. Use two different source frames for split contrast only when they accurately show a change.

## Using a reference

Open the [Thumbnails tab](../../../docs/index.html#thumbnails). Its 133 finished examples illustrate 22 reusable compositions. Click a thumbnail to see the original JPG, the visual roles and the action 用到我的视频. The original JPG contains embedded text. Choose one of two paths.

- **交给 Skill 设计** creates a brief for a fresh subject. The web page copies instructions and does not generate artwork. Read the supplied script or inspect the clip. Translate the visual roles into new objects, actions and evidence. For #014 show a small action and a surprising reaction. For instance, [an accidental deletion](../../../docs/thumbnails/014.html) uses a delete key and a panicked folder. The original switch, overheated chip and headline belong to the demonstration only.
- **用图片排字** uses a clean image chosen on the device. Write a new headline and select a placement and aspect ratio. Compare the draft with the reference and download the JPG. This is a local layout preview. It cannot redraw subjects or remove words from an existing image. Closing the preview clears the imported image.

For a new topic use `--reference 014` with the actual topic and an image or video. Use the reference to guide artwork and composition, then inspect the result. The renderer borrows a layout and palette. An imported picture keeps its original contents. A single picture yields layout studies. For genuinely different A/B/C concepts select three different moments or render each clean plate separately. When artwork is missing, show targeted text-free prompts before rendering. Reserve `--case` for working on the demonstration itself.

In the gallery, 用示例底图试排 opens a clean illustration **in the same dialog**. [004](../../../docs/thumbnails/004.html) includes six scenes, 014 has three and 001, 005, 024, 046, 084, 085, [089](../../../docs/thumbnails/089.html) and 118 each have one. Only these ten examples have clean companion artwork. A single illustration gets one preview with alternative headlines. Keep the picture fixed when changing copy. Never fill remaining slots with captioned screenshots. The other 122 examples support original JPG preview, briefing and a user's own artwork.

## Saved projects

Open a saved JSON in the [local project editor](../../../docs/thumbnails/project.html). Select a file or explicitly resume a local draft. An older project may include embedded captions. Keep user edits intact. When creating a new output, choose clean source material first. The CLI defaults to the companion art when available for a demo. With one clean plate the three files test different headlines on that plate. Use `--mode code` only for a deliberate draft from the demonstration frames.

Compare the original with A/B/C below the canvas. 版式 shows the current design in 12 live layouts. 文案 shows five hooks. 素材 selects a source frame or illustration, and includes import and framing controls. Use 打开工程 to import `project.json`, choose A/B/C, adjust text, accent, framing or layout, and use 保存工程 for a portable editable copy. 画布, 首页, 手机 and 小图 simulate different viewing contexts. Timing and title overlays are preview-only. Browser-local autosave is best effort and not synchronized across devices or agents. Keep the JSON with the deliverables. Provide direct links to the final images and editable folder, and identify any unresolved accuracy or crop issues.
