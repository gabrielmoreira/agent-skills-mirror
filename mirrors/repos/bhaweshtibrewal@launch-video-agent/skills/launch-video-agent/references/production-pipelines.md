# Production pipelines

Pick the path that matches the tools the user really has. Every path starts from the same beat sheet and shot list.

Tools guessed in the study from the frames, as visual guesses and not confirmed tool use (349 videos counted; a
video can have several): After Effects 75%, a phone camera 63%,
CapCut 29%, Premiere 17%, an AI video model 17%, Figma 15%, an AI coding model writing browser or code animation
10%, Screen Studio 8%, Cinema 4D 5%, an AI image model 5%, Blender 4%, a 360 camera 3%, AI voice or music 3%,
DaVinci Resolve 2%, other motion tools 2%. A code path with Remotion is in `remotion-starter/` at the root of the source repo.

## Shared setup

- Canvas: 1080 x 1920 at 30 fps for vertical. 1920 x 1080 for a launch page hero.
- Colour: sRGB, Rec.709.
- Export: H.264, high profile, 12 to 20 Mbps for 1080p, AAC audio 320 kbps, 48 kHz.
- Name every file by shot id from the shot list.
- Keep a `licences/` folder with every music, font, footage and image licence.

## Path A: code renderer (Remotion or HyperFrames)

Best when the film is screen led and the user can write or run code. Every frame is exact and repeatable.

1. Create the project with the renderer's starter. Set width 1080, height 1920, fps 30.
2. Turn each beat into a scene component with a start frame and a duration in frames.
3. Put brand values in one theme file: colours, font, easing `cubic-bezier(0.16, 1, 0.3, 1)`, overshoot 1.08.
4. Build UI as real components, or import real screenshots and screen recordings as assets.
5. Animate with frame-based interpolation. Moves 8 to 12 frames, holds 20 to 30 frames.
6. Add audio: music bed on one track, each effect placed at its frame.
7. Preview in the renderer's studio. Scrub every transition.
8. Render with the CLI to MP4. Render a 16:9 version from the same scenes by changing the canvas and layout.
9. Commit the project so the film can be edited later by changing data, not redrawing.

Tips:
- Load fonts before rendering so text does not jump.
- Keep text as data so the 5 repost variants are just new props.
- Use springs for pop-ins only. Use bezier easing for everything else so the motion language stays consistent.

## Path B: After Effects

1. New comp 1080 x 1920, 30 fps, length from the beat sheet.
2. One precomp per beat. Name them by beat number.
3. Import UI as layered files from the design tool, or as screen recordings.
4. Graph editor: set the default ease to match `cubic-bezier(0.16, 1, 0.3, 1)` (fast out, long in).
5. Overshoot: scale keyframes at 0 then 108 then 100. An overshoot expression also works.
6. Add motion blur on fast moves.
7. Build transitions as their own adjustment layers or precomps so they can be reused.
8. Place effects on the timeline at each move. Lock the music.
9. Render through the encoder to H.264 at the shared settings.

## Path C: Premiere or CapCut

Best for edits of footage, talking heads, laptop-in-a-room films and quick reposts.

1. New sequence 1080 x 1920, 30 fps.
2. Tracks: V1 footage, V2 inserts and UI, V3 text, A1 voice, A2 music, A3 effects.
3. Cut on action and on beats. Use markers on the music for each beat.
4. Transitions: built-in flash, zoom and slide presets, kept to 8 to 12 frames.
5. Captions: auto captions, then fix every word by hand. One plain sans, 2 to 4 words per block.
6. Keyframe scale for push-ins (100% to 108% over the beat).
7. Export at the shared settings. In CapCut, turn off any auto effects or auto music.

## Path D: Screen Studio and an editor

Best for product walkthroughs and demo films with real UI.

1. Clean the screen: hide bookmarks, notifications and private data. Use demo data.
2. Record each UI moment from the shot list as a separate take.
3. Set auto zoom on clicks, smooth cursor, click effects and a plain background.
4. Export each take at 1080 x 1920 or record at 16:9 and reframe.
5. Assemble in Path B or C. Add type, effects and music there.

## Path E: AI video models

Best for cinematic worlds, abstract openers, stylised stories and stacked A/B results.

1. Write the shot as: subject, action, setting, camera move, lens, light, style, duration.
2. Generate a still first. Lock the look. Use it as the reference frame for every shot.
3. Generate 3 to 5 takes per shot. Pick the cleanest. Trim away the artefacts at the start and end.
4. Keep the product real: put real UI, logos and numbers on top in the editor, never let the model draw them.
5. Keep style consistent: same reference frame, same light words, same palette words in every prompt.
6. Disclose AI-generated people or scenes when they could be mistaken for real.
7. Check the model's licence terms allow commercial use.

## Path F: phone and laptop

Best when there is no motion design skill. Works with a finished screen recording or a simple slide film.

1. Make the screen content: a full-screen screen recording, or slides with big words exported as video.
2. Dark room. Turn off the lights. Put one coloured LED or a coloured lamp behind the laptop, aimed at the wall.
3. Put a glossy surface or black card under the laptop for reflection.
4. Phone on a tripod or a stack of books, eye level, laptop filling two thirds of the frame.
5. Lock exposure and focus on the screen. Lower the screen brightness to about 70%.
6. Start recording close, press play with your hand in shot, let it play to the end.
7. Edit on the phone: trim, add the overlay hook line in the top third, add the music and a few effects.
8. Export at 1080 x 1920, 30 fps.

## Path G: generated-footage reel with a voiceover

Best when the whole reel is generated footage carried by a voice. The voice is the spine. The picture follows it.

1. **Write the voiceover first.** Budget about 2.4 to 2.5 spoken words a second. A 30 second reel holds about 72 to
   75 words. Count words per beat against the beat's seconds.
2. **Record or generate the voice in one take per section.** The voice never pauses to wait for a picture.
3. **One place per scene.** Each scene gets its own new setting, so the eye always has something new.
4. **One reference still per place, all made in one session.** Same model, same style words, same light words and
   palette words. Lock each still before generating motion from it.
5. **Fit the footage to the voice, never the reverse.** Speed up, slow down or trim each clip to the length of its
   voice line. Never stretch the voice.
6. **On-screen cards are read in the same voice.** If a card shows words, the voice says those words, at the same
   moment.
7. **Keep the product real.** Real UI, numbers and logos go on top in the editor. The model never draws them.
8. **On a revision, fix only the named section.** Regenerate that scene and its voice line only. Leave the rest
   untouched so approved parts do not drift.
9. **Disclose** AI-generated people or scenes when they could be mistaken for real, and check the model's licence
   allows commercial use.

## Hand-off between paths

- Design in a design tool, animate in a code renderer or After Effects, finish in Premiere or CapCut.
- Always keep the master project and the clean audio stems. Reposts and variants need them.
