# kit.json

One file describes a whole set. Paths are relative to the folder that holds `kit.json`.
Example: [../examples/yuguang-candle-zh/kit.json](../examples/yuguang-candle-zh/kit.json).

| Field | Meaning |
| --- | --- |
| `brand` | `{ "local": "隅光", "latin": "YUGUANG" }`, shown in page footers and eyebrows |
| `currency` | prefix for prices, e.g. `"¥"`, `"$"` |
| `theme` | `ink`, `ink2` (secondary text), `accent`, `dark` (button text), optional `light_ink` / `light_accent` for light pages, `fonts` `{serif, sans, latin}` (Google Fonts family names) |
| `images` | name → file. Only whole photos from Nano Banana 3 go here (hero, variants, placed backgrounds, scenes, white main, spec photo) |
| `pages` | the detail pages, in order (see below) |
| `ads` | the ad matrix (see below) |

## Page types

Common fields: `slug` (file name), `eyebrow` `[latin, local]`, `title` (HTML, use `<br>`), `sub`, `size` (title px),
`light: true` for light photos (dark text).

| `type` | Extra fields | Use for |
| --- | --- | --- |
| `hero` | `image`, `prices` `[[label, value]]`, `cta` | first screen |
| `feature` | `image`, `pos: "bottom"` to put the title low, `notes` `[[latin, title, text]]` (3 columns at the bottom), `items` `[[latin, name]]` (labels under a row of products), `prices`, `cta`, `cta_solid` | selling points, scenes, series, gift box |
| `compare` | `images` `[a, b]`, `labels` `[[latin, local], [latin, local]]` | two states of the same photo (lit / lid on, before / after) |
| `spec` | `image`, `rows` `[[name, value]]`, `table_top` (px), `note` | specification table |
| `cta` | `image`, `center: true`, `prices`, `cta`, `note` | last screen |

## Ads

| Field | Meaning |
| --- | --- |
| `price`, `cta` | default price and button text |
| `promo` | `{ price, was, label, badge: [line1, line2] }`, used by `P1` variants |
| `headlines` | `{ "H1": [title HTML, latin eyebrow], ... }` |
| `backgrounds` | `{ "BG1": { image, light, focus: { "1x1": "50% 72%", "9x16": "50% 50%" } } }`. `focus` is the CSS `object-position` used when the 3:4 photo is cropped to another ratio |
| `variants` | `[[ratio, background, headline, price], ...]`; ratio is `3x4`, `1x1` or `9x16`, price is `P0` (regular) or `P1` (promo) |
| `white` | image name of the white-studio main image (rendered with no text) |
