# Dual-Aspect Layout & Readcheck Acceptance Gate

Every video built with `explainer-video` must pass `core/render/readcheck.mjs` before final delivery.

## 1. Safe-Area Coordinates
`ExplainerStage` exposes `st.W`, `st.H`, `st.isPortrait`, and `st.safe`:

| Aspect | Resolution | `st.safe.left .. right` | `st.safe.top .. bottom` | Primary Layout Pattern |
| --- | :---: | :---: | :---: | --- |
| **`16:9`** | `1920 × 1080` | `96 .. 1824` (`w: 1728`) | `72 .. 988` (`h: 916`) | 2-column spread, panoramic chart/map, bottom caption & chapter rail |
| **`9:16`** | `1080 × 1920` | `72 .. 1008` (`w: 936`) | `140 .. 1700` (`h: 1560`) | Vertical stack (header → focal visual card → metric chips → caption above bottom 220px Shorts UI zone) |

## 2. What `readcheck.mjs` Verifies Automatically
1. **Zero JS Runtime Errors**: Fails immediately on uncaught exceptions or missing ES module imports.
2. **Frame Boundary Clearance**: Every non-decorative text box (`alpha >= 0.45`) projected through the active camera matrix must stay at least `14px` inside the canvas edges.
3. **Zero Text Collisions**: Pairwise intersection over minimum box area must not exceed `32%` (excluding intentional angled `stamp` overlays).
4. **Zero 3D Obstacle Overlaps**: Text boxes must not cover more than `25%` of their own area with any obstacle registered via `stage.registerObstacleRect(...)` (or `model.registerBounds(stage, camera)` for imported `.glb` models, which projects the posed mesh `Box3` into stage pixels). Obstacles are cleared and re-registered on every `seekTo(t)` so moving 3D models and cameras are checked per frame.
5. **Non-Blank & Non-Static Motion**: Verifies grayscale standard deviation (`minPixelStd >= 4.5`) and frame-to-frame motion difference (`maxMotionDiff >= 1.2`).
