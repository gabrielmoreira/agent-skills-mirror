# Motion and charts that stay light

## Reduced motion
- Respect `prefers-reduced-motion`. Show the settled final frame, not a blank or a mid-animation frame.
- Test with reduced motion on in every screenshot run.

## No JavaScript
- Where the site promises it, the page still shows the finished drawing without scripts. Render the final state in
  HTML or SVG and animate on top.

## Performance
- Pause animations and canvas loops when the element leaves the viewport (use an intersection observer).
- Cap the canvas device pixel ratio (for example at 2). Lower it on very large canvases or stacked layers.
- Prefer CSS transforms and opacity. Avoid animating layout properties.
- No motion on page load for content the reader needs to read first.

## Charts
- Labels at or above the site's minimum text size, in every tone.
- Colour is never the only way to tell series apart. Add labels, patterns or direct annotations.
- Keep the accent colour for the one thing the chart wants the reader to see.
- Provide a short text summary near the chart for screen readers and for search.

## Checks
- A test that the chart shows its final, static state when reduced motion is on.
- A test that the loop stops when off screen.
- A test that labels meet the minimum size.
