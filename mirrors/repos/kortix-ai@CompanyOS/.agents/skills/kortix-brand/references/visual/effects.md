# Effects

Radius, borders, elevation, glass, selection and the other surface effects. Values live in `visual-system.json` (keys `radius.*`, `elevation.*`, `effects.*`).

## Pass 1: name the surface

**Rule.** Ask first: is the surface in page flow, or does it float above the page? In-flow surfaces get a border and no shadow. Floating surfaces get a shadow and a hairline border. — *Why:* this one question decides elevation, radius and background token. — *Where:* app, marketing, mobile (sheets). — *When silent:* if it scrolls with the page, it is in flow. If it can cover other content, it floats.

## Radius

`--radius` is the root (`radius.base`). The ladder derives from it.

The ladder copies the reference sheet exactly (D56, 2026-12-11): every step is an offset from `--radius` (10px, the `xl` step), so a host that sets `--radius` moves the whole ladder.

| Class | Key | Px | Surface |
| --- | --- | --- | --- |
| `rounded-xs` | `radius.web.xs` | 2 | Hairline marks: progress ends, tiny swatches. |
| `rounded-sm` | `radius.web.sm` | 4 | Kbd, chips inside a control, small tags. Bare `rounded` is the same 4px. |
| `rounded-md` | `radius.web.md` | 6 | Rows inside a floating panel (menu, select, command items), status tiles, the segmented chip. |
| `rounded-lg` | `radius.web.lg` | 8 | **The default: buttons, inputs, textareas, select triggers, tabs, toggles, sidebar rows, panels, rows and tables in page flow.** |
| `rounded-xl` | `radius.web.xl` | 10 | Floating panels: dropdown, popover, hover card, select and command content. |
| `rounded-2xl` | `radius.web.2xl` | 12 | Cards, dialogs, the composer. |
| `rounded-3xl` | `radius.web.3xl` | 16 | Large media and sheets: the app ceiling. |
| `rounded-4xl` | `radius.web.4xl` | 20 | Marketing surfaces only. |
| `rounded-5xl` | `radius.web.5xl` | 24 | Marketing surfaces only. |
| `rounded-full` | none | pill | Pills: badges, avatars, pill buttons. |
| `rounded-none` | 0 | 0 | A flush seam inside a disclosure. |

**Rule.** Default to `rounded-lg`. If unsure, it is `rounded-lg`. — *Why:* one default makes the product read as one hand. — *Where:* app, marketing. — *When silent:* `rounded-lg`.

