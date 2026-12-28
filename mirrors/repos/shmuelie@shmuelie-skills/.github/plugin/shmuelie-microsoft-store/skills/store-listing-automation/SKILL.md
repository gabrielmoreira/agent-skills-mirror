---
name: store-listing-automation
description: "Microsoft Store Partner Center listing automation: canonical multi-locale store/listing.json + Draft 2020-12 JSON Schema, end-user copy rules excluding implementation jargon (e.g., Native AOT/NAOT, frameworks, packaging internals), 7 Partner Center API artwork sizes with safe-zone design rules, clean-UI screenshots, H.264/AAC-LC Fast Start trailers + WebVTT captions, Keep a Changelog release-note generation, cross-PowerShell SHA-256 delta submission bundles, and direct Partner Center Submission API automation. Use when authoring, validating, or automating Microsoft Store listings, assets, or submissions."
---

When automating Microsoft Store Partner Center listing metadata, Store artwork,
screenshots, promotional trailers, repeatable submission bundles, or direct
Partner Center Submission API uploads, apply this domain knowledge. For MSIX
identity, signing, `.msixupload` packaging, and certification readiness, pair
with `msix-store-submission`; for SVG master and MSIX icon sizing, see
`icon-assets`.

# Microsoft Store Listing Automation — Domain Knowledge

## 1. Canonical Repository Layout

Keep all Partner Center listing copy, artwork, screenshots, trailers, and
release notes under `store/`, and keep all automation scripts under `scripts/`:

```text
assets/
├── icon.svg                              # Canonical square vector brand mark (48x48 virtual grid)
└── icon-wide.svg                         # Canonical wide vector brand mark (310x150 virtual grid)

store/
├── README.md                             # Source-of-truth inventory & script usage commands
├── listing.json                          # Canonical Partner Center metadata & media inventory
├── listing.schema.json                   # Draft 2020-12 JSON Schema enforcing Partner Center rules
├── privacy-policy.txt                    # Plain-text mirror synced with public docs/privacy.md
├── release-notes/
│   └── v1.2.0.txt                        # Per-release plain-text "What's new" (<= 1,500 chars)
├── assets/                               # 7 Partner Center listing artwork PNGs
│   ├── store-logo-300x300.png
│   ├── poster-art-1440x2160.png
│   ├── box-art-1080x1080.png
│   ├── super-hero-1920x1080.png
│   ├── square-icon-358x358.png
│   ├── background-1000x800.png
│   └── promotional-414x180.png
├── screenshots/
│   ├── README.md                         # Screenshot index & capture notes
│   └── 01-main-view.png                  # Up to 10 desktop screenshots (1920x1080 PNG)
└── trailers/                             # Optional/recommended compliant trailers
    ├── README.md                         # Trailer encoding & caption notes
    ├── 01-app-overview.mp4
    ├── 01-app-overview-thumbnail.png
    └── 01-app-overview.en-US.vtt

scripts/
├── New-StoreAssets.ps1                   # Generates MSIX icons + 7 Store artwork PNGs (-Scope All|Store|Msix)
├── New-StoreScreenshots.ps1              # Generates/refreshes deterministic 1920x1080 screenshots
├── New-StoreTrailers.ps1                 # Encodes Partner Center MP4 trailers + thumbnails + WebVTT
├── New-StoreReleaseNotes.ps1             # Drafts store/release-notes/vX.Y.Z.txt from CHANGELOG.md
├── Test-StoreListing.ps1                 # Offline validator + -SelfTest regression suite
├── Build-StoreSubmissionBundle.ps1       # Full/delta *_store-listing.zip builder + -SelfTest
└── Ci/
    ├── Submit-MicrosoftStore.mjs         # Zero-dep Partner Center Submission API client
    └── Submit-MicrosoftStore.test.mjs    # node:test offline suite (gate, merge, SAS upload, polling)
```

## 2. Canonical `store/listing.json` & JSON Schema Contract

Use a single structured, multi-locale schema across all Store apps so
validation, delta bundling, and Submission API merging stay identical:

