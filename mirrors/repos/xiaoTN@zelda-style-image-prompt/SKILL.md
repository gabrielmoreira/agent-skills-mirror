---
name: zelda-style-image-prompt
description: Use when the user asks to generate authentic Nintendo Switch Breath of the Wild (BOTW) or Tears of the Kingdom (TOTK) live gameplay screenshots or image prompts. Uses a two-stage pipeline by default: (1) generate a clean, UI-free Zelda 3D gameplay scene image via a concise prompt, then (2) composite pixel-accurate BOTW/TOTK HUD overlays (hearts, stamina wheel, quick selector, Divine Beasts, minimap, weather/temp/sound, authentic Switch location/shrine/quest titles, button prompts, dialogue) via the bundled code compositor `scripts/compose_hud.mjs` with Figma BOTW UI Kit SVGs and multi-language game fonts.
---

# Zelda-Style Image Prompt & Code HUD Compositor

Use this skill to produce authentic Zelda live gameplay screenshots with **zero UI breakage**:

1. **Stage 1 — Clean Scene Generation (No AI-drawn UI)**: Write a concise, stable prompt that renders only the 3D in-game world, characters, and Zelda elements with **no HUD, no text, and no UI**.
2. **Stage 2 — Code HUD Compositing (`scripts/compose_hud.mjs`)**: Overlay pixel-accurate BOTW/TOTK HUD elements in code using the bundled Figma BOTW UI Kit SVGs (`assets/figma/`, `assets/svg/`) and multi-language game fonts (`assets/fonts/`).

## Bundled Files

- `references/zelda-visual-style.md` — Complete visual specification, character/NPC rules, in-game element pool, and HUD composition rules. Read before writing prompts.
- `scripts/compose_hud.mjs` — Zero-npm-dependency Node.js HUD compositor (renders HTML+SVG+multi-language game fonts at exact source image dimensions via local Headless Chrome/Chromium/Edge).
- `assets/figma/` (43 Switch-verified HUD SVGs: hearts, stamina, temperature, sound meter, weather, sensor, horse spurs, minimap markers, buttons) & `assets/svg/` (38 Switch-verified SVGs: TOTK Zonai arm abilities + Apple quick-selector, 11 standalone BOTW/TOTK buff status icons `buff-*.svg`, BOTW Sheikah runes, Divine Beasts, quick selector, faceted green rupee, quest crest, shrine title ornament, BOTW/TOTK boss subtitle ornaments, and 3-segment ZL lock-on arrow) — 81 SVGs total, all aspect-ratio-locked (`preserveAspectRatio="xMidYMid meet"`).
- `assets/fonts/` (6 bundled fonts) — `HyliaSerif.ttf` (EN titles), `Calamity-Regular.otf` / `Calamity-Bold.otf` (HUD numbers, clock, coordinates, buttons, dialogue), `YouSheBiaoTiHei-Regular.ttf` (ZH-CN slanted ZongYi-style titles), `DelaGothicOne-Regular.ttf` (JA / ZH-TW slanted RaglanPunch+LogoG-style titles), `BlackHanSans-Regular.ttf` (KO slanted display titles). See `ATTRIBUTION.md`.
- `references/character-references.md` & `references/characters/` — Indexed local character turnaround references (43 main sheets covering protagonists, Champions, Sages, NPCs, and enemies) with manifest (`references/character-reference-manifest.json`).

## Character Reference Images

When visible Zelda characters appear in the scene, also read `references/character-references.md` and select matching reference sheet(s) from `references/characters/` by character, game era, and outfit:

- Use only task-matching images from `references/characters/` listed in the index. After the game-version/character line, you may note `Character reference: references/characters/<filename> (identity and outfit reference only)` without copying white studio backgrounds, turnaround sheet layouts, or text labels.
- Paths are relative to the skill root; when actually generating an image, read and pass the reference image file directly (writing the path in text alone does not load it).
- There is currently no verified exact TOTK default Link full-body reference—never substitute a mismatched era sheet. Keep using the version anchor for normal prompts, and explicitly state the gap if the user asks for strict reference-driven generation.

---

## Stage 1: Clean Gameplay Scene Prompt Template (Default)

Use this template whenever generating an image that will receive code-composited HUD. Keep the exact line order (~8–10 lines) and replace bracketed placeholders:

```text
Authentic Zelda live gameplay screenshot recreation, clean UI-free gameplay frame
Art style: Nintendo Switch Breath of the Wild / Tears of the Kingdom 3D in-game screenshot style; no cinematic CG, no photorealistic photography, no HDR realistic lighting, no wet realistic materials, no thick black 2D comic outlines
TOTK Tears of the Kingdom default outfits, Link + Zelda traveling together

Hyrule map region: [Location or theme, e.g., "Beijing · Forbidden City" / "Kyoto · Fushimi Inari" / "Giant Ceramic Mug Outpost"]
Scene elements: [3-5 recognizable keywords; nouns or short noun phrases only]
Gameplay moment: [One-sentence narrative describing what the character is doing using simple action verbs only]

Zelda elements: [3-7 keywords; list names only without describing appearance]
Clean frame (strict): no HUD, no UI, no text, no hearts, no minimap, no stamina wheel, no button prompts, no location banner, no subtitles, no watermarks
```

