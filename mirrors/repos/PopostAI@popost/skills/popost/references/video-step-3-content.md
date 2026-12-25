# Step 3. Collect the new content

Step 3 of [making a video](video.md), whose rules for every step hold here; before it: [step 2, Keep its structure](video-step-2-structure.md); after it: [step 4, Write the lines and the fill](video-step-4-lines.md).

**First, how each mixed shot is made: you decide.** A shot that puts something photographed or rendered (a hand, a product
that turns) on a designed page is a generated clip under drawn lettering (`clip`), or, when that thing pulls, rolls or
turns the lettering, one clip made after the reference's own span (`follow`). Never draw a hand or a real thing in code
because it is free: that is the user's choice alone. After `template save`:

```bash
popost video routes show project --template template        # the shots to decide, with the method that suits each and why
popost video routes confirm project --template template --judged "<why, in one line>" [--shot 3=follow]
```

No question to the user is needed for it; name the methods in the plan you show with the price of the clips. What the user
said about it goes in with `--quote "<their words>"` and wins. `template fill` stops (exit code 3) until each such shot is
decided, and refuses a drawing where a clip was decided. How the clip and the lettering come together on one page:
[video-motion.md](video-motion.md), "A living thing on a designed page". When it prints no shot, there is nothing to decide.

The user's topic decides what the video shows. A product the user supplied comes first: its sheet is written and its
inferred facts confirmed before any clip or picture is generated, and every shot is planned by how the product is
carried in it ([video-product.md](video-product.md): the real picture in a scene for packshots, close-ups and label
shots; generated clips only where it is held or used). Before designing any scene, collect every source the request names (a
page, a README, a file), each with:

```bash
popost video source https://example.com/ --out project/source
```