```json
{
  "$schema": "./listing.schema.json",
  "schemaVersion": 1,
  "product": {
    "storeProductId": "9XXXXXXXXXXX",
    "packageIdentityName": "12345Publisher.AppName",
    "publisher": "CN=XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX",
    "publisherDisplayName": "Publisher Name",
    "phoneProductId": "XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX",
    "phonePublisherId": "XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX",
    "manifestDisplayName": "App Display Name",
    "executionAlias": "myapp.exe",
    "targetDeviceFamily": "Windows.Desktop",
    "minOsVersion": "10.0.19041.0",
    "architectures": ["x64", "ARM64"]
  },
  "properties": {
    "applicationCategory": "DeveloperTools_Utilities",
    "primaryCategory": "Developer tools",
    "subcategory": "Utilities",
    "secondaryCategory": "Productivity",
    "pricing": { "tier": "Free", "freeTrial": false },
    "websiteUrl": "https://example.github.io/my-app/",
    "supportUrl": "https://example.github.io/my-app/install-from-store.html",
    "privacyPolicyUrl": "https://example.github.io/my-app/privacy.html",
    "privacyPolicyFile": "store/privacy-policy.txt",
    "collectsPersonalInformation": false,
    "capabilities": ["runFullTrust"],
    "appExtensions": [
      { "category": "windows.appExecutionAlias", "value": "myapp.exe" }
    ]
  },
  "notesForCertification": "Capability justification (runFullTrust) and step-by-step tester instructions...",
  "listings": {
    "en-US": {
      "title": "My App for Windows",
      "shortTitle": "myapp",
      "sortTitle": "My App for Windows",
      "shortDescription": "Concise summary (<= 270 chars recommended; 1,000 max).",
      "description": "Plain-text Store description with no HTML tags and no URLs (<= 10,000 chars).",
      "features": ["Feature bullet without leading hyphen or bullet (1..20 items, <= 200 chars each)"],
      "keywords": ["keyword one", "keyword two"],
      "copyrightAndTrademarkInfo": "Copyright (c) Author. Licensed under the MIT License.",
      "licenseTerms": "",
      "minimumHardware": ["Windows 10 version 2004 (build 19041) or later on x64 or ARM64"],
      "recommendedHardware": ["Windows 11 on x64 or ARM64"],
      "images": [
        { "file": "store/assets/store-logo-300x300.png", "imageType": "Icon", "description": "App 1:1 Store icon" },
        { "file": "store/screenshots/01-main-view.png", "imageType": "Screenshot", "description": "Main window view." }
      ],
      "trailers": [
        {
          "title": "App Overview",
          "videoFile": "store/trailers/01-app-overview.mp4",
          "thumbnailFile": "store/trailers/01-app-overview-thumbnail.png",
          "thumbnailDescription": "Overview trailer showing core workflows.",
          "closedCaptionsFile": "store/trailers/01-app-overview.en-US.vtt"
        }
      ]
    }
  }
}
```

### Schema Design Rules
- **Do not hardcode `releaseNotesPath` inside `listing.json`**: resolve release
  notes by version convention (`store/release-notes/v<Version>.txt`, with an
  explicit `-ReleaseNotesPath` override for prerelease tags). This keeps
  `listing.json` free of per-release churn so unchanged-listing deltas stay clean.
- **Always use real Partner Center API field & enum names**:
  - `applicationCategory` uses the Partner Center Submission API compound enum
    (e.g., `DeveloperTools_Utilities`, `DeveloperTools_Networking`,
    `UtilitiesAndTools_HomeAutomation`), alongside human-readable
    `primaryCategory` / `subcategory`.
  - Use `keywords` (not `searchTerms`) inside `listings.<locale>` and keep
    `images[]` and `trailers[]` per-locale so `submission-api.json` maps
    directly to Partner Center's `listings.<locale>.baseListing` shape.
  - Use **exact** Partner Center `imageType` enum values (never invent aliases
    like `BoxArt`, `FeatureBanner`, `CompactBanner`, `PosterArt`, or
    `DesktopScreenshot`).
