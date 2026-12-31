# Current-versus-proposed decision pages

Use one for any change people will see.

## Layout

1. One row per decision.
2. Current on the left, proposed on the right, drawn at the same size with the same content.
3. Real pixels: current from production, proposed from a local branch, both captured headless at desktop and phone
   widths.
4. Each row carries Take, Keep and Mix controls, one line on what it costs and one on what is lost by not taking it.
5. Code goes in a small caption, never in the main panel.
6. A copy-out summary at the foot, so the decider can paste back "1 Take, 2 Keep".

## Practical notes

- Browsers blank embedded `file://` frames. Either the page works from the file system with images, or you run a
  local static server.
- Tell the decider in one line that a page will open before it opens.
- Comparing two full pages? Add synced scroll and a shared play control for motion.
- Keep a dated notes file in the same folder and record the pick with its date.

## Option rules

- Two to four options. One is often "keep current".
- Same content in every option, so differences are only design.
- Each option must be buildable with the system, or flagged as needing new components.

## Starter page

`assets/decision-page.html` is a minimal working page: one row per decision, current and proposed side by side,
Take, Keep and Mix buttons and a summary to copy out. Replace the image paths with real screenshots.
