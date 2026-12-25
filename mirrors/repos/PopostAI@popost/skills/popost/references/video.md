# Making a video

For AI-generated video clips, follow [the execution/audio contract](execution-contract.md): required speech (including offscreen narration) and background music come from the video model. Never schedule TTS for these clips, or the standalone music service unless the user asked for generated music themselves ([video-sound.md](video-sound.md#generated-music)), and never ask the user to upload or record a voice. A voice the user uploads or names (a catalog voice, registered with their words) is the clips' native voice reference; actual user-uploaded music replaces only the music. A narration request, a catalog voice you picked, `--voice-asked`, an old music plan, or model imperfections do not create an exception. Non-AI footage retains its existing audio workflow; in mixed projects apply this rule only to the AI spans, and a narration of the other spans speaks with the clips' voice ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)).

Re-creating a reference video with new content ("the same effects and motion, about my topic") with `popost video`.
Read this page once, then do steps 0 to 7 in order, each on its own page (open it when you reach the step, not
before); "Done when" at the end of a step says what must be true before the next one.

Installation, dependency preparation, service choice and spending follow the shared [onboarding policy](onboarding.md).
Use the user's existing task and authorization rather than starting a second welcome, setup or fee interview for video.

For every new reference replication, also read [strict replication](video-replication.md). Its internal source
contract, complete event inventory, target map, audio/pair checks and artifact-bound review are required throughout
the steps below. The user need not supply a detailed motion prompt. Existing projects without a replication sidecar
keep their previous behavior; an approved repair uses a separate project and does not rewrite unrelated work.

## Rules for every step

- For Jianying Pro or CapCut delivery, use [direct desktop draft export](video-draft-export.md). Local Studio saves into the application's drafts folder and offers Open/Restart after success; a ZIP download is not this interaction.

- When the user supplies a product (a picture of what the video sells or shows), read [the user's product](video-product.md) before anything is generated. Product first: write the product sheet (`popost video product init`), show the user the facts you inferred in one line with the cost, carry the product with the user's real picture wherever the shot allows (packshots, close-ups, label shots: the picture in a scene with motion, never regenerated) and generate only the shots where it is held or used, each request marked `"products"` so that every picture the user gave and the same product block go with it. Invent no variant, size, accessory or label text. Every clip that shows the product and the finished video pass the product check by eye (`product sheet`, `product review`, `product check --deliver`); a product that differs from the user's picture is regenerated or replaced, never delivered with a note.
- For any generated people or audible dialogue, read [people and shared voices](video-performers.md). Follow explicit user character requirements/material first; otherwise match the role, mood and broad facial style with a new face. Give photographic humans natural skin and living performance, including broad male/female briefs; prepare a readable portrait for talking heads. Keeping a presenter, avatar window or layout does not select the original person's identity. One generated clip may define its new person in the prompt; multiple generated clips reuse one new identity image. The identity image keeps the face only: clips that would have been filmed in one sitting declare that sitting, with what they share and a look picture, and are reviewed side by side once made; each clip keeps the focus of its shot inside every window it is shown in. Visible mouths and the final audio share one timing source; a mixed video uses one registered voice profile for its speaker and voice-over. A person who speaks on camera in the reference speaks on camera in the re-make, in a generated clip that says the lines; never silent footage with a voice-over on top.
- Before authoring a continuously moving shot or any motion-graphics reference, read [video-motion.md](video-motion.md)
  and search the [effects catalogue](video-effects.md). Before planning voice, music, clip audio or effects, read
  [video-sound.md](video-sound.md); before placing effects, read [video-sfx.md](video-sfx.md). These production
  checks remain required when onboarding or authorization has already been completed.

- Four rules about what a generated clip is for. A speaking clip is ordered for the seconds its lines need, and the
  clips together for the reference's length: `materials` refuses more, and `check` refuses a video over 10% longer or
  shorter than its reference unless the user asked for another length ([video-tools.md](video-tools.md), "Lines a
  person says"; [step 7](video-step-7-deliver.md)). Footage is asked for as a clean full frame, and a drawn-in
  window, caption or mark is never covered with something the reference does not have
  ([video-performers.md](video-performers.md), "A clean clip"). An effect that needs the person cut out from the
  background is not imitated by a fixed shape over a moving person ([video-overlays.md](video-overlays.md), "No fake
  matte"). An object the reference moves like a layer in an editor is composited from pictures, not asked of a video
  model ([video-motion.md](video-motion.md), "A layer move is composited").
- **Something real on a designed page is generated, and you decide how.** A hand, or a product that turns, on a page of flat
  colour and lettering is a clip under a drawn scene; a hand that works on the lettering is made together with it, after
  the reference's own span: `popost video routes show` lists such shots with the method that suits each. Never draw a
  hand or a real thing in code because it is free (step 3).
- Before planning multiple generated clips of one scene, read [video-continuity.md](video-continuity.md). Plan action and audio handoffs before generation and inspect every actual cut after rendering.
- Inputs first: before the first paid generation of a video, show the user everything that was prepared as the
  input of a model and wait for their yes. `popost video inputs show project --requests requests.json --lang <the
  language the user writes in>` builds it without paying: the input sheet (one picture: the product picture exactly
  as it is sent, each person's picture with their name, every clip's reference pictures and frames, with captions)
  and a summary (every prompt as it is sent, model, resolution, seconds, aspect ratio, credits; the voice, its script
  and a sample to hear; the total). Send both in ONE message with the cost, and record the answer with `popost video
  inputs confirm project --quote "<their words>"`. That one answer is the budget, the inputs and what was read from
  the product picture: the user is asked once. `materials`, `generate` and the paid voice commands refuse with exit
  code 3 and `confirm.reason: "inputs"` until then; a request, picture or voice line changed later is asked about
  again, alone (run `inputs show` again). Only for a batch the user commissioned to run with nobody to ask:
  `--unattended "<who authorised that, in their words>"`, and the delivery notes say the inputs were not confirmed.
- Language of prompts: write every clip and picture prompt, the facts of the product sheet and the voice script in
  the language the user is writing in, and pass it once as `--lang <code>` (`product init` or `inputs show`; it is
  stored in the project). The user then confirms exactly the text that is sent. The few sentences the program adds to
  a prompt (product block, cast, sitting, anchor, speech and sound) are Chinese for `zh` and English for every other language.
  Never translated: model ids, aspect ratios, file names, text printed on the product, brand names, quoted on-screen
  text. A model whose entry in `popost video generate --models` says `"promptLanguage": "en"` is the exception: write
  its prompts in English, and give the user a faithful version in their language first with the sent text underneath
  (`popost video inputs translate project --item <key> --text "..."`; `inputs show` lists what is missing under
  `displayMissing`, and a changed prompt asks for its version again). The same for a script in another language than
  the user writes. Without `--lang` nothing changes: English sentences, one text.
- Money: apply one commission authorization, with a budget for this video or an allocation inside an authorized batch.
  Popost voice-over, transcription, generated clips/pictures, music and a higher delivery resolution are paid when used; quotes are read-only.
  Cover any necessary paid reference analysis before it runs, within existing authorization or a separately agreed
  analysis stage. After reading the reference, refine the remaining production estimate and any covered repair allowance;
  obtain a new decision only for work, accounts or costs outside the agreement. Every paid call is booked under the project's task, and `popost usage --dir project --budget <agreed>` prints
  what popost.ai counts as spent so far (refunds included, also clips paid by a run that stopped) and `budget.left`,
  what is left. Before each paid command (`transcript`, `describe`, `plan --voice`, `template fill --speak`,
  `retarget --speak`, `readback`, `voice speak`, `music make`, `upscale make`, `materials`, `generate`), run it and pass a finite
  `--confirm --max-credits <left>` allocation, reserving parallel work under the shared policy; `music make` and `music
  separate` instead need the user's yes to their own price (`--agreed`). The
  `chargedCredits` each command prints is a quick check, not the count. Exit code 3 with `confirm` blocks the named
  operation without charging it; other items of a batch may already have been submitted or paid, so reconcile them.
  Ask again only when its work/account/price is outside the agreement. Continue when the price fits both the account
  balance and the remaining allocation. Keep an Agent-side record of the authorization,
  reservations and any covered repairs as [onboarding.md](onboarding.md#commission-budget-and-reuse) describes.
  When a quote for new clips exceeds the account balance or submission returns `INSUFFICIENT_CREDITS`, follow
  the [Skill's video balance rule](../SKILL.md#insufficient-balance-for-new-video-clips). Tell the user once that
  the video's charges show as one line, "Task: <the title step 0 gave it>", with its items, on their popost.ai account page.
- Model: clips on popost.ai are made with the platform's default model (`"default"` in `popost video generate
  --models`) unless the user names another. Leave `POPOST_VIDEO_MODEL` unset and choose no model by your own
  judgment (native speech, price, length or reference limits); name the model in the cost overview. When the default
  cannot do what the video needs, say so and let the user choose.
- Generated clips retain a separate plan guard. `materials` and `generate` stop a new/changed clip outside the
  recorded plan with exit code 3, `"reason": "unplanned"` and `confirm.clip`/`confirm.clips`; the blocked clip is not
  charged. Inspect its exact key, purpose, account/model, quote, remaining budget and repair coverage. If valid
  authorization already covers that work, record the reason and continue with `--approve-unplanned <key>` for each
  covered key and a finite command cap. Otherwise show what is needed and its price and obtain authorization first.
  Remaining budget alone does not authorize extra variants or repairs outside their coverage. Keep pending keys and receipts intact:
  resuming an agreed submitted key retrieves the already paid clip rather than creating a new generation.
- Run `mkdir -p work && cd work` once; every path below is relative to `work/`. If `popost` is not on PATH,
  write `node <skill>/dist/cli.js` instead of `popost`.
- Every command prints one JSON document. `"ok": true` means it worked. Otherwise read `error`, or `problems`:
  each has `level` (`error` stops you, `warning` does not), `at` (where), `message` and `fix`. Do what `fix`
  says and run the same command again.
- Read only the files this page names. Never open `measure.json`, `text.json`, `transcript.json`,
  `reference.measure.json`, `slots.json`, `*.words.json`, `readback.*.json` or `.cache/`: they are data for the programs.
- Open pictures one at a time: each one stays in your context. The measured reference clock, the source contract,
  capture plan and final compiled target map own their respective times. Keep reference, target and footage FPS
  explicit; never guess cumulative scene offsets. Never invent numbers, quotes, names or results that the user or a
  source you fetched did not give.
- Preserve every required scene, action and review. Do not shorten the work or lower its quality to meet a nominal
  completion time. Avoid repeating unchanged computation or waiting when the next authorized operation is ready.
- Several videos in one session: every rule and check here holds for each video on its own; making many at once never
  lowers the review of one (every shot of each render looked at, its compare rounds, its checks, its stop on a failure).
- Do not run `preview` as a blocking foreground command. At delivery (step 7), run `preview --edit` as a background
  process to provide the editable Studio. Do not run `template test`, `template see`, `scene write`, `eval`, or `plan`
  without `--dry`: they are for people and configured models. Unclear fix: `<skill>/references/video-tools.md`, "Common failures".

## Execute without repeating work

Keep one working directory and the same project throughout a commission. Measurement results are cached there under
`.popost/video-cache/measure/`, bound to the video's actual bytes, CLI version, FFmpeg version and measurement options.
`describe`, `measure`, `compare` and review commands reuse those facts automatically; changed source bytes invalidate
them even when a filename and timestamp stay the same. An unreadable or invalid cache is recomputed. Set
`POPOST_VIDEO_CACHE=off` to diagnose a cold run; do not delete accepted projects or media to make a benchmark cold.
The cache contains measurements, not a quality verdict. Every changed final render still needs its own review.
What the text reader (`POPOST_OCR_CMD`) read of a reference is kept under `.popost/video-cache/text/`, by the bytes
of each frame and for that reader: `describe` run again on the same video, into the same `--out` or another (the
paid reading after a free one, say), reads none of its frames again; `textReused` in its output says how many it took.
After updating the reader program itself (same command, new version), delete `.popost/video-cache/text/`.
Lines spoken by popost.ai are kept the same way under `.popost/video-cache/voice/`, by voice, words and speed: a line
asked for again is taken from there, priced at nothing and not sent (`POPOST_VIDEO_CACHE=off` turns this off too).
Lines of your own speaker (`POPOST_TTS_CMD`) are kept there as well, by its command, voice, words and speed, so a fill
run again (another `--fit-tempo`, one line changed) speaks only the new lines; after changing a setting the speaker
reads from its own environment rather than its command line, delete `.popost/video-cache/voice/`.

Commands that take minutes (`describe` of a long reference, `capture` of a page with many steps, `template fill
--speak`, `render`) print their progress on stderr. Keep every single wait under about four minutes: after about five
minutes without a model request, the next request can send the whole conversation again (megabytes of pictures, which
is what a metered network or VPN pays for) and starts without the model's cache, so the step is slower too. Run such a
command in the background with its answer and its progress in files, and wait for it in rounds that end after at most
about three and a half minutes whether it is done or not, for example
`timeout 200 bash -c 'until [ -s render.json ]; do sleep 5; done'; tail -c 300 render.err`, then wait again. Bound the
wait, not the command: a `timeout` around the command itself stops it and its work is done again. A loop that waits
until the command is done, with no bound, is one long wait too. Wait for the file it writes or for its process id;
never `pgrep -f` with words of the command, which also finds the shell that is waiting and so waits until its own
timeout.
A whole `render` keeps each shot it encoded (a long shot split every four seconds from its start) in the project's
`.cache/render-chunks/`, keyed by everything the shot shows (the drawn page state, scene files, pictures, fonts and render settings). After a local fix, render the whole
video again: only the shots the fix touched are drawn, the others are copied, and `chunks` in the answer says how
many were reused. A frame of a video material counts by its picture, so a clip copied or downloaded again (same
bytes, new date) costs nothing; a shot made longer or shorter re-draws its last chunk, plus every later shot whose
text, captions or sound are timed from an earlier shot or the voice, since what shows with them moved. A scene may load any file of `assets/`, so changing one re-draws the shots with scenes.
A change to a shared scene file invalidates every chunk that uses it; split independently edited scenes into
separate files. Cache-key calculation does not render the scenes. The result is the same picture as a full redraw; `--no-reuse` (or `POPOST_VIDEO_CACHE=off`) draws everything again.
The frames of video materials (`.cache/video/`) are large and are cleaned automatically: a whole render removes the
ones it extracted once the MP4 is written, and the next command that needs them extracts them again. `popost video
clean` removes a project's caches at once (video-tools.md, "What a project keeps on disk").

Visually confirmed caption roles remain authoritative when a template later checks them against speech. Page text
that a reading excluded cannot become a subtitle again merely because the narrator mentions similar words. Keep
the confirmed reading instead of repairing the same extra caption or voice fragment in every fill.

Request all moments needed from one video in a single `look --at` call, and all frames of a project in a single
`frame --frames` call (one browser session; never one `frame` command a frame, nor a loop of them). Review pictures are extracted together at
the exact requested source frames, including explicit original/remake pairs; batching does not reduce their number
or resolution. Reuse the described reference and its pictures instead of calling `describe` again after a scene edit.

Every picture you open goes to your model over the user's connection, often a metered one, and some agent apps send
it again with every later step of the session, so a picture opened early is paid for many times. Open each picture
once per state and keep what it showed in your notes; never open the same unchanged picture again. Once per state
never means skipping: every shot and transition of the render you deliver is looked at once in the state it shows,
and every worst shot of the last compare after that compare (step 7; `review` and `deliverable` in render, compare,
look and readback say what is left). After a fix, only the shots the render drew anew are unseen: look at those,
never at everything again. Open the sheets the commands write (a shot's frames, a transition, a review page) rather
than single frames; beyond the review, open a picture only when a decision needs it: a failed check, a doubt the
numbers do not settle. Words on screen are in `text.json`, readback and `video text`, not a reason to open a picture. Frames you draw yourself go to a `.jpg` (`frame --out f.jpg`,
`--frames ... --format jpg`, a fifth to a tenth of a PNG's bytes); a `.png` only where exact pixels matter, and then
read it with a tool rather than open it.

Read the relevant contracts once, use the bundled scene examples when their behavior matches, and validate the
selected voice, paths, fonts and clock units before a complete render. Finish writing a project before rendering it;
never mutate its scenes or audio while a check or render is reading them. Independent checks of the same immutable
artifact may overlap when the host has capacity. In a batch, allocate the available CPU budget across local heavy
commands, including commands from other agents; separate `POPOST_CPUS` limits do not reserve processors globally.
Submit remote work within its authorization, preserve its request key, and advance independent local work while
waiting. Keep source/target event coverage, caption and sound checks, and editable delivery unchanged.

For a repair, run `preflight` once on each changed project state: it already includes project, layout, scene,
measured-speech and strict-replication pre-render checks. Do not repeat those component checks on the same unchanged state unless
locating a reported problem. Batch the requested preview frames and inspect the existing review sheets together
where their resolution permits; retain every required event and audio finding. Read command help once when a form
is unknown rather than guessing subcommands. `sheet --files a.jpg b.jpg` takes separate paths, not one comma-joined
path. A quote's exit code 3 is expected confirmation flow, not a generation failure; carry existing authorization
forward and distinguish quotes, cache hits, genuine failures and diagnosis time in the production record.

## The steps

| Step | Page | What it does |
|---|---|---|
| 0 | [What the machine has](video-step-0-machine.md) | the local tools, the speaker and the models at hand (`video doctor`); what a missing one costs |
| 1 | [Read the reference](video-step-1-read.md) | `describe` the reference, open every picture of `ref/`, confirm the speech kinds, check the reading (`elements check`), agree the cost |
| 2 | [Keep its structure](video-step-2-structure.md) | `template save` and `template show`: the canvas, the shots, the beats and the caption limits |
| 3 | [Collect the new content](video-step-3-content.md) | collect the user's sources (pages, captures, pictures, footage, generated clips) into `project/assets/` |
| 4 | [Write the lines and the fill](video-step-4-lines.md) | the brief, the lines within the voice's budgets (`plan template --dry`), `fill.json`, `template check` |
| 5 | [Write the scenes](video-step-5-scenes.md) | one HTML scene per designed shot, with the reference's layout and motion; `scene check` |
| 6 | [Build with the voice, and check](video-step-6-voice.md) | `template fill --speak`: the narration in takes, the picture following it; sound effects, `preflight`, the checks |
| 7 | [Render, compare, deliver](video-step-7-deliver.md) | render, `compare` with the reference, look at every shot, fix and review, deliver the editable Studio; a check that still fails stops delivery until the user agrees |

## Pages

Every page about video, what it holds and when to open it. Open a page when its row says so, and only the part the
step needs; a catalogue is searched with its command, not read whole.

| Page | Holds | Open it |
|---|---|---|
| [video-continuity.md](video-continuity.md) | action and camera handoffs, selected source frames, sound continuity and independent cut review | before generating multiple clips of a shared scene and at final review |
| [video-replication.md](video-replication.md) | the strict replication contract: the event inventory, the target map, the audio and pair checks, the review bound to the artifact | every new replication of a reference, from step 1; again at review (step 7) |
| [video-elements.md](video-elements.md) | what a model reads in each shot (`elements.json`): roles, marks, and how each value is known | step 1, when writing or checking `ref/elements.json` |
| [video-templates.md](video-templates.md) | templates and fills: the slots and their limits, the forms of a fill, speaking a fill | steps 2, 4 and 6, when a fill is refused or a form is unclear |
| [video-scenes.md](video-scenes.md) | the scene contract: the clock, timelines, the voice's times, example scenes, slots, screens, the checks | step 5, before writing the first scene |
| [video-overlays.md](video-overlays.md) | drawing over footage: an overlay that follows what a clip shows, by its source frame | step 5, when something drawn must stay on a thing in a clip |
| [video-motion.md](video-motion.md) | the motion rulebook: eases by role, each effect as a function of time, sound cues | step 5, for a shot that moves throughout and for motion graphics |
| [video-effects.md](video-effects.md) | the catalogue of every example scene (generated) | never whole: `popost video scene example --search "<words>"` finds an entry; open it only to browse one class |
| [video-sound.md](video-sound.md) | the voice-over, the music, the clips' own sound and the effects: the rules | when planning the sound (steps 1, 3 and 4) and when a sound check fails |
| [video-sfx.md](video-sfx.md) | the catalogue of sound effects, and effects in a project | step 6 (`sfx place`), and to add an effect by hand |
| [video-product.md](video-product.md) | the user's product: the product sheet, the block every product request carries, real-picture shots, the product check | whenever the user supplies a product, before any generation (steps 1, 3) and at review (step 7) |
| [video-performers.md](video-performers.md) | people and shared voices: identity by role, recurring people, look and place (sittings), where a clip is shown, the voice catalogue | when a shot shows a person or when the voice is chosen (steps 3 and 4) |
| [video-native-observation.md](video-native-observation.md) | what generated clips actually say: transcribing them and importing what was heard | after generating clips that speak, in a strict replication |
| [video-project.md](video-project.md) | the project file `video.json` and what a hand edit may add | before editing `video.json` by hand (after step 6) |
| [video-tools.md](video-tools.md) | the tools, their environment variables, and common failures with their fixes | when a command fails or a tool is missing ("Common failures") |
| [video-editing.md](video-editing.md) | the editable Studio (`preview --edit`) and what it edits | at delivery (step 7) and for a request to edit a video |
| [video-draft-export.md](video-draft-export.md) | export to a Jianying Pro or CapCut draft | when the user wants a draft for a desktop editor |
