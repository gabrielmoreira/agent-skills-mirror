---
recorded: 2026-12-02T22:53:52Z
incident_date: 2026-12-02
title: Keep manifest migrations and generated reference surfaces synchronized
---

# Keep manifest migrations and generated reference surfaces synchronized

## Rule
When a manifest rewrite changes its canonical shape, migrate unrelated test fixtures and document every deprecation. Regenerate managed skills and their embedded starter snapshot together.

## Trigger surface
Manifest deprecations, managed skills, audit route catalogs and repository inventory tests.

## Incident
KRTX-5384 reran Tests after an earlier repair merged. Four lanes still failed on newer catalog, fixture and generated-reference drift. Repository inventories also exceeded Node's default child-process output buffer.

## Enforcement
The tools-command black-box test, manifest-deprecations-doc, workspace-key-classes, audit route labels and genui skill checks catch drift. Inventory tests allow a bounded 16 MiB output. The YAML alias probe asserts zero context-free document walks rather than a load-sensitive one-second wall clock.
