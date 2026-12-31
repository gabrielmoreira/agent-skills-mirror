# Touch and overflow rules

- **Tooltips do not work on touch.** There is no hover. For anything a touch user needs, use a popover that opens on
  tap and closes on a second tap or outside tap. Keep tooltips for extra hints only.
- **No-wrap labels clip.** Shared buttons with `white-space: nowrap` clip or overflow in narrow containers. Test the
  longest real label in the narrowest container the button is used in. Allow wrapping or shorten the label.
- **A two-pixel horizontal overflow is a structural bug.** Do not hide it with `overflow-x: hidden` on the body. Find
  the element that is wider than its parent (check each element's right edge against the viewport) and fix it.
- **Side-by-side columns end on the same line.** When columns sit next to each other, their bottoms align. Use a grid
  with equal row height or stretch alignment, not a fixed height.
- Test touch rules at 390 and 412 px wide with touch emulation on.
