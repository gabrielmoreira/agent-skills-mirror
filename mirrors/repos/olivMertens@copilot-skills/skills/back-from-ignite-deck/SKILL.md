---
name: back-from-ignite-deck
description: >-
  Build a "Back from Ignite" (or Build, or any event) customer briefing deck: a single-file animated HTML
  presentation with sourced, fact-checked announcements (GA vs preview on every slide), product clips and
  screenshots harvested from public blogs, YouTube replay cards, a recorded real demo with zoom stops and
  chapters, speaker notes in a fixed format, and PDF + PowerPoint exports with clickable links and embedded
  videos. Starts with a short intake questionnaire, then adapts content to the customer, workload and topic
  while keeping the same UX/UI. Use for "back from Ignite deck", "what's new at Ignite for <customer>",
  "présentation retour d'Ignite", "deck nouveautés Ignite", "briefing client après Ignite", or /back-from-ignite-deck.
  Not for generic presentations without event research (use build-presentation) or reveal.js decks.
---

# Back from Ignite deck

A proven method and kit to produce the same experience for any customer, workload or event: research the
announcements, keep only what matters for this customer, prove every claim, show the real product, record a
real demo, and ship HTML + PDF + PPTX. **Adapt the content; never change the UX/UI** (see "Locked").

## 0 · Intake: ask first (one message, then proceed)
Ask these questions before writing anything; propose defaults so the user can answer "ok". Full list, and
what each answer changes, in [references/intake.md](references/intake.md).
1. **Customer and audience**: name (used on slides only, never in web queries), roles in the room (data team, architects, CxO), what they already run (cloud, Kubernetes flavour, data platform, AI stack), known constraints (EU data residency, regulated, cost pressure).
2. **Workload and topic**: e.g. Microsoft Foundry, Fabric, Azure infra, security, Copilot; which pillars (default: 5 questions from pilot to production: models, knowledge, agents, improve, govern).
3. **Format**: duration (default 45 min: 35 announcements + 10 demo), language of slides and of notes (default English slides, notes in the same language), event and year.
4. **Demo**: recorded on a real deployment (default), live, or none; which app/resources; budget for running resources (pause them after recording).
5. **Deliverables**: HTML (always), PDF for reading/sharing (default yes, no notes), PPTX for presenting (default yes, with notes), customer-shareable copy without notes.
6. **Assets**: official icons available? existing architecture diagram? brand line for the top bar (default "Back from <Event> <Year>").
7. **Speakers** (the "Who is presenting" slide right after the title): who presents? For **each speaker** ask:
   full name · role/title as it should appear · company (default Microsoft) · e-mail (also used for the Teams chat link;
   say if Teams should be hidden) · LinkedIn URL (optional) · **a photo file** (head and shoulders, ≥ 600 px, sent by the
   person or with their consent) · one sentence on what they cover today (for the notes). No photo → initials avatar.
   Never search the web for someone's photo and never regenerate a real face with an image model; if the photo is small
   or blurry, ask for a better one.

## Locked: same UX/UI for everyone
Do not restyle, re-theme or re-layout. Only edit `slides.html`, `sources.json`, `links.js`, `config.js` (title, minutes,
chapters), `deck.json`, `speakers.json`, media and icons. Reuse the existing components and classes (catalog in
[references/slide-patterns.md](references/slide-patterns.md)); `engine.html`, `title_art.html` and the look of `deck.css`
stay as shipped. A new component is allowed only when no pattern fits, built from the same tokens (colors, radii,
pills, `.rise` animation) and added to `deck.css` with a comment.

Experience the kit guarantees: 1600×900 stage scaled to any screen · staggered `.rise` entrances · chapter badges and
progress/timer from `config.js` segments · GA / Preview pills · zoomable screenshots and clips (click, → steps through a
gallery, Esc closes) · recorded demo that auto-pauses at each stop, grows to theater mode, chapters with icons, ← / →
between stops, → at the end leaves the demo · source footer on every slide + generated References slide · speaker notes
(N), presenter view · fullscreen with Esc kept for the zoom (Keyboard Lock) · works offline as one HTML file.

## Defaults from the reference deck (apply unless the user says otherwise)
- **Value first**: every slide answers "why should this customer care"; open with the questions the customer will ask
  (agenda as 3–5 questions), not a product list. Challenge slides that do not fit the customer's stack and say so in the
  notes (e.g. an AKS-only feature for a customer on another Kubernetes: notes only, "not a fit today").
- **Status on every claim**: GA / Preview / Limited preview pill, taken from the research log; verify on Microsoft Learn
  or the product blog when a recap and the blog disagree. Vendor benchmarks are labelled as vendor numbers.
- **Readable**: nothing below ~15 px at 1600×900; big media (demo player ≥ 1000 px wide, diagrams full width); crop
  screenshots so form fields are legible; run `fit.cjs` so each slide fills its height.
