---
name: raea
description: Make videos, motion graphics, animation, 3D films and games in code, compose music with Tone.js, extend sample libraries and design sound, and edit footage by its words, with the raea command.
---

raea draws a scene, which is one `.tsx` file, to a video, a picture or a game. A scene is written in Solid and Three.js, with page elements, SVG and 3D side by side, and every frame comes from the frame's number alone.

Start from any of these working scenes and combine the parts that fit.

- `raea help scene`: drawn, with no footage. Shapes, words, characters, places, sound
- `raea help 3d`: a 3D scene, its light and its camera
- `raea help water`: 3D with a sea, a river, a pool or a pour in it, and things that float
- `raea help game`: something to play, which also plays itself, so you can film it
- `raea help cut`: footage, cut by its words, with captions and graphics tied to them

- `raea help score` plays a score and shows the performed parts against picture time
- `raea help sound` follows moving materials and the listener

`raea help` lists the commands.

## Audio

`raea help audio` gives the [audio guide](audio.md) for music, recording, mix automation and effects. Keep libraries in the project. `sampleBank({ knock: myFile }, kit)` adds a voice to the optional kit from `raea/audio/kit`. Import `sampleBank` and `scoreMusic` from `raea/audio`. A custom player can use any Tone instrument. `raea audio scene.tsx --out mix --stems` prints a named `track` export, with MIDI for a score. Match the phrasing to the cut, with space for speech and effects.

`raea foley --library ./props --list` browses your recordings alongside the built-in kit. Use a folder, a file or a JSON map and combine as many as you like. The same `--library` works with `raea audio` on a score. `--takes 3 --out options` makes local variations and keeps the credits. `--replay options/foley.json --take 2` prints an edit using the same libraries.

For sound effects, a scene event or a time you pick can be enough. `raea cues FILE --json` suggests timings in video or an effect. `raea foley [SOUND...] --json` compares recordings. Optional inputs include `--note TEXT`, any `--set name=value`, `--on VIDEO`, a reference `--with SOUND`, and `--takes N` for local generation. `--out FOLDER` adds a listening page. See `raea help foley`.

For a passage from a local recording or video, `raea sample FILE --at 0:14.5 --seconds 2 --out excerpt` writes a raw WAV, an optional voice cleanup, an RMS-matched listening page and suggested timings. The accent in `sample.json` under `region` is relative to the start of both WAVs. See `raea help sample`.

Use any sound, layer or silence that fits. Guessed labels and times can be wrong. No review step is needed. `<sound src={hit} align={{ at: event.at, accent: take.accent }} />` places a point in the file at a time since the sound mounted, both in 48 kHz samples. Either value can be your own.

When the action evolves, one sound can follow it. `raea help sound` shows a moving wheel, a tear that can pause, cloth in gusts and a passing siren. Try `<sound src={foley("cloth")} drive={{ motion: speed() }} space={{ pan: x() }} />`, with `foley` from `raea`. `drive.progress` can follow how far paper has torn. `space` also works on recordings. `raea foley TAKE.wav --texture --json` can learn a small texture to use in a recipe. The examples are starting points for your own material, timing and perspective.

To preserve recorded sound in a moving material, try `raea foley TAKE.wav --fragments --out fabric`. For one contact per mount, try `--contacts` instead. These recipes embed short audio excerpts. Use `foley(report.takes[0].material, {seed: 1})` with the resulting `foley.json`. A contact already starts at its estimated attack. Successive seeds vary the take. `drive.detail` blends from synthesis at 0 to recorded detail at 1. The listening page can preview a new gesture and export the recipe separately.

Where it helps, consider what the viewer expects, and how the sound might hold or break that expectation. `--story plan.json` or `--story story.db --work ID` can put each telling beside the picture time. A beat may contain many sounds or none. A quiet moment can feel intense.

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
