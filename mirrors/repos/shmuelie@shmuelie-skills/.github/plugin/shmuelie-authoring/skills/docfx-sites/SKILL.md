---
name: docfx-sites
description: "DocFX documentation sites for GitHub Pages with a shared style guide (STYLE.md) and starter templates: pinned .config/dotnet-tools.json manifests, Jekyll-to-DocFX and legacy TypeDoc HTML migration, pure modern template CSS + 32x32 logo.svg navbar icon, favicon.svg/favicon.ico/apple-touch-icon.png, 1200x630 Open Graph/Twitter Card social previews, canonical URLs, title deduplication, sitemap and robots.txt, main.js navbar iconLinks, .page-actions progressive Web Share controls, _layout: landing homepages, zero-JS app screenshots staged from store/screenshots/ or assets/screenshots/, surfacing root CHANGELOG.md/PRIVACY.md, docs/guides/ section overviews, .NET API reference metadata, npm/TypeScript API docs via TypeDoc Markdown, --warningsAsErrors validation, and least-privilege GitHub Pages CI/CD with post-build HTML verification. Use when creating, migrating, styling, auditing, or troubleshooting a DocFX documentation site."
---

When creating, migrating from Jekyll, styling, auditing, or deploying a
[DocFX](https://dotnet.github.io/docfx/) documentation site (especially with
the `modern` template on GitHub Pages), apply this domain knowledge.

- **Shared style specification:** read [`STYLE.md`](STYLE.md) for the complete
  cross-project style contract and compliance checklist.
- **Starter files:** copy and adapt the canonical overlay, config, `robots.txt`,
  and workflow files from [`templates/`](templates/).

# DocFX Documentation Sites — Domain Knowledge

## 1. Local Tool Pinning & Strict Builds

Pin DocFX in a repository-local `.NET` tool manifest (`.config/dotnet-tools.json`)
so local builds and CI run the exact same version without global installs:

```json
{
  "version": 1,
  "isRoot": true,
  "tools": {
    "docfx": {
      "version": "2.82.0",
      "commands": ["docfx"],
      "rollForward": false
    }
  }
}
```

Local workflow:
```powershell
dotnet tool restore
dotnet docfx docs/docfx.json --warningsAsErrors
dotnet docfx docs/docfx.json --serve
```

- Always build with **`--warningsAsErrors`** in both local checks and CI so
  broken cross-references, invalid TOC links, and bad heading anchors fail
  immediately.
- Add both `docs/_site/` and `_site/` to `.gitignore`.
- In repository validation scripts that recursively parse `*.json`, `*.md`, or
  `*.html` files, exclude `_site/` (e.g., `^_site(?:[/\\]|$)`) so running a
  local DocFX build never causes spurious validation failures.

## 2. `docs/docfx.json`, Navigation, Footer & Surfacing Root Files

Use [`templates/docfx.json.template`](templates/docfx.json.template) as the
starting point:

```json
{
  "$schema": "https://raw.githubusercontent.com/dotnet/docfx/main/schemas/docfx.schema.json",
  "build": {
    "content": [
      {
        "files": ["**/*.md", "**/toc.yml"],
        "exclude": ["_site/**"]
      },
      {
        "src": "..",
        "files": ["CHANGELOG.md"]
      }
    ],
    "resource": [
      {
        "src": "../assets",
        "files": [
          "logo.svg",
          "favicon.svg",
          "favicon.ico",
          "apple-touch-icon.png",
          "social-preview.png"
        ],
        "dest": "images"
      },
      {
        "files": ["robots.txt"]
      }
    ],
    "sitemap": {
      "baseUrl": "https://owner.github.io/repo/",
      "priority": 0.5,
      "changefreq": "weekly"
    },
    "output": "_site",
    "template": ["default", "modern", "template"],
    "globalMetadata": {
      "_appName": "Example Project",
      "_appTitle": "Example Project",
      "_appLogoPath": "images/logo.svg",
      "_appFaviconPath": "images/favicon.ico",
      "_appFooter": "MIT License · Author Name · <a href=\"https://github.com/owner/repo\" target=\"_blank\" rel=\"noopener noreferrer\">GitHub</a>",
      "_siteBaseUrl": "https://owner.github.io/repo/",
      "_defaultDescription": "Concise fallback description for pages without frontmatter description.",
      "_socialImagePath": "images/social-preview.png",
      "_socialImageAlt": "Example Project — concise card description",
      "_enableSearch": true,
      "_enableNewTab": true,
      "_disableContribution": false,
      "_gitContribute": {
        "repo": "https://github.com/owner/repo",
        "branch": "main"
      },
      "_gitUrlPattern": "github"
    }
  }
}
```

