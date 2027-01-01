# Evidence behind the defaults

The defaults in this skill come from a study of **354 short launch and tech videos** (vertical social reels from
several motion designers, editors and founders). Each video was noted from its frames and audio in a fixed schema:
length, aspect, archetype, hook, beat structure, transitions, camera and framing, motion, typography, colour and
light, sound, pacing, ending, loop, techniques, tools and a rebuild recipe.

**What we measured:** how each video is built.
**What we ignored on purpose:** views, likes and comments. Performance numbers are noisy, and copying a winner's
surface rarely copies why it worked. The skill teaches construction.

The counts below are how often something was used, not proof that it works. Use them as starting defaults.

## Method (v2)

- **Notes read:** 354. **Notes counted:** 349.
- **Confidence.** Each note carries a confidence of high (280), medium (69) or low (5). Low means the frames were
  unclear or the audio could not be followed. The 5 low notes are **excluded** from every number below. Medium
  notes count at full weight. `tools/aggregate_notes.py --include-low` counts low notes at half weight instead.
- **Families.** Free-text fields (archetype, transition, tool, ending) are mapped to fixed family lists in
  `tools/aggregate_notes.py`. Two ways of counting are reported:
  - *Primary family:* the first family in the fixed list that matches. Every value gets exactly one, so the shares
    add to 100%.
  - *Multi-label:* every family that matches. A value can sit in several, so the shares add to more than 100%.
- **Unmatched share.** Archetypes: 0.3% of notes. Transitions: 4.1% of 1,381 named uses. Two broad buckets,
  "type-on or text build" and "cut or scene switch", sit at the end of the transition list and catch vague
  descriptions, which is part of why the unmatched share is low. Read the top families, not the tail.
- **Endings changed method.** v1 counted ending keywords. v2 maps each ending to a family and adds an explicit
  "no end card" family, so v1 and v2 ending shares are not comparable.
- **Format counts** in `formats.md` are the number of notes whose archetype name matches that format's signature
  in the aggregator. A note can match several formats, and some formats are rare by nature.

## Shape

| Measure | Value |
|---|---|
| Videos counted | 349 |
| Median length | 24.1 s (mean 27.1, range 5 to 146) |
| Under 8 s | 1% |
| 8 to 15 s | 24% |
| 15 to 25 s | 27% |
| 25 to 40 s | 31% |
| 40 to 60 s | 16% |
| Over 60 s | 2% |
| Native 9:16 | 72% |
| 16:9 letterboxed in 9:16 | 18% |
| Plain 16:9 | 4% |
| Other framings | 5% |
| Median scene changes per 10 s | 4 (mean 4.3) |
| Median hard cuts per video | 2 (mean 4.7) |
| Median words on screen per beat | 3 (mean 2.7) |
| Loop back to the first frame | 25% |

## Hooks (first 2 seconds)

curiosity gap 28%, bold claim 15%, pattern break 15%, self-proof 11%, POV 8%, known category or brand 6%, pain 6%,
question 4%, challenge 3%, other 2%, face to camera 1%.

## Beat purposes (1,995 beats)

feature 27%, hook 17%, reveal 13%, proof 12%, payoff 11%, cta 10%, problem 9%, loop 1%.

## Sound

music only 47%, mix of music with effects or voice 37%, voice led 14%, effects only 2%.
Most noted effects: whoosh, click, pop, typing, key taps, ticks, chimes, dings, impacts.

## Rhythm

steady 56%, pulse 20%, slow build 16%, accelerating 8%.

## Endings (a video can have more than one)

comment keyword ask 34%, logo or wordmark 34%, no end card 20%, URL or button 10%, tagline or promise card 5%.
17% end on a final shot or line that fits none of these families.

## Transitions (primary family, 1,381 named uses)

hard cut or hard switch 12%, type-on or text build 8%, morph or transform 7%, zoom-through or push-in 7%,
fly-in, drop or float 6%, light or colour change 6%, UI state change or cursor action 6%, object swap 6%,
continuous take with no cuts 5%, rotate or flip 4%, mask or wipe 4%, cut or scene switch 4%, light flash 4%,
draw-on or line carry 3%, split or panel 3%, camera move carry-over 3%, slide 2%, glitch 1%, ripple 1%,
particle burst 1%, blur, match cut, dissolve, speed ramp, screen portal and whip pan under 1% each,
unmatched 4%.

## Tools (guessed from the frames; share of videos; a video can have several)

These are visual guesses, not facts: nobody confirmed which tools made a video. Tool guesses are the least
reliable field in the notes, so read this list as a rough picture of common pipelines only.

After Effects 75%, a phone camera 63%, CapCut 29%, Premiere 17%, an AI video model 17%, Figma 15%, an AI coding
model or code animation 10%, Screen Studio 8%, Cinema 4D 5%, an AI image model 5%, Blender 4%, a 360 camera 3%,
AI voice or music 3%, DaVinci Resolve 2%, other motion tools 2%.

## Archetype families

Primary family (adds to 100%): laptop or device in a real room 23%, AI prompt or tool demo 14%, storyboard or
process vs final 12%, face hook or talking head 11%, spec ad for a known brand 5%, split or stacked A/B 4%, document
or object as frame 4%, transformation or outfit switch 3%, gadget demo 3%, grid or multi-panel 3%, game or
interactive frame 3%, hand-made world 3%, UI fights back or product as narrator 2%, screen escape or portal 2%,
SaaS launch film 2%, visual trick 2%, story or skit 1%, tutorial 1%, product hero 3D 1%, kinetic typography 1%,
comparison or scoreboard, time-box story and unmatched under 1% each.

Multi-label (a video can sit in several): laptop or device in a real room 31%, SaaS launch film 20%, AI prompt or
tool demo 17%, cinematic or AI-generated film 17%, face hook or talking head 16%, story, skit or meme 15%,
storyboard or process vs final 13%, spec ad 12%.

The 46 formats in `formats.md` are built from the raw archetype names and rebuild recipes, not from these families
alone. 316 distinct raw archetype names and 1,378 distinct technique names were noted.

## Rebuild the numbers

`tools/aggregate_notes.py` reads a folder of notes (one JSON object per line) and prints these counts.
See README.md, section "Rebuilding the catalogue".

It counts words, so a family can be wrong when a note uses a word in another sense. It cannot tell if a note
describes the video well. It names lines and fields it left out, but the exit code is 0 as long as one note was counted.
