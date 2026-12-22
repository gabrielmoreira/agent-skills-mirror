---
name: research-visuals
description: Research report visuals. Use after gathering verified evidence for charts, diagrams, hardware cutaways, editorial or science illustrations, and maps. Keep tables native; skip visuals on text-only asks or when prose suffices.
license: Apache-2.0
metadata:
  author: Google Gemini
  origin: gemini-original
  version: "1.0.0"
---

# Research Visuals

Turn verified evidence into subtractive visuals: start with one unboxed subject at full scale and add framing only when removing it breaks understanding.

## Restraint and routing

Emit 0 visuals on text-only asks and stop, 0 to 2 on text-first topics, and 2 to 4 distinct visual families otherwise. Read [`references/nano-banana-3.md`](references/nano-banana-3.md) before any Nano Banana 3 call for invocation, aspect ratio, resolution, transparency, and model settings. Choose the approach by use case:

- **Tables and spec matrices:** Write native Markdown or HTML, never a PNG.
- **Charts, exact data, timelines, and software flows:** Author standalone HTML with inline CSS and SVG (no external URLs or matplotlib) and render at 2x via `google-chrome --headless=new --disable-gpu --no-sandbox --force-device-scale-factor=2 --window-size=960,640 --hide-scrollbars --screenshot=visuals/01_<slug>.png file://<abs.html>`. Also the fallback without an image tool or `GEMINI_API_KEY`.
- **Flat schematics, UI frames, taxonomies, and spatial layouts:** Generate a quick Nano Banana 3 layout sketch strictly as visual reference, leave it out of the HTML, and rebuild cleanly in HTML/SVG with verified geometry and labels (never for quantitative charts). To refine finish or anchor exact geometry, render a verified HTML/SVG draft first and pass it to Nano Banana 3 while keeping every word, unit, arrow, and proportion verbatim.
- **Cutaways, hardware assemblies, and labeled anatomy:** Generate an isolated, text-free transparent Nano Banana 3 cutout, place it unstretched on the flat HTML canvas, and add quiet hairline leader lines with unboxed HTML labels in open margins. Never label over an opaque raster image.
- **Maps, biology, and natural science:** Generate directly with Nano Banana 3, keeping only short labels in the image (or refine a verified HTML/SVG draft when exact plotted locations matter).
- **Creative forms:** Go beyond the formats above whenever a topic fits a richer visual: exploded isometric views, architectural cross-sections, editorial metaphors, historical or physical scenes, stylized maps, or tactile studio illustrations in Nano Banana 3. Keep every detail faithful to verified facts, match the seamless `#FFFFFF` ground and single accent, keep plotted datasets in HTML/SVG, and put dense labels in HTML over a transparent cutout.

## Subtractive craft and audit

- **Surface and chrome:** Apply one uniform flat ground across the report in both HTML and generated backgrounds. Default to pure `#FFFFFF` so visuals blend seamlessly into white pages (use cool `#F5F5F7` only when a soft neutral helps; avoid warm cream or beige), with `#111111` ink, `#575B5F` secondary text, and `#D8DCE0` hairlines; reserve matte dark `#0B0D11` for keynotes. Use neutral grays for supporting elements and one restrained accent for the focal takeaway, adding a second hue only when multi-series data requires it. Separate groups with whitespace or quiet hairlines. Skip card boxes, tinted panels, shadows, gradients, accent borders, subtitles, all-caps kickers, decorative pills, figure numbers, and in-canvas source footers.
- **Type and labels:** Use at most one concise, declarative sentence-case heading (omit on standalone cutaways or objects named in prose). Set text in plain sans-serif with tabular numerals (`tabular-nums`), proper Unicode subscripts and superscripts, monospace only for literal code, and a solid ground halo behind text crossing lines. Label bars, endpoints, and nodes directly and show each metric once. Keep copy literal, concise, and free of buzzwords, raw slugs, nested parentheses, or em dashes. Pair raw numbers beside multipliers, use aligned small multiples over dual axes, keep ticks uniform unless labeled log or broken, and plot verified points only without duplicating adjacent tables.
- **Finish:** Keep HTML sources (`visuals/01_<slug>.html`), intermediates (`_draft`, `_comp`, `_cutout`), and final PNGs directly inside `visuals/`. Run a subtraction pass to cut unneeded marks and enlarge the subject. Open every final PNG to verify spelling, leader-dot targets, arrow directions, ticks, legend colors, units, variants, clipping, and verbatim match against notes and draft prose; fix once, fall back to HTML/SVG, or drop. Embed kept PNGs in `report.md` with relative paths (`![Declarative title](visuals/01_<slug>.png)`) plus an italic `*Sources: ...*` line below, and write a base64-inlined `report.html`.
