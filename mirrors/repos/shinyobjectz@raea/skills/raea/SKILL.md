---
name: raea
description: Make videos, motion graphics, animated stories, 3D films, pictures and games in code, and edit footage by its words, with the raea command.
---

raea draws a scene, which is one `.tsx` file, to a video, a picture or a game. A scene is written in Solid and Three.js, with page elements, SVG and 3D side by side, and every frame comes from the frame's number alone.

Read the page for your job before you write, and only that one. Each is a whole scene that works:

- `raea help scene`: drawn, with no footage. Shapes, words, characters, places, sound
- `raea help 3d`: a 3D scene, its light and its camera
- `raea help water`: 3D with a sea, a river, a pool or a pour in it, and things that float
- `raea help game`: something to play, which also plays itself, so you can film it
- `raea help cut`: footage, cut by its words, with captions and graphics tied to them

`raea help` has every command.

## How a job goes

1. In a project, `raea brief` gives the job and the notes to answer. Otherwise write `brief.md` yourself: what it's for, then

   ```md
   ## Has to be so
   - 1080x1920
   - 12 seconds
   - "Doors open at 7"
   - the lamp is off until she touches it

   ## Moments
   0-3 s  what's seen, what changes, and why it leads to the next
   ```

   The first list is everything the job asks for that can be seen to be so or not, one to a line, with words to be shown in quotes. `raea check` holds the film to it.
2. Decide the one idea, and what each moment is for. With a story, know what each character wants and how it shows in the way they move. What's needed later is seen earlier. Tell it in shots: wide for where we are, close for what matters, and light that changes with it.
3. Get all of it standing roughly first, start to end, then look: `raea render scene.tsx look.png --at 0:01,0:03,0:05` puts moments side by side. Moments a tenth of a second apart show how something moves.
4. Make it better where it's weakest, and look again. Look at whole frames for what's cut off, crossed, empty or too small, and at runs of frames for what jumps, stops dead or arrives too late to be read.
5. `raea check scene.tsx`, put right what's broken, then `raea render scene.tsx out.mp4`.

A scene can be several files that import each other. Anything on npm goes in with `bun add NAME`, if it needs no browser. Solid, `three/webgpu`, `three/tsl`, `three/addons`, Tone.js and Rapier are here already. There's no `document`, `window` or canvas, and CSS animations don't run: move things by the frame.

## Several from one

A factor is any name with any value, and a scene reads it: `useFactors().opening`. Write one scene that reads what differs, never a scene for each. List values in `brief.md` above the text, between `---` lines (`opening: [price, vet]`), or in a table, `factors/offer.csv`, whose first column is the values of `offer`: `useFactor("offer")?.code` is what this one has under `code`, and a new line is a new video. `sizes: ["1080x1920", "1080x1080"]` in `film({ … })` makes each in both. `raea render scene.tsx out.mp4 --all` makes every one, and `--in offer=summer,size=1080x1080` only that. `useIdentity()` is whose it is, from `identities/NAME/identity.md`: colours, logo, voice.

## With somebody

What a person decided stays, unless their note asks for it. For each note make the edit with `--note N`, or change the scene and `raea answer N "what you did"`; `--like NAME` if `raea brief` says it's been said before. Each render has a number, and `raea back r12` brings back its cut and scene. What isn't a video is handed in with `raea made report.md`; a playable is one page with everything in it.
