// Maintainer tool (not part of the CLI, not shipped in the npm package): the rewrites of tools/video/port-hyperframes.mjs
// that take a page of the HyperFrames registry (https://github.com/heygen-com/hyperframes, Apache-2.0, Copyright 2026
// HeyGen, Inc.) off its own runtime, its files and the network and onto the scene's clock. Each rule names the change
// it makes; the port writes that into the header of every file the rule changed.
//
//   - stand-ins: what the original loaded (pictures, footage, picture variables) becomes a slot with a drawn stand-in;
//   - sound: an <audio> element is removed (sound belongs to the project; the scene's cues say where);
//   - footage: a <video> element becomes a picture slot whose stand-in drifts with the scene's time;
//   - shaders: a WebGPU shader of the "shaders" library is drawn from its WebGL2 translation (hyperframes-shaders.json);
//   - scripts: the item's own scripts and modules go into the page, three.js modules become the project's three.js
//     (r147) with its classic addons (and the addons they need), libraries from a CDN come from hyperframes-vendor/;
//   - files the script asks the runtime for: the plain path, a three.js typeface parsed from the page, an empty web
//     font stylesheet, the map data the maps fetched;
//   - the names the scene lint reserves (parent, top, location) are kept out of CSS selectors and comments, and so are
//     comments that name what it looks for (a timer, the network, a transition);
//   - HTML drawn into a canvas (drawElementImage) from a picture of the element, where the browser has no such API;
//   - the liquid-glass library's WebGPU renderer written again on WebGL2;
//   - scripts of one page that declare the same name get blocks of their own; deferred calls run when the page loads;
//     window.__timelines is made before the scripts that use it; a library's own random numbers (a random stagger)
//     come from the seeded generator; text a tween sets when it starts follows its
//     progress; a typeface loaded from the network is looked up on the machine; the root composition gets the size the
//     HyperFrames runtime gives it.
//
// The scripts these rules put into a page are in hyperframes-page-scripts.mjs; the handling of the item's own scripts,
// modules, three.js, vendored libraries and maps is in hyperframes-scripts.mjs.

import { ASSET_URL, D3_SCRIPT, FONT_SHEET, inBlocks, maps, modules, scriptFiles, THREE_COMPAT, TYPEFACE_LOAD, typefaces } from './hyperframes-scripts.mjs';
import { FONT_FACE_LOAD, HOLD_PICTURES, HTML_IN_CANVAS, LATER, LIQUID_GLASS_GL, SHADER_RUNNER } from './hyperframes-page-scripts.mjs';

/**
 * Stand-ins for pictures, one per slot and each its own picture (two colours, stripes, a ring and a letter), so that a
 * transition from one picture to the next shows, and a shader that reads a picture's pixels gets some: a CSS background
 * behind an empty image gives a shader nothing, and one gradient for every slot makes a transition invisible.
 */
const STAND_COLOURS = [['#3d5a80', '#98c1d9'], ['#9c4f2e', '#f2b880'], ['#2f6b4f', '#a8d8b9'], ['#5b3f86', '#c9b6e4'], ['#8a2f4f', '#f0a6bf'], ['#6b6224', '#e6dc8c']];
const colours = (k) => STAND_COLOURS[(k - 1) % STAND_COLOURS.length];
/** The CSS stand-in of picture k (1, 2, ...): stripes of its two colours, one value with no top-level comma. */
export const standInCss = (k) => 'repeating-linear-gradient(45deg, ' + colours(k)[0] + ' 0 40px, ' + colours(k)[1] + ' 40px 80px)';
/**
 * The picture stand-in of slot k as an SVG data address (parentheses escaped: the url() rewrite of the port must not
 * see it). size: its own width and height (1280x720 unless the original's picture had another shape).
 */
