# Step 2. Keep its structure

Step 2 of [making a video](video.md), whose rules for every step hold here; before it: [step 1, Read the reference](video-step-1-read.md); after it: [step 3, Collect the new content](video-step-3-content.md).

```bash
popost video template save ref --out template --name ref
popost video template show template
```

From `template show` read `canvas` and `card`. `shots[k]` is one entry per shot, in order: each keeps its length,
its cut or transition and its place; you choose what fills it. `captions[i]` is the new line of beat i (the card shows the reference's line and its length).
Each is a slot, a place for new content with a limit ("A caption line holds at most N full-width or M Latin
characters"). `slots.captions.box` is the caption band, `[x, y, width, height]` as fractions of the canvas.

If `beats` is 0 but the reference shows words (no text reader), there is no caption band: the words of each shot
go into its scene (step 5). More: `<skill>/references/video-templates.md`.

`template save` reads `ref/elements.json`: TEMPLATE.md names each shot's layout, the layers to keep, the places for the
new subject and the layers dropped (`template show` prints all of it as `shotElements`, with every box and look). A
change in that is an effect of its own stays `custom`, never a preset: the engine cuts there and a scene of yours
draws it (step 5). A last shot the reading dropped (the platform's end card) is left out, and the template's last
shot is your own closing. After correcting `elements.json`, save the template again.

Done when: you know the canvas size, the number of shots and beats, and the caption limit.
