---
name: store-listing-automation
description: "Microsoft Store Partner Center listing automation: source-controlled listing.json + JSON Schema CI validation, automated artwork/screenshot/trailer pipelines, release-note limits, and delta-only submission bundles with cross-PowerShell SHA-256 diffing. Use when automating Partner Center metadata, Store media assets, or repeatable Store listing releases."
---

When automating Microsoft Store Partner Center listing metadata, Store artwork,
screenshots, promotional trailers, or repeatable submission bundles, apply this
domain knowledge. For MSIX identity, signing, `.msixupload` packaging, and
certification readiness, pair with `msix-store-submission`; for SVG master and
MSIX icon sizing, see `icon-assets`.

# Microsoft Store Listing Automation — Domain Knowledge

## 1. Source-Controlled Listing Metadata & CI Schema Validation

Keep Partner Center listing copy in source control rather than editing it ad hoc
in the web portal:

```text
store/
├── listing.json                  # Canonical listing metadata (title, descriptions, features, URLs, justifications)
├── listing.schema.json           # JSON Schema enforcing Partner Center field limits
├── privacy-policy.txt            # Plain-text mirror synced with public docs/privacy.md
├── release-notes/
│   └── v1.2.0.txt                # Plain-text release notes (<= 1,500 chars)
├── assets/                       # Generated 7 Partner Center artwork PNGs
├── screenshots/                  # Up to 10 desktop screenshots (1920x1080 PNG)
└── trailers/                     # Compliant .mp4 trailers + .png thumbnails + .vtt captions
```

### Schema & Validator Discipline (`Test-StoreListing.ps1`)
- Validate `store/listing.json` against `store/listing.schema.json` on every PR
  in CI so invalid descriptions, excess search terms, missing URLs, or missing
  media fail before release.
- Enforce **plain-text release notes `<= 1,500` characters** in
  `store/release-notes/vX.Y.Z.txt` (Partner Center truncates or rejects longer
  notes and does not render Markdown).
- Keep Privacy Policy content synchronized between your hosted public docs page
  (e.g., `docs/privacy.md`) and `store/privacy-policy.txt`, and verify the URL
  is publicly reachable without authentication.
- Ship a `-SelfTest` mode on the validator covering positive and negative cases
  (missing required fields, character-limit overflow, wrong image dimensions,
  missing trailer captions/thumbnails, broken privacy-policy parity).

## 2. Automated Partner Center Media Pipelines

### Artwork (7 Partner Center Sizes from Master SVGs)
Generate all 7 Partner Center listing images alongside MSIX `targetsize`/DPI
icons from master SVGs (`assets/icon.svg`, `assets/icon-wide.svg`) via a single
reproducible script (`scripts/New-StoreAssets.ps1`):

| Partner Center Asset | Dimensions | Notes |
|---|---:|---|
| `Icon` | `300 × 300` | Square app icon |
| `StoreLogoSquare` | `1080 × 1080` | 1:1 box art / Store tile |
| `StoreLogo9x16` | `1440 × 2160` | 2:3 / 9:16 poster art |
| `PromotionalArt16x9` | `1920 × 1080` | **Text-free** hero/promotional art |
| `BoxArt` / tile variants | `358 × 358` | Medium promotional square |
| `FeatureBanner` | `1000 × 800` | Feature showcase |
| `CompactBanner` | `414 × 180` | Compact wide banner |

### Screenshots
- Automate capture or deterministic rendering (`scripts/New-StoreScreenshots.ps1`)
  as `1920 × 1080` PNGs up to Partner Center's **10-image desktop maximum**.
- Verify exact pixel dimensions, non-empty alpha/RGB bounds, and matching alt
  captions in `store/listing.json`.

### Trailers (Partner Center Encoding Requirements)
Partner Center rejects trailers that omit Fast Start or use incompatible profiles.
Encode reproducibly (`scripts/New-StoreTrailers.ps1` with `ffmpeg`):
- **Video**: `1920 × 1080` at **30 fps**, **H.264 High Profile** (`-c:v libx264 -profile:v high -pix_fmt yuv420p -r 30`).
- **Audio**: **AAC-LC stereo** (`-c:a aac -ac 2`, even a silent stereo track if the demo has no narration).
- **Container**: `.mp4` with **Fast Start** (`-movflags +faststart` so the `moov` atom sits at the start of the file).
- **Required companions**: matching `1920 × 1080` `.png` thumbnail and WebVTT
  (`.vtt`) captions file per trailer.

## 3. Submission Bundles & Delta-Only Diffing

### Bundle Contents (`Build-StoreSubmissionBundle.ps1`)
Produce a deterministic release asset (`<app>_<version>_store-listing.zip`)
containing:
- `submission-api.json` — Partner Center Submission API payload (with per-asset
  file statuses: `PendingUpload`, `Uploaded`, `PendingDelete`).
- `properties.json` — package/listing properties (categories, capability
  justifications, age rating/declarations).
- `partner-center-guide.md` — human-readable checklist of exact fields/files to
  update for manual Partner Center submission.
- `bundle-manifest.json` — SHA-256 inventory of every file in the bundle.
- `listing-state.json` — canonical SHA-256 state snapshot used as the baseline
  for the next release's delta calculation.
- `changes.json` — structured diff listing added, modified, and removed fields
  and media files.

### Delta-Only Updates Across Releases
Re-uploading 10 screenshots and multi-megabyte trailers on every minor release
is slow and error-prone. Compute a **delta-only bundle** by default:
1. Record a canonical, cross-PowerShell SHA-256 snapshot (`listing-state.json`)
   covering every metadata field, release note, privacy policy, logo, screenshot,
   and individual trailer file (`.mp4`, `.png`, `.vtt`).
2. In `release.yml`, automatically fetch the most recent prior stable release's
   `*_store-listing.zip` (strictly `<` current SemVer; ignore prereleases) and
   pass it via `-PreviousStatePath` (accepting either a prior `.zip` or
   `listing-state.json`). Provide a `-Full` switch to force a complete baseline
   bundle when bootstrapping a new Store listing.
3. Include **only changed assets** in the delta ZIP while marking unchanged
   items as `Uploaded`, changed/new items as `PendingUpload`, and removed items
   as `PendingDelete` in `submission-api.json`, and listing only changed items
   in `partner-center-guide.md`.

## 4. Cross-PowerShell CI Gotchas

- **Test both PowerShell 7 and Windows PowerShell 5.1**: run validator and
  bundler `-SelfTest` suites in CI on both engines, including a full-to-delta
  round-trip check verifying identical canonical `listing-state.json` hashes
  across shells (watch out for JSON key ordering and line-ending normalization).
- **Pure ASCII (or UTF-8 with BOM) for `.ps1` scripts**: Windows PowerShell 5.1
  reads BOM-less `.ps1` files as Windows-1252. A single Unicode em-dash or smart
  quote in a string or comment can corrupt quote parsing on a Windows CI runner
  even when PowerShell 7 succeeds locally. Keep Store automation scripts pure
  ASCII (`--`, `->`, or `[char]0x2014`) or save with UTF-8 BOM.
