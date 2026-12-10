---
name: gas-design-3d-shaders
description: Use for /gas-design-3d-shaders. Use when writing custom GLSL shaders for web 3D (ShaderMaterial, uniforms, noise, gradients, vertex displacement) or extending built-in materials, with precision and performance in mind.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Custom shaders

## Workflow

1. **Try built-in materials first.** Many effects are textures plus `MeshPhysicalMaterial`.
2. **Extend** a built-in material with `onBeforeCompile` (or a helper like a custom shader material library) when you need a tweak and want lighting kept.
3. **Write a ShaderMaterial** for fully custom looks (gradients, noise fields, stylized shading).

```js
const material = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uColorA: { value: new THREE.Color('#5b5bd6') }, uColorB: { value: new THREE.Color('#e5484d') } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    uniform float uTime;
    void main() {
      vUv = uv;
      vec3 p = position + normal * 0.05 * sin(uTime + position.y * 4.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform vec3 uColorA; uniform vec3 uColorB;
    void main() { gl_FragColor = vec4(mix(uColorA, uColorB, vUv.y), 1.0); }`,
});
```

4. **Animate** uniforms in the frame loop, not by recompiling.

## Rules

- Fragment cost scales with pixels: keep full-screen effects cheap.
- Avoid branching on per-pixel values where a `mix` or `step` works.
- For WebGPU renderers, write node materials in TSL instead (`gas-design-3d-webgpu-tsl`).

## Checklist

- [ ] Built-in material ruled out
- [ ] Uniforms for animated values
- [ ] Tested on a mobile GPU
- [ ] Fallback if compilation fails

## Sources

- The Book of Shaders: https://thebookofshaders.com/
- three.js docs (ShaderMaterial): https://threejs.org/docs/
