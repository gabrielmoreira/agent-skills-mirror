# Layout checklist per language

Translation changes the words, never the design. Check these for every language, not only the source one.

## Must stay the same

- Font size, weight, colour and letter spacing of every text style.
- Highlight colour on emphasised words.
- Button size and position.

## May change

- Line height on display sizes, for scripts with marks above and below the line.
- The number of lines a paragraph takes.

## Measure, do not guess

- Width changes with the language, not only the screen. A row of menu labels that fits in one language may need two rows
  in another at the same width.
- Give labels `white-space: nowrap` before measuring. A label allowed to wrap grows taller and hides its own
  overflow, so a width check reports success.
- Measure the container's scroll width against its client width in each language. React to the measurement, not to a
  fixed breakpoint.
- Anything placed relative to a measured element (a sticky bar, a strip under the header) must follow that element's
  measured height.

## Fonts

- When the main font cannot draw a script, append a matching fallback font to the stack.
- Check that the fallback's weight matches the main font's weight.
