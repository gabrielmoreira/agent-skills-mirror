# Frame protocol

## Tool side

```js
const HOST = "https://host.example";            // exact origin, from config
const wrap = document.getElementById("tool");  // plain block, no min-height
let last = 0;
new ResizeObserver(() => {
  const h = Math.ceil(wrap.getBoundingClientRect().height);
  if (h !== last) { last = h; parent.postMessage({ type: "tool:height", h }, HOST); }
}).observe(wrap);

let slice = null;                               // visible part of the frame
addEventListener("message", (e) => {
  if (e.origin !== HOST) return;
  if (e.data && e.data.type === "host:slice") slice = e.data;
});
// when a popover opens, read `slice` at that moment and cap its height
```

## Host side

```js
const TOOL = "https://tool.example";
const frame = document.getElementById("tool-frame");
addEventListener("message", (e) => {
  if (e.origin !== TOOL || !e.data || e.data.type !== "tool:height") return;
  frame.style.height = Math.min(Math.max(e.data.h, 300), 4000) + "px";
});
function sendSlice() {
  const r = frame.getBoundingClientRect();
  const top = Math.max(0, headerBottom() - r.top);
  const bottom = Math.min(r.height, innerHeight - floatingBarsHeight() - r.top);
  frame.contentWindow.postMessage({ type: "host:slice", top, bottom }, TOOL);
}
addEventListener("scroll", sendSlice, { passive: true });
addEventListener("resize", sendSlice);
```

## Rules

- Exact origins both ways.
- Clamp the height on the host.
- Missing messages fall back to normal behaviour.
