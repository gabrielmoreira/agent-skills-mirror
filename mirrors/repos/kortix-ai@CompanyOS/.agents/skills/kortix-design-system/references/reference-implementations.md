# Reference implementations

Part of [`kortix-design-system`](../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Where components live: `@kortix/ui`

- **One component source.** Every primitive is in `packages/ui` (`@kortix/ui`):
  `packages/ui/src/primitives/<name>.tsx`, helpers in `packages/ui/src/lib/`,
  hooks in `packages/ui/src/hooks/`, the session thread in `packages/ui/src/session/`
  (`@kortix/ui/session`). `apps/web`, Kortix Apps, the white-label demo and SDK hosts
  render the same files (decision K9 in [`decisions.md`](../../kortix-brand/references/decisions.md)).
- **Import the package path.** apps/web imports `@kortix/ui/<name>` for a primitive
  and `@kortix/ui/<entry>` (`session`, `files`, `workspace`, …) for a module. apps/web
  has no re-export shims: `tests/unit/web-no-ui-shims.test.ts` fails on a file that only
  re-exports `@kortix/ui`. Edit the component in `packages/ui`.
- **Mock the file the import resolves to.** bun mocks by resolved file:
  `mock.module('@kortix/ui/<name>')` reaches the primitive for apps/web and for the
  package files that import it relatively. A barrel import (`@kortix/ui`,
  `@kortix/ui/session`) loads every module of the barrel, so a partial mock of one of
  them must keep the module's other exports:
  `const real = await import('@kortix/ui/button'); mock.module('@kortix/ui/button', () => ({ ...real, Button: Stub }))`.
- **A new primitive** goes in `packages/ui/src/primitives/` with relative imports
  only (never `@/`, never `next/*`, never an app store), then
  `pnpm --filter @kortix/ui gen-exports`. apps/web imports it as `@kortix/ui/<name>`.
  Copy for the user goes through `useUiStrings()`; a link goes through
  `useUiLink()`. `npx shadcn add <x>` in `apps/web` writes into
  `apps/web/src/components/ui/` (`apps/web/components.json`): move the file to
  `packages/ui/src/primitives/`, rewrite its imports to relative paths, and import it
  from `@kortix/ui/<name>`.
- **Outside `apps/web`** (a Kortix App, an SDK host): follow the package skill,
  [`packages/ui/skills/kortix-ui/SKILL.md`](../../../../packages/ui/skills/kortix-ui/SKILL.md).
  A dashboard or App over Kortix sessions:
  [`references/custom-dashboard.md`](../../../../packages/ui/skills/kortix-ui/references/custom-dashboard.md).
  `kit.css` (`k-*` classes) is only for plain HTML without React.

## Reference implementations — customize section views

**Read the closest match before building any new screen.** Paths are written in
full; the customize views live in `packages/ui/src/customize/`.

| File                                                                        | Pattern to copy                                                                                                                                                               |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`packages/ui/src/customize/sections/component/section-wrapper.tsx`**      | Section shell: title left, action right, `max-w-2xl`, responsive header                                                                                                       |
| **`packages/ui/src/customize/agents/agents-page.tsx`**                      | Config entity list: search → rows → detail aside with `Badge`, `ButtonGroup` + `Hint`, toasts                                                                                 |
| **`packages/ui/src/customize/skills/skills-page.tsx`**                      | Capability page in `CapabilityPageShell`; `EmptyState` with a docs link                                                                                                       |
| **`packages/ui/src/customize/project-settings/project-settings-page.tsx`**  | Form sections: `Label` header → `bg-popover rounded-lg border px-4 py-5` panel; `Disclosure` for experimental; danger zone as neutral bordered row                            |
| **`packages/ui/src/customize/sections/view/secrets-view.tsx`**              | `Table` + `TabsList size="xs"` filters + **`Modal`** forms + `DropdownMenu` row actions                                                                                       |
| **`packages/ui/src/access/access/access-row.tsx`**                          | Entity rows, `UserAvatar`, `InlineMeta` — the single row used by every access surface                                                                                         |
| **`packages/ui/src/workspace/review/review-detail.tsx`**                    | Tinted `size-9` icon tile (`bg-kortix-green/15` and `bg-kortix-orange/15`), `Badge size="sm"` verification chips                                                              |
| **`packages/ui/src/workspace/sessions/project-sessions-view.tsx`**          | `TabsList size="xs"` filter tabs                                                                                                                                              |
| **`packages/ui/src/customize/sections/view/channels-view.tsx`**             | `Table` for integrations, `Modal` for connect flows, `Alert` for connected state                                                                                              |
| **`packages/ui/src/internal/tunnel/computer-connect.tsx`**                  | Split art modal (beams art beside the content), pinned `lg` actions, one copy button that swaps to a check in place (#8491)                                                   |
| **`packages/ui/src/markdown/setup-links/connector-handshake.tsx`**          | Handshake tile: a catalogue logo fills its tile, a drawn mark takes one hairline (one boundary per tile, #8421)                                                               |
| **`packages/ui/src/primitives/tabs.tsx`**                                   | Segmented `TabsList` (the default): recessed track, raised chip, concentric radii, `p-[2px]` pixel snap (D4b, D4c)                                                            |
| **`packages/ui/src/primitives/menu-recipe.ts`**                             | Menu row grid; `MENU_PANEL_STATIC` and `FLOATING_PANEL_SURFACE` are instant, `MENU_PANEL` and `FLOATING_PANEL` are for the hover card (D4a)                                   |
| **`apps/web/src/components/projects/project-pending-screen.tsx`**           | The page-level loading mark (D4h)                                                                                                                                             |
| **`packages/ui/src/primitives/dot-matrix/session-dot-matrix.tsx`**          | The session busy mark (D4f)                                                                                                                                                   |
| **`packages/ui/src/primitives/empty-art.tsx`**                              | The empty state art of a tab, a folder or a list, composed in `packages/ui/src/workspace/spaces/space-links.tsx` (D14)                                                        |
| **`packages/ui/src/primitives/pixel-kortix-mark.tsx`**                      | The pixel Kortix mark (D4g). Not an empty-state art for a tab, a folder or a list (D14)                                                                                       |
| **`apps/web/src/features/workspace/command-palette.tsx`**                   | Instant palette, `PaletteEmpty` one-line empty state                                                                                                                          |
| **`apps/web/src/app/[locale]/(public)/(marketing)/design-system/spec.tsx`** | The Spec grammar: `Spec` (name, info icon, source), `SpecRow` (label column + thing), `SpecGrid` / `SpecCell` (parallel states), `InfoHint` (the info icon with a hover card) |
| **`…/design-system/states-section.tsx`**                                    | The four states of a list and of an action, each with its primitive                                                                                                           |
| **`…/design-system/interaction-section.tsx`**                               | Hover (color only), press, focus, the glyph nudge, the icon swap, the info icon                                                                                               |
| **`…/design-system/token-map-section.tsx`**                                 | Job → class → token → live value; the measured twin of `references/token-map.md`                                                                                              |

**Shells:** `packages/ui/src/customize/shared/capability-page-shell.tsx` (`CapabilityPageShell`)
is the current shell for capability pages. The older `CustomizeSectionWrapper`
(`packages/ui/src/customize/sections/component/section-wrapper.tsx`) still backs the
`packages/ui/src/customize/sections/view/*` screens.

**Other references:** tinted-icon tiles → `packages/ui/src/customize/triggers/schedule-view.tsx`; sidebar → `packages/ui/src/workspace/sidebar/project-sidebar.tsx`; project home and its composer → `packages/ui/src/workspace/layout/project-home.tsx`; the wallpaper layer → `apps/web/src/components/ui/wallpaper-background.tsx`.
