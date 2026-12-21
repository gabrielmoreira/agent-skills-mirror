# Explainer Video Director Playbook (`DIRECTOR.md`)

> **Core Philosophy**: Ask a generic coding agent for "a video" and it builds either a boring PowerPoint slideshow or a dark-blue SaaS dashboard of glowing rounded rectangles. Ask an **Explainer Video Director** and every idea becomes **a physical place or event**: a sunlit concrete room, a paper boat on a dark sea, a glass tank draining through twelve brass valves, or a kilometer-high monolith casting desert shadows — paired with sculptural typography and `-14 LUFS` sound design.

---

## 0. The Physical-World Art Direction Manifesto (95-Point Standard)

Before writing a single line of scene code, pass these 4 tests:

1. **Physical Consequence Over Dashboard Cards**: Require a one-sentence visual brief: *"The viewer sees **[physical object]** do **[physical action]** in **[believable environment]**, revealing **[idea]**."* Never wrap an idea inside generic dark rounded UI panels, status rails, or decorative progress bars when a physical object (`core/runtime/physical-world.js`) can embody the tension directly.
2. **The Two-Second No-Text Test**: Hide all text for 2 seconds. Does the lighting, scale, and physical action still communicate the central tension? If removing the text leaves only glowing rectangles, redesign the scene around a spatial metaphor.
3. **Light Behaves Like an Author (Break the Dark-UI Monoculture)**: Do not default every video to `#090D16` dark-blue neon. Alternate purposefully across bright museum daylight (`gallery-daylight`), high-altitude sky (`stratosphere-noon`), long afternoon shadows (`desert-monument`), sunlit architecture (`sunlit-concrete`), sunset water (`sunset-ocean`), and spotlighted architectural maquettes (`noir-maquette`) with `ACESFilmicToneMapping` and real `PCFSoftShadowMap` ground shadows.
4. **Radical Typographic Restraint (Type Budget)**: Treat type either as a **monumental sculptural mass** (`drawMonumentType`) or as a **quiet, borderless guide** (`drawPhysicalCaption`). Budget **at most 1 primary phrase/number + 1 short supporting line per beat**. Delete tiny uppercase eyebrow tags (`01 / MODULE`, `SYSTEM LIVE`) and heavy black subtitle boxes unless the style specifically depicts a terminal or broadcast feed.

---

## 1. The 5 Golden Rules of High-Retention Explainer Videos

### Rule 1 · Open With a Physical Paradox or Meta-Interrupt (0.0s – 3.5s)
Never open with a title slide saying *"Welcome to our video about X."*
Open directly on **physical scale, contradiction, or a fourth-wall break** (for example, opening on a deliberately dull white corporate slide via `drawBoringCorporateSlide` whose red curve shoots through the ceiling before `drawPaperTearOverlay` rips the paper open into a 3D world!).

### Rule 2 · Motivated Camera & Earned Holds (`stage.useCamera` / 3D Rig)
Camera motion should **reveal scale or shift the viewer's relationship to the object** (craning up a 1.3 km skyscraper through clouds, plunging below an ocean waterline, or holding rock-steady on a sunlit room as a 1° beam misses its target) — never aimless floating just to keep pixels moving.

### Rule 3 · Progressive Visual Build (Never Dump Everything at `t=0`)
Stagger elements in the exact order the narrator speaks them:
1. Establish the container or coordinate grid (`0.0s–0.3s`).
2. Animate the primary curve, route arc, or structure (`0.3s–1.6s`) using `spring()` or `Easing.easeOutQuart`.
3. Trigger the highlight/stamp/beacon on the exact punchline timestamp (`1.6s–2.4s`), paired with a frame-accurate Foley cue (`marker`, `pop`, `stamp`, `sub_drop`).
4. Hold `0.8s–1.2s` so the viewer's eye absorbs the takeaway before transitioning.

### Rule 4 · Native Dual-Aspect Staging (`16:9` & `9:16`)
Never letterbox or crop a `16:9` canvas into `9:16`. Check `stage.isPortrait`:
- **`16:9` YouTube Landscape (`1920×1080`)**: Safe zone `x: 96..1824, y: 72..988`. Use asymmetric 2-column spreads, wide timelines, and panoramic maps.
- **`9:16` Shorts / Reels / TikTok (`1080×1920`)**: Safe zone `x: 72..1008, y: 140..1700` (leaves room for platform UI chrome at top and bottom). Stack headlines above tall vertical cards and switch wide multi-bar charts to horizontal bars when helpful.

### Rule 5 · Mandatory Automated Readcheck Gate (`readcheck.mjs`)
Before delivering any video to the user:
1. Every visible label drawn via `stage.drawText` / `stage.drawChip` is automatically projected through the active 2D transformation matrix and registered in `window.__EXPLAINER_READCHECK__(t)`.
2. Run `node core/render/readcheck.mjs <target> --aspect both`.
3. Fix any out-of-frame bounds or text-on-text collision (`>32%` box overlap) before rendering the final MP4.

---

## 2. Sound Design & Pacing Map

| Visual Action | Recommended Procedural SFX (`core/audio/synth_audio.py`) | Recommended Gain |
| --- | --- | :---: |
| Card / paper entrance | `paper_flip` or `whoosh` | `0.65 – 0.80` |
| Marker / highlighter sweep | `marker` | `0.75 – 0.90` |
| Metric badge / pin pop | `pop` or `chime` | `0.60 – 0.75` |
| Big stamp / tier slam / verdict | `stamp` or `sub_drop` | `0.75 – 0.85` |
| Code typing / CLI command | `keystroke` | `0.45 – 0.60` |
| Map radar / telemetry lock | `radar_ping` or `data_tick` | `0.55 – 0.70` |
| Tension buildup before reveal | `riser` | `0.65 – 0.75` |

Pair the Foley cues with one of the 6 procedural BGM beds (`editorial_pulse`, `minimal_pad`, `cyber_grid`, `docu_drone`, `bento_warm`, `finance_drive`). `mix_master.py` automatically ducks the BGM by `-9 dB` whenever narrator speech is active and normalizes the master to **`-14 LUFS`**.
