# VTK professional rendering workflow

Research reviewed 2026-12-02. These are version-dependent design recipes, not claims of runtime support. Verify the installed release and backend; nightly references describe APIs that older builds may lack.

## 1. Preflight and scene architecture

Record Python/VTK version, operating system, render-window class, OpenGL vendor/renderer/version from capability reporting after context creation, available memory, FFmpeg version, output profile and asset hashes. Probe a small offscreen scene in an isolated process, then inspect saved pixels. On supported builds VTK may select EGL or OSMesa automatically; `VTK_DEFAULT_OPENGL_WINDOW` is a process-level diagnostic override, not a permanent global setting. Never infer hardware acceleration from offscreen success. Log software rendering and actual time/memory. Separate model, kinematics, display mesh, materials, camera, overlays, capture and QA modules. Use fixed random seeds when applicable; backend differences may preclude bitwise reproducibility.

## 2. Geometry and professional surfaces

Use source-defined dimensions, explicit transforms, consistent winding, appropriate tessellation, smooth curved surfaces, crisp hard edges and physically plausible edge radii. Generate bevels in display geometry where appropriate; do not change scientific dimensions or clearance. Inspect silhouette at target resolution. Use vtkPolyDataNormals with controlled feature angle, splitting and consistency; do not assume auto orientation repairs open/nonmanifold meshes. Validate UVs and tangents before normal/anisotropy maps. Disable unintended mapper scalar coloring when applying uniform material colors. Keep labels/guide geometry separate from canonical mechanism. For clip planes use display-only clipping; create and inspect section caps where required, and distinguish cut surfaces from intact material.

## 3. PBR and material library

Set interpolation to PBR on supported vtkProperty, then establish base color, metallic and roughness. Starting artistic ranges (not measured physical material constants): brushed steel metallic 1 / roughness 0.25-0.45; polished copper metallic 1 / roughness 0.15-0.35; painted metal coating metallic 0 / roughness 0.25-0.55; matte polymer metallic 0 / roughness 0.5-0.8. Tune with reference images and material wedges; avoid making every part chrome or using fully saturated emissive colors. Distinguish coating from bare metal. PBR texture setup: base-color and emissive maps are sRGB, ORM (R occlusion/G roughness/B metallic), normal and anisotropy maps are linear data; check texture color flags, channel ordering and scalar multipliers against version documentation. Normal maps require normals and tangents. Use licensed assets or procedural textures with provenance. Do not introduce microtexture that causes temporal aliasing. Record actual selected values, map paths and hashes.

## 4. Lighting and color

Enable supported image-based lighting via vtkRenderer.UseImageBasedLightingOn and SetEnvironmentTexture. Use an appropriately configured linear HDR environment or correctly decoded LDR environment, not an arbitrary background color as a substitute for reflection data. Follow the version-matched official PBR example for reader, texture mapping, spherical harmonics, gamma and skybox configuration. Prefer a neutral studio environment with broad softbox-like highlights, key/fill/rim separation, controlled floor/background and restrained accent color. A skybox is optional; reflections can remain independent of a visible backdrop. Turn off automatic default lights when using an intentional rig. Use positional or directional vtkLight as appropriate, not falsely described area lights. Choose environment orientation and direct-light intensities by inspection; record them. Check that highlights reveal curvature and edges without clipping or obscuring the active part. Lock exposure and white balance across shots and comparisons.

Optional passes: SSAO for contact depth, shadow maps for supported opaque geometry, tone mapping for HDR highlight compression, supersampling or compatible anti-aliasing. Probe individually before composing render-pass delegates; do not assume stacking passes preserves translucent actors, overlays or shadows. Screen-space occlusion can halo or flicker; shadow maps can alias; neither is global illumination. Use an isolated pass comparison and inspect motion. Do not double-apply gamma; document render color space and output transform. For transparent housings, test depth peeling with supported configuration (alpha bitplanes, compatible multisampling settings, renderer peeling settings and actual usage where available). Inspect overlapping surfaces; prefer accurate cutaways/ghosted outlines where transparency fails. Opacity alone is not physically validated refraction. For physically meaningful refraction or complex transport use a validated alternative renderer or solver.

## 5. Camera and motion

