---
name: ugc-montage
description: >-
  Edit and assemble organic 9:16 AI UGC ads by extracting competitor frames and
  pacing metrics (fonts, caption placement, emojis, cut cadence), detecting and
  trimming awkward pauses or blanks, optionally swapping voice or background
  music via VidLab (MiniMax Speech 02 / Suno), and burning clean native
  TikTok/Reels subtitles with light emojis. Use when editing AI UGC clips into
  a finished vertical ad or matching a competitor's editing rhythm.
---

# ugc-montage

Keep organic AI UGC editing simple and native: match the pacing and subtitle look of winning competitor ads, cut slow pauses and blanks cleanly, optionally layer a natural voice/music bed, and burn crisp native captions with light emojis.

## Non-Negotiable Rules

1. **Organic beats over-edited.** Skip flashy agency templates, bouncing neon boxes, and heavy zoom transitions. Native TikTok/Reels ads win with clean rounded white captions with a crisp black outline, tight speech cuts, and light, purposeful emojis.
2. **Study competitor pacing before cutting.** Run `scripts/analyze_ref.py` on 1–3 niche winners first so your caption placement, font weight, emoji density, and cut cadence match what the audience expects.
3. **Never leave awkward blanks.** Trim slow lead-ins, dead tails, and sluggish mid-clip pauses (`trim_internal_silences: true`) on the source clip's frame grid so audio and video never drift out of sync.
4. **Respect 9:16 platform safe zones.** Keep captions centered inside the middle 880px (`y ≈ 1380–1450px` on `1080x1920`), clear of TikTok/Reels right-hand buttons and bottom descriptions.
5. **Visually QA every cut before shipping.** Inspect the auto-generated `work/verify/beat*.png` keyframes and verify loudness (`~ -14 LUFS`, `<= -2 dBTP`).

---

## Workflow

Read `references/editing-guide.md` for the `edit.json` schema, safe-zone specs, and VidLab voice/music swap commands.

### Step 1: Analyze Competitor Inspiration Videos (Frames + Pacing)

Run `scripts/analyze_ref.py` on each inspiration video from your research bank:

```bash
python3 scripts/analyze_ref.py path/to/competitor-1.mp4 --out-dir ref-study/comp-1/
```

The script extracts:
- `pacing.json` + `report.md` — exact duration, resolution, fps, LUFS loudness, detected scene cuts (`cuts_per_10s`, average and median shot length), and `silencedetect` speech/pause metrics.
- `frames/` — evenly spaced + post-cut JPEG frames.

**Agent visual inspection:** Read the extracted frames and `pacing.json` to document:
1. **Caption look:** font style (rounded sans vs. classic sans), casing (sentence case vs. lowercase), text color + stroke/shadow, y-position, max words per line (usually 3–4).
2. **Emoji & sticker usage:** how often emojis or hook pills appear (typically 1 hook callout or 1–2 light inline accents, never every line).
3. **Target rhythm:** target `cuts_per_10s` and maximum pause length before cutting (`max_pause_s`, typically `0.30–0.45s`).

### Step 2: Optional Voice or Music Swap via VidLab

If the raw video clip audio already sounds natural, keep it (`montage.py` automatically trims and levels every clip to `-14 LUFS`).

If you want to replace the voice or add a subtle background song, check live audio models on VidLab first (`GET https://vidlab.ai/v1/models?kind=audio`), quote with `POST /v1/generations/quote`, and generate:
- **Voice swap:** MiniMax Speech 02 (or another operational VidLab speech model) — save as `audio/voice.mp3` and set `"voice_override": "audio/voice.mp3"` in `edit.json`.
- **Background music:** Suno (or another operational VidLab music model) — save as `audio/bgm.mp3` and set `"bgm": "audio/bgm.mp3"` in `edit.json` (`montage.py` levels it to `-22 LUFS` and sidechain-ducks it under speech).

See `references/editing-guide.md` for exact `curl` snippets.

### Step 3: Write `edit.json` & Run the Montage Engine

Create `edit.json` listing your ordered clips, spoken caption lines, silence-trimming settings, caption style, and optional audio tracks (full template in `references/editing-guide.md`).

Choose your subtitle renderer:

- **Option A — Simple & zero browser dependencies (Python 3 + `ffmpeg` only):**
  ```bash
  python3 scripts/montage.py --config edit.json --renderer ass
  ```
  Generates balanced TikTok-native `.ass` captions (white bold rounded/sans with crisp black outline) and burns them directly via `ffmpeg`.

- **Option B — Studio-grade HTML/Chrome overlay (crisp Apple/Noto full-color emojis + optional cards):**
  ```bash
  python3 scripts/montage.py --config edit.json --renderer html
  ```
  Uses `scripts/render_overlay.mjs` + `templates/captions-native.html` (or `templates/captions-cards.html` when `overlay.enabled` is true) to render transparent PNG frames with identical-frame hard-linking and composite them cleanly over the normalized 1080×1920 video.

**Key flags:**
- `--trim-silences` — force-enable internal dead-air trimming (cuts mid-clip blanks longer than `max_pause_s`, leaving a crisp breath).
- `--max-pause 0.35` — tighten pause cutoff to match fast-paced competitor cuts.
- `--no-captions` — assemble trimmed clips + mastered audio without burning subtitles.

### Step 4: Verify Output & Inspect Keyframes

`scripts/montage.py` automatically writes:
- `final/final.mp4` — 1080×1920 @ 30fps, H.264 High (`bt709`, `yuv420p`, `+faststart`), AAC 256k mastered to `-14 LUFS` / `-2 dBTP`.
- `work/timeline.json` — exact cut times and caption chunks.
- `work/verify/beat1.png` ... `beatN.png` — one keyframe per clip.

Inspect every `work/verify/beat*.png` image:
- Confirm captions sit cleanly inside the safe zone and never cover the speaker's mouth or product label.
- Confirm every cut lands cleanly without awkward mid-word chops or long silences.
- If a caption chunk wraps awkwardly, override it with `"lines": ["First line", "Second line"]` on that clip in `edit.json` and re-run.