### Filling Rules

- Keep the prompt concise (8–10 lines). Do not add foreground/midground/background layering, camera focal lengths, material descriptions, or lengthy lighting descriptions.
- Do not add style strings like `cel-shading, flat cartoon color blocks, soft painterly feel, pastel hand-painted palette` to `Art style`.
- Default to `TOTK Tears of the Kingdom default outfits`. Switch to `BOTW Breath of the Wild default outfits` when the user asks for BOTW or the scene suits BOTW.
- Respect character boundaries: remove `Link +` for Zelda-only scenes; remove `Zelda` for Link-only scenes.
- `Scene elements` carries subject recognizability (short nouns or noun phrases).
- `Zelda elements` is a compact name list only (e.g., `TOTK Zonai Shrine, authentic treasure chest, Sheikah researcher, Bokoblin camp, cooking pot, distant sky island`). Never describe shape, color, material, or placement.
- All people in real-world landmarks must be translated into Hyrule NPCs—never modern tourists or real-world attire.

---

## Stage 2: Code HUD Compositing (`scripts/compose_hud.mjs`)

After generating the clean UI-free image:

1. **Inspect the generated image first** to locate Link/Zelda, the focal landmark, and open sky/ground space so HUD elements never cover faces or key subjects.
2. **Enforce Switch Mandatory vs. Conditional HUD Rules** (automatically enforced by `compose_hud.mjs` in default `hudMode: "normal"`):
   - **Mandatory on EVERY Normal HUD screenshot** (auto-filled if omitted; only hidden when `hudMode: "pro"`):
     - `hearts`: top-left health containers (`totk`: 20/row, `botw`: 15/row; supports `.25/.5/.75` quarter hearts and `bonus` yellow hearts).
     - `ability` (Top-Left Quick Selector cluster directly under hearts): **always included by default** in Normal HUD (auto-picked contextually if omitted; set `ability: false` only if intentionally hiding). In `totk`, renders Switch `[L]` + Zonai Arm ability (`ultrahand | ascend | fuse | recall | autobuild | camera`) + 4-way Apple/Shield/D-pad/Sword quick selector; in `botw`, renders the active Sheikah Rune (`magnesis | stasis | cryonis | round-bomb | round-bomb-plus | cube-bomb | camera`) + Shield/D-pad/Sword quick selector.
     - `minimap`: bottom-right topographic disc with North `N`, hero arrow & vision cone (`totk` **always** includes curved 3-axis `coords`; `botw` uses deep olive terrain with no coordinates).
     - `temperature`: thermometer badge beside minimap (`cold | regular | hot`, `unit: "C" | "F"`).
     - `sound`: sound meter wave directly below thermometer (`low | high | 0..1`).
     - `weather` + `time`: 4-slot weather forecast strip and in-game clock beside minimap bottom-left.
     - `botw` specifics: Sheikah `sensor` ring defaults on (`inactive` or `active`) unless explicitly `false`.
   - **Conditional (include ONLY when matching the actual gameplay moment)**:
     - `beasts` (BOTW Divine Beast Champion abilities — `ruta`, `medoh`, `naboris`, `rudania`): **conditional/optional** on BOTW scenes depending on progression and scene fit (never forced on every shot).
     - `stamina`: **only** when Link is actively draining or recovering stamina (climbing, gliding, sprinting, swimming, drawing a bow). Yellow `bonus` stamina automatically renders as an outer yellow ring around full green inner wheel(s). Omit for standing/walking!
     - `spurs`: **only** on horseback riding scenes (`{ current, max }`).
     - `prompt` / `actions`: floating Switch button prompt (`A:Examine`, `ZL:Target`) or context bottom bar (`climbing`, `interaction`) — only when actively interacting/climbing/in combat; automatically suppressed when `dialog` is active.
     - `dialog`: NPC `speech` or `sheikah` dialogue box when talking/receiving alerts.
     - `rupees`: top-right emerald rupee counter when opening chests, shopping, or picking up rupees.
     - `buffs` / `buff`: top-left dark translucent status pills beside the ability slot (`[{ "type": "cold-resist|heat-resist|flame-guard|shock-resist|attack-up|defense-up|speed-up|stealth-up|slip-resist|glow|gloom-resist", "label": "Cold Resistance", "timer": "01:42", "level": 1..3 }]`).
     - `battery` (TOTK Zonai Energy Cell): **only** when Link is actively powering a Zonai device/vehicle (`{ "cells": 4, "blueCells": 1, "value": 4.35, "x": 48, "y": 72 }`); renders horizontal 3-segment glowing green/cyan-blue battery cells (right-side nub, dark casing, blue overcharge left / green right, vertically centered enlarged active draining cell).
     - `boss` & `enemies`: top-center authentic flat Switch Boss Health Bar (`594px`, flat `6px` TOTK `#F25D32` / `7px` BOTW `#EB443D` with BOTW wing or TOTK Zonai subtitle ornaments: `{ "name": "Monster Forces", "subtitle": "Scourge of the Colosseum", "value": 0.64, "lang": "en" }`) and flat `78×6px` floating enemy HP bars with 3-segment white-outlined orange ZL lock-on arrow and optional BOTW Champion's Tunic italic white numeric HP (`[{ "x": 62.3, "y": 53.5, "value": 0.58, "locked": true }]`).
     - `location`: official Switch BOTW/TOTK & Figma HUD-1/HUD-3 titles (only include when entering a new area, shrine, or completing a quest—leave bottom-left clean during regular combat/dialogue/mid-trek frames!). Auto-routes font by `lang` or script (`en`: `Hylia Serif`, `zh`: slanted `YouSheBiaoTiHei`, `ja`/`zh-TW`: slanted `Dela Gothic One`, `ko`: slanted `Black Han Sans`). Supports 4 exact modes:
       - `"mode": "region"` (default): pure single-line bottom-left title with zero box, zero dashes, zero subtitle (exact match to Switch `Bosh Kala Shrine`, `Great Sky Island`, `初始空岛`, `始まりの空島`, & Figma `HUD - 1`).
       - `"mode": "shrine"`: upper-center large display title + italic subtitle flanked by Sheikah curled ornaments (`o— Subtitle —o`).
       - `"mode": "quest"`: Figma `HUD - 3` full-width translucent ivory-gold band + golden Hylian crest + `Main Quest` + dark display title + optional `status: "Complete"`.
       - `"mode": "ornament"`: Figma `node 24:800` upper-center title flanked by Hylian wing ornaments (`◄ Title ►`).
       Never add fabricated `"Discovered!"` / `"已发现！"` prefixes. Always use real-world place names—never Hyrule place names (`Hyrule`, `Gerudo`, `Kakariko`, etc.).
   - **Icon fidelity rule**: All bundled SVGs lock `preserveAspectRatio="xMidYMid meet"` and `.hud-layer img { object-fit: contain; }` so non-square icons (Stasis, Camera, Cryonis, Divine Beasts, Quest Crest) never distort.
