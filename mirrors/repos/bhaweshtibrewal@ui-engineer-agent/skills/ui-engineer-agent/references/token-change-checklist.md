# Token change checklist

## Before
- [ ] The need is real: no existing token covers it. Search first.
- [ ] The name says the role, not the value (`--text-muted`, not `--grey-500`).
- [ ] The design doc has a place for it, or you add one in the same change.

## Define
- [ ] One value per theme. No duplicate definitions in other files or theme variants.
- [ ] If it needs opacity variants, define it as channels your tooling can tint (for example space-separated RGB or
      a tint helper), or the modifier is dropped silently.
- [ ] Accent and status tokens keep the single meaning the design doc gives them.

## Contrast
Run `python3 scripts/contrast.py <tokens file> --suggest`. It checks the token on every surface in each theme. For the hand-back:

| Token | Theme | Surface | Ratio | Pass |
|---|---|---|---|---|
| --text-muted | dark | base | 5.1 | yes |
| --text-muted | dark | elevated | 4.6 | yes |
| --text-muted | light | base | 4.8 | yes |
| --text-muted | light | raised | 4.2 | no |

Targets: 4.5:1 for normal text, 3:1 for large text and for UI parts like borders and icons that carry meaning.

## After
- [ ] Guards green.
- [ ] Specimen page shot in each theme.
- [ ] Screens that should adopt the token are listed for their owners.

## Motion tokens

- [ ] Durations are tokens (for example fast, base, slow). No literal millisecond values in primitives.
- [ ] Easing curves are tokens. At most three.
- [ ] Under `prefers-reduced-motion: reduce`, every duration token drops to near zero and movement becomes a fade or
      nothing.
- [ ] A guard catches literal durations in primitives, proven with a planted offender.