- **Closed schema (`additionalProperties: false`)**: use Draft 2020-12
  (`https://json-schema.org/draft/2020-12/schema`) in `store/listing.schema.json`.
  Keep `executionAlias` optional for GUI-only apps that do not expose a CLI
  execution alias.

### End-User Copy Rules (No Implementation Jargon)
Write every shopper-facing Store field for **end users**, focusing on what the
app does for them rather than how it is built, compiled, or packaged.

- **Applies to all shopper-facing copy**: `shortDescription`, `description`,
  `features`, `keywords`, image/screenshot `description` alt captions, artwork
  subtitles, trailer `title`, `thumbnailDescription`, and `.vtt` captions, and
  `store/release-notes/v<Version>.txt` ("What's new").
- **Exclude internal engineering details** that Store users do not care about:
  - Compilation & runtime internals: `Native AOT`, `NAOT`, `AOT-compiled`,
    `PublishAot`, `IL trimming`, `ReadyToRun` / `R2R`, `self-contained`.
  - Implementation stacks & languages: `.NET 8/9/10`, `C#`, `WinUI 3`,
    `Windows App SDK`, `WPF`, `Electron`, `Rust`, `source generator`, `P/Invoke`.
  - Packaging, build, & CI plumbing: `MSIX`, `msixbundle`, `msixupload`,
    `.appxsym`, `PDB`, `Package.appxmanifest`, `CI/CD`, `GitHub Actions`,
    `JSON Schema`, dependency updates, and internal refactors.
- **Translate engineering benefits into user outcomes**:

| Avoid (implementation detail) | Prefer (user-visible outcome) |
|---|---|
| "Compiled with Native AOT and trimmed" | "Starts fast with a low memory footprint" |
| "Self-contained .NET 10 MSIX package" | Omit, or "Installs cleanly with no extra runtimes required" |
| "Built with WinUI 3 and Mica backdrop" | "Native Windows 11 look and feel" |
| "Migrated to source-generated JSON serialization" | Tag `<!-- internal -->` in `CHANGELOG.md` and omit from Store release notes |

- **Developer-tool domain exception**: when the app itself is a developer tool,
  naming the technology the user directly works with or searches for is allowed
  (for example, an MSBuild log viewer mentioning `MSBuild`, or a Git client
  mentioning `Git`). Still **never** advertise how the app itself is compiled,
  authored, or packaged (for example, never "compiled with Native AOT" or
  "self-contained WinUI 3 MSIX").
- **Where technical details *do* belong**:
  - `notesForCertification` — visible only to Microsoft Store certification
    reviewers, never to Store shoppers. Keep capability justifications
    (`runFullTrust`, `privateNetworkClientServer`), execution aliases, and
    tester steps precise and technical.
  - `minimumHardware` and `recommendedHardware` — factual OS build and CPU
    architecture (`x64`, `ARM64`) compatibility statements.

## 3. Partner Center Media Pipelines & Visual Design Standards

### 7 Partner Center Artwork Assets
Generate all 7 Partner Center listing images alongside MSIX package icons from
the canonical vector brand marks (`assets/icon.svg`, `assets/icon-wide.svg`)
via a single script (`scripts/New-StoreAssets.ps1 -Scope All|Store|Msix`):

