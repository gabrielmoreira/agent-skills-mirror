---
name: oidc-trusted-publishing
description: "Configure tokenless GitHub Actions OIDC Trusted Publishing for npm, Visual Studio Code Marketplace (@vscode/vsce --oidc), Visual Studio Marketplace VSIX (VsixPublisher.exe -oidc), and Open VSX. Use when removing long-lived publish tokens, debugging ENEEDAUTH or VsixPub0023 failures, or hardening release workflows."
---

# OIDC Trusted Publishing (npm & VS / VS Code Marketplaces)

Publish npm packages and Visual Studio / VS Code extensions from GitHub Actions
using short-lived OIDC tokens (`id-token: write`) with zero stored publish
secrets.

## 1. npm Trusted Publishing (OIDC)

### Required Workflow Shape

```yaml
name: Publish to npm

on:
  release:
    types: [published]
  workflow_dispatch:

permissions:
  contents: read
  id-token: write

jobs:
  publish:
    runs-on: ubuntu-latest
    environment: npm
    steps:
      - uses: actions/checkout@<pinned-sha>
        with:
          persist-credentials: false
      - uses: actions/setup-node@<pinned-sha>
        with:
          node-version: '24'
          # CRITICAL: Do NOT set registry-url here when using npm OIDC!
      - run: corepack enable
      - run: CI=true pnpm install --frozen-lockfile
      - run: pnpm run build
      - run: npm publish
```

### Critical npm OIDC Gotchas

1. **Do NOT set `registry-url` in `actions/setup-node`:**
   - Setting `registry-url: 'https://registry.npmjs.org'` causes `setup-node` to
     generate an `.npmrc` containing `//registry.npmjs.org/:_authToken=${NODE_AUTH_TOKEN}`.
   - When `NODE_AUTH_TOKEN` is unset (because you are using OIDC), that empty
     `_authToken` overrides OIDC and causes `npm publish` to fail with
     `ENEEDAUTH`. Omit `registry-url` completely.
2. **Require Node 24+ (`npm >= 11.5.1`):**
   - Native npm OIDC Trusted Publishing and automatic Sigstore provenance
     attestation require `npm >= 11.5.1` (bundled with Node 24).
3. **`ENEEDAUTH` from npm's post-Sep 2026 default (`npm stage publish` only):**
   - Trusted Publisher configurations created on npmjs.com after September 2026
     default to allowing **`npm stage publish` only**.
   - Direct `npm publish` fails with `ENEEDAUTH` even when `id-token: write`,
     Node 24, workflow filename, and environment name all match — unless direct
     `npm publish` is explicitly checked under **Allowed actions** in the
     package's Trusted Publisher settings on npmjs.com (or the workflow uses the
     staged publish flow).
4. **Exact publisher binding:**
   - The repository owner/name, workflow filename (exact basename, e.g.,
     `publish.yml`), and GitHub Environment name (e.g., `npm`, restricted to
     default branch and `v*` tags) must match the npmjs.com Trusted Publisher
     record verbatim.
5. **Package manifest hygiene before first OIDC publish:**
   - Normalize `package.json` `repository.url` to `git+https://github.com/<owner>/<repo>.git`
     so provenance verification succeeds cleanly.
   - Prefer an explicit `"files"` allowlist in `package.json` over `.npmignore`
     and verify the exact tarball with `npm pack --dry-run`.
   - Use `prepublishOnly` only if it does not depend on missing global tools in
     the publish job; otherwise run build/test explicitly before `npm publish`.
   - Note that npm registry CDN propagation can take a couple of minutes after a
     green `npm publish` (an immediate HTTP check may briefly return 404).

## 2. Visual Studio Code Marketplace & Open VSX (OIDC)

- **VS Code Marketplace:** use `@vscode/vsce` **4.0+** with `--oidc` and
  `id-token: write` (configure the GitHub repository/workflow Trusted Publisher
  policy in the Visual Studio Marketplace publisher portal):
  ```yaml
  permissions:
    contents: read
    id-token: write
  steps:
    - run: npx --yes @vscode/vsce@^4 publish --oidc
  ```
- **Open VSX:** supports OIDC via `ovsx publish --trusted-publishing` once the
  namespace/repository publisher trust is configured.
- Gate publication behind an explicit repository variable (e.g.,
  `vars.ENABLE_VSCODE_PUBLISH == 'true'`) and a protected GitHub Environment so
  forks and unconfigured mirrors skip publishing cleanly.

## 3. Visual Studio Marketplace VSIX (OIDC)

Visual Studio extensions (`.vsix`) support GitHub Actions OIDC via
`VsixPublisher.exe publish -oidc` on `windows-latest`:

```powershell
& $vsixPublisher publish `
  -payload $vsixPath `
  -publishManifest $publishManifestPath `
  -oidc `
  -ignoreWarnings "VSIXValidatorWarning01,VSIXValidatorWarning02"
```

### Critical VSIX 2.0 Manifest Gotcha (`error VsixPub0023`)

`VsixPublisher.exe` validates `<Tags>` in `source.extension.vsixmanifest`
strictly:
- Error: `error VsixPub0023: The tag 'MSIX, MSBuild, ...' is too large` occurs
  when tags exceed length limits or use the wrong separator so the entire string
  is parsed as a single tag.
- Verify the VSIX 2.0 `<Tags>` format (comma-separated short tags within the
  Marketplace per-tag character limit, no runaway single-tag string) and test
  packaging before dispatching the publish workflow.

## 4. Verification Checklist

- Confirm `permissions` grants `id-token: write` and `contents: read` (never
  `write-all`).
- Confirm no `NPM_TOKEN`, `VSCE_PAT`, or `VS_MARKETPLACE_TOKEN` secrets remain
  referenced in the publish job.
- Confirm the GitHub Environment restricts deployment branches/tags to your
  release branch and `v*` tags.
- Confirm `npm pack --dry-run` / `.vsix` payload contents before the live run,
  and verify the published version and provenance link afterward.
