---
name: icon-assets
description: Application and NuGet package icon creation — MSIX visual assets, NuGet PackageIcon, favicons, design style guidelines, and SVG-to-PNG generation
---

When creating icons, logos, or visual assets for applications or packages, apply this domain knowledge.

# Icon & Visual Asset Creation — Domain Knowledge

## Source Format Convention
- **SVG is the master format** — keep a single SVG source and generate all PNGs/ICOs from it.
- Store SVG in an `assets/` directory at the repo root (e.g., `assets/icon.svg`).
- Generated PNGs go into the project's asset directory (`Assets/`, `Images/`, or `www/`).
- ICO files are generated from the PNG set (multi-size container).

## Design Style Guidelines

### Platform-Appropriate Style
Match the icon style to the target platform:

- **Windows (Fluent Design)**:
  - Design on a **48×48 grid** for visual balance.
  - Rounded corners: 2px radius exterior, 1px interior at 48px size.
  - Monoline, geometric, minimal shapes with optional gradients and depth.
  - **Transparent background** — blends with Windows system theming (light/dark).
  - Test across both light and dark themes in Windows 11.
  - Use Windows accent color or a project-specific accent.

- **Android (Material Design)**:
  - Adaptive icons: foreground layer (108×108dp) + background layer.
  - 72×72dp safe zone — keep key visual within this area.
  - Bold geometric shapes, Material color palette.
  - Provide `mipmap-mdpi` through `mipmap-xxxhdpi` densities.

- **NuGet packages**:
  - Simple, recognizable logo — it appears at very small sizes in package managers.
  - No text in the icon (the package name appears alongside).
  - Good contrast at 32×32.

- **Web favicons**:
  - Must be clear at 16×16.
  - Provide both `.ico` (multi-size: 16, 32, 48) and `.svg` (modern browsers).

### General Design Principles
- Use **simple, centered metaphors** — avoid text, decorative elements, excessive detail.
- Icon must be **legible at the smallest required size** (16×16 for taskbar/favicon).
- **Transparent background** by default unless brand requires a plate.
- Maintain **visual weight consistency** across sizes — don't just scale down; simplify detail for small sizes.
- Color: use **platform accent colors** or a **project-specific accent** consistently.

### Generation Approaches
- **Design tools**: Figma, Inkscape, Adobe Illustrator — create SVG master, export PNGs at required sizes.
- **AI generation**: DALL-E, Midjourney, Stable Diffusion — generate concept image, then trace/recreate as clean SVG.
- **Programmatic**: Code-based SVG generation for simple geometric icons (useful for CI/automation).
- **Conversion tools**:
  - ImageMagick: `magick convert icon.svg -resize 44x44 Square44x44Logo.png`
  - Inkscape CLI: `inkscape icon.svg --export-type=png --export-width=44 --export-filename=Square44x44Logo.png`
  - `icotool` (icoutils): `icotool -c -o app.ico icon-16.png icon-32.png icon-48.png icon-256.png`
  - PowerShell with System.Drawing: for simple PNG resizing without external tools

## MSIX App Icons (Windows)

### Required Assets for Package.appxmanifest
| Asset | Size | Purpose |
|-------|------|---------|
| `Square44x44Logo.png` | 44×44 | App list, taskbar |
| `Square44x44Logo.targetsize-{16,24,32,48,256}.png` | 16–256 | Standard exact-pixel taskbar / Alt+Tab |
| `Square44x44Logo.targetsize-{16,24,32,48,256}_altform-unplated.png` | 16–256 | Unplated dark/default taskbar |
| `Square44x44Logo.targetsize-{16,24,32,48,256}_altform-lightunplated.png` | 16–256 | Unplated Windows 11 light-theme taskbar |
| `Square150x150Logo.png` | 150×150 | Start menu tile |
| `Wide310x150Logo.png` | 310×150 | Wide Start tile |
| `StoreLogo.png` | 50×50 | Store listing |
| `AppLogo.png` | 96×96 | Toast notification logo override (`SetAppLogoOverride`) |
| `LockScreenLogo.png` | 24×24 | Lock screen (optional) |

### Naming Conventions
- `targetsize-{N}` — exact pixel size (not scaled by DPI).
- `scale-{N}` — DPI scale factor (100, 125, 150, 200, 400).
- `altform-unplated` — no system-applied background plate (transparent).
- `altform-lightunplated` — unplated variant for light theme.

### Directory Placement
- `Assets/` (modern-meeter convention) or `Images/` (windows-tmux, modern-proxy convention).
- Whichever directory is used, reference it consistently in `Package.appxmanifest`.