### CRITICAL Gotcha: `toc.yml` Paths for Root-Level Files (`src: ".."`)
When `docfx.json` pulls a root repository file (such as `CHANGELOG.md`,
`PRIVACY.md`, or `SECURITY.md`) with `"src": ".."`, reference it in
`docs/toc.yml` using the relative parent path **`../CHANGELOG.md`**, not
`CHANGELOG.md`:

```yaml
- name: Home
  href: index.md
- name: Guides
  href: guides/
- name: Changelog
  href: ../CHANGELOG.md
```

Using `href: CHANGELOG.md` fails `--warningsAsErrors` with
`InvalidFileLink: Invalid file link:(~/CHANGELOG.md)` and
`Unable to find file "CHANGELOG.md" for Href referenced by TOC file "toc.yml"`.

### Navbar External Links (`public/main.js`) & Footer (`_appFooter`)
- Do **not** add a `GitHub` text item to `docs/toc.yml`. Expose GitHub (and
  optional package registry links such as NuGet `box-seam`) as navbar icon
  buttons via `docs/template/public/main.js` (`iconLinks`, auto-imported by
  DocFX `modern`'s `docfx.min.js` — see
  [`templates/template/public/main.js.template`](templates/template/public/main.js.template)).
- Format `_appFooter` as `<License> · <Author> · GitHub [· <Package Registry>]`
  with `target="_blank" rel="noopener noreferrer"`.

### Landing Homepage & Section Sidebars (`docs/guides/`)
- Set `_layout: landing` plus `title:` and `description:` YAML frontmatter on
  `docs/index.md` along with an explicit `# <Project Name>` H1 heading.
- Place narrative guides in `docs/guides/` (and domain catalogs in semantic
  folders like `docs/plugins/` or `docs/modules/`). Give every section folder
  a dedicated `<section>/index.md` ("Overview") listed first in
  `<section>/toc.yml`, referenced as `href: <section>/` from root
  `docs/toc.yml`. Enforce in repository validation scripts that every catalog
  item has a matching Markdown page and `toc.yml` entry.

## 3. `modern` Template Pure CSS, Navbar Logo & Icon Set

### Problem
In DocFX's `modern` template, pointing `_appLogoPath` at a high-resolution
raster PNG (for example, `256×256`) without CSS sizing causes the navbar logo
to render oversized or stretched, breaking header alignment.

### Fix
1. **Maintain the standard web icon set under `assets/`** and stage it into
   `images/` via `docfx.json`:
   - `assets/logo.svg` (`_appLogoPath: "images/logo.svg"`)
   - `assets/favicon.svg` (simplified SVG for `16×16` legibility)
   - `assets/favicon.ico` (`16`, `32`, `48`; `_appFaviconPath: "images/favicon.ico"`)
   - `assets/apple-touch-icon.png` (`180×180`)
   - `assets/social-preview.svg` (master) → `assets/social-preview.png` (`1200×630`)
   (See `icon-assets` for SVG/ICO authoring.)
2. **Register a single custom template overlay after `default` and `modern`**
   in `docfx.json`:
   ```json
   "template": ["default", "modern", "template"]
   ```
3. **Keep `docs/template/public/main.css` strictly to pure `modern` defaults**
   — constrain `#logo` (`32×32`, `margin-right: 0.5rem`, `flex-shrink: 0`) plus
   `.page-actions` and `.share-page-btn` layout/hidden rules (see
   [`templates/template/public/main.css`](templates/template/public/main.css)).
4. **Verify generated output** after `dotnet docfx docs/docfx.json --warningsAsErrors`:
   - Confirm `docs/_site/public/main.css`, `docs/_site/public/main.js`,
     `docs/_site/public/share.js`, and all `docs/_site/images/*` assets exist.
   - Confirm `docs/_site/index.html` references `public/main.css` and renders
     `<img id="logo" ... src="images/logo.svg">`.

## 4. Social Media Link Previews, Canonical URLs, Icons, Sitemap & Web Share

