# Studio UI Authoring Guardrails (Agent & Contributor Contract)

Before committing or opening a PR that touches `studio/src/**` or `packages/open-design-ui/**`, run the diff-only UI linter and fix all reported errors:

```bash
npm run lint:ui -- --changed
# Or against the PR target branch:
npm run lint:ui -- --base origin/main
```

## Non-negotiable rules for new and edited UI code

1. **Reuse `packages/open-design-ui` first.** Check `packages/open-design-ui/registry.json` before rendering controls. Enforced components (`adoption.mode === "enforced"`) must be imported through the `open-design-ui/*` alias (never native `<button>`, `<input type="range">`, or legacy relative imports).
2. **Use Tailwind v4 theme utilities and semantic tokens.** Prefer semantic classes from `packages/design-system/studio/tokens.css` (`bg-surface`, `bg-raised`, `bg-bg-2`, `text-text-0`, `text-text-body`, `text-text-muted`, `border-border`, `p-3`, `text-xs`, `rounded-lg`) over arbitrary brackets (`p-[13px]`, `text-[13px]`, `bg-[#...]`) and static inline `style={{ ... }}`.
3. **Keep custom CSS small and token-only.** Only write feature CSS when Tailwind cannot cleanly express the layout (`@keyframes`, `@container`, complex selectors). Never add raw colors (`#hex`, `rgba()`, `hsl()`, `oklch()`), hardcoded spacing/font/radius `px`, `!important`, or off-scale `color-mix()` percentages outside the canonical tonal-fill ladder (`8%`, `10%`, `12%`, `14%`, `15%`, `20%`).
4. **Never pollute core `tokens.json` with one-off campaign colors.** If an isolated campaign or business domain requires dedicated visuals, declare a scoped domain overlay under `packages/design-system/domains/<domain>.json` (`--domain-<domain>-*`) instead of appending ad-hoc entries to `packages/design-system/tokens.json`.
5. **Preserve visual craft in both themes.** Zero border-inside-border cards, consistent `--motion-control` (`32px`) height across paired inputs/selects/buttons, single-layer hover states, and readable contrast in both dark and `data-theme="paper"` modes.
6. **Never bypass lint checks.** Legacy lines outside your diff are skipped automatically. Do not add `eslint-disable*`, inline `/* eslint ... off */`, or `stylelint-disable*` comments to silence UI lint errors, and do not dump one-off page colors into core `packages/design-system/tokens.json` — fix the underlying token or component usage directly.