| Filename (`store/assets/`) | Partner Center API `imageType` | Accepted Dimensions | Text & Visual Design Standard |
|---|---|---:|---|
| `store-logo-300x300.png` | `Icon` | `300 × 300` | Full-bleed 1:1 brand mark plate (no text) |
| `poster-art-1440x2160.png` | `StoreLogo9x16` | `1440 × 2160` (or `720 × 1080`) | **Titled brand card**: icon + title + subtitle framed strictly in the **upper two-thirds safe zone**; subtle dark gradient fade across the bottom third for Store UI overlays |
| `box-art-1080x1080.png` | `StoreLogoSquare` | `1080 × 1080` (or `2160 × 2160`) | **Titled brand card**: icon + title + subtitle framed strictly in the **upper two-thirds safe zone** + bottom-third fade |
| `super-hero-1920x1080.png` | `PromotionalArt16x9` | `1920 × 1080` (or `3840 × 2160`) | **Strictly text-free & UI-free**: abstract geometric brand motif on ambient canvas centered in the **upper two-thirds** + bottom-third fade. **Required for trailers to display at the top of the Store listing.** |
| `square-icon-358x358.png` | `SquareIcon358X358` | `358 × 358` | Full-bleed 1:1 brand mark plate (no text) |
| `background-1000x800.png` | `BackgroundImage1000X800` | `1000 × 800` | **Strictly text-free & UI-free**: ambient canvas + geometric brand motif in upper two-thirds + bottom-third fade |
| `promotional-414x180.png` | `PromotionalArtwork414X180` | `414 × 180` | **Horizontal compact banner**: brand icon on left (~68% height) + app title and short subtitle on right |

### Rendering Backend Guidance (`scripts/New-StoreAssets.ps1`)
- **Prefer zero-dependency Windows `System.Drawing` (GDI+)** when the brand
  mark is geometric: works identically on local dev and Windows CI without
  external browsers or CLI tools. When invoked under PowerShell 7, delegate the
  GDI+ render pass to `powershell.exe` (Windows PowerShell 5.1 / .NET Framework
  4.8) so `System.Drawing` needs no NuGet packages.
- **For complex SVG brand marks** that are impractical to mirror in GDI+,
  deterministic SVG rasterization (Inkscape CLI, ImageMagick `magick`, or
  headless Microsoft Edge `--headless=new --force-device-scale-factor=1`) is
  acceptable — provided it outputs the **exact same canonical filenames,
  dimensions, upper-two-thirds safe-zone framing, bottom-third overlay fade,
  and titled vs. text-free rules** above.
- **MSIX `scale-100` MakePri gotcha**: when generating MSIX icons in the same
  script, keep unsuffixed base filenames (`StoreLogo.png`,
  `Square44x44Logo.png`, `Square150x150Logo.png`, `Wide310x150Logo.png`) as
  `scale-100` and generate only `.scale-125`, `.scale-150`, `.scale-200`, and
  `.scale-400` variants (plus `Square44x44Logo.targetsize-{16,24,32,48,256}`
  plain, `_altform-unplated`, and `_altform-lightunplated`, and a multi-size
  PNG-encoded `.ico`). Do **not** emit both `Foo.png` and `Foo.scale-100.png` —
  duplicate `scale-100` candidates trigger MakePri conflicts.

### Desktop Screenshots
- Supply **1 to 10** `1920 × 1080` PNG desktop screenshots (Partner Center
  accepts `1366×768`..`3840×2160`, max `50 MB` each; aim for full coverage up
  to the 10-image desktop maximum).
- **Authentic app UI only — no marketing chrome**: do **not** wrap screenshots
  in synthetic marketing hero headers, taglines, pill badges, or external logos.
  Capture real application/terminal windows (or faithful deterministic UI
  renders matching the real window chrome) with key UI framed in the **upper
  two-thirds** so Store overlays do not obscure primary content.
- Document each screenshot in `store/screenshots/README.md` and pair every
  image with a concise alt caption (`<= 200` chars) in `store/listing.json`.

### Product Trailers (Recommended Standard)
Trailers are recommended for Store listings (up to 15 per locale); whenever
trailers are included, enforce the complete Partner Center MP4 specification in
`scripts/New-StoreTrailers.ps1` (using `ffmpeg`):
- **Prerequisite**: a `PromotionalArt16x9` (`1920×1080`) image **must** exist
  in the listing or Partner Center will not display trailers at the top of the
  Store page.
