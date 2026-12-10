---
name: gas-design-type-pairing
description: Use for /gas-design-type-pairing. Use when selecting typefaces for a product or brand, pairing a display and a text face, loading web fonts efficiently, and checking language coverage and licenses.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Choosing and pairing typefaces

## Workflow

1. **Start from the job.** A dashboard needs legibility at small sizes and good figures; an editorial site needs a text face for long reading; a brand site may need a display voice.
2. **Pick the text face first.** Check: large x-height, open apertures, distinct `Il1` and `O0`, tabular figures, the weights you need, and language coverage.
3. **Pair by contrast or by family.** Either a superfamily (sans and serif from one designer) or one clear contrast (geometric display with humanist text). Avoid two faces that are similar but not the same.
4. **Limit to two families**, three at most including mono for code.
5. **Load efficiently:** variable fonts, `woff2`, subset, `font-display: swap` or `optional`, preload only the critical file, and size-adjusted fallbacks to reduce layout shift.
6. **Check the license** for web, app embedding, and self-hosting.

```css
@font-face {
  font-family: "Inter Variable";
  src: url("/fonts/InterVariable.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}
```

## Pitfalls

- Display fonts used for body text.
- Five weights loaded, two used.
- A face without the needed scripts for localized markets.

## Checklist

- [ ] Text face passes legibility checks at UI sizes
- [ ] Two families or fewer, with a stated pairing logic
- [ ] Fonts subset and served as woff2
- [ ] License verified

## Sources

- Google Fonts Knowledge: https://fonts.google.com/knowledge
- Butterick, Practical Typography: https://practicaltypography.com/
- web.dev, Optimize CLS (fonts): https://web.dev/articles/optimize-cls
