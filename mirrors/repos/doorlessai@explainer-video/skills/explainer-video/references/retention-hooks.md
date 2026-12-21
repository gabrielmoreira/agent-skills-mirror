# High-Retention Explainer Hooks & Visual Metaphors

## 1. Opening 3-Second Hook Formulas
1. **The Price Paradox**: Show the sticker price (`$29`) next to the hidden unit cost (`$92`), then slam the loss badge (`-$19`).
2. **The Divergence Gap**: Draw two lines starting together in a baseline year (`1995`) before splitting dramatically (`+410%` vs `+12%`).
3. **The Myth Redaction**: Display the conventional wisdom sentence, then sweep a redaction bar or strike-through line across the false word and stamp the real driver above it.
4. **The Scale Shock**: Place a familiar object/metric on the left (`1px` or `$1K`), then pan the camera right as the comparison bar towers across the entire canvas.
5. **The Chokepoint Zoom**: Start on the world map, then zoom 3x into a narrow strait, cable landing, or single bottleneck node where 80% of flow concentrates.

## 2. Translating Abstract Concepts Into Pure-Code Motion
Never put a wall of bullet points on screen. Convert every paragraph into one of these 8 deterministic visual structures:

| Concept Type | Visual Structure in `primitives.js` / `motion.js` |
| --- | --- |
| Cause → Effect / Pipeline | `drawFlowEdge` with animated glowing packets between `drawCard` nodes |
| Before vs. After / A vs. B | Split arena or `drawBarChart` with opposing accent colors |
| Growth / Crash Over Time | `drawLineChart` with area gradient + live tracking tip chip |
| Financial / Market Mechanics | `drawCandlestickChart` + moving average or `drawDonutChart` |
| Geographic / Supply Chain | `drawWorldMap` + `lonLatToXY` + `drawRouteArc` + `drawMapPin` |
| System / Hardware Layers | `drawIsoPrism` 2.5D stack or Three.js exploded vertical layers |
| Software / CLI Workflow | `drawWindowChrome` with typewriter code/terminal & cursor zoom |
| Probability / Compounding | Deterministic `createRng` 120-dot simulation sorting into buckets |