- **Video**: `1920 × 1080` progressive **H.264 (`avc1`) High Profile Level 4.1**,
  `yuv420p`, **30 fps**, closed GOP = half frame rate (`15`), 2 consecutive
  B-frames with no B-pyramid, CABAC:
  ```text
  -c:v libx264 -profile:v high -level:v 4.1 -pix_fmt yuv420p -r 30 -g 15 -keyint_min 15 -sc_threshold 0 -bf 2 -flags +cgop -coder 1 -crf 23 -x264-params b-pyramid=none:b-adapt=0:closed-gop=1:cabac=1
  ```
- **Audio**: **AAC-LC stereo, 48 kHz, 384 kbps** (use a generated silent stereo
  track `anullsrc=channel_layout=stereo:sample_rate=48000` when the demo has no
  narration):
  ```text
  -c:a aac -profile:a aac_low -ac 2 -ar 48000 -b:a 384k
  ```
- **Container**: `.mp4` with **Fast Start** (`-movflags +faststart`, placing
  `moov` before `mdat`) and **no edit lists** (`-use_editlist 0`), `<= 2 GB`.
- **Companions**: each trailer requires a **distinct** `1920 × 1080` PNG
  thumbnail (`<= 50 MB`) and synchronized WebVTT captions (`WEBVTT` header,
  `.vtt`, `<= 50 MB`). Document trailers in `store/trailers/README.md`.

## 4. Plain-Text Release Notes (`scripts/New-StoreReleaseNotes.ps1`)

Draft `store/release-notes/v<Version>.txt` from `CHANGELOG.md` and reuse the
exact plain-text file as **both** the Partner Center "What's new" text and the
GitHub Release body:
- Parse Keep a Changelog sections (`## [X.Y.Z]`), mapping `Added` -> `New features:`,
  `Changed` -> `Changes:`, `Fixed` -> `Fixes:`, etc.
- Support multi-paragraph list items: emit only the concise synopsis line by
  default (staying comfortably within Partner Center's **1,500-character**
  limit) and offer `-IncludeDetails` to append indented detail paragraphs.
- Drop internal-only items tagged `<!-- internal -->` (on either the synopsis
  line or any detail paragraph) completely, and defer section headers so empty
  sections are suppressed. Always tag build, packaging, Native AOT / NAOT,
  manifest, dependency, refactor, and CI changes with `<!-- internal -->` in
  `CHANGELOG.md` so the shared `store/release-notes/v<Version>.txt` stays
  strictly user-focused for both Store "What's new" and GitHub Releases.
- Strip inline Markdown (`[text](url)` -> `text`, backticks, bold/italic), drop
  reference-link definitions, write LF-terminated UTF-8 without BOM, support
  `-AsError` for CI enforcement, and ship `-SelfTest`.

## 5. Offline Validation Contract (`scripts/Test-StoreListing.ps1`)

Run `Test-StoreListing.ps1` and `Test-StoreListing.ps1 -SelfTest` on every PR
and release build. Validate all of the following without network access:
- **Project & manifest parity**: `listing.json` `product` fields match
  `.csproj`/`Directory.Build.props` `<Version>` and `Package.appxmanifest`
  (`Identity Name`, `Publisher`, `Version = X.Y.Z.0`, `DisplayName`,
  `PublisherDisplayName`, `PhoneProductId`, `PhonePublisherId`,
  `TargetDeviceFamily`, `MinVersion`, and `ExecutionAlias` when applicable).
- **MSIX icon & SVG master inventory**: verify `assets/icon.svg`,
  `assets/icon-wide.svg`, multi-size `.ico` (`ICONDIR` header), and every
  expected MSIX base/scale/targetsize PNG has exact pixel dimensions.
