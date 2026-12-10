---
name: gas-design-3d-threejs-core
description: Use for /gas-design-3d-threejs-core. Use when building a Three.js scene from scratch: renderer, scene, camera, resize and pixel ratio, color management, tone mapping, the animation loop, and disposal.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Three.js essentials

## Skeleton

```js
import * as THREE from 'three';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 1.2, 4);

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio())) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

renderer.setAnimationLoop((t) => {
  resize();
  mesh.rotation.y = t * 0.0003;
  renderer.render(scene, camera);
});
```

## Rules

- **Cap pixel ratio** at 2 (or lower on mobile) to save fill rate.
- **Size from CSS**: let CSS size the canvas and match the drawing buffer to it.
- **Color**: textures that hold color (base color, emissive) use sRGB color space; data textures (normal, roughness) stay linear.
- **Render on demand** for static scenes: render only when something changes.
- **Dispose** geometries, materials, textures, and render targets when removing them.
- **Pause** when the canvas is off screen (IntersectionObserver) or the tab is hidden.

## Checklist

- [ ] Pixel ratio capped
- [ ] Resize driven by CSS size
- [ ] Color spaces correct per texture
- [ ] Render loop paused off screen
- [ ] Resources disposed

## Sources

- three.js manual, Fundamentals: https://threejs.org/manual/#en/fundamentals
- three.js manual, Responsive Design: https://threejs.org/manual/#en/responsive
- three.js WebGLRenderer: https://threejs.org/docs/#api/en/renderers/WebGLRenderer
