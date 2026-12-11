# Business-Domain & Campaign Token Overlays

Keep `packages/design-system/tokens.json` strictly for core product tokens (`--motion-*`).

When an isolated business domain, seasonal campaign, or promotional hero needs dedicated visual tokens (for example a year-end arcade event or a showcase hero), declare a domain overlay JSON file in this directory instead of appending one-off colors into `tokens.json`.

## Schema

Create `packages/design-system/domains/<domain>.json`:

```json
{
  "domain": "yearend-arcade",
  "prefix": "--domain-yearend-arcade-",
  "expiresAt": "2027-01-05",
  "scopes": [
    "studio/src/motion/ExploreYearEndArcadeHero*"
  ],
  "tokens": {
    "stage": "#050507",
    "neon": "#7353ff"
  }
}
```

## Governance rules

1. Every token declared here uses the `--domain-<domain>-*` namespace so it never collides with core `--motion-*` tokens.
2. `odui/valid-design-token` (Stylelint) and `odui/no-arbitrary-tw` (ESLint) validate that `--domain-*` references exist in a domain file and are only consumed inside that domain's declared `scopes`.
3. When a temporary campaign retires, delete its domain JSON file (and scoped stylesheet) in one commit without leaving orphaned entries in `packages/design-system/tokens.json`.
