# Performance budget

Measure with a lab run at 390 px wide on a throttled mobile profile (slow 4G network, 4x CPU slowdown). Record the
tool and profile with every number.

## Targets (Core Web Vitals, at the 75th percentile when field data exists)

| Metric | Target |
|---|---|
| Largest Contentful Paint | under 2.5 s |
| Interaction to Next Paint | under 200 ms |
| Cumulative Layout Shift | under 0.1 |

## Images

- Modern formats (AVIF or WebP) with a fallback where the site still needs one.
- Serve sizes that match the slot: `srcset` and `sizes`, never a 2,000 px image in a 400 px slot.
- Set `width` and `height` (or an aspect ratio) on every image so the layout does not jump.
- The hero image loads eagerly with high priority. Everything below the fold is lazy.

## Fonts

- Subset to the characters the site uses.
- `font-display: swap`.
- Preload one font file at most: the one the first screen needs.

## Third-party scripts

- Budget: a fixed number of third-party scripts per page, agreed with the lead. Each one has an owner and a reason.
- Load them after the page is interactive, or on user action.
- A new third-party script needs the lead's yes.

## Hand-back

The before and after numbers for each touched page, with the tool and profile.
