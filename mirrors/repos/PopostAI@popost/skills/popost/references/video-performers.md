# People and shared voices

For AI-generated video clips, follow [the execution/audio contract](execution-contract.md): required speech (including offscreen narration) and background music come from the video model. Never schedule TTS for these clips, or the standalone music service unless the user asked for generated music themselves ([video-sound.md](video-sound.md#generated-music)), and never ask the user to upload or record a voice. A voice the user uploads or names (a catalog voice, registered with their words) is the clips' native voice reference; actual user-uploaded music replaces only the music. A narration request, a catalog voice you picked, `--voice-asked`, an old music plan, or model imperfections do not create an exception. Non-AI footage retains its existing audio workflow; in mixed projects apply this rule only to the AI spans, and a narration of the other spans speaks with the clips' voice ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)).

Use these rules for every generated video, including product demonstrations, explainers, dramatic scenes and mixed footage. A reference provides structure and an archetype; it does not grant an instruction to reproduce its creator.

## Choose identity by role and recurrence

Inventory the visible roles and the generated clips where each appears before requesting media. Follow the user's explicit character requirements and supplied/selected character material first. Without a selected identity, use a new fictional person with a similar role, age range, energy, presentation and broad facial style. Observe the source's face-shape family, brow/eye character and softer or more angular features; keep that overall casting style while designing distinct facial proportions and features. A broad requirement such as "a man", "a woman" or "a Chinese male presenter" changes the named traits and leaves compatible source traits in place. Similar facial style does not select the reference person's identity.

Instructions such as "keep the male presenter", "retain the avatar window", or "preserve the host's timing, position, size and crop" describe the format. They do **not** select the original person's identity, even when copied into `permission`. Do not extract that person's face as the new cast image, attach their portrait to the image generator, or ask the model to preserve their facial features. Describe the archetype in words and generate an independent face. Review the actual result against the reference before generating the clips; changing only hair, glasses or clothing is insufficient.

Preserve a reference person's identity only for an explicit same-person request, such as "use this same person from my reference". In that case set `identity: "reference"`, `referenceSelection: "same-person"`, and quote the actual identity instruction in `permission`. Legacy `permission` text alone no longer authorizes this route. Do not add this selection merely to make an old manifest pass: reassess the original instruction and use `identity: "new"` for format-only requests. A supplied character picture instead uses `identity: "user"` and its actual material.

A new role in one generated clip can be defined directly in its video prompt; do not generate an identity image unnecessarily, even if that clip contains several shots or is cut into several timeline segments. A role in multiple generated clips uses one reviewed identity image for every clip; do not generate a different face per clip. Different people have separate role ids and images. Identity, wardrobe, product and scene references have distinct jobs: the identity image keeps the face; the look and the place of clips filmed together are kept by their sitting's picture ([Look and place](#look-and-place-one-sitting)).

Write `project/cast.json`:

```json
{"version":1,"roles":[
 {"id":"host","description":"A fictional adult presenter with short wavy hair, round glasses and an olive overshirt","identity":"new","shots":["opening","closing"]}
]}
```

`popost video cast prepare project --requests materials.json` counts independent generation requests and prints the necessary identity image jobs. Without a request list, `shots` is a conservative estimate of recurrence. The command's `channel: host` describes the image handoff. Generate the job's image through the [selected image service](../SKILL.md#image-service-selection-and-insufficient-balance) without the original person's portrait, inspect it, and import it with `popost video cast complete project --role host --file generated.png --tool ACTUAL_TOOL`. User/library identities require their actual selected picture. A new role in one generated clip can leave `image` absent. The materials command also counts role uses across its request list.

Each video material lists `"cast":["host"]`; `[]` explicitly means no visible person. Send the generated identity pictures and measured motion descriptions to the video model. A dance or gestures words cannot carry go as a motion guide ([A movement words cannot carry](#a-movement-words-cannot-carry)). A product the person holds, opens, wears or applies is never left to the prompt's words or to the identity picture: the request also lists `"products":["<id>"]`, and the user's own pictures of it and the product block of the sheet go with it ([video-product.md](video-product.md)). The product's pictures come before the cast's when a model takes few reference pictures; when both do not fit, show the person and the product in separate clips, or carry the product with its real picture. Write into the prompt how the hand holds it and what it does with it, as the sheet's `use` says; ask for one product action per clip, and keep label and packshot moments for the real picture. A user's product picture may show a person: only the product is taken from it, never that person's face. Do not send the raw original creator's video as a generation reference: a model may copy its face despite a text instruction. The engine refuses this combination. Keep role ids stable; a different identity or voice uses a new output filename rather than silently reusing a previous clip.

Before delivery, inspect the opening, later appearances and each new clip boundary. Check both requirements separately: the person is visibly different from the reference and is consistent with the new cast image throughout the result. A person who stayed the same proves nothing about what they hold: the product has its own check against the user's picture (`popost video product sheet`). Record any drift honestly; a valid manifest or image hash does not prove visual identity quality.

## Look and place: one sitting

The program holds one thing about people itself: a role is the same person in every clip, through its identity image. How the person looks (clothes, what they wear or carry, hair) and where they are is your decision, written into the requests. The identity image keeps the face, and the words of a prompt do not hold a look or a place from one clip to the next.

The rule is one question, asked of the clips a person is in: would these clips have been filmed in one sitting? If yes, viewers expect the look and the place to stay as they were, and the clips are one sitting. Then the reference decides: what the reference keeps across those shots is kept, and what it changes (another outfit, another room) is changed, in a sitting of its own.

```json
[{ "file": "assets/talk-1.mp4", "prompt": "...", "cast": ["host"],
   "sitting": { "id": "studio", "shares": "<the look of each person and the place, in plain words>", "picture": "assets/looks/studio.png" } },
 { "file": "assets/talk-2.mp4", "prompt": "...", "cast": ["host"], "sitting": { "id": "studio" } },
 { "file": "assets/outside.mp4", "prompt": "...", "cast": ["host"],
   "sitting": { "id": "outside", "shares": "<the other look and place>", "picture": "assets/looks/outside.png" } }]
```

- `shares` says what the clips of the sitting keep, in one or two plain sentences (at most 400 characters), once per sitting on any of its requests. The pose, the action, the framing and the words stay in each clip's prompt.
- The picture that carries it is written once per sitting too. `"picture"` is a look picture: make it first, as a picture of its own list (a picture request whose `cast` names the role, so that the identity image goes with it, showing the person in the look and in the place, framed as the clips will be), look at it, and only then write the clips' requests; it is shown to the user with them. That is the first choice. `"frame": { "clip": "<a clip of the sitting>", "at": <seconds> }` is the fallback: that clip is made first and its frame (at `at`, else its middle) goes to the others. Choose a sharp frame with open eyes: a frame of a low-resolution clip carries its softness into every clip that takes it.
- Every clip of a sitting gets its picture as a reference picture, before the cast's pictures, with a sentence the program builds from `shares`: take what it names from the picture as the picture shows it, even where the identity image shows other clothes or hair (the face stays the identity image's); the pose, the action, the framing and the words follow the clip's own description. A clip never gets another sitting's picture. A clip made from frames (`continues`, `firstFrame`) takes no reference pictures and keeps the look of its frame instead. Clips without people may share a sitting too (one place through several shots); such a clip takes its sitting's picture instead of the anchor clip's frame.
- A role in two or more clips of a list where no clip declares a sitting is refused before anything is paid. When none of those clips were filmed together, say why on one of them: `"sitting": { "apart": "<why>" }`. Clips already made are kept as they are; declaring a sitting later does not make them again.
- This is what the mechanism does: the picture and the sentence go with every clip of the sitting. It makes a model more likely to keep the look and the place; it proves nothing. The review below does.

The identity image must not contradict the look. When a role keeps one main look through the video, make its identity image in that look: write the look into the role's `"look"` in `cast.json` before `cast prepare` (its prompt then asks for it), so that identity and look are one picture. When a role has several looks, keep the identity image neutral and make one look picture per sitting.

The first clip of each sitting is made first: the clip its frame comes from, else its first clip in the list. When it comes in, `materials` sends no other clip of that sitting in the same command and lists them under `held`, with the frame they would get (`look`). Look at that clip, and at the frame, before the rest is paid for; then run the same command again, and they are sent. Nobody else is asked: an unattended run looks and runs again too. When it does not show what the sitting shares, change the look picture, `shares`, the frame's `at` or the prompt first.

Once the clips of a sitting are made, look at them side by side:

```bash
popost video sitting sheet project --sitting studio
popost video sitting review project --sitting studio --passed --note "<what you compared and found>"
```

The sheet has one row per file of the sitting: its picture in a blue frame, then the file's opening, middle and end. Hold each row against `shares`, and only against it; the pose and the framing may differ. `preflight` refuses a project whose used sittings have no verdict for their files as they are (`popost video sitting check project` shows how they stand). A row that does not keep it is a clip to make again within the repair allowance the user agreed to; when that is not covered, write the difference into the delivery notes. An agent that cannot look at pictures records `--unseen`, says so and gives the user the sheet.

## Where a clip is shown

A clip is composed for the windows it will be shown in. Before writing its prompt, name its focus: what the shot is there to show, from the reference shot and the new content. Look up every window the template shows the clip in (its box, and so its aspect, or the opening an overlay leaves over it); the focus lies inside the part of the frame all of those windows keep, and the prompt says so in plain words. The rest of the composition is yours to decide: a full-frame shot may follow the reference's framing, and nothing is centred for its own sake. When the focus is a person on screen, above all one who speaks, their head and shoulders stay whole inside every window. `inputs show` notes the template shots a clip with timed lines plays over. A window that crops its clip can still have its crop moved after the clip is made, but only within what the clip holds: compose for it first. Once the clip is made, look at it where each window shows it and write the person's place as the use's `subject` (`video-project.md`, "Subject"); `check` asks for it wherever a clip of the cast is shown in a window or under an opening.

## A clean clip

Footage that will be shown in a window or under graphics is asked for as a clean full frame: what the camera sees,
and nothing drawn on it. No inset window or picture-in-picture, no caption, no logo, no sticker or graphic. Those are
the project's: a window is a video item's box or an overlay's opening, a caption a text track, a mark a picture or a
scene. `materials` warns about a prompt that asks for one inside the clip.

- A picture handed to a video model for a person (an identity image, a sitting's picture, a first frame, `images`)
  shows the person and their place, nothing else. Never hand over a whole frame of the reference or of a finished
  layout, with its windows, captions and marks: the model re-draws what it is shown, and the clip comes back with a
  window in it. Crop the picture to the person first (`popost video look` writes frames; crop with any tool), or make
  the look picture from a prompt.
- Words on such a picture come back in the clip as captions nobody wrote. `materials` (and the price of a clip ordered
  with `generate`) names the pictures with words on them when a text reader is configured, and otherwise the pictures
  nobody has read: open each one. Check at the same time that it shows the person it is named for: in a conversation
  the frame of a line often shows the one who listens.
- Look at every clip for drawn-in elements before it is placed (a small window with a face, burnt-in captions, a
  mark in a corner). When a clip has one, in this order: crop it out with the window or the camera of the shot (the
  use's `focus`, the item's box) when what is left still holds the person whole; otherwise make the clip again when
  the agreed clips or the repair allowance cover it; otherwise deliver the clip as it is and say in the delivery
  notes what the model drew and in which shots.
- Never cover a drawn-in element with something the reference does not have: no badge, sticker, logo or panel put
  there to hide it, and above all no brand mark. A cover adds a second thing that is not in the reference, and a
  brand mark puts the user's brand on a defect.

## Photographic people should feel alive

For every photographic human, including an unspecified host, broad male/female brief or selected human character, set `visual.realism: "natural-human"`. Record observed broad facial traits in `visual.archetype.facialStyle`; explicit user changes take priority. Leave this treatment off for illustration, animation, dolls and deliberately stylized avatars unless the user asks for a photographic human. Preserve a supplied person's actual age, features and skin; do not invent identity marks or beautify them.

For a talking head, use `visual.framing: "portrait"`: one clear head-and-shoulders identity image with enough face detail to condition the clips. Use `"full-body"` when the performance needs body or wardrobe detail. These fields affect the actual host preparation prompt; `natural-human` also travels through the cast instructions to every generated clip, including a single-clip role without an identity image. Keep the same reviewed portrait across recurring clips.

Describe healthy, unretouched human skin with subtle pores and fine facial hair, slight natural tonal variation, age-appropriate texture and slight facial asymmetry, at the detail level the framing can show. Keep plausible facial volume, highlights and shadows under the source's lighting style. Do not rely on "photorealistic", "8K" or "ultra-detailed" alone, or trade smooth skin for exaggerated wrinkles, acne, freckles or added age. A polished source can remain polished while retaining human texture.

In each speaking clip, briefly request natural, non-repetitive blinks, breathing and small expression/head changes following the actual words and emphasis. Preserve the source's delivery energy and required gestures; avoid a fixed smile, periodic nodding or generic constant hand motion. Keep dialogue in the existing `speech` contract. Inspect the real image before video generation, then actual speaking frames and clip boundaries for skin smoothing, face drift and mechanical performance. Judge human presence at normal playback size as well as facial detail in full-size frames; prompt wording alone is not proof of success.

## A person who speaks on camera speaks on camera

When a visible person says the words in the reference (its speech kind is `on-camera`: a talking head, an interview, a presenter in a window), the person of the re-make says the new words on camera. Never re-make such a person as silent footage with a voice-over on top, and never ask for "closed mouths" to avoid speech. A clip ordered silent (`"sound": "silent"`, or `"audio": false` in a request for `generate`) together with a voice sample is refused before anything is paid. The integrated video models speak lines written into the prompt with matching mouths; no separate lip-sync or avatar model is needed.

- One identity image for the person across all their clips (above), reused for the full-frame and the windowed framings; their look and place through the clips filmed together come from a sitting ([Look and place](#look-and-place-one-sitting)), and each clip is composed for the windows it is shown in ([Where a clip is shown](#where-a-clip-is-shown)).
- One take per run of shots in which the person talks on, not one clip per shot ([One take per run](#one-take-per-run)).
- Each clip's request names its lines in `speech.lines`, with `language` and the `beat` each line re-makes (`video-tools.md`, "Lines a person says"). The program gives the lines their times from the beats and writes the dialogue into the prompt: do not write the lines, their times or their language into `prompt` yourself.
- The same words go into `captions[i]` of those beats; the voice-over never reads them, and the checks refuse an on-camera beat no clip says.
- Money never changes this. When the speaking clips cost more than is left of the budget, stop and tell the user what they cost; the user decides. Only the user's own words that ask for a narration instead (`--voice-asked`) replace on-camera speech with a voice-over.

## One take per run

A person who talks on through several shots is filmed once. One clip per shot costs a lead, a tail and a rounding to whole seconds in every clip (a video that follows its clips' speech grows by all of them), forces a sentence that crosses a cut into one of two clips, and makes every join a new take: the look, the light and the voice drift.

- **A run** is the consecutive speaking clips of the same person, cast and sitting. It ends at another person or sitting, at a beat that is not theirs (a narrator, someone else), where the reference is silent for more than a second, and at a clip made from a frame or a reference clip. A shot inside the run that shows something else while the voice goes on (a cutaway, a graphic, the window in another place) stays in it.
- **Write the list any way and run** `popost video takes requests.json --template template --out project --write takes.json`: it joins each run into one request (every line in order, `seconds` from the lines), prints `takes`, `uses` (the lines of its take each shot plays), `apart` (the clips it kept apart and why) and the seconds either way. Nothing is made or priced. Read each take's prompt afterwards: it is the first clip's, and must describe one continuous shot of the person talking, with no cut and no change of place. `materials` refuses a list that still orders such clips apart.
- **The model's longest clip** (`"seconds"` in `popost video generate --models`; `--max-seconds N` when it cannot be read) cuts a longer run into parts, each as long as fits: between two sentences, by preference where the reference pauses or cuts, never inside a line. A part that begins in the middle of a shot gets `"start": "line"` in its `speech` and starts with its first line.
- **In the fill, name the take's file in every shot of its run**, without `in`: as an item (the window, with its `box` and `focus` per shot) or as the shot's footage. Fill gives each shot the lines the reference says in it and plays the take on through the cuts: windows in shots in a row continue on the very frame the shot before stopped at, so no frame is skipped or shown twice and the mouth and the words run through the cut; a shot no line ends in keeps the reference's length while the take runs on. A shot that only hears the take carries it as an item with `"show": false`. After a break (a shot that does not play the take), and between a full-frame shot and a window, a use starts at its own line. A shot that plays the end of one take and the start of the next takes two items with `span`, the second take's next shot `"in": "continue"`.
- **A new framing is not a new clip.** A window in another place or size, a closer crop: that is the item's `box` and `focus`. Compose the take for the tightest window it is shown in ([Where a clip is shown](#where-a-clip-is-shown)).
- **Keep clips apart only for a reason the picture has**: another outfit, place or light in each shot (another `sitting` id does it), or `"ownTake": "<the reason>"` on each request. Clips that are made or agreed already are never regrouped.
- **What a long take risks**: a model's face and voice can drift over a long clip, and a line may come out wrong in the middle of a take that is otherwise good. Look at the first take before the rest is paid for; when one line fails, make the take again, or its sentence as a clip of its own (`ownTake`), never a cut by hand.

## A conversation the reference cuts through

One take is for one person who talks on. Where two or more people talk and the reference cuts between them, the camera makes the shots, not the fill: a close-up cropped out of a two-shot has no detail, and a prompt that only says "quick cuts" comes back as one fixed picture. Order the clip as its shots:

```json
{ "file": "assets/talk.mp4", "prompt": "Handheld street interview in a park, daylight.", "seconds": 6, "cast": ["host", "guest"],
  "speech": { "mode": "native", "language": "en-US", "lines": [{ "speaker": "host", "text": "Is this person real?", "beat": 0 }, { "speaker": "guest", "text": "No.", "beat": 1 }] },
  "shots": [{ "shot": 1, "shows": "medium two-shot, the guest front left with a phone, the host behind with the microphone" },
            { "shot": 2, "shows": "close-up of the guest alone, looks up; the microphone enters from the right" }] }
```

- `shot` is a shot of the template, `shows` its picture: framing, who is in it and where, what they do. The program writes the seconds, the hard cuts and who speaks; write no times and no lines into `prompt` or `shows`.
- `materials --check` names the shots a clip plays over with their seconds and refuses a conversation without the list. A shot under 0.6 s goes on in its neighbour. A clip that is one shot on purpose says `"shots": "continuous"`.
- The list also serves a clip without speech that holds several short shots: it starts with the first shot named.
- The cuts come within about half a second of where they were asked for. Find them with `popost video shots <clip> --hard-cuts --out look/<name>`, open the pictures, and put each shot on its template shot from there. Fewer cuts than shots: the clip did not do what was asked, make it again.

## A movement words cannot carry

A dance, a run of hand gestures, a change of outfit on a gesture: described in words or held between a first and a last frame, the model invents the movement. The reference itself is refused for a new person, because the model copies its creator's face. Send its movement without the person:

```bash
popost video motion-guide reference.mp4 --from 0 --to 8.8 --out project/assets/dance.guide.mp4
```

The span is redrawn as flat grey shapes without faces, prints or sound (local and free). Look at some of its frames: no face or lettering may be readable, hands and arms must be. Then name it in the request, beside the cast: `"cast": ["dancer"], "videos": ["assets/dance.guide.mp4"], "seconds": 9`. The program tells the model to take only the movement, its timing and the framing from it.

- A hand or a thing on a designed page with lettering: add `--page "<its colour>"`, or the clip copies the lettering ([video-motion.md](video-motion.md), "A living thing on a designed page").
- Cover the whole movement: one clip per span of up to 15 s, `seconds` as long as the span. Never re-make only its beginning.
- A change (outfit, place, look) stays inside one clip. The guide shows when the picture changes, not what into: say in `prompt` what is worn before and after, and the second and the gesture it changes on.
- The clip makes its own music: the reference's track cannot go under an AI clip, whatever the music plan proposes. Never order it `"silent"` for that: leave `"sound"` out, say in `prompt` that nobody speaks and what the music is (kind, instruments, tempo, the second it drops, as `describe` heard it), and record `popost video music plan --project <project> --native-clips`. A music file the user gives replaces it.
- Two or more people who change together each need an identity picture, even in a single clip: held by words alone, a face comes out of the change as another person. The clip also takes the clothes of that picture, so write the outfit they start in as the role's `"look"` in `cast.json` before `cast prepare`, and the outfit after the change in the clip's `prompt`. Look at the clip's clothes on both sides of the change.
- A clip with a guide takes no `firstFrame` or `lastFrame`. Its price is that of a clip with a reference video: quote it.
- Compare the clip with the reference at the same seconds, gesture by gesture, before the next one is paid for.

## Visible speech has one final audio source

For strict replication, requested native line slots are not observed speech timing. Read [video-native-observation.md](video-native-observation.md): import the actual clip's ASR clock and inspect its audible words and articulation before final acceptance. The separate observation drives real overlap/ducking intervals and survives portable template fills; keep the original requested receipt unchanged.

AI-generated footage uses native speech, including a voice the user uploaded or named as a reference. The audio-first/lip-sync path below is for non-AI footage; it never authorizes independent TTS for generated clips. When the audience can see somebody say the words, preserve the final audio and mouth timing:

- Native, with timed lines: `"speech":{"mode":"native","language":"en-US","lines":[{"speaker":"host","text":"The exact final words","beat":3}]}`, the default for on-camera lines; or, for one speaker's words over a whole clip without a template's beats, `"speech":{"mode":"native","speaker":"host","text":"The exact final words"}`. Generate the performance and speech together. Its embedded audio is authoritative. Do not add a different TTS voice later, fit a replacement voice to independently timed mouth motion, or stretch the two separately. After generation the engine extracts and hashes its actual audio and writes a speech receipt. Read back the words and inspect articulation; a receipt is provenance, not a phoneme-quality score.
- Audio first: generate the final voice, then use `"speech":{"mode":"lip-sync","speaker":"host","text":"The exact final words","audio":"assets/dialogue.wav"}`. A real `POPOST_LIPSYNC_CMD` must synchronize the performance to that exact audio. Merely supplying audio to a general video model is not a verified lip-sync operation. Without that capability the request stops before generation; it never silently publishes unrelated dubbing. The tool contract is `<command> <request.json> <out.mp4>` with `{video,audio,text,speaker}`. It must return a real synchronized clip. The engine verifies duration and muxes the final audio without independently retiming the video.

Render checks require the locked clip's audio, in-point, cuts and speed to agree with its visible performance. Footage over which the reference itself narrates (its speech kind there is `narration`: B-roll, a product, a recording, nobody on screen says the words) uses native offscreen speech with the shared speaker id when AI-generated, which needs no visible lip sync; that is never the way to re-make a person who speaks on camera. For several visible speakers, identify who speaks each line and synchronize their performances independently.

## One timbre across a mixed video

In a video of generated clips every voice is the clips' own: the host on camera and the voice over the pictures (an offscreen line of the clip that covers it) speak in one voice, with the same speaker id when it is the same person. A speaker the user gave no voice, who speaks in more than one clip, gets a voice designed for the character before any clip is made (`popost video voice design`; video-sound.md, "One voice per character"): never ask the user for a voice, and do not register a catalog voice of your own choosing, speak a voice-over with `voice speak` or `--speak`, or add another speech service for AI-generated clips. A voice the user uploaded or named conditions native speech: register it before their clips (`voice add`, or `voice use --asked "<the user's words>"` for a catalog voice; without `--asked` a catalog voice is refused for AI clips). Requesting a separate voice-over does not authorize TTS for AI clips. In a mixed video, the narration of the spans that are not AI clips speaks with the same voice: the clips' own cloned after they are made, or the voice the user gave ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)). When a model refuses a voice sample, ask the user (another voice, or another model) and keep voices.json as it is: removing a voice to get past a refusal gives the clips different voices. Use one project-wide speaker profile for a visible host and the voice-over on demonstrations or screen recordings. A registered voice is passed as the native timbre reference. If the sample is unusable or the selected frame mode cannot carry it, stop before dependent generation, preserve completed clips and report the gap. Never discard a registered reference and silently generate another voice. Register a user-supplied voice with `popost video voice add project --speaker host --file voice-reference.wav`. An existing preset/clone can also be recorded with `--provider-voice ID`. `voices.json` records the actual reference file and hash.

For a video without generated speaking clips (a template filled with footage, pictures and cards), and for a narrator who is another person than everyone in the clips: with a connected popost.ai account, its voices are the first choice for voice-over and dialogue (no local speaker needed, word times included); a speaker of the user's own (`POPOST_TTS_CMD`, `POPOST_VOICE_CMD`) remains an option. Read the live catalog with `popost video voice list`. It includes published official voices and the account's personal voices, with playable preview URLs and clone state; `--scope mine` lists only the personal ones, `--scope official` only the official ones (default `all`). Names and defaults come from the platform; never embed a copied catalog or upstream clone ids in the Skill. Honour the user's chosen voice. Otherwise use `default-male` for a male speaker or `default-female` for a female speaker; without a gender requirement use `default-male`. A missing configured default is an error, not permission to substitute another voice.

Free voices come first where the account has them. Some catalog voices are free for a limited time (`"creditsPer1k": 0` in `voice list`, a quote of 0) for accounts with a current plan; an account without one, whatever credits it holds, does not see them, and its defaults are the paid voices, quoted first like any paid work. `default-male` / `default-female` speak with the free voice the platform marks for that default (`"freeDefaultFor"`): propose it first, name it to the user and give them its `sampleUrl` to listen to. While the catalog shows a free voice, never offer a voice of this machine or a top-up before it. A free voice gives no word times (`"wordTimes": false`). They are measured after speaking, in this order: by a transcriber on this machine at no charge (the user's own, or the local one once `popost video transcriber prepare` put it here), else by popost.ai's transcription at its ordinary price. `voice quote` shows that price as `wordTimes.credits` and the speaking command lists it as its own item before anything is spoken: tell the user the amount with the voice-over (the voice itself stays free), and that preparing the local transcriber makes it free. When they decline both, add `--no-word-times`: the captions are then spread over each line. A balance that does not cover the timing never stops the voice-over; the command says so in its notes. A free voice has no speed setting (`"speedControl": false`; the pace fitting of a fill still works, made on this machine). When the user asks for another speaking speed, or wants a paid voice's delivery, recommend a paid voice: `paid-male`, `paid-female` or the id of a catalog voice that is not free, with its quote. popost.ai itself moves between its free engines and waits for one; when it still refuses a line (`free_voice_busy`: all are busy; `members_only`: no current plan), stop and give the user the choices of SKILL.md, "Voice-over: free voices busy, or credits short". Never go on in a paid voice, or in a voice of this machine, without their answer.

```bash
popost video voice use project --speaker host --voice default-male
popost video voice quote --voice default-male --text "Final words"
popost video voice speak project --speaker host --text "Final words" --out project/assets/line.wav --confirm --max-credits <left>
```

`voice speak` also writes `project/assets/line.wav.words.json` when the platform returns word times (it prints `words`): the time of each Chinese character or Latin word, in seconds from the start of the WAV. `template fill --speak` and `retarget --speak` with a `popost:` voice time the captions word by word with these times, so they need no transcriber for it.

Before any paid generation the user sees who is in the video and hears who speaks: `popost video inputs show` puts every cast role's picture with its name on the input sheet (a role without a picture is shown by its description), and the voice with its script and a sample in the summary (video.md, "Inputs first"). A cast picture or a voice line changed afterwards is shown again.

`use` downloads the real preview and binds the platform voice id to the project profile. Official voices are already cloned; personal uploads are cloned on first actual speech use and the platform reuses that mapping afterwards. Listing, selection and quoting do not clone or charge. Speech is paid as images are, within the one budget of the video (`video.md`, money rule): the voice-over is in the cost overview (a `voice quote` of the script), and `voice speak` runs with `--confirm --max-credits <left>` and prints `chargedCredits`. Without `--confirm`, or above `--max-credits`, it speaks nothing and ends with exit code 3 and the price; ask the user only when the price is more than what is left. Each command enforces its own ceiling; there is no server-side or project-file budget. The resulting WAV and receipt are real synthesis results. Use this exact audio for voice-over, and for visible lip-sync shots where a lip-sync tool is configured. A hand-assembled narration (lines of `voice speak` mixed with other tools) is never a video's `"sound"` or an audio track: narration is the fill's `"voice"`, spoken by `template fill --speak`, and only for a reference with narration or a user who asked for one.

For template narration and `plan --voice`, pass `popost:default-male`, `popost:default-female` or `popost:VOICE_ID`, and add `--confirm --max-credits <left>` to `plan --voice`, `template fill --speak` and `retarget --speak`: each prices all its lines first (a narration is spoken in takes of consecutive lines, one price a take; and the pace-calibration sentence, once per voice) and counts its ceiling down take by take. Pace calibration synthesizes audio even with `--dry`; it is not a free preview. A custom `POPOST_TTS_CMD` stays selected unless the voice explicitly starts with `popost:`. Repeating the same text, speed and output path uses the same operation key; an unknown result must be reconciled before making a new paid attempt.

For non-AI footage only, the voice registration default is `audio-first`. Configure `POPOST_VOICE_CMD` to a synthesizer that actually supports the supplied timbre/clone, then run `popost video voice speak project --speaker host --text "Final words" --out project/assets/line.wav`. Its contract is `<command> <request.json> <out.wav>`; the request has `{text,speaker,referenceAudio,voice?}`. It writes real speech, using the same profile for every line. Do not fall back to an unrelated system voice when cloning is unavailable. Voice-over plays these files directly; visible-mouth shots lip-sync to them only through a real `POPOST_LIPSYNC_CMD`. Without one, a person on camera speaks natively (above): never fall back to silent footage with this audio over it. Plan cuts from the resulting audio lengths rather than forcing dialogue into arbitrary video lengths.

An available host voice service can be used directly instead: give it the registered sample or the same preset/clone id for all lines, actually synthesize the requested words, inspect the result, and import it with `popost video voice complete project --speaker host --text "Final words" --file actual-result.mp3 --out project/assets/line.mp3 --tool actual-host-tool`. This path needs no local synthesizer command. A receipt binds the real imported result to the profile; never claim a default voice was cloned.

`--mode native-reference` is an explicit alternative when the video model supports reference-audio timbre conditioning. The materials command supplies the same registered voice sample to each native-speaking request and asks for the new script, not the sample's words. Check both the spoken words and timbre across native and voice-over sections. Reference conditioning is probabilistic; inspect actual timbre and disclose differences. Do not switch an AI-generated production to audio-first for AI-generated footage. The mode is never an automatic fallback after missing voice synthesis or lip sync.

Upload/generation providers keep their own capability checks and fees. Registering a sample does not authorize paid synthesis, clone creation or generation.

## A personal voice from the user's recording

When the user wants their own voice (or a speaker's who agreed), make a personal voice from a recording of that one person speaking clearly, alone and without music:

```bash
popost video voice create --file recording.m4a --name "Lena" --language en --consent --project project
```

`--consent` is required and states that the user owns this voice or has the speaker's permission to make a voice of it. Ask the user for that statement in these words; never add `--consent` on your own, and never make a voice of a reference creator, a public figure or anyone else who has not agreed. (The voice a video model gave a speaker in this project's clips belongs to no person: `popost video voice narrator` clones it without the statement, from those clips only.) `--file` is an audio or a video file; its sound becomes the sample: one channel, 16-bit PCM WAV at 24 kHz, 3 to 60 s, best 10 to 20 s (under 3 s is refused; under 10 s the answer carries `shortSample`: tell the user a longer recording gives a closer voice; a longer one is cut to 60 s from `--start SECONDS`, default 0), at most 10 MB. `--language` is `zh` or `en`, `--description` an optional note (at most 500 characters), `--name` 1 to 100 characters. The command prints the voice as the catalog lists it (`voice.id`, `cloneState`) and the sample's length. Running the same command again does not make a second voice. The platform refuses with a readable `error` when the plan allows no more personal voices (`VOICE_PLAN_LIMIT`): tell the user, do not retry. Making a personal voice needs a paid plan; the command itself does not charge, and speech with the voice is quoted and confirmed like any other.

The new voice appears in `popost video voice list` (and `--scope mine`) and is used exactly like an official one: `voice use project --speaker host --voice <id>`, `voice quote --voice <id>`, `voice speak`, and `popost:<id>` for `plan --voice` and `template fill --speak`.