- **Partner Center text limits & formatting rules**:
  - `title`: 1..200 chars; `shortTitle`: <= 50; `sortTitle`/`voiceTitle`: <= 255
  - `shortDescription`: <= 1,000 chars (emit warning above **270** chars to
    prevent Store UI truncation)
  - `description`: 1..10,000 chars, **plain text** — reject HTML tags
    (`<[a-zA-Z/][^>]*>`) and URLs (`https?://` / `www.`)
  - `features`: 1..20 items, <= 200 chars each, **no leading bullet** (`-`, `*`, `•`)
  - `keywords`: 1..7 unique items, <= 40 chars each, AND **<= 21 total separate
    words across all keywords** (Partner Center enforces the 21-word cap)
  - `minimumHardware` / `recommendedHardware`: <= 11 items each, <= 200 chars,
    no leading bullets
  - `copyrightAndTrademarkInfo`: <= 200 chars; `licenseTerms`: <= 10,000 chars
  - `notesForCertification`: non-empty, justifying each declared restricted
    capability (e.g., `runFullTrust`) with concrete tester launch steps
  - `store/release-notes/v<Version>.txt`: non-empty plain text, **<= 1,500 chars**
  - **No implementation jargon in shopper-facing copy (hard error)**: scan
    `shortDescription`, `description`, `features`, `keywords`, image/screenshot
    `description`, trailer `title`/`thumbnailDescription`/`.vtt` captions, and
    `store/release-notes/v<Version>.txt` using case-insensitive word-boundary
    patterns for internal build/packaging/framework terms (such as `Native AOT`,
    `NAOT`, `PublishAot`, `AOT-compiled`, `WinUI`, `Windows App SDK`, `MSIX`,
    `msixbundle`, `self-contained`, `\.NET\s*\d+`, `source generator`,
    `ReadyToRun`, `.appxsym`). Fail validation as an **error** on matches;
    exempt `notesForCertification`, `minimumHardware`, and
    `recommendedHardware`. Support an explicit per-app domain allowlist (for
    developer tools whose user-facing domain legitimately names a technology
    such as `.NET` or `MSIX`), while keeping compilation/build internals like
    `Native AOT` / `NAOT` disallowed.
- **Privacy policy parity**: verify `privacyPolicyUrl`/`websiteUrl`/`supportUrl`
  are `https://`, `store/privacy-policy.txt` and `docs/privacy.md` exist and
  are non-empty, and normalize tokens between Markdown and plain text to catch
  content drift.
- **Binary media checks (zero-dependency + optional `ffprobe`)**:
  - Safe repo-relative path check (`Resolve-RepoRelativePath` rejecting rooted
    paths and `..` traversal).
  - Read PNG `IHDR` dimensions directly from bytes (works on PS 5.1 & PS 7
    without GDI+ file locks) and check exact sizes against the 7 `imageType`
    specs, 1..10 screenshots (`1366×768`..`3840×2160`), and `<= 50 MB` cap.
  - Parse MP4 top-level atoms (`ftyp`, `moov` strictly before `mdat` for Fast
    Start, `<= 2 GB`), verify unique `1920×1080` PNG thumbnails, verify
    `PromotionalArt16x9` exists whenever trailers are present, and verify
    `WEBVTT` header on `.vtt` captions (`<= 50 MB`).
  - When `ffprobe` is on `PATH`, assert `1920×1080` progressive `h264`/`avc1`
    `High` `yuv420p` and `aac`/`LC` `48000 Hz` `>= 2` channels.
- **`-SelfTest`**: offline fixture tests covering valid listings and every
  rejection rule (bad dimensions, non-Fast-Start MP4 `mdat`-before-`moov`,
  >21 keyword words, HTML/URL in description, leading bullet, missing
  `PromotionalArt16x9` with trailers, reused thumbnail, version mismatch,
  release notes >1,500 chars, implementation jargon such as `NAOT`/`Native AOT`
  in shopper-facing fields or release notes while allowing technical terms in
  `notesForCertification` and honoring an explicit domain allowlist).

## 6. Delta-Only Submission Bundles (`scripts/Build-StoreSubmissionBundle.ps1`)

Re-uploading 10 screenshots and multi-megabyte trailers on every release is
slow and error-prone. Produce a deterministic release asset
(`<app>_<version>.0_store-listing.zip`) that defaults to **delta-only mode**:

