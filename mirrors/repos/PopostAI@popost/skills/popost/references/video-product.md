# The user's product

Use these rules for every video that shows a product the user supplied: a selling video, a demonstration, an
unboxing, one clip or many. The product in the video is the product in the user's picture: the same shape,
proportions, size against the hand, printed text, colours, parts and count, in every frame of every shot. Words in a
prompt do not hold that: "the serum tube" gives another tube in every clip, and a clip that was not shown the
picture draws a product of its own. A viewer who is sold one thing and shown another has been misled.

Product first. Before any clip or picture is generated:

1. Write the product sheet from the user's pictures and words, and look at every picture for a person's face.
2. Show the user what you inferred and the picture that will be sent, with the plan and its cost, in one message.
3. Plan each shot by how the product's identity is carried in it.
4. Mark every request that shows the product; the pictures and the product block go with it by themselves.
5. After generation, check the product in every clip and in the finished video, by eye.

## 1. The product sheet

```bash
popost video product init project --picture <file the user gave> [--picture <another>] [--id flask]
```

It copies every picture into `project/assets/product/` byte for byte and writes the skeleton of
`project/production/product.json`. One product per `--id`; a video with two products runs `init` twice. Give `--lang
<code>` with the language the user writes in, and write the facts in it.

**The picture that is sent.** A user's picture is often a screenshot: someone else holding the product, a video
player's controls, other products beside it. What goes to a model is the user's picture whole, or a crop of it:

```bash
popost video product crop project --picture assets/product/flask-01.png --no-face-confirmed agent                      # sent whole
popost video product crop project --picture assets/product/flask-01.png --box 120,340,600,900 --no-face-confirmed agent   # a crop is sent
```

- Open every picture. A person's face in it: crop it out. A picture with a face is never sent to a model; when the
  product cannot be separated from the face, do not use that picture and ask the user for another.
- The crop shows the **whole** product, nothing of it cut off, with a little room around it. `--box` is
  `x,y,width,height` in pixels of the user's picture. It is a plain rectangle of their pixels: never a cut-out, a
  redraw, a retouch or a re-compressed copy. The original stays in the project with its hash (`"original"`).
- `--no-face-confirmed agent` says that you looked at the picture that is sent and saw no face. No program here can
  tell a face, so this is your statement; the sheet has an error for every picture without it, and nothing that shows
  the product is priced, uploaded or made before. When you cannot look at pictures, ask the user and record their
  answer: `--no-face-confirmed user --note "<their words>"`.
- All the pictures the user gave go with every clip, each whole or cropped; do not choose among them. The user sees
  the picture exactly as it is sent, on the input sheet, before anything is generated.

Open each picture, then fill in every fact. Each fact says where it comes from:

| `from` | Meaning | Needs |
|---|---|---|
| `user` | the user said it (their message, their product page) | `quote`: their words. These always win |
| `picture` | you read it from the product picture | nothing; it is inferred |
| `usage` | you derived it from how such a product is normally used | nothing; it is inferred |

```json
{ "version": 1, "products": [{
  "id": "flask",
  "names": ["Northwind", "flask", "bottle"],
  "pictures": [{ "file": "assets/product/flask-01.png", "sha256": "..." }],
  "constant": ["the screw cap with its steel loop stays on unless it is being opened", "the wordmark runs down the front"],
  "what":       { "value": "a Northwind 500 ml insulated steel flask", "from": "user", "quote": "my Northwind 500 ml flask" },
  "label":      { "value": "NORTHWIND 500", "from": "picture" },
  "shape":      { "value": "a straight cylinder with a short shoulder and a flat screw cap, about 3.5 times as tall as wide", "from": "picture" },
  "size":       { "value": "about 24 cm tall and 7 cm wide", "from": "picture" },
  "sizeAnchor": { "value": "a little longer than an adult hand, held in one hand with the fingers closing round it", "from": "picture" },
  "colour":     { "value": "matte dark blue body, brushed steel cap and base ring", "from": "picture" },
  "material":   { "value": "powder-coated steel, matte", "from": "picture" },
  "parts":      { "value": "the cap unscrews anticlockwise and comes off whole", "from": "picture" },
  "use":        { "value": "unscrew the cap, drink from the open neck, screw the cap back on", "from": "usage" },
  "quantity":   { "value": "1 flask", "from": "picture" }
}] }
```

