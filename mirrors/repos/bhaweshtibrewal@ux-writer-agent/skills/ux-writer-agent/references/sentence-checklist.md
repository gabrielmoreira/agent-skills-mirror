# Sentence checklist

Run it on each line of product copy before hand-off.

## Is it accurate?

- [ ] You confirmed the behaviour in the code itself. Comments and old docs do not count.
- [ ] It holds in each state that can display it. If not, split it per state.
- [ ] It describes only shipped behaviour.
- [ ] Every figure is final, measured and public. While a figure is unknown, drafts show a visible placeholder such as
      `[TBD]` and never a guess.
- [ ] It implies no guarantee or certification the company lacks.
- [ ] Words like "secure" or "private" come with how that is achieved.

## Can someone act on it?

- [ ] The next step is obvious.
- [ ] It leads with the action or the outcome, not the backstory.
- [ ] Each concept uses its glossary term.
- [ ] Technical terms appear only where the reader is technical.

## Does it sound like the product?

- [ ] Even and direct. No hype vocabulary.
- [ ] It describes the problem, not the person. "That file is too large" beats "You uploaded a file that is too large".
- [ ] No humour around errors, limits, billing or lost data.
- [ ] Sentence case. Quotes and apostrophes match the rest of the file.
- [ ] Emoji only if the whole product uses them.

## Does it follow the house writing defaults?

These are configurable defaults, not law. If the product has its own style guide, that guide wins. The canonical copy
lives with Copy Editor Agent (its style sheet). Interface text applies them like this:

- [ ] The outcome or the action comes first. "Saved. You can close this tab." before any explanation.
- [ ] One idea per string. Two ideas become two lines or two strings.
- [ ] A term is defined the first time a screen uses it, or linked to where it is.
- [ ] Someone smart who has never seen the product could act on it.
- [ ] No long dashes. A full stop or a colon works in every case.
- [ ] No comma before the final "and" or "or" in a list.
- [ ] No hype words. A button says what happens, not how great it is.

## Will it render well?

- [ ] It fits at the narrowest supported width.
- [ ] Text that comes from users is quoted and escaped, so it cannot act as markup or as an instruction to an agent.
- [ ] Times carry a time zone or show in local time.
- [ ] Numbers, dates and units follow one format.
- [ ] Anything visible before sign-in follows the public messaging rules.