### ApplicationIcon (.ico) & Loose-Layout / Runtime Copy Rule (CRITICAL)
```xml
<!-- In .csproj PropertyGroup -->
<ApplicationIcon>Assets\app.ico</ApplicationIcon>

<!-- Copy PNGs and ICOs to output so loose-registered MSIX, AppWindow.SetIcon,
     system-tray icons, and toast SetAppLogoOverride find files on disk -->
<ItemGroup>
    <Content Include="Assets\*.png" CopyToOutputDirectory="PreserveNewest" />
    <Content Include="Assets\*.ico" CopyToOutputDirectory="PreserveNewest" />
</ItemGroup>
```
- The `.ico` file should contain 16, 32, 48, and 256px sizes.
- **Why `CopyToOutputDirectory="PreserveNewest"` matters**: WinUI 3 / MSIX
  compiles PNG assets into `resources.pri`, which does **not** guarantee loose
  files exist under `bin\...\Assets\`. Without `CopyToOutputDirectory`,
  loose-registered MSIX apps, `AppWindow.SetIcon(path)`, `H.NotifyIcon.WinUI`
  tray icons, and `AppNotificationBuilder.SetAppLogoOverride` silently render
  blank/default icons.

### Manifest Wiring
```xml
<!-- Package.appxmanifest VisualElements -->
<uap:VisualElements
    DisplayName="MyApp"
    Square150x150Logo="Assets\Square150x150Logo.png"
    Square44x44Logo="Assets\Square44x44Logo.png"
    Description="My application"
    BackgroundColor="transparent">
    <uap:DefaultTile Wide310x150Logo="Assets\Wide310x150Logo.png" />
</uap:VisualElements>
```

## Partner Center Store Listing Artwork

In addition to packaged MSIX `Assets/` or `Images/` icons (keeping unsuffixed
base PNGs as `scale-100` to avoid duplicate MakePri `scale-100` candidates),
Partner Center accepts 7 Store listing artwork images. Generate them alongside
MSIX icons from master SVGs (`assets/icon.svg` and `assets/icon-wide.svg`) via
`scripts/New-StoreAssets.ps1 -Scope All|Store|Msix` into `store/assets/` using
exact Partner Center Submission API `imageType` names and canonical
dimension-suffixed kebab filenames:

| Filename (`store/assets/`) | Partner Center API `imageType` | Size | Design & Safe-Zone Notes |
|---|---|---:|---|
| `store-logo-300x300.png` | `Icon` | `300 × 300` | Full-bleed 1:1 brand mark plate (no text) |
| `poster-art-1440x2160.png` | `StoreLogo9x16` | `1440 × 2160` | **Titled card**: icon + title + subtitle in upper 2/3 safe zone + bottom-third fade |
| `box-art-1080x1080.png` | `StoreLogoSquare` | `1080 × 1080` | **Titled card**: icon + title + subtitle in upper 2/3 safe zone + bottom-third fade |
| `super-hero-1920x1080.png` | `PromotionalArt16x9` | `1920 × 1080` | **Strictly text-free & UI-free** geometric brand motif in upper 2/3 + bottom-third fade (required for trailers) |
| `square-icon-358x358.png` | `SquareIcon358X358` | `358 × 358` | Full-bleed 1:1 brand mark plate (no text) |
| `background-1000x800.png` | `BackgroundImage1000X800` | `1000 × 800` | **Strictly text-free & UI-free** geometric brand motif in upper 2/3 + bottom-third fade |
| `promotional-414x180.png` | `PromotionalArtwork414X180` | `414 × 180` | Horizontal compact banner: icon left + title/subtitle right |

Prefer zero-dependency Windows `System.Drawing` (delegating from PS 7 to
Windows PowerShell 5.1) for geometric marks; deterministic SVG rasterization
(Inkscape, ImageMagick, or headless Edge) is acceptable for complex SVGs when
outputs follow the same filenames, dimensions, and safe-zone layout rules.

See `store-listing-automation` for canonical `store/listing.json` schema
validation, clean-UI screenshots, trailers, delta-only submission bundles, and
automated Partner Center Submission API uploads.

## NuGet Package Icons

### Requirements
- **Format**: PNG or JPG only (SVG not supported by nuget.org).
- **Size**: 64×64 recommended (32×32 minimum). Max file size 1 MB.
- **Transparency**: Supported and recommended for PNG.

### csproj Wiring
```xml
<PropertyGroup>
    <PackageIcon>icon.png</PackageIcon>
</PropertyGroup>
<ItemGroup>
    <None Include="..\..\assets\icon.png" Pack="true" PackagePath="\" />
</ItemGroup>
```
- `PackagePath="\"` places the icon at the package root.
- Use a relative path from the csproj to the shared `assets/` directory.
- Convention: keep a 128×128 PNG for the package (renders well at all display sizes).

### Multiple Projects Sharing One Icon
When a repo has multiple NuGet packages, use a single icon in `assets/` and reference it from each csproj:
```xml
<None Include="$(MSBuildThisFileDirectory)..\..\assets\icon.png" Pack="true" PackagePath="\" />
```

## Web Favicons

### Files
- `favicon.ico` — multi-size ICO (16, 32, 48) for legacy browser support.
- `favicon.svg` — scalable vector for modern browsers.
- Optional: `apple-touch-icon.png` (180×180) for iOS home screen.

### HTML Wiring
```html
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

### Build Integration
- Place favicon files in the static assets directory (e.g., `www/`).
- Copy to output during build (gulp `copyStatic` task, or similar).
- For DocFX `modern` template navbar SVG logo and `#logo` CSS sizing, see
  `docfx-sites` (in `shmuelie-authoring`).
