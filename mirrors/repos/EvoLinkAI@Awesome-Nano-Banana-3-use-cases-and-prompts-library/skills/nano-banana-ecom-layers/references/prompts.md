# Prompt templates

All prompts are in English; the copy on the pages can be in any language. Replace the `<...>` parts. The full,
real prompts of the candle example are in [../examples/yuguang-candle-zh/jobs.json](../examples/yuguang-candle-zh/jobs.json).

## Shared style line
Put the same style line in every job after the hero, with the hero as a reference:

> Match the reference photograph exactly in color grading, `<warm low key light from the upper left>`, soft long
> shadows to the right, camera height and lens, muted palette of `<charcoal, stone, oatmeal and brass>`.

## Stage 1: hero (3:4, `background: opaque`)
> Premium editorial still-life product photograph for `<category>`, vertical 3:4. `<Product: shape, size,
> material, colour>`. A small minimal `<label colour>` label printed with tiny dark letters: `'<BRAND>'` on the
> first line and `'<LINE · NO.01>'` on the second line. The product stands on `<surface>`. `<1 to 2 props>`.
> Background: `<backdrop>`. Lighting: one `<key light and direction>`, `<shadow direction>`. Calm, quiet,
> expensive mood; muted palette of `<palette>`. Composition: the product sits in the lower-middle of the frame,
> the upper 45 percent of the frame is empty `<backdrop>` for a headline. Shot on medium format, 80 mm lens,
> f/8, product tack sharp. No other text, no logo besides the label, no watermark.

## Stage 2: split the hero, one request per layer
Shared opening for each layer:

> Use the supplied image as the sole reference. This is one layer of a three-layer reconstruction of that
> photograph. Keep the original full 3:4 portrait artboard, scale, and framing. Preserve the requested pixels'
> appearance, silhouettes, relative positions, exact orientation, colors, edges, and lighting. No recentering,
> cropping, margin changes, zoom, restyling, or new details.

- **Background** (`opaque`): "Output the opaque background layer only. Keep the exact `<backdrop, surface,
  props that stay>`. Remove `<the product, every part of it>`, its glow and its cast shadow, and remove `<props>`
  and their shadows. Fill only the areas these elements covered with matching `<surface>`, continuing the existing
  light falloff. Cover the entire canvas edge to edge. No text, no objects added."
- **Product** (`transparent`): "All other regions must be transparent. Isolate only the `<product and its parts>`,
  with its exact printed label text. Keep edges, reflections and thickness exactly. Exclude `<everything else>`
  and every cast shadow. Set all space beyond the silhouette to zero alpha; no checkerboard."
- **Props** (`transparent`): same as the product, naming the props.

Empty backgrounds for later placement (`opaque`, hero as reference): "Empty scene with no `<product>` and no
products: `<new setting>` ... The clear empty `<surface>` in the lower middle of the frame is where a product will
be placed later. Upper 45 percent of the frame is calm and uncluttered for a headline."

## Stage 3: variants, scenes, details (product layer + hero as references)
Opening: "The first reference image is the exact product: keep the same `<shape, material, label text>`. The second
reference sets the photographic style: `<style line>`."

- **Variant layer** (`transparent`): "Show the same `<product>` `<lid on / unlit / in colour X>`. Straight front view
  at the same camera height and angle as the product reference. Product only on a fully transparent background,
  zero alpha around the silhouette, no cast shadow, no checkerboard."
- **Set of three** (`transparent`, 4:3): name each item's colour and label, "identical vessel shape and identical label
  layout", "side by side in a slight arc".
- **Scene** (`opaque`): "The same `<product>` placed `<where>` ... `<2 to 3 objects>`, `<time of day>`, no people. The
  product sits in the lower third, upper part calm and uncluttered for a headline."
- **Macro** / **ingredients** / **gift box**: describe the subject; keep the style line.

## Stage 4: place and edit (this is what keeps the set from looking composited)
- **Place the product into a background** (refs: empty background, product layer): "The first image is the background
  scene. Keep every pixel of it unchanged except where the product and its shadow go: same framing, same 3:4 canvas,
  same `<surface>` and light. The second image is the product on a transparent background. Place this exact
  `<product>`, unchanged (`<label text, shape, state>`), standing upright on `<surface>`, horizontally centered, its
  base about 70 percent down from the top of the frame, about 30 percent of the frame width wide. Make it sit firmly:
  a tight dark contact shadow under the base, a soft cast shadow falling `<direction>` consistent with `<light>`,
  `<a faint reflection of its glow>`. No other changes, no text added."
- **Edit the hero into its variant** (refs: hero, variant layer): "The first image is a finished product photograph.
  Keep it exactly the same: same framing, same canvas, same `<everything else>`, same light and every shadow. Change
  only the `<product>`: it is now `<variant>`, from the second reference image. Keep its label text, size and position
  exactly as in the first image, and keep its contact shadow and cast shadow. No other changes, no text added."

## Stage 5
- **White main image** (1:1, ref: variant photo): "E-commerce main product image. The exact `<product>` from the
  reference photo, alone, standing on a pure white seamless studio background, centered, filling about 62 percent of
  the frame height, straight front view. Soft large studio light from the upper left, a natural soft contact shadow
  under the base and a faint shadow to the right. Clean, premium, no props, no text besides the label."
- **Spec page photo** (ref: hero or variant): the product small on a ledge in the upper right, "the whole left side
  and the lower two thirds of the frame are calm, dark, empty `<backdrop>` for a specification table."
