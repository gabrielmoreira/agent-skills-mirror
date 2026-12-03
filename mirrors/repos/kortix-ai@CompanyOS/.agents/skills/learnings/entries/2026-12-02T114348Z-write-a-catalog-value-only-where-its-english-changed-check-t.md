---
recorded: 2026-12-02T11:43:48Z
incident_date: 2026-12-01
---
# Write a catalog value only where its English changed; check that no translation is shared by unrelated English strings

**Rule:** When a change rewrites English copy, edit only the locale values whose English key changed. Never write one new sentence into every key that mentions the topic. Before a promote, run the contract lanes, not only the tripwires: the nightly `packages-rest` lane stops at its first failing package and hides the rest.

**Trigger surface:** editing `apps/web/translations/*.json` by script or by hand, especially to change a product claim (pricing, self-hosting) in many places.

**Incident:** 2026-12-01, #13186 removed the "free to self-host" claim. It wrote one self-hosting sentence into ~92 unrelated keys of each of the 8 non-English catalogs (for example "-- or self-host", the Terms of Service definition of "Self-Hosting"). The FAQ text-to-key map kept the old English, so that answer showed English in every locale. The change reached `dev` only. The pre-promote preflight for v0.16.10 caught it on 2026-12-02. #13454 restored 79 keys per locale from the commit before #13186 and translated the 13 rewritten keys.

**Enforcement:** `apps/web/src/i18n/catalog-shared-values.test.ts` fails when one locale value of 40+ characters translates more than 2 different English values. On the broken catalog it reports `90×` for German. `apps/web/src/i18n/i18n-complete.test.tsx` catches a stale FAQ text-to-key entry.
