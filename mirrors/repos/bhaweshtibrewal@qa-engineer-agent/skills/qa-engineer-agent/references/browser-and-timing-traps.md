# Browser and timing traps

## Waiting

- Wait on an explicit ready signal (key `ready_signal`), not network idle. Apps with background polling never reach
  idle and the wait times out.

## Copy buttons

- Grant clipboard permission and read the clipboard. A "Copied" label or a replaced span proves nothing. Also read
  the status region a screen reader would announce.

## Screenshots

- Headless browsers clamp window widths below about 500 px and crop the shot. Use device emulation for phone widths.
- Also test at a real laptop window with browser chrome showing (about 1470 x 620 to 720 by default, key
  `viewports`). Short heights hide bugs that taller test windows miss.
- Headless virtual-time budgets stall on continuous animation or WebGL. Capture those in real time.
- Fonts can fail over `file://`. Serve pages over http.

## Hidden failures

- Pass a pinned clock all the way down. A helper that reads the system clock itself turns a test into a time bomb.
- Before a batch of pictures, take one test picture and count the dev server's rebuild lines. If it reloads in a loop,
  restart it. A clean console proves nothing.
- Open generated files before calling them checked.
