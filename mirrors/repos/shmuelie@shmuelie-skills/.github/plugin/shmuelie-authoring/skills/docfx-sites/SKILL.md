---
name: docfx-sites
description: "DocFX documentation sites for GitHub Pages: pinned .config/dotnet-tools.json manifests, Jekyll-to-DocFX migration, modern template SVG navbar logo + 32x32 CSS sizing, Open Graph/Twitter Card social previews, canonical URLs, title deduplication, dual favicons, progressive Web Share controls, surfacing root CHANGELOG.md/PRIVACY.md, section sidebar TOCs, .NET API reference metadata, --warningsAsErrors validation, and least-privilege GitHub Pages CI/CD. Use when creating, migrating, styling, or troubleshooting a DocFX documentation site."
---

When creating, migrating from Jekyll, styling, or deploying a
[DocFX](https://dotnet.github.io/docfx/) documentation site (especially with
the `modern` template on GitHub Pages), apply this domain knowledge.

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

## 2. `docs/docfx.json`, Navigation & Surfacing Root Files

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
        "files": ["icon.svg"],
        "dest": "images"
      }
    ],
    "output": "_site",
    "template": ["default", "modern", "template"],
    "globalMetadata": {
      "_appName": "Example Project",
      "_appTitle": "Example Project",
      "_appLogoPath": "images/icon.svg",
      "_appFaviconPath": "images/icon.svg",
      "_appFooter": "Example Project — MIT License",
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
When `docfx.json` pulls a root repository file (such as `CHANGELOG.md` or
`PRIVACY.md`) with `"src": ".."`, reference it in `docs/toc.yml` using the
relative parent path **`../CHANGELOG.md`**, not `CHANGELOG.md`:

```yaml
- name: Home
  href: index.md
- name: Guides
  href: guides/
- name: Changelog
  href: ../CHANGELOG.md
- name: GitHub
  href: https://github.com/owner/repo
```

Using `href: CHANGELOG.md` fails `--warningsAsErrors` with
`InvalidFileLink: Invalid file link:(~/CHANGELOG.md)` and
`Unable to find file "CHANGELOG.md" for Href referenced by TOC file "toc.yml"`.

### Section Sidebars (`docs/<section>/toc.yml`)
For multi-module or multi-plugin repositories, split large single-page catalogs
into a folder (`docs/<section>/index.md`, `docs/<section>/toc.yml`, and
`docs/<section>/<item>.md`) and reference `href: <section>/` from root
`docs/toc.yml`. Enforce in your repository validation script that every
catalog item has a matching Markdown page and `toc.yml` entry.

## 3. `modern` Template Navbar Logo & Favicon Sizing

### Problem
In DocFX's `modern` template, pointing `_appLogoPath` at a high-resolution
raster PNG (for example, `256×256`) without CSS sizing causes the navbar logo
to render oversized or stretched, breaking header alignment.

### Fix
1. **Prefer a vector SVG for `_appLogoPath`** (for example, `images/icon.svg`
   staged from `assets/icon.svg` via `resource` in `docfx.json`) so the navbar
   icon stays crisp at every DPI and theme. (Use `images/icon.svg` or a
   multi-size `images/favicon.ico` for `_appFaviconPath`; see `icon-assets` for
   SVG/ICO authoring.)
2. **Register a custom template overlay after `default` and `modern`** in
   `docfx.json`:
   ```json
   "template": ["default", "modern", "template"]
   ```
3. **Constrain `#logo` in `docs/template/public/main.css`**:
   ```css
   #logo {
     width: 32px;
     height: 32px;
     margin-right: 0.5rem;
     flex-shrink: 0;
   }
   ```
4. **Verify generated output** after `dotnet docfx docs/docfx.json --warningsAsErrors`:
   - Confirm `docs/_site/public/main.css` and `docs/_site/images/icon.svg` are
     emitted.
   - Confirm `docs/_site/index.html` references `public/main.css` and renders
     `<img id="logo" ... src="images/icon.svg">`.

## 4. Social Media Link Previews, Canonical URLs, Dual Favicons & Web Share

### `modern` Template `_master.tmpl` Gotchas
DocFX's built-in `templates/modern/layout/_master.tmpl` has two surprises when
adding SEO and social link-preview metadata:
1. **Duplicate `<meta name="description">`**: `_master.tmpl` renders both
   `{{#_description}}` and `{{#description}}`, emitting two description meta
   tags whenever a site-wide `_description` and per-page `description`
   frontmatter coexist.
2. **Duplicate home-page `<title>`**: `_master.tmpl` unconditionally joins
   `{{title}} | {{_appTitle}}`, producing `My Project | My Project` on
   `docs/index.md` when frontmatter `title` matches `_appTitle`.
3. **SVG `og:image` is ignored by social unfurlers**: LinkedIn, X, Bluesky,
   Discord, Slack, and Teams require a raster image (such as a `1200×630` PNG)
   for `og:image` / `twitter:image` previews.

### Fix: `conceptual.extension.js` + `layout/_master.tmpl` Overlay

1. **Stage raster assets and configure site-wide metadata in `docs/docfx.json`**:
   ```json
   "resource": [
     {
       "src": "../assets",
       "files": ["icon.svg", "favicon.ico", "social-preview.png"],
       "dest": "images"
     }
   ],
   "globalMetadata": {
     "_appName": "Example Project",
     "_appTitle": "Example Project",
     "_siteBaseUrl": "https://owner.github.io/repo/",
     "_defaultDescription": "Concise fallback description for pages without frontmatter description.",
     "_socialImagePath": "images/social-preview.png",
     "_socialImageAlt": "Example Project — concise card description"
   }
   ```
   Generate a multi-size `assets/favicon.ico` (`16`, `32`, `48`) and a
   `1200×630` `assets/social-preview.png` from `assets/icon.svg` (see
   `icon-assets`). Add concise `description:` YAML frontmatter to each docs page.

2. **Compute normalized metadata in `docs/template/conceptual.extension.js`**:
   ```javascript
   exports.preTransform = function (model) {
     return model;
   };

   exports.postTransform = function (model) {
     var appTitle = (model._appTitle || model._appName || '').trim();
     var rawTitle = (model.title || '').trim();

     model._pageTitle = (rawTitle && appTitle && rawTitle !== appTitle)
       ? rawTitle + ' | ' + appTitle
       : (rawTitle || appTitle);
     model._ogTitle = rawTitle || appTitle;
     model._effectiveDescription = (model.description || model._defaultDescription || '').trim();

     var baseUrl = (model._siteBaseUrl || '').replace(/\/+$/, '');
     var pagePath = (model._path || '').replace(/\\/g, '/').replace(/^\/+/, '');
     if (pagePath === 'index.html') {
       pagePath = '';
     } else if (pagePath.endsWith('/index.html')) {
       pagePath = pagePath.slice(0, -'index.html'.length);
     }
     if (baseUrl) {
       model._canonicalUrl = baseUrl + '/' + pagePath;
     }

     var socialImagePath = (model._socialImagePath || '').replace(/^\/+/, '');
     if (baseUrl && socialImagePath) {
       model._socialImageUrl = baseUrl + '/' + socialImagePath;
     }
     return model;
   };
   ```

3. **Emit deduplicated `<title>`, single description, canonical, Open Graph,
   Twitter Card, and dual favicons in `docs/template/layout/_master.tmpl`**:
   ```html
   <title>{{#_pageTitle}}{{_pageTitle}}{{/_pageTitle}}{{^_pageTitle}}{{#title}}{{title}}{{/title}}{{^title}}{{>partials/title}}{{/title}}{{#_appTitle}} | {{_appTitle}}{{/_appTitle}}{{/_pageTitle}}</title>
   <meta name="title" content="{{#_pageTitle}}{{_pageTitle}}{{/_pageTitle}}{{^_pageTitle}}{{#title}}{{title}}{{/title}}{{^title}}{{>partials/title}}{{/title}}{{#_appTitle}} | {{_appTitle}}{{/_appTitle}}{{/_pageTitle}}">
   {{#_effectiveDescription}}<meta name="description" content="{{_effectiveDescription}}">{{/_effectiveDescription}}
   {{#_canonicalUrl}}<link rel="canonical" href="{{_canonicalUrl}}">{{/_canonicalUrl}}
   <meta property="og:type" content="website">
   {{#_appName}}<meta property="og:site_name" content="{{_appName}}">{{/_appName}}
   <meta property="og:title" content="{{#_ogTitle}}{{_ogTitle}}{{/_ogTitle}}{{^_ogTitle}}{{_appTitle}}{{/_ogTitle}}">
   {{#_effectiveDescription}}<meta property="og:description" content="{{_effectiveDescription}}">{{/_effectiveDescription}}
   {{#_canonicalUrl}}<meta property="og:url" content="{{_canonicalUrl}}">{{/_canonicalUrl}}
   {{#_socialImageUrl}}
   <meta property="og:image" content="{{_socialImageUrl}}">
   <meta property="og:image:width" content="1200">
   <meta property="og:image:height" content="630">
   {{#_socialImageAlt}}<meta property="og:image:alt" content="{{_socialImageAlt}}">{{/_socialImageAlt}}
   <meta name="twitter:card" content="summary_large_image">
   <meta name="twitter:image" content="{{_socialImageUrl}}">
   {{#_socialImageAlt}}<meta name="twitter:image:alt" content="{{_socialImageAlt}}">{{/_socialImageAlt}}
   {{/_socialImageUrl}}
   <meta name="twitter:title" content="{{#_ogTitle}}{{_ogTitle}}{{/_ogTitle}}{{^_ogTitle}}{{_appTitle}}{{/_ogTitle}}">
   {{#_effectiveDescription}}<meta name="twitter:description" content="{{_effectiveDescription}}">{{/_effectiveDescription}}
   <link rel="icon" href="{{_rel}}images/favicon.ico" sizes="any">
   <link rel="icon" href="{{_rel}}{{{_appFaviconPath}}}{{^_appFaviconPath}}images/icon.svg{{/_appFaviconPath}}" type="image/svg+xml">
   ```

4. **Add a privacy-friendly progressive-enhancement Web Share control**
   (zero third-party scripts or cookies):
   - Place a `hidden` button in `layout/_master.tmpl` beside `.contribution`
     carrying `data-share-title`, `data-share-text`, and `data-share-url`, and
     load `<script type="module" src="./{{_rel}}public/share.js"></script>`
     (automatically copied to `_site/public/` by `{{!include(/^public/.*/)}}`).
   - In `docs/template/public/share.js`, unhide the button only when
     `typeof navigator.share === 'function'`, call `navigator.share({ title, text, url })`,
     and ignore `AbortError` when the user cancels the OS share sheet:
     ```javascript
     const shareButton = document.getElementById('share-page-btn');
     if (shareButton && typeof navigator.share === 'function') {
       shareButton.hidden = false;
       shareButton.addEventListener('click', async () => {
         try {
           await navigator.share({
             title: shareButton.dataset.shareTitle || document.title,
             text: shareButton.dataset.shareText || '',
             url: shareButton.dataset.shareUrl || window.location.href
           });
         } catch (error) {
           if (error && error.name === 'AbortError') return;
           throw error;
         }
       });
     }
     ```
   - Use Bootstrap utility classes (`btn btn-sm btn-outline-secondary`) plus a
     `.share-page-btn[hidden] { display: none; }` rule in `public/main.css` so
     the button follows DocFX's light/dark `data-bs-theme` automatically.

5. **Verify emitted HTML**:
   - Run `dotnet docfx docs/docfx.json --warningsAsErrors` (0 warnings).
   - Confirm every emitted HTML page has a non-duplicated `<title>`, exactly one
     `<meta name="description">`, an absolute HTTPS `canonical` URL,
     `og:image` pointing to the `1200×630` PNG, `twitter:card=summary_large_image`,
     both `favicon.ico` and `icon.svg` links, and `public/share.js`.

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
(not only `assets/icon.svg`) so favicon/social-card changes rebuild the site,
and pin actions to immutable commit SHAs with `persist-credentials: false`:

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