It fetches that one page (no link is followed), saves its text into `project/source/` and downloads the pictures it
references into `project/source/pictures/`, the logo first, badges and tracking pixels left out. It prints an
inventory: each picture with its `file`, what the source `says` of it (its alt text), the `heading` it stands under and
its pixel size; `colours` (those of an SVG logo, a page's theme colour; `neutral` marks white, black and grays);
`site` (links to what is most likely the product's own site: candidates for `capture`) and `skipped`. Read the saved
text and open the pictures you plan to use. Then:

- Anything that shows the product or its interface is a real picture of the sources or a capture of its own pages (a
  `picture` shot, an `"image"` item, an `<img>` in a scene: `../source/pictures/...` from the scene file). Never draw
  an imitation of a product's interface in HTML. An abstract diagram (steps, a flow, a number) is fine, and must look
  abstract. The logo is the collected file, never redrawn; brand colours come from `colours`.
- Pictures from third parties are not used, and facts come from first-party sources only: the request, the product's
  own pages and repository. `video check` and `scene check` warn when the sources gave pictures and nothing in the
  project shows one.

Use only what the sources say. When a source exists in several languages (a page with a language switch, a README in two languages),
collect the one in the language of the video, so that what is shown and what is said match. Copy the user's pictures and clips into `project/assets/` (`mkdir -p project/assets project/scenes`).

Every shot keeps its layout kind (TEMPLATE.md, `layout`): a full-frame recording stays a full-frame recording, a window
on a designed ground stays one, a person to camera stays one. When the new subject has no material of the same kind
for a shot, find its closest real material for that layout (another page, another recording, another photo), never
another layout: `template check` and `video check` warn when a shot read as full-frame footage is built as a designed
scene with small pictures, and the other way round; they also warn when the main picture of a shot (the reading's box) is rebuilt with no picture at all, or much smaller, larger or elsewhere (a full-frame recording drawn as a slide, a large window as a small one).

A web page becomes one of two things. (a) A directed recording (footage), when the page must be seen working:
scrolling, a click, typing. As in the reference, it shows one part of the page large enough to read, a box drawn
round what the voice names, a pointer that moves to it and clicks; a whole page scrolling by is too small to read.
(b) A still in a scene, when the shot is a designed picture with the page inside it (a framed window on a ground, a
zoom onto one number with a box drawn round it, screens side by side): do 1 to 3 below, then
`popost video capture <url> --size 1280x720 --hide '...' --still project/assets/page-01.png` (`--at <selector>` places
the window, `--full-page` takes all of the page) and write the scene with the screen helper, its steps addressed by
the `box` of each element from `--outline` (`<skill>/references/video-scenes.md`, "A screen inside a scene"). For
(a), make one recording per footage shot (one for shots that show the same place):

1. From the reference shot (its frames, its entry in `ref/elements.json`) decide what the shot shows: which part of the page, how
   large, what is pointed at or clicked. Draft the line the voice says there (step 4 uses it). Note both under the shot.
2. Outline the page at the canvas size (step 2): `popost video capture https://example.com/pricing --size 1280x720 --outline`.
   It prints `text.medianPx` (how tall the text is in the video), `sections` (headings, `y` px from the top),
   `targets` (buttons, fields, cards, code, pictures, large numbers, links) and `overlays` (what is fixed over the
   window), each with a `selector`. If `medianPx` is under 2% of the height (14 at 720), add `--zoom 1.5` to
   every `capture` of this page and outline again.
3. Hide every overlay except the one of kind `header` (cookie banners, language pop-ups, chat buttons) with
   `--hide 'div.cookie-banner,div.lang-switch'`, their selectors as `--outline` printed them.
4. Write the plan, `capture-01.json`: scroll to the section, zoom to the element the line is about, highlight what
   the line names, point and click when the reference does, hold. A shot whose reading says its page scrolls, zooms, changes page or has a pointer that moves needs this directed recording (or the screen helper's steps in a scene), never a still with a slow drift: the checks warn. Copy each selector from `--outline` exactly. 30
   frames are a second; make the plan 1.5 times as long as the shot, so that a longer voice does not run out of
   footage. All steps: `<skill>/references/video-tools.md`, "Capture plans". This one lasts 9.5 s:

   ```json
   [{ "hold": 15 }, { "scroll": { "to": "#pricing", "frames": 40 } },
    { "zoom": { "to": "div.plan-pro", "frames": 25, "fill": 0.7 } }, { "highlight": { "to": "div.plan-pro .price", "frames": 12 } },
    { "hold": 45 }, { "point": { "to": "button.buy-pro", "frames": 18 } }, { "click": "button.buy-pro" }, { "hold": 120 }]
   ```

5. Record: `popost video capture https://example.com/pricing --size 1280x720 --hide 'div.cookie-banner' --caption-band <y of slots.captions.box> --plan capture-01.json --out project/assets/page-01.mp4`.
   `--caption-band` is the top of the caption band, which covers the lowest part of the picture: the second number of
   `slots.captions.box` from `template show` (step 2), such as 0.82. A zoom then ends with its element above the band,
   and a note says when it cannot or when a highlight lies under the band. Leave it out only for a video without
   captions (`template show` has no `slots.captions`). Each of its `notes` says what was wrong and what to do (hide
   an element that still covers the window, zoom to a smaller element, scroll first). Correct the plan or the options
   and record again. Frame the page so that what the line names sits above the band, and large text of the page does
   not lie under the captions.
6. Look at two frames of it, when the zoom has ended and near the end (seconds; this plan has zoomed by 2.7 s):
   `popost video look project/assets/page-01.mp4 --at 3,8 --out look/page-01`, then open `look/page-01/at-01.jpg`
   and `at-02.jpg`. Use the recording only when the text the line is about is readable, the element is large near
   the middle and nothing covers it. Otherwise zoom closer or hide what covers it, and record again.

A shot of filmed material that no file of the user's shows can be generated when `generate` is set (step 0): write
the requests, show the user what will be sent (`popost video inputs voice project --speaker narrator --voice <voice> --fill fill.json` when the video has a voice; `--speaker host --voice speaker:host` when its narration takes the voice of the clips' host, video-sound.md, "One voice for clips and narration"; then `popost video inputs show project --requests requests.json --template template --lang <code>`; ONE message with the cost, the sheet and the summary; `popost video inputs confirm project --quote "<their words>"`; video.md, "Inputs first") and run `popost video materials requests.json --out project --template template --confirm --max-credits <left> --no-wait`
(`video-tools.md`, "Generated clips": the request, the price, what it prints). The clips are made on popost.ai while
you build the rest; run the same command again to pick them up before they are placed (nothing is paid twice). A shot in which a person says an
on-camera beat is a clip with `"speech"`: the lines, who says each, their language and the beat each re-makes; the
program takes the times from the beats and writes the dialogue into the prompt (`video-performers.md`). `materials`
refuses a list that leaves an on-camera beat to no clip. Every clip is asked for by the role of its sound, never with
music: a clip with lines for its speaker's voice, any other for the sound of its place, or silent under a narrator
(`"sound"`: `speech`, `exhibit`, `ambience`, `silent`; `video-sound.md`); `--template` gives the inference what the
reading says. After speaking clips are made, and before the fill, `popost video speech-check project` checks that each
said its lines and measures when (priced first; it tries a dropped connection again by itself, and when it still
fails, run it again: it hears only the clips left). Never skip it: the captions and the cuts follow the measured
times, and `render` waits for them (video-sound.md, "Did the clip say its lines").
The first such run of the project makes
its clips the agreed clips; any other paid clip later is "unplanned" (the money rules above). Two rules about motion:

- Group the calls by the continuity of the scene, not by shot: consecutive short shots of one look are one request
  that lists them with their lengths and "hard cuts" and asks for one continuous soundtrack, because a call's sound
  is continuous only inside it. `popost video shots` then finds the cuts and writes the fill entries and the `"beds"`
  entry that keeps the sound in one piece (`video-tools.md`, "How many calls": the rules, and what it costs).
- The words about speed in a prompt follow the shot's measured `Motion amount` and its frames, not habit. Write the
  action and its pace as the shot has them ("walks briskly", "quick hand movements"), and write "slowly" or "gently"
  only for a shot that measures low. As a rough guide: clips generated from prompts that said "slowly" measured 2 to
  4, handheld footage of people 5 to 10, fast or sped-up footage above 12. `materials` prints each clip's
  `motionAmount`: hold it against the shot's before you use the clip.
- A clip is never slowed down to fill a shot (the checks warn about a `"speed"` under 0.9): ask for a clip as long as
  the shot needs (`footage.seconds` in `template show`), make a second clip, or start earlier. For a clip that
  speaks, the reference's seconds are an estimate to ask with, not a length to hit: order the seconds the lines need
  (`materials --check` lists them as `speechBudget`; a clip ordered longer is refused, because the model fills the
  spare seconds with pauses: `video-tools.md`, "Lines a person says"), and once the clip is accepted its shot lasts as long as it speaks (`"follow"`, fill writes it;
  `video-templates.md`). Never trim a speaking clip to the reference's frames. A clip that moves less
  than its shot may be sped up with a `"speed"` above 1 when it is long enough.
- The user's product is not carried by the anchor or by words: in a project with a product sheet every request says
  `"products": ["<id>"]` (or `[]`), and `materials` sends each product request with all the user's pictures of it and
  the same product block, or refuses the list (`video-product.md`). One request per product action; look at each
  product clip beside the user's picture as soon as it is made (`popost video product sheet`, then `product review`).
- A person keeps their face through the cast's identity image, which `materials` sends with every clip of the role.
  Their look and their place are yours to declare: before writing the requests, ask of the clips each person is in
  whether they would have been filmed in one sitting, and give those clips one `"sitting"` with what they share and
  the picture that carries it, best a look picture you made and looked at (`video-performers.md`, "Look and place:
  one sitting"). `materials` refuses a person in several clips when no clip declares a sitting or says why there is
  none, makes the first clip of each sitting first and holds the rest one run so you look at it.
- Clips with neither a cast nor a sitting keep what they share through one anchor picture, which `materials` takes
  care of by itself.
  When the request names a character of the user's popost.ai library, pass it with `--character <id>`; when it gives
  a photo of the person, with `--anchor-image <file>` (the product's picture goes through the product sheet, not
  here). A clip that shares nothing with the others says `"anchor": false` (`video-tools.md`).
- Each clip is composed for the windows it is shown in: name the focus of the shot, look up every window the
  template shows the clip in, and write into the prompt that the focus stays inside what all of them keep
  (`video-performers.md`, "Where a clip is shown").
- A shot longer than the longest clip the model makes: `template save --max-shot <seconds>` cuts it into parts, and
  the clip of each later part says `"continues"` with the file of the part before it, so it starts from that clip's
  last frame. Reference pictures stay the default; frames are for that and for a clip
  that must begin on an exact picture (`video-tools.md`, "Reference pictures or frames").
- Mark the reference's natural shot changes and the boundaries added for the generator's duration limit. At each
  added boundary, lock the same location and lighting, camera axis, product variant, actor pose, hand/prop position
  and direction of movement. Give the shots a common location reference when using separate reference-conditioned
  calls. Start from the accepted previous tail only with verified exact-frame support and after reviewing that tail
  for the real product, cast and action. Otherwise move the split to a motivated cut, such as the start of a detail
  shot, and keep the same ambient bed and the speaker's continuous line where appropriate. Plan dialogue around
  phrase breaks and check each generated clip's actual words before cutting. Keep the approved takes and repair the
  affected clip or edit point.

Then write `project/materials.json`, one entry per file, saying what it shows:
`{ "assets/page-01.mp4": "the pricing page: zooms to the Pro plan, boxes its price, the pointer clicks Buy" }`.

Done when: every footage or picture shot you plan has its file in `project/assets/`, listed in `materials.json`,
you have looked at two frames of every recording, every generated file that shows the user's product has a
passed product check (`popost video product check project` lists them under `review`), and every sitting has a
verdict on its sheet (`popost video sitting check project`).
