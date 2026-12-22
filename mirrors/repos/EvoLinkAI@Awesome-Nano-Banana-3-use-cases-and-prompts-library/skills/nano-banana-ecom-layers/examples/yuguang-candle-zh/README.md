# Example: 隅光 YUGUANG winter candle (Chinese copy)

A made-up home-fragrance brand. Specs, prices and the holiday offer are sample values.

- `jobs.json`: the 20 Nano Banana 3 requests, exactly as run (5 stages). **20 calls, $1.15** at 2K.
- `kit.json`: 12 detail pages and 10 ad variants built from those images.
- The overview of the whole set is below; `layers.jpg` shows the hero, its three layers, the product placed into a new
  background by Nano Banana 3, and the hero edited to "lid on".

![The whole set: 12 detail pages and 10 ad variants](overview.jpg)

![Hero, background layer with the product removed and filled, transparent product, transparent props, the product placed into a snowy window scene, the hero edited to lid on](layers.jpg)

To rebuild it yourself: put `jobs.json` and `kit.json` in an empty folder, then

```bash
python3 <skill-root>/scripts/nb3.py --env .env jobs.json
python3 <skill-root>/scripts/build_set.py kit.json
node <skill-root>/scripts/render.mjs out
```
