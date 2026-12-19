// Maintainer tool (not part of the CLI, not shipped in the npm package): the fixes of single registry items that no
// general rule of tools/video/port-hyperframes.mjs covers, as data. Each item has the reason (written into the header
// of its ported file) and its edits: [find, replace] pairs applied to its page (or to the file named by "file", a
// composition it mounts) before the port reads it. A find is a string or a RegExp; one that no longer matches stops the
// port, so a change of the source is seen.
//
// The pages come from the HyperFrames registry (https://github.com/heygen-com/hyperframes, Apache-2.0, Copyright 2026
// HeyGen, Inc.); their text is data.

/**
 * A player of the Lottie shapes the registry's character uses (groups of rectangles and ellipses with fills and
 * strokes, layer transforms with keyframes, parents), drawn as SVG from the time alone: popostLottie(container, data)
 * returns { seek(seconds) }. The Skill's own code, written for the port (no Lottie runtime is shipped).
 */
const LOTTIE_PLAYER = `<script>
  /* popost: a Lottie player of shape layers, drawn as SVG from the time alone. */
  window.popostLottie = function (box, data) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + data.w + ' ' + data.h);
    svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%');
    box.appendChild(svg);
    var bez = function (x1, y1, x2, y2, x) {
      var t = x;
      for (var i = 0; i < 8; i++) { var cx = 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t - x; var d = 3 * x1 * (1 - t) * (1 - t) + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t; if (Math.abs(d) < 1e-6) break; t = Math.min(1, Math.max(0, t - cx / d)); }
      return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t;
    };
    var val = function (prop, f) {
      if (!prop) return undefined;
      if (prop.s && prop.x) return [val(prop.x, f), val(prop.y, f)];
      if (!prop.a) return prop.k;
      var k = prop.k, last = k[k.length - 1];
      if (f <= k[0].t) return k[0].s.length === 1 ? k[0].s[0] : k[0].s;
      for (var i = 0; i < k.length - 1; i++) {
        var a = k[i], b = k[i + 1];
        if (f < b.t) {
          var u = (f - a.t) / (b.t - a.t), e = a.h ? 0 : a.o && a.i ? bez(a.o.x[0], a.o.y[0], a.i.x[0], a.i.y[0], u) : u;
          var to = b.s || a.e || a.s, out = a.s.map(function (v, j) { return v + (to[j] - v) * e; });
          return out.length === 1 ? out[0] : out;
        }
      }
      var s = last.s || k[k.length - 2].e || k[k.length - 2].s;
      return s.length === 1 ? s[0] : s;
    };
    var num = function (v) { return Array.isArray(v) ? v[0] : v; };
    var matrix = function (ks, f) {
      var p = val(ks.p, f) || [0, 0], a = val(ks.a, f) || [0, 0], sc = val(ks.s, f) || [100, 100], r = num(val(ks.r, f)) || 0;
      var c = Math.cos(r * Math.PI / 180), sn = Math.sin(r * Math.PI / 180), sx = sc[0] / 100, sy = sc[1] / 100;
      var m = [c * sx, sn * sx, -sn * sy, c * sy, 0, 0];
      m[4] = p[0] - (m[0] * a[0] + m[2] * a[1]); m[5] = p[1] - (m[1] * a[0] + m[3] * a[1]);
      return m;
    };
    var mul = function (A, B) { return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]]; };
    var rgb = function (c) { return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')'; };
    var byInd = {}; data.layers.forEach(function (l) { byInd[l.ind] = l; });
    var world = function (l, f) { var m = matrix(l.ks, f); return l.parent ? mul(world(byInd[l.parent], f), m) : m; };
    var nodes = data.layers.slice().reverse().filter(function (l) { return l.ty === 4; }).map(function (l) { var g = document.createElementNS(NS, 'g'); svg.appendChild(g); return { l: l, g: g }; });
    var group = function (it, f, host) {
      var fill = it.filter(function (x) { return x.ty === 'fl'; })[0], stroke = it.filter(function (x) { return x.ty === 'st'; })[0], tr = it.filter(function (x) { return x.ty === 'tr'; })[0];
      var g = document.createElementNS(NS, 'g'); host.appendChild(g);
      if (tr) g.setAttribute('transform', 'matrix(' + matrix(tr, f).join(' ') + ')');
      if (tr && tr.o) g.setAttribute('opacity', num(val(tr.o, f)) / 100);
      it.forEach(function (x) {
        var el;
        if (x.ty === 'rc') { var p = val(x.p, f), sz = val(x.s, f), r = num(val(x.r, f)) || 0; el = document.createElementNS(NS, 'rect'); el.setAttribute('x', p[0] - sz[0] / 2); el.setAttribute('y', p[1] - sz[1] / 2); el.setAttribute('width', sz[0]); el.setAttribute('height', sz[1]); el.setAttribute('rx', Math.min(r, sz[0] / 2, sz[1] / 2)); }
        else if (x.ty === 'el') { var q = val(x.p, f), e = val(x.s, f); el = document.createElementNS(NS, 'ellipse'); el.setAttribute('cx', q[0]); el.setAttribute('cy', q[1]); el.setAttribute('rx', e[0] / 2); el.setAttribute('ry', e[1] / 2); }
        else if (x.ty === 'gr') group(x.it, f, g);
        if (!el) return;
        el.setAttribute('fill', fill ? rgb(val(fill.c, f)) : 'none');
        if (fill) el.setAttribute('fill-opacity', num(val(fill.o, f)) / 100);
        if (stroke) { el.setAttribute('stroke', rgb(val(stroke.c, f))); el.setAttribute('stroke-opacity', num(val(stroke.o, f)) / 100); el.setAttribute('stroke-width', num(val(stroke.w, f))); el.setAttribute('stroke-linecap', ['butt', 'butt', 'round', 'square'][stroke.lc || 1]); el.setAttribute('stroke-linejoin', ['miter', 'miter', 'round', 'bevel'][stroke.lj || 1]); }
        /* a fill listed above its stroke covers the inner half of the stroke, as in the original */
        if (fill && stroke && it.indexOf(fill) < it.indexOf(stroke)) el.setAttribute('paint-order', 'stroke');
        g.appendChild(el);
      });
    };
    return {
      seek: function (seconds) {
        var f = Math.min(data.op, Math.max(data.ip, seconds * data.fr));
        nodes.forEach(function (n) {
          while (n.g.firstChild) n.g.removeChild(n.g.firstChild);
          if (f < n.l.ip || f >= n.l.op + 1e-6 && n.l.op < data.op) return;
          n.g.setAttribute('transform', 'matrix(' + world(n.l, f).join(' ') + ')');
          n.g.setAttribute('opacity', num(val(n.l.ks.o, f)) / 100);
          (n.l.shapes || []).forEach(function (sh) { if (sh.ty === 'gr') group(sh.it, f, n.g); });
        });
      },
    };
  };
</script>`;

