# Asset checklist

Run this on every file before hand-back. A failed item is fixed and the file re-rendered. Never hand back a file with
a known failure written as a note.

## Size and crop

- [ ] Pixel size matches the platform table, read from the file.
- [ ] Words, logo and key art sit inside the safe area for every device the platform shows.
- [ ] Nothing important is cut at any edge.
- [ ] For a circle crop, the mark sits inside the circle with a margin.

## Text

- [ ] The words match the brief exactly. Spelling and capitals checked.
- [ ] No body text smaller than `min_text_px` (default 16 px) at the size the image is shown (a 1200 px wide image shown at 600 px halves every size).
- [ ] The text fits its box with no overflow and no awkward single word on the last line.
- [ ] Contrast at least 4.5:1 for normal text and 3:1 for large text, computed from the hex values.

## Brand

- [ ] Only the brand palette, the brand fonts and the approved marks.
- [ ] The logo is untouched: no recolour, stretch, shadow or outline.
- [ ] Clear space around the logo as the brand reference sets it.
- [ ] The look matches the approved template for this asset type.

## Series

- [ ] This asset does not repeat the framing of its neighbours.
- [ ] Light and dark versions share a layout and both pass contrast.

## Files

- [ ] Named for the asset and the size.
- [ ] PNG for flat art and text; JPG at quality 85 or higher for photo-heavy covers; SVG for marks.
- [ ] File size sensible for the web (aim under 500 KB for a link preview).
- [ ] Every file opened and looked at, at full size.
- [ ] Alt text written: what the picture shows, in one line.
- [ ] Staging files cleaned up after hand-back.

## Contrast formula

Relative luminance L = 0.2126 R + 0.7152 G + 0.0722 B, where each channel c (0 to 1) is linearised as
c / 12.92 when c <= 0.03928, else ((c + 0.055) / 1.055) ^ 2.4. The ratio is (L1 + 0.05) / (L2 + 0.05) with L1 the
lighter colour.
