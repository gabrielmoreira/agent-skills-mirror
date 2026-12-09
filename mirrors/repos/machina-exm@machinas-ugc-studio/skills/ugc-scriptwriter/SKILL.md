---
name: ugc-scriptwriter
description: >-
  Write high-converting, spoken-realistic AI UGC ad scripts by combining proven
  direct-response UGC frameworks (hooks, storytelling arcs, proof mechanics,
  organic CTAs) with your own scraped niche and competitor intelligence (Apify
  TikTok/Instagram scrapes, ugcformats.com exports, or teardown cards). Outputs
  3 distinct production-ready scripts with second-by-second beat sheets, modular
  Hook x Body x CTA testing matrices, and spoken word-count calibration for
  VidLab 1.5 (10s clips with @audio voice lock), Vidra 3.0 (30s one-shots),
  Seedance 2.5, and Kling. Use whenever asked to write, adapt, or audit UGC ad
  scripts, TikTok/Reels hooks, or AI creator talking-head copy.
---

# UGC Scriptwriter

Turn raw product briefs and scraped niche research into spoken-realistic, conversion-engineered AI UGC scripts — with zero corporate infomercial slop.

This skill fuses two halves:
1. **Evergreen UGC conversion craft** (stored in `references/`): hook mechanics, story spines, proof stacking, soft vs. direct-response CTAs, and AI lip-sync pacing.
2. **Your live niche intelligence** (supplied per project): transcripts, comments, captions, and teardowns scraped from TikTok, Instagram Reels, Pinterest, `ugcformats.com`, or competitor ad libraries.

## Non-Negotiable Operating Rules

1. **Define job and awareness before writing a single word.** Separate *reach clips* (optimized for watch time and shares) from *commercial clips* (built to drive clicks, installs, or purchases with a clear next action). Match the opening to the viewer's awareness stage.
2. **Write the body before finalizing hooks.** Nail one clear causal claim (`symptom -> root cause -> root solution -> mechanism -> proof -> CTA`) first, then harvest your strongest reversal, receipt, or demonstration into the opening 3 seconds so the lead pays off the hook seamlessly.
3. **Modularize before scaling.** Structure every ad into swappable blocks — **Hook (`0–3s`) × Core Body (`3–24s`) × CTA (`24–30s`)** — so you can test `3 Hooks × 1 Body × 2 CTAs` while changing **one variable per round**.
4. **Steal structure, never wording or identity.** Extract beat timing, hook mechanics, cut rhythm, and objection framing from scraped winners. Rewrite 100% of the words, persona, and claims for the user's product.
5. **Match synthetic presenters to provable claims.** An AI creator can credibly explain a mechanism, compare options, bust a myth, or recommend a gift. Whenever the sale depends on physical texture, fit, taste, skin transformation, or live app UI, explicitly route those beats to **real or verified product footage** — never fabricate lived-experience testimony.
6. **Budget dialogue at ~2.5 spoken words per second.** Respect hard clip ceilings (`VidLab 1.5` 10s = 20–25 words; `Vidra 3.0` 30s one-shot = 65–75 words) and leave breathing room for visual proof beats.
7. **Fail-closed against ad slop.** Run the Step 4 spoken-realism and anti-slop audit on every script before returning it.

## Reference Library (Load as Needed)

| File | Load when |
|---|---|
| `references/hooks.md` | Choosing hook archetypes, pairing visual + verbal + text-on-screen open loops, and scoring hooks (`/35`). |
| `references/story-structures.md` | Picking 15s / 30s / 45s story arcs, building the `3 Hooks × 1 Body × 2 CTAs` test matrix, and tagging creative variables. |
| `references/ctas-and-proof.md` | Welding claims to adjacent proof receipts, routing AI vs. real footage, preempting objections, and writing friend-style CTAs. |
| `references/spoken-ugc-rules.md` | Calibrating words-per-second for VidLab 1.5 / Vidra 3.0 / Seedance 2.5 / Kling, splitting multi-clip `@audio` voice locks, lip-sync phrasing, and stripping banned AI-ad-slop phrases. |

---

## Workflow

Follow these four steps in order. Do not jump straight to writing scripts without completing Steps 1 and 2.

### Step 1: Ingest Product Brief + Scraped Niche Intelligence

Collect (or ask concisely for any missing essentials):

