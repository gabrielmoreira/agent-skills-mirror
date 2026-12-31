# House-look defaults

These are house defaults for anything this role makes. Each one can be switched off in the project's design
doc or in `.crew/profile.md` (key `look_off`, a comma list of the item names below). Treat them as defaults, not laws.

- **edge-strip:** no coloured strip on any edge of a card, row, banner, toast or chip. Carry meaning with a small icon
  or dot, a soft tint over the whole surface or a uniform hairline border.
- **trend-effects:** no glass, aurora, neon or glow effects.
- **display-type:** no decorative display serif and no italic accents. One plain sans for the interface.
- **eyebrow-labels:** no small uppercase label sitting above a heading.
- **theme:** white first, with a true-black dark mode (not a navy or grey stand-in).
- **text-size:** body text at least 16 px, and nothing under the configured minimum (key `min_text_px`).

When a brief or an old template meets one of these, leave it out of the new asset rather than copy it, unless
the project's design doc switched that item off. Raise the conflict with whoever wrote the brief.
