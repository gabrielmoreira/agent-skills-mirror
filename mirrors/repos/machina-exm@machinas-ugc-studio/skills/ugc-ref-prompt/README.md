# ugc-ref-prompt

Turn 1–3 inspiration images from Pinterest, Instagram, or TikTok (creator, product, or environment) into a brand-new, hyper-realistic **text-only** generation prompt for VidLab Image 1.5 (or any VidLab image model) — capturing lighting, framing, wardrobe, background cues, skin/hair realism, and candid smartphone camera feel while generating a 100% original person and scene from scratch. Works with Google Antigravity, Claude Code, Codex, Dusk Bot, Cursor, and any agent that reads `SKILL.md`.

## What's inside

- `SKILL.md` — end-to-end agent workflow for extracting visual DNA from reference pins, writing an original anti-plastic prompt (<= 2,000 chars), and generating 1–4 variations via VidLab.
- `references/prompt-craft.md` — production vision-to-prompt system prompt (with `<pin_data>` injection fencing), anti-"AI plastic" realism rules, optional lock/swap extraction JSON, golden prompt examples, and VidLab API recipes.
- `scripts/ref_to_prompt.py` — standalone Python 3 CLI (stdlib only; optional `ffmpeg` for resizing) that reads 1–8 reference images, drafts a <= 2,000-char text-only prompt via VidLab vision, and optionally quotes and generates 1–4 variations on VidLab.
- `LICENSE` — MIT license.

## Quick install

Ask your coding agent:

```text
Install the skill at https://github.com/machina-exm/ugc-ref-prompt
```

Or install via the Skills CLI:

```bash
npx skills@latest add machina-exm/ugc-ref-prompt
```

Or drop the `ugc-ref-prompt/` folder directly into your agent's skills directory (for example `.agents/skills/ugc-ref-prompt/` or `~/.claude/skills/ugc-ref-prompt/`).

## Standalone script usage

**Draft a brand-new text-only prompt from 1–3 reference pins (`VIDLAB_API_KEY`):**

```bash
export VIDLAB_API_KEY="your-key"
python3 scripts/ref_to_prompt.py pin1.jpg pin2.jpg \
  --kind creator \
  --aspect 9:16 \
  --product "ceremonial matcha starter kit" \
  --vibe "warm morning kitchen, casual, phone-shot" \
  --out prompt.txt
```

**Draft the prompt AND quote/generate 4 variations on VidLab:**

```bash
python3 scripts/ref_to_prompt.py pin1.jpg pin2.jpg \
  --kind creator \
  --aspect 9:16 \
  --vibe "bright apartment hallway, natural daylight" \
  --generate --takes 4 --out-dir outputs/
```

Add `--dry-run` with `--generate` to preview the prompt and exact VidLab quote without spending credits.

## Requirements

- Python 3.9+
- `VIDLAB_API_KEY` (when running `scripts/ref_to_prompt.py` or calling VidLab directly; not required if drafting the prompt natively inside Google Antigravity with Gemini 4 Neon vision)
- Optional: `ffmpeg` (auto-downscales very large local pins before sending to vision)

## License

MIT — see [LICENSE](LICENSE).
