---
name: fly-around-city
description: Turns a city's name into a real 3D version of it that people fly through in the browser, with real buildings, streets, water, trees, traffic and weather, using the flyaroundbkk map pipeline and Three.js engine. Use this whenever someone wants "this for my city", a 3D Rotterdam, Miami or Singapore, a flyable or explorable city, or wants to add landmarks to one, change what flies, fix a city that looks wrong, or put one online, even if they never say "pipeline" or "skill".
license: MIT
category: game-development
risk: safe
source_repo: pk-code-pk/flyaroundbkk
source_type: community
source: https://github.com/pk-code-pk/flyaroundbkk/tree/d8bcd562d879fd5d26343ec099de0c035b338ce8/.claude/skills/fly-around-city
tags: [threejs, 3d, webgl, maps, city-builder, procedural]
date_added: "2026-12-26"
---

# Fly around any city

Open map data gives every building, street and tree of a place; the engine turns that into a living city with a flying tuk-tuk. A first version
takes minutes. The time after that goes into making it feel like *that* city.

Work in this order, and show the person a picture as early as step 3. A skyline they recognise is what gets them excited, and it is also the
quickest way to find out that something is off.

## 1. Is it a good candidate?

- **Flat ground.** The engine has no hills. Miami, Amsterdam, Singapore, Chicago work; San Francisco, Rio, Hong Kong will look wrong. Say so
  before you start, and offer a flat part of the city or another one.
- **Heights.** Many North American cities have a mapped height for nearly every building; Africa, South and South-East Asia and Latin America
  have satellite measurements. In Europe it varies: towers are usually mapped, ordinary houses often guessed from their size (in Rotterdam 83%).
  The pipeline reports how many, so pass that on.
- **Size.** Start with `--size 10` (10 x 10 km) round the most recognisable part, usually the high-rise centre and its waterfront. Larger takes
  proportionally more memory (3 GB at 10 km), and more than 25 km has not been tried.

The name of the city is enough to begin. Pick the centre yourself and say which you took.

## 2. Build it, beside Bangkok

Needs Python 3.12+ and Node 20.11+. Keep Bangkok in `data/` untouched while trying things:

```bash
pip install -r pipeline/requirements.txt
python pipeline/init.py "Miami" --lat 25.77 --lon -80.19 --size 10 --time-zone America/New_York --js .work/miami/try/city.js
python pipeline/build.py --out .work/miami/try/data
node tools/serve.mjs --data .work/miami/try/data --city .work/miami/try/city.js
```

Add `--drive left` where they drive on the left. `build.py` can be stopped and run again; it skips what is done. Behind a proxy it follows the
usual variables. Details of each step are in `pipeline/README.md`, the file formats in `pipeline/FORMAT.md`.

Read the numbers it prints and compare them with what is known: the tallest building's height, a plausible number of buildings. A tallest
building of 90 m in a city famous for towers means the heights are missing, not that the city is small.

## 3. Look at it

```bash
npm install && npx playwright install chromium
node tools/check.mjs --data .work/miami/try/data --city .work/miami/try/city.js
```

This opens the page as a desktop and as a phone, fails on errors, and leaves pictures in `check/`. Look at the pictures; "no errors" does not
mean it looks right. (Where headless Chromium has no WebGL, add `--window`.) Then take a few of your own, by day and by night:

```bash
node tools/check.mjs --only desktop --at "400,200,2400,160,17" --hour 10 --data ... --city ...
```

`--at` is x, z, distance, turn, tilt and, if you like, the height it aims at, in metres and degrees; turn 0 looks north, 90 west, 180 south.
**z runs south**: a place 1100 m north of the origin has z = -1100. In `js/city.js` and in models places are written east, north, so the sign
flips between the two. Most "it is not there" moments are this.

Check against what the place really looks like: is the water where it should be, are the famous towers there and tall enough, are the bridges on
the right side? Send the person the best picture.

## 4. Make it that city

Everything about character is in the settings: while you try things out that is `.work/<id>/try/city.js`, later `js/city.js`. Bangkok's
`js/city.js` is the reference, with a comment on every field; `js/extras/rotterdam/city.js` shows how little a good second city needs. Worth
doing for every city, roughly in order of effect:

- `start`: the opening flight. Use a loop past the recognisable skyline, over water if there is any. It is the first thing everybody sees.
- `spots` and `tour`: 8 to 15 places with a good angle, hour and one true fact each.
- `local`, `lang`, `timeZone`, `about`, `cover` (the loading picture: put one of yours beside the settings file, not Bangkok's).
- `drive`, `taxis` (their real colours), `taxiShare`, `motorbikes`, `tuktuks`.
- `climate` (where the sun stands), `water` (its colour), `parks`, `crowds`, `neon` for a street known for its night life.

Take positions from the data, not from memory. Remembered coordinates are easily 20 to 50 m off, which is a building's width. This prints
places, outlines and heights in the city's own metres, east and north:

```bash
python pipeline/lookup.py "erasmus"
python pipeline/lookup.py --near 250 1100
```

The tuk-tuk is Bangkok's too. Its lettering (a sign in Thai, the "pk" badge and number plate) is in `js/bird/skin.js`. Offer to change it, or
to fly something else; the model is in `js/bird/`.

## 5. Landmarks

Generated buildings are the right size in the right place, but a landmark is known by its shape. Model the three to five that make the skyline.
Read `references/landmarks.md`: it has a complete tested example, and how to clear the plot so the generated building does not stand inside
yours.

Whole districts modelled house by house, as in Bangkok between Siam and Ploenchit, are possible but a different scale of work: many hours, and a
lot of tokens if agents do it in parallel. Say what it would take and let the person decide.

## 6. Put it online

Copy the finished settings and data in (`init.py` without `--js`, then `build.py --replace`, then your additions to `js/city.js`), and:

```bash
npm run build
npm run check
npm run check:windows
```

`dist/` goes on any static host. Before the link goes public, read `references/before-you-share.md`. It is short, and each line in it cost real
visitors once.

## Honest limits

Tell the person what they will notice: flat ground; fronts are generated, so they are not what stands there; high bridges come out too low; no
trams or tunnels. And some of Bangkok shows through everywhere: rows of shophouses, flowering tropical trees, the clothes people wear, plants
drifting on the river.

Only use data whose licence allows it. Commercial web maps forbid taking their pictures or 3D models, however tempting they are. Keep the credits
on the page, and keep Maxar's photographs (`--photos`) out of anything commercial. Invent shop names and adverts; do not put real brands on
buildings.
