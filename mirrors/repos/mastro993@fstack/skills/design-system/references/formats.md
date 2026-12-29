# Formats

The project's own location and template win.

## Spec

```md
# Design system

## Summary
What the module is, where it lives, and what changes for people building UI, in three or four sentences.

## What exists
The stack and UI libraries, the current module or its absence, and the spec files, with paths.

## Critique
Each finding about the current module: the problem, its evidence (`file:line`), and the change.

## Direction
Only when the look was open: the pick, its references, and what it sets.

## Docs
The exact text of `DESIGN.md` or of each approved change, the token changes, and other pages to
correct, each with the slice that writes it. Changes the user declined, and why.

## Module
Location, the flat layout, how tokens flow from `DESIGN.md` into code, and the dependency rule.

## Catalog
| Component | Tier | Props and variants | Tokens | Absorbs | Composes |
| --- | --- | --- | --- | --- | --- |
| Button | atom | `variant: primary \| secondary \| ghost`, `size: sm \| md`, `loading` | `primary`, `rounded.md`, `label-md` | 2 duplicates, 14 inline buttons | — |

## Opportunities
Every opportunity by kind, each occurrence as `file:line`, and the component or token that absorbs it.
Opportunities left out, with the reason.

## README outline
The module README's sections, per the README format below.

## Slices
In build order. Each: the components it delivers, the call sites it migrates, its acceptance checks,
and what it depends on.

## Open questions
Ideally none. Anything here blocks the slice that needs it.
```

## Component header

The tier and one line on what it is for, in the language's doc comment:

```tsx
/**
 * Molecule: a labeled text input with its hint and error.
 */
export function TextField(props: TextFieldProps) {
```

## README

The module's `README.md`:

- **What it is**: one paragraph, and a link to `DESIGN.md` as the source of truth for the look.
- **Explore**: how to see the components (the catalog command, when the project has one; otherwise the catalog table and the tests), and where each file lives.
- **Catalog**: one table per tier (atoms, molecules, organisms), each row the component, what it is for, and its main props.
- **Tokens**: where they come from, how to change one (`DESIGN.md` first, then regenerate or update the token file), and how components read them.
- **Rules**: plain props in, no app imports, no raw values, the allowed dependencies, a tier on every component.
- **Add or change a component**: check the catalog for an existing one, pick its tier, write it with its test, add it to the catalog, and lint `DESIGN.md` when tokens changed.
- **Test**: the command and what every component's test covers (renders, variants, states, keyboard, labels).

## Sub-issue

In What to build, each design-system sub-issue names its components and the call sites it migrates by their entries in the parent's Catalog and Opportunities. It adds these acceptance criteria:

```md
- [ ] Each component renders and is tested in isolation, covering its variants and states.
- [ ] Every listed call site uses the module, and no raw value remains at those sites.
- [ ] The module README's catalog lists the new components.
```