3. **Run the compositor** from the skill directory (zero npm install required; uses Node 18+ and local Chrome/Chromium/Edge):

```bash
node <skill-dir>/scripts/compose_hud.mjs \
  --input path/to/clean-scene.jpg \
  --output path/to/final-screenshot.png \
  --json '{
    "gameVersion": "totk",
    "hearts": { "current": 11, "max": 13 },
    "location": {
      "mode": "region",
      "title": "Forbidden City",
      "position": "bottom-left",
      "lang": "en"
    },
    "prompt": { "button": "A", "label": "Examine", "x": 65.2, "y": 73 },
    "minimap": { "biome": "city", "heroRotation": -14, "cameraRotation": -14, "shrine": null, "coords": "1164 3990 0048" },
    "weather": { "current": "clear", "forecast": ["clear", "cloudy"] },
    "temperature": { "value": "regular", "unit": "C" },
    "sound": { "level": "low", "amplitude": 0.2 },
    "time": "11:20 AM"
  }'
```

Quick flags are also supported for rapid iteration (`--gameVersion totk|botw`, `--hudMode normal|pro`, `--title`, `--locMode region|shrine|quest|ornament`, `--subtitle`, `--locPos`, `--lang en|zh|zh-TW|ja|ko`, `--hearts 11/13`, `--stamina 0.65@52.5,55`, `--prompt "A:Examine@65.2,73"`, `--weather clear|cloudy|rain|storm`, `--temp regular|cold|hot`, `--sound low|high|0..1`, `--time "11:20 AM"`, `--biome city`, `--save-html preview.html`).

4. **Visually inspect the composited output** and fine-tune `x`/`y` coordinates or `location.position` if any HUD element overlaps a character or focal point.

---

## Output Modes

- **Full Image Generation Mode (default when generating images)**: Generate the clean UI-free scene using the Stage 1 template, composite the HUD via `scripts/compose_hud.mjs`, and verify the final image.
- **Prompt + HUD Spec Mode (when the user asks for prompts only without generating images)**: Return the Stage 1 clean prompt code block, followed by a compact JSON block for `scripts/compose_hud.mjs` (unless the user explicitly asks for an all-in-one prompt with AI-drawn UI, in which case use the legacy inline UI fields documented in `references/zelda-visual-style.md`).