/**
 * Drawn stand-ins for the phone and laptop models (iphone.glb, macbook.glb) that the registry's device blocks load
 * with three.js' GLTFLoader: a loader of the same shape that hands over a model built from boxes and planes, with the
 * parts the blocks look for by name (front-glass and rear-window of the phone, display of the laptop), the screen
 * facing +Z as in the models. The Skill's own code; no model file is shipped.
 */
const DEVICE_STANDINS = `<script>
  /* popost: drawn stand-ins for the device models, handed over by a loader of the GLTFLoader's shape. */
  (function () {
    var rounded = function (w, h, r) {
      var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };
    var slab = function (w, h, d, r, mat) {
      var g = new THREE.ExtrudeGeometry(rounded(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: d * 0.12, bevelSize: Math.min(w, h) * 0.012, bevelSegments: 4, curveSegments: 12 });
      g.translate(0, 0, -d / 2);
      return new THREE.Mesh(g, mat);
    };
    var plane = function (name, w, h, z, mat) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.name = name; m.position.z = z; return m; };
    var metal = function (c) { return new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: 0.32 }); };
    var phone = function () {
      var g = new THREE.Group(), w = 0.75, h = 1.55, d = 0.085;
      g.add(slab(w, h, d, 0.11, metal(0x2b2d31)));
      g.add(plane('front-glass', w * 0.94, h * 0.965, d / 2 + 0.006, new THREE.MeshStandardMaterial({ color: 0x05060a, roughness: 0.15 })));
      var back = plane('rear-window', w * 0.94, h * 0.965, -d / 2 - 0.006, metal(0x3a3d44)); back.rotation.y = Math.PI; g.add(back);
      var cam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.02), metal(0x1d1f23)); cam.position.set(-w * 0.25, h * 0.36, -d / 2 - 0.016); g.add(cam);
      return g;
    };
    var laptop = function () {
      var g = new THREE.Group(), w = 3.0, depth = 2.05, t = 0.07;
      var base = new THREE.Mesh(new THREE.BoxGeometry(w, t, depth), metal(0xb9bcc2)); base.position.y = t / 2; g.add(base);
      var lid = new THREE.Group(); lid.position.set(0, t, -depth / 2); lid.rotation.x = -0.18; g.add(lid);
      var shell = new THREE.Mesh(new THREE.BoxGeometry(w, depth * 0.98, 0.045), metal(0xb9bcc2)); shell.position.set(0, depth * 0.49, -0.025); lid.add(shell);
      var bezel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.98, depth * 0.95), new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.4 })); bezel.name = 'display-bezel'; bezel.position.set(0, depth * 0.49, 0.0005); lid.add(bezel);
      var screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, depth * 0.88), new THREE.MeshStandardMaterial({ color: 0x05060a })); screen.name = 'display'; screen.position.set(0, depth * 0.5, 0.002); lid.add(screen);
      return g;
    };
    THREE.DRACOLoader = function () {};
    THREE.DRACOLoader.prototype.setDecoderPath = function () { return this; };
    THREE.DRACOLoader.prototype.setDecoderConfig = function () { return this; };
    THREE.GLTFLoader = function () {};
    THREE.GLTFLoader.prototype.setDRACOLoader = function () { return this; };
    THREE.GLTFLoader.prototype.load = function (url, onLoad) { var scene = /macbook|laptop/i.test(url) ? laptop() : phone(); onLoad({ scene: scene, scenes: [scene], animations: [] }); };
    THREE.GLTFLoader.prototype.loadAsync = function (url) { var self = this; return new Promise(function (resolve) { self.load(url, resolve); }); };
  })();
</script>`;
const DRACO_GLTF = /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.147\.0\/examples\/js\/loaders\/DRACOLoader\.js"><\/script>\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.147\.0\/examples\/js\/loaders\/GLTFLoader\.js"><\/script>/;

