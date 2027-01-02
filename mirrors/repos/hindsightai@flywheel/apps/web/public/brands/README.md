# Connector brand marks

```
source:     https://logos.composio.dev/api/<slug>  (1,520 marks)
            https://design-system.arcade.dev/icons/<slug>.svg  (12 marks)
verifiedAt: 2026-10-20
```

1,532 third-party brand marks, one per connector, fetched once by `scripts/fetch-connector-logos.mjs` from the
public icon endpoints that Composio's and Arcade's own integration directories render from. No key is needed
and none is sent; these are the same URLs their public pages ask for. `source` and `verifiedAt` follow the
convention `packages/shared/src/connectors/*.json` already uses, so a stale set of marks reads as a date rather
than as logos that quietly went out of brand.

## Why they are here rather than fetched at render time

The catalogue is 1,557 services. Pulling each mark from its provider at browse time would hand two hosts a
request-by-request record of what an operator is shopping for, and would paint the grid at the speed of the
slowest of them. Fetching once and serving from our own origin costs 13 MB in the repository and removes both.

## What was changed, and what was not

The artwork is byte-for-byte as the provider serves it, with one exception: `<script>` elements and `on*`
attributes are stripped from SVGs before they are written. In an `<img>` neither can execute, which is the only
way the product renders them — but the file is also reachable at its own URL on our origin, where an SVG is a
document that can run script. Nothing about how a mark looks is touched.

Each asset's own pixels were then sampled to decide whether it needs a plate behind it on one of our two cards;
the answer is in `branding.treatment` in `packages/shared/src/connectors/catalogue.json`, and the measurement
is documented in the script.

## Ownership

Every mark here is the trademark of the service it names and belongs to that service, not to us. They are used
to identify those services in a directory of integrations — nominative use — and nothing in this directory is
licensed by Hindsight to anyone. A provider asking for their mark to be removed should have it removed: delete
the file and re-run the script, which will record the connector as having no asset and fall it back to its
monogram tile.

## Refreshing

```
node scripts/fetch-connector-logos.mjs
```

It skips every mark already on disk, so a re-run after the catalogue grows fetches only what is new. It
re-derives `branding.logo` and `branding.treatment` for the whole catalogue from what is actually in this
directory on every run. To force one mark to be re-fetched, delete it first.

18 of the 1,550 recorded marks could not be fetched — 17 slugs that answer 404 at the provider (most of the
`hubspot*` family, `luma`, `nimble`, `zohocreator`) and one that answers with a web page instead of an image
(`cloudconvert`). Those connectors render their monogram, which is a finished state.