- `what`: what it is, with brand and name as the user or the label gives them. `label`: the printed text exactly,
  letter for letter, in reading order (`"none"` when nothing is printed). Never complete or translate a label you
  cannot read: write what is legible and say so to the user.
- `shape`: outline and proportions (body, shoulder, neck, tip or cap, base; height to width). `size`: the real size
  with a number and a unit; the user's or the label's number, else an estimate against the hand in the picture.
  `sizeAnchor`: how large it looks against a hand, a face, a body or a common object.
- `colour`, `material`: which colour is where; matte, glossy, metallic, transparent. `parts`: each part and how it
  moves or opens (cap, lid, pump, tip, zipper, strap). Leave `material` or `parts` out when there is none.
- `use`: how it is held, opened, worn or applied, step by step. `quantity`: how many are in a shot, number first.
- `names`: the words a prompt calls it by (its name and its kind). `constant`: what must be the same in every
  frame, each line said as what is there ("the tip is a long bare cone"), not as what to avoid ("no pump"): a model
  draws what a prompt names.
- Invent nothing: no variant, flavour, size, accessory, packaging or label text the user's pictures and words do not
  show. When a fact cannot be read and the user did not say it, ask.

`popost video product check project` validates the sheet (every picture is the recorded file and was looked at, every fact filled,
nothing shared between two products) and prints each product's `block`: the text every request that shows it is sent
with. It is built from the sheet alone, so it is the same in every clip. Whether two free-text facts contradict each
other the program cannot tell: read the block once as a whole before showing it.

## 2. The user confirms what was inferred

`product check` prints `confirm`: one line with every fact that is not the user's. It is part of the one message
that shows the user the inputs and the cost (video.md, "Inputs first"): `popost video inputs show` puts the line into
the summary and the picture as it is sent on the input sheet, so the user corrects or agrees in the same answer. A
correction goes into the sheet as `"from": "user"` with their words. Then:

```bash
popost video inputs confirm project --quote "<the user's answer>"
```

It records the answer for the inputs and for these facts at once. Paid generation of anything that shows the product
waits for it. The answer is bound to what was shown: a fact, a picture or a crop changed later is asked about again.
When nobody can be asked (a batch the user commissioned to run without questions), `--unattended "<who authorised
that, in their words>"` records it, and the delivery notes list the inferred facts as unconfirmed. Never write an
answer the user did not give. (`popost video product confirm` still records the facts alone.)

## 3. Plan the shots: real picture first

| The shot | How the product is carried |
|---|---|
| packshot, close-up, label or detail shot, the product alone on a ground, a price or offer card | the user's real picture in a scene (an `"image"` item or `<img>`), moved with the scene's own motion: push-in, drift, a light sweep, a reveal. Not generated: no model redraws the label |
| the product must be seen from the exact picture and then move | a clip whose `"firstFrame"` is the user's picture, or a still composed from it (the picture on a ground or in a scene, product pixels unchanged) and listed under `"stills"` of the product with its `sha256` and how it was `made` |
| a person holds, opens, wears or applies it; it is used in a place | a generated clip with the product's pictures as references and the product block (section 4) |

- One clip per product action when a long clip would let the product drift: holding it up, opening or dispensing,
  turning it, applying it are separate requests with the same block. `materials --check` warns about a clip of 10 s
  or more that handles the product in several actions. A speaking clip that needs its lines in one piece may stay
  long; check the product at every action then.
- A clip that `"continues"` another starts from a generated frame, which the pictures cannot go with: continue only
  a clip whose product check passed, else make the part as its own clip.
- Text on the product is the hardest thing for a model to keep. A shot whose point is the label is a real-picture shot.

## 4. Requests that show the product

In a project with a product sheet every material request says `"products"`: the ids it shows, or `[]` for none.

```json
[{ "file": "assets/hold.mp4", "prompt": "a hand lifts the flask from a desk and turns it to the camera", "seconds": 5,
   "aspect": "9:16", "cast": [], "products": ["flask"] },
 { "file": "assets/street.mp4", "prompt": "a wet street at dusk", "seconds": 5, "aspect": "9:16", "cast": [], "products": [] }]
```

