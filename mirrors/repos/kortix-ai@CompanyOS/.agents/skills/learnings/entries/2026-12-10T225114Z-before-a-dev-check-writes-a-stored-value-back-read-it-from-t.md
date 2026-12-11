---
recorded: 2026-12-10T22:51:14Z
incident_date: 2026-12-10
---
# Before a dev check writes a stored value back, read it from the field the route returns and refuse an empty or None value; prefer checks whose writes the route refuses

**Rule:** A dev or staging check that sends a stored setting back ("the stored value again is accepted") reads that value from the exact field of the route's response and asserts it before the write: not empty, not `None`/`null`, and equal to a second read through another route. When the assertion fails, the check stops without writing. Prefer checks whose only writes are requests the route must refuse (a `400` or `403` that changes nothing). Run a write that the route accepts only after the check has saved the original value and can restore it.

**Trigger surface:** A dev check script for a settings `PATCH`, written in a hurry after a merge, that parses the response with a fallback chain such as `d.get('workspace') or d`, then sends the parsed value back.

**Incident:** 2026-12-10, PR #14151 dev check. The script read `manifest_path` from the nested `workspace` object. The field lives at the top level, so the script read `None`. Its last step sent the string `"None"` as `manifest_path`, and the owner's `PATCH` answered `200`. The dev test workspace's config root pointed at a missing file for about 3 minutes, from 22:49 to 22:52 UTC. It was restored to `kortix.yaml`, and the config compiled again with health `ok`. No other workspace was touched. A near miss.

**Enforcement:** none yet. Candidate enforcer: a shared dev-check helper that reads a field by its path, fails on a missing field, and refuses to send `None`/`null` strings. Until then, a dev check asserts every value it sends back.
