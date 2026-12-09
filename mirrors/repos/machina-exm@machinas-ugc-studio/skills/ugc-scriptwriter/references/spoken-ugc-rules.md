# Spoken-Realism, Lip-Sync Pacing & AI Video Model Calibration

Written copy and spoken UGC are two different languages. Copy that reads cleanly on a landing page sounds robotic when an AI avatar speaks it — and bloated word counts force video models to rush syllables, smear lip-sync, or cut off mid-word at the clip boundary.

---

## Spoken Words-Per-Second (WPS) Pacing Table

Baseline conversational TikTok/Reels cadence is **~2.5 words per second** (~150 wpm). Always calculate word count **before** generating video or voiceover, and reduce the ceiling on visual-demo beats where the viewer needs 1–2 seconds to watch the product.

| Target Clip / Ad Length | Hard Word Ceiling (2.5 wps) | Ideal Sweet Spot (Leaves Breath & Demo Room) | Best Video Model Fit |
|---|---|---|---|
| **5s Hook Clip** | 12–13 words | **9–11 words** | Hook-swap module (`VidLab 1.5` / `Seedance 2.5`) |
| **10s Clip** | 25 words | **19–23 words** | `VidLab 1.5` (10s clip), `Kling` 10s |
| **15s Short Ad** | 37–38 words | **30–35 words** | `Seedance 2.5` 15s, fast TikTok Shop sprint |
| **20s Clip** | 50 words | **42–46 words** | `Vidra 3.0` 20s, `Kling Flash` 20s |
| **30s Standard Ad** | 75 words | **62–72 words** | `Vidra 3.0` (30s one-shot up to 4K), `Seedance 2.5` 30s, `MAGI-2` 30s, OR `3 × 10s VidLab 1.5` |
| **45s Deep-Trust Ad** | 112 words | **95–105 words** | `4–5 × 10s` or `3 × 15s` stitched multi-clip assembly |

### Beat-Type Pacing Adjustments
- **Hook (`0–3s`):** `2.5–2.8 wps` (snappy, zero drag — max 7–9 words).
- **Root-Cause Explanation:** `2.3–2.5 wps` (clear, steady conversational rhythm).
- **Visual Product Demo / UI Reveal:** `1.5–2.0 wps` (slow down so the viewer actually sees the texture, label, or screen).
- **CTA (`last 4–5s`):** `2.2–2.4 wps` (clear articulation of the action and destination).

---

## Model-Specific Scripting & Clip Architecture

### 1. `VidLab 1.5` (10s Modular Clips + `@audio` Voice Lock)
- **Best for:** Fast modular testing (`3 Hooks × 1 Body × 2 CTAs`) and multi-angle product UGC where you lock Clip 1 first, then reuse it across Clips 2 and 3.
- **Hard boundary rule:** Every 10s clip must contain **19–23 words max** and end on a **complete sentence** with a natural 0.4–0.6s breathing tail. Never split a clause across second 10 or second 20.
- **Voice & identity lock workflow:**
  1. Generate **Clip 1 (0–10s)** first using your locked character reference image + product image + environment image. Deliver Clip 1 at steady, natural conversational energy (avoid extreme whispering or shouting in Clip 1, because `@audio` transfers that vocal energy to later clips).
  2. Pass **Clip 1 + `@audio` reference + character/product images** into **Clip 2 (10–20s)** and **Clip 3 (20–30s)** so voice timbre, face, wardrobe, and room light stay consistent across every cut.
  3. Always repeat the **exact spoken dialogue in quotation marks** inside each clip's generation prompt alongside `@audio` so lip-sync locks tightly to every syllable.

### 2. `Vidra 3.0` (Up to 30s Continuous One-Shot, Up to 4K)
- **Best for:** Seamless 20–30s talking-head and routine ads with zero clip-boundary voice drift.
- **Beat structure:** Divide a 30s script into **4 contiguous beats** (scaffold: `00–06 / 06–14 / 14–24 / 24–30`) with **one clear physical action per beat** and an explicit **closing pose/frame state** so the model does not drift in the final two seconds.
- **Word budget:** Keep total script at **62–72 words** so the speaker breathes naturally without rushing beat 4.

### 3. `Seedance 2.5` & Multi-Reference Video Models
- Assign every reference **one bounded role + one non-inheritance rule** (`@Image 1 defines performer identity only`, `@Image 2 defines product geometry and label only`, `@Audio 1 defines voice identity throughout — do not repeat words from @Audio 1`).
- Put **one main action per timestamp beat**. Overstuffed multi-action beats cause hand glitches and skipped lines.
- Repeat exact dialogue in quotes even when attaching an audio reference.

### 4. `Kling` & B-Roll Cutaway Models
- Best paired for dynamic product B-roll, camera movement, or silent cutaway shots laid underneath your presenter's continuing voiceover.

