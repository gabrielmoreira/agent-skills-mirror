# Names for fixes a reviewer can verify

Use the term that describes what the user saw. Include the screen, the trigger, what changed and the check you ran. When you have only source code, leave the runtime result unverified.

## Metric provenance

A number needs a source, a unit and a time window. A hard-coded “99.99% uptime” or “12,340 active users” deserves a source check [`invented-stat`]. It may be a published historical result. Ask where it came from before calling it invented.

- Trace the figure to a query, dated report or clearly labeled sample. Keep sourced figures and contractual targets.
- For a live metric, change one input and compare the result against the underlying rows. Disconnect the data source. An unknown total must not silently become zero.
- A useful finding reads “The uptime tile stays at 99.99% during an outage. Read it from the monitoring feed and show when it was last updated.”

## Live status

A dot can mean a connection is active, a row is unread or simply that the designer wanted color [`status-dot`]. Check which event controls it. A green glyph beside a literal “Live” is a review hint. The scanner cannot determine whether a parent hides the whole badge.

- Stop the feed, reconnect and watch the label. A cached reading can keep its timestamp. A disconnected feed should stop claiming it is live.
- Keep meaningful indicators with text or a distinct shape. Remove decoration when it adds no information. Avoid announcing every poll to a screen reader.

## Keyboard activation

A pointer target needs a keyboard path [`clickable-div`]. A landmark such as a navigation region describes a part of the page. Put a real link or button inside it for the task.

- Tab to the action and check visible focus. Enter follows a link. Enter and Space activate a button once each. Verify focus returns after dismissing any dialog.
- Keep a delegated handler when the child control already provides the same keyboard action. Inspect composite widgets in the running app. An ARIA role by itself adds no keyboard behavior.

## Pinch zoom

A drag surface may need local gesture handling. Applying `touch-none` or `touch-pan-y` to the root can prevent zoom across the page [`zoom-disabled`].

- Remove page-wide restrictions. Scope custom drag handling to the control that needs it. Check that the browser can still zoom outside that area.
- On a touch device, zoom a ticket or receipt, then reach its primary action. Separately check a 320 CSS pixel viewport and enlarged text for clipped controls. Record device results only when tested.

## Reusable review prompt

> Pick one screen and one task. Trace each prominent number and status to its source. Test the main action by keyboard and at a narrow width. Keep verified claims, meaningful controls and the original task data. For each issue, show the triggering input, the smallest fix and a check that would fail before it. Distinguish observed results from checks that still require a device.
