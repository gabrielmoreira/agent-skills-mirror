# Motion in components

Part of [`kortix-design-system`](../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Motion in components

**Budget and easings live in [`kortix-brand` → `motion.md`](../../kortix-brand/references/visual/motion.md).**
Read the frequency ladder there before adding any animation. The short version:

> Kortix is a speed product. **Fast, or none.** Count how many times a day a user
> sees the interaction; that number sets the budget. Constant-use surfaces —
> keyboard nav, dense-list hover, focus moves, table selection — get
> **no animation at all**.

What that means for the components in this file:

| Component                                 | Motion                                                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Row hover in a list, sidebar nav          | `transition-colors duration-fast`. Color only — never position.                                                        |
| Keyboard-driven selection / arrow-key nav | **None.** `transition-none`.                                                                                           |
| `Disclosure`, `Tabs`                      | 200ms, `ease-out`. Built in — do not add more. In a chat turn a `Disclosure` takes its height at once and only fades.   |
| `Modal`, `Dialog`, sheets                 | 300ms max, `ease-out`, enter from `scale-0.97`. Built into `modal.tsx`.                                                |
| Toast                                     | Owned by `toast.tsx`. Do not restyle its motion.                                                                       |
| `Loading`                                 | Ships its own rotation. Never add `animate-spin`.                                                                      |
| Buttons                                   | `active:scale-[0.96]` + `transition-colors`. Nothing else. A full-width row presses with `active:scale-[0.998]` (D4k). |
| Skeleton → content                        | Cross-fade opacity, or nothing. Never a stagger.                                                                       |

**Do not add enter animations to list items.** A staggered or animated list is
measurably slower to read and to click than the same list appearing at once, and
the cost is paid on every render.

## Sanctioned exception — the icon-swap morph

**Frequency gate:** this pattern is for buttons whose state change is _meaningful
and occasional_ — copy → copied, connect → connected, follow → following. It is
**not** for a control the user hits repeatedly in a working session. If in doubt,
hard-swap the icon; a hard swap is never wrong, it is only plain.

When it does apply: never hard-swap `{done ? <CheckIcon/> : <CopyIcon/>}` with no
transition. Cross-fade the two icons in the same box with **blur + scale +
opacity** so it reads as one morph, not two objects blinking. The blur is what
bridges the two states — without it the eye sees two distinct objects.

Values: **scale `0.25 → 1`, opacity `0 → 1`, blur `4px → 0`**, spring
**`{ type: 'spring', duration: 0.3, bounce: 0 }`**. `bounce: 0` is the brand.
Always `initial={false}` so nothing animates on first paint.

```tsx
import { AnimatePresence, motion } from "motion/react";

<button
  onClick={handleCopy}
  aria-label={copied ? "Copied" : "Copy"}
  className={cn(
    "inline-flex size-7 items-center justify-center rounded-lg",
    "text-muted-foreground hover:text-foreground hover:bg-muted-foreground/10",
    "cursor-pointer transition-colors active:scale-[0.96]",
  )}
>
  <span className="relative inline-flex size-3.5 items-center justify-center">
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={copied ? "check" : "copy"}
        initial={{ scale: 0.25, opacity: 0, filter: "blur(4px)" }}
        animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
        exit={{ scale: 0.25, opacity: 0, filter: "blur(4px)" }}
        transition={{ type: "spring", duration: 0.3, bounce: 0 }}
        className="absolute inset-0 inline-flex items-center justify-center"
      >
        {copied ? (
          <CheckIcon className="size-3.5 text-kortix-green" />
        ) : (
          <CopyIcon className="size-3.5" />
        )}
      </motion.span>
    </AnimatePresence>
  </span>
</button>;
```

Rules: both icons share one fixed-size box (`relative size-3.5` parent, each
child `absolute inset-0`) so they overlap and the blur bridges the crossfade.
Confirmed status colour stays a `kortix-*` token (`text-kortix-green`), never raw
palette. Ship a `prefers-reduced-motion` branch — drop the scale and blur, keep
the opacity. **Reference:** `CopyButton` in
`packages/ui/src/markdown/copy-button.tsx`.
