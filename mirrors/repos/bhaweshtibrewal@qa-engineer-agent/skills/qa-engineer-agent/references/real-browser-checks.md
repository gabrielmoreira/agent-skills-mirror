# Real-browser checks

Bugs real users hit first: phone layouts, blank sections and stale cached frames. Run these on every page the plan
touches, in a headless browser with a fresh throwaway profile.

## 1. Cold load

- Load each page once with no query parameters and no warm cache. A frozen frame, a cached build or a parameter that
  skips an intro can hide a bug.
- Record the build or commit the page reports, if it shows one, so you know which version you saw.

## 2. Hidden-by-default sections

- Sections that start hidden and appear through script (on scroll, after a timer) must not go blank if the script
  fails.
- Force a JavaScript error (block one script file in the browser, or throw in the console before load) and reload.
- Pass: every section still shows its content. Fail: a section stays empty or invisible.

## 3. Two phone widths

- Check at 390 px and 412 px wide. Load the page in an iframe harness of that width, or set the viewport.
- Look for: text clipped or cut off, horizontal scroll, overlapping elements, buttons too small to tap, columns that
  should stack but do not.
- Measure horizontal overflow: the page's scroll width must equal its client width.

## 4. Record

- One record section per page.
- Each finding gets a screenshot with the problem area boxed (an outlined rectangle drawn on the shot).
- Name the shot `<page>-<width>-<finding>.png`.
