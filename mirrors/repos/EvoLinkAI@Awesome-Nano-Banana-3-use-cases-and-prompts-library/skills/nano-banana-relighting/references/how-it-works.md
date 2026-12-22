# How it works, and where the idea comes from

## The method

1. **One lit scene.** Every light that should be switchable is visible and on.
2. **One "switch only this light off" edit per light**, always from the original (never chained). The model repaints
   that light's glow, pool and reflections out of the scene and leaves the rest pixel-aligned.
3. **Light share per pixel.** In linear light, `k = (base − off·g) / base`, where `g` is a per-channel gain fitted on
   pixels the light does not reach (edits often nudge global exposure by 1 to 8 %). `k` is smoothed with a guided
   filter using the photo as the guide and clamped *after* smoothing, so the model's re-synthesised texture noise
   averages out instead of piling up as positive "light". Strong, thin details (flames, neon tubes, reflections)
   inside the light's own area keep their raw share. A wide soft falloff removes stray specks without hard edges.
4. **Ownership.** Pixels that are mostly one light (`k > 0.55`, grown from its brightest core) are that light's
   emitter; every other layer is cut there, so switching the street lamp never dims the vending machines.
5. **Dark plate.** Shares are capped to sum to 1; `dark = base · (1 − Σk)`, `layerᵢ = base · kᵢ`. Turning every
   light on reproduces the photo; turning each off removes exactly the model's drawing of that light.
6. **Free light.** The orb, rain and fog are computed live from albedo, normal, depth and roughness maps that the
   model draws from the same photo.

## Prior art in the Awesome Nano Banana 3 use-case library

- Case 460, @KanaWorks_AI, "Switch off individual lights in a rainy alley" (about 314K views, 4.8K bookmarks, the
  most-saved relighting post): removed one light at a time with 「この灯りだけ消して、ほかは何も変えないで」 and used
  the differences as light layers in three.js, plus a light ball, rain and fog. This skill follows that method.
- Case 23, @m4lkxx, "Relight a Tokyo jazz bar with four generated maps": published prompts for albedo, normals,
  depth and roughness; our map prompts are adapted from them.
- Case 87, @xikhar, playbanana3 (MIT): depth + normals → mesh, ray-marched shadows; uses fal's dense-perception
  endpoint, which EvoLink does not expose, so this skill asks for the maps by prompt.
- Case 311, @neviannn: the three-column "scene studio" layout with draggable point lights.

No code was copied from these projects; the viewer and scripts are written for this skill.