**Rule.** Nest rounding only when it is concentric: inner radius = outer radius minus the inset. Otherwise the child is flush (`rounded-none`) or the parent is not rounded. — *Why:* a track `rounded-lg` with 2px padding gives a chip `rounded-md`. A panel `rounded-xl` with `p-1` gives a menu row `rounded-md` (`menu-recipe.ts`, `tabs.tsx`, D4b, #8286, #8419). A non-concentric nest shows a lopsided gap at the corners. — *Where:* app, mobile. — *When silent:* do the subtraction. If it gives a radius that is not on the ladder, make the child flush.

**Rule.** Write no `rounded-[…]`. Two forms are legal: `rounded-[inherit]` and `rounded-[calc(var(--radius)-N)]` for a concentric inset that no step fits. — *Why:* bracket radii drift. Existing ones are debt; add none. — *Where:* app. — *When silent:* the nearest step.

**Rule.** Write `rounded-sm`, not bare `rounded`: both are 4px, and the named step reads as the ladder. — *Why:* one name per step. — *Where:* app. — *When silent:* `rounded-sm`.

**Rule.** Round a WebGL art pane's own outer corners. — *Why:* the container clip does not reach a canvas (#8491). — *Where:* app. — *When silent:* see `graphic-elements.md`.

## Elevation

Web has three shadow steps: `shadow-xs`, `shadow-sm`, `shadow-md`. They are the smooth layered stacks of shadow-plugin 2.1.1 (MIT, shadow.floriankiem.com), copied as values into `packages/ui/src/styles/theme.css`; the plugin is not installed and no `smooth-shadow-*` class is needed for them. `shadow-lg`, `shadow-xl` and `shadow-2xl` do not exist: the theme sets them to `initial`, so the class emits nothing.

| Step | Use |
| --- | --- |
| none, border only | **Panels, rows, tables, cards. Anything in page flow is flat.** |
| `shadow-xs` | Dropdowns, selects, popovers, hover cards (`FLOATING_PANEL_SURFACE` in `menu-recipe.ts`). Chips, slider thumbs, the raised segmented chip (`tabs.tsx`, D4j). |
| `shadow-sm` | Sticky bars. |
| `shadow-md` | Modals, sheets, the command palette. |

**Rule.** Elevation means "floats above the page". If it sits in flow, give it a border. — *Why:* shadow on a flat card is decoration, and "pop" is not a requirement. — *Where:* app, marketing. — *When silent:* border only.

**Rule.** Pair an overlay shadow with the hairline border: `bg-popover border shadow-xs`. — *Why:* in dark mode a drop shadow is invisible on black, so the hairline draws the edge. — *Where:* app. — *When silent:* both.

**Rule.** Use no step above `md`, and add no new shadow class. — *Why:* three steps are the whole ladder (Jay, 2026-11-25). — *Where:* app, marketing. — *When silent:* `shadow-md`.

**Rule.** Never write `dark:shadow-*` or `shadow-[…]` when a step fits. — *Why:* steps keep depth consistent across themes. `command.tsx` ships one bracket shadow today; treat it as debt. — *Where:* app. — *When silent:* the step above or below.

## Borders

**Rule.** Draw every border with the bare `border` class (or `border-t|b|x|…`, `divide-*`): the global border, 0.8px in `border-border`. Write no explicit width (`border-[1px]`, `1px solid`). There is no emphasis border: `border-strong` is removed (Jay, 2026-12-04), and a selectable row, a linked card and the chat composer all take the global border. — *Why:* one line weight and one color read as one system; the global border is `--border` mixed 17.5% toward `--background`, so every line on the screen is the same weight (Jay, 2026-12-04). A browser draws a border in whole device pixels, rounded down, never less than one: on a 2x screen 0.8px draws as 0.5px and 1px as 1px; on a 1x screen both draw as 1px. — *Where:* app, marketing, deck, image. — *When silent:* `border`. Both are defined in `packages/ui/src/styles/theme.css` (`--default-border-width`, `--color-border`). Color rules are in `color.md`.

**Rule.** Raise the segmented chip, do not outline it twice: it is `bg-popover` with `ring-1 ring-border` and `shadow-xs`. It is "raised, not bordered" (`tabs.tsx`, #8286). — *Why:* the chip reads as the selected thing in both themes. — *Where:* app. — *When silent:* copy `tabs.tsx`. Underline tabs stay for primary section tabs. A vertical rail is never segmented.

## Tabs, fields and menus at a glance (D4j, D4a)

- A field is `bg-popover` + `border` + `rounded-lg` (`input.tsx`). `variant="popover"` is deprecated and ignored.
- The default horizontal `TabsList` is a segmented control: a `bg-muted` track with 2px padding and a raised chip.
- A menu panel is `rounded-xl`, the rows are `rounded-md`, the separator is `bg-border`. It opens and closes with no animation (`motion.md`).
- A count uses `Badge size="tabular"`: a neutral fill, `tabular-nums`, `min-w-5`.

## Glass, blur, gradient

**Rule.** Keep app chrome flat. Use a decorative gradient nowhere outside an art module. A fade between a token and `transparent` at a scroll edge is functional and legal. — *Why:* "Kortix is flat." The GitHub social preview uses a gradient wordmark, which the flat rule rejects. — *Where:* app, marketing, mobile, image. — *When silent:* no gradient.

**Rule.** Use no backdrop blur on an in-flow surface. — *Why:* blur on a panel "floating over the page" reads as a second layer (#7087). — *Where:* app. — *When silent:* `bg-background` + border.

**Rule.** Use `liquid-glass` only through its utility (`effects.liquid-glass`). Mix with `transparent` so `backdrop-filter` shows through. In dark, use the 1px inset rim in place of the drop shadow. — *Why:* a drop shadow is invisible on black (`why_dark_differs`). — *Where:* app, over imagery or wallpaper only. — *When silent:* do not use it.

**Rule.** Never blur, transform or filter text that the user is reading. A reveal on streaming text is opacity only. — *Why:* blur re-rasterizes every frame. A `blur(20px)` on the page root "occupied exactly the moment the user was waiting to read" (b29c8d7363). — *Where:* app, mobile. — *When silent:* fade opacity.

## Selection, disabled, press

- **Selection** is ink, not blue: `effects.selection` mixes `--primary` into transparent. Do not restyle `::selection`.
- **Disabled** is `disabled:opacity-50` + `disabled:pointer-events-none` (`effects.disabled_opacity`). Never swap to a muted color.
- **Press** scale and feedback are in `motion.md` (`effects.press.*`).
- **Hover** moves no layout. Rule in `motion.md`.

## Per surface

| | app | marketing | mobile | deck | image | email | CLI |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Radius | `rounded-lg` (8px) default | up to `rounded-5xl` (24px) | own steps: 6 / 8 / 10; `xl` = 12, `2xl` = 16 | `rounded-md`, thin border, `bg-card` panels | one corner family | buttons and chips as shipped; round chip is a pill | none |
| Elevation | overlays only | previews may use `shadow-2xl` | bottom sheets and dialogs on `bg-popover` | none | soft and subtle | none | none |
| Border | 1px `border-border` | same | hairline only where a rule says so | 1px `border-border` | 1px | 1px `border` token hex | none |
| Gradient | none | none decorative | none (art only) | none | none | none | none |
| Blur and glass | none | none | native sheets only | none | none | none | none |

## Rationalization table

| Thought | Reality |
| --- | --- |
| "A subtle shadow makes the card pop" | In-flow surfaces are flat. "Pop" is not a requirement. |
| "`rounded-3xl` looks more modern" | It looks like a different product. `rounded-lg` for a control, `rounded-2xl` for a card. |
| "The inner box needs a radius too" | Only if it is concentric. Else flush. |
| "A gradient adds depth" | Kortix is flat. Depth is a surface step. |
| "Backdrop blur will unify the panel" | A tinted blurred panel reads as a second layer. |

