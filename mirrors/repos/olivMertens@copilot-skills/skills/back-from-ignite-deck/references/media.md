# Captures, clips, thumbnails and icons

## Find the real product on screen
- Product blogs ship GIFs/MP4s of the real UI: the best "captures". `python harvest.py --list <post-url>` lists them
  (with alt text); `--get <post-url> 3 5` downloads into `media/raw`. Prefer full-resolution files and "unmasked"/"high-res" variants.
- Keep the post URL in `sources.json` for the slide that shows the clip ("Foundry Blog · Toolboxes (clips 1, 3)").
- Note under galleries: "Microsoft product demos from the <product> blog, sample data".

## Convert (media/manifest.json → python media.py)
- `images`: JPEG, white background, `maxWidth` (1200–1400).
- `videos`: GIF/MP4 → silent H.264 MP4, 15 fps, trim with `start`/`duration`, width 1000–1300.
- `crops`: when a screenshot is a whole page, crop the part that matters (form fields, a table) so it is readable on the
  slide and in the zoom view; one crop per idea (e.g. "budget amount" and "threshold actions").
- `youtube`: thumbnails (`harvest.py --youtube`) for replay cards; link with `?t=<seconds>` to the demo minute.

## Icons
Official packs only (Azure architecture icons, Fabric icons, product SVGs); name files by product (`icons/foundry-iq.svg`).
Check the icon matches the product (a common error: the wrong Fabric icon). Icons render without a background tile.
For diagrams, use the architecture-diagram-author skill (drawio source, verified icons).

## Sizes that read well when projected
Demo player 1000 px wide (theater mode fills the screen); gallery thumbnails ≥ 170 px tall; single clip next to text
450–770 px; diagrams full width (~1200 px). Everything zooms on click; check the zoom view is sharp.

## Speaker photos (`people.py`)
Put each photo in `media/raw/` and name it in `speakers.json` ("photo"). `python people.py` (after media.py) crops a
circle (default: centred, upper part of the image), resizes to 520 px and writes `photo_<key>` to media.json; check
`shots/photo_<key>.jpg` and set `"crop": {"cx":…, "cy":…, "r":…}` (source pixels) to include the whole head and a bit of
shoulders. No photo → initials avatar in the deck colours. Only photos supplied by the person; no web search, no AI
regeneration of faces; ask for a larger photo when people.py warns.
