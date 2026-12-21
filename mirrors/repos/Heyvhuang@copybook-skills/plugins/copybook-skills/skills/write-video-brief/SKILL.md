---
user-invocable: false
name: write-video-brief
description: "Use when asked to plan a launch film, product video, promo, explainer or demo before it is built, to write its script, storyboard or shot list, or to copy the structure of a video that already worked. Gives the one message, three storylines to pick from, a beat sheet with seconds against a proven reference, every on-screen line with its hold time, and a SPEC.md the build and the review both check against. Not for building or rendering the film (build-hyperframes-video)."
license: Apache-2.0 (see LICENSE and CHANGES.md)
---

# Write the brief and the beats

Most weak films are good motion around no story. Decide the story, the reference and the numbers in words first; build nothing until a storyline is picked. A script, storyboard or reference film the user gave wins over every default here.

## 1. Gather the real material

Ask once, in one message, for what you cannot find yourself: where the film plays (a page, a post, a talk) and its rough length, the real screens or a way to reach them, the logo files, colours and fonts, and one or two films they like. Read the product's README, site or pull request for the facts. Everything that claims to be the product is the product: real labels, real numbers, the real logo file. A screen you cannot get is a labelled placeholder, never a drawn guess.

## 2. The one thing

Write four lines in `SPEC.md`:

- **What it is**: "You can now …" for a launch; the one idea for an explainer; what changed and why for a release.
- **What the viewer remembers**, in their words, not the slogan.
- **One viewer doing one real task**, from the need to the result. One real piece of data (a prompt, a file, a number) travels through the whole film.
- **Facts apart from choices**: every claim on screen traces to the source. "40 min to 2 min" never becomes "20× faster"; an example number is marked as an example.

## 3. Copy a proven hit

Original concepts are usually rejected on first sight; a film that copies the structure of one that already worked usually passes.

1. List 5 to 8 candidates in `hits/README.md`: title, maker, evidence it worked (public views, likes, a pinned showcase), length, why it fits. No evidence, not a candidate. Same medium as yours: a product UI film copies a product UI film; 15 to 35 s.
2. Pick one and say why. Download it only to study; never ship its footage, fonts or music.
3. Tile it, one frame a second: `ffmpeg -i ref.mp4 -vf "fps=1,scale=400:-2,tile=5x8" -frames:v 1 ref-sheet.png`. Find its cuts: `ffmpeg -i ref.mp4 -vf "select='gt(scene,0.25)',showinfo" -f null - 2>&1 | grep -o 'pts_time:[0-9.]*'`.
4. Write at the top of `BEATS.md` how close you copy: principles only (rhythm and moves), structure (the default: layout, shot order, camera moves and transitions copied, content all ours), close (positions and times measured and matched), or frame by frame (only for a film you own or have rights to).

## 4. Three storylines, then one

Sketch five ideas, each a device and a form, and keep the three that differ most; make one the bold one. Devices: a moment in someone's day, the result first, the feature as the hook, life before and after, one object travelling across apps, a number that lands. Forms: one continuous take, object-to-object chain, match cuts, split screen to one, one frame that rebuilds, cut on the beat. Each storyline gets a name, two sentences of what the viewer sees, the first two seconds exactly, its beats in one line, its look in one line. Recommend one first with a one-clause reason and save all three as `STORYLINES.md`. If someone is there to answer, stop until they pick; if they asked for no stops, build the recommendation and name the other two in one line each.

## 5. The beat sheet

`BEATS.md` is one table: `our s | reference s | what the reference does | what ours does`. Cut the reference's scenes you do not need and write which seconds you cut. Under each beat write four short columns: start (what is already on screen), action (one verb), result (what visibly changes), hand-off (what carries into the next beat). A beat with an empty column is decoration: delete it or rewrite it. Sketch the fullest frame of each key beat (the hook, the busiest proof, the end card) before deciding how anything enters. A launch of about 35 s, scaled to yours: hook 8%, tension (the old way failing on screen) 12%, reveal 8%, proof 40% as 3 to 6 verbs in the real UI, payoff 20% at 60 to 80% in, claim 8%, end card 8% with the mark and the call to action held 2 to 3 s. Frame 0 is the thumbnail: never black, never a logo alone.

## 6. Every line with its hold

- At most 6 words a title line, one line on screen at a time, no trailing periods.
- Hold = 0.5 s + 0.3 s a word; the film's last line at least 2 s; a result the viewer must take in 1.0 to 1.35 s; the end mark at least 1.2 s.
- Text meant to be read is at least 2.6% of the short side (28 px at 1080). Too many words: cut words, never shrink type.
- Read the lines alone: a stranger gets the pitch. Watch the pictures alone: they tell the same story.
- Banned words unless measured: unlock, seamless, supercharge, game-changer, revolutionize, effortless, in seconds.

## 7. SPEC.md

```text
GOAL:    what the viewer feels or does at the end, one sentence
OUTPUT:  W x H, fps, length in s and frames, plays where (page, post), sound or silent
LOOK:    ground hex, ink, one accent and where it may appear; display and body face, weight, px; the medium
MOTION:  eases by role (arrive, move, leave, camera) as named curves; springs as damping ratio; staggers in ms
SHOTS:   one line per shot: seconds, the one hero move, what the viewer reads and for how long, the hand-off
BANNED:  dark void with floating UI, glow and particles, purple gradients, glass cards, three cards in a row,
         everything fading up, titles drifting after they land, the logo docked in a corner, typing into a
         prompt box as the opener, plus anything this film must not become
QA:      the seconds to check on the render, and what each must show
```

Turn every adjective into a number: "premium" is a material with values, "clean" is a grid and an accent ration, "playful" is springs at damping 0.45 to 0.6 on position only.

## Checks before you hand it over

- `SPEC.md`, `STORYLINES.md`, `BEATS.md` and `hits/README.md` exist; every shot in SHOTS has seconds and a read window.
- Every on-screen claim has its source next to it; every number is real or marked as an example.
- A made-up product name is free where the install line would send people: `npm view <name>` (or that ecosystem's registry) answers not found.
- The ratio fits every place the film shows (a cropped tile, a card, a page, a 390 phone), and read text is at least 40 px on a 1440-wide master.
- Sum the beat sheet: it equals the planned length within 0.5 s, and every line's hold meets the rule above.
- The reference's contact sheet sits beside `BEATS.md`, so the build can compare against it.

## Pitfalls we hit

- An original concept was rejected on sight → copy the structure of a film with evidence it worked.
- A photo collage copying a motion-design film looked cheap → copy UI films with drawn UI and real product pieces.
- The story jumped between unrelated customers → one customer, one brief, carried through every beat.
- The result appeared before the user pressed Send → cause first, then effect; read the beats as a chain of "so".
- The typed words differed from the next card's title → the words typed become the next title, verbatim.
- The film was stretched to the reference's length → copy only the scenes you need, end on your mark, stay within 110% of the reference.
- The template opened before the goal, so the product read as a form to fill → follow the product's own cause and effect: goal, then the work, then the result.
- Proof nobody could count (57 lines shrunk to tiny rows) → six readable items, one of them kept on screen.
- A scene about how an agent behaves was mocked → do a real run with and without the change, keep the transcript, caption it with the model and date.
- Decoration broke the product's own design rules (a colour reserved for one button) → read the design system first; the film obeys it.
- The comparison beats and scoring changed between rounds, so no round could be judged → freeze both after round one.
- Every format in the story looked alike → give each a silhouette you can tell apart at a glance.

See [example.md](example.md) for a brief written from one ask.

Based on heygen-com/hyperframes (Apache-2.0), rewritten by Copybook.
