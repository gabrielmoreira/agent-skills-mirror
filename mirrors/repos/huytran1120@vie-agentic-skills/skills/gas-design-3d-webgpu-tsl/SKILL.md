---
name: gas-design-3d-webgpu-tsl
description: Use for /gas-design-3d-webgpu-tsl. Use when targeting WebGPU in Three.js with WebGPURenderer and the Three Shading Language (TSL) node system, including fallback to WebGL and compute use cases.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# WebGPU and TSL in Three.js

WebGPU is the modern browser GPU API. Three.js ships a `WebGPURenderer` and TSL, a JavaScript node-based shading language that compiles to WGSL (WebGPU) or GLSL (WebGL fallback).

## Workflow

1. Check browser support for your audience. Keep the WebGL path working.
2. Import the WebGPU build and create the renderer; it can fall back to a WebGL 2 backend.

```js
import * as THREE from 'three/webgpu';
import { color, mix, uv, sin, time } from 'three/tsl';

const renderer = new THREE.WebGPURenderer({ antialias: true });
await renderer.init();

const material = new THREE.MeshStandardNodeMaterial();
material.colorNode = mix(color('#5b5bd6'), color('#e5484d'), sin(time).mul(0.5).add(0.5).mul(uv().y));
```

3. Use compute shaders (via TSL compute) for particles and simulations that were awkward in WebGL.
4. Profile on real devices; WebGPU is not automatically faster for simple scenes.

## Pitfalls

- Mixing classic `ShaderMaterial` GLSL with the WebGPU renderer.
- Assuming all users have WebGPU.
- Examples from old three.js versions; TSL APIs evolved quickly, so match the installed version's docs.

## Checklist

- [ ] Support matrix checked and fallback path tested
- [ ] Node materials in TSL, not raw GLSL
- [ ] Version-matched examples

## Sources

- three.js wiki, Three.js Shading Language: https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language
- W3C WebGPU specification: https://www.w3.org/TR/webgpu/
- MDN, WebGPU API: https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API