### `modern` Template `_master.tmpl` Gotchas
DocFX's built-in `templates/modern/layout/_master.tmpl` has four surprises when
adding SEO and social link-preview metadata:
1. **Duplicate `<meta name="description">`**: `_master.tmpl` renders both
   `{{#_description}}` and `{{#description}}`, emitting two description meta
   tags whenever a site-wide `_description` and per-page `description`
   frontmatter coexist.
2. **Duplicate home-page `<title>`**: `_master.tmpl` unconditionally joins
   `{{title}} | {{_appTitle}}`, producing `My Project | My Project` on
   `docs/index.md` when frontmatter `title` matches `_appTitle`.
3. **SVG `og:image` is ignored by social unfurlers**: LinkedIn, X, Bluesky,
   Discord, Slack, and Teams require a raster image (`1200×630` PNG) for
   `og:image` / `twitter:image` previews.
4. **Spurious `/#L1` on GitHub edit URLs**: DocFX can emit `sourceurl`/`docurl`
   ending in `/#L1` or `/#L<n>` instead of clean links or `#L<n>`.

### Fix: `conceptual.extension.js` (+ `ManagedReference.extension.js`) + `layout/_master.tmpl`

1. **Compute normalized metadata in `docs/template/conceptual.extension.js`**
   (full starter in [`templates/template/conceptual.extension.js`](templates/template/conceptual.extension.js)):
   - Deduplicate `_pageTitle` and set `_ogTitle`.
   - Compute single `_effectiveDescription` (`model.description` → optional
     `rootDescriptions[rawPath]` for surfaced root files without frontmatter →
     `model._defaultDescription`).
   - Normalize `sourceurl`/`docurl` (`replace(/\/#L1$/, '').replace(/\/#L(\d+)$/, '#L$1')`).
   - Compute clean directory `_canonicalUrl` (stripping trailing `index.html`)
     and absolute `_socialImageUrl` from `_siteBaseUrl` + `_socialImagePath`.
   - When the site generates `.NET` API reference `metadata`, also include
     [`templates/template/ManagedReference.extension.js`](templates/template/ManagedReference.extension.js)
     so API pages get canonical URLs, social images, and single descriptions
     while keeping DocFX's `partials/title`.

2. **Emit normalized metadata, triple icon links, and `.page-actions` in
   `docs/template/layout/_master.tmpl`** (full starter in
   [`templates/template/layout/_master.tmpl`](templates/template/layout/_master.tmpl)):
   - Keep `{{!include(/^public/.*/)}}` and omit stock `{{!include(favicon.ico)}}`
     / `{{!include(logo.svg)}}` so DocFX's default root placeholders are not
     emitted into `_site/`.
   - Emit deduplicated `<title>`, single `<meta name="description">`,
     `<link rel="canonical">`, Open Graph (including
     `<meta property="og:image:type" content="image/png">`, `1200×630`),
     Twitter Card (`summary_large_image`), and all three icon links
     (`images/favicon.ico` `sizes="any"`, `images/favicon.svg`
     `type="image/svg+xml"`, and `images/apple-touch-icon.png`).

3. **Add a privacy-friendly progressive-enhancement Web Share control**
   (zero third-party scripts or cookies):
   - Place `.contribution` (guarded by `{{^_disableContribution}}`) and the
     `hidden` `#share-page-btn` button inside a dedicated
     `<div class="page-actions d-print-none">` wrapper below `<article>`, so
     Share still renders when `_disableContribution: true`.
   - Load `<script type="module" src="./{{_rel}}public/share.js"></script>`
     (starter: [`templates/template/public/share.js`](templates/template/public/share.js)),
     which unhides `#share-page-btn` only when
     `typeof navigator.share === 'function'` and ignores `AbortError`.

4. **Ship `sitemap` + `docs/robots.txt`**:
   - Configure `"sitemap"` in `docs/docfx.json` and stage `docs/robots.txt`
     (starter: [`templates/robots.txt.template`](templates/robots.txt.template))
     referencing `https://<owner>.github.io/<repo>/sitemap.xml`.

5. **Verify emitted HTML & assets**:
   - Run `dotnet docfx docs/docfx.json --warningsAsErrors` (0 warnings).
   - Confirm `sitemap.xml`, `robots.txt`, `public/{main.css,main.js,share.js}`,
     and `images/{logo.svg,favicon.svg,favicon.ico,apple-touch-icon.png,social-preview.png}`
     are emitted, and that `index.html` has a non-duplicated `<title>`, exactly
     one `<meta name="description">`, clean directory `canonical` URL, Open
     Graph (`og:image:type`), Twitter Card, and all three icon `<link>` tags.

