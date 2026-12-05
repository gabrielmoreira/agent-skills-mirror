---
recorded: 2026-12-04T18:59:14Z
incident_date: 2026-11-11
---
# Delete a subprocessor row the day its vendor stops getting customer data; the prod env and Platinum's upstream keys decide, not memory

**Rule:** When a vendor stops getting Kortix customer data (its key leaves the prod env, or Platinum drops or blanks its upstream), delete its row in `packages/shared/src/subprocessors.ts` in the same PR. Decide the list from `apps/api/.env.prod` key names and Platinum's `origin/prod` upstream keys, never from memory.

**Trigger surface:** Removing a vendor's secrets (`#12433`-style key cleanups), retiring an integration, dropping or blanking a Platinum Inference upstream key, moving a region.

**Incident:** 2026-11-11: `#12433` removed the Pipedream keys and every Kortix-held model key from prod; Platinum's OpenRouter account was already gone (401 since about 2026-10-28) and Groq left the same day. The public `/legal/subprocessors` page kept listing 11 inference vendors that got no traffic (OpenRouter, CoreWeave, Fireworks, Decart, Deep Infra, Together, Baseten, Parasail, Modal, Groq, Cerebras), plus Pipedream and Mailtrap (its token was never set in prod), and named France and Poland for Scaleway when prod runs in Amsterdam only. Found 2026-12-04 in an audit the founder asked for. No customer data went to an unlisted vendor through these rows; the list overstated.

**Enforcement:** `tests/unit/subprocessors.test.ts`: every prod env key is classified; a vendor key names an existing row; a row no prod key, Platinum upstream id (`PLATINUM_INFERENCE_UPSTREAMS`) or listed evidence backs fails; a retired vendor's key in prod fails. Platinum's side has none yet: a Platinum test that fails when an upstream with a prod key is not in `PLATINUM_INFERENCE_UPSTREAMS`.
