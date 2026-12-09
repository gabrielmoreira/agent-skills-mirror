# ugc-montage

Organic AI UGC montage workflow driven by your coding agent: extract frames and pacing metrics from competitor inspiration videos, detect and trim awkward pauses or dead air, optionally swap voice or background music via VidLab (MiniMax Speech 02 / Suno), and assemble a crisp 9:16 final cut with clean native TikTok/Reels subtitles and light emojis. Works with Google Antigravity, Claude Code, Codex, Dusk Bot, Cursor, and any agent that reads `SKILL.md`.

## What's inside

- `SKILL.md` — 4-step organic UGC editing workflow (Competitor Style Study -> Edit Manifest & Optional Audio Swap -> Smart Silence Trim & Assembly -> Visual/Audio QA).
- `references/editing-guide.md` — organic UGC pacing rules, 1080×1920 safe zones, `edit.json` schema, and VidLab voice/music swap recipes (MiniMax Speech 02 & Suno).
- `scripts/analyze_ref.py` — standalone Python 3 + `ffmpeg`/`ffprobe` analyzer that extracts competitor frames, scene-cut cadence (`cuts_per_10s`), and silence/speech rhythm into `pacing.json` + `report.md`.
- `scripts/montage.py` — standalone Python 3 + `ffmpeg` montage builder with speech-onset trimming, optional internal blank removal, DP balanced caption chunking, `-14 LUFS` mastering, sidechain music ducking, built-in `.ass` subtitle burn-in, optional HTML/Chrome overlay rendering, and automatic keyframe verification.
- `scripts/render_overlay.mjs` — optional headless Chrome frame renderer for pixel-perfect native captions, full-color emojis, and optional animated cards.
- `templates/captions-native.html` & `templates/captions-cards.html` — sanitized, brand-neutral 1080×1920 transparent overlay templates.
- `LICENSE` — MIT license.

## Quick install

Ask your coding agent:

```text
Install the skill at https://github.com/machina-exm/ugc-montage
```

Or install via the Skills CLI:

```bash
npx skills@latest add machina-exm/ugc-montage
```

Or drop the `ugc-montage/` folder directly into your agent's skills directory (for example `.agents/skills/ugc-montage/` or `~/.claude/skills/ugc-montage/`).

## Standalone script usage

**1. Analyze a competitor's frames, captions, emojis, and pacing:**

```bash
python3 scripts/analyze_ref.py competitor-ad.mp4 --out-dir ref-study/
```

**2. Assemble your clips with smart blank trimming + native captions (Python 3 + `ffmpeg` only):**

```bash
python3 scripts/montage.py --config edit.json --renderer ass
```

**3. Or render Studio-grade native captions + full-color emojis via headless Chrome:**

```bash
python3 scripts/montage.py --config edit.json --renderer html
```

## Requirements

- **Core (zero extra dependencies):** Python 3.9+, `ffmpeg`, `ffprobe`
- **Optional upgrades:**
  - `mlx_whisper` (Apple Silicon) or `whisper` (word-level caption alignment; without it, `montage.py` automatically falls back to speech-envelope alignment)
  - `node` + `playwright-core` + Google Chrome/Chromium (only required for `--renderer html`)

## License

MIT — see [LICENSE](LICENSE).
