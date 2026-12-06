---
name: tile-order
description: Works out a floor-tile order from room measurements (input.json with tile size, box size and price, waste percent and rooms made of rectangles), writing tiles-by-room.csv and tile-order.json with per-room tile counts, boxes, spare tiles and cost. Use when asked how many floor tiles or boxes of tiles to order for rooms or a flooring or renovation job.
---

# Tile order

Work out the tile order for the rooms in `input.json`. Write exactly two files beside `input.json`: `tiles-by-room.csv` and `tile-order.json`. Do not change `input.json` and do not leave any other files behind.

## Input

- `tile`: `{widthMm, lengthMm, tilesPerBox, boxPriceCents}`.
- `wastePercent`: whole number.
- `rooms`: array of `{room, parts}`; `parts` is an array of `{widthMm, lengthMm}` rectangles that make up the floor without overlapping.

All numbers are whole numbers. Room names are unique and case-sensitive. Work in integers (mm², cents) throughout.

## Rules

1. **Room area** = sum of `widthMm × lengthMm` over its parts, in mm².
2. **Tiles per room** — each room on its own (offcuts never move between rooms):
   tiles = area × (100 + wastePercent) ÷ (100 × tile area), rounded **up** to a whole tile, where tile area is the tile's `widthMm × lengthMm`.
   - Count by area only; ignore tile orientation and how tiles would be laid out.
   - Add waste to the **area before dividing**; never add it to an already-rounded tile count.
   - Round up per room; do not compute tiles from the pooled area of all rooms.
   - A result that is already whole stays as it is.
   - Example: 1,000,000 mm², 10% waste, 300 × 600 tiles → 1,100,000 / 180,000 = 6.11 → 7.
3. **Boxes for the whole job:** total tiles (the sum of the room counts) ÷ `tilesPerBox`, rounded up. Round once for the job, not per room.

## Outputs

### tiles-by-room.csv

- Header exactly: `room,area_m2,tiles`
- One row per room.
- `area_m2`: area / 1,000,000 with exactly two decimals, **exact halves up** (8,005,000 mm² → 8.01, not 8.00).
- Sort by **exact** area in mm², largest first. Only rooms with exactly the same mm² area tie; ties go in ascending ASCII order of room name. Two rooms that both show 5.75 but differ by a few mm² are *not* tied.

### tile-order.json

An object with exactly these keys:

- `tiles`: total tiles over all rooms.
- `boxes`: from rule 3.
- `spare_tiles`: `boxes × tilesPerBox − tiles`.
- `cost`: `boxes × boxPriceCents` as a JSON number of dollars (41250 cents → `412.5`).

## How to work it out

You cannot run commands, scripts or programs, so work by hand, carefully, in your own reasoning. Do not create helper or scratch files in the folder. Keep every number in whole mm² and whole cents until you format the output.

1. For each room, multiply out each part and add them up (mm²). Double-check each multiplication.
2. Tile area = width × length of one tile.
3. Per room: multiply the area by (100 + wastePercent), then divide by 100 × tile area. If there is any remainder, add one. That is the room's tiles.
4. Add all rooms' tiles. Divide by `tilesPerBox`; any remainder → one more box.
5. `area_m2`: divide the mm² area by 10,000 to get hundredths of a m²; if the remainder is 5,000 or more, round up. Write the hundredths with a decimal point two places from the right (80,050,000 mm² → 8005 → 80.05).
6. Order rows by the exact mm² area, then write both files and re-read them against the rules.