- **Icons**: official product icons only, the right one per product, shown without a background tile.
- **One idea per slide, no duplicates**: one concept slide per family, then deep dives; remove slides with no value for
  this audience rather than shrinking them; clean every later mention when a slide is removed.
- **Notes format** (every content slide): *Key message* · *Say, in three points* (numbered) · *Transition* (one line to the
  next slide) · *Details, for questions*. Add "If the room doesn't know <product> (two sentences)" where it first appears.
- **Sources**: one public URL per claim group in `sources.json`; the first shows in the footer, all on References.
- **Demo**: real deployment, fictional data, honesty points in notes; stops explained on screen; pause paid resources after.

## Workflow
Copy `kit/` into the project as `_build/` (keep `engine.html` untouched), then:
1. **Research — MANDATORY, before any slide** ([references/research-and-facts.md](references/research-and-facts.md)).
   Search with **Web IQ** (MCP server or API when configured) or, failing that, the agent's web search tool, then open
   and read every page you keep. All five source types are required:
   **Book of News** of the event · **product blogs** ("What's new in <product> at <Event>": devblogs, Azure blog, Fabric
   blog) · **technical blogs** (Microsoft Tech Community product blogs) · **Microsoft Learn** (what's new, concepts,
   how-to, limits) · **sessions and replays** (catalog, YouTube with the demo minute). Write `research/facts.md`
   (searches run, facts with status/date/URL/slide, fit for this customer). `build.py` refuses to build if the log is
   missing, lacks one of the five source types, if a URL in `sources.json` is not in the log, or if a content slide has
   no source. Privacy: product and feature names only in queries, never the customer.
2. **Storyline** ([references/storyline-and-notes.md](references/storyline-and-notes.md)): agenda questions → chapters
   (`data-seg`, `config.js` segments) → one key message per slide → transitions. Get a quick OK on the outline.
3. **Slides**: write `slides.html` from the patterns; `sources.json` per slide; `links.js` for "Go further".
4. **Media** ([references/media.md](references/media.md)): `harvest.py --list/--get <blog>` for product GIFs/screenshots,
   `harvest.py --youtube` for replay thumbnails, declare them in `media/manifest.json` (crops for forms), `python media.py`.
   Speakers: fill `speakers.json` from intake question 7, put the photos in `media/raw/`, then `python people.py` (after
   media.py); look at `shots/photo_*.jpg` and set `crop` if the framing is off. `build.py` generates the slide from `{{SPEAKERS}}`.
5. **Demo** ([references/demo-video.md](references/demo-video.md)): adapt `demo/record.cjs`, record, configure
   `demo/edit.json` stops, `python demo/edit.py`, set `deck.json` `demo.ffWindow`, optional camera keyframes.
6. **Build and fit**: `python build.py` (use `--allow-missing` while drafting) → `rm fit.css; python build.py; node fit.cjs; python build.py`.
7. **Check**: `node check.cjs` (overflow, footer overlap, notes present, gallery, demo end, page errors, screenshots in
   `shots/`). Look at every screenshot; fix, rebuild, re-check.
8. **Export** ([references/export.md](references/export.md)): `node export.cjs && python export.py` → PDF (zoom pages, demo
   stop pages, all links clickable) and PPTX (videos embedded, links, hidden zoom slides, notes).
9. **Deliver**: say what is verified and what is not; warn that the PPTX contains speaker notes (share the PDF).

Setup once: Python 3.10+ with `pillow python-pptx lxml`, ffmpeg on PATH, Node 18+ and `npm i -D playwright` in `_build`
(uses installed Chrome/Edge, else `npx playwright install chromium`). Try the kit first: `python make_sample_media.py && python media.py && python people.py && python build.py`.

## Quality gates (before saying "done")
- [ ] Intake answered (or defaults confirmed); customer constraints reflected in the storyline and notes.
- [ ] `research/facts.md` complete: Web IQ / web searches logged on the five mandatory source types (Book of News, product blogs, Tech Community technical blogs, Learn, sessions/replays); build passes without `--allow-missing`.
- [ ] Every claim has a status pill or a status in the notes, and a checked public source; no invented feature, number or date.
- [ ] `check.cjs`: 0 slides to review, no page errors, → after the demo goes to the next slide; screenshots reviewed by eye.
- [ ] Every content slide has notes in the fixed format; transitions chain slide to slide; no stale references to removed slides.
- [ ] Media readable when projected; demo stops explained; icons correct and untiled.
- [ ] Speakers slide: names, roles, mail/Teams/LinkedIn checked with the speakers; photos supplied by them, sharp and well framed; contact links clickable in PDF and PPTX.
- [ ] PDF and PPTX exported; links clickable (PDF annotations, PPTX hyperlinks); PowerPoint opens the file without repair.
- [ ] Paid demo resources paused; no customer media, speaker photos or names pushed to public places.

Lessons learned and fixes for known pitfalls: [references/lessons-learned.md](references/lessons-learned.md).