## 5. Migrating from Jekyll (`docs/_config.yml`)

When replacing GitHub Pages Jekyll (`actions/jekyll-build-pages`) with DocFX:
1. **Add an explicit `# H1` heading to `docs/index.md`**: Jekyll themes such as
   Cayman display frontmatter `title` in a header banner; DocFX's `modern`
   template renders only the Markdown body, so an `index.md` without `# ...`
   starts directly with body text.
2. **Remove manual inline top navigation bars** (`**[Home](index.md) · ...**`)
   from `docs/*.md`; `docs/toc.yml` now supplies top navigation automatically.
3. **Audit heading anchor slugs**: DocFX strips punctuation such as dots when
   generating heading IDs (for example, `## Shmuelie.Git` becomes
   `#shmueliegit`, while hyphens in `## my-plugin` stay `#my-plugin`). Update
   anchor links in `docs/` and `README.md` and verify with `--warningsAsErrors`.
4. **Remove `docs/_config.yml`** and update repository validation scripts to
   require `docs/docfx.json`, `docs/toc.yml`, and `.config/dotnet-tools.json`
   instead.

## 6. `.NET` API Reference Generation (`metadata`)

When generating C# API reference docs alongside conceptual guides, add a
`metadata` block to `docs/docfx.json`:

```json
"metadata": [
  {
    "src": [{ "src": "../src", "files": ["MyLib/MyLib.csproj"] }],
    "dest": "api",
    "properties": {
      "Configuration": "Release",
      "EnablePublicApiTracking": "false"
    },
    "namespaceLayout": "nested",
    "memberLayout": "samePage",
    "categoryLayout": "flattened",
    "allowCompilationErrors": false
  }
]
```

- Set **`"EnablePublicApiTracking": "false"`** when projects use
  `Microsoft.CodeAnalysis.PublicApiAnalyzers` so analyzer tracking does not
  interfere with DocFX metadata extraction.
- Keep `"allowCompilationErrors": false` so broken XML docs or build errors
  fail CI rather than silently omitting types.

## 7. Least-Privilege GitHub Pages CI/CD Workflow (`.github/workflows/pages.yml`)

Keep top-level `permissions: contents: read` so PR validation (`build-pr`)
never receives `pages: write` or `id-token: write`, scope write/OIDC
permissions strictly to non-PR `build` and `deploy` jobs, watch `assets/**`
(plus `src/**` / `*.slnx` / `global.json` when generating `.NET` API reference
`metadata`), pin actions to immutable commit SHAs with
`persist-credentials: false`, and run a post-build PowerShell HTML/asset
verification step in both `build-pr` and `build` (full starter in
[`templates/pages.yml.template`](templates/pages.yml.template)):

```yaml
name: Deploy documentation

on:
  push:
    branches: [main]
    paths:
      - 'docs/**'
      - 'assets/**'
      - 'CHANGELOG.md'
      - '.config/dotnet-tools.json'
      - '.github/workflows/pages.yml'
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
    paths:
      - 'docs/**'
      - 'assets/**'
      - 'CHANGELOG.md'
      - '.config/dotnet-tools.json'
      - '.github/workflows/pages.yml'
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build-pr:
    if: github.event_name == 'pull_request' && github.event.pull_request.draft == false
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<pinned-sha> # v5
        with:
          persist-credentials: false
      - uses: actions/setup-dotnet@<pinned-sha> # v5
        with:
          dotnet-version: 10.0.x
      - uses: actions/cache@<pinned-sha> # v4
        with:
          path: ~/.nuget/packages
          key: ${{ runner.os }}-docfx-${{ hashFiles('.config/dotnet-tools.json') }}
          restore-keys: |
            ${{ runner.os }}-docfx-
      - run: dotnet tool restore
      - run: dotnet docfx docs/docfx.json --warningsAsErrors
      # Plus post-build HTML/asset verification — see templates/pages.yml.template

  build:
    if: github.event_name != 'pull_request'
    permissions:
      contents: read
      pages: write
      id-token: write
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<pinned-sha> # v5
        with:
          persist-credentials: false
      - uses: actions/setup-dotnet@<pinned-sha> # v5
        with:
          dotnet-version: 10.0.x
      - uses: actions/cache@<pinned-sha> # v4
        with:
          path: ~/.nuget/packages
          key: ${{ runner.os }}-docfx-${{ hashFiles('.config/dotnet-tools.json') }}
          restore-keys: |
            ${{ runner.os }}-docfx-
      - run: dotnet tool restore
      - run: dotnet docfx docs/docfx.json --warningsAsErrors
      # Plus post-build HTML/asset verification — see templates/pages.yml.template
      - uses: actions/configure-pages@<pinned-sha> # v5
        with:
          enablement: true
      - uses: actions/upload-pages-artifact@<pinned-sha> # v3
        with:
          path: docs/_site

  deploy:
    if: github.event_name != 'pull_request'
    needs: build
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - id: deployment
        uses: actions/deploy-pages@<pinned-sha> # v4
```

