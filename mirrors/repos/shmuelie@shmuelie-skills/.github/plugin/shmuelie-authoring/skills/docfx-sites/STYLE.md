# Shared DocFX Site Style Guide

Canonical style and architecture standard for GitHub Pages documentation sites
built with [DocFX](https://dotnet.github.io/docfx/) (`modern` template). Use
this guide together with the starter files in [`templates/`](templates/) when
creating a new site or auditing an existing one.

---

## 1. Directory & Asset Contract

Every documentation site follows one predictable repository layout:

```text
<repo>/
├── .config/
│   └── dotnet-tools.json          # Pins docfx (e.g., 2.82.0, rollForward: false)
├── .github/
│   └── workflows/
│       └── pages.yml              # Least-privilege PR check + Pages deploy + HTML verify
├── assets/
│   ├── logo.svg                   # Navbar SVG logo (master vector)
│   ├── favicon.svg                # Simplified high-contrast SVG favicon (16×16 clarity)
│   ├── favicon.ico                # Multi-size ICO (16×16, 32×32, 48×48)
│   ├── apple-touch-icon.png       # 180×180 PNG for iOS home-screen bookmarks
│   ├── social-preview.svg         # Master vector source for Open Graph / Twitter card
│   ├── social-preview.png         # Rasterized 1200×630 PNG served at images/social-preview.png
│   └── screenshots/               # Optional (non-Store GUI apps): canonical app screenshots
├── store/                         # Optional (Microsoft Store apps — see store-listing-automation)
│   └── screenshots/               # Canonical 1920×1080 PNG screenshots staged to images/screenshots/
├── docs/
│   ├── docfx.json                 # Site config, resource staging, sitemap, globalMetadata
│   ├── toc.yml                    # Top-level navigation (site pages only; no GitHub link)
│   ├── index.md                   # Landing homepage (_layout: landing)
│   ├── robots.txt                 # Crawler policy + Sitemap directive
│   ├── api/                       # Optional (gitignored): generated .NET or TypeDoc API docs
│   ├── guides/                    # Narrative guides (or domain catalog such as plugins/, modules/)
│   │   ├── index.md               # Section overview page ("Overview")
│   │   ├── toc.yml                # Section sidebar TOC (starts with index.md)
│   │   └── <guide>.md
│   └── template/                  # Custom overlay registered after ["default", "modern"]
│       ├── conceptual.extension.js
│       ├── ManagedReference.extension.js  # Include when generating .NET API reference
│       ├── layout/
│       │   └── _master.tmpl
│       └── public/
│           ├── main.css
│           ├── main.js            # Navbar iconLinks (GitHub + optional package registry)
│           └── share.js           # Progressive-enhancement Web Share control
├── scripts/
│   └── generate-api-toc.mjs       # Optional (npm/TS packages): generates docs/api/toc.yml
├── typedoc.json                   # Optional (npm/TS packages): typedoc-plugin-markdown config
├── CHANGELOG.md                   # Surfaced via "src": ".." and href: ../CHANGELOG.md
├── PRIVACY.md                     # Optional; surfaced via "src": ".." when applicable
└── SECURITY.md                    # Optional; surfaced via "src": ".." when applicable
```

### Asset Specification

All five web assets under `assets/` are staged into `images/` via `docfx.json`
`resource`:

| Source Path | Staged Path | Format / Size | Role |
| --- | --- | --- | --- |
| `assets/logo.svg` | `images/logo.svg` | Vector SVG | `_appLogoPath` navbar logo (crisp at all DPIs and themes) |
| `assets/favicon.svg` | `images/favicon.svg` | Simplified vector SVG | `<link rel="icon" type="image/svg+xml">` optimized for `16×16` legibility |
| `assets/favicon.ico` | `images/favicon.ico` | Multi-size ICO (`16`, `32`, `48`) | `_appFaviconPath` and `<link rel="icon" sizes="any">` |
| `assets/apple-touch-icon.png` | `images/apple-touch-icon.png` | `180×180` PNG | `<link rel="apple-touch-icon">` |
| `assets/social-preview.svg` | *(source only)* | `1200×630` SVG | Committed master source for regenerating `social-preview.png` |
| `assets/social-preview.png` | `images/social-preview.png` | `1200×630` PNG | `_socialImagePath` for `og:image` and `twitter:image` |
| `store/screenshots/*.png` *(Store apps)* or `assets/screenshots/*.png` *(non-Store apps)* | `images/screenshots/*.png` | `1920×1080` PNG (16:9) | App UI screenshots staged directly from their single source of truth |

- Always commit both SVG masters (`logo.svg`, `favicon.svg`, `social-preview.svg`)
  and their raster outputs (`favicon.ico`, `apple-touch-icon.png`,
  `social-preview.png`).
- **Single source of truth for app screenshots:** For desktop/GUI apps (and
  especially Microsoft Store apps using `store-listing-automation`), stage
  canonical screenshots directly from `store/screenshots/` (or
  `assets/screenshots/` for non-Store apps) into `images/screenshots` via
  `docs/docfx.json` `resource` rather than duplicating PNG binaries under
  `docs/`:
  ```json
  {
    "src": "../store/screenshots",
    "files": ["*.png"],
    "dest": "images/screenshots"
  }
  ```
  Reference staged screenshots with relative paths (`images/screenshots/<file>.png`
  from `docs/index.md` and `../images/screenshots/<file>.png` from
  `docs/guides/<page>.md`) so `dotnet docfx --warningsAsErrors` verifies every
  image reference.
- Keep `docs/_site/` and `_site/` in `.gitignore` (plus `docs/api/` when
  generating TypeDoc Markdown API pages), and exclude `_site/` from any
  repository JSON/Markdown validation scripts.
- **npm tarball hygiene *(npm packages)*:** Keep `package.json` `"files"`
  explicitly allow-listed (for example, `["dist", "README.md", "LICENSE"]`) or
  exclude `docs/`, `assets/`, `.config/`, `typedoc.json`, and
  `scripts/generate-api-toc.mjs` in `.npmignore`, and verify with
  `pnpm pack --dry-run` (or `npm pack --dry-run`) that no documentation files
  enter the published package.

---

## 2. Visual & Social Card Style

### CSS (`docs/template/public/main.css`)

Keep DocFX `modern`'s built-in Bootstrap light/dark theme untouched. Only add
the minimal structural rules for the navbar logo, bottom page-action bar, and
opt-in app screenshot figures (see
[`templates/template/public/main.css`](templates/template/public/main.css)):

- `#logo`: `width: 32px; height: 32px; margin-right: 0.5rem; flex-shrink: 0;`
- `.page-actions`: responsive flex row aligning `.contribution` and
  `#share-page-btn` with `margin-top: 2rem` and `gap: 0.75rem`.
- `.share-page-btn` / `.share-page-btn[hidden]`: inline-flex icon+label alignment
  and explicit `display: none` when `hidden` so Bootstrap button styles never
  override the HTML `hidden` attribute.
- `.app-screenshot` / `.screenshot-grid` / `.screenshot-light` /
  `.screenshot-dark` *(opt-in for app sites; zero-JS)*:
  - Subtle Bootstrap-token frame (`1px solid var(--bs-border-color)`,
    `border-radius: 0.5rem`, `box-shadow: var(--bs-box-shadow-sm)`),
    `max-width: 100%; height: auto;`, and muted `<figcaption>` typography
    (`var(--bs-secondary-color)`).
  - `.screenshot-grid`: responsive 2-column CSS Grid
    (`grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 1.25rem;`)
    for multi-screenshot showcases.
  - `.screenshot-light` / `.screenshot-dark`: theme-aware screenshot pair
    visibility keyed on `[data-bs-theme="dark"]` and `[data-bs-theme="light"]`
    so switching DocFX `modern`'s navbar theme toggle swaps screenshots
    immediately without JavaScript.

Do not override DocFX `modern` link colors, typography, or unstyled article
images unless a specific project requirement demands it. Keep screenshot viewing
zero-JS: wrap `<img>` in `<a href="images/screenshots/<file>.png">` when readers
benefit from opening the full `1920×1080` PNG rather than adding a lightbox
script.

### Social Preview Card (`assets/social-preview.svg` → `assets/social-preview.png`)

Exact visual layout is left per project so each project can express its own
brand identity, provided every card meets these requirements:

- **Dimensions & format:** exact `1200×630` PNG (`image/png`), rasterized from a
  committed `assets/social-preview.svg` master (never use SVG directly for
  `og:image`).
- **Required content:** project emblem/logo, readable project title, concise
  1–2 line tagline, and site URL (or concise project highlights).
- **Legibility & safe area:** strong text-to-background contrast (works when
  downscaled to ~300px wide in chat/social feeds) and generous outer margin so
  center-cropped previews never clip text or the emblem.
- **Metadata pairing:** set `_socialImagePath: "images/social-preview.png"` and
  a descriptive `_socialImageAlt` in `docs/docfx.json`.

---

## 3. Information Architecture, Navigation & Page Chrome

### Homepage (`docs/index.md`)

- Use `_layout: landing` in YAML frontmatter for a clean full-width landing
  page without the right-hand "In this article" affix:

```markdown
---
_layout: landing
title: Example Project
description: Concise one-sentence summary for search results and social cards.
---

# Example Project

One concise lead paragraph explaining what the project does and why it exists.

## Highlights
...

## Quick start
...

## Documentation
...
```

- Always include an explicit `# <Project Name>` H1 heading matching `_appTitle`.
  `conceptual.extension.js` deduplicates `<title>` so the browser tab renders
  `Example Project` instead of `Example Project | Example Project`.
- Give every conceptual page under `docs/` explicit `title:` and `description:`
  YAML frontmatter.

### App Screenshots on Landing Pages & Feature Guides

For desktop and Microsoft Store app sites, show authentic app UI alongside the
written documentation using zero-JS HTML `<figure>` markup:

- **Hero screenshot on `docs/index.md`:** Place one primary screenshot directly
  below the lead paragraph (and `<ms-store-badge>`, when present). Keep the
  above-the-fold hero image eager-loaded (omit `loading="lazy"`) and specify
  intrinsic `width` and `height` attributes (e.g., `width="1920" height="1080"`)
  to prevent layout shift:
  ```html
  <figure class="app-screenshot">
    <a href="images/screenshots/01-main-view.png">
      <img src="images/screenshots/01-main-view.png" alt="Main application window showing live status and controls." width="1920" height="1080">
    </a>
    <figcaption>Main application window showing live status and controls.</figcaption>
  </figure>
  ```
- **Light/dark theme pairs:** When the app provides matching light and dark
  screenshots (for example, `01-dashboard.png` dark and `02-dashboard-light.png`
  light), place both inside the same `<figure class="app-screenshot">` with
  `class="screenshot-dark"` and `class="screenshot-light"` on the wrapping `<a>`
  (or directly on `<img>` when unlinked, so hidden links are not keyboard-focusable)
  and DocFX `modern`'s `data-bs-theme` switcher displays the matching theme
  automatically.
- **Concise landing gallery:** When highlighting multiple views on `docs/index.md`,
  group 2–4 key screenshots in `<div class="screenshot-grid">` with
  `loading="lazy"` rather than stacking every screenshot vertically.
- **Contextual feature guides (`docs/guides/*.md`):** Embed task-specific
  screenshots inline in the guide section that explains each feature
  (`../images/screenshots/<file>.png`, `loading="lazy"`).
- **Alt text & captions:** Align alt text and `<figcaption>` copy with the
  concise, end-user descriptions in `store/listing.json` (`<= 200` chars, no
  implementation jargon).

### Sections & Sidebar TOCs (`docs/guides/`)

- Place narrative documentation in `docs/guides/` (repositories whose primary
  surface is a catalog—such as plugins or PowerShell modules—may also use a
  domain-named folder like `docs/plugins/` or `docs/modules/`).
- Every section folder MUST contain:
  1. `index.md` — a dedicated overview page for the section.
  2. `toc.yml` — starting with `- name: Overview` / `href: index.md`, followed
     by the section's pages.
- Reference sections from root `docs/toc.yml` by directory path (`href: guides/`).

### Root Repository Files (`CHANGELOG.md`, `PRIVACY.md`, `SECURITY.md`)

- Surface root Markdown files directly with `"src": ".."` in `docs/docfx.json`
  and parent-relative links in `docs/toc.yml` (`href: ../CHANGELOG.md`,
  `href: ../PRIVACY.md`, `href: ../SECURITY.md`).
- Because root repository files do not carry DocFX YAML frontmatter, supply
  optional per-file fallback descriptions in `rootDescriptions` inside
  `docs/template/conceptual.extension.js` (otherwise they cleanly inherit
  `_defaultDescription`).

### Top Navigation (`docs/toc.yml`) & Navbar Icon Links (`public/main.js`)

- Keep `docs/toc.yml` focused strictly on site sections and surfaced docs:

```yaml
- name: Home
  href: index.md
- name: Guides
  href: guides/
- name: API Reference
  href: api/
- name: Changelog
  href: ../CHANGELOG.md
```

- **Do not** add a `GitHub` text item to `docs/toc.yml`. Instead, expose
  external links as Bootstrap icon buttons on the right side of the navbar via
  `docs/template/public/main.js` (automatically imported by DocFX `modern`'s
  `docfx.min.js`):

```javascript
export default {
  iconLinks: [
    {
      icon: 'github',
      href: 'https://github.com/<owner>/<repo>',
      title: 'GitHub Repository'
    }
    // Optional package registry link (e.g., NuGet, PowerShell Gallery, npm):
    // {
    //   icon: 'box-seam',
    //   href: 'https://www.npmjs.com/package/<package-name>',
    //   title: 'npm Package'
    // }
  ]
};
```

### Footer (`_appFooter`)

Use a consistent middle-dot-separated footer in `docs/docfx.json`:

```text
<License> · <Author> · <a href="https://github.com/<owner>/<repo>" target="_blank" rel="noopener noreferrer">GitHub</a>
```

Append a package-registry link when the repository publishes packages (for
example, `· <a href="https://www.nuget.org/profiles/<owner>" target="_blank" rel="noopener noreferrer">NuGet</a>`
or `· <a href="https://www.npmjs.com/package/<package-name>" target="_blank" rel="noopener noreferrer">npm</a>`).

### npm / TypeScript Package Sites & TypeDoc API Reference

For TypeScript / JavaScript npm libraries:

- **Landing page (`docs/index.md`) & `package.json`:** Include concise install
  commands (`npm install <pkg>` / `pnpm add <pkg>`) and a minimal ESM/TypeScript
  quick-start example on `docs/index.md`. Set `"homepage"` in `package.json` to
  `https://<owner>.github.io/<repo>/`, and match `_gitContribute.branch` to the
  repository's actual default branch (`main` or `master`).
- **Ephemeral TypeDoc Markdown (`docs/api/`):** Use `typedoc` with
  `typedoc-plugin-markdown` (starter:
  [`templates/typedoc.json.template`](templates/typedoc.json.template)) plus
  [`templates/generate-api-toc.mjs.template`](templates/generate-api-toc.mjs.template)
  to generate gitignored `docs/api/*.md` and `docs/api/toc.yml` right before
  `dotnet docfx docs/docfx.json --warningsAsErrors`. Required TypeDoc settings
  for clean Markdig / `--warningsAsErrors` builds:
  - `"entryFileName": "index.md"`, `"fileExtension": ".md"`, `"readme": "none"`
  - `"hideBreadcrumbs": true`, `"hidePageHeader": true`
  - `"useCodeBlocks": true`, `"sanitizeComments": true`
  - `"excludeExternals": true`, `"excludePrivate": true`, `"excludeInternal": true`
- **Legacy TypeDoc HTML URLs:** Moving API reference under `/api/` is a clean
  break by default; retire committed `docs/*.html`, `docs/assets/`, and
  `docs/.nojekyll` when switching GitHub Pages to GitHub Actions. Add targeted
  HTML redirect stubs only when specific legacy URLs have high-value external
  backlinks.

### Page Actions & Progressive Web Share

Place `.contribution` and `#share-page-btn` inside a dedicated
`.page-actions.d-print-none` wrapper directly below `<article>` in
`docs/template/layout/_master.tmpl`:

- Separating `.page-actions` from `{{^_disableContribution}}` ensures the Share
  button still renders when a repository disables edit links
  (`_disableContribution: true`).
- `docs/template/public/share.js` unhides `#share-page-btn` only when
  `typeof navigator.share === 'function'`, passes `data-share-title`,
  `data-share-text`, and `data-share-url`, and ignores `AbortError`. Zero
  third-party scripts, cookies, or trackers.

---

## 4. Template Overlay, Metadata & SEO Contract

Use `docs/template/` as the sole custom overlay (`"template": ["default", "modern", "template"]`).

### `docs/template/conceptual.extension.js` (and `ManagedReference.extension.js`)

Responsibilities (see [`templates/template/conceptual.extension.js`](templates/template/conceptual.extension.js)):

1. **Title deduplication:** sets `_pageTitle` to `rawTitle + ' | ' + appTitle`
   only when `rawTitle !== appTitle`; otherwise `rawTitle || appTitle`. Sets
   `_ogTitle` to `rawTitle || appTitle`.
2. **Single effective description:** resolves `_effectiveDescription` in order:
   page `description` → `rootDescriptions[rawPath]` → `_defaultDescription`.
3. **Clean canonical URLs:** combines `_siteBaseUrl` (trailing slash stripped)
   with normalized `_path`, removing trailing `index.html` so root and section
   index pages canonicalize to directory URLs (`https://owner.github.io/repo/`
   and `https://owner.github.io/repo/guides/`).
4. **Absolute social image URL:** computes `_socialImageUrl` from
   `_siteBaseUrl` + `_socialImagePath`.
5. **GitHub edit-link normalization:** strips spurious `/#L1` and fixes
   `/#L<n>` → `#L<n>` on `model.sourceurl` and `model.docurl`.

When a site also generates `.NET` API reference pages (`metadata` in
`docs/docfx.json`), include
[`templates/template/ManagedReference.extension.js`](templates/template/ManagedReference.extension.js)
so generated API pages receive the same canonical URL, single description
(falling back to stripped XML `<summary>` then `_defaultDescription`), social
image URL, and `sourceurl` normalization while preserving DocFX's built-in API
page title partial (`partials/title`).

### `docs/template/layout/_master.tmpl`

Responsibilities (see [`templates/template/layout/_master.tmpl`](templates/template/layout/_master.tmpl)):

- Keep `{{!include(/^public/.*/)}}` and omit stock `{{!include(favicon.ico)}}`
  / `{{!include(logo.svg)}}` so DocFX's default root placeholder icons are not
  copied into `_site/`.
- Emit deduplicated `<title>` and `<meta name="title">`, exactly one
  `<meta name="description">`, and `<link rel="canonical">`.
- Emit Open Graph tags: `og:type` (`website`), `og:site_name`, `og:title`,
  `og:description`, `og:url`, `og:image`, `og:image:type` (`image/png`),
  `og:image:width` (`1200`), `og:image:height` (`630`), and `og:image:alt`.
- Emit Twitter/X Card tags: `twitter:card` (`summary_large_image` when
  `_socialImageUrl` is set, else `summary`), `twitter:title`,
  `twitter:description`, `twitter:image`, and `twitter:image:alt`.
- Emit all three icon links:
  - `<link rel="icon" href="{{_rel}}{{{_appFaviconPath}}}{{^_appFaviconPath}}images/favicon.ico{{/_appFaviconPath}}" sizes="any">`
  - `<link rel="icon" href="{{_rel}}images/favicon.svg" type="image/svg+xml">`
  - `<link rel="apple-touch-icon" href="{{_rel}}images/apple-touch-icon.png">`
- Load `./{{_rel}}public/docfx.min.js` and `./{{_rel}}public/share.js`.

### Sitemap & `robots.txt`

- Configure `"sitemap"` in `docs/docfx.json`:
  ```json
  "sitemap": {
    "baseUrl": "https://<owner>.github.io/<repo>/",
    "priority": 0.5,
    "changefreq": "weekly"
  }
  ```
- Ship `docs/robots.txt` (staged via `"resource": [{ "files": ["robots.txt"] }]`)
  allowing `/` and pointing to `https://<owner>.github.io/<repo>/sitemap.xml`.

---

## 5. GitHub Pages CI/CD & Post-Build Verification

Standard workflow path: **`.github/workflows/pages.yml`** (starter:
[`templates/pages.yml.template`](templates/pages.yml.template)).

### Security & Trigger Rules

- Top-level `permissions: contents: read` only; scope `pages: write` and
  `id-token: write` strictly to non-PR `build` and `deploy` jobs.
- Pin every GitHub Action to an immutable commit SHA with a version comment and
  `persist-credentials: false` on checkout.
- Watch `docs/**`, `assets/**`, surfaced root Markdown files (`CHANGELOG.md`,
  etc.), `.config/dotnet-tools.json`, and `.github/workflows/pages.yml`.
- For Microsoft Store apps staging screenshots from `store/screenshots/`, also
  watch `store/screenshots/**` so refreshed screenshots automatically redeploy
  the site.
- For sites generating `.NET` API reference `metadata`, also watch `src/**`,
  the solution file, and `global.json`, and run `dotnet restore` + `dotnet build
  -c Release --no-restore` before `dotnet docfx`.
- For npm / TypeScript package sites generating TypeDoc Markdown API docs, also
  watch `src/**`, `package.json`, the lockfile (`pnpm-lock.yaml` /
  `package-lock.json`), `tsconfig.json`, and `typedoc.json`, and run Node
  dependency installation + `docs:api` (`typedoc` + `generate-api-toc.mjs`)
  before `dotnet docfx`.

### Standardized Post-Build Verification Step

Run the same PowerShell verification in both `build-pr` and `build` immediately
after `dotnet docfx docs/docfx.json --warningsAsErrors` to catch template,
asset, or metadata regressions before deploy:

1. **Required output files exist:** `docs/_site/index.html`,
   `docs/_site/sitemap.xml`, `docs/_site/robots.txt`,
   `docs/_site/public/main.css`, `docs/_site/public/main.js`,
   `docs/_site/public/share.js`, `docs/_site/images/logo.svg`,
   `docs/_site/images/favicon.svg`, `docs/_site/images/favicon.ico`,
   `docs/_site/images/apple-touch-icon.png`, and
   `docs/_site/images/social-preview.png`.
2. **App screenshots staged & referenced *(app sites only)*:** confirm
   `docs/_site/images/screenshots/` contains the expected `.png` files and
   `docs/_site/index.html` references `images/screenshots/`.
3. **TypeScript API output exists *(npm / TypeScript sites only)*:** confirm
   `docs/_site/api/index.html` is emitted.
4. **Homepage `<title>` is not duplicated:** `<title><AppTitle></title>` (not
   `<AppTitle> | <AppTitle>`).
5. **Exactly one `<meta name="description">` tag** per emitted page.
6. **Canonical URL, Open Graph, Twitter Card, and triple icon links** are
   present and point to the expected HTTPS base URL and `images/` paths.

---

## 6. Site Compliance Checklist

Use this checklist before merging any new site or style alignment PR:

- [ ] `.config/dotnet-tools.json` pins `docfx` (`rollForward: false`); `_site/` and `docs/_site/` are gitignored.
- [ ] `assets/` contains `logo.svg`, `favicon.svg`, `favicon.ico` (`16`/`32`/`48`), `apple-touch-icon.png` (`180×180`), `social-preview.svg`, and `social-preview.png` (`1200×630`), staged to `images/`.
- [ ] *(App sites)* Canonical screenshots in `store/screenshots/` (or `assets/screenshots/`) are staged to `images/screenshots` with no duplicate binaries, rendered via zero-JS `.app-screenshot` / `.screenshot-grid` figures with intrinsic dimensions and concise alt text, watched in `pages.yml`, and verified post-build.
- [ ] *(npm / TypeScript package sites)* `typedoc` + `typedoc-plugin-markdown` + `generate-api-toc.mjs` generate gitignored `docs/api/` right before DocFX, npm `box-seam` navbar/footer links are wired, `pages.yml` runs the dual Node + .NET pipeline and verifies `docs/_site/api/index.html`, and `pack --dry-run` confirms no DocFX files enter the npm tarball.
- [ ] `docs/template/` overlay is registered as `["default", "modern", "template"]`.
- [ ] `docs/template/public/main.css` keeps pure `modern` defaults (only `#logo` `32×32`, `.page-actions`, `.share-page-btn`, and opt-in `.app-screenshot` / `.screenshot-grid` / `.screenshot-light` / `.screenshot-dark` rules).
- [ ] `docs/template/public/main.js` defines `iconLinks` (GitHub + optional package registry); `docs/toc.yml` has no `GitHub` text item.
- [ ] `docs/docfx.json` sets `_appFooter` to `<License> · <Author> · GitHub [· <Registry>]`, enables `_enableSearch`, `_enableNewTab`, `_gitUrlPattern: "github"`, and configures `sitemap`.
- [ ] `docs/index.md` sets `_layout: landing`, `title`, `description`, and an explicit `# <Project Name>` H1.
- [ ] Narrative guides live under `docs/guides/` (with `<section>/index.md` listed first in `<section>/toc.yml`); root files (`CHANGELOG.md`, etc.) are surfaced via `"src": ".."` and `../` TOC links.
- [ ] `docs/template/conceptual.extension.js` (plus `ManagedReference.extension.js` if API docs exist) and `layout/_master.tmpl` emit deduplicated `<title>`, single description, clean canonical URLs, Open Graph (`og:image:type`), Twitter Card, triple icon links, and `.page-actions` with `#share-page-btn` (`public/share.js`).
- [ ] `docs/robots.txt` is staged and references `sitemap.xml`.
- [ ] `.github/workflows/pages.yml` uses least-privilege `build-pr`/`build`/`deploy` jobs, pinned action SHAs, `--warningsAsErrors`, and post-build HTML/asset verification.
