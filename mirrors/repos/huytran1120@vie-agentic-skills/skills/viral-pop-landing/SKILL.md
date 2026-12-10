---
name: viral-pop-landing
description: >-
  Build scroll-stopping DTC / social-ad style landing pages: packshot-led heroes,
  one-outcome headlines, sticky CTAs, UGC continuity with paid social creative,
  saturated pop color, condensed display type, and proof in the first viewport.
  Use when the user asks for viral, pop, iconic, Meta/TikTok ad landing, DTC,
  product launch spectacle, social-ad continuity, or "make it look like the ads."
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Viral pop landing

The page must feel like the **continuation of a paid social ad**, not a generic SaaS homepage.

## When to use

- DTC / ecom / consumer product launch
- Meta, TikTok, YouTube, Reels ad destinations
- "Pop," "iconic," "scroll-stopping," "viral," "social media ad style"
- One SKU or one clear offer with a single primary action

Pair with: `bold-launch`, `landing-page-design`, `finesse-ui` (brand mode), `frontend-atlas` (effects), `anti-slop-ui`, `page-cro` / `paid-ads` when available.

## Non-negotiables

1. **Ad continuity.** Hero visual, color, and promise must match the creative that drove the click. Same packshot angle, same claim language, same accent color.
2. **One job.** One offer → one audience → one primary CTA. No multi-intent nav in the first viewport.
3. **First viewport budget.** Brand (or product name as hero signal), one outcome headline, one short support line, one CTA group, one dominant edge-to-edge product visual. No stats strips, schedule chips, or card grids in the hero.
4. **Proof early.** Social proof, review snippet, guarantee, or UGC still must appear without scrolling on mobile when conversion depends on trust.
5. **Sticky commerce CTA.** After the hero, keep Buy / Shop / Claim visible on scroll (mobile bar or pinned header action).
6. **Real product, not abstract gradients.** Packshot, lifestyle, or demo UI is the visual idea. Decorative blobs alone do not count.
7. **No AI-slop palette.** Avoid purple-on-white, purple-indigo gradients, warm-cream + terracotta defaults, Inter/Roboto/Arial-only stacks, emoji decoration, and card-everywhere layouts.

## Visual signature (pop)

| Lever | Direction |
|---|---|
| Display type | Condensed / grotesque / heavy (Barlow Condensed, Archivo Black, Bebas-style energy). Huge scale on desktop (clamp to ~64–96px). |
| Color | Saturated brand canvas or near-black with one loud accent. High contrast CTAs. |
| Hero media | Full-bleed product plane. Prefer edge-to-edge over inset cards. |
| Motion | Short purposeful reveals (product settle, CTA pulse once, marquee of social proof). Respect `prefers-reduced-motion`. |
| Rhythm | Tight type clusters, generous section breaks. Asymmetry over equal card grids. |
| Corners | Sharp to medium (4–12px). Avoid pill soup. |

## Page spine

1. **Hero:** packshot + outcome headline + primary CTA (+ optional secondary text link)
2. **Proof strip:** stars, reviewer quote, press, or "as seen in" (real only)
3. **Problem → product:** 1–2 sections, still visual-forward
4. **How it works:** 3 steps max
5. **UGC / gallery:** vertical-video friendly crops when ad traffic is mobile-social
6. **Offer / pricing / kit**
7. **FAQ** (objections from ads/comments)
8. **Final CTA** matching the sticky action

## Copy rules

- Headline = outcome or transformation, not feature list
- Mirror ad hook language; do not invent a different brand voice on-page
- CTA verbs: Shop, Get, Claim, Start, Buy (specific > vague "Learn more")
- Never invent testimonials, stats, or logos

## Mobile-first checks

- Proposition + CTA visible before a tall media block
- Thumb-reachable sticky CTA
- Type remains loud but wraps cleanly; no clipped display lines
- Video has poster + controls; no autoplay audio

## Anti-patterns

- Dashboard-looking hero with many widgets
- Centered generic feature cards with identical icons
- Floating badges / promo stickers on the hero media
- Competing CTAs of equal weight
- Light Inter UI on white with a single blue button

## Workflow

1. Confirm ad creative / brand assets / offer / primary action.
2. Lock visual direction (saturated launch vs dark scoreboard vs product-on-color).
3. Build hero composition first; ship mobile pass before desktop polish.
4. Add proof + sticky CTA.
5. Layer motion from `frontend-atlas` / `ui-animation` only where it sells the product.
6. Audit with `anti-slop-ui` and conversion skills (`page-cro`).

## Done when

- Someone who saw the ad recognizes the page in under 1 second
- Primary action is obvious without reading body copy
- First viewport passes the brand test (remove nav: still clearly this product)
- Mobile sticky CTA works end-to-end