- **Product & Offer:** What it is, price/tier, key mechanism (how it actually works), and the exact offer or destination (e.g., product page, TikTok Shop, retailer, free trial).
- **Target Buyer & Awareness Stage:** Who is watching and what they already know (`Unaware`, `Problem-Aware`, `Solution-Aware`, or `Product-Aware`).
- **Asset Job:** `Commercial` (clicks/conversions) or `Reach` (organic discovery/shares).
- **Usable Proof & Boundaries:** Real numbers with context, observable demos, customer reviews, retailer credibility — plus any claims that are off-limits.
- **Target Video Pipeline:**
  - `VidLab 1.5` (10s modular clips stitched with `@audio` voice lock)
  - `Vidra 3.0` (20–30s continuous one-shot up to 4K)
  - `Seedance 2.5` (15–30s multi-reference omni clips)
  - `Kling` / Hybrid (talking-head + dynamic B-roll cutaways)
  - Optional post-voice (`MiniMax Speech 02`) + music (`Suno`)

Then ingest **all niche research provided by the user** (Apify TikTok/Instagram scrapes, `ugcformats.com` posts, VidLab Viral Library outputs, video teardown cards, comment exports, or competitor transcripts) and extract a compact **Niche Intelligence Brief**:

1. **Exact Buyer Vocabulary:** Real phrases, slang, symptom descriptions, and casual shortcuts buyers actually use (e.g., *"sinks in in five seconds"*, *"skincare-and-wellness girlie"*, *"wired at 2 a.m."*).
2. **Top Objections & Skepticism Triggers:** What commenters doubt, complain about, or ask before buying.
3. **Winning Mechanics Observed:** Which hook types, first-3-second visuals, cut rhythms (cuts per 10s), and proof beats keep showing up across high-outlier niche posts. *(Treat public views, outlier scores, and ad runtime as candidate hypotheses — never as guaranteed profitability proof.)*
4. **White-Space Gaps:** What competitors over-repeat (cliché hooks to avoid) and what buyer questions they fail to answer.

If the user provides **no scraped research yet**, proceed using the evergreen frameworks in `references/`, clearly note any assumptions made about niche language, and recommend 3–5 exact TikTok/Instagram/`ugcformats.com` search queries they can scrape next to sharpen round two.

---

### Step 2: Lock Angle, Story Structure & Modular Test Matrix

Read `references/story-structures.md` and `references/hooks.md`, then lock the creative strategy before drafting dialogue:

1. **One Causal Angle per Script:** Write each script's core belief shift in one plain sentence:
   > *Because `[ROOT CAUSE]`, `[BUYER]` needs `[ROOT SOLUTION]` delivered by `[MECHANISM]`.*
2. **Choose 3 Distinct Angles / Archetypes:** Never write three cosmetic rewrites of the same script. Pick **3 genuinely different story structures** from `references/story-structures.md` matched to the buyer's awareness stage (for example: *Script A: Skeptic-to-Convert*, *Script B: Payoff-First / Routine Integration*, *Script C: Myth-Buster or Gift Recommendation*).
3. **Plan the Modular Testing Matrix** for the lead concept:
   - **3 Hooks (`0:00–0:03`)** from three *different* hook archetypes (`references/hooks.md`), scored out of `/35`.
   - **1 Locked Core Body (`0:03–0:24`)** with a clean handoff bridge at `0:03` so any of the 3 hooks drops seamlessly into the exact same body clip.
   - **2 CTAs (`0:24–0:30`)** — one *Organic Soft CTA* and one *Direct-Response First-Win CTA* (`references/ctas-and-proof.md`).
   - Tag every variable (`hook_type`, `story_archetype`, `awareness_stage`, `proof_type`, `cta_style`, `presenter_mode`) so post-launch results feed cleanly into the next weekly iteration loop.

---

### Step 3: Draft 3 Production-Ready Spoken UGC Scripts

Read `references/ctas-and-proof.md` and `references/spoken-ugc-rules.md`. Draft the **body and proof beats first** (internally), then lock the hooks so every opening loop closes cleanly.

For each of the **3 scripts**, output:

1. **Production Header:**
   - Script title, Story Archetype, Awareness Stage, Asset Job
   - Causal Angle (1 sentence)
   - Target Model & Clip Plan (e.g., `Vidra 3.0 — 30s one-shot` OR `VidLab 1.5 — 3 × 10s clips with Clip 1 @audio lock`)
   - Spoken Word Count vs. Ceiling (e.g., `68 / 75 words @ ~2.3 wps`)
   - Evidence Routing Summary (which beats are `AI Presenter` vs. `Real / Verified Product Footage`)

