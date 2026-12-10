---
name: gas-design-tailwind-typography
description: Use for /gas-design-tailwind-typography. Use when styling long-form content (docs, blogs, CMS or Markdown output) with the Tailwind Typography plugin and tuning prose measure, rhythm, and dark mode.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Long-form content with Tailwind Typography

## Setup (v4)

```css
@import "tailwindcss";
@plugin "@tailwindcss/typography";
```

```html
<article class="prose prose-zinc lg:prose-lg dark:prose-invert max-w-[65ch]">
  <!-- rendered Markdown -->
</article>
```

## Tuning

- Measure: 45 to 75 characters per line for body text (`gas-design-type-scale`). `max-w-[65ch]` is a good default.
- Use element modifiers for targeted overrides: `prose-a:text-primary prose-headings:font-display prose-img:rounded-xl`.
- Use `not-prose` for embedded components (callouts, code tabs) that bring their own styles.
- Match code block themes to light and dark.

## Rules

- Headings in the content follow a real outline (one `h1`, no skipped levels) so screen reader navigation works.
- Links stay underlined or otherwise distinct without color alone.
- Images from a CMS need alt text from the CMS, not generated filler.

## Pitfalls

- Applying `prose` to the whole app layout.
- Full-width paragraphs on large screens.

## Checklist

- [ ] Plugin loaded with `@plugin`
- [ ] Measure capped near 65ch
- [ ] Dark mode via `prose-invert` or tokens
- [ ] Embedded components wrapped in `not-prose`

## Sources

- Tailwind Typography plugin: https://github.com/tailwindlabs/tailwindcss-typography
- Butterick, Practical Typography, line length: https://practicaltypography.com/line-length.html
