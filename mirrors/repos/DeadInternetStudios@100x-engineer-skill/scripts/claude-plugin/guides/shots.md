# See the actual product

Use only an owner-approved test app already running on `http://127.0.0.1` with an explicit, non-default port. Confirm which project owns that server and what its handlers do. A local address alone does not establish safety. No private data, logged-in session, tokens in URLs, external resources or real transactions. Do not start a server from a saved command.

Use `100x claude browsers --check` for readiness. When the browser, evidence key or approved app is missing, leave the capture pending and tell the owner. Never install a fallback. For approved captures initialize project state first with `100x claude init --no-git` if needed. Record the approved app origin with `100x claude run set url http://127.0.0.1:5173` for a full run. Replace the example port with the confirmed one.

## Capture a state

- Check an interaction with `100x claude shots http://127.0.0.1:5173 --label build --matrix phone --steps '[{"click":"text=Start"},{"shot":"playing"}]'`.
- For a form, use only agreed synthetic values. An inline sequence could be `[{"fill":["#coupon","SAVE10"]},{"click":"text=Apply"},{"waitFor":"#total"},{"shot":"discount"}]`. Only use controls with understood, reversible local effects.
- Compare a targeted pair with `100x claude shots http://127.0.0.1:5173 --label narrow --viewports 390x844,844x390 --resize-test`.
- For a release check use `100x claude shots http://127.0.0.1:5173 --label final --matrix all`. Include the approved steps to reach the important state.

Use inline JSON with one action per object. Choose click, tap, hover, fill, press, scroll, waitFor or shot as needed. Keep navigation on the same origin. No executable snippets, file inputs or scripts from disk. A blocked request means a limitation to report. Repeating a label replaces that capture, so choose different labels for before and after.

## Read the evidence

Open the contact sheet in `.100x/shots/<label>/`, then inspect the actual PNGs at the narrowest size, in landscape and at the widest size. Check loading, empty and error states. Count what was examined. Zero findings on an empty page proves nothing. Read `matrix.md` and compare the reported issues with what you see. Keep sensitive screenshots and page text out of summaries. Only a checked capture from this run can substantiate a clean result.