- For Windows-heavy repositories using self-hosted runners, offload DocFX builds
  and pure doc checks (`-p:EnableWindowsTargeting=true -p:RuntimeIdentifier=`)
  to Linux runners (`ubuntu-latest` or self-hosted Linux) — see
  `windows-self-hosted-runner`.

## 8. App Screenshots (Zero-JS, Single Source of Truth)

For desktop and Microsoft Store app sites, include authentic UI screenshots on
the landing page and relevant feature guides without duplicating binaries or
adding JavaScript lightboxes (full specification in [`STYLE.md`](STYLE.md)):

1. **Stage directly from the canonical folder in `docs/docfx.json`:**
   - Microsoft Store apps using `store-listing-automation` already keep
     canonical `1920×1080` PNGs in `store/screenshots/` (with end-user alt
     captions in `store/listing.json`). Non-Store GUI apps keep them in
     `assets/screenshots/`.
   - Add a `resource` entry to stage them into `images/screenshots`:
     ```json
     {
       "src": "../store/screenshots",
       "files": ["*.png"],
       "dest": "images/screenshots"
     }
     ```
   - Watch `'store/screenshots/**'` in `.github/workflows/pages.yml` `paths:`
     triggers and verify emitted `docs/_site/images/screenshots/*.png` plus
     `images/screenshots/` references in `docs/_site/index.html` in the
     post-build check (see
     [`templates/pages.yml.template`](templates/pages.yml.template)).
2. **Use zero-JS `<figure class="app-screenshot">` and `.screenshot-grid` markup:**
   - On `docs/index.md`, place one eager-loaded hero screenshot directly below
     the lead paragraph / `<ms-store-badge>`, with intrinsic `width`/`height`
     attributes (`width="1920" height="1080"`) to avoid CLS and an optional
     `<a href="images/screenshots/<file>.png">` wrapper so readers can view the
     full-resolution PNG without JS.
   - Group 2–4 additional landing-page screenshots in
     `<div class="screenshot-grid">` with `loading="lazy"`, and embed
     feature-specific screenshots inline in `docs/guides/*.md` using
     `../images/screenshots/<file>.png` so `--warningsAsErrors` validates links.
   - Align alt text and `<figcaption>` copy with `store/listing.json`
     (`<= 200` chars, no implementation jargon).
3. **Theme-aware light/dark pairs (`data-bs-theme`):**
   - When an app has matching light and dark screenshots, include both inside
     one `<figure class="app-screenshot">` with `class="screenshot-light"` and
     `class="screenshot-dark"`. [`templates/template/public/main.css`](templates/template/public/main.css)
     keys visibility on `[data-bs-theme="dark"]` / `[data-bs-theme="light"]` so
     DocFX `modern`'s manual navbar theme switcher swaps them automatically.

## 9. Microsoft Store Badges & Legacy Privacy URL Preservation

- **Microsoft Store `<ms-store-badge>` web component:** For published Microsoft
  Store apps, embed the official Microsoft Store badge script and web component
  on landing/installation pages:
  ```html
  <script type="module" src="https://get.microsoft.com/badge/ms-store-badge.bundled.js"></script>
  <ms-store-badge productid="<STORE_PRODUCT_ID>" window-mode="direct" theme="auto" size="large"></ms-store-badge>
  ```
- **Preserve legacy Jekyll Privacy Policy URLs (CRITICAL for Store apps):**
  When migrating a published Microsoft Store app's site from Jekyll to DocFX, keep
  the previously published Privacy Policy URL (e.g., `/privacy/`) working via a
  redirect stub or matching output path so live Store listings and installed
  apps never hit a 404.

## 10. npm / TypeScript Package Sites (TypeDoc Markdown & Migration)

