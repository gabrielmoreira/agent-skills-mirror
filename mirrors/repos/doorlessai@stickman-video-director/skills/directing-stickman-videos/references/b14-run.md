# B14 · Day-by-Day Survival

Start with a concrete survival problem. Let one item change the odds. Show how it changes hands or gets used, then reveal what the choice cost the next day. Keep the day counter, flat ink outlines and moving characters. Reserve the bottom of the picture for the spoken captions.

## Local picture pass

The agent turns the user's script into two UTF-8 text files. Use a new project directory and copy only `request.json` and `film.ngi` from `scripts/b14/example/` to try the completed 20-second lighthouse story. Keep the scripts in the installed Skill. Run from its root in an environment with Python 3.9+, the packages listed in `scripts/b14/requirements.txt`, and FFmpeg with libx264 on PATH. An existing OpenCV build with cv2 works too. Avoid installing two OpenCV distributions together.

```sh
PROJECT="$PWD/my-b14-film"
mkdir -p "$PROJECT"
cp scripts/b14/example/request.json scripts/b14/example/film.ngi "$PROJECT/"
python3 scripts/b14/run.py --project "$PROJECT" --output "$PROJECT/picture.mp4" --proof
```

Check every panel in `proof.jpg` for framing, character continuity, prop ownership and an understandable change of state. Correct the shot list before encoding.

```sh
python3 scripts/b14/run.py --project "$PROJECT" --output "$PROJECT/picture.mp4"
```

## Direct another story

1. Set `style` to `B14`, `ratio` to `16:9` or `9:16`, and `seconds` to the target duration in `request.json`. Use 20 or 30 seconds for a first pass. Preserve the complete approved English narration in `story`.
2. Rewrite the board to fit that story. Each shot begins with a view, then space-separated options, then `::` and a single natural spoken phrase. Keep the phrases in script order. The runner compares their joined words to the request, including punctuation. Do not split a name or verb phrase to fit a card. Separate silent actions may omit speech. Use `@scene` to set a new scene, `@set` for a lasting change, and shot options for a one-shot override.
3. Budget 30 frames per second. A 20-second board needs 600 frames in total, a 30-second board needs 900. Give the line enough speaking time, then place contact at the action beat. Check the measured voice before locking the edit. If a line overruns, move frames between shots and rerun in a new project.

For example, this fragment sets up an overnight choice.

```text
@title The Last Loaf
@language en
@scene place=camp role=j zone=outside weather=snow light=night day=1
outside sign="CAMP" hold=84 :: By midnight, snow blocks the pass.
@set zone=room
stand x=240 mood=tense hold=64 :: You have one problem.
insert prop=bread hold=65 :: One last loaf of bread.
listen x=240 hold=79 fx=paper :: Then something scratches the door.
```

| Choice | Use |
|---|---|
| Leads | Keep `role=h` or `role=j` for locomotion. Use a different `friend` in two-shots. |
| Shots | Try `outside` for the problem, `insert` for a clue, `listen` for a reaction, `hand` for the decision, and `supply` or `eat` for the payoff. Use `@set day=2 light=day` only after time passes. |
| Props | Use `prop=bread`, `prop=key`, `prop=can` or another supported object. Match the object between the close-up and its use. Check the validator in `engine/story42.py` and the view list in `engine/movie42.py` inside `scripts/b14` for more options. |
| Framing | Portrait uses a separate vector camera before rasterization. Favor one clue at a time. Start at `x=240` for a centered actor. Use `focus` for an off-center subject on static views. Keep diegetic signs short. Check first and last frames of moving shots as well as the midpoint. |
| Sound | Leave `fx=auto` for timed actions or specify a suitable cue such as `click`, `paper`, `splash` or `bell`. Use `fx=none` to suppress an unwanted cue. |

The board selects drawn scene components. Free-form story text alone cannot define a new prop or action. Adapt unsupported scenes with the user's agreement, or draw and test the missing component. For special sign lettering set `NGI_FONT` to a local font that includes the required glyphs.

## Delivery

The runner writes a silent H.264 picture at 30 fps, 1920×1080 or 1080×1920, inside the project. An existing MP4 is protected. Both passes refresh `cues.json` (start and end in seconds plus text) and `effects.json` (time, sound, pan, gain). These files describe timing. Complete the Skill's separate voice, effects and caption pass before delivering a video. Align phrases to actual speech, check legibility and playable audio, then verify duration and decode the final MP4.
