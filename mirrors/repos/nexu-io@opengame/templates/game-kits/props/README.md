# OpenGame Built-In Semantic White-Box 3D Props

This directory ships lightweight, watertight, Y-up, grounded (`minY = 0`) hard-surface `.glb` props and their parametric `.forma` blueprints for 3D games in OpenGame Studio.

## Semantic Material Slots

Every model maps its materials strictly onto these semantic slot names so `prepareModel(gltf.scene, { palette })` / `applySemanticPalette(gltf.scene, palette)` in `templates/game-kits/vendor/VisualKit.js` can restyle any prop at runtime to match a game's visual theme:

- `primary` — main body / hull / masonry surface
- `secondary` — secondary chassis / frame / structural base
- `trim` — metallic trim / stone moldings / hardware
- `accent` — racing stripes / heraldic crests / banners
- `emissive` — energy cores / thrusters / runes / lights
- `glass` — cockpit canopies / lenses / gems

## Licensing

All `.glb`, `.png`, `.forma`, and `manifest.json` files in this directory are original OpenMotion / OpenGame repository assets licensed under the root repository Apache-2.0 license.
