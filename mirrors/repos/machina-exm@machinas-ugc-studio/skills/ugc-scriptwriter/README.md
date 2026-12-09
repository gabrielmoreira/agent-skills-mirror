# UGC Scriptwriter

An agent skill for writing high-converting, spoken-realistic AI UGC ad scripts by combining evergreen direct-response UGC craft (hooks, story spines, proof mechanics, organic CTAs, lip-sync pacing) with your own scraped niche and competitor intelligence.

Works with Google Antigravity, Claude Code, Codex, Dusk Bot, Cursor, and any AI agent that reads `SKILL.md`.

## What's inside

```text
ugc-scriptwriter/
├── SKILL.md                        # 4-step workflow: niche ingest -> angle/matrix -> 3 scripts -> anti-slop audit
├── references/
│   ├── hooks.md                    # 10 UGC hook archetypes, 3-layer 0-3s pairing formula, and /35 hook scorecard
│   ├── story-structures.md         # 8 proven 15s/30s/45s UGC arcs + 3 Hooks x 1 Body x 2 CTAs testing matrix
│   ├── ctas-and-proof.md           # Adjacent proof receipts, AI vs. real footage routing, objection preemption, soft vs. DR CTAs
│   └── spoken-ugc-rules.md         # WPS pacing table (VidLab 1.5, Vidra 3.0, Seedance 2.5, Kling), @audio splits, banned ad-slop kill list
├── README.md
└── LICENSE
```

## Quick install

Install straight from GitHub with the skills CLI:

```bash
npx skills@latest add machina-exm/ugc-scriptwriter
```

Or clone / download from [https://github.com/machina-exm/ugc-scriptwriter](https://github.com/machina-exm/ugc-scriptwriter) and drop the `ugc-scriptwriter` folder into your agent's skills directory (e.g. `.agents/skills/ugc-scriptwriter` or `~/.agents/skills/ugc-scriptwriter`).

## Example prompt

```text
Use the ugc-scriptwriter skill to write 3 distinct 30-second UGC ad scripts for
our ceremonial-grade iced matcha powder ($34, dissolves cleanly in cold water
in 10 seconds with zero clumping, 30 servings per tin).

Target buyer: remote workers & iced-latte drinkers tired of $6 coffee shop runs
and afternoon caffeine crashes (Problem-Aware / Solution-Aware).
Asset job: Commercial (paid TikTok + IG Reels).
Target pipeline: VidLab 1.5 (3 x 10s clips with Clip 1 @audio lock) AND a
Vidra 3.0 30s one-shot option.

Here are the scraped TikTok transcripts, comments, and ugcformats.com teardowns
from our niche:
[paste Apify scrape / teardown cards / customer reviews here]

Give me 3 structurally distinct scripts, a 3 Hooks x 1 Body x 2 CTAs modular
testing matrix for the lead concept, and run the full spoken-realism audit.
```

## How it fits the AI UGC stack

1. **Scrape winners first:** Pull niche TikTok, Instagram Reels, and competitor teardowns with Apify or `ugcformats.com`.
2. **Script with `ugc-scriptwriter`:** Fuse your scraped niche vocabulary and objections with proven hooks, story arcs, and word-count-calibrated beat sheets.
3. **Generate & polish:** Send locked scripts straight into `VidLab 1.5` (10s clips with `@audio` voice lock), `Vidra 3.0` (30s 4K one-shots), or `MiniMax Speech 02` + `Suno` for voice and music polish.

## License

MIT