DocFX's built-in `metadata` extractor only inspects `.NET` assemblies. For npm
and TypeScript libraries, generate ephemeral Markdown API reference pages with
**`typedoc` + `typedoc-plugin-markdown`** right before running DocFX so API
pages share the exact same `modern` layout, search index, canonical URLs, Open
Graph metadata, and Web Share controls as conceptual guides (full contract in
[`STYLE.md`](STYLE.md)):

1. **Generate ephemeral `docs/api/` Markdown + `docs/api/toc.yml`:**
   - Copy [`templates/typedoc.json.template`](templates/typedoc.json.template)
     to `typedoc.json` and
     [`templates/generate-api-toc.mjs.template`](templates/generate-api-toc.mjs.template)
     to `scripts/generate-api-toc.mjs`.
   - Wire `package.json` scripts (using `pnpm` or `npm`):
     ```json
     {
       "scripts": {
         "docs:api": "typedoc && node scripts/generate-api-toc.mjs",
         "docs:build": "pnpm run docs:api && dotnet docfx docs/docfx.json --warningsAsErrors"
       }
     }
     ```
   - **Add `docs/api/` (alongside `docs/_site/` and `_site/`) to `.gitignore`**
     — never commit generated API Markdown or HTML to git.
   - Reference the section in `docs/toc.yml` as `- name: API Reference` /
     `href: api/`.

2. **TypeDoc + DocFX `--warningsAsErrors` gotchas:**
   - **`"readme": "none"`**: stops TypeDoc from copying root `README.md` into
     `docs/api/`, which otherwise introduces broken repo-relative links
     (`./LICENSE`, `./docs/...`) that fail `--warningsAsErrors`.
   - **`"sanitizeComments": true` + `"useCodeBlocks": true`**: prevents raw
     TypeScript generic syntax (`<T>`, `<K, V>`) in JSDoc/TSDoc from being
     parsed as invalid HTML tags by DocFX's Markdig renderer.
   - **`"hideBreadcrumbs": true` + `"hidePageHeader": true`**: avoids
     duplicating DocFX `modern`'s built-in navbar and breadcrumb chrome.
   - **`"entryFileName": "index.md"` + `"fileExtension": ".md"`**: matches
     DocFX directory routing (`href: api/` → `api/index.html`).

3. **Migrating from legacy committed TypeDoc HTML (`<branch>:/docs`):**
   - Delete committed TypeDoc output (`docs/.nojekyll`, `docs/*.html`,
     `docs/assets/`, `docs/classes/`, `docs/functions/`, `docs/interfaces/`,
     `docs/enums/`, `docs/types/`, `docs/variables/`, etc.) and retire legacy
     `typedoc --out docs` or `gulp-typedoc` scripts.
   - Switch GitHub Pages from **Deploy from a branch (`<branch>:/docs`)** to
     **GitHub Actions** via `.github/workflows/pages.yml` (match the repository's
     actual default branch — `main` or `master` — in both `pages.yml` and
     `_gitContribute.branch`).
   - Move API reference cleanly under `/api/`. Legacy TypeDoc root paths
     (`/modules.html`, `/functions/*.html`) do not require redirect stubs by
     default; add targeted HTML redirect stubs only when a specific legacy URL
     has high-value external backlinks.

4. **npm branding, tarball hygiene & dual-toolchain CI:**
   - Add the npm registry navbar button in `docs/template/public/main.js` using
     `icon: 'box-seam'`, `href: 'https://www.npmjs.com/package/<pkg>'`,
     `title: 'npm Package'`, and append `· npm` to `_appFooter` in
     `docs/docfx.json`.
   - Set `"homepage": "https://<owner>.github.io/<repo>/"` in `package.json` and
     keep `"files"` explicitly allow-listed (or exclude `docs/`, `assets/`,
     `.config/`, and `typedoc.json` in `.npmignore`). Always verify with
     `pnpm pack --dry-run` (or `npm pack --dry-run`) that no DocFX site files
     enter the published npm tarball.
   - In `.github/workflows/pages.yml`, run Node + `pnpm`/`npm` (`docs:api`)
     before `dotnet tool restore` + `dotnet docfx --warningsAsErrors`, watch
     `src/**`, `package.json`, lockfiles, `tsconfig.json`, and `typedoc.json`,
     and assert `docs/_site/api/index.html` exists in post-build verification
     (see [`templates/pages.yml.template`](templates/pages.yml.template)).