Write the action and the framing into `prompt` and leave the product to the sheet: do not describe it again in your
own words, and do not list its pictures in `"images"`. For each product of the request `materials` adds every picture
of it to the reference pictures (after the request's own `"images"`, whose `@image` numbers stay) and the product block
to the prompt, and keeps what was sent in `<clip>.product.json`. A clip from a frame gets the block alone.

`materials --check` (and every run) refuses, before anything is paid:

- a request without `"products"`; when its prompt says one of the product's `names`, the message says so;
- a product request whose model takes no reference pictures, or fewer than the product has: make the shot from the
  real picture (section 3), or tell the user and ask whether to use a model that takes them (`popost video generate
  --models`, `maxReferenceImages`); set `POPOST_VIDEO_MODEL` only to a model the user names. A picture is never left
  out to make a request fit;
- a product clip whose `"firstFrame"` is not one of the user's pictures or a listed still;
- a sheet with errors (a picture nobody looked at for a face is one); and, once the list is to be paid for, inputs
  or inferred facts the user has not confirmed.

Reference pictures have an order when a model takes few: the product's pictures, then the cast's identity pictures,
then the request's own `"images"`, then the shared anchor frame. The anchor is left out with a note when there is no
room. A list whose product, cast and own pictures do not fit is refused with what to remove: its own pictures first,
then fewer people with identity pictures in that clip, or two clips. The product's pictures always go, and the
anchor never speaks for the product: its sentence says the product follows its own pictures. With a product sheet,
do not pass the product's picture as `--anchor-image`.

An existing file made before the sheet, or before the sheet changed, is reported and not reused under the same
name: give the request a new file name (a new clip is an unplanned clip under the money rule).

## 5. The product check

Attaching the pictures is necessary and not enough: a model may still redraw the product. A valid list, a receipt,
a passed `replication check` or a `compare` score says nothing about it. Only looking does. For every clip that
shows a product, right after it is made, and for the finished video:

```bash
popost video product sheet project --file assets/hold.mp4            # opening, middle and end of the clip
popost video product sheet project --file final.mp4 --product flask --at 3.2,4.5,5.8,21,22.4,23.6
popost video product review project --file assets/hold.mp4 --passed --note "<what was compared>"
popost video product check project --deliver --final final.mp4      # before delivery: exit code 0
```

`sheet` writes `review/product/*.jpg`: the user's picture(s) in an orange frame on the left, frames of the file to
the right (four a sheet; `seconds` in the output says which). For the finished video give `--at` the opening, middle
and end of every shot that shows the product. Open every sheet and compare each frame with the picture on every
point of `compare`: shape and outline; proportions; size against the hand, face or body; printed text letter by
letter; colours and where each is; parts and how they move; count; how it is held and used. Look also where a clip
changes action and at each clip boundary: drift shows there first.

- All agree: `--passed`, with what you compared.
- Anything differs (another cap, a shorter body, a wrong or blurred wordmark, another colour, two where one was,
  another size in the hand): `--failed --note "<what differs, at which second>"`. A failed clip is made again within
  the agreed repair allowance, as a changed request under a new file name (one product action, a simpler move or a
  closer framing; the identical request would return the same clip; it is an unplanned clip, `--approve-unplanned`
  once covered), and after a second failure its shot is replaced by one composed from the real picture (section 3). It is
  **never delivered with a note**: `product check --deliver` refuses a project that still uses it.
- You cannot look at pictures: you cannot pass this check. Record `--unseen --note "<why>"`, tell the user in plain
  words that the product was not checked by eye, give them the sheets and ask; their answer is recorded with
  `--passed|--failed --by user --note "<their words>"`. Never present such a video as checked.

A verdict belongs to the bytes that were looked at: a clip made again, or a new render, is unchecked until its own
sheet is built and judged. The delivery notes say, for the product: how many pictures the user gave, which were
cropped, and that all went with every product clip, which shots use the real picture and which are generated, the verdict of each check,
what was regenerated or replaced, and any inferred fact the user did not confirm.