### Always-Included Files
- `listing-state.json` — Complete canonical cross-PowerShell SHA-256 snapshot
  of `product`, `properties`, `applicationCategory`, `privacyPolicy`,
  `notesForCertification`, every locale text/array field, `releaseNotes`,
  every image (`fileSha256` + `descriptionSha256`), and every trailer sub-file
  (`.mp4`, `.png`, `.vtt`, `title`, `thumbnailDescription`).
- `changes.json` — Machine-readable diff (`mode`, `baselineVersion`,
  `hasChanges`, added/updated/removed fields & media, `unchangedCounts`).
- `partner-center-guide.md` — Human-readable copy-paste worksheet showing only
  changed sections/assets (or everything in `-Full` mode).
- `bundle-manifest.json` — Deterministic SHA-256 inventory of every file
  packaged inside the ZIP.

### Conditionally Included Files (Only When Changed or `-Full`)
- `submission-api.json` — **True delta** Partner Center Submission API patch
  containing only changed top-level fields (`applicationCategory`,
  `notesForCertification`), changed `listings.<locale>.baseListing` fields,
  changed images (`PendingUpload` for added/modified files, `Uploaded` for
  caption-only edits, `PendingDelete` for removed images), and changed trailers
  (per-sub-file `PendingUpload` vs. `Uploaded` so editing a `.vtt` caption
  omits the unchanged `.mp4` and `.png`). Omit `submission-api.json` entirely
  when no API-submittable fields changed.
- `properties.json`, `release-notes.txt`, `privacy-policy.txt`, and only
  added/modified binaries staged under `assets/`, `screenshots/`, and
  `trailers/` (matching the exact `fileName` paths in `submission-api.json`).

### Baseline Resolution & Determinism
- Accept `-PreviousStatePath` pointing to either a prior `*_store-listing.zip`
  or `listing-state.json` (falling back to local `last-listing-state.json`, or
  full mode when absent / `-Full` is passed).
- In release CI, paginate all prior GitHub Releases (`per_page=100`), ignore
  drafts/prereleases, find the highest stable SemVer strictly `<` current
  version that has a `*_store-listing.zip` asset, and simultaneously compute
  `IS_LATEST_STABLE` (whether any newer stable release already exists).
- Use a custom deterministic canonical serializer (sorted keys, invariant
  number formatting, LF endings, no `ConvertTo-Json` escaping drift) so PS 7
  and Windows PowerShell 5.1 produce identical SHA-256 hashes, and write
  deterministic ZIP entry order/timestamps.
- Ship `-SelfTest` verifying full baseline, no-change delta, release-notes-only
  delta, image binary/caption/delete deltas, trailer `.vtt`-only delta, ZIP
  baseline loading, and `-Full` override.

## 7. Automated Partner Center Submission API (`scripts/Ci/Submit-MicrosoftStore.mjs`)

Prefer a direct, zero-dependency Partner Center Submission API client over
package-only wrappers like `msstore publish` (which ignore `store-listing.zip`
metadata/media deltas and lack release-intent and draft-safety gates).

### Authentication & Secret Safety
- Mint an Entra ID OAuth2 `client_credentials` token against
  `https://login.microsoftonline.com/<tenantId>/oauth2/token` with
  `resource=https://manage.devcenter.microsoft.com`, caching with a 5-minute
  early-refresh buffer.
- Redact client secrets, `Bearer` tokens, and Azure Blob SAS query parameters
  (`sig`, `se`, `sv`, `sp`, `sr`, `skoid`, `sktid`, etc.) from every error
  message and log line.

### Release-Intent Gate (`--evaluate-gate`)
Never let a backfill tag, PR, prerelease, or archive-repair rerun accidentally
create a Store submission:
- **Pull request / non-tag / prerelease tag**: never submit.
- **Tag push (`IndividualCI` / GitHub `push`)**: auto-submit **only** when
  `isLatestStable == true` (no newer stable release exists).
- **Manual run (`Manual` / `workflow_dispatch`)**: skip by default; require an
  explicit `submitToStore=true` opt-in parameter.

### Safe Submission Lifecycle
1. **Verify Product ID**: read `product.storeProductId` from `store/listing.json`
   (if an optional env override is set, fail on mismatch).
