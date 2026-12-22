# Text Version: 3D Text Poster Video

Text goes between the parallax layers: the headline sits between the plate and the subject, partly hidden by the subject, and the selling points, price card and slogan go on the front layer. HyperFrames renders the page as a 12 s, 60fps video on a fixed timeline:
- from 0.85 s: the headline enters;
- from 1.3 s: the selling points appear one after another;
- 2.2 to 8 s: the camera sweeps left and right;
- from 8 s: the layers fan apart for the finale.

## Contents
- [Copy](#copy)
- [poster_config.json](#poster_configjson)
- [Vertical stylesheet](#vertical-stylesheet)
- [Preview, confirm, final render](#preview-confirm-final-render)
- [Layout pitfalls](#layout-pitfalls)

## Copy

- **Use only what the user gave you.** You may invent a placeholder brand or price, but say it is a placeholder when you deliver. Never imitate a real brand's name, logo or layout (no "VOGUE cover", no "Apple-style ad").
- **Copy layout:**
  - headline: one word, 2 to 6 characters or letters, bold (for example 「ミルク」 or "NUKU");
  - selling points: one block on each side, each with three lines (small label, large point, one-line note);
  - bottom: a product card on the left (brand, product name, price) and a slogan card on the right.
- **Several languages:** keep the headline in one language. A block can split the work like this: `en` holds the small Japanese or English label, `cn` the large line, `sub` the Chinese note. The field names are positions, not languages.
- **Tone:** talk about the product. With people, and especially anime characters, never write double meanings or suggestive copy.

## poster_config.json

Put it in the task folder root, next to `layers/`.

```json
{
  "canvas_mode": "fullbleed", "stage_theme": "apple-gray", "depth_intensity": "medium",
  "motion_style": "showcase", "entry_style": "zero_g_scale", "duration": 12.0, "fps": 60,
  "fonts": { "display": "Zen Maru Gothic", "spec": "Noto Sans SC", "mono": "Zen Maru Gothic", "chinese": "Noto Sans SC" },
  "accent_color": "#2f6fd0", "hero_layer": 2, "text_back_after_layer": 1,
  "headline": { "left": "ミル", "right": "ク", "top_px": 385, "font_size": 270 },
  "front_blocks": [
    { "side": "left",  "top_px": 170, "en": "しぼりたて", "cn": "生乳100%", "sub": "当天挤 当天装瓶" },
    { "side": "right", "top_px": 170, "en": "低温殺菌", "cn": "まろやか", "sub": "低温杀菌 口感醇和" }
  ],
  "top_left_tag": "ひなぎく牧場", "top_right_tag": "雏菊牧场 · 鲜牛奶",
  "bottom_left": { "brand": "ひなぎく牧場", "name": "ひなぎく牛乳 900ml", "spec": "尝鲜价 ¥19.9" },
  "bottom_right": { "cn": "今日も、ひと口のしあわせ", "en": "每天一口 小小幸福" },
  "extra_css": "poster.css"
}
```

- **`canvas_mode`:** use `fullbleed`, which fills the frame at the source's aspect ratio. The other two modes, `vertical` and `widescreen`, show the image as a card in the middle of a stage.
- **`hero_layer`** is the subject's layer number. **`text_back_after_layer`** is the layer the headline sits behind; usually 1, the plate.
- **`entry_style`** (how the headline enters):
  - `editorial_mask`: rises from behind a mask; premium, editorial;
  - `zero_g_scale`: floats up and settles in scale; cute, light;
  - `bilateral`: the two halves close in from left and right; streetwear, sport;
  - `counter_stack`: halves slide in staggered from opposite sides; electronics.
- **`motion_style`:** `showcase` ends by fanning the layers apart; `subtle` only floats.
- **`headline.left` / `headline.right`:** the headline in two parts. `bilateral` brings in one part from each side; every other style shows the two parts joined.

## Vertical stylesheet

The original template was designed for a 940px-wide card on a 1920×1080 stage. Filled out to 9:16, its small text is only 12-13px and all of it is white. So every poster gets its own `poster.css`, which `extra_css` injects last. Starting values (take the colours from the picture):

```css
.hero-headline { color: <main colour> !important; font-weight: 900 !important; -webkit-text-stroke: 6px #fff; paint-order: stroke fill; }
.copy-block { max-width: 360px !important; }
.copy-block.side-left { left: 76px !important; } .copy-block.side-right { right: 76px !important; }
.cb-en { font-size: 24px !important; color: <main colour> !important; text-shadow: none !important; }
.cb-cn { font-size: 50px !important; color: <dark ink> !important; text-shadow: 0 2px 14px rgba(255,255,255,.9) !important; }
.cb-sub { font-size: 24px !important; color: <second ink> !important; text-shadow: none !important; }
.corner-tag { font-size: 22px !important; color: <dark ink> !important; text-shadow: none !important; top: 72px !important; }
.corner-tag.top-left { left: 60px !important; } .corner-tag.top-right { right: 60px !important; }
.bot-left, .bot-right { bottom: 260px !important; padding: 22px 28px; border-radius: 22px; background: rgba(255,255,255,.88); }
.bot-left { left: 50px !important; } .bot-right { right: 50px !important; }
.pm-name { font-size: 32px !important; color: <dark ink> !important; text-shadow: none !important; }
.pm-spec { font-size: 26px !important; color: <price red> !important; font-weight: 900; }
.slogan-cn { font-size: 38px !important; color: <dark ink> !important; text-shadow: none !important; }
.slogan-en { font-size: 24px !important; color: <main colour> !important; text-shadow: none !important; }
.cb-sub, .pm-spec, .slogan-en, .corner-tag.top-right { font-family: "Noto Sans SC", sans-serif !important; }
```

- **Light background:** dark ink, no shadow. **Dark background:** white text with a soft shadow.
- **Keep side margins at 76px or more.** Text moves with the camera sweep and gets cut off otherwise.
- **Check the bottom cards' widths:** the left card plus the right card must fit inside the frame width minus both margins. Estimate each CJK character as one font-size wide.

## Preview, confirm, final render

```bash
uv run $S/build_poster.py --config <task>/poster_config.json
cd <task>/video-demo && npx -y hyperframes@0.10.33 render --quiet -f 30 -q draft -o ../output/poster_draft.mp4 .
uv run $S/layers_qa.py keyframes --video <task>/output/poster_draft.mp4 --out <task>/qa/poster_preview.png --times 1.4,4.2,7.0,10.5
```

In the preview, check:
- the headline reads at a glance;
- at 4.2 s (the camera at its far left), nothing is cut off;
- no text covers the face or the product;
- the two bottom cards do not overlap.

Show the user the preview. After they confirm, render the final:

```bash
cd <task>/video-demo && npx -y hyperframes@0.10.33 render --quiet -f 60 -q delivery -o ../output/poster_25d.mp4 .
```

Then delete `poster_draft.mp4`. The render warning `No deterministic font mapping for: LocalCJK` is harmless.

## Layout pitfalls

- **Headline height:** the subject's head, horns or cup rim should cover 15-30% of the headline's lower edge. Too high, nothing overlaps and the depth is lost. Too low, it stops reading: with 「ミルク」 at 270px, the head hid 「ル」 completely. In testing, `top_px` around 385 was right, and at 450 the word could no longer be read. Re-render the draft after every change.
- **Font roles:**
  - Japanese kana headline: `Zen Maru Gothic`;
  - all small Chinese text: `Noto Sans SC` (in rounded fonts a small 「口」 looks like 「○」);
  - serif looks: `Cormorant Garamond` with `Noto Serif SC`.
- **Headline width:** keep font size × character count under 85% of the frame width, or the ends leave the frame during the camera sweep.
- **Fan-apart finale:** in `showcase` mode the layers fan apart like glass plates and show the light-grey stage. It hits hard in a paid ad; for a seamless loop use `subtle` instead.
