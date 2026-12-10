---
name: gas-design-art-generative
description: Use for /gas-design-art-generative. Use when creating generative or algorithmic visuals for the web (backgrounds, brand patterns, data-driven art) with p5.js, Canvas, or shaders, with seeded randomness, performance limits, and reduced motion.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Generative art for interfaces

## Workflow

1. **Define the system**: elements, rules, and parameters (count, noise scale, palette, seed).
2. **Seed the randomness** so a design can be reproduced and approved.
3. **Constrain the palette** to brand tokens.
4. **Choose the medium**: SVG for static patterns, Canvas or p5.js for many shapes, shaders for full-screen fields (`gas-design-3d-shaders`).
5. **Ship stills when possible**: export the approved seed to an image; animate only when it adds meaning.
6. **Respect reduced motion** and pause off screen.

```js
// p5.js, seeded flow field
let seed = 42;
function setup() { createCanvas(800, 500); randomSeed(seed); noiseSeed(seed); noLoop(); }
function draw() {
  background('#0f0f14'); stroke('#7c5cff'); noFill();
  for (let i = 0; i < 400; i++) {
    let x = random(width), y = random(height);
    beginShape();
    for (let s = 0; s < 60; s++) { vertex(x, y); const a = noise(x * 0.003, y * 0.003) * TAU * 2; x += cos(a) * 3; y += sin(a) * 3; }
    endShape();
  }
}
```

## Checklist

- [ ] Rules and parameters documented
- [ ] Seed recorded for approved outputs
- [ ] Palette from tokens
- [ ] Reduced motion and off-screen pause

## Sources

- p5.js reference: https://p5js.org/reference/
- The Nature of Code: https://natureofcode.com/
- MDN, Canvas API: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API
- Tate, Generative art: https://www.tate.org.uk/art/art-terms/g/generative-art
