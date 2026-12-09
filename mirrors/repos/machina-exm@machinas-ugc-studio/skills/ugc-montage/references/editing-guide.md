# Organic UGC Editing Guide & `edit.json` Reference

## 1. Organic UGC Pacing Benchmarks

| Element | Organic Winner Sweet Spot | Avoid |
|---|---|---|
| **Subtitle style** | White bold rounded/sans, crisp black outline (`9px` at 1080p), sentence case, 3–4 words max per chunk | Word-by-word karaoke neon flashes, giant colored pill boxes on every word |
| **Caption Y-position** | `y = 1380–1450px` on `1080x1920` (centered inside 880px width, 90px side margins) | Lower than `1560px` (collides with TikTok/Reels caption & handle UI) |
| **Emojis** | Light accents: 0–1 on the opening hook or key payoff beat (use `--renderer html` for crisp full-color emojis) | Cluttering every subtitle line with 2–3 emojis |
| **Pause trimming** | Trim dead lead-in (`0.12s` pad), dead tail (`0.22s` pad), and internal blanks `> 0.35–0.45s` down to a `0.12s` breath | Leaving 0.8s+ AI generation stalls or chopping syllables mid-word |
| **Audio mix** | Voice normalized to `-14 LUFS`, optional music bed at `-22 LUFS` with sidechain ducking, final limiter `-2 dBTP` | Unbalanced clip volumes or music competing with speech |

---

## 2. Complete `edit.json` Schema

```json
{
  "output": "final/final.mp4",
  "work_dir": "work",
  "width": 1080,
  "height": 1920,
  "fps": 30,
  "trim_internal_silences": true,
  "max_pause_s": 0.40,
  "keep_breath_s": 0.12,
  "silence_db": -38.0,
  "audio": {
    "voice_override": null,
    "bgm": "audio/bgm.mp3",
    "voice_lufs": -14.0,
    "bgm_lufs": -22.0,
    "duck": true,
    "final_lufs": -14.0,
    "final_tp": -2.0
  },
  "captions": {
    "enabled": true,
    "preset": "tiktok-native",
    "max_words": 4,
    "max_chars": 24,
    "font_px": 62,
    "y_px": 1410,
    "font_name": "SF Pro Rounded"
  },
  "overlay": {
    "enabled": false,
    "template": null,
    "events": [
      {
        "kind": "hook",
        "start_s": 0.0,
        "end_s": 2.6,
        "slots": {
          "line1": "Stop overpaying for café matcha ✨",
          "line2": "90-second home version"
        }
      }
    ]
  },
  "clips": [
    {
      "id": "clip-01",
      "file": "clips/01-hook.mp4",
      "script": "Stop paying eight dollars for iced matcha when this takes ninety seconds.",
      "emoji": "🍵",
      "in_s": null,
      "out_s": null,
      "lines": null
    },
    {
      "id": "clip-02",
      "file": "clips/02-demo.mp4",
      "script": "One scoop, warm water, quick whisk, pour over ice.",
      "in_s": null,
      "out_s": null
    },
    {
      "id": "clip-03",
      "file": "clips/03-cta.mp4",
      "script": "Starter kit is linked right below.",
      "emoji": "👇"
    }
  ]
}
```

### Field Notes

- **`in_s` / `out_s`**: Leave `null` for automatic speech-onset and tail trimming via 20ms RMS envelope (`-38 dBFS` gate). Set explicit numbers in seconds to override manually.
- **`lines`**: Optional list of strings (`["One scoop, warm water", "quick whisk, pour over ice"]`) to hand-set exact caption chunks for a clip instead of automatic DP chunking.
- **`emoji`**: Optional single emoji appended cleanly to the first caption chunk of that clip.
- **`overlay.enabled`**: When `true` with `--renderer html`, uses `templates/captions-cards.html` (or your custom HTML file in `overlay.template`) to render animated cards (`hook`, `compare`, `stat`, `receipt`, `cta`) synchronized to `start_s`/`end_s` (or word anchors).

---

## 3. VidLab Voice & Music Swap Recipes

Always check live audio models and quote before running paid calls:

```bash
# 1. List operational audio models (speech + music)
curl -s "https://vidlab.ai/v1/models?kind=audio"
```

### Voice-Over Swap (e.g. MiniMax Speech 02)

```bash
# Inspect exact params for the speech model first
curl -s "https://vidlab.ai/v1/models/<minimax-speech-model-id>"

# Quote first (free)
curl -s -X POST https://vidlab.ai/v1/generations/quote \
  -H "Authorization: Bearer $VIDLAB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "<minimax-speech-model-id>",
    "input": {
      "text": "Your full cleaned UGC script goes here.",
      "voice": "<voice-id-from-model-params>"
    }
  }'

# Generate and download to audio/voice.mp3
curl -s -X POST https://vidlab.ai/v1/generations \
  -H "Authorization: Bearer $VIDLAB_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "model": "<minimax-speech-model-id>",
    "input": {
      "text": "Your full cleaned UGC script goes here.",
      "voice": "<voice-id-from-model-params>"
    },
    "max_cost_usd": 0.15
  }'
```

### Background Music Bed (e.g. Suno)

```bash
# Inspect exact params for Suno / music model
curl -s "https://vidlab.ai/v1/models?kind=audio&search=suno"

# Quote and generate a soft instrumental UGC bed (no vocals competing with speech)
curl -s -X POST https://vidlab.ai/v1/generations \
  -H "Authorization: Bearer $VIDLAB_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "model": "<suno-model-id>",
    "input": {
      "prompt": "Warm lo-fi acoustic morning coffee beat, light percussive groove, instrumental only, no vocals, upbeat organic TikTok background music"
    },
    "max_cost_usd": 0.15
  }'
```

Download the completed file via `GET /v1/generations/<id>/content`, point `audio.bgm` (or `audio.voice_override`) in `edit.json` to the downloaded file, and run `scripts/montage.py`.
