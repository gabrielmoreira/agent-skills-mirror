# Motion graphics and type

Pieces drawn from scratch: cards, type, stats, logos and end cards, moved on the frame. The files under `motion/` and
`craft/` are copies of raea's craft guides (`raea guide NAME` prints the same text); [motion.md](motion.md) is the
overview with the core rules every composition keeps, so read it first.

## Which file to open

| You are... | Open |
|---|---|
| asked for a template, an effect or a preset, "something from remocn" (or snapcn), or a known kind of app screen moving: a chat box or composer, an AI prompt, a terminal, an agent at work | the library first: `raea make component list WORDS` in the person's words, `raea make component show NAME` for when to use it and its props, then `add` it ([components.md](components.md), "A template, an effect, a branded screen") |
| starting a file: its size, its compositions, one piece in several shapes | [motion/compositions.md](motion/compositions.md) |
| cards, stacks, type sizes, fonts, a headline over footage | [motion/layout.md](motion/layout.md) |
| entrances, exits, counters, push-ins: anything that moves | [motion/animating.md](motion/animating.md) |
| colours, faces and sizes from the brand kit (every piece needs it) | [motion/brand.md](motion/brand.md) |
| media files, logos, imports, `staticFile` | [motion/assets.md](motion/assets.md) |
| when things happen and for how long | [motion/timing.md](motion/timing.md) |
| type that reads badly, a layout that's crowded, motion that's dead or busy | [craft/verbs/typeset.md](craft/verbs/typeset.md), [craft/verbs/layout.md](craft/verbs/layout.md), [craft/verbs/animate.md](craft/verbs/animate.md) |

## The verbs

- `raea brand DOMAIN` (HEADLESS) writes the kit from the brand's site: brand/brand.css, brand.json, BRAND.md and the
  logos. Run it first when the brief names a brand.
- `raea make component list WORDS` (HEADLESS) searches the library (several hundred components, from remocn, snapcn and
  React Video Editor's templates) by what a piece is for and how people ask for it: `list composer`, `list "chat
  input"`, `list "AI prompt"`, `list terminal`, `list template`, `list text/reveal`. `raea make component show NAME`
  says what it draws, when to use it and when not, and its props with their defaults (`--json` for either); `raea make
  component add NAME` copies it into components/, yours to change; `--shared` puts it in the workspace's
  shared/components/ for every project to import as `@shared/components/NAME`. `raea part` is the old name.
- `raea render EDIT.tsx --at A,B -o frames/` for stills to look at; `--alpha` for transparent PNGs to overlay in
  another editor.

## Checks

Every render checks itself once as it ends (`raea check`); [motion/rendering.md](motion/rendering.md) for the check and the quality an
export of type needs (`--quality master`).
