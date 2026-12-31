# Kortix Mobile — UI conventions (READ FIRST, ENFORCE ALWAYS)

## Required version bump for agents

Every task that changes mobile app code, assets, dependencies, or native
configuration must include a mobile version bump before handoff or push:

```sh
node apps/mobile/scripts/set-version.mjs --next
```

Run it once per task, from the repo root, after syncing with `origin/dev`.
Do not bump again for each edit, test run, or review fix in the same task.
Documentation-only changes need no bump. Keep major and minor unchanged.
The first bump moves a single-digit patch into two digits. Examples: `1.6.2` →
`1.6.21`, `1.5.6` → `1.5.61` (`1.0.0` → `1.0.10`). Subsequent bumps
increment the patch numerically: `1.5.61` → `1.5.62` → `1.5.63`;
`1.6.29` → `1.6.30`. Use `--next` instead of choosing a patch, minor,
or major release. A new release line needs the user's instruction.

Commit all files printed by the command. It synchronizes Expo, iOS, Android,
and `runtimeVersion`. EAS continues to increment native build numbers.
Do not change the root `VERSION` or an SDK package version for mobile work.
Before the final push, fetch `origin/dev`. If its version differs from the
task's base version, sync first. Resolve version conflicts to `origin/dev`'s
version while preserving the task's other native changes. Use the explicit
version argument to synchronize all six fields if needed, then run `--next`
once. Compare version components as integers, never as text.

Each bumped runtime needs a new binary. OTA updates cannot reach binaries
with the previous runtime. Once the bump reaches `prod`, the existing
`mobile-store.yml` workflow builds on EAS, submits Android to Play production,
and submits iOS for App Review. JS-only changes also wait for that new binary.
This task does not authorize a production promotion or a manual submission.
See `BUILD_GUIDE.md` for the existing release workflow.

Once a day (04:23 UTC), `Mobile TestFlight` builds the mobile changes on `dev`:
an iOS-only build using the production API and the isolated
`testflight-production` update channel. It builds only when app files changed
since its last successful run. This path uploads to TestFlight without App
Review or public release.
Use `scripts/testflight-publish.mjs --dry-run` for its read-only preflight.

> **Also read `design.md` in this folder before building or restyling a
> screen.** This file says which primitive to use; `design.md` says how a
> screen looks — the settings-screen layout (`SettingsPage` / `SettingsGroup`
> / `SettingsRow`), button placement, auth screens, and exact values.

This app has a small, canonical set of UI primitives. Always use them. Never
re-implement, wrap, or hand-roll their behavior, and never repeat their
styling inline. If a primitive is missing a capability, extend the primitive
— do not work around it in a screen.

`components/ui/` is unmodified React Native Reusables (RNR) registry output —
19 files, no barrel, no capitalized filenames. `components/kortix/` is
Kortix-specific, built on top of `components/ui/`. **There is no
`@/components/ui` barrel.** Import direct paths only, e.g.
`@/components/ui/button`, `@/components/kortix/avatar`.

## Canonical UI primitives — `components/ui/` (RNR registry, 19 files)