2. **Version regression guard**: `GET /applications/{appId}` and inspect
   `lastPublishedApplicationSubmission`; fail if `packageVersion <=` any active
   published package version.
3. **Idempotent pending-submission handling**: if `pendingApplicationSubmission`
   exists:
   - If it already contains `packageVersion` and is `CommitStarted` or already
     committed (`PreProcessing`, `Certification`, `Release`,
     `PendingPublication`, `Publishing`, `Published`), poll if needed and
     succeed idempotently (`already-submitted`).
   - Delete an existing draft **only** when status is `PendingCommit` or
     `CommitFailed` **and** explicit `replacePendingStoreDraft=true` was
     passed. Never auto-delete committed or in-flight submissions.
4. **Clone & merge (`POST /submissions`)**:
   - **Leave `pricing` untouched** on the cloned payload for Pricing Version 2
     compatibility.
   - Force `targetPublishMode = 'Manual'` so every automated submission pauses
     for human review/publish in Partner Center after certification (or switch
     only deliberately).
   - Mark all cloned `applicationPackages` as `PendingDelete` and append the
     new `.msixupload` as `PendingUpload`.
   - Reconcile locale key casing (`en-us` vs. `en-US`) case-insensitively and
     apply the delta `submission-api.json` fields, image replacements
     (marking matched existing images `PendingDelete` before appending
     `PendingUpload`, updating `description` in place for `Uploaded`), and
     trailer asset deltas.
5. **Assemble & upload ZIP to Azure Blob SAS (`fileUploadUrl`)**:
   - Pack only the `.msixupload` (stored uncompressed) plus the exact
     `PendingUpload` files referenced by the merged payload.
   - Upload via single `PUT` (`x-ms-blob-type: BlockBlob`) when `<= 64 MB`, or
     chunked `4 MB` Put Block (`comp=block&blockid=...`) + Put Block List
     (`comp=blocklist`) for larger trailer bundles, with exponential-backoff
     retries on HTTP `429/500/502/503/504`.
6. **Commit & poll**: `PUT /submissions/{id}`, `POST /submissions/{id}/commit`,
   then poll `GET /submissions/{id}/status` (e.g., every 15s up to 15 min)
   until status leaves `CommitStarted` into a committed status or a terminal
   failure (`CommitFailed`, `PreProcessingFailed`, `CertificationFailed`, etc.)
   with formatted `statusDetails` errors/warnings.
7. **Offline tests (`Submit-MicrosoftStore.test.mjs`)**: test the release-intent
   gate, Pricing v2 preservation + locale/image/trailer merge, SAS/secret
   redaction, single-PUT and chunked block-list uploads, idempotent reruns,
   pending-draft guards, commit polling, and `--dry-run` using Node's built-in
   `node:test` runner with mocked `fetch`.

## 8. Cross-PowerShell CI Gotchas

- **Test both PowerShell 7 and Windows PowerShell 5.1**: run
  `New-StoreReleaseNotes.ps1 -SelfTest`, `Test-StoreListing.ps1 -SelfTest`,
  `Test-StoreListing.ps1`, `Build-StoreSubmissionBundle.ps1 -SelfTest`, and a
  `-Full -NoSaveState` smoke build in CI — verifying identical canonical
  `listing-state.json` hashes across both shells.
- **Pure ASCII (or UTF-8 with BOM) for `.ps1` scripts (including screenshot & asset generators):**
  Windows PowerShell 5.1 reads BOM-less `.ps1` files as Windows-1252. A single
  literal Unicode em-dash or smart quote in a string or comment corrupts quote
  parsing on Windows CI runners or silently renders mojibake (`â€”`) directly
  into regenerated PNG screenshots (`New-StoreScreenshots.ps1`) and artwork.
  Keep Store automation and screenshot scripts pure ASCII (`--`, `->`, or
  `[char]0x2014`) or save with UTF-8 BOM, and always visually inspect regenerated
  PNGs before committing.

