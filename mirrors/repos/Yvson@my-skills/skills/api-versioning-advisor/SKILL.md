---
name: api-versioning-advisor
description: Choose an API versioning strategy (URI, header, media type) with deprecation policy and migration timeline. Use when the user asks "how to version this API", "API versioning strategy", "deprecate endpoint X", or a breaking API change needs a rollout plan.
metadata:
  namespace: api
  topic: api-versioning-advisor
---

# API Versioning Advisor

Recommend the mechanism + lifecycle, not just the URL shape. Output **only** the Markdown recommendation.

## Format

```markdown
## Recommendation: <URI | header | media-type> versioning

**Why:** <2–3 sentences tied to consumers, tooling, and change cadence>

| Aspect | Decision |
|---|---|
| Mechanism | `<example: /api/v1/posts>` |
| Breaking-change rule | <what forces a new version> |
| Deprecation window | <e.g. ≥ 6 months / 2 releases> |
| Sunset signal | <`Sunset` header / docs / email> |

**Migration timeline**
1. <announce + dual-support window>
2. <deprecate old version>
3. <remove after window>
```

## Rules

- **URI versioning** (`/api/v1/`) is the pragmatic default (cacheable, explicit, tool-friendly); header/media-type suits strict REST/HATEOAS shops. Recommend with the trade-off in one line — never present one as universally correct.
- **Breaking = new version:** removed/renamed fields, changed semantics/types, stricter validation. Additive optional fields are *not* breaking — state this rule explicitly.
- **Deprecation lifecycle mandatory:** announcement, dual-support window, sunset signal (`Sunset`/`Deprecation` headers), removal date. No silent removals.
- **Consumer reality check:** mobile apps in stores, partner integrations, and public APIs need longer windows — flag when the audience forces it.
- **No invented timelines as commitments:** windows are recommendations (`<TODO: confirm with consumers>`) unless the user states policy.
- Keep it to ~1 page. Link the API docs/changelog conventions when they exist.