/**
 * Drawn stand-ins for the grey texture pictures the registry's texture caption uses as a mask (lava, marble, metal,
 * rock, wood, concrete): SVG noise (feTurbulence) of the same character, one per name, as data addresses.
 */
const TEXTURES = `<script>
  /* popost: grey textures drawn as SVG noise, standing in for the texture pictures. */
  window.__popostTexture = function (name) {
    var kinds = { lava: ['turbulence', '0.006 0.012', 4, 1.6], marble: ['turbulence', '0.004 0.02', 5, 2.2], metal: ['fractalNoise', '0.002 0.18', 3, 1.4], rock: ['fractalNoise', '0.02', 6, 1.8], wood: ['turbulence', '0.003 0.06', 3, 2], concrete: ['fractalNoise', '0.05', 4, 1.2] };
    var key = Object.keys(kinds).filter(function (k) { return String(name).indexOf(k) === 0; })[0] || 'lava', k = kinds[key];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="' + k[0] + '" baseFrequency="' + k[1] + '" numOctaves="' + k[2] + '" seed="7" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="gamma" exponent="' + k[3] + '" amplitude="1.6"/><feFuncG type="gamma" exponent="' + k[3] + '" amplitude="1.6"/><feFuncB type="gamma" exponent="' + k[3] + '" amplitude="1.6"/><feFuncA type="table" tableValues="1 1"/></feComponentTransfer></filter><rect width="1024" height="1024" filter="url(#n)"/></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/\\(/g, '%28').replace(/\\)/g, '%29');
  };
</script>`;

