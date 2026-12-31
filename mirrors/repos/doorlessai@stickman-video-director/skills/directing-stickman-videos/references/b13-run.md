# B13 · Deadpan History

Give an ordinary problem a magnificent official solution. Let the audience see the flaw before the dignitary does. Keep the line reading calm and leave a short pause for the face that registers the consequence. Use original period costumes and painted sets. Separate documented facts from fictional punchlines.

## Direct a new story

1. In an external project, write `request.json` with style `B13`, ratio `16:9` or `9:16`, seconds on a 30 fps boundary and story containing the approved script. Keep names, dates and the user's language intact.
2. The agent writes and reviews a fresh `scene.cjs` from the script. The renderer reads the brief for validation and executes the project's drawing code. Changing the story field alone leaves old drawings in place. The [five-second example](../scripts/b13/example/) demonstrates a blank decree and a delayed reaction. Replace its cast, actions and set for the actual brief.
3. Break the action into readable beats. Establish the room wide, insert the ridiculous object, cut to a reaction, then show the consequence. Set a new camera and blocking for portrait. Keep hats, hands, props and faces away from the bottom fifth for captions. Check both directions of any reverse cut.
4. Write `cues.json` as an ordered array of objects with start, end (seconds) and text. Align each phrase to the voice and keep the complete narration in order. Use `effects.json` entries [seconds, effect, pan, gain] for physical actions. Time a paper rustle to the decree opening or a thud to the gavel landing. Keep quiet holds quiet.

## Paint and verify

Export a synchronous function `(a, t, {ratio, seconds, fps, f}) => { ... }` from the scene. Time is in seconds, f is the zero-based frame. Reconstruct each frame independently so the contact sheet and movie agree. Use seeded `a.rand(seed)` for texture. Send no console output to stdout during rendering.

- `a.w × a.h` is 1280 × 720 or 720 × 1280. `a.camera(x,y,zoom,draw)` centers a world point. `a.e(start,duration)` interpolates 0 to 1 smoothly. `a.at(x,y,scale,radians,draw)` transforms a group. Use `a.cache(key,x,y,w,h,draw)` only for static artwork with a unique key. See [the painter](../scripts/b13/art.cjs) for paths, fills, curtains and architecture.
- `a.actor(id,x,feetY,scale,direction,pose)` faces right at +1 and left at −1. Try 2 for a clerk, 3 for a captain, 10 for a chef, 11 for a mayor, 12 for a guard or 15 for a council chair. Alter tilt in radians, lean, blink, look and mouth. Draw new wardrobe and characters in the project when the story calls for them.
- The hand and back pose fields give wrist points in actor space. Draw the prop at its true handle in `pose.prop(pt)` and return its measured canvas point. Set socket to the local grip, default [0,0]. Set grip to `back` when using the far hand. The engine checks reach, the projected grip and the guard's two hat edges. Other contacts require [independent observations](../scripts/b13/contacts.cjs) from the respective painters, including any mouthpiece, cloth, desk and floor. Check the release, silhouette and layering visually. A zero distance at one grip cannot prove those details.

## Render from the installed Skill

Use Python 3, Node 20+ with the Skill's existing @napi-rs/canvas dependency, FFmpeg with libx264 and ffprobe. Put the four project files in a folder outside the Skill and set PROJECT to that folder. Both commands execute trusted project code. Read it first. Use a fresh output path each time.

```sh
node -e "require('@napi-rs/canvas')"
python3 scripts/b13/run.py --project "$PROJECT" --proof --output "$PROJECT/board.jpg"
python3 scripts/b13/run.py --project "$PROJECT" --output "$PROJECT/picture.mp4"
```

The board samples key moments. The second run draws every frame at 1080p30, streams to H.264 and checks frame count. Discard partial output after any error. Review at normal speed, then add the approved voice, effects and [captions](caption-delivery.md) in the shared finishing step. The silent picture is an intermediate.
