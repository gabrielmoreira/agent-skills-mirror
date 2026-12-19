// Maintainer tool (not part of the CLI, not shipped in the npm package): the scripts of a ported page of the HyperFrames
// registry (https://github.com/heygen-com/hyperframes, Apache-2.0, Copyright 2026 HeyGen, Inc.), for
// tools/video/hyperframes-rules.mjs: the item's own script files and modules put into the page as classic scripts,
// three.js modules and classic addons from the project's three.js (r147), libraries it loaded from a CDN from
// hyperframes-vendor/, the maps' d3 and data, and the files its script asks the HyperFrames runtime for.

import path from 'node:path';

/** Applies fn to the text of every <style> (kind 'style') or classic <script> (kind 'script') of the page. */
export const inBlocks = (s, kind, fn) => s.replace(kind === 'style' ? /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi : /(<script\b(?![^>]*type=["']application\/json)(?![^>]*\bsrc=)[^>]*>)([\s\S]*?)(<\/script>)/gi, (_m, open, body, close) => open + fn(body) + close);

// ---------------------------------------------------------------------------------------------------------------------
// Scripts: the item's own files put into the page, three.js from the project, modules as classic scripts.
// ---------------------------------------------------------------------------------------------------------------------
/** The largest script file of an item that is put into its page (a bigger one would not fit an example). */
const MAX_INLINE = 200 * 1024;
const inlineScript = (text) => '<script>\n' + text.replace(/<\/script/gi, '<\\/script') + '\n</script>';
/** A three.js build of any version loaded as a classic script, which ../lib/three.min.js (r147) stands in for. */
const THREE_BUILD = /(?:three(?:@[\d.]+)?\/build\/three(?:\.module)?(?:\.min)?\.js|three\.js\/r\d+\/three(?:\.min)?\.js|three(?:@[\d.]+)?\/\+esm|three(?:\.core|\.module)?\.min\.js)$/;
/** An addon of three.js by its path under examples/jsm or three/addons (FontLoader, RoundedBoxGeometry ...). */
const THREE_ADDON = /(?:examples\/(?:jsm|js)|three\/addons|\/addons)\/([\w/]+?)\.js(?:\/\+esm)?$/;

/** The classic file of a three.js addon (r147 still ships examples/js), put into the page once. */
/**
 * Addons of later releases that r147 does not have, made of r147 parts: the output pass (colour space conversion at
 * the end of a composer) as a gamma correction pass; its tone mapping is not done (the pages that use it turn tone
 * mapping off).
 */
const HDR_STANDIN = `
/* popost: a drawn studio (a grey sweep with three soft boxes) as an equirectangular HDR picture, standing in for an .hdr
   file the Skill does not ship; loaded at once. */
THREE.HDRLoader = class {
  setDataType() { return this; }
  setPath() { return this; }
  studio() {
    var w = 256, h = 128, data = new Float32Array(w * h * 4);
    var boxes = [[0.25, 0.32, 0.16, 0.10, 7], [0.62, 0.28, 0.10, 0.16, 5], [0.9, 0.45, 0.06, 0.05, 3]];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var u = x / w, v = y / h, k = (y * w + x) * 4, sky = 0.04 + 0.5 * Math.pow(1 - v, 2), light = 0;
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i], du = Math.abs(u - b[0]), dv = Math.abs(v - b[1]);
        du = Math.min(du, 1 - du);
        var e = Math.max(du / b[2], dv / b[3]);
        if (e < 1.4) light += b[4] * Math.max(0, Math.min(1, (1.4 - e) / 0.4));
      }
      data[k] = data[k + 1] = sky + light; data[k + 2] = sky * 1.05 + light; data[k + 3] = 1;
    }
    var t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }
  load(url, onLoad) { var t = this.studio(); if (onLoad) onLoad(t); return t; }
  loadAsync() { return Promise.resolve(this.studio()); }
};`;

const ADDON_STANDINS = {
  'loaders/HDRLoader': () => inlineScript(HDR_STANDIN),
  'postprocessing/OutputPass': (ctx) => addonScript(ctx, 'postprocessing/Pass') + addonScript(ctx, 'shaders/CopyShader') + addonScript(ctx, 'postprocessing/ShaderPass') + addonScript(ctx, 'shaders/GammaCorrectionShader')
    + inlineScript('THREE.OutputPass = class extends THREE.ShaderPass { constructor() { super(THREE.GammaCorrectionShader); } };'),
};

const addonScript = (ctx, rel) => {
  if (ctx.addons.includes(rel)) return '';
  if (ADDON_STANDINS[rel] && !ctx.three?.('examples/js/' + rel + '.js')) { ctx.addons.push(rel); return ADDON_STANDINS[rel](ctx); }
  const text = ctx.three?.('examples/js/' + rel + '.js');
  if (!text) { ctx.missing.push('three.js addon ' + rel); return ''; }
  ctx.addons.push(rel);
  // The classic file expects the addons its module imports to be loaded before it (EffectComposer: ShaderPass, ...).
  const deps = [...(ctx.three?.('examples/jsm/' + rel + '.js') ?? '').matchAll(/\bfrom\s+['"](\.\.?\/[^'"]+)\.js['"]/g)]
    .map((m) => path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1])));
  const before = deps.map((d) => addonScript(ctx, d)).join('');
  // Later releases call the extrusion of a text "depth"; r147 calls it "height" (and extrudes 50 units without it).
  const adapter = rel === 'geometries/TextGeometry' ? '\nTHREE.TextGeometry = (function (T) { return class extends T { constructor(text, p) { p = p || {}; super(text, p.depth !== undefined && p.height === undefined ? Object.assign({}, p, { height: p.depth }) : p); } }; })(THREE.TextGeometry);' : '';
  return before + inlineScript(text + adapter);
};

/** Libraries a page loads from a CDN that the port puts into the page from tools/video/hyperframes-vendor/. */
const VENDOR_SCRIPTS = [
  [/\/d3-delaunay@6\.0\.4\/dist\/d3-delaunay\.min\.js$/, 'd3-delaunay-6.0.4.min.js', 'd3-delaunay 6.0.4 (ISC License)'],
  [/\/clipper-lib@6\.4\.2\/clipper\.js$/, 'clipper-lib-6.4.2.min.js', 'clipper-lib 6.4.2 (Boost Software License 1.0), minified'],
];

/** <script src> of the item's own files and of three.js: put into the page, or loaded from ../lib/. */
export const scriptFiles = (s, ctx) => s.replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (tag, a, src, b) => {
  if (/type=["']module["']/i.test(a + b)) return tag;
  if (THREE_BUILD.test(src)) { ctx.threeClassic = true; return '<script src="../lib/three.min.js"></script>'; }
  const addon = THREE_ADDON.exec(src);
  if (addon) { ctx.threeClassic = true; return addonScript(ctx, addon[1]); }
  const vendored = VENDOR_SCRIPTS.find(([re]) => re.test(src));
  if (vendored) { ctx.vendored.push(vendored[2]); return inlineScript(ctx.vendor(vendored[1])); }
  if (/^(?:https?:)?\/\//.test(src) || /gsap/.test(src)) return tag;
  const text = ctx.read?.(src.replace(/^\.\//, ''));
  if (text === undefined || text.length > MAX_INLINE) return tag;
  ctx.inlined.push(src.split('/').pop());
  return inlineScript(text);
});

/** The names an import brings in: "* as T" -> [["T", "*"]], "{ A, B as C }" -> [["A", "A"], ["C", "B"]], "D" -> [["D", "default"]]. */
const importNames = (spec) => {
  const out = [];
  const star = /\*\s+as\s+([\w$]+)/.exec(spec);
  if (star) out.push([star[1], '*']);
  const braces = /\{([^}]*)\}/.exec(spec);
  if (braces) for (const part of braces[1].split(',').map((x) => x.trim()).filter(Boolean)) { const [from, to] = part.split(/\s+as\s+/); out.push([(to ?? from).trim(), from.trim()]); }
  const lead = /^\s*([\w$]+)\s*(?:,|$)/.exec(spec);
  if (lead && !star) out.push([lead[1], 'default']);
  return out;
};

/** The names a module exports: export function/const/let/var/class NAME, and export { a, b as c }. */
const exportsOf = (code) => {
  const names = [];
  const out = code.replace(/^([ \t]*)export\s+(?:default\s+)?((?:async\s+)?function\*?|const|let|var|class)\s+([\w$]+)/gm, (_m, ind, kind, name) => { names.push([name, name]); return ind + kind + ' ' + name; })
    .replace(/^[ \t]*export\s*\{([^}]*)\};?[ \t]*$/gm, (_m, list) => { for (const part of list.split(',').map((x) => x.trim()).filter(Boolean)) { const [from, to] = part.split(/\s+as\s+/); names.push([(to ?? from).trim(), from.trim()]); } return ''; });
  return { code: out, names };
};

/** Where an import points: through the import map, relative to the importing file. */
const resolveImport = (from, map, base) => {
  if (map[from]) return map[from];
  const prefix = Object.keys(map).filter((k) => k.endsWith('/') && from.startsWith(k)).sort((a, b) => b.length - a.length)[0];
  if (prefix) return map[prefix] + from.slice(prefix.length);
  if (/^\.\.?\//.test(from) && base.includes('/')) return base.replace(/[^/]*$/, '') + from.replace(/^\.\//, '');
  return from;
};

/**
 * A large module of data (over 100 KB: keyframes baked from a 3D package) made smaller: its numbers to the 7
 * significant digits of the single-precision values they were exported from, its lines without indentation and
 * joined after commas and brackets (not when it has a template literal, which keeps its line breaks).
 */
const compactData = (code, ctx, file) => {
  if (code.length < 100 * 1024) return code;
  let out = code.replace(/(?<![\w.$])-?\d+\.\d+(?:e-?\d+)?(?![\w.])/g, (m) => (m.replace(/^-|\.|e.*$/g, '').replace(/^0+/, '').length > 7 ? String(+(+m).toPrecision(7)) : m));
  if (!out.includes('`')) out = out.replace(/^[ \t]*\/\/[^\n]*\n/gm, '').replace(/^[ \t]+/gm, '').replace(/([,[{])\n/g, '$1').replace(/\n([\]}])/g, '$1');
  ctx.compacted.push(file.split('/').pop());
  return out;
};

/** A local module (a file of the item, or a name its import map gives one) as a function that returns its exports. */
const localModule = (rel, ctx, map, depth) => {
  const file = rel.replace(/^\.\//, '');
  const read = ctx.read?.(file);
  const text = read === undefined ? undefined : compactData(read, ctx, file);
  if (text === undefined || depth > 4) return undefined;
  const { code, names } = exportsOf(text);
  const inner = moduleCode(code, ctx, map, depth + 1, file);
  if (inner === undefined) return undefined;
  ctx.inlined.push(file.split('/').pop());
  return '(function () {\n' + inner.pre + inner.code + '\nreturn { ' + names.map(([to, from]) => JSON.stringify(to) + ': ' + from).join(', ') + ' };\n})()';
};

/** The body of a module with its imports resolved: { pre (scripts to put before it), code }, or undefined. */
const moduleCode = (body, ctx, map, depth = 0, base = '') => {
  let pre = '', unknown = false, n = 0;
  const code = body.replace(/^\s*import\s+([\s\S]*?)\s+from\s+["']([^"']+)["'];?[ \t]*$/gm, (m, spec, from) => {
    const url = resolveImport(from, map, base);
    const names = importNames(spec);
    if (from === 'three' || THREE_BUILD.test(url) || /three-path-tracer/.test(url)) { ctx.three3 = true; return names.map(([nm, k]) => (k === '*' || k === 'default' ? (nm === 'THREE' ? '' : 'var ' + nm + ' = THREE;') : 'var ' + nm + ' = THREE.' + k + ';')).join(' '); }
    const addon = THREE_ADDON.exec(url);
    if (addon) {
      ctx.three3 = true;
      pre += addonScript(ctx, addon[1]);
      // The classic utils files are one object (THREE.BufferGeometryUtils.mergeVertices); the rest put classes on THREE.
      const base = addon[1].split('/').pop(), ns = /Utils$/.test(base) ? 'THREE.' + base : '';
      return names.map(([nm, k]) => 'var ' + nm + ' = ' + (ns ? (k === 'default' || k === '*' ? ns : ns + '.' + k) : 'THREE.' + (k === 'default' || k === '*' ? nm : k)) + ';').join(' ');
    }
    const mod = /^(?:https?:)?\/\//.test(url) ? undefined : localModule(url, ctx, map, depth);
    if (mod !== undefined) { const v = '__popostModule' + depth + '_' + n++; return 'var ' + v + ' = ' + mod + ';\n' + names.map(([nm, k]) => 'var ' + nm + ' = ' + (k === '*' ? v : v + '[' + JSON.stringify(k) + ']') + ';').join(' '); }
    unknown = true;
    ctx.missing.push('module ' + from);
    return m;
  }).replace(/^\s*import\s+["'][^"']+["'];?[ \t]*$/gm, '');
  return unknown ? undefined : { pre, code };
};

/**
 * A module script as a classic one: imports of three.js become the global THREE (r147, from ../lib/three.min.js) and
 * its addons their classic files, a local module a function that returns its exports; the body runs in a function of
 * its own (async when it awaits at its top level), at the place the module stood.
 */
const moduleScript = (body, ctx, map, base = '') => {
  const done = moduleCode(body, ctx, map, 0, base);
  if (!done) return undefined;
  const { pre, code } = done;
  const awaits = /^[ \t]*(?:const|let|var)?[^\n]*\bawait\b/m.test(code.replace(/async\s+(?:function\b[^{]*|\([^)]*\)\s*=>|[\w$]+\s*=>)\s*\{[\s\S]*?\n[ \t]*\}/g, ''));
  return pre + inlineScript('(' + (awaits ? 'async ' : '') + 'function () {\n' + code + '\n})();');
};

export const modules = (s, ctx) => {
  let map = {};
  s = s.replace(/<script\b[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>\s*/gi, (_m, json) => { try { map = { ...map, ...(JSON.parse(json).imports ?? {}) }; } catch { /* not JSON: left to the checks */ } return ''; });
  return s.replace(/<script\b([^>]*)type=["']module["']([^>]*)>([\s\S]*?)<\/script>/gi, (tag, a, b, body) => {
    const src = /\bsrc=["']([^"']+)["']/.exec(a + b)?.[1];
    const text = src ? ctx.read?.(src.replace(/^\.\//, '')) : body;
    if (text === undefined) return tag;
    const out = moduleScript(text, ctx, map, src ? src.replace(/^\.\//, '') : '');
    return out ?? tag;
  });
};

/** three.js r147 read like the release the item was written for: colours managed and lights in physical units. */
export const THREE_COMPAT = `<script>
  /* popost: three.js r147 set up as later releases are by default (sRGB output, colour management, physical lights). */
  (function () {
    if (!window.THREE || THREE.__popostCompat) return;
    THREE.__popostCompat = true;
    THREE.SRGBColorSpace = THREE.SRGBColorSpace || 'srgb';
    THREE.LinearSRGBColorSpace = THREE.LinearSRGBColorSpace || 'srgb-linear';
    THREE.NoColorSpace = THREE.NoColorSpace || '';
    if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
    var R = THREE.WebGLRenderer;
    THREE.WebGLRenderer = function (p) { R.call(this, Object.assign({ preserveDrawingBuffer: true }, p || {})); this.outputEncoding = THREE.sRGBEncoding; this.physicallyCorrectLights = true; };
    THREE.WebGLRenderer.prototype = R.prototype;
    Object.defineProperty(R.prototype, 'outputColorSpace', { configurable: true, get: function () { return this.outputEncoding === THREE.sRGBEncoding ? 'srgb' : 'srgb-linear'; }, set: function (v) { this.outputEncoding = v === 'srgb' ? THREE.sRGBEncoding : THREE.LinearEncoding; } });
    Object.defineProperty(THREE.Texture.prototype, 'colorSpace', { configurable: true, get: function () { return this.encoding === THREE.sRGBEncoding ? 'srgb' : ''; }, set: function (v) { this.encoding = v === 'srgb' ? THREE.sRGBEncoding : THREE.LinearEncoding; } });
    R.prototype.compileAsync = R.prototype.compileAsync || function (scene, camera) { this.compile(scene, camera); return Promise.resolve(); };
    /* the texture coordinates of later releases' shader chunks (vMapUv, ...), for code that onBeforeCompile adds */
    THREE.ShaderChunk.common = ['Map', 'AlphaMap', 'NormalMap', 'BumpMap', 'RoughnessMap', 'MetalnessMap', 'EmissiveMap', 'SpecularMap', 'ClearcoatMap', 'ClearcoatNormalMap', 'ClearcoatRoughnessMap', 'SheenColorMap', 'SheenRoughnessMap', 'TransmissionMap', 'ThicknessMap', 'DisplacementMap'].map(function (k) { return '#define v' + k + 'Uv vUv\\n'; }).join('') + '#define vAoMapUv vUv2\\n#define vLightMapUv vUv2\\n' + THREE.ShaderChunk.common;
    /* scene.environmentIntensity (later releases) as every material's envMapIntensity */
    var render = R.prototype.render;
    R.prototype.render = function (scene, camera) {
      if (scene && typeof scene.environmentIntensity === 'number') scene.traverse(function (o) { [].concat(o.material || []).forEach(function (m) { if ('envMapIntensity' in m) m.envMapIntensity = scene.environmentIntensity; }); });
      return render.apply(this, arguments);
    };
    /* point and spot lights fall off with the square of the distance (decay 2), as later releases default to */
    var P = THREE.PointLight, S = THREE.SpotLight;
    THREE.PointLight = function (color, intensity, distance, decay) { return new P(color, intensity, distance, decay === undefined ? 2 : decay); };
    THREE.PointLight.prototype = P.prototype;
    THREE.SpotLight = function (color, intensity, distance, angle, penumbra, decay) { return new S(color, intensity, distance, angle, penumbra, decay === undefined ? 2 : decay); };
    THREE.SpotLight.prototype = S.prototype;
  })();
</script>`;

// ---------------------------------------------------------------------------------------------------------------------
// Maps: d3 and topojson in the parts the maps use, and the map data they fetched, in the page.
// ---------------------------------------------------------------------------------------------------------------------
/** The map data the registry's maps fetch, by address: the file in tools/video/hyperframes-vendor/ and its origin. */
const ATLASES = {
  'https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-10m.json': ['us-atlas-3.0.1-states-10m.json', 'us-atlas 3.0.1 (ISC License, Copyright 2013-2019 Michael Bostock; from the US Census Bureau\'s cartographic boundary files)'],
  'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json': ['world-atlas-2.0.2-countries-110m.json', 'world-atlas 2.0.2 (ISC License, Copyright 2013-2019 Michael Bostock; from Natural Earth)'],
  'https://cdn.jsdelivr.net/npm/es-atlas@0.6.0/es/autonomous_regions.json': ['es-atlas-0.6.0-autonomous_regions.json', 'es-atlas 0.6.0 (MIT License, Copyright (c) 2016-2018 Martín González; data: Instituto Geográfico Nacional de España, CC BY 4.0)'],
};
export const D3_SCRIPT = /<script\b[^>]*\bsrc=["'][^"']*(?:\/d3@[\d.]+\/dist\/d3(?:\.min)?\.js|\/topojson-client@[\d.]+\/dist\/topojson-client(?:\.min)?\.js)["'][^>]*>\s*<\/script>\s*/gi;
export const maps = (s, ctx) => {
  const used = Object.keys(ATLASES).filter((u) => s.includes(u));
  const data = used.map((u) => JSON.stringify(u) + ': ' + JSON.stringify(JSON.parse(ctx.vendor(ATLASES[u][0])))).join(',\n');
  const lib = inlineScript(ctx.vendor('d3-maps.min.js')) + '\n' + inlineScript('window.__popostAtlas = {' + data + '};\n'
    + 'd3.json = function (u) { return Promise.resolve(window.__popostAtlas[u]); };\n'
    + 'window.__popostFetch = function (u) { var d = window.__popostAtlas[u]; return d ? Promise.resolve({ ok: true, json: function () { return Promise.resolve(d); } }) : Promise.reject(new Error("no data for " + u)); };');
  let first = true;
  const out = s.replace(D3_SCRIPT, () => (first ? ((first = false), lib + '\n') : ''));
  ctx.atlases = used.map((u) => ATLASES[u][1]);
  return inBlocks(out, 'script', (js) => (js.includes('window.__popostAtlas') ? js : js.replace(/(?<![.\w$])fetch\s*\(/g, 'window.__popostFetch(')));
};

// ---------------------------------------------------------------------------------------------------------------------
// Files of the item a script asks the HyperFrames runtime for.
// ---------------------------------------------------------------------------------------------------------------------
/** The runtime's asset address helper: a scene's files are beside it, so the plain path. */
export const ASSET_URL = /typeof\s+__hyperframes\s*!==?\s*["']undefined["']\s*&&\s*__hyperframes\.assetUrl\s*\?\s*__hyperframes\.assetUrl\(\s*([\w$]+)\s*\)\s*:\s*\1\b/g;
/** A three.js typeface (a font's outlines as JSON) the script loads: parsed from the page, at once. */
export const TYPEFACE_LOAD = /new\s+((?:THREE\.)?FontLoader)\(\)\.loadAsync\(\s*(?:[\w$.]+\(\s*)?["']([^"']+\.typeface\.json)["']\s*\)?\s*,?\s*\)/g;
export const typefaces = (s, ctx) => inBlocks(s, 'script', (js) => js.replace(TYPEFACE_LOAD, (m, loader, file) => {
  const text = ctx.read?.(file.replace(/^\.\//, ''));
  if (text === undefined) return m;
  ctx.typefaces.push(file.split('/').pop());
  return 'Promise.resolve(new ' + loader + '().parse(' + JSON.stringify(JSON.parse(text)) + '))';
}));

/** A stylesheet of web fonts a script links: an empty stylesheet (the fonts of the machine stand in). */
export const FONT_SHEET = /(["'`])https:\/\/fonts\.googleapis\.com\/css2?\?[^"'`]*\1/g;