export const standInSvg = (k, size = [1280, 720]) => {
  const [a, b] = colours(k), letter = String.fromCharCode(65 + ((k - 1) % 26));
  const [w, h] = size, cx = w / 2, cy = h / 2, r = Math.round(Math.min(w, h) * 7 / 24), fs = Math.round(Math.min(w, h) / 3);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid slice">'
    + '<defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'
    + '<pattern id="s" width="96" height="96" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="48" height="96" fill="#fff" fill-opacity=".14"/></pattern></defs>'
    + '<rect width="' + w + '" height="' + h + '" fill="url(#g)"/><rect width="' + w + '" height="' + h + '" fill="url(#s)"/>'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="' + Math.round(r * 2 / 15) + '"/>'
    + '<text x="' + cx + '" y="' + (cy + Math.round(fs / 3)) + '" font-family="Arial, Helvetica, sans-serif" font-size="' + fs + '" font-weight="700" text-anchor="middle" fill="#fff" fill-opacity=".9">' + letter + '</text></svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/\(/g, '%28').replace(/\)/g, '%29');
};

// ---------------------------------------------------------------------------------------------------------------------
// Sound and footage.
// ---------------------------------------------------------------------------------------------------------------------
const AUDIO = /<audio\b[^>]*?(?:\/>|>[\s\S]*?<\/audio>)\s*/gi;
const VIDEO = /<video\b([^>]*)>([\s\S]*?)<\/video>/gi;

/** The keyframes of a footage stand-in: a slow push in, set from the scene's time like every CSS animation of a scene. */
const DRIFT = '\n@keyframes popost-footage-drift { from { scale: 1; } to { scale: 1.12; } }\n';