Compose against intended phone, presentation or full-screen viewport. Use an orthographic view when geometry/measurement clarity dominates; restrained perspective for product-like depth. Select focal point, view-up, clipping planes and projection deliberately; inspect occlusion at extrema. Use the same scale, timing, exposure and camera intrinsics for controlled comparisons unless a change is explicitly labeled. Keep camera static when movement adds no educational information. Animate state by frame index, use analytical motion and documented easing only where physically appropriate. A periodic N-frame master samples i=0..N-1; closure at i=N is inspected separately. Use motion blur only if it does not hide necessary state or misrepresent speed. Show quantitative forces with units/scales; qualitative field guides must be identified as illustrative. Maintain accessible contrast and redundancy beyond color alone.

## 6. Capture and finishing

Render a small test, then representative frames at delivery resolution. For vtkWindowToImageFilter, after each Render call mark the capture filter Modified and update/read it; the render window's modification time does not reliably signal changed pixels. Verify frame orientation, alpha/color format and front/back buffer behavior on the installed backend. Save lossless numbered frames and verify no missing/duplicate/unexpected stale images. Reuse static geometry, mappers and textures; update only changing transforms or data. Check memory over a representative batch. Keep supersampling optional and benchmark actual cost; downsample with a high-quality filter after inspecting fine geometry. Do not silently upscale a preview and call it native resolution. Compose captions/annotations, original or cleared audio and encode via local-video-assembly; validate ffprobe, decoded frame count, actual color conversion, sync, full playback, loop join and mobile readability. Use target-specific profile; for vertical video 1080x1920 at 30 fps is an example, not a universal requirement. Preserve frame and master hashes, asset rights, exact command and review record. Maintain independent hero artwork at the intended crop, not a frozen frame inserted merely for cover selection.

### Tested texture-colour pitfall (VTK 9.6.2)

An original synthetic floating-point RGB environment produced false rainbow reflections with default texture colour handling. Explicit `vtkTexture.SetColorModeToDirectScalars()` before binding the linear RGB texture corrected the observed result in an EGL/Mesa llvmpipe test. Keep linear radiance separate from sRGB image data; use the documented `SetEnvironmentTexture(texture, False)` path for linear data and inspect a neutral steel reference. Do not assume every texture input or backend behaves identically. A separate neutral 60-frame, native 1080x1920 camera-motion fixture decoded successfully with no adjacent duplicate raw captures and exact raw closure at the separately sampled endpoint. This establishes limited execution evidence only, not premium visual acceptance, calibrated lighting, or scientific mechanism validation.

## Cross-scene toolkit guidance

See `production-toolkit.md` for subsequently tested optical, architectural lighting, capture and cache techniques. These are bounded implementation findings rather than a universal profile. Preserve the exact benchmark assets and verify each renderer configuration separately.

## Official sources and implementation reading

- Runtime selection: https://docs.vtk.org/en/latest/advanced/runtime_settings.html
- Build/context options: https://docs.vtk.org/en/latest/build_instructions/build_settings.html
- Material API and color-space requirements: https://vtk.org/doc/nightly/html/classvtkProperty.html
- Environment API: https://vtk.org/doc/nightly/html/classvtkRenderer.html
- Official Python example: https://examples.vtk.org/site/Python/Rendering/PBR_Skybox/
- Material wedge example: https://examples.vtk.org/site/Cxx/Rendering/PBR_Materials/
- Texturing example: https://examples.vtk.org/site/Cxx/Rendering/PBR_Skybox_Texturing/
- Normals: https://vtk.org/doc/nightly/html/classvtkPolyDataNormals.html
- SSAO: https://vtk.org/doc/nightly/html/classvtkSSAOPass.html
- Shadow maps: https://vtk.org/doc/nightly/html/classvtkShadowMapPass.html
- Tone mapping: https://vtk.org/doc/nightly/html/classvtkToneMappingPass.html
- Capture update warning: https://vtk.org/doc/nightly/html/classvtkWindowToImageFilter.html

Use these links to locate version-matched reference implementations. Do not copy third-party assets or sample code without checking rights. The limited material and capture fixture above has been executed; premium qualification and other recipe tests remain pending.