/** @type {Record<string, { why: string, edits: ([string | RegExp, string | ((read: (rel: string) => string | undefined) => string)] | { file: string, edits: [string | RegExp, string][] })[] }>} */
export const PATCHES = {
  'filmed-screen': {
    why: 'the lens drawn on every frame from the scene\'s time: the HyperFrames seek hook it wraps is made, and the seek event calls it and the composite resolver it installs, which the HyperFrames engine would call',
    edits: [
      ['<!-- filmed-screen.html library, pasted as an author would -->', '<script>\n      window.__hf = window.__hf || { seek: function () {} };\n      window.addEventListener("hf-seek", function (e) {\n        window.__hf.seek(e.detail.time);\n        if (typeof window.__hf_page_composite_resolve === "function") window.__hf_page_composite_resolve();\n      });\n    </script>'],
    ],
  },
  'vfx-iphone-device': {
    why: 'the phone and laptop models (not shipped) replaced by drawn stand-ins handed over by a loader of the same shape',
    edits: [[DRACO_GLTF, DEVICE_STANDINS], ['"models/iphone.glb"', '"stand-in phone"'], ['"models/macbook.glb"', '"stand-in macbook"']],
  },
  'ios26-liquid-glass': {
    why: 'the phone model (not shipped) replaced by a drawn stand-in handed over by a loader of the same shape',
    edits: [[DRACO_GLTF, DEVICE_STANDINS], ['"models/iphone.glb"', '"stand-in phone"']],
  },
  'macos-tahoe-liquid-glass': {
    why: 'the laptop model (not shipped) replaced by a drawn stand-in handed over by a loader of the same shape',
    edits: [[DRACO_GLTF, DEVICE_STANDINS], ['"models/macbook.glb"', '"stand-in macbook"']],
  },
  'caption-texture': {
    why: 'the texture pictures (not shipped) drawn as SVG noise of the same character, held so that the first frame waits for them',
    edits: [['<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>', '<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>\n' + TEXTURES], ['var TEXTURE_URL = TEXTURE + ".png";', 'var TEXTURE_URL = window.__popostTexture(TEXTURE);\n        var textureHeld = new Image();\n        textureHeld.src = TEXTURE_URL;']],
  },
  'glass-shard-title': {
    why: 'run from its module source (assets/glass-main.mjs) instead of its 0.5 MB bundle of a later three.js; its studio environment (an .hdr file) and matcap picture, which it read from preload links, drawn as stand-ins',
    edits: [
      ['<script src="assets/glass-main.js"></script>', '<script type="module" src="assets/glass-main.mjs"></script>'],
      { file: 'assets/glass-main.mjs', edits: [['document.getElementById("gst-hdr").href', '"stand-in studio"'], ['document.getElementById("gst-matcap").href', '"assets/matcap-1.png"']] },
    ],
  },
  'hw-write-title': {
    why: 'the name of the font file the pen strokes were baked from written without its extension (the font is not shipped; the strokes are in the page)',
    edits: [{ file: 'assets/baked/caveat-pen.js', edits: [['face: "Caveat-700.ttf"', 'face: "Caveat-700"']] }],
  },
  'lottie-character-walk': {
    why: 'the Lottie character is drawn by a player of its shape layers written for the port, with its animation data in the page and seeked from the scene\'s time',
    edits: [
      ['<script src="https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie_light.min.js"></script>', LOTTIE_PLAYER],
      [/const assetUrl = \(path\) =>[\s\S]*?: path;/, ''],
      [/var mascot = lottie\.loadAnimation\(\{[\s\S]*?\}\);/, (read) => 'var mascot = window.popostLottie(document.getElementById("lcw-mascot"), ' + JSON.stringify(JSON.parse(read('assets/mascot.json') ?? '{}')) + ');\n        mascot.seek(0);'],
      ['window.__hfLottie = window.__hfLottie || [];\n        window.__hfLottie.push(mascot);', ''],
      ['window.__timelines["lottie-character-walk"] = tl;', 'window.__timelines["lottie-character-walk"] = tl;\n        window.__timelines["lottie-character-walk-mascot"] = { pause: function () {}, seek: function (t) { mascot.seek(t); }, duration: function () { return 7.5; } };'],
    ],
  },
  'path-traced-3d': {
    why: 'drawn by its raster renderer only (the path tracer is a 0.9 MB bundle the Skill does not ship); its soft spotlight is an ordinary spotlight',
    edits: [
      { file: 'assets/render.js', edits: [['const mode = variables.renderer === "path" ? "path" : "raster";', 'const mode = "raster";']] },
      { file: 'assets/scene.js', edits: [['new THREE.PhysicalSpotLight("#ffe3bd", 140);', 'new THREE.SpotLight("#ffe3bd", 140);']] },
    ],
  },
  'wireframe-portal-title': {
    why: 'its title font read from the three.js typeface of the same font (Geist Bold, OFL) that the registry\'s extruded logo ships, instead of parsing the TrueType file at run time (a font parser and a binary font the Skill does not ship)',
    edits: [
      ['import { TTFLoader } from "three/addons/loaders/TTFLoader.js";\n', ''],
      [/const ttfBuffer = await fetch\(assetUrl\("assets\/fonts\/Geist-Bold\.ttf"\)\)\.then\(\(r\) =>\s*r\.arrayBuffer\(\),\s*\);\s*const font = new FontLoader\(\)\.parse\(new TTFLoader\(\)\.parse\(ttfBuffer\)\);/, (_read, registry) => 'const font = new FontLoader().parse(' + JSON.stringify(JSON.parse(registry('blocks/extruded-logo/assets/fonts/Geist-Bold.typeface.json') ?? '{}')) + ');'],
    ],
  },
  'weight-wave': {
    why: 'its variable font (not shipped) re-made on the fonts of the machine: the weight axis as a stroke as thick as the weight, the slant axis as a skew',
    edits: [
      ['spans[i].style.fontVariationSettings =\n                \'"wght" \' + wght + \', "slnt" \' + slnt.toFixed(2);', 'spans[i].style.webkitTextStroke = (((wght - WGHT_MIN) / (WGHT_MAX - WGHT_MIN)) * 0.08).toFixed(4) + "em currentColor";\n              spans[i].style.transform = "skewX(" + slnt.toFixed(2) + "deg)";'],
      ['if (document.fonts && document.fonts.ready) {\n            document.fonts.ready.then(publishProbe);\n          } else {\n            publishProbe();\n          }', ''],
    ],
  },
  'cursor-marquee-select': {
    why: 'the file names its photos show as labels kept as text, their extension added where the label is written (the port took a quoted file name in a script for a picture it loads; its photos are drawn as SVG)',
    edits: [{ file: 'cursor-marquee-select.html', edits: [['"beach-sunset.jpg",', '"beach-sunset",'], ['"mountain-lake.jpg",', '"mountain-lake",'], ['"city-night.jpg",', '"city-night",'], ['"morning-coffee.jpg",', '"morning-coffee",'], ['"forest-path.jpg",', '"forest-path",'], ['"aurora.jpg",', '"aurora",'], ['"desert-dunes.jpg",', '"desert-dunes",'], ['"window-portrait.jpg",', '"window-portrait",'], ['"harbor-boats.jpg",', '"harbor-boats",'], ['"poppy-closeup.jpg",', '"poppy-closeup",'], ['"snow-peak.jpg",', '"snow-peak",'], ['"market-stall.jpg",', '"market-stall",'], ['p[0] +\n              "</div>";', 'p[0] +\n              ".jpg</div>";']] }],
  },
  'split-flap-board': {
    why: 'a variable named top renamed (the scene lint reserves the name)',
    edits: [['var top = makeFace("sf-top", 0);', 'var topFace = makeFace("sf-top", 0);'], ['cell.appendChild(top);', 'cell.appendChild(topFace);'], ['top: top.firstChild,', 'top: topFace.firstChild,']],
  },
};