/** A <video> as an <img> slot: its id, class, style and data attributes stay; its media attributes go. */
const footageSlot = (attrs, k, slot) => {
  const seconds = Number(/\bdata-duration=["']([\d.]+)["']/.exec(attrs)?.[1]) || 10;
  const kept = attrs.replace(/\s(?:src|poster|preload|playsinline|muted|autoplay|loop|controls|crossorigin|data-has-audio|data-volume)(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, '');
  const drift = 'animation: popost-footage-drift ' + seconds + 's linear both; background: ' + standInCss(k) + '; ';
  const styled = /\bstyle=["']/i.test(kept) ? kept.replace(/\bstyle=(["'])/i, (m, q) => 'style=' + q + drift) : kept + ' style="' + drift + 'object-fit: cover;"';
  return '<img' + styled + ' src="' + standInSvg(k) + '" alt="" data-slot="' + slot + '">';
};

// ---------------------------------------------------------------------------------------------------------------------
// The names the scene lint reserves.
// ---------------------------------------------------------------------------------------------------------------------
const RESERVED = /\b(?:parent|top|opener|location)\b/;
/** What the scene lint reads as reaching outside the page (its rule, src/video/scene/lint.ts). */
export const RESERVED_USE = /(?<![.\w$])(?:window\.)?(?:parent|top|opener)\s*\.|\bwindow\.open\s*\(|(?<![.\w$])(?:window\.|document\.)?location\s*(?:\.\s*\w+\s*)?=[^=]/;
/** Inside <style>: comments that name a reserved word go; "x-top .y" (a descendant) is written "x-top :is(.y)". */
const styleReserved = (css) => css
  .replace(/\/\*[\s\S]*?\*\//g, (c) => (RESERVED.test(c) ? '' : c))
  .replace(/([-_]top)(\s+)\.([\w-]+)/g, '$1$2:is(.$3)');
/** Inside a script: comments that start a line and name a reserved word, or a <video> or <audio> element, go. */
const FLAGGED = /\b(?:parent|top|opener|location)\b|<(?:video|audio)\b/;
/**
 * Inside a script: comments that start a line and name a reserved word, or a <video> or <audio> element, go; a
 * variable of the page's own called parent or top is renamed (parentNode, topNode); GLSL's layout(location=N) gets an
 * empty comment before its "=", which GLSL ignores and the lint does not read as an assignment to location.
 */
const scriptReserved = (js) => {
  let out = js
    .replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm, (c) => (FLAGGED.test(c) ? '' : c))
    .replace(/^[ \t]*\/\/[^\n]*\n/gm, (c) => (FLAGGED.test(c) ? '' : c))
    .replace(/\blayout\s*\(\s*location\s*=/g, 'layout(location/**/=');
  for (const name of ['parent', 'top']) {
    const own = new RegExp('(?:\\b(?:var|let|const)\\s+|function\\s*[\\w$]*\\s*\\([^)]*?\\b)' + name + '\\b');
    if (own.test(out)) out = out.replace(new RegExp('(?<![.\\w$\'"-])' + name + '(?![\\w$\'"-])(?!\\s*:(?!:))', 'g'), name + 'Node');
  }
  return out;
};


// ---------------------------------------------------------------------------------------------------------------------
// Pictures a script loads: drawn stand-ins, awaited before the first frame.
// ---------------------------------------------------------------------------------------------------------------------
const PICTURE_LITERAL = /(["'`])((?:[\w.-]+\/)*[\w.-]+\.(?:jpe?g|png|webp|avif|gif|svg))\1/gi;
const pictureLiterals = (s, ctx) => {
  const seen = new Map();
  const out = inBlocks(s, 'script', (js) => js.replace(PICTURE_LITERAL, (m, q, file) => {
    if (!seen.has(file)) { ctx.pictures++; seen.set(file, standInSvg(ctx.pictures)); }
    return q + seen.get(file) + q;
  }));
  if (seen.size) ctx.placeholders.push(seen.size + ' picture' + (seen.size === 1 ? '' : 's') + ' its script loads drawn as stand-ins');
  return out.replace(/(<head\b[^>]*>)/i, (m) => m + '\n' + HOLD_PICTURES);
};

// ---------------------------------------------------------------------------------------------------------------------
// Comments that read as code to the scene lint.
// ---------------------------------------------------------------------------------------------------------------------
const LINT_WORDS = /\b(?:setTimeout|setInterval|requestAnimationFrame|Date\.now|performance\.now|Math\.random)\s*\(|\bnew\s+Date\s*\(|\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b|\btransition\s*:|<(?:video|audio|iframe|object|embed)\b/i;
/** Comments of styles, and comments that start a line of a script, that name what the scene lint looks for. */
const lintComments = (s) => inBlocks(inBlocks(s, 'style', (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => (LINT_WORDS.test(c) ? '' : c))), 'script', (js) => js
  .replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm, (c) => (LINT_WORDS.test(c) ? '' : c))
  .replace(/^[ \t]*\/\/[^\n]*\n/gm, (c) => (LINT_WORDS.test(c) ? '' : c)));

// ---------------------------------------------------------------------------------------------------------------------
// Scripts that declare the same name.
// ---------------------------------------------------------------------------------------------------------------------
/** The names a script declares with const, let or class outside every brace and parenthesis. */
const topLevelNames = (js) => {
  const names = [];
  let depth = 0;
  for (let i = 0; i < js.length; i++) {
    const c = js[i];
    if (c === '/' && js[i + 1] === '/') { i = js.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && js[i + 1] === '*') { i = js.indexOf('*/', i + 2) + 1; if (i <= 0) break; continue; }
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < js.length && js[i] !== c; i++) if (js[i] === '\\') i++;
      continue;
    }
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') depth--;
    else if (depth === 0 && /[clc]/.test(c) && !/[\w$.]/.test(js[i - 1] ?? '')) {
      const m = /^(?:const|let|class)\s+([A-Za-z_$][\w$]*)/.exec(js.slice(i, i + 80));
      if (m) names.push(m[1]);
    }
  }
  return names;
};

/**
 * Pages put together from several compositions: a classic script that declares at its top a const, let or class name
 * an earlier script of the page already declared is put inside a block of its own (two top-level "const tl" in one
 * page stop the second script).
 */
const sharedNames = (s, ctx) => {
  const seen = new Set();
  ctx.scoped = [];
  return inBlocks(s, 'script', (js) => {
    const names = topLevelNames(js), clash = names.filter((n) => seen.has(n));
    names.forEach((n) => seen.add(n));
    if (!clash.length) return js;
    ctx.scoped.push(...clash);
    return '{\n' + js + '\n}';
  });
};
const SHARED_NAMES = (s) => { const seen = new Set(); let clash = false; inBlocks(s, 'script', (js) => { for (const n of topLevelNames(js)) { if (seen.has(n)) clash = true; seen.add(n); } return js; }); return clash; };

// ---------------------------------------------------------------------------------------------------------------------
// Timers: what a page defers with setTimeout runs when the page has loaded, before the first frame.
// ---------------------------------------------------------------------------------------------------------------------
const TIMERS = /\b(?:setTimeout|setInterval|clearTimeout|clearInterval)\s*\(/;
const timers = (js) => js.replace(/\b(?:window\.)?set(?:Timeout|Interval)\s*\(/g, 'window.__popostLater(').replace(/\b(?:window\.)?clear(?:Timeout|Interval)\s*\(/g, 'window.__popostCancel(');

// ---------------------------------------------------------------------------------------------------------------------
// The root composition's size.
// ---------------------------------------------------------------------------------------------------------------------
/** The root composition's opening tag (data-root="true", else the first composition), as the runtime finds it. */
const rootTag = (s) => {
  const tags = [...s.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*\bdata-composition-id=["'][^"']+["'][^>]*)>/gi)];
  return tags.find((m) => /\bdata-root=["']true["']/.test(m[2])) ?? tags[0];
};
/** Which of width and height the page's styles or the tag's own style give the root (by its id, a class or [data-composition-id]). */
const rootSized = (s, attrs) => {
  const id = /\bid=["']([^"']+)["']/.exec(attrs)?.[1];
  const classes = /\bclass=["']([^"']+)["']/.exec(attrs)?.[1].split(/\s+/).filter(Boolean) ?? [];
  const css = [...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const mine = (sel) => sel.split(',').some((x) => (id && x.includes('#' + id)) || /\[data-composition-id/.test(x) || classes.some((c) => new RegExp('\\.' + c.replace(/[^\w-]/g, '') + '(?![\\w-])').test(x)));
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => mine(m[1])).map((m) => m[2]);
  const own = /\bstyle=["']([^"']*)["']/.exec(attrs)?.[1] ?? '';
  const has = (prop) => [...rules, own].some((b) => new RegExp('(?:^|[;\\s])(?:' + prop + '|inset)\\s*:').test(b));
  return { width: has('width'), height: has('height') };
};
/**
 * The HyperFrames runtime sizes the root composition from its data-width and data-height (an inline style); a page
 * that leaves that to it gets the size in the root's style.
 */
const rootSize = (s) => {
  const m = rootTag(s);
  if (!m) return s;
  const w = /\bdata-width=["'](\d+)["']/.exec(m[2])?.[1], h = /\bdata-height=["'](\d+)["']/.exec(m[2])?.[1];
  const sized = rootSized(s, m[2]);
  const add = (w && !sized.width ? 'width: ' + w + 'px; ' : '') + (h && !sized.height ? 'height: ' + h + 'px; ' : '');
  if (!add) return s;
  const attrs = /\bstyle=["']/.test(m[2]) ? m[2].replace(/\bstyle=(["'])/, (x, q) => 'style=' + q + add) : m[2] + ' style="' + add.trim() + '"';
  return s.slice(0, m.index) + '<' + m[1] + attrs + '>' + s.slice(m.index + m[0].length);
};

// ---------------------------------------------------------------------------------------------------------------------
// Text set when a tween starts, typefaces from the network.
// ---------------------------------------------------------------------------------------------------------------------
/** onStart: function () { el.textContent = "..."; }: text a tween sets once when it starts, which a seek back does not undo. */
const START_TEXT = /onStart\s*:\s*function\s*\(\)\s*\{\s*([\w$]+)\.textContent\s*=\s*("[^"\n]*"|'[^'\n]*')\s*;?\s*\}/g;
const startText = (s) => s.replace(START_TEXT, (m, el, v, at, all) => (/onUpdate\s*:/.test(all.slice(Math.max(0, at - 300), at + m.length + 300)) ? m
  : 'onUpdate: function () { if (' + el + '.popostText === undefined) ' + el + '.popostText = ' + el + '.textContent; ' + el + '.textContent = this.progress() > 0 ? ' + v + ' : ' + el + '.popostText; }'));

/** What makes a library draw a random number itself: GSAP's random stagger and random values, three.js's random helpers. */
const LIBRARY_RANDOM = /\bfrom\s*:\s*["']random["']|["']random\(|\bgsap\.utils\.(?:random|shuffle)\b|\bMathUtils\.(?:rand|seededRandom)/;
/** The browser's Math.random as the shim's seeded generator, for the libraries' own calls (the page's are rewritten). */
const SEEDED_MATH_RANDOM = '<script>Math.random = function () { return window.__popostRandom ? window.__popostRandom() : 0.5; };</script>';

/** new FontFace(family, "url(<network>)", ...): a typeface the script loads from the network. */
const FONT_FACE = /(new\s+FontFace\(\s*)(["'`])([^"'`]+)\2(\s*,\s*)(["'`])url\(\s*["']?(?:https?:)?\/\/[^"'`]*\5/g;

// ---------------------------------------------------------------------------------------------------------------------
// WebGPU shaders and the liquid-glass renderer.
// ---------------------------------------------------------------------------------------------------------------------
const SHADER_LIB = /<script\s+src=["'](?:\.\/)?lib\/shaders\.iife\.js["']\s*><\/script>/i;

/** The shader blocks: the library's script becomes its WebGL2 translation and a runner that draws it from the time. */
const shaders = (s, ctx) => {
  const names = [...new Set([...s.matchAll(/<canvas\b[^>]*\bdata-shader=["'](\w+)["']/gi)].map((m) => m[1]))];
  if (names.length !== 1) { ctx.missing.push('a page with ' + names.length + ' shader canvases'); return s; }
  const shader = ctx.shaders?.(names[0]);
  if (!shader) { ctx.missing.push('the WebGL2 translation of the shader ' + names[0] + ' (tools/video/capture-hyperframes-shaders.mjs)'); return s; }
  ctx.shaderName = names[0];
  const json = JSON.stringify(shader).replace(/</g, '\\u003c');
  return s.replace(/\sdata-requires-webgpu\b/gi, '').replace(SHADER_LIB, () => '<script type="application/json" id="popost-shader">' + json + '</script>\n' + SHADER_RUNNER);
};

/** The liquid-glass library's WebGPU renderer, made where it is inlined (hyperframes-page-scripts.mjs, LIQUID_GLASS_GL). */
const LIQUID_GLASS = /\(this\.renderer = new (\w+)\(\)\)([\s\S]*?LiquidGlass: WebGPU renderer initialized)/;

/**
 * The general rewrites, in order. Each: test (does the page need it, given the port's context), apply (the page, the
 * context: it collects placeholders), change (the words for the header).
 */
export const RULES = [
  {
    id: 'audio', test: (s) => /<audio\b/i.test(s),
    apply: (s) => s.replace(AUDIO, ''),
    change: 'its audio elements removed (sound belongs to the project; the scene\'s cues say where)',
  },
  {
    id: 'video', test: (s) => /<video\b/i.test(s),
    apply: (s, ctx) => {
      let k = 0;
      const out = s.replace(VIDEO, (_m, attrs) => { k++; ctx.pictures++; return footageSlot(attrs, ctx.pictures, 'footage-' + k); });
      ctx.placeholders.push(k + ' footage clip' + (k === 1 ? '' : 's') + ' as picture slots (footage-1 ...) with a drawn stand-in that drifts with the time');
      return out.replace(/<\/style>/i, () => DRIFT + '</style>');
    },
    change: 'footage (video elements) replaced by picture slots whose drawn stand-in drifts with the scene\'s time',
  },
  {
    // Before the scripts rule: the library's own script is not put into the page.
    id: 'shaders', test: (s) => SHADER_LIB.test(s),
    apply: shaders,
    change: (ctx) => 'its WebGPU shader (' + ctx.shaderName + ', written at run time by the shaders library, MIT) translated to WebGL2 (tools/video/hyperframes-shaders.json) and drawn from the scene\'s time',
  },
  {
    id: 'scripts', test: (s) => /<script\b[^>]*(?:\bsrc=|type=["'](?:module|importmap)["'])/i.test(s),
    apply: (s, ctx) => {
      const before = ctx.addons.length;
      let out = modules(scriptFiles(s, ctx), ctx);
      // Compatibility only for what was written for a later three.js (a module import): r147 and r128 pages keep its defaults.
      if (ctx.three3) out = out.replace(/(<script src="\.\.\/lib\/three\.min\.js"><\/script>)/i, (m) => m + '\n' + THREE_COMPAT);
      if (ctx.three3 && !/\.\.\/lib\/three\.min\.js/.test(out)) out = out.replace(/<\/head>/i, () => '<script src="../lib/three.min.js"></script>\n' + THREE_COMPAT + '\n</head>');
      ctx.scriptChange = [ctx.inlined.length ? 'its own scripts (' + ctx.inlined.join(', ') + ') put into the page' : '', ctx.vendored.length ? 'libraries it loaded from a CDN put into the page from tools/video/hyperframes-vendor/ (' + ctx.vendored.join(', ') + ')' : '', ctx.compacted.length ? 'its data (' + ctx.compacted.join(', ') + ') with numbers to 7 significant digits and no indentation' : '', ctx.three3 ? 'three.js modules replaced by the project\'s three.js (../lib/three.min.js, r147), set up as later releases are' : '', ctx.addons.length > before ? 'three.js addons (' + ctx.addons.join(', ') + ') put into the page from three.js r147 (MIT)' : ''].filter(Boolean).join('; ');
      return out;
    },
    change: (ctx) => ctx.scriptChange,
  },
  {
    // After the scripts rule, which puts the item's lib/liquid-glass.iife.js into the page.
    id: 'liquid-glass', test: (s) => LIQUID_GLASS.test(s),
    apply: (s) => s.replace(LIQUID_GLASS, (_m, _cls, rest) => '(this.renderer = new window.PopostGlassRenderer())' + rest).replace(/(<head\b[^>]*>)/i, (m) => m + '\n' + LIQUID_GLASS_GL),
    change: 'the WebGPU renderer of its liquid-glass library written again on WebGL2, with the same passes and shaders',
  },
  {
    id: 'asset-url', test: (s) => ASSET_URL.test(s) && !(ASSET_URL.lastIndex = 0),
    apply: (s) => s.replace(ASSET_URL, '$1'),
    change: 'the runtime\'s asset address helper reduced to the plain path (the scene\'s files are beside it)',
  },
  {
    id: 'typefaces', test: (s) => TYPEFACE_LOAD.test(s) && !(TYPEFACE_LOAD.lastIndex = 0),
    apply: (s, ctx) => { ctx.typefaces = []; return typefaces(s, ctx); },
    change: (ctx) => 'the typeface it loads (' + ctx.typefaces.join(', ') + ', a font\'s outlines as JSON) parsed from the page',
  },
  {
    id: 'root-size', test: (s) => rootSize(s) !== s,
    apply: rootSize,
    change: 'the root composition given the size of its data-width and data-height, as the HyperFrames runtime gives it',
  },
  {
    id: 'start-text', test: (s) => startText(s) !== s,
    apply: startText,
    change: 'the text a tween set when it started (onStart) set from the tween\'s progress, so that a seek back restores it',
  },
  {
    id: 'library-random', test: (s) => LIBRARY_RANDOM.test(s),
    apply: (s) => s.replace(/(<head\b[^>]*>)/i, (m) => m + '\n' + SEEDED_MATH_RANDOM),
    change: 'the browser\'s random numbers, which a library it calls draws itself (a random stagger), taken from the seeded generator',
  },
  {
    id: 'font-faces', test: (s) => FONT_FACE.test(s) && !(FONT_FACE.lastIndex = 0),
    apply: (s, ctx) => {
      ctx.placeholders.push('web fonts are replaced by the fonts of the machine');
      return s.replace(FONT_FACE, (_m, a, q, family, comma, q2) => a + q + family + q + comma + q2 + 'local(' + (q2 === "'" ? '"' : "'") + family.replace(/["'`\\]/g, '') + (q2 === "'" ? '"' : "'") + ')' + q2)
        .replace(/(<head\b[^>]*>)/i, (m) => m + '\n' + FONT_FACE_LOAD);
    },
    change: 'the typeface its script loads from the network looked up among the machine\'s fonts instead (the machine\'s fonts stand in when it lacks it)',
  },
  {
    id: 'font-sheets', test: (s) => { let hit = false; inBlocks(s, 'script', (js) => { if (FONT_SHEET.test(js)) hit = true; FONT_SHEET.lastIndex = 0; return js; }); return hit; },
    apply: (s, ctx) => { ctx.placeholders.push('web fonts are replaced by the fonts of the machine'); return inBlocks(s, 'script', (js) => js.replace(FONT_SHEET, '"data:text/css,"')); },
    change: 'the web font stylesheet its script links replaced by an empty one (the fonts of the machine stand in)',
  },
  {
    id: 'maps', test: (s) => D3_SCRIPT.test(s) && !(D3_SCRIPT.lastIndex = 0),
    apply: maps,
    change: (ctx) => 'd3 and topojson-client (ISC License) put into the page in the parts its maps use (tools/video/hyperframes-vendor/d3-maps.min.js), with the map data it fetched: ' + ctx.atlases.join('; '),
  },
  {
    // Only where the scene lint would refuse the page: a page it accepts keeps its comments.
    id: 'reserved', test: (s) => RESERVED_USE.test(s) || /<(?:video|audio)\b/i.test(s),
    apply: (s) => inBlocks(inBlocks(s, 'style', styleReserved), 'script', scriptReserved),
    change: 'comments and CSS selectors that name what the scene lint reserves (top, parent, video elements) rewritten',
  },
  {
    id: 'pictures', test: (s) => { let hit = false; inBlocks(s, 'script', (js) => { if (PICTURE_LITERAL.test(js)) hit = true; PICTURE_LITERAL.lastIndex = 0; return js; }); return hit; },
    apply: pictureLiterals,
    change: 'pictures its script loads replaced by drawn stand-ins that the first frame waits for',
  },
  {
    id: 'html-in-canvas', test: (s) => /drawElementImage|texElementImage2D|requestPaint/.test(s),
    apply: (s) => s.replace(/(<head\b[^>]*>)/i, (m) => m + '\n' + HTML_IN_CANVAS),
    change: 'HTML drawn into a canvas (the experimental drawElementImage) from a picture of the element taken when the page has loaded, where the browser has no such API',
  },
  {
    // The HyperFrames runtime makes window.__timelines before a page's scripts run; a page that only adds to it gets one.
    // A page whose first use of window.__timelines comes before any script made it.
    id: 'timelines-object', test: (s) => { const use = s.search(/window\.__timelines\s*\[[^\]\n]+\]\s*=(?!=)/), made = s.search(/window\.__timelines\s*=(?!=)/); return use >= 0 && (made < 0 || use < made); },
    apply: (s) => s.replace(/(<head\b[^>]*>)/i, (m) => m + '\n<script>window.__timelines = window.__timelines || {};</script>'),
    change: 'window.__timelines made before its scripts run, as the HyperFrames runtime does',
  },
  {
    id: 'lint-comments', test: (s) => lintComments(s) !== s,
    apply: lintComments,
    change: 'comments that name what the scene lint looks for (a timer, the network, a transition) removed',
  },
  {
    id: 'shared-names', test: SHARED_NAMES,
    apply: sharedNames,
    change: (ctx) => 'scripts that declare a name an earlier script of the page declares (' + [...new Set(ctx.scoped)].join(', ') + ') put in blocks of their own',
  },
  {
    id: 'timers', test: (s) => TIMERS.test(s),
    apply: (s) => inBlocks(s, 'script', timers).replace(/(<head\b[^>]*>)/i, (m) => m + '\n' + LATER),
    change: 'its deferred calls (setTimeout) run when the page has loaded, before the first frame',
  },
];

/** Runs every rule that applies; returns the page and the changes made. */
export const applyRules = (s, ctx) => {
  const changes = [];
  for (const r of RULES) {
    if (!r.test(s, ctx)) continue;
    const next = r.apply(s, ctx);
    if (next !== s) { s = next; const c = typeof r.change === 'function' ? r.change(ctx) : r.change; if (c) changes.push(c); }
  }
  return { s, changes };
};

// ---------------------------------------------------------------------------------------------------------------------
// Picture variables.
// ---------------------------------------------------------------------------------------------------------------------
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The HyperFrames variables of type "image" as picture slots named by the variable. The page's script gets a drawn
 * stand-in for each (every place the default file was named, in the page and its data, now names the stand-in), and a
 * hidden <img data-slot="<variable>"> holds what a project gives the slot; the shim puts that picture into every
 * picture of the page that still shows the stand-in, on every frame, so pictures the script made at load time follow.
 * A stand-in takes the shape the page gives the default file ({ file: "x.jpg", width: W, height: H }), when it does.
 * Returns the page, the values the script reads, the hidden slots and the slots' names.
 */
export const imageVariables = (s, vars, ctx) => {
  const given = {}, slots = [], names = [];
  for (const v of vars.filter((x, i) => x?.type === 'image' && vars.findIndex((y) => y?.id === x.id) === i)) {
    ctx.pictures++;
    const file = typeof v.default === 'string' ? v.default : '', base = file.split('/').pop() ?? '';
    const dims = base ? new RegExp('file:\\s*["\']' + escapeRe(base) + '["\'],\\s*width:\\s*(\\d+),\\s*height:\\s*(\\d+)').exec(s) : null;
    const stand = standInSvg(ctx.pictures, dims ? [Number(dims[1]), Number(dims[2])] : undefined);
    // A picture that names the file shows the stand-in (and follows the slot); a mention in data or a fallback of the
    // script is emptied: the script reads the variable, which always has a value.
    if (file) s = s.replace(new RegExp('(\\bsrc=["\'])' + escapeRe(file) + '(["\'])', 'gi'), '$1' + stand + '$2').split(file).join('');
    if (base && /\.\w+$/.test(base)) s = s.replace(new RegExp('(["\'])' + escapeRe(base) + '\\1', 'g'), '$1$1');
    given[v.id] = stand;
    slots.push('<img data-slot="' + v.id + '" src="' + stand + '" alt="">');
    names.push(v.id);
  }
  if (names.length) ctx.placeholders.push(names.length + ' picture variable' + (names.length === 1 ? '' : 's') + ' as picture slots (' + names.slice(0, 3).join(', ') + (names.length > 3 ? ' ...' : '') + ') with a drawn stand-in');
  return { s, given, slots: names.length ? '<div id="popost-slots" hidden>' + slots.join('') + '</div>\n' : '', names };
};

/** Shim code (inside scene.render): every picture that still shows a slot's stand-in shows what the slot holds now. */
export const SLOT_SYNC = `var held = document.querySelectorAll('#popost-slots img[data-slot]');
        for (var j = 0; j < held.length; j++) {
          var first = vars[held[j].getAttribute('data-slot')], now = held[j].getAttribute('src');
          if (!first || now === first) continue;
          var shown = document.querySelectorAll('img');
          for (var q = 0; q < shown.length; q++) if (shown[q] !== held[j] && shown[q].getAttribute('src') === first) shown[q].setAttribute('src', now);
        }`;