| Need | Use ONLY | Never |
| --- | --- | --- |
| Any text | `@/components/ui/text` → `<Text variant="…">` | raw `<Text>` from `react-native`, or repeating `font-roobert text-[..px] text-…` |
| Any button / pressable action | `@/components/ui/button` → `<Button variant="…" size="…">` | raw `<Pressable>`/`<TouchableOpacity>` styled as a button |
| Single-line text field | `@/components/ui/input` → `<Input>` | raw `<TextInput>` |
| Multi-line text field | `@/components/ui/textarea` → `<Textarea>` | raw `<TextInput multiline>` |
| Field label | `@/components/ui/label` → `<Label>` | ad-hoc label `<Text>` with custom size/weight |
| Icons | `@/components/ui/icon` → `<Icon as={XIcon} />`, or `<XIcon />`, with icons from `@/lib/icons` — see **Icons** below | importing `phosphor-react-native`, `lucide-react-native`, or `@expo/vector-icons`; ad-hoc svg in screens |
| Dialog (centered overlay) | `@/components/ui/dialog` → `<Dialog>` + parts | custom centered overlay, raw `Modal` |
| Confirm (Cancel · action) | `useConfirmDialog()` from `@/components/kortix/confirm-dialog` (the native alert on iOS, an `AlertDialog` on Android); `PendingConfirmDialog` when the action's failure must show in the confirm; `@/components/ui/alert-dialog` only for a dialog with its own content (a text field, a list) | custom confirm overlays; a hand-built `AlertDialog` for a plain confirm |
| Badge | `@/components/ui/badge` → `<Badge variant="…">` | ad-hoc pill `View` |
| Skeleton loading state | `@/components/ui/skeleton` → `<Skeleton>` | ad-hoc `animate-pulse` boxes — see also **Loading** rule below |
| Switch | `@/components/kortix/switch` → `<Switch checked onCheckedChange>`: native `UISwitch` on iOS, the registry `@/components/ui/switch` on Android (Jay, 2026-10-20) | importing `@/components/ui/switch` or RN `Switch` in a screen |
| Tabs | `@/components/ui/tabs` → `<Tabs>` + `TabsList` / `TabsTrigger` / `TabsContent` | custom tab bars |
| Select | `SheetSelectField` for sheet forms (iOS system menu; `AnchoredMenu` on Android); `SettingsSelectRow` for pick-one settings | custom picker menus |
| Popover | `@/components/ui/popover` → `<Popover>` + parts | custom anchored overlays |
| Progress | `@/components/ui/progress` → `<Progress>` | custom progress bars |
| Separator | `@/components/ui/separator` → `<Separator>` | ad-hoc `border-b` / hairline `View`s |
| Avatar (3-part composition) | `@/components/ui/avatar` → `<Avatar>` + `AvatarImage` / `AvatarFallback` | see **Avatar** section — most screens want `@/components/kortix/avatar` instead |
| Native-only animated wrapper | `@/components/ui/native-only-animated-view` → `<NativeOnlyAnimatedView>` | animating a view that must also render inertly on web |
| Context menu (long press, anchored to its trigger) | `@/components/ui/context-menu` → `<ContextMenu relativeTo="trigger">` + `ContextMenuTrigger` / `ContextMenuContent` / `ContextMenuItem` / `ContextMenuLabel` (Android; on iOS the user message menu, `turn/user-message.tsx`, is the system context menu: `NativeContextMenu` from the local module `modules/kortix-context-menu`, a plain UIKit container with `UIContextMenuInteraction` around the React Native bubble, Liquid Glass on iOS 26. A binary without the module keeps the RNR menu. Never `@expo/ui` `ContextMenu` + `RNHostView` around a transcript row: SwiftUI sized the row a pass late and broke the thread's layout twice — Jay, 2026-10-20) | a bottom sheet for a short action list on one element; `react-native-context-menu-view` (native module, absent in Expo Go) |

## Kortix-specific components — `components/kortix/`

| File | Purpose |
| --- | --- |
| `anchored-menu.tsx` | `AnchoredMenu`, `MenuRow`, `MenuLabel`, `MenuSeparator` — the one Android dropdown (selects, filters, the composer's `+`). iOS uses the system menu. |
| `row-tiles.ts` | `TILES`, `tileStyle` — Android's row tiles: 2dp apart, outer corners round, no hairlines. |
| `sheet-page.tsx` | The page a nested sheet becomes on Android. |
| `avatar.tsx` | The single-prop avatar most screens use (agent/model/thread/trigger/custom). See **Avatar** section. |
| `sheet.tsx` | `KortixBottomSheetModal`, `<Sheet>` bottom-sheet wrapper + `SheetHeader`/`SheetBody`, and the shared gorhom chrome — `SheetBackdrop`, `sheetHandleIndicatorStyle(isDark)`, `useSheetBackground()`. See **Bottom sheets** invariant below. |
| `native-sheet.tsx` | `NativeSheet` — `KortixBottomSheetModal` on iOS: the system sheet (`FormSheet`, react-native-screens) behind gorhom's ref. `NATIVE_SHEET_AVAILABLE` picks it per binary. See **Native sheet on iOS** below. |
| `sheet-parts.tsx` | The content parts of a sheet for both engines: `SheetScrollView`, `SheetView`, `SheetFlatList`, `SheetRawTextInput`, `SheetFooter`, `SheetTouchableOpacity`, `useInSheet`, `useSheetDismiss`. The ONLY place a content part comes from. |
| `SheetInput.tsx` | Canonical pill text field for inside a bottom sheet (wraps `SheetRawTextInput`: gorhom's `BottomSheetTextInput` in a gorhom sheet, `TextInput` in the native sheet). |
| `pill-input.tsx` | `PillInput` — the same pill on a plain `TextInput`, for full screens outside a sheet (the auth forms). Forwards its ref. Exports `usePillInputStyle`, the one source of the pill's look for both fields. |
| `pending-confirm-dialog.tsx` | `PendingConfirmDialog` — a confirm whose action runs a mutation; the caller decides title/description (an error replaces the question). Android: an `AlertDialog` that stays open while the action is in flight (Cancel and the system dismiss disabled). iOS: the native alert; it closes on the tap, and a failure shows it again with the error. Used by Archive workspace (`ProjectActions`) and Revert change request. |
| `full-window-overlay.tsx` | `FullWindowOverlay` — gorhom's iOS full-window overlay, `React.Fragment` elsewhere. The registry overlays (dialog, alert-dialog, context-menu, popover, select) render inside it on iOS so their content clears native bars. |
| `settings-list.tsx` | `SettingsHeader` / `SettingsPage` / `SettingsGroup` / `SettingsRow` / `SettingsSelectRow` / `AppearanceRow` — the only layout for settings-style screens ((settings) stack, Account page, Accounts, Billing): back-button header (optional centred + transparent variant), page with an optional full-bleed `hero` above a rounded sheet, sentence-case group title, borderless `rounded-2xl` card, full-width separators, icon · label · trailing rows, `SettingsSelectRow` (a pick-one value that opens the native dropdown: iOS pull-down menu, Android Material dropdown) and `AppearanceRow` (System/Light/Dark as a `SettingsSelectRow`). Inside a sheet, a group's rows take `SHEET_ROW_SURFACE` (`bg-secondary dark:bg-background`) from `SurfaceContext` (`surface-context.ts`) automatically — never pass a row fill there. See `design.md` → Settings screens. |
| `count-badge.tsx` | `CountBadge({ count, tone, textClassName })` — the one count pill beside a label in a row, button, tab or menu item (web's Review count recipe). Tones `neutral` (default) · `waiting` · `reminder` · `conflict` · `done`. Hidden at 0, `99+` above 99. See `design.md` §9 Counts. |
| `search-header.tsx` | `SearchHeader` — iOS-style search mode for a screen header: filled 40pt pill (magnifier, auto-focused field, round clear button) + Cancel. A screen swaps its header row for it (projects header search). |
| `platform-button.tsx` | `PlatformButton` — native SwiftUI button (`@expo/ui`, plain style on the `secondary` fill; no Liquid Glass, its shadow clips) on iOS, design-system `Button` with `rounded-full` on Android. Used for the projects "New" button and the settings Go back button. Same file: `PlatformFullWidthButton` — a full-width pill (label centred, `leading` React Native element pinned to the left edge) drawn natively on iOS in the design-system variant's tokens (`default` / `outline`, `size` `lg` / `xl`), design-system `Button` elsewhere; used by the auth welcome screen's sign-in pills. Both fall back to the design-system button when the running binary lacks the `ExpoUI` native module (OTA-safe). |
| `number-pad.tsx` / `code-dots.tsx` | `NumberPad` and `CodeDots`: the in-app number pad and the six rings of a passcode-style code screen (`MfaScreen`). See design.md §4. |
| `KortixLogo.tsx` | Brand mark / wordmark, light and dark SVG variants. |
| `search-list-header.tsx` | "Search input + add button" row under `PageHeader` on list pages (Android; iOS uses `bottom-search-bar.tsx`). |
| `fade-edges.tsx` | `FadeEdges` — a scroll view's content fading out at its top (16pt) and bottom (24pt) edges by an alpha mask (`@react-native-masked-view`, required lazily), not a painted gradient: it reads the same on the iOS 26 sheet glass, which has no colour to fade to. Pad the content by at least the edge size. The workspace switcher's list (Jay, 2026-11-11). |
| `native-menu-button.tsx` | `NativeMenuButton` + `NATIVE_MENU_AVAILABLE` — an icon button that opens the iOS system pull-down menu (SwiftUI `Menu` via `@expo/ui`): items are data, `action` rows (SF Symbol, `checked` draws a checkmark, `destructive`) and one level of `submenu`. Draws only the glyph in a 44pt box; the glass comes from where it sits (`PageHeader`'s right column). Not available on Android or a binary without `ExpoUI`: the caller keeps its React Native control. The Files page's View options (Jay, 2026-11-11). |
| `bottom-search-bar.tsx` | `BottomSearchBar` + `usesBottomSearch()` + `useBottomSearchInset()` — the iOS list-page search at the bottom (Claude iOS Projects page; Jay, 2026-11-11): a `PinnedBar` row with a 44pt glass search circle (left), an optional `trailing` control (the Files version switcher) and the page's create `action` as the drawer's primary-tinted glass `lg` pill (right). The circle expands into a glass `SearchPill size="lg"` + a glass X circle riding 10pt above the keyboard (`KeyboardStickyView`, loaded on iOS only); X clears and collapses, text keeps it expanded after the keyboard closes. `fieldAtRest` (Apps) shows the full-width field at rest, with the X only while it is focused or holds text. Renders nothing on Android, where the page keeps `SearchListHeader`. Used by Sessions, Files, Schedules, Secrets, Apps, Artifacts and `/projects`. Same file: `GlassSearchField`, the expanded glass field on its own, for a search at the top of a surface (the workspace switcher sheet, under its title). See design.md → Bottom search (iOS). |
| `page-header.tsx` | Unified top header (hamburger / title / "···" more button) for every page. |
| `page-body.tsx` / `page-frame.tsx` | `PageBody` + `PageFrame`: how a page answers the tap at once on Android. The tap's commit holds only `frame` (the page's own header, `PageFrame`), and the content mounts right after that frame is drawn. iOS renders the content at once. No motion. Wrap a new project page in it. A page opened from the drawer is covered by its header first (`NextPageCover`, `lib/session/next-page.ts`); the opened page takes the cover down when it mounts, so it must render `PageBody` or call `uncoverNextPage()`; Settings comes down when its screen is up (`nextPageShown`). Android builds Settings ahead of its tap (`preloadRoute`): read a stack's open routes with `openRoutes(state)`, never `state.routes`. Fixed-height sheets on Android get `PageBody` from `sheet.tsx`. |
| `page-content.tsx` | Content area under `PageHeader` — no card framing, consistent top spacing. |
| `composer.tsx` | The chat input of the project home and of a thread (`SessionChatInput` wraps it): one card with the text field on top and a 36pt row of add · agent chip · send `Button`s below (`icon-md` icon buttons, `sm` agent chip — `ghost`, `secondary` for "Connect model" — that opens the agent and model sheet). Page colour (`bg-background`) in both themes, hairline `border-border` in both themes, no shadow. With `collapsible` it folds into one bar when unfocused and empty; one shared value moves the same `TextInput` between the two shapes (never add a second placeholder or a `LayoutAnimation`). Thread-only slots: `header` (queue, staged command), `accessory` (AutoContinue), `busy` (Stop, only with `onStop`: in a shared session a member who may not stop the running turn — `useSession().canStop` false — gets no Stop, and Send queues). See design.md → Project home. |
| `dictation-waveform.tsx` | `DictationWaveform` — the composer's listening indicator: one bar per microphone metering sample, newest on the right. Runs on the UI thread from a shared value. See `design.md` → Dictation. |
| `pinned-bar.tsx` | `PinnedBar` + `usePinnedBarInset`. Inside a bottom sheet, wrap the body in `SheetFill` (`sheet.tsx`) first: gorhom's content box is taller than the visible sheet, so `bottom: 0` alone lands off-screen (in the iOS native sheet the content view is the visible sheet and `SheetFill` is a plain `flex: 1` view). Inside `SheetFill` the bar follows the visible edge by `translateY` (`PinnedBarShiftContext`) while the sheet moves. The bar holds controls pinned to the bottom of a scrolling region, floating over a fade of the surface (clear → 85% at 45% → solid), 16pt above the safe area; the content scrolls under it and pads its end by the inset. The project drawer's bottom bar as a component (Jay, 2026-09-22); used by the session file preview sheet (Download · Add to chat). Never a solid footer under a separate fade strip. **A new control added to any header or chrome row prefers this gradient-fade backdrop over a flat one** (Jay, 2026-09-22) — see design.md's "New header controls" row. |
| `animated-toggle-icon.tsx` | Cross-fade + rotate between an icon and its "X" close state, used by `PageHeader`. |
| `kortix-loader.tsx` | `KortixLoader`, the app's loading spinner (the native `ActivityIndicator`), and `KortixBrandLoader`, the animated Kortix mark (Lottie) for the start-route screens only. See **Loading**. |
| `status-chip.tsx` | `StatusChip` — an informational status pill, web's `StatusBadge`: `tone` `neutral` (`bg-secondary`), `success` / `warning` / `destructive` (`bg-kortix-green/15` / `-orange/15` / `-red/15`), label in ink (`small`). Generative-UI `Badge` renders it (`components/genui/`). A status is a fact, not an error: never a solid destructive fill. `components/ui/badge.tsx` stays for filled labels such as Compare's Pick. |
| `accordion.tsx` | `AccordionItem({ title, defaultOpen? })` — one collapsible section: a title row (default `Text`, caret `CaretDownIcon` in `text-muted-foreground`) and its content below while open. Items open independently. The caret turns 180° in 200 ms on a strong ease-out (`Easing.bezier(0.23, 1, 0.32, 1)`); Reduce Motion snaps it. The content appears without a height animation. The trigger is a `button` with `accessibilityState.expanded`. Stack items in a `rounded-2xl bg-card` surface with a `Separator` between them. Generative-UI `Accordion` renders it (`components/genui/`). |
| `text-shimmer.tsx` | `TextShimmer` — the "AI is working" status line. A soft band of light crosses the words on iOS and Android, on the native driver: a clipped window slides over a bright copy of the label (no `MaskedView`, which the Android build leaves out). Reduce animation (the phone's or the app's, `useReduceMotion`): still text. `ToolMotionContext` (default `true`) turns motion off: a tool row provides `false` when its call still reads running or pending after its turn ended (Stop, an interrupt, a crash; `RowAmbient` in `tool-part-renderer.tsx`), and `TextShimmer` then draws still text. `RunningLoader` is its twin for tool rows: `KortixLoader` while motion is on, an empty box of the same size while it is off. |
| `StopIcon.tsx` | Stop-square SVG icon used on the composer's stop button. |
| `PixelDeadFlower.tsx` | 16×16 pixel-art wilted flower, one `color` prop at 6 opacities (one `Path` per tone, no seams). One petal falls in a loop: whole-cell steps on the UI thread (Reanimated), off under Reduce Motion and while `animate={false}`. The empty session list in the project drawer (`DrawerEmptyFlower` runs the loop only while the drawer is open) and on the Sessions page (loop only while focused; errors and empty filter results keep their text) (Jay, 2026-09-24). The wrapper carries the "No sessions yet" `accessibilityLabel`. |
| `OfflineBanner.tsx` | Global connectivity banner (slides in on disconnect / brief "Back online" flash). |
| `SessionEndedDialog.tsx` | The one "Your session has ended" dialog (COR-144), mounted once in `app/_layout.tsx`; opens when `lib/auth/session-expiry.ts` confirms the login is gone. A new code path that signs out calls `sessionExpiry.disarm()` before `supabase.auth.signOut`, or the user sees this dialog. |
| `selectable-markdown.tsx` | Chat markdown with native text selection: selectable `Text` on Android, `UITextView` (`react-native-uitextview`) on iOS; a binary without that native view falls back to the double-tap sheet. Every text rule renders `MarkdownText`, never raw `RNText`. |
| `confirm-dialog.tsx` | `useConfirmDialog()` → `{ confirm, dialog }`: the app's one confirm (COR-151). iOS: the native alert (`Alert.alert`, owner request 2026-12-08), `dialog` renders nothing. Android: an `AlertDialog` with a secondary Cancel pill and a `default`/`destructive` action pill, portalled above open sheets. Also exports `showNativeConfirm()` and `usesNativeConfirm()` for a component that cannot use the hook. External web links go through `openLink` (`lib/utils/open-link.ts`): every http(s) link opens in the in-app browser (KRTX-2104). |
| `toast.tsx` / `toast-provider.tsx` | The toast seam. `sonner-native` renders toasts (Jay, 2026-09-22); `toast-provider.tsx` owns `useToast()` and mounts `<Toaster>`, `toast.tsx` owns the Kortix look, `lib/ui/toast-model.ts` owns durations/haptics. `const toast = useToast(); toast.error(...)`. Never import `sonner-native` in a screen. See design.md §11 |

Plurality rule: if you find yourself writing the same `className` string on more
than one `<Text>`, you are doing it wrong — that styling already exists as a
`Text` variant. Add a variant to `text.tsx` before inlining.

## Text — use the variants, not custom CSS

`components/ui/text.tsx` sets `font-roobert text-foreground text-base` on the
base. Pick a `variant`; do not restate size/weight/color with classes. Stock
ships exactly these 12 — there is **no** `label` variant:

| variant | Purpose | Style |
| --- | --- | --- |
| `default` | Plain body | `text-base` |
| `h1` | Page hero heading | `text-4xl font-extrabold tracking-tight` |
| `h2` | Section heading (with bottom border) | `text-3xl font-semibold tracking-tight` |
| `h3` | Sub-section heading | `text-2xl font-semibold tracking-tight` |
| `h4` | Card / group heading | `text-xl font-semibold tracking-tight` |
| `p` | Body paragraph | `leading-7`, `mt-3` |
| `blockquote` | Quoted block | italic, left border |
| `code` | Inline code | mono, `text-sm` |
| `lead` | Intro line | `text-muted-foreground text-xl` |
| `large` | Emphasis / sheet title | `text-lg font-semibold` |
| `small` | Dense label / inline action | `text-sm font-medium leading-none` |
| `muted` | Secondary / helper text | `text-muted-foreground text-sm` |

- ✅ `<Text variant="muted">Forgot your password?</Text>`
- ❌ `<Text className="font-roobert text-[13px] text-muted-foreground">…`
- Inside a `<Button>`, just render `<Text>…</Text>` — the button styles it via `TextClassContext`.
- `small` is `leading-none` (14pt line for 14pt text). With `numberOfLines` it clips the descenders of g, p, y on Android. Give a one-line `small` `className="leading-5"` (text-sm's 20pt; Jay, 2026-09-23).
- Only add a `className` to `Text` for **layout** (`mt-3`, `text-center`) or a genuinely one-off color on a fixed-palette surface (e.g. always-dark hero). Never for size/weight that a variant already encodes.
- Need an eyebrow / field-label style? There is no `label` variant. Use
  `@/components/ui/label` for form labels, or an explicit one-off className
  for eyebrow text — do not resurrect `variant="label"`.

## Button

`components/ui/button.tsx` is `rounded-md` on iOS and a pill (`rounded-full`) on
Android, set in the base class: never per screen. Children are
styled through `TextClassContext`, so pass a plain `<Text>` (and `<Icon>`) as
children.

- Variants: `default` `secondary` `destructive` `outline` `ghost` `link`.
  Gone: `secondary-outline` `accent` `card` `transparent` `inverted` `white`
  `black` — do not reintroduce them.
- Sizes: `default` (`h-10`) `sm` (`h-9`) `lg` (`h-11`) `xl` (`h-12`) `icon` (`h-10 w-10`) `icon-lg` (`h-11 w-11`) `icon-md` (`h-9 w-9`) `icon-sm` (`h-7 w-7`).
  `icon-md` is added to the registry output (Jay, 2026-09-21): the 36pt round controls of
  the composer's row (add, send, Stop, AutoContinue), beside the `sm` agent chip. Always pair
  it with `hitSlop={COMPOSER_CONTROL_HIT_SLOP}` (4pt) so the touch target stays 44pt.
  `icon-sm` is added to the registry output (Jay, 2026-09-21): the 28pt action under a chat
  message (Copy, Edit, turn details). Always pair it with `hitSlop` so the touch target
  stays 44pt tall (`TURN_ACTION_HIT_SLOP`).
  `icon-lg` is added (Jay, 2026-10-20): the header-row icon buttons on iOS only, through
  `HEADER_BUTTON_SIZE` in `components/kortix/header-button.ts` (hamburger, Go back, the
  thread's `···`, the bell, `PageHeader`'s right column; 22pt glyph). Android keeps `icon`.
  Never pass `icon-lg` directly. Every other icon button outside the composer row and
  the message actions stays `icon` (40pt).
  A `Button` with no `hitSlop` prop grows its touch target to 44pt by itself
  (`defaultButtonHitSlop` in `lib/ui/hit-target.ts`: `icon` 2pt, `icon-md` 4pt,
  `icon-sm` 8pt tall / 4pt wide, `default` / `sm` vertical only; COR-153).
  Pass `hitSlop` only to differ, or when a `className` overrides the box.
  Every icon-only button needs an `accessibilityLabel`.
  `xl` is added to the registry output. Only the auth welcome screen's
  sign-in pills use it (Jay, 2026-09-17). Every other pill stays `lg`.

**No sizing classes on a Button.** Never pass a height, width, padding, or
text size/weight in a `Button`'s `className` (`h-14`, `h-[46px]`, `px-1`,
`text-base`), or on its `<Text>` child. Pick `size` and `variant`. Allowed:
layout-only classes (`mt-*`, `flex-1`, `self-*`) and `rounded-full` for a pill
(e.g. the auth screen's provider buttons).

**Label size follows `size`.** `buttonTextVariants` in
`components/ui/button.tsx` maps `size="lg"` and `size="xl"` to `text-base font-medium`
(16px Roobert Medium). `default`, `sm`, and `icon` keep stock `text-sm
font-medium`. Button labels are always medium, never semibold (Jay, 2026-09-16). A `<Text variant="large">` inside a Button does nothing: `Text`
merges `cn(textVariants, TextClassContext, className)`, so the button context
overrides the variant's size and weight. If a screen needs a different label,
change `buttonTextVariants` (and check every consumer), don't patch around it.

## Input / Textarea

- `<Input>` — stock `TextInputProps`, **no `variant` prop**. Filled
  `bg-secondary`, **no border**, `font-roobert text-base` (16px Roobert
  Regular), `rounded-xl`, `h-11` (Android: `rounded-2xl`, `h-12`), muted placeholder. No input in the app has
  a border (Jay, 2026-09-14) — never add one back by class. It is a plain function component,
  **not `forwardRef`** — `ref.focus()` does not work. A screen that needs
  focus-chaining keeps a raw `TextInput` for that field and says why in a
  comment; do not silently drop the chaining.
- `<Textarea>` — multiline field, same non-`forwardRef` caveat applies.
- For a pill field on a full screen (44pt on iOS, 48dp on Android), use
  `@/components/kortix/pill-input` → `<PillInput>`. It forwards its ref, so
  it supports focus-chaining. `BottomSheetTextInput` throws outside a sheet,
  so never reuse `SheetTextInput` there.
- Inside a bottom sheet, use `@/components/kortix/SheetInput` instead — it
  wraps `SheetRawTextInput` (`sheet-parts.tsx`) so the keyboard behaves
  correctly in both sheet engines.

## Avatar — two different things, don't confuse them

- `@/components/ui/avatar` — RNR's 3-part composition: `Avatar` /
  `AvatarImage` / `AvatarFallback`. Low-level; rarely used directly.
- `@/components/kortix/avatar` — the single-prop Kortix component
  (`variant="agent" | "model" | "thread" | "trigger" | "custom"`, `icon`,
  `size`, …) that most screens actually want. Built on top of
  `@/components/ui/avatar`'s `Avatar`/`AvatarFallback` (it never uses
  `AvatarImage` — it renders an icon, the Kortix symbol, or a fallback letter,
  never a remote image).

## Bottom sheets

RNR ships no bottom-sheet primitive. Every sheet is a `KortixBottomSheetModal`
(74 sites in 50 files). It has two engines, fixed per binary: on iOS the system
sheet (UISheetPresentationController: the iOS 26 Liquid Glass sheet, native
grabber, detents and pan-to-dismiss), everywhere else `@gorhom/bottom-sheet`
modals. See **Native sheet on iOS** below.

**Content parts come from `@/components/kortix/sheet-parts`, never from
`@gorhom/bottom-sheet`** (2026-11-11). gorhom's parts (`BottomSheetScrollView`,
`BottomSheetView`, `BottomSheetTextInput`, `BottomSheetFlatList`,
`BottomSheetFooter`, `useBottomSheetInternal`, `useBottomSheetModal`) read
gorhom's internal context and throw inside the native sheet. The parts module
renders the gorhom part in a gorhom sheet and the React Native part in the
native sheet: `SheetScrollView`, `SheetView`, `SheetFlatList`,
`SheetRawTextInput`, `SheetFooter` (a `footerComponent` root),
`SheetTouchableOpacity`, `useInSheet()`, `useSheetDismiss()`. They take
gorhom's props. Outside `components/kortix/` a file imports gorhom only for its
types (`import type { BottomSheetModal }`, the ref type);
`components/kortix/sheet-imports.test.ts` fails on any value import
(`app/_layout.tsx` mounts `BottomSheetModalProvider`).

### Native sheet on iOS

`KortixBottomSheetModal` renders `NativeSheet` (`components/kortix/native-sheet.tsx`)
when `NATIVE_SHEET_AVAILABLE`: iOS and a binary that registered the Fabric
component `RNSFormSheetHost` (`supportsNativeSheet` / `hasNativeComponent`,
`lib/ui/native-sheet.ts`, read from the JSI global
`__nativeComponentRegistry__hasComponent`). The component is compiled only
with `RNS_GAMMA_ENABLED=1` (`ios/Podfile` line 2), and an OTA update can reach
a binary built without it: that binary keeps gorhom. Android keeps gorhom.

- **Same ref, same props.** `present()` mounts the body and opens the sheet;
  `dismiss()` / `close()` close it; the body unmounts and `onChange(-1)` +
  `onDismiss` run when the native close ends (`onDismiss` / `onNativeDismiss`).
  `useCloseThen` and `useSheetOpenMove` work unchanged.
- **Detents** (`resolveNativeDetents`): a content-sized sheet (dynamic sizing,
  no `snapPoints` or only `'100%'`) is as tall as its content, capped at the
  maximum height (`maxDynamicContentSize` lowers the cap; a longer body
  scrolls). It mounts closed, its box lays out at the sheet's width
  (`nativeSheetContentWidth`), and it presents at that height as one custom
  detent (`contentDetent`); once it rests, a new content height moves the
  detent. Never react-native-screens' `fitToContents`: its wrapper reports the
  height only after it is mounted, so a sheet mounted open resolved height 0
  and stood at full height, opaque and edge to edge on iOS 26 (Jay,
  2026-11-12). A body that never lays out presents at full height after
  400 ms. Every other sheet is its `snapPoints` as fractions plus `1` (full
  screen); `index` keeps its meaning.
- **Glass only below the full detent.** iOS 26 draws a sheet at its full
  detent opaque and edge to edge; below it, the floating Liquid Glass sheet.
  A list or a menu is content-sized (or a partial detent), never `'100%'`:
  Recent files, the session actions, the Add sheet. A form or a document
  viewer may stand at full height.
- **Fills on glass.** In the iOS 26 sheet `SurfaceContext` is `'glass'`: a
  `SettingsGroup` row takes `GLASS_ROW_SURFACE` (translucent ink, the same
  contrast over any glass tone) and a tile or track takes `useControlFill()`.
  Never a solid `bg-secondary` on the glass: it matched the glass in one place
  and not the next (the model rows and the Thinking track).
- **No native detent selection while open.** `expand()` /
  `snapToPosition('100%')` hold the sheet at full height (a content-sized sheet
  gets the maximum height as its minimum; a fixed one lists only the full
  detent); `collapse()` / `snapToIndex(0)` undo it. Any other `snapToIndex` is
  a no-op.
- **Look.** The system draws the grabber, the corner radius, the dimming and
  the motion. `backdropComponent`, `topInset`, `handleComponent`,
  `animationConfigs`, `enableOverDrag` and the keyboard props do nothing
  there. iOS 26 draws its glass background (the content view stays clear);
  before 26 the sheet gets `useSheetBackground()`. An explicit
  `backgroundStyle.backgroundColor` wins (the sandbox preview).
  `enablePanDownToClose={false}` is `preventNativeDismiss`;
  `enableContentPanningGesture={false}` turns off
  `prefersScrollingExpandsWhenScrolledToEdge`.
- **Layout.** At a partial detent the sheet's view can keep the full
  detent's height with its bottom below the screen. `NativeSheet`'s box ends
  the content that far up: once the sheet rests it measures its frame in the
  window (`measureInWindow`, polled until it holds still) and trims the part
  below the screen (`nativeSheetBoxBelowScreen`); until then, and right after
  a detent change, it uses an estimate (`nativeSheetHiddenBottom`; both in
  `lib/ui/native-sheet.ts`; the estimate alone left the tabs off screen in
  TestFlight 1.6.2 (171)),
  so `flex: 1`, a `PinnedBar` (the model sheet's Agent · Model tabs) and a
  list's last row end at the visible edge once the sheet rests (the end eases
  there in 200 ms after a drag to a new detent; during the drag it stays where
  it was). `SheetFill` is a `flex: 1` view and a `PinnedBar` needs no shift.
  The box is the full detent's height (`maxHeight` + the bottom inset) from
  its first layout: before UIKit sizes the host it has no height, and an
  unbounded box grew to its content, so a long model list did not scroll and
  the Agent · Model tabs sat below the screen (KRTX-4980).
  The title
  row sits where gorhom drew it (10pt under the top: the native grabber); an
  untitled sheet starts 24pt down, gorhom's default handle height.
- **Keyboard.** The native sheet does not lift its content. `SheetScrollView`
  is `KeyboardAwareScrollView` there (`react-native-keyboard-controller`,
  insets mode), so a focused field scrolls above the keyboard. A field in a
  `SheetView` that the keyboard covers is not moved.
- **Stacking on Android.** A sheet opened over another becomes a full page with a
  Back arrow (`sheet-page.tsx`); `present()` decides, the call site does nothing.
- **Stacking.** A sheet opened while another is up presents from the top-most
  presented view controller (it stacks; gorhom's "switch" has no counterpart).
  Dialogs, popovers and toasts draw in a `FullWindowOverlay` window, above
  every native sheet.

**One sheet motion** (KRTX-2929): `SHEET_MOTION` in `components/kortix/sheet.tsx`.
`open` is a critically damped spring (`stiffness` 484, `damping` 44, `mass` 1:
95% in ~215 ms, no overshoot) for the present, every drag snap, pan-down and
backdrop close; it takes the finger's release velocity. `close` is 250 ms on the
iOS sheet curve `cubic-bezier(0.32, 0.72, 0, 1)` for `dismiss()` / `close()` from
code. Never pass `animationConfigs` at a call site. A long list in a
fixed-detent sheet renders its first rows while the sheet opens and the rest
once it rests: `useSheetRowLimit(total)` (`components/kortix/sheet-settled.ts`;
the picker rows, the switcher's projects).

**Warm sheets (Android).** gorhom builds and measures a sheet's body after
`present()`, so on a slow phone nothing moves for about half a second.
`warm` on `KortixBottomSheetModal` builds the body ahead, closed below the
screen, and `present()` only slides it up. The open thread's `···` sheet uses it
(`SessionActionsSheet`'s `warmSession`, 1.2 s after the thread opens and again
after each close). Use it only for a sheet a screen opens again and again: the
body stays mounted. iOS ignores it.

**Liquid Glass** (KRTX-2928): `FloatingTabCapsule glass` draws the capsule as
iOS 26 Liquid Glass (`LiquidGlassCapsule`, SwiftUI `glassEffect` through
`@expo/ui`). Three bars pass it: the account/project switcher
(`ProjectSwitcherSheet`), agent/model (`PickerSheet tabs`) and Review's
Needs you · Waiting · Done bar (`ReviewPage`). Android, iOS
before 26 and a binary without `ExpoUI` keep the opaque capsule
(`supportsLiquidGlass`, `lib/ui/liquid-glass.ts`). Every hamburger
(`MenuButton`: floating header, `PageHeader`, `SettingsHeader`) and the thread's
`···` (`ProjectHeaderActions`) sit on a glass circle (44pt on iOS, `HEADER_BUTTON_SIZE`) behind the unchanged
ghost button (Jay, 2026-10-20), and so does the thread's scroll-to-bottom
chevron above the composer (`ScrollToBottomButton` in `SessionPage.tsx`; its
bordered `secondary` circle stays elsewhere). The project drawer's bottom bar
puts the avatar (36pt photo in a 44pt glass circle) on glass (`GlassButtons`
in `ProjectLeftDrawer`; the bare avatar elsewhere). New session is the primary
`lg` pill: on iOS 26 glass tinted in the primary colour (`GlassButtons
tintColor`, black in light, white in dark), elsewhere the solid primary fill
(Jay, 2026-11-11). `PageHeader`'s right column (`rightActions` +
`+`) shares one glass capsule, a button group. Never the native SwiftUI glass
button there (rejected 2026-09-17).
Every sheet title row (`SheetTitleRow`: `KortixBottomSheetModal title`,
`SheetHeader`, direct uses) puts its close button, `leading` and `trailing` on a
glass capsule (`GlassSlot` in `sheet.tsx`): a circle behind a 40pt icon button,
a pill behind a wider one, on the 16pt edge with no `-ml-2.5`/`-mr-2.5` pull. A
trailing slot that is not a button passes `titleTrailingGlass={false}` (the
participants count). Never hand-roll a sheet header row: it misses the glass.
The same glass (`LiquidGlassCapsule cornerRadius`, a rounded rectangle) is the
composer card (`components/kortix/composer.tsx`, 24pt, no border); elsewhere it
keeps the frosted card. Toasts stay the normal opaque card on every platform
(Jay, 2026-10-20): sonner-native renders them in a `FullWindowOverlay` window and
forces a transparent card under any `backgroundComponent`, so glass there drew
only the icon and text. The capsule's thumb also drags: press and slide to move it, release to
select the nearest tab. `/debug` (dev builds, the project home's "Debug"
button) shows what the build detects and previews these surfaces.

Opening a sheet closes the keyboard: `KortixBottomSheetModal`'s `present()`
calls `Keyboard.dismiss()` first. Do not call `Keyboard.dismiss()` before
`open()` / `present()` at a call site. A field that auto-focuses inside the
sheet raises the keyboard again after the sheet mounts.

**Every sheet renders through `KortixBottomSheetModal`** (`components/kortix/sheet.tsx`;
Jay, 2026-09-22). It is a drop-in for gorhom's `BottomSheetModal`: the same props
and the same ref, so `useRef<BottomSheetModal>` (the gorhom type) still types the
ref. It owns the sheet's look: the backdrop (`SheetBackdrop`), the grab handle,
the surface colour, the 20pt top corners, and the title row (`SHEET_DEFAULTS`).
Change a value there and every sheet changes. **Never render a raw
`<BottomSheetModal>`**, and never pass `backdropComponent`, `handleIndicatorStyle`
or `backgroundStyle` to restate a default. Pass one only to differ on purpose
(the 11 sites with a lighter backdrop), and say why.

**Every sheet reaches full screen** (Jay, 2026-09-22). `KortixBottomSheetModal`
appends `'100%'` to the `snapPoints` a call site passes (`withFullDetent`,
`lib/ui/sheet-detents.ts`), and turns no `snapPoints` (a content-sized sheet)
into `['100%']` beside gorhom's dynamic detent. The sheet opens at the size the
call site asked for and a drag up expands it. `topInset` defaults to the
safe-area top, so 100% stops under the status bar; pass `topInset` only to
differ. Never add `'100%'` at a call site. gorhom sizes the content box to the
highest detent, so a fixed-detent sheet (`enableDynamicSizing={false}`) is
wrapped in `SheetFill` by the component: at rest its body is exactly the
visible sheet, so `flex: 1` and `absolute bottom-0` inside it mean the visible
edge. While the sheet moves, the body keeps one laid-out height
(`sheetFillHeight`), because a height change re-lays out every list in it. The
height updates once at the start of an animation that ends taller (the open, a
snap up, the keyboard lift), on settle, and during a drag only while the
visible sheet is taller than it. A `PinnedBar` inside follows the visible edge
by `translateY` (`sheetFillShift` through `PinnedBarShiftContext`), so the bar
does not lag the drag.
One exception on the iOS native sheet: `nativeFullDetent={false}` lists no
full detent, so the sheet stops at its highest partial snap point. UIKit sizes
a sheet's view to its largest detent; with `'100%'` listed, the model sheet's
Agent · Model tab bar sat below the screen at 85% (2026-11-13). `PickerSheet`
passes it while it shows `tabs`. Android (gorhom) ignores the prop.

`title="…"` adds the title row in the handle area, above any content: a close
button at the far left, the title centred (`Text variant="large"`), a spacer
that balances the button. `hideClose` drops the button. `titleTrailing` puts one
40pt icon `Button` (`variant="ghost" size="icon" rounded-full`) at the far right in
place of that spacer — the file preview's Copy (`SessionFilesSheet`); the slot
mirrors the close button's, so the title stays centred. One control only: a second
action belongs in the sheet's content. `titleLeading` replaces the close button with a Back
chevron (`SheetBackButton`) while a pushed view shows — the session actions
sheet's Rename and Share (Jay, 2026-09-23). Do not hand-roll a title
row inside a sheet's content.

`components/kortix/sheet.tsx` also gives:
1. `<Sheet>` + `SheetHeader`/`SheetBody` — a ready-made wrapper
   (built on `KortixBottomSheetModal`) for a new sheet that doesn't scroll.
   Prefer this for new sheets.
2. The chrome `KortixBottomSheetModal` applies: `SheetBackdrop`,
   `sheetHandleIndicatorStyle(isDark)`, and `useSheetBackground()`. A call site
   needs one only to differ on purpose — a lighter overlay is
   `backdropComponent={(p) => <SheetBackdrop {...p} opacity={0.4} />}` — or to
   paint something in the sheet's colour (a pinned footer). Never hand-roll a
   backdrop opacity, a handle colour, or a background colour: that duplication
   is the drift `KortixBottomSheetModal` ended.

Adoption is complete and mechanically checked. All six greps return 0 (the
first one lists `components/genui/components/chart-card.tsx` until its
migration lands; `sheet-imports.test.ts` keeps it in `PENDING`):

```bash
grep -rn "from '@gorhom/bottom-sheet'" components/ app/ lib/ --include='*.tsx' --include='*.ts' | grep -v "import type\|components/kortix/\|\.test\.\|app/_layout.tsx"
grep -rnE "^\s*<BottomSheetModal(\s|$)" components/ app/ --include='*.tsx' | grep -v components/kortix/sheet.tsx
grep -rn "BottomSheetBackdrop"      components/ app/ --include='*.tsx' | grep -v components/kortix/sheet.tsx
grep -rn "handleIndicatorStyle={{"  components/ app/ --include='*.tsx'
grep -rn "backgroundStyle={{"       components/ app/ --include='*.tsx' | grep -i "#\|rgba"
grep -rnE "#[0-9a-fA-F]{6}|rgba\(" components/ app/ --include='*.tsx' | grep -v hex-allowlist
```

One legacy duplicate survives: `getSheetBg` in `lib/theme-colors.ts` returns the
same value as `useSheetBackground()`. It is token-derived, not a literal, so it
is not a color bug — but it is a second name for one concept. Use
`useSheetBackground()`; do not add `getSheetBg` call sites.

## Loading

Loading state is always `@/components/ui/skeleton`'s `<Skeleton>` (a
`bg-accent animate-pulse` box) or `KortixLoader`
(`@/components/kortix/kortix-loader`): the platform's own spinner
(`ActivityIndicator`) in `mutedForeground`. Never an icon spun with
`animate-spin`, never a bare `ActivityIndicator` outside `KortixLoader`.

Branded loader (KRTX-5412): the animated Kortix mark (`KortixBrandLoader`,
Lottie, 80 pt, the width of the native splash mark) is drawn ONLY by the
start-route screens right after the native splash (`app/index.tsx`,
`app/welcome.tsx`), while the landing resolves. Every other loading state,
whatever its size (buttons, rows, sheets, pages, the session-wake screen,
`app/+not-found.tsx`), is `KortixLoader`.

Size (KRTX-559): `<KortixLoader />` defaults to `small` (the 20 pt native
spinner), and that is the loader for every list, page, sheet, file preview,
web view, and button. Only two surfaces pass a bigger preset (the large native
spinner), because there the loader is the whole screen's content:
`app/+not-found.tsx` uses `large` and `SessionConnecting` uses `medium`.
`customSize` stays for inline status glyphs in rows and tool cards: the small
spinner scaled into a box of that size.
`components/kortix/kortix-loader-size.test.ts` fails on any other preset, on
`KortixBrandLoader` outside the two start-route screens, and on a Lottie import
outside `kortix-loader.tsx`.

One loader per surface, one visible at a time (KRTX-244):

- Boot: the native splash is the loader. It hides when the start route has
  resolved — fonts, auth, and the landing decision — or after 10 s
  (`shouldHideSplash`, `lib/boot/splash-gate.ts`; flags in
  `stores/boot-store.ts`). A start-route screen (`app/index.tsx`,
  `app/welcome.tsx`) draws its own loader only once `splashHidden` is true,
  and calls `settleLanding()` when it has content to show. The auth layout
  has no loader.
- A surface covered by another draws no loader: the Sessions page hides its
  loaders under the open drawer and when a row tap replaces it; the drawer
  hides its list loaders once it starts to close (`open` prop);
  `SessionConnecting` hides its loader under the open drawer (`showLoader`).
- An action already in progress inside a loading or progress surface is an
  inline disabled state (a disabled button whose label says "Restarting…"),
  not a second loader. A button's own progress may use `KortixLoader
  size="small"`.

## Icons

One library: Phosphor (`phosphor-react-native`), the same glyphs and weight as
`apps/web`.

- Import every icon from `@/lib/icons`. Add a missing one to
  `lib/icons/index.ts`: one import line (`phosphor-react-native/src/icons/<Name>`)
  and one `withAppWeight` export line. Never import the package elsewhere:
  Metro tree shaking is off, so the package barrel ships 1,512 icons in 6
  weights.
- Never pass `weight`. `DEFAULT_ICON_WEIGHT` in `lib/icons/icon-config.ts`
  (`regular`) sets it for the whole app. The only override is `weight="fill"` for a
  solid glyph (a filled star, a checked box). There is no `strokeWidth`.
- Pass an icon as a value with the `AppIcon` type (`icon: AppIcon`), never a
  string name.
- Color: `<Icon className="text-*">` or an explicit `color` prop. Phosphor
  ignores `style.color`; `components/ui/icon.tsx` reads it for you. A bare
  `<XIcon />` without `color` renders black.
- Brand marks (Google, Apple, Gmail, Slack, provider logos) are SVG components
  in `components/icons/`, not registry icons.
- `lib/icons/icon-imports.test.ts` enforces this: retired libraries, direct
  package imports, unused registry entries, non-`fill` weights, spinner glyphs.

## Do / Don't

- ✅ One source of truth per primitive; extend the primitive when it lacks something.
- ✅ `Text` variants for every size/weight/secondary-color decision.
- ✅ Prefer the tables above for overlays, menus, form controls, and layout chrome.
- ❌ Re-declaring `font-roobert`, `text-[NNpx]`, `text-muted-foreground`, `text-sm`, etc. on `Text`.
- ❌ New per-screen input/button/dialog/menu wrappers that duplicate these.
- ❌ Raw `react-native` `Text`/`TextInput`/`Pressable`/`Switch` for styled UI.

## When you change a primitive's API

If you change any file under `components/ui/` (especially `input.tsx` /
`button.tsx` / `text.tsx`) or `components/kortix/sheet.tsx`, update **every
consumer** in the same change (grep the imports) — a simplified primitive
that drops props silently breaks the screens that still pass them.

## Color

1. **`global.css` is the single source of color.** Every token is a
   transcription of an `apps/web/src/app/globals.css` token, with the oklch
   original in a trailing comment. `THEME` / `NAV_THEME` in
   `lib/utils/theme.ts` derive from these values and are pinned by
   `lib/utils/theme.test.ts`.
2. **Mobile intentionally uses stock Tailwind spacing, not web's scale.**
   Web sets `--spacing: 0.23rem` (8% tighter than stock). Mobile does not
   mirror it — the tighter scale pushes `p-2`/`p-3` touch targets below the
   44pt HIG minimum.
3. **Three forms of hardcoded color are banned, not just one:** hex
   (`#3F3F46`), `rgba()`/`rgb()`, and stock Tailwind palette classes
   (`text-emerald-500`, `bg-zinc-900`, any
   `{bg,text,border,ring}-{slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose}-{50|100..900}`).
   A grep for hex alone misses two-thirds of them. A literal is allowed only
   behind a `// hex-allowlist:` comment that names the **expected value**
   ("near-white hsl(60 0% 98%)"), not just the intent ("fixed white text") —
   intent alone did not stop the bug in rule 5 below.
4. **Never build a color by string concatenation.** `` `${cfg.color}22` `` or
   `accent + '30'` only worked while the source was hex. `THEME` values are
   `hsl(...)` strings, so concatenation produces a non-color React Native
   silently ignores. Use `withAlpha(color, alpha)` from `@/lib/utils/theme`.
5. **Never parse a color as hex**, e.g. `parseInt(base.slice(1,3), 16)` — same
   assumption in reverse, breaks the same way against an `hsl(...)` source.
6. **`primaryForeground` is inverted from its name.**
   `THEME.light.primaryForeground` is near-white (`hsl(60 0% 98%)`);
   `THEME.dark.primaryForeground` is near-black (`hsl(180 0% 9%)`). It is the
   foreground that sits *on* that theme's `primary` fill — and dark mode's
   `primary` is a near-white fill. For fixed light-on-color text (white text
   on a destructive-red button, regardless of theme), use
   `THEME.light.primaryForeground`. Five sites shipped ~2.5:1 contrast by
   reading the name instead of the value.
7. **Map color by rendered appearance, not by name or ternary branch.** Three
   `isDark ? a : b` pairs in this codebase had their branches swapped — the
   "dark" branch held the lighter value. Check both literals' actual
   lightness before converting a ternary to a token.
8. `THEME.accent[tone].{blue,yellow,orange,green,purple,red}` is brand
   color with a light and a dark value (J-7): read it with `useTone()` (or the
   component's `isDark`), never one theme's value in both. Don't confuse the
   two `accent` things: `THEME.accent[tone].*` (brand) vs.
   `THEME.light.accent` / `THEME.dark.accent` (the semantic `--accent` token).

## Known unmigrated state (not a TODO — don't convert without owning it)

- **Raw `Modal` from `react-native`** still ships in a few screens
  (billing, files, menu). Converting one to
  `<Dialog>` is a structural change with no gate behind it. New code uses
  `<Dialog>` / `<AlertDialog>`; existing `Modal` sites stay until someone
  owns that conversion end to end.
- **Raw `Text` from `react-native`** still ships in a handful of files with
  dense custom typography — notably `components/session/SessionPage.tsx`. New code uses
  `<Text variant="…">`.

## Invariants (mechanically checked)

1. `components/ui/` contains ONLY RNR registry output — 19 files, no barrel,
   no capitalized filenames. A file here that differs from
   `https://reactnativereusables.com/r/nativewind/<name>.json` is a bug.
   Never edit one; extend it in `components/kortix/` and record the reason in
   `scratchpad/rnr-fork-delta.md`.

   Check it against the captured upstream sources. **Normalize the import path
   first** — the RNR installer rewrites `'@/lib/utils'` to `'@/lib/utils/index'`
   in every file it emits, so a naive `diff` reports all 17 `cn`-importing files
   as forked and tells you nothing:

   ```bash
   for f in scratchpad/registry/stock/*.tsx; do
     b=$(basename "$f")
     diff <(sed "s#'@/lib/utils'#'@/lib/utils/index'#" "$f") "components/ui/$b"
   done
   ```

   `scratchpad/registry/` is **gitignored**, so a fresh clone has no captured
   sources to diff against. Recreate them by installing the registry into a
   throwaway directory and copying the output:
   `pnpm dlx @react-native-reusables/cli@latest add --all` in a scratch Expo app.
   The permanent record of what deviates is `scratchpad/rnr-fork-delta.md`,
   which IS tracked — that file, not the captures, is the source of truth.

   Stock RNR imports its icons from `lucide-react-native`. This app imports the
   same glyphs from `@/lib/icons` (Phosphor). In 3 files (`dialog`, `select`, `context-menu`)
   that import line is the icon delta, and `icon.tsx` is rewritten for Phosphor.
   These are recorded in `rnr-fork-delta.md` → Icon library, and are not forks.

   Beyond the icon delta, exactly seven files may differ, all recorded in `rnr-fork-delta.md`:
   `text.tsx` (adds `font-roobert` to the base class — 164 importers depend on
   it, and React Native cannot synthesize the family),
   `native-only-animated-view.tsx` (a cast around an upstream typing gap that
   reproduces against stock), and `button.tsx` (`size="lg"` label is
   `text-base font-medium`, plus an added `xl` size — `h-12`, same label —
   and added `icon-lg` (`h-11 w-11`), `icon-md` (`h-9 w-9`) and `icon-sm` (`h-7 w-7`) sizes —
   so no screen sets label or box size by class; no added `variant`s),
   and `input.tsx` (borderless filled field in Roobert — no input has a
   border), and `dialog.tsx` + `alert-dialog.tsx` (no `border` on the
   content; `DialogContent` renders its X close button only with
   `showCloseButton` — Jay, 2026-09-15; content surface is `bg-popover`, the
   bottom-sheet token, over a `bg-black/70` overlay — Jay, 2026-09-16), and
   `context-menu.tsx` (`ContextMenuLabel` and `ContextMenuShortcut` render the
   design-system `Text`, not react-native's; the surface is `popover.tsx`'s
   `rounded-xl` + `shadow-md`, items `rounded-lg` — Jay, 2026-09-27). An eighth
   entry means someone forked a primitive.
2. `global.css` is the single source of color (see **Color** above),
   pinned by `lib/utils/theme.test.ts`.
3. Mobile spacing intentionally diverges from web's tighter scale (see
   **Color** rule 2 above). Do not mirror web's `--spacing`.
4. `components/kortix/sheet.tsx` is the only file that may define
   `SheetBackdrop` / `sheetHandleIndicatorStyle` / `useSheetBackground` — new
   gorhom call sites import these, they don't redefine them.

## Tooling

- Use `pnpm dlx @react-native-reusables/cli@latest`, not `npx`: this is a
  pnpm workspace, and `npx` resolves against npm semantics instead.
- **Never run `init`** — it scaffolds a new Expo project and destroys this app.
- `doctor` reports three findings on this repo (2 Missing Files: Theme,
  Utils; 1 Misconfigured: Babel Config). All three are **false positives**:
  no registry component imports `THEME`, `@/lib/utils` resolves via
  `lib/utils/index.ts`, and `babel.config.js:4` already has
  `nativewind/babel`. Do not "fix" them.
