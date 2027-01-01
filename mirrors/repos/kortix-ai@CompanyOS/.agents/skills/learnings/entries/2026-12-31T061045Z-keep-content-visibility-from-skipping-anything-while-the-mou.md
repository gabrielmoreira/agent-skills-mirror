---
recorded: 2026-12-31T06:10:45Z
incident_date: 2026-12-29
---
# Keep content-visibility from skipping anything while the mouse drags a text selection

**Rule:** While the primary mouse button is held, nothing on the page may be skipped by `content-visibility: auto`. Find a page crash with a low memory reading by its engine address, not by its exit code.

**Trigger surface:** Adding `content-visibility` to a surface with selectable text, changing the turn containment in `turn-viewport.tsx`, or reading a desktop report `crashed (exit 5)`.

**Incident:** 2026-12-29: the desktop app's page stopped with `crashed (exit 5)`. Chromium ends the page when a drag selects text and the element under the pointer became skipped after the hit test of the same event (`CHECK` in `HitTestResult::GetPosition`, Chromium 148 and 156). A stress run of the chat transcript stopped the same way, and its crash address named the check. That this check caused each reported crash is likely, not proven: the report had only an exit code and a memory percentage, which read 0% even for a page that was out of memory.

**Enforcement:** `packages/ui/src/providers/mouse-drag.ts` marks the page during a drag and `theme.css` lays skipped content out; `apps/web/src/components/mouse-drag.browser.test.ts` crashes a real Chromium when either is missing. `apps/desktop-electron/src/native-crash.js` puts the engine address in every crash report, and `scripts/name-crash.js` names it.