### 5. Post-Voice & Music Polish (`MiniMax Speech 02` + `Suno` + Trim Editing)
When native video audio sounds slightly flat or leaves awkward silences:
1. Mute the base clip audio and generate a clean voice track from the exact script with **`MiniMax Speech 02`** (using a reference voice or creator profile).
2. Add subtle, low-mix background vibe music with **`Suno`** (never loud enough to fight dialogue clarity).
3. **Trim dead air and sluggish pauses** in post-edit to match the exact cut rhythm (cuts per 10s) of top-performing scraped competitors in your niche.

---

## Lip-Sync & Natural Speech Writing Rules

Write for the **mouth and ear**, never the eye:

1. **Short breath units (6–14 words per clause).** Long 28-word sentences break AI lip-sync cadence and force unnatural robotic breathing.
2. **Always use spoken contractions.** Write `it's`, `don't`, `I've`, `you're`, `that's`, `can't`, `won't` — never stiff `it is`, `do not`, `I have`.
3. **Spell out numbers and symbols in voiceover notes.** Write `"five seconds"`, `"ninety cents"`, `"twenty-four seven"`, `"forty dollars"` instead of `5s`, `$0.90`, `24/7`, `$40` so TTS and lip-sync engines never misread symbols.
4. **Kill tongue-twisters & consonant pile-ups.** Read every line aloud. Replace clunky words (`"specifically formulated bioavailability"`) with crisp human speech (`"actually absorbs fast"`).
5. **Never speak raw URLs or messy promo codes.** Say `"link's right below"` or `"check the cart below"` — put any code or URL cleanly in on-screen text/captions.
6. **Use punctuation as breath choreography:**
   - Period (`.`) = full drop and clean reset
   - Em-dash (`—`) = quick conversational pivot or punchline beat
   - Ellipsis (`...`) = brief thoughtful pause (use max once per script)
7. **Add ordinary spoken connectors sparingly.** Real creators use casual pivots like `"honestly"`, `"literally just"`, `"take it from me"`, `"here's the thing"` — use 1–2 per script for warmth, never 6 (which sounds scripted and noisy).

---

## Banned AI-Ad-Slop & Infomercial Kill List

If any phrase on the left appears in your draft, **delete and rewrite it immediately**:

| Banned AI / Infomercial Slop | Why It Kills Conversion | Natural Spoken Replacement |
|---|---|---|
| `"Hey guys, welcome back to my channel!"` | Instant 0–2s scroll-off warm-up | Start mid-thought directly in the hook |
| `"Are you tired of [X]?"` | Screams 1998 late-night infomercial | `"Wake up with [exact micro-symptom] again?"` |
| `"Say goodbye to [X]!"` | Zero humans talk like this | `"Finally stopped dealing with [X]."` |
| `"Game-changer"` / `"Life-changing"` | Empty hype adjective; triggers ad blindness | Name the exact measurable shift (`"saved me 20 minutes"`) |
| `"Unlock your full potential"` / `"Elevate your routine"` | Pure LLM brochure copy | `"Makes mornings way easier"` / `"replaced three bottles"` |
| `"Revolutionize"` / `"Cutting-edge"` / `"Seamless"` | Corporate SaaS / AI buzzwords | Describe what it physically does in plain English |
| `"Look no further"` / `"Introducing..."` | Broadcast announcer cadence | `"This is the one I actually stuck with."` |
| `"In today's fast-paced world..."` | Instant AI giveaway | Cut completely; start on a concrete daily scene |
| `"Wait until the end!"` | Cheap retention bait that signals low value | Open a real curiosity loop tied to the proof |
| `"Don't walk, run!"` | Overused 2022 TikTok cliché | `"Grab it while the new shade's actually in stock."` |
| `"Obsessed!!!"` (used without a reason) | Feels paid/fake unless anchored to proof | Pair with a concrete detail (*"third one I've owned — sinks in in five seconds"*) |

---

## The 10-Step Final Edit & Spoken-Realism Audit

Run this exact checklist before shipping any script:

1. **Delete warm-up** until the very first indispensable line.
2. **Underline every promise; circle its adjacent receipt.** Narrow or cut any unpaired claim.
3. **Swap vague quality adjectives** (`"amazing"`, `"sleek"`, `"fast"`) for exact nouns, figures, or visual comparisons (`"sinks in in five seconds"`, `"fits in a jeans pocket"`).
4. **Check spoken word count** against the target model's ceiling (`≤ 2.5 wps`; lower on visual demo beats).
5. **Confirm Hook → Beat 2 congruence** (pays off the hook immediately without repeating it).
6. **Confirm product-in-hand / visual demonstration lands before the CTA.**
7. **Read every line out loud** at natural speed; rewrite every stumble, tongue-twister, or breath failure.
8. **Try a 10% deletion pass** — trim fluff words without deleting proof, legal boundaries, or natural rhythm.
9. **Check clip boundaries** for multi-clip `VidLab 1.5` (`0–10s`, `10–20s`, `20–30s`) so zero sentences split across an `@audio` cut.
10. **Verify presenter honesty & CTA clarity** — synthetic lines stay truthful, physical proof routes to real/verified footage, and the script closes on one executable action + first credible win.