2. **Second-by-Second Beat Sheet:**
   Use a clean, scannable table or timestamped block where every beat specifies:
   - **Timestamp & Clip Tag** (e.g., `[00:00–00:03] HOOK · Clip 1`)
   - **Spoken Dialogue** (exact verbatim words in quotes, contractions intact, breath cadence marked)
   - **Visual / Camera / Action Cue** (framing, setting, natural imperfections, micro-action, product-in-hand cue)
   - **On-Screen Text / Subtitle Beat** (short native overlay — never repeating the full spoken line word for word)
   - **Proof Object & Routing** (`AI Presenter` | `Real Product B-Roll` | `App Screen` | `Verified Receipt`)

3. **Modular Swap Pack** (required in full on Script 1; compact 2-hook alt list on Scripts 2 & 3):
   - **3 Ranked Hook Variants** with `/35` scorecard breakdown and required proof note.
   - **2 CTA Variants** (1 Organic Soft + 1 Direct-Response First-Win).

4. **Multi-Clip `@audio` & Voice Notes** (when targeting `VidLab 1.5` 10s clips or multi-clip `Seedance 2.5`):
   - Explicit clip split points (`Clip 1: 0–10s`, `Clip 2: 10–20s`, `Clip 3: 20–30s`) that **never split mid-sentence**.
   - Note which clip locks `@audio` (always Clip 1, delivered at steady conversational energy) and exact phonetic/pacing notes if regenerating voiceover with `MiniMax Speech 02`.

---

### Step 4: Spoken-Realism & Anti-Ad-Slop Quality Audit (Fail-Closed)

Before presenting the scripts to the user, audit every script against all 10 gates (full rules in `references/spoken-ugc-rules.md`). Fix every failure silently and include a compact **Audit Pass Summary** at the bottom:

1. **Zero Warm-Up:** First line starts immediately in the hook — no `"Hey guys, welcome back..."` or throat-clearing.
2. **Word-Count & WPS Lock:** Every clip and total runtime stays at or below the model's spoken word ceiling (~2.5 wps, lower on heavy visual-demo beats).
3. **Adjacent Proof Receipt:** Every consequential claim has a visible demo, concrete figure with context, or verified receipt immediately beside it. Unsupported promises are narrowed or cut.
4. **Zero AI-Ad-Slop:** Zero banned infomercial/LLM clichés (`"game-changer"`, `"say goodbye to"`, `"unlock your potential"`, `"elevate your routine"`, `"are you tired of"`, etc.). Buyer vocabulary from Step 1 is woven in naturally.
5. **Hook-to-Lead Congruence:** Beat 2 pays off or deepens Beat 1's exact promise without awkwardly repeating line 1.
6. **Product-in-Hand Before CTA:** Visual product proof or live mechanism demonstration appears *before* the ask.
7. **Lip-Sync & Breath Cleanliness:** Short spoken clauses (6–14 words), natural contractions, zero tongue-twisters, no awkward spelled-out URLs, clean pause room.
8. **Clip-Boundary Integrity:** For 10s multi-clip builds, every clip ends on a complete phrase with ~0.5s tail for clean `@audio`-locked cuts.
9. **Honest Presenter Routing:** Synthetic presenter lines never fabricate unverified lived-experience testimonials; physical proof beats are explicitly flagged for real/verified product footage.
10. **Single Executable CTA:** Ends with one clear verb, one destination, and one believable first win.

---

## Output Format

Deliver the final response in this clean, production-ready order:

1. **Niche Intelligence & Strategy Summary** (5–8 crisp bullets: extracted buyer language, top objections, creative tags, and the 3 distinct angles).
2. **Script 1 (Primary Recommended Concept)** — full beat sheet + Modular Swap Pack (`3 Ranked Hooks × 1 Body × 2 CTAs`) + Clip/Voice Lock notes.
3. **Script 2 (Distinct Angle / Archetype)** — full beat sheet + 2 alt hooks.
4. **Script 3 (Distinct Angle / Archetype)** — full beat sheet + 2 alt hooks.
5. **Spoken-Realism Audit & Next-Step Handoff** — pass confirmation across the 10 gates + recommended first test matrix (capped to the user's traffic/budget) and exact next step to send into video generation (`VidLab 1.5`, `Vidra 3.0`, or `creator-ugc`).
