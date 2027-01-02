# Mantis shrimp Short (reference for technique)

A finished 44 s vertical Short for Example Explainers (@ExampleExplainersHQ), drawn and animated entirely in code with the canvas
kit. It is here to show how a canvas film is built. **It is a reference for technique, not art to reuse.** Do not copy
its reef, shrimp, snail, blueprint drawings, aquarium room or gags into another video; every video draws its own
backgrounds, scenes and characters. Only the channel identity (Rivet's rig in `engine/kit/rivet.js`, the palette
families, type, caption style and sound palette) is shared.

What to study:

| File | Technique |
|---|---|
| `storyboard.md` | Beats with times, the action on each cue word, the camera and the sounds |
| `script.py` | Cue marks on the trigger words, Gemini narration, short captions, the mallet score with sections, stops and stings on cues, the -14 LUFS Shorts mix, an open-loop ending |
| `scenes.js` | One canvas `scene()` for the whole film: a time table `T` built from cues, rest positions, one `Camera.create()` per set with keys a little before their words, shake impulses, state functions per character, the scan, whip and reverse-scan transitions, and `sfx()` cues next to the motion they belong to |
| `scenes/*.js` | This video's own art, split by set and character: palette, reef (parallax layers), shrimp rig, snail, blueprint drawings, aquarium room |

Build it (picture about 2 minutes on a 12-core Mac; narration needs `GEMINI_API_KEY` or
`VERTEX_API_KEY`; effects need the sound library, see the engine README):

```bash
./build.sh examples/mantis-shrimp --aspect 9:16
```

Rendered files are not in git. Measured on the delivered build: 98.8 percent of half-seconds change, a big change in
45 percent, -14.1 LUFS, -2.3 dBTP true peak, 125 sounds from 102 cues.