const run = (name, text, edits, read, registry) => edits.reduce((t, [find, replace]) => {
  const hit = typeof find === 'string' ? t.includes(find) : find.test(t);
  if (!hit) throw new Error('patch of ' + name + ': "' + String(find).slice(0, 80) + '" is not in the source any more');
  const by = typeof replace === 'function' ? replace(read, registry) : replace;
  return typeof find === 'string' ? t.split(find).join(by) : t.replace(find, () => by);
}, text);

/**
 * The text of an item's file (file: its page is "", else the path relative to the item) with the item's edits
 * applied. read: the text of another file of the item, for an edit that puts it into the page; registry: the text of
 * a file of the registry (a path from registry/), for an edit that takes a file another item ships.
 */
export const patched = (name, file, text, read = () => undefined, registry = () => undefined) => {
  const p = PATCHES[name];
  if (!p) return text;
  const edits = file ? p.edits.filter((e) => !Array.isArray(e) && e.file === file).flatMap((e) => e.edits) : p.edits.filter((e) => Array.isArray(e));
  return run(name, text, edits, read, registry);
};

/** The words for the header of an item that was fixed by hand, or undefined. */
export const patchChange = (name) => (PATCHES[name]?.why ? 'fixed for the scene\'s clock by hand (tools/video/hyperframes-patches.mjs): ' + PATCHES[name].why : undefined);

/**
 * The items whose timelines leave state behind that a seek back does not undo (a call, a set over a tween of the same
 * property): every frame takes them back to the start and then to its time (the shim's replay), so that a frame follows
 * from its time alone. Found by tools/video/verify-examples.ts ("not the same picture when drawn again").
 */
export const REPLAY = new Set(['caption-gradient-fill', 'glass-hero']);
