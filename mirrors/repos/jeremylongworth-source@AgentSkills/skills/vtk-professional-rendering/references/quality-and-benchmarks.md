# Professional rendering acceptance and benchmark protocol

## Benchmark first, not a production release

Use a neutral, source-controlled fixture set before declaring a renderer qualified. Compare identical scene geometry, camera and resolution against a known baseline and approved professional reference; compare render time only at comparable accepted quality. Report backend and hardware. No benchmark executions are claimed by this document.

| Fixture | Purpose | Required evidence |
|---|---|---|
| Material wedge | Metal/dielectric separation, roughness, normal/texture maps | Same light and camera; distinguish finishes; inspect high-resolution closeups |
| Machined assembly | Edge definition, realistic highlights, shadow/contact | Correct silhouettes, source dimensions, documented bevels, no misleading interpenetration |
| Sectioned assembly | Transparency, cut planes and caps | Visible internal motion, no sorting artifacts, unchanged canonical geometry |
| Force or flow comparison | Qualitative/quantitative distinction | Same scale/time/camera; source-supported arrows, units and labels |
| Periodic motion | Frame-index timing and capture freshness | Full decoded sequence, expected pose closure, no duplicate terminal frame or stale capture |
| Full-resolution batch | Performance and repeatability | Frame count, representative frame time p50/p95, total elapsed, peak memory if available, version and hashes |

Run preflight, material wedge, representative stills, short-motion trial, then delivery-resolution benchmark. Save failed candidates and reasons in versioned review notes, not the production library. Fallback if an essential feature is unsupported or if quality/effort is unacceptable. Opaque cutaway is preferable to broken transparent sorting; renderer substitution is permissible. Do not modify the underlying model to hide renderer shortcomings.

## Proposed weighted editorial rubric (0-10 per dimension)

| Dimension | Weight | Anchor at 8/10 |
|---|---:|---|
| Scientific/mechanical accuracy | 25 | Claims, constraints and motion verified, no misleading representation |
| Visual comprehension | 20 | Viewer identifies subject, causal relationship and payoff |
| Material realism | 15 | Plausible metal/dielectric response, coherent reflections and scale |
| Lighting quality | 15 | Controlled highlights, depth and contact, no distracting artifacts |
| Composition and hierarchy | 10 | Immediate focal subject, readable at delivery size |
| Motion quality | 10 | Stable temporal rendering, meaningful, accurate motion |
| Technical output quality | 5 | Correct native dimensions, frames, codecs and validated decode |

0 = unusable, 5 = plausible but materially deficient, 8 = strong with review evidence, 10 = exceptional and demonstrated. Total = sum(weight * score / 10). Draft target >=85/100 with no dimension below 7 and scientific accuracy/comprehension >=8. Unknown is incomplete; no average overrides a failed hard gate. Proposed thresholds are editorial defaults, not empirical performance guarantees.

Hard gates: source claims and geometry/kinematics validated; complete rights and provenance; comprehension at actual viewing scale (silent where required); no deceptive display; correct master streams/frame count, full decode and playback inspection; no unapproved release. Independent viewer review where feasible: ask what changed, what caused it and what was learned; distinguish internal provisional review from external review. For non-educational work replace causal learning test with brief-specific communication criterion. Require owner review.

## QA and triage

Review first frame, early motion, extrema, payoff, last frame and separate mathematical closure (if periodic); inspect at native pixels and downscaled phone size. Review entire clip at normal speed. Diagnose flat metals with IBL/environment, normal and roughness checks before increasing specular. Diagnose faceting with mesh resolution/normals, not excessive smoothing. Diagnose halo/flicker with pass isolation and anti-aliasing checks. Diagnose black or stale captures with context report, actual buffer choice and Modified/Update calls. Diagnose transparent overlap using depth peeling and clipping tests; choose alternate presentation/renderer if not correctable. Never claim feature success from class existence alone.

## Evidence manifest (one per run)

Record project/fixture ID, revision, author, date, objective, claims/sources, units, geometry hash, scene source hash, asset rights and hashes, renderer/version/backend/device, camera projection and transforms, material and texture parameters/color spaces, environment and light settings, pass configuration and observed capability, output profile, frame/time mapping, commands, output hashes, measured times/memory, sampled and continuous validation distinctions, preview/contact sheet, full playback review, rubric/evidence per criterion, known deviations, reviewer and disposition.

Promotion states: prototype -> executed -> verified -> reviewed -> reusable-approved. A successful render proves execution only. No global asset promotion or production release without review. Benchmark acceptance is per backend/version/profile; rerun affected fixtures when dependencies or settings change.

## Cross-scene qualification

Use `production-toolkit.md` to select the relevant mechanical or architectural fixture and inspect the actual evidence. A brief native clip and a clean stop/resume test do not qualify an entire long sequence, hard interruption, professional visual acceptance or GPU support. Record tested dimensions, frame count, timing, profile and limitations explicitly; do not add counts from historical tests to a new run.
