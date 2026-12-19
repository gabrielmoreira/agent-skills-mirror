// Maintainer tool (not part of the CLI, not shipped in the npm package): ports the blocks and components of the
// HyperFrames registry (https://github.com/heygen-com/hyperframes, Apache-2.0, Copyright 2026 HeyGen, Inc.) into
// example scenes of the popost Skill, and writes the catalogue of every example.
//
//   node skills/popost/tools/video/port-hyperframes.mjs --hyperframes <checkout> [--only name,name] [--no-browser]
//   node skills/popost/tools/video/port-hyperframes.mjs --catalogue-only        # re-read the examples, no checkout
//
// What it does for every registry item (a component's demo.html, a block's own page):
//   1. refuses what cannot run on the Skill's clock or without the network, with the reason (SKIP below);
//   2. rewrites the page into a scene: GSAP and three.js from ../lib/, its fonts as roles of the Skill's font library
//      (tools/video/port-fonts.mjs, linked from ../css/), pictures as slots with a drawn stand-in, seeded random
//      numbers, no CSS transitions, the composition scaled into any canvas, the HyperFrames variables as declared
//      parameters (with their declared defaults, and as CSS custom properties where HyperFrames gives them), root-level
//      clips laid out and clips shown and hidden from the scene's time as its runtime does;
//   3. opens it in Chrome, reads the length of its timelines and derives its sound cues from its tweens (CUE RULES),
//      unless tools/video/check-cues.ts measured that they miss the frame where the picture changes: then the cues it
//      proposed (hyperframes-cues.json) are written instead, also by --catalogue-only;
//      leaves out what tools/video/verify-examples.ts found not to draw in the renderer (hyperframes-unverified.json);
//   4. writes assets/video/examples/hf/<name>.html with a header that names the source, the licence and the changes.
// Then it reads every example of assets/video/examples (the Skill's own too), writes catalogue.json and
// references/video-effects.md.
//
// The general rewrites are in tools/video/hyperframes-rules.mjs (each names the change it makes; with
// hyperframes-scripts.mjs and hyperframes-page-scripts.mjs), the fixes of single
// items by hand in tools/video/hyperframes-patches.mjs, the WebGL2 translations of the WebGPU shader blocks in
// tools/video/hyperframes-shaders.json (written by tools/video/capture-hyperframes-shaders.mjs), and the libraries and
// data the port puts into pages in tools/video/hyperframes-vendor/. hyperframes-excluded.json lists what is left out
// on purpose, with the reason.
//
// A ported file is checked by the Skill's own tests (tests/video/scene-catalogue.test.ts: lint, parameters,
// determinism of a sample) and by `popost video scene check`.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { applyRules, imageVariables, SLOT_SYNC, standInCss, standInSvg } from './hyperframes-rules.mjs';
import { patchChange, patched, REPLAY } from './hyperframes-patches.mjs';
import { fontsToRoles } from './port-fonts.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const skill = path.resolve(here, '../..');
const examplesDir = path.join(skill, 'assets/video/examples');
const outDir = path.join(examplesDir, 'hf');
// The font library: a role's family and stylesheet (assets/fonts/palette.json), for the fonts of a ported page.
const fontLibrary = path.join(skill, 'assets/fonts');
const palette = JSON.parse(readFileSync(path.join(fontLibrary, 'palette.json'), 'utf8'));
const roleCss = (role) => {
  const r = palette.roles.find((x) => x.id === role);
  if (!r) throw new Error('font role ' + role + ' is not in assets/fonts/palette.json');
  return { family: r.family, css: readFileSync(path.join(fontLibrary, r.cssPath), 'utf8') };
};
const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1] ?? ''; };
const flag = (name) => process.argv.includes(name);

const MAX_BYTES = 400 * 1024;
// ---------------------------------------------------------------------------------------------------------------------
// Classes: one per entry, from the registry item's tags and name, the first rule that fits.
// ---------------------------------------------------------------------------------------------------------------------
const CLASS_RULES = [
  ['caption', /^(caption|captions|subtitle|karaoke|lower|lt)$/],
  ['3d', /^(3d|three|webgl|extrude|extruded|cuboid|turntable|tilt|perspective|orbit|orbiting)$/],
  ['cursor', /^(cursor|cursors|pointer|touch|gesture|tap|drag|marquee)$/],
  ['chart', /^(chart|charts|graph|heatmap|map|maps|count|counter|number|numbers|stat|stats|progress|geography|ticker|race|flowchart|pipeline|usage|rating)$/],
  ['particles', /^(particle|particles|confetti|snow|starfield|burst|spark|sparks|shatter|destruction|explode)$/],
  ['transition', /^(transition|transitions|wipe|whip|iris|curtain|slide|axis|through|cut|swap|morphing|dissolve|reveal)$/],
  ['logo', /^(logo|wordmark|brand|outro|intro|cta|lockup|badge|sting|titlecard)$/],
  ['audio', /^(beat|waveform|audio|oscilloscope|podcast)$/],
  ['camera', /^(camera|parallax|dolly|rack|push|pull|zoom|pan|focus|shake|rig|scroll)$/],
  ['background', /^(background|bg|gradient|noise|aurora|plasma|ambient|texture|grain|leak|godrays|vignette|shader|field|drift)$/],
  ['ui', /^(ui|mock|notification|notifications|chat|message|thread|social|post|card|cards|device|browser|menu|modal|toggle|tabs|sheet|terminal|code|app|signup|onboarding|settings|input|skeleton|feed|stepper|follow|comment|share|spotify|reddit|slack|macos|ios26|instagram|tiktok|x|yt)$/],
  ['overlay', /^(overlay|annotation|annotate|highlight|callout|hw|handwritten|marker|underline|label|hud|scan|separator|whiteboard|vox)$/],
  ['shape', /^(morph|path|svg|stroke|draw|blob|goo|gooey|loader|ring|icon|facet|outline|trace|tracing)$/],
  ['text', /^(typography|text|type|typed|title|letters|headline|kinetic|word|scramble|typewriter|typing|caret|line|stagger|streaming|decode|shimmer|blur|tracking|variable)$/],
];
// Tags that say how an item was made, not what it shows.
const NOISE = /^(motion|primitive|video|dev|port|showcase|deterministic|hyperframes|native|holdable|slots|slot|effect|effects|minimal|experiment|prop|props|images|gallery|vertical|creator|loop|loopable)$/;
const classOf = (item) => {
  const tokens = (text) => text.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t && !NOISE.test(t));
  // The name says most; the tags decide when the name does not.
  for (const hay of [tokens(item.name), tokens((item.tags ?? []).filter((t) => !/transition-primitive|transitions-dev-port|motion-primitive|video-primitive/.test(t)).join(' '))])
    for (const [name, re] of CLASS_RULES) if (hay.some((t) => re.test(t))) return name;
  return 'motion';
};

// ---------------------------------------------------------------------------------------------------------------------
// What is refused, with the reason the catalogue gives.
// ---------------------------------------------------------------------------------------------------------------------
const SKIP = [
  [/<video\b/i, 'shows footage in a <video>, which a scene cannot hold: place footage as a video item over a scene (references/video-scenes.md, "Footage inside a scene")'],
  [/<audio\b/i, 'plays sound in the page: sound belongs to the project (its cues say where)'],
  [/shaders\.iife\.js/i, 'a WebGPU shader of a third-party library with no WebGL2 translation in tools/video/hyperframes-shaders.json (run tools/video/capture-hyperframes-shaders.mjs)'],
  [/<script\b[^>]*\bsrc=["'][^"']*(?:liquid-glass\.iife|surface|shadows|glass-main|frost|caveat-pen)\.js/i, 'needs a bundled script of its own (a WebGL or path library built for this block), which is not shipped'],
  [/<script[^>]+type=["']module["']|\bimport\s*\(|^\s*import\s.+from\s/m, 'is written as JavaScript modules loaded from the network'],
  [/topojson-client@|src=["'][^"']*(?:d3-delaunay|clipper-lib)|lottie-web|lottie\.loadAnimation|lottie_light/i, 'needs a library the Skill does not supply (map data, Lottie, glTF or post-processing loaders)'],
  [/\brequestAnimationFrame\s*\(/, 'draws from requestAnimationFrame, on the real clock'],
  [/\b(?:setTimeout|setInterval)\s*\(/, 'uses timers, on the real clock'],
  [/\b(?:Date\.now|performance\.now)\s*\(|\bnew\s+Date\s*\(/, 'reads the real clock'],
  [/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b/, 'loads data from the network at run time'],
  [/data-composition-src=/, 'mounts a composition file in a way the port does not inline (a host with content, or several levels)'],
  [/<iframe\b|<object\b|<embed\b/i, 'embeds another page'],
];

// ---------------------------------------------------------------------------------------------------------------------
// The rewrite.
// ---------------------------------------------------------------------------------------------------------------------
const stripComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');

/** Lines of a script that are only a comment and name something the scene lint looks for. */
const stripFlaggedComments = (html) =>
  html.replace(/^[ \t]*(?:\/\/|\*|\/\*).*\b(?:setTimeout|setInterval|requestAnimationFrame|Date\.now|performance\.now|Math\.random|fetch|XMLHttpRequest|transition\s*:|parent\.|top\.)[^\n]*\n/gim, '');

/**
 * The defaults HyperFrames' getVariables() returns for declared variables (core/src/runtime/getVariables.ts): a page's
 * script reads them, and its markup may hold other words until it does. Only declared defaults, as HyperFrames has them.
 */
const defaultsOf = (variables = []) =>
  Object.fromEntries(variables.filter((v) => v && v.id && v.id !== 'fit' && v.default !== undefined).map((v) => [v.id, v.default]));

/** The CSS custom property HyperFrames gives a variable (core/src/tokenSlug.ts, cssVariableName). */
const cssVarName = (id) => '--' + (String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'node');

/**
 * A mounted composition's variables as HyperFrames gives them to its host (runtime/compositionLoader.ts,
 * stashInstanceVariables): its declared defaults with the host's values over them, each a CSS custom property of the
 * host: those no rule gives the host yet before the composition's scripts run, the rest after them (a script that reads
 * a colour when it starts sees the page's own). The port lists them on the host (data-popost-variables) and the shim
 * sets them at those two moments. A value that would not survive in an attribute is left out.
 */
const hostVariables = (attrs, declared, given) => {
  const css = Object.entries({ ...defaultsOf(declared), ...given })
    .filter(([, v]) => (typeof v === 'string' && v !== '' && !/[;:"'<>{}\\]/.test(v)) || typeof v === 'number' || typeof v === 'boolean')
    .map(([id, v]) => cssVarName(id) + ': ' + String(v) + ';').join(' ');
  return css ? attrs + ' data-popost-variables="' + css + '"' : attrs;
};

const paramOf = (v) => {
  const what = (v.description || v.label || v.id).replace(/\s+/g, ' ').trim();
  if (v.type === 'enum') return { name: v.id, type: 'choice', default: v.default, options: (v.options ?? []).map((o) => (typeof o === 'object' ? o.value : o)), what };
  if (v.type === 'number') return { name: v.id, type: 'number', default: v.default ?? 0, min: v.min ?? -100000, max: v.max ?? 100000, ...(v.unit ? { unit: v.unit } : {}), what };
  if (v.type === 'boolean') return { name: v.id, type: 'choice', default: String(v.default ?? false), options: ['true', 'false'], what };
  if (v.type === 'color') return { name: v.id, type: 'colour', default: v.default ?? '#ffffff', what };
  return { name: v.id, type: 'text', default: v.default ?? '', maxLength: v.maxLength ?? 200, what };
};

/**
 * A page that draws in the onUpdate of a tween that comes before later tweens of the same state object draws, on a
 * seek, with those later values still at the previous frame. Such a page gets its timelines taken to a moment next to
 * the frame's time and then to it, so what it draws follows from the time alone; so does a page that draws in the
 * onUpdate of a tween of a driver object that starts before the tweens of its state. The name of that object, or false.
 */
const settles = (s) => {
  // A tween of a driver object ({} or { v: 0 }) that draws in its onUpdate, on a timeline with tweens of the state it draws.
  if (/\.(?:to|fromTo)\(\s*\{[^{}]*\}\s*,[^;]*?\bonUpdate\s*:/.test(s) && /\.(?:to|from|fromTo|set)\(\s*[\w$]/.test(s)) return '{}';
  const re = /\.(?:to|fromTo)\(\s*([\w$]+)\s*,[^;]*?\bonUpdate\s*:/g;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const later = new RegExp('\\.(?:to|from|fromTo|set)\\(\\s*' + m[1].replace(/\$/g, '\\$') + '\\s*,', 'g');
    later.lastIndex = re.lastIndex;
    if (later.test(s)) return m[1];
  }
  return false;
};

const SHIM = (native, given = {}, starts = [], slots = false, seekEvents = false, settle = false, rootVars = false) => `<script>
  /* popost: the scene's parameters stand in for HyperFrames variables; random numbers are seeded; the composition is
     scaled into the canvas; clips are shown and hidden from the scene's time. */
  (function () {
    var block = document.getElementById('popost-params');
    var values = block ? (JSON.parse(block.textContent).values || {}) : {};
    var vars = ${JSON.stringify(given)};
    Object.keys(values).forEach(function (k) { if (k !== 'fit') vars[k] = values[k] === 'true' ? true : values[k] === 'false' ? false : values[k]; });
    window.__hyperframes = { getVariables: function () { return vars; } };
    var seed = 20240229;
    window.__popostRandom = function () { seed = (seed + 0x6d2b79f5) >>> 0; var t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // HyperFrames variables as CSS custom properties (runtime/getVariables.ts, compositionLoader.ts). A mounted
    // composition's host lists its variables (data-popost-variables, written by the port): before the composition's
    // scripts run it gets those no rule gives it yet (an inherited value counts), and after them the rest; a value given
    // by a parameter always wins.
    var cssName = function (id) { return '--' + (String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'node'); };
    var givenId = function (n) { return Object.keys(values).filter(function (id) { return id !== 'fit' && cssName(id) === n; })[0]; };
    var hostVars = function (h, early) {
      (h.getAttribute('data-popost-variables') || '').split(';').forEach(function (d) {
        var i = d.indexOf(':'), n = d.slice(0, i).trim(), k = givenId(n);
        if (i < 0 || !n) return;
        if (k !== undefined) h.style.setProperty(n, String(vars[k]));
        else if (!(h.style.getPropertyValue(n) || (early ? getComputedStyle(h).getPropertyValue(n) : '')).trim()) h.style.setProperty(n, d.slice(i + 1).trim());
      });
    };
    // Root-level clips laid out as HyperFrames lays them out (runtime/init.ts, applyCompositionSizing and applyClipLayout):
    // its root composition (one marked data-root="true", else the first element with a data-composition-id, which is the
    // page's <html> when that has one) gets its declared size, a position and overflow hidden; each child of it with a
    // data-start is placed absolute unless it is absolute or fixed already, and given its declared size, or 100% where it
    // measures 0. A composition box deeper in the page keeps the position its page gives it.
    var layout = function () {
      var hroot = document.querySelector('[data-composition-id][data-root="true"]') || document.querySelector('[data-composition-id]');
      if (!hroot) return;
      var px = function (v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? n + 'px' : null; };
      var rw = px(hroot.getAttribute('data-width')), rh = px(hroot.getAttribute('data-height'));
      if (rw) { hroot.style.width = rw; hroot.style.setProperty('--comp-width', rw); }
      if (rh) { hroot.style.height = rh; hroot.style.setProperty('--comp-height', rh); }
      if (!hroot.style.position) hroot.style.position = 'relative';
      hroot.style.overflow = 'hidden';
      Array.prototype.forEach.call(hroot.children, function (el) {
        if (/^(SCRIPT|STYLE|LINK|META)$/.test(el.tagName) || !el.hasAttribute('data-start')) return;
        var none = el.style.getPropertyValue('display') === 'none', priority = el.style.getPropertyPriority('display');
        if (none) el.style.removeProperty('display');
        var cs = getComputedStyle(el);
        if (cs.position !== 'absolute' && cs.position !== 'fixed') el.style.position = 'absolute';
        if (el.tagName !== 'AUDIO') {
          var byFile = /^(IMG|VIDEO)$/.test(el.tagName), fw = px(el.getAttribute('data-width')), fh = px(el.getAttribute('data-height'));
          if (fw) { if (!el.style.width && (cs.width === '0px' || cs.width === 'auto')) el.style.width = fw; } else if (!byFile && !el.style.width && cs.width === '0px') el.style.width = '100%';
          if (fh) { if (!el.style.height && (cs.height === '0px' || cs.height === 'auto')) el.style.height = fh; } else if (!byFile && !el.style.height && cs.height === '0px') el.style.height = '100%';
        }
        if (none) el.style.setProperty('display', 'none', priority);
      });
    };
    // HyperFrames loads a mounted composition after it has laid out the page, so its scripts see the host placed: each
    // script of a mounted composition calls this first (the port puts the call there).
    window.__popostMount = function (script) {
      var h = script && script.closest ? script.closest('[data-popost-host]') : null;
      if (!h || h.__popostMounted) return;
      h.__popostMounted = true;
      layout();
      hostVars(h, true);
    };
    window.__popostFit = function () {
      // The canvas, from the size this file declares: a scene of a later shot loads in a layer that is not displayed, where the page measures 0.
      var size = /width: (\\d+)px; height: (\\d+)px;/.exec(document.getElementById('popost-fit').textContent);
      var W = ${native[0]}, H = ${native[1]}, s = document.getElementById('popost-stage'), cw = Number(size[1]), ch = Number(size[2]);
      var k = (values.fit === 'cover' ? Math.max : Math.min)(cw / W, ch / H);
      s.style.transform = 'translate(' + (cw - W * k) / 2 + 'px,' + (ch - H * k) / 2 + 'px) scale(' + k + ')';
      // The page's own declared variables on its root element (runtime/getVariables.ts, injectCompositionCssVariables):
      // each default where no rule defines its property, a value given by a parameter always.${rootVars ? `
      var de = document.documentElement, declared = [];
      try { declared = JSON.parse(de.getAttribute('data-composition-variables') || '[]'); } catch (e) {}
      declared.forEach(function (d) {
        var n = cssName(d.id), given = Object.prototype.hasOwnProperty.call(values, d.id), v = given ? vars[d.id] : d.default;
        if (!((typeof v === 'string' && v !== '') || typeof v === 'number')) return;
        if (!given && (de.style.getPropertyValue(n) || getComputedStyle(de).getPropertyValue(n)).trim()) return;
        de.style.setProperty(n, String(v));
      });` : ''}
      Array.prototype.forEach.call(document.querySelectorAll('[data-popost-host]'), function (h) { hostVars(h, false); });
      layout();
      // Timed elements as HyperFrames has them (runtime/clipTree.ts, clipWindow.ts): every element with a data-start but the
      // root composition, from its start plus the starts of the compositions it sits in, for its data-duration (a
      // composition without one: its timeline's length); one that runs to the end of the root keeps its last frame.
      var root = s.querySelector('[data-composition-id]');
      var clips = Array.prototype.slice.call(s.querySelectorAll('[data-start]')).filter(function (c) { return (root ? c !== root : c.parentNode !== s) && !/^(SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT)$/.test(c.tagName) && isFinite(parseFloat(c.getAttribute('data-start'))); });
      var windows = clips.map(function (c) {
        var a = parseFloat(c.getAttribute('data-start')), d = parseFloat(c.getAttribute('data-duration')), id = c.getAttribute('data-composition-id');
        for (var p = c.parentElement; p && p !== s; p = p.parentElement) if (p !== root && p.hasAttribute('data-composition-id') && isFinite(parseFloat(p.getAttribute('data-start')))) a += parseFloat(p.getAttribute('data-start'));
        var tl = !(d > 0) && id && window.__timelines && window.__timelines[id];
        return [a, d > 0 ? d : tl && tl.duration ? tl.duration() : Infinity];
      });
      var rootLength = parseFloat(root && root.getAttribute('data-duration'));
      // A mounted composition that starts later in its host runs on its own time.
      ${JSON.stringify(starts)}.forEach(function (m) {
        var tl = window.__timelines && window.__timelines[m.id];
        if (tl) window.__timelines[m.id] = { pause: function () { tl.pause(); }, seek: function (t) { tl.seek(Math.max(0, t - m.start)); }, duration: function () { return tl.duration() + m.start; } };
      });
      var scene = (window.__popostScene = window.__popostScene || {}), before = scene.render;
      scene.render = function (seconds, fps) {${slots ? '\n        ' + SLOT_SYNC : ''}
        if (before) before(seconds, fps);${settle === 'replay' ? "\n        // What its timelines set depends on the frames drawn before (calls and sets that a seek back does not undo): they\n        // go back to the start and then to the time, so a frame follows from its time alone.\n        Object.keys(window.__timelines || {}).forEach(function (k) { var t = window.__timelines[k]; if (t && t.seek) { t.seek(0, false); t.seek(seconds, false); } });" : settle ? "\n        // Its drawing tween comes before later tweens of the same state: seek next to the time, then to it.\n        Object.keys(window.__timelines || {}).forEach(function (k) { var t = window.__timelines[k]; if (t && t.seek) { t.seek(seconds + (seconds > 0.001 ? -0.0001 : 0.0001), false); t.seek(seconds, false); } });" : ''}${seekEvents ? "\n        // A page that draws on the HyperFrames seek event gets it for every frame; what it waits for resolves before the frame is taken.\n        window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: seconds, waitUntil: function () {} } }));" : ''}
        for (var i = 0; i < clips.length; i++) {
          var a = windows[i][0], end = a + windows[i][1];
          clips[i].style.visibility = seconds >= a - 1e-6 && (seconds < end - 1e-6 || end >= rootLength - 1e-6) ? 'visible' : 'hidden';
        }
      };
    };
  })();
</script>`;

/** A file of the installed three.js package (r147, the Skill's optional dependency), or undefined. */
/** The WebGL2 translations of the registry's WebGPU shaders (tools/video/capture-hyperframes-shaders.mjs), read once. */
let shaderData;
const shaderOf = (name) => {
  if (shaderData === undefined) { const f = path.join(here, 'hyperframes-shaders.json'); shaderData = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; }
  const one = shaderData?.shaders?.[name];
  return one && { vert: shaderData.vert, ...one };
};

const threeFile = (rel) => [path.join(skill, 'node_modules/three', rel), path.join(skill, '../../node_modules/three', rel)].map((p) => (existsSync(p) ? readFileSync(p, 'utf8') : undefined)).find((t) => t !== undefined);

const header = (kind, name, commit, changes) => `<!--
  Adapted from HyperFrames (https://github.com/heygen-com/hyperframes), registry/${kind}/${name}, commit ${commit}.
  Copyright 2026 HeyGen, Inc. Licensed under the Apache License, Version 2.0; the licence text is in the popost
  Skill's THIRD_PARTY_NOTICES. Changed for the popost Skill (tools/video/port-hyperframes.mjs): ${changes.join('; ')}.
-->`;

/**
 * A mounted composition's ids that the page (or a mount before it) already uses, renamed with suffix: the attribute, its
 * #id selectors and references, and getElementById("id"). A colour-like id (#abc) is left alone. used grows by the result.
 */
const ID_ATTR = /(?<![\w-])id=["']([^"']+)["']/g;
const scopeIds = (html, used, suffix) => {
  const own = [...new Set([...html.matchAll(ID_ATTR)].map((m) => m[1]))];
  let out = html;
  for (const id of own.filter((x) => used.has(x) && !/^[0-9a-f]{3,8}$/i.test(x))) {
    const e = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp('((?<![\\w-])id=["\'])' + e + '(["\'])', 'g'), '$1' + id + suffix + '$2')
      .replace(new RegExp('#' + e + '(?![\\w-])', 'g'), '#' + id + suffix)
      .replace(new RegExp('(getElementById\\(\\s*["\'])' + e + '(["\']\\s*\\))', 'g'), '$1' + id + suffix + '$2');
  }
  for (const m of out.matchAll(ID_ATTR)) used.add(m[1]);
  return out;
};

/** Attributes of a tag with CSS added to its style attribute (after what it holds, so that it wins, as a style the runtime sets does). */
const withStyle = (attrs, css) => (/\bstyle=["']/.test(attrs) ? attrs.replace(/\bstyle=(["'])([^"']*)\1/, (_m, q, v) => 'style=' + q + (v.trim() ? v.trim().replace(/;?$/, '; ') : '') + css + q) : attrs + ' style="' + css + '"');

/**
 * A mounted composition sized as HyperFrames' loader sizes it (runtime/compositionLoader.ts): its root gets the size it
 * declares (data-width, data-height) or the whole host, and the host gets the size its composition declares.
 */
const sizeMount = (inner, hostAttrs) => {
  const root = /<([a-z0-9]+)\b([^>]*\bdata-composition-id=["'][^"']+["'][^>]*)>/i.exec(inner);
  if (!root) return { inner, hostAttrs };
  const dim = (k) => { const v = Number.parseFloat(new RegExp('\\bdata-' + k + '=["\']([^"\']+)["\']').exec(root[2])?.[1] ?? ''); return v > 0 ? v : undefined; };
  const w = dim('width'), h = dim('height');
  const sized = inner.slice(0, root.index) + '<' + root[1] + withStyle(root[2], 'width: ' + (w ? w + 'px' : '100%') + '; height: ' + (h ? h + 'px' : '100%') + ';') + '>' + inner.slice(root.index + root[0].length);
  const host = (w ? 'width: ' + w + 'px;' : '') + (w && h ? ' ' : '') + (h ? 'height: ' + h + 'px;' : '');
  return { inner: sized, hostAttrs: host ? withStyle(hostAttrs, host) : hostAttrs };
};

/** A registry item as a scene, or why not. */
const convert = (item, kind, html, commit, sibling) => {
  let s = stripFlaggedComments(stripComments(html));
  const changes = ['its comments removed'];
  const placeholders = [];
  // A host that mounts another composition file (data-composition-src) gets that file's <template> put inside it,
  // with the values the host gives its variables.
  const mounts = [], mounted = [];
  // HyperFrames scopes each mounted composition's CSS and script to its own box; put into one page, an id it shares with
  // the page or another mount (a root called "root" in both) would take the other's rules and lookups: it gets a suffix.
  const used = new Set([...s.matchAll(ID_ATTR)].map((m) => m[1]));
  let missing;
  s = s.replace(/<([a-z0-9]+)\b([^>]*\bdata-composition-src=["']([^"']+)["'][^>]*)>\s*<\/\1>/gi, (tag, el, attrs, src) => {
    const sub = sibling(src);
    if (!sub) { missing = src; return tag; }
    const cleaned = stripFlaggedComments(stripComments(sub));
    // A whole page (no <template>) keeps the styles of its head, which HyperFrames carries over with its body.
    const headStyles = (/<head[^>]*>([\s\S]*?)<\/head>/i.exec(cleaned)?.[1] ?? '').match(/<style\b[^>]*>[\s\S]*?<\/style>/gi) ?? [];
    const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(cleaned)?.[1];
    const inner = /<template[^>]*>([\s\S]*)<\/template>/i.exec(cleaned)?.[1] ?? (body === undefined ? undefined : headStyles.join('\n') + body);
    if (!inner) { missing = src; return tag; }
    let declared = [], given = {};
    try { declared = JSON.parse(/data-composition-variables='([^']*)'/.exec(cleaned)?.[1] ?? '[]'); } catch { declared = []; }
    try { given = JSON.parse(/data-variable-values='([^']*)'/.exec(attrs)?.[1] ?? '{}'); } catch { given = {}; }
    mounts.push({ id: /data-composition-id=["']([^"']+)["']/.exec(attrs)?.[1] ?? '', start: Number(/data-start=["']([\d.]+)["']/.exec(attrs)?.[1] ?? 0), declared, given, raw: /data-composition-variables='([^']*)'/.exec(cleaned)?.[1] });
    mounted.push(src.replace(/^\.\//, ''));
    // Its scripts run in a scope of their own, as HyperFrames wraps each composition's script: a `const tl` of the page
    // and one of the mount no longer collide.
    const box = sizeMount(inner, attrs.replace(/\sdata-composition-src=["'][^"']*["']/, ''));
    const scoped = scopeIds(box.inner, used, '--m' + mounts.length).replace(/<script\b(?![^>]*\b(?:src|type)=)([^>]*)>([\s\S]*?)<\/script>/gi, (_m, a, code) => '<script' + a + '>window.__popostMount(document.currentScript);(function () {' + code + '})();</script>');
    // The host is placed as HyperFrames places a composition's box: by the page's own rules, and absolute when it is a
    // timed child of the root composition (the scene's clip layout, SHIM).
    return '<' + el + hostVariables(box.hostAttrs, declared, given) + ' data-popost-host>' + scoped + '</' + el + '>';
  });
  if (missing) return { skip: 'mounts ' + missing + ', which has no template to put in' };
  if (mounts.length) changes.push('the composition' + (mounts.length > 1 ? 's' : '') + ' it mounts (' + mounted.join(', ') + ') put into the page, sized and scoped as HyperFrames mounts it (its box given the size its composition declares and its variables as CSS custom properties, the ids it shares with the page renamed, its scripts in a scope of their own)');
  // A page that keeps its composition inside a <template> (the mount contract of a component) shows and runs it.
  let unwrapped = 0;
  // HyperFrames draws such a page inside a page that mounts it (core/src/compiler/htmlBundler.ts, readMountedSceneShell),
  // so it goes into a root composition of the scene's size and is sized as a mount is (sizeMount).
  s = s.replace(/<template\b[^>]*>([\s\S]*?)<\/template>/gi, (t, inner) => {
    if (!/\bdata-composition-id=/.test(inner)) return t;
    unwrapped++;
    const own = (k) => /<[a-z0-9]+\b[^>]*\bdata-composition-id=[^>]*>/i.exec(inner)?.[0].match(new RegExp('\\bdata-' + k + '=["\']([\\d.]+)["\']'))?.[1];
    const W = own('width') ?? item.dimensions?.width ?? 1920, H = own('height') ?? item.dimensions?.height ?? 1080, d = own('duration');
    return '<div data-composition-id="popost-host" data-start="0"' + (d ? ' data-duration="' + d + '"' : '') + ' data-width="' + W + '" data-height="' + H + '">' + sizeMount(inner, '').inner + '</div>';
  });
  if (unwrapped) changes.push('its composition taken out of the <template> that holds it for a host and put into a root composition of its size, as HyperFrames mounts it');
  // Variables the page itself declares on its root element (not the ones a mounted composition brings there, next).
  const rootVars = /<html[^>]*data-composition-variables/i.test(s);
  // One mounted composition reads its declared variables from the page's root element.
  if (mounts.length === 1 && mounts[0].raw && !/<html[^>]*data-composition-variables/i.test(s)) s = s.replace(/<html\b/i, () => "<html data-composition-variables='" + mounts[0].raw + "'");
  // Web fonts and font files: roles of the Skill's font library, linked from the project. Before the general rewrites
  // (which would look a typeface a script loads up among the machine's fonts) and the picture stand-ins (which would take
  // a font file's url() for a picture).
  const fonts = fontsToRoles(s, roleCss);
  if (fonts.changed) {
    s = fonts.html;
    if (fonts.roles.length) changes.push('its fonts drawn by roles of the Skill\'s font library, linked from the project (../css/<role>.css)');
    if (fonts.standIns.length) placeholders.push(fonts.standIns.map((f) => f.family + ' drawn in ' + f.drawnIn.replace(/ Variable$/, '')).join(', '));
    if (fonts.unknown.length) placeholders.push(fonts.unknown.join(', ') + ' drawn in the fonts of the machine');
  }
  // The general rewrites (tools/video/hyperframes-rules.mjs): sound, footage, reserved names.
  const ctx = { placeholders, pictures: 0, read: sibling, three: threeFile, shaders: shaderOf, vendor: (rel) => readFileSync(path.join(here, 'hyperframes-vendor', rel), 'utf8'), addons: [], inlined: [], compacted: [], vendored: [], missing: [] };
  if (patchChange(item.name)) changes.push(patchChange(item.name));
  const declaredVars = [...(item.variables ?? []), ...mounts.flatMap((m) => m.declared.map((v) => ({ ...v, default: m.given[v.id] ?? v.default })))];
  const pics = imageVariables(s, declaredVars, ctx);
  s = pics.s;
  if (pics.names.length) changes.push('picture variables (' + pics.names.length + ') replaced by picture slots with a drawn stand-in');
  const ruled = applyRules(s, ctx);
  s = ruled.s;
  changes.push(...ruled.changes);
  if (ctx.missing.length) return { skip: 'needs what the Skill does not supply: ' + [...new Set(ctx.missing)].join(', ') };
  // The checks read the page without the comments of its styles (a comment that says "fetch" loads nothing) and without
  // its <link> elements, which the port removes.
  const checked = s.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, a, css, b) => a + css.replace(/\/\*[\s\S]*?\*\//g, '') + b).replace(/<link\b[^>]*>/gi, '');
  for (const [re, reason] of SKIP) if (re.test(checked)) return { skip: reason };
  if (!/<html[\s>]/i.test(s)) { s = '<!doctype html>\n<html><head><meta charset="utf-8"></head>\n<body>\n' + s + '\n</body></html>'; changes.push('wrapped into a whole page'); }
  // Libraries from the project, never from the network.
  let external = false;
  s = s.replace(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (tag, src) => {
    if (/^\.\.\/lib\/(?:gsap|three|CustomEase|MotionPathPlugin)\.min\.js$/.test(src)) return tag;
    if (/gsap(?:@[\d.]+)?\/dist\/gsap\.min\.js|gsap-[\d.]+\.min\.js/.test(src)) return '<script src="../lib/gsap.min.js"></script>';
    const plugin = /gsap(?:@[\d.]+)?\/dist\/(CustomEase|MotionPathPlugin)\.min\.js/.exec(src);
    if (plugin) return '<script src="../lib/' + plugin[1] + '.min.js"></script>';
    if (/three@0\.147\.0\/build\/three\.min\.js/.test(src)) return '<script src="../lib/three.min.js"></script>';
    external = true;
    return tag;
  });
  if (external) return { skip: 'loads a script the Skill does not supply' };
  changes.push('GSAP loaded from the project (../lib/gsap.min.js) instead of a CDN');
  // Any other link or import (none loads a font now) is removed.
  const OTHER_LINK = /<link\b(?![^>]*\bhref=["']\.\.\/css\/[a-z0-9-]+\.css["'])[^>]*>\s*/gi;
  if (OTHER_LINK.test(s) || /@import\b/i.test(s)) changes.push('its other links and imports removed');
  s = s.replace(OTHER_LINK, '').replace(/@import\s+url\([^)]*\)[^;]*;\s*/gi, '').replace(/@import\s+["'][^"']*["'][^;]*;\s*/gi, '');
  // Pictures become slots with a drawn stand-in.
  let pictures = ctx.pictures;
  s = s.replace(/<img\b([^>]*?)\bsrc=["']([^"']*)["']([^>]*)>/gi, (tag, a, src, b) => {
    if (src.startsWith('data:')) return tag;
    pictures++;
    const rest = (a + b).replace(/\bdata-slot=["'][^"']*["']/i, '');
    const styled = /\bstyle=["']/i.test(rest) ? rest.replace(/\bstyle=["']/i, (m) => m + 'background: ' + standInCss(pictures) + '; ') : rest + ' style="background: ' + standInCss(pictures) + ';"';
    return '<img' + styled + ' src="' + standInSvg(pictures) + '" data-slot="picture-' + (pictures - ctx.pictures) + '">';
  });
  let urls = 0;
  s = s.replace(/(?<![\w$.-])url\(\s*(["']?)([^)"']+)\1\s*\)/gi, (m, _q, u) => { if (u.startsWith('#') || u.startsWith('data:') || u.startsWith('../fonts/') || u.startsWith('${')) return m; urls++; return standInCss(urls); });
  if (pictures > ctx.pictures || urls) { const n = pictures - ctx.pictures; placeholders.push((n ? n + ' picture' + (n === 1 ? '' : 's') + ' as slots (picture-1 ...) with a drawn stand-in' : '') + (n && urls ? ', ' : '') + (urls ? urls + ' CSS picture' + (urls === 1 ? '' : 's') + ' as a gradient' : '')); changes.push('pictures replaced by slots and drawn stand-ins'); }
  const fileUse = /["'`](?![^"'`\n]*\.\.\/fonts\/)[^"'`\n]*\.(?:jpe?g|png|webp|avif|gif|mp4|webm|mov|mp3|wav|ogg|woff2?|ttf|otf|glb|gltf|hdr)["'`]|__hyperframes\.assetUrl/i.exec(s.replace(/\sdata-composition-variables='[^']*'/gi, ''));
  if (fileUse) return { skip: 'loads picture, footage, sound or font files from its script or its data (material the Skill does not ship): ' + fileUse[0].slice(0, 80) };
  if (/\bsrc\s*=\s*["']?\s*(?:https?:)?\/\//i.test(s) || /\bhref\s*=\s*["']?\s*(?:https?:)?\/\//i.test(s)) return { skip: 'still loads something from the network after the rewrite' };
  if (/\bMath\.random\s*\(/.test(s)) { s = s.replace(/\bMath\.random\s*\(/g, 'window.__popostRandom('); changes.push('Math.random replaced by a seeded generator'); }
  if (/\btransition\s*:/i.test(s)) { s = s.replace(/(^|[;{\s"'`])transition(?:-[a-z-]+)?\s*:[^;}"'`]*;?/gi, '$1'); changes.push('CSS transitions removed'); }
  if (/(?<![.\w$])(?:window\.)?(?:parent|top|opener)\s*\.|\bwindow\.open\s*\(|(?<![.\w$])(?:window\.|document\.)?location\s*(?:\.\s*\w+\s*)?=[^=]/.test(s)) return { skip: 'its script uses a name the scene lint reserves (parent, top, location)' };
  // The composition's own size, from the registry item or its root.
  const w = Number(/data-width=["'](\d+)["']/.exec(s)?.[1] ?? item.dimensions?.width ?? 1920), h = Number(/data-height=["'](\d+)["']/.exec(s)?.[1] ?? item.dimensions?.height ?? 1080);
  // Lengths in viewport units are of the viewport the composition was made for (its own size): inside the scene's
  // scaled stage they would follow the canvas instead.
  const VIEW_UNIT = /(^|[^\w.#-])(-?(?:\d+\.?\d*|\.\d+))(vw|vh|vmin|vmax)\b/g;
  const unitPx = { vw: w / 100, vh: h / 100, vmin: Math.min(w, h) / 100, vmax: Math.max(w, h) / 100 };
  let viewUnits = 0;
  const toPx = (css) => css.replace(VIEW_UNIT, (_m, pre, n, u) => (viewUnits++, pre + +(Number(n) * unitPx[u]).toFixed(3) + 'px'));
  s = s.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, a, css, b) => a + toPx(css) + b).replace(/(\sstyle=)(["'])([^"']*)\2/gi, (_m, a, q, css) => a + q + toPx(css) + q);
  if (viewUnits) changes.push('lengths in viewport units given in pixels of its ' + w + 'x' + h + ' viewport');
  const params = [{ name: 'fit', type: 'choice', default: 'contain', options: ['contain', 'cover'], what: 'how the ' + w + 'x' + h + ' composition is fitted into the canvas: whole with bars, or filling it and cropped' }, ...declaredVars.filter((v, i, list) => v && v.id && v.id !== 'fit' && !pics.names.includes(v.id) && list.findIndex((x) => x.id === v.id) === i).map(paramOf)];
  const given = Object.assign({}, defaultsOf(item.variables), ...mounts.map((m) => ({ ...defaultsOf(m.declared), ...m.given })), pics.given);
  const starts = mounts.filter((m) => m.id && m.start > 0).map((m) => ({ id: m.id, start: m.start }));
  // "transition:" in a sentence would read as a CSS transition to the scene lint.
  const about = (item.description || item.title || item.name).replace(/\s+/g, ' ').replace(/\btransition\s*:/gi, 'transition,').trim();
  const block = (extra) => '<script type="application/json" id="popost-params">\n' + JSON.stringify({ about, class: classOf(item), ...(item.tags?.length ? { tags: item.tags } : {}), ...(placeholders.length ? { placeholders: [...new Set(placeholders)].join('; ') } : {}), ...extra, params }, null, 1) .replace(/\n}$/, ',\n "values": {}\n}') + '\n</script>';
  const body = /<body([^>]*)>([\s\S]*)<\/body>/i.exec(s);
  if (!body) return { skip: 'has no body' };
  // The canvas is black around the composition, unless the page gives its root a background of its own: that one stays.
  const styles = [...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  const rootBackgrounds = [...styles.matchAll(/(?:^|[},;\s])(?:html|body)\b[^{}]*\{([^}]*)\}/gi)].flatMap((m) => [...m[1].matchAll(/\bbackground(?:-color)?\s*:\s*([^;]+)/gi)].map((b) => b[1].trim().toLowerCase()));
  const ownBackground = rootBackgrounds.some((b) => !/^(?:#000(?:000)?|black|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))(?:\s*!important)?$/.test(b));
  const fitCss = '<style id="popost-fit">\n  html, body { margin: 0 !important; width: 1280px; height: 720px; overflow: hidden !important;' + (ownBackground ? ' }\n  :where(html, body) { background: #000000; }' : ' background: #000000; }') + '\n  #popost-stage { position: absolute; left: 0; top: 0; width: ' + w + 'px; height: ' + h + 'px; transform-origin: 0 0; overflow: hidden; }\n' + '</style>';
  const page = (extra) => s.replace(/<\/head>/i, () => fitCss + '\n' + block(extra) + '\n' + SHIM([w, h], given, starts, pics.names.length > 0, /addEventListener\(\s*["']hf-seek["']/.test(s), REPLAY.has(item.name) ? 'replay' : settles(s), rootVars) + '\n</head>')
    .replace(body[0], () => '<body' + body[1] + '>\n' + pics.slots + '<div id="popost-stage">' + body[2] + '</div>\n<script>window.__popostFit();</script>\n</body>')
    .replace(/^\s*<!doctype html>/i, () => '<!doctype html>\n' + header(kind, item.name, commit, [...changes, 'the ' + w + 'x' + h + ' composition scaled into the scene\'s canvas (parameter "fit")', 'HyperFrames variables declared as parameters', 'its root-level clips laid out as HyperFrames lays them out', 'its clips shown and hidden from the scene\'s time', 'sound cues derived from its tweens']));
  if (!/<\/head>/i.test(s) || !/^\s*<!doctype html>/i.test(s)) return { skip: 'is not a whole page with a head' };
  return { page, about, class: classOf(item), params: params.map((p) => p.name), placeholders: [...new Set(placeholders)].join('; '), tags: item.tags ?? [] };
};

// ---------------------------------------------------------------------------------------------------------------------
// CUE RULES: where a sound belongs, from the tweens of a GSAP timeline (references/video-motion.md, "Sound cues").
// Runs in the page.
// ---------------------------------------------------------------------------------------------------------------------
const READ_PAGE = () => {
  const timelines = Object.values(window.__timelines || {}).concat(window.__popostScene && window.__popostScene.timeline ? [window.__popostScene.timeline] : []);
  const cues = [];
  let seconds = 0, first = Infinity;
  const numberOf = (v) => (typeof v === 'number' ? v : typeof v === 'string' && /^-?[\d.]+/.test(v) ? parseFloat(v) : undefined);
  for (const tl of timelines) {
    if (!tl || typeof tl.duration !== 'function') continue;
    seconds = Math.max(seconds, tl.duration());
    if (typeof tl.getChildren !== 'function') continue;
    const groups = new Map();
    for (const tw of tl.getChildren(true, true, false)) {
      let at = tw.startTime(), p = tw.parent;
      while (p && p !== tl) { at = p.startTime() + at / (p.timeScale() || 1); p = p.parent; }
      if (tw.duration() > 0) first = Math.min(first, at);
      const v = tw.vars || {}, from = v.runBackwards ? v : v.startAt || {}, to = v.runBackwards ? {} : v, d = tw.duration();
      const ease = typeof v.ease === 'string' ? v.ease : '';
      const sFrom = numberOf(from.scale), sTo = numberOf(to.scale), far = Math.max(...['x', 'y'].map((k) => Math.abs((numberOf(to[k]) ?? 0) - (numberOf(from[k]) ?? 0))), ...['xPercent', 'yPercent'].map((k) => Math.abs((numberOf(to[k]) ?? 0) - (numberOf(from[k]) ?? 0)) * 4));
      const targets = typeof tw.targets === 'function' ? tw.targets().length : 1;
      let cue;
      if (sFrom !== undefined && sFrom >= 1.5 && d <= 0.35) cue = [at + d, 'impact', 0.9];
      else if (/back|elastic/.test(ease) && ((sFrom !== undefined && sFrom <= 0.6) || (sTo !== undefined && sTo > 1 && sTo <= 1.4))) cue = [at + 0.03, 'pop', 0.65];
      else if ('text' in to || 'scrambleText' in to) cue = [at, 'type', 0.3];
      else if ('drawSVG' in to || 'strokeDashoffset' in to || 'strokeDashoffset' in from) cue = [at, 'draw', 0.45];
      else if ('clipPath' in to || 'clipPath' in from || numberOf(from.scaleX) === 0 || numberOf(from.scaleY) === 0) cue = [at, 'swish', 0.45];
      else if (far >= 260 && d <= 0.9) cue = [at, 'whoosh', 0.5];
      else if (far >= 12 && far < 260 && (numberOf(from.opacity) === 0 || numberOf(from.autoAlpha) === 0) && d <= 0.9) cue = [at, 'tick', 0.3];
      if (!cue) continue;
      // The tweens of one stagger (the same moment to a few hundredths, or one call on many targets) are one group.
      const key = cue[1] + '@' + Math.round(cue[0] * 4);
      const g = groups.get(key) || { list: [], cue };
      g.list.push({ at: cue[0], n: targets });
      groups.set(key, g);
    }
    for (const g of groups.values()) {
      const times = [...new Set(g.list.map((x) => Math.round(x.at * 100) / 100))].sort((a, b) => a - b);
      // Letters that arrive a few hundredths apart are typing, not a row of hits.
      const typed = times.length >= 6 && times[times.length - 1] - times[0] < times.length * 0.06;
      for (const t of typed ? times.filter((_t, i) => i % 3 === 0) : times.slice(0, 6)) cues.push({ at: t, cue: typed ? 'type' : g.cue[1], gain: typed ? 0.3 : g.cue[2] });
    }
  }
  if (window.__popostScene && Array.isArray(window.__popostScene.cues)) for (const c of window.__popostScene.cues) cues.push({ at: c.at, cue: c.cue, gain: c.gain });
  cues.sort((a, b) => a.at - b.at || b.gain - a.gain);
  // At most one cue of a kind in a tenth of a second, sixteen in all (the loudest stay).
  const kept = cues.filter((c, i) => !cues.slice(0, i).some((x) => x.cue === c.cue && Math.abs(x.at - c.at) < 0.1));
  const loudest = [...kept].sort((a, b) => b.gain - a.gain).slice(0, 16);
  if (!isFinite(first)) first = 0;
  return { first: Math.round(first * 100) / 100, seconds: Math.round(seconds * 100) / 100, timelines: timelines.length, cues: kept.filter((c) => loudest.includes(c)).map((c) => ({ at: Math.round(c.at * 1000) / 1000, cue: c.cue, gain: c.gain })) };
};

/**
 * An entry whose tweens gave no cue gets one from what it is, at the start of its first tween: the kind of sound its
 * name and class call for. A ground that only keeps moving (a background) gets none.
 */
const NAME_CUES = [
  [/glitch|rgb|aberration|matrix|decode|scramble/, 'glitch', 0.6], [/type|typing|typed|terminal|code|streaming|notes|prompt/, 'type', 0.35], [/slam|impact|shutter|stomp|explode|shatter/, 'impact', 0.85],
  [/confetti|burst|pop|badge|spring|bubble|emoji|notification|toast/, 'pop', 0.65], [/draw|ink|stroke|underline|circle|scribble|write|marker|trace|hw-|whiteboard/, 'draw', 0.45],
  [/click|tap|press|toggle|cursor|select|menu/, 'click', 0.5], [/count|number|chart|ticker|slot|wheel|flap|progress|rating/, 'tick', 0.35], [/shimmer|gloss|light|sweep|glow|flare|sheen|sparkle/, 'shimmer', 0.45],
  [/wipe|slide|transition|swipe|whip|curtain|push|pan|zoom|carousel|flip|reveal|through|swap|morph|shuffle|throw/, 'whoosh', 0.5],
];
const fallbackCues = (name, kind, first) => {
  if (kind === 'background') return [];
  const hit = NAME_CUES.find(([re]) => re.test(name)) ?? (kind === 'transition' || kind === 'camera' ? [null, 'whoosh', 0.5] : kind === 'text' || kind === 'caption' ? [null, 'tick', 0.3] : [null, 'swish', 0.4]);
  return [{ at: first, cue: hit[1], gain: hit[2] }];
};

const chromePath = () => [process.env.POPOST_CHROME, process.env.PLAYWRIGHT_CHROMIUM, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));

const openBrowser = async () => {
  const exe = chromePath();
  if (!exe || flag('--no-browser')) return undefined;
  const { chromium } = await import('playwright-core');
  return chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
};

/** Opens a scene file of a scratch project and reads its length and its cues; errors: what its scripts threw. */
const readPage = async (browser, file) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e).split('\n')[0]));
  // The font roles a scene links are not installed in the scratch project: they change no timeline and no cue.
  page.on('requestfailed', (r) => { if (!/\/(?:css\/[a-z0-9-]+\.css|fonts\/[a-z0-9-]+\/[^/]+)$/.test(r.url())) errors.push('did not load: ' + r.url().split('/').pop()); });
  try {
    await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 20000 });
    const read = await page.evaluate(READ_PAGE);
    return { ...read, errors };
  } catch (e) {
    return { seconds: 0, timelines: 0, cues: [], errors: [...errors, String(e.message || e).split('\n')[0]] };
  } finally { await page.close(); }
};

// ---------------------------------------------------------------------------------------------------------------------
// The catalogue and its page.
// ---------------------------------------------------------------------------------------------------------------------
const CLASS_TITLES = {
  card: 'Content on the voice', text: 'Text and kinetic type', caption: 'Captions and lower thirds', transition: 'Transitions', particles: 'Particles and VFX', '3d': '3D', background: 'Backgrounds and light',
  chart: 'Charts, numbers and maps', ui: 'UI mock-ups', logo: 'Logos, intros and closings', overlay: 'Overlays and annotations', audio: 'Audio-reactive', camera: 'Camera moves', shape: 'Shapes, paths and morphs',
  cursor: 'Cursors and touches', motion: 'Motion primitives',
};

const cueText = (cues) => (cues.length ? [...new Set(cues.map((c) => c.cue))].map((name) => name + ' ' + cues.filter((c) => c.cue === name).map((c) => c.at).slice(0, 4).join(', ') + (cues.filter((c) => c.cue === name).length > 4 ? ', ...' : '')).join('; ') : 'none');

const effectsPage = (catalogue, source) => {
  const L = ['# Effects catalogue', '',
    'GENERATED by `tools/video/port-hyperframes.mjs` from `assets/video/examples/catalogue.json`. Do not edit by hand.', '',
    'Every example scene of the Skill: ' + catalogue.entries.length + ' scenes, each seekable by time (a paused GSAP timeline handed to the engine, or `render(seconds)`), with declared parameters and declared sound cues. Find one, look at it, write it into the project:', '',
    '```bash', 'popost video scene example --search "bounce ball"            # entries that have every word, the best first; --class text narrows', 'popost video scene example <name> --sheet look/<name>.jpg   # a sheet of its frames, each with its time; no project needed',
    'popost video scene example <name> --set fit=cover --size 1080x1920 --out project/scenes/shot-03.html', 'popost video scene library project --name gsap             # the libraries the entry names: gsap (and its plugins), motion, three',
    'popost video scene font project --roles latin-inter         # the fonts it names ("fonts:" in its Libraries cell)',
    'popost video scene check project && popost video scene cues project', '```', '',
    '- **Libraries**: `gsap` entries hand a paused GSAP timeline to the engine (`gsap-custom-ease` and `gsap-motion-path` add a GSAP plugin, loaded after it); `motion` entries draw with the Skill\'s motion helper; `three` entries draw lit 3D. Put each into the project once with `scene library`.',
    '- **Parameters**: `--set name=value`, checked against the entry\'s declaration (`popost video scene example <name>` prints them). `fit` (contain, cover) places a ported 1920x1080 composition into any canvas.',
    '- **Cues**: seconds from the start of the scene, by kind (`video-motion.md`, "Sound cues"). A ported entry\'s cues are derived from its tweens by rule; check them against its sheet.',
    '- **Fonts**: an entry draws in roles of the Skill\'s font library, linked from the project; install them once with `scene font` (`scene example` prints the command). Where the library lacks the original\'s family, the closest role it has stands in, named under the entry.',
    '- **Stand-ins**: where the original loaded pictures, the entry has slots (`picture-1` ...) with a drawn stand-in. Give the slots your pictures in the fill (`"slots": {"picture-1": "../assets/a.webp"}`).',
    '- A ported entry is a starting point with the original\'s motion, not a finished shot: replace its sample text and colours with the reference\'s, and hold its sheet against the reference\'s frames.', ''];
  if (source) L.push('Ported entries come from the registry of [HyperFrames](https://github.com/heygen-com/hyperframes) at commit `' + source.commit + '` (Copyright 2026 HeyGen, Inc., Apache-2.0): ' + source.found + ' blocks, components and examples found, ' + source.ported + ' ported, ' + source.skipped + ' not ported (listed at the end with the reason). Each ported file names its source and the changes made.', '');
  const classes = [...new Set(catalogue.entries.map((e) => e.class))].sort((a, b) => Object.keys(CLASS_TITLES).indexOf(a) - Object.keys(CLASS_TITLES).indexOf(b));
  L.push('| Class | Entries |', '|---|---|', ...classes.map((c) => '| [' + (CLASS_TITLES[c] ?? c) + '](#' + (CLASS_TITLES[c] ?? c).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + ') (`' + c + '`) | ' + catalogue.entries.filter((e) => e.class === c).length + ' |'), '');
  for (const c of classes) {
    L.push('## ' + (CLASS_TITLES[c] ?? c), '', '| Name | What it shows | Seconds | Libraries | Parameters | Cues (seconds) |', '|---|---|---|---|---|---|');
    for (const e of catalogue.entries.filter((x) => x.class === c)) {
      const cell = (t) => String(t).replace(/\|/g, '/').replace(/\s+/g, ' ');
      L.push('| `' + e.name + '` | ' + cell(e.about.length > 180 ? e.about.slice(0, 177) + '...' : e.about) + (e.placeholders ? ' *Stand-ins: ' + cell(e.placeholders) + '.*' : '') + ' | ' + e.seconds + ' | ' + ([...e.libraries, ...(e.fonts?.length ? ['fonts: ' + e.fonts.join(', ')] : [])].join(', ') || '-') + ' | ' + (e.params.slice(0, 8).join(', ') + (e.params.length > 8 ? ', +' + (e.params.length - 8) : '') || '-') + ' | ' + cell(cueText(e.cues)) + ' |');
    }
    L.push('');
  }
  if (catalogue.skipped?.length) {
    L.push('## Not ported', '', 'Registry items that are not in the catalogue, with the reason. Their motion can still be re-made from the motion rulebook (`video-motion.md`).', '', '| Name | Class | Why not |', '|---|---|---|');
    for (const s of catalogue.skipped) L.push('| `' + s.name + '` | ' + s.class + ' | ' + s.reason.replace(/\|/g, '/') + ' |');
    L.push('');
  }
  return L.join('\n');
};

/** The font roles a scene links from the project (../css/<role>.css). */
const fontsOf = (html) => [...new Set([...html.matchAll(/<link\b[^>]*\bhref=["']\.\.\/css\/([a-z0-9-]+)\.css["']/gi)].map((m) => m[1]))];
const librariesOf = (html) => [...new Set([...html.matchAll(/<script\b[^>]*\bsrc=["']\.\.\/lib\/([^"']+)["']/gi)].map((m) => ({ 'gsap.min.js': 'gsap', 'CustomEase.min.js': 'gsap-custom-ease', 'MotionPathPlugin.min.js': 'gsap-motion-path', 'popost-motion.js': 'motion', 'three.min.js': 'three', 'popost-screen.js': 'screen' })[m[1]]).filter(Boolean))];

const scratchProject = async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'popost-port-'));
  await mkdir(path.join(dir, 'scenes'), { recursive: true });
  await mkdir(path.join(dir, 'lib'), { recursive: true });
  const modules = [path.join(skill, 'node_modules'), path.join(skill, '../../node_modules')];
  const find = (rel) => modules.map((m) => path.join(m, rel)).find((p) => existsSync(p));
  const gsap = find('gsap/dist/gsap.min.js'), three = find('three/build/three.min.js');
  if (gsap) await copyFile(gsap, path.join(dir, 'lib/gsap.min.js'));
  for (const plugin of ['CustomEase', 'MotionPathPlugin']) { const f = find('gsap/dist/' + plugin + '.min.js'); if (f) await copyFile(f, path.join(dir, 'lib/' + plugin + '.min.js')); }
  if (three) await copyFile(three, path.join(dir, 'lib/three.min.js'));
  await copyFile(path.join(skill, 'assets/video/motion.js'), path.join(dir, 'lib/popost-motion.js'));
  return dir;
};

const main = async () => {
  const checkout = arg('--hyperframes');
  const only = arg('--only')?.split(',');
  const browser = await openBrowser();
  const scratch = await scratchProject();
  const previous = existsSync(path.join(examplesDir, 'catalogue.json')) ? JSON.parse(await readFile(path.join(examplesDir, 'catalogue.json'), 'utf8')) : { entries: [], skipped: [] };
  const ported = [], skipped = [];
  // What tools/video/verify-examples.ts found not to draw as the scene of a later shot, with the reason: left out.
  const unverifiedFile = path.join(here, 'hyperframes-unverified.json');
  const unverified = existsSync(unverifiedFile) ? JSON.parse(await readFile(unverifiedFile, 'utf8')) : {};
  // What is left out on purpose, with the reason (tools/video/hyperframes-excluded.json).
  const excludedFile = path.join(here, 'hyperframes-excluded.json');
  const excluded = existsSync(excludedFile) ? JSON.parse(await readFile(excludedFile, 'utf8')) : {};
  // Cues measured against the picture by tools/video/check-cues.ts --propose, by catalogue name: for the entries whose
  // derived cues missed the frame where the picture changes, they replace the derived ones.
  const cueFile = path.join(here, 'hyperframes-cues.json');
  const measuredCues = existsSync(cueFile) ? JSON.parse(await readFile(cueFile, 'utf8')) : {};
  const REASONS = [
    [/^the same picture only when it loads shown/, 'draws another picture when it is the scene of a later shot than when it is the first: it depends on being shown while it loads'],
    [/^the same picture/, 'draws nothing that moves when it is the scene of a later shot'],
    [/^not the same picture when its page loads again/, 'a frame is not the same picture each time its page loads: it draws from a random number it does not seed, or from the clock'],
    [/^not the same picture/, 'a frame is not the same picture when it is drawn again after other frames: it does not follow from its time alone'],
    [/^error: /, 'its script fails when it is the scene of a later shot'], [/^lint: /, 'the scene lint refuses it after the rewrite'], [/^batch: /, 'its page fails in the renderer'],
  ];
  let source = previous.source;
  if (checkout && !flag('--catalogue-only')) {
    const commit = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD']).toString().trim();
    await mkdir(outDir, { recursive: true });
    let found = 0;
    for (const kind of ['components', 'blocks', 'examples']) {
      const dir = path.join(checkout, 'registry', kind);
      for (const name of (await readdir(dir)).sort()) {
        const itemFile = path.join(dir, name, 'registry-item.json');
        if (!existsSync(itemFile)) continue;
        found++;
        if (only && !only.includes(name)) continue;
        const item = JSON.parse(await readFile(itemFile, 'utf8'));
        const file = [path.join(dir, name, 'demo.html'), path.join(dir, name, name + '.html'), path.join(dir, name, 'index.html')].find((p) => existsSync(p));
        const skip = (reason) => skipped.push({ name, source: 'hyperframes:' + kind + '/' + name, class: classOf(item), reason });
        if (!file) { skip('has no page of its own to port'); continue; }
        if (excluded[name]) { skip(String(excluded[name])); await rm(path.join(outDir, name + '.html'), { force: true }); continue; }
        if (unverified[name]) { const why = String(unverified[name]); skip((REASONS.find(([re]) => re.test(why))?.[1] ?? why) + (/^(error|lint|batch): /.test(why) ? ' (' + why.replace(/^(error|lint|batch): /, '').slice(0, 100) + ')' : '')); await rm(path.join(outDir, name + '.html'), { force: true }); continue; }
        const raw = (rel) => { const f = path.join(dir, name, rel); return f.startsWith(path.join(dir, name)) && existsSync(f) ? readFileSync(f, 'utf8') : undefined; };
        const registryFile = (rel) => { const f = path.join(checkout, 'registry', rel); return f.startsWith(path.join(checkout, 'registry')) && existsSync(f) ? readFileSync(f, 'utf8') : undefined; };
        const html = patched(name, '', await readFile(file, 'utf8'), raw, registryFile);
        const made = convert(item, kind, html, commit, (rel) => { const f = path.join(dir, name, rel); return f.startsWith(path.join(dir, name)) && existsSync(f) ? patched(name, rel.replace(/^\.\//, ''), readFileSync(f, 'utf8')) : undefined; });
        if (made.skip) { skip(made.skip); continue; }
        let read = { seconds: Number(item.duration) || 0, cues: [], errors: [], timelines: 1 };
        if (browser) {
          const scene = path.join(scratch, 'scenes', name + '.html');
          await writeFile(scene, made.page({ seconds: 0 }));
          read = await readPage(browser, scene);
          if (read.errors.length) { skip('its script fails as a scene: ' + read.errors[0].slice(0, 140)); continue; }
          // A page with no timeline may still draw from the time: its own render(), or the HyperFrames seek event the shim forwards.
          if (!read.timelines && !/__popostScene/.test(html) && !/addEventListener\(\s*["']hf-seek["']/.test(made.page({ seconds: 0 }))) { skip('hands no timeline over (it is driven by the HyperFrames runtime alone)'); continue; }
        }
        const seconds = read.seconds || Number(item.duration) || Number(/data-duration=["']([\d.]+)["']/.exec(html)?.[1]) || 3;
        const cues = (measuredCues[name] ?? measuredCues['hf-' + name])?.cues ?? (read.cues.length ? read.cues : fallbackCues(name, made.class, read.first ?? 0));
        const out = made.page({ seconds }).replace('</head>', () => '<script type="application/json" id="popost-cues">' + JSON.stringify(cues) + '</script>\n</head>');
        if (Buffer.byteLength(out) > MAX_BYTES) { skip('is ' + Math.round(Buffer.byteLength(out) / 1024) + ' KB as one page (inlined data or pictures); the limit for an example is ' + MAX_BYTES / 1024 + ' KB'); continue; }
        await writeFile(path.join(outDir, name + '.html'), out);
        ported.push(name);
        process.stderr.write('.');
      }
    }
    process.stderr.write('\n');
    source = { project: 'HyperFrames', url: 'https://github.com/heygen-com/hyperframes', commit, licence: 'Apache-2.0', copyright: 'Copyright 2026 HeyGen, Inc.', found, ported: 0, skipped: 0 };
  }
  // Every example of the Skill, the ported and its own.
  const entries = [];
  const files = [...(await readdir(examplesDir)).filter((f) => f.endsWith('.html')).map((f) => f), ...(existsSync(outDir) ? (await readdir(outDir)).filter((f) => f.endsWith('.html')).map((f) => 'hf/' + f) : [])].sort();
  for (const rel of files) {
    const html = await readFile(path.join(examplesDir, rel), 'utf8');
    const block = /<script type="application\/json" id="popost-params">([\s\S]*?)<\/script>/.exec(html)?.[1];
    if (!block) continue;
    const params = JSON.parse(block);
    // A ported entry that has the name of one of the Skill's own examples is listed as hf-<name>.
    const hf = rel.startsWith('hf/'), base = path.basename(rel, '.html'), name = hf && files.includes(base + '.html') ? 'hf-' + base : base;
    let cues = JSON.parse(/<script type="application\/json" id="popost-cues">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '[]');
    let seconds = params.seconds;
    if (hf && measuredCues[name] && JSON.stringify(measuredCues[name].cues) !== JSON.stringify(cues)) {
      cues = measuredCues[name].cues;
      await writeFile(path.join(examplesDir, rel), html.replace(/(<script type="application\/json" id="popost-cues">)[\s\S]*?(<\/script>)/, (_m, open, close) => open + JSON.stringify(cues) + close));
    }
    if (!hf && browser) {
      const scene = path.join(scratch, 'scenes', name + '.html');
      await writeFile(scene, html);
      const read = await readPage(browser, scene);
      if (read.errors.length) throw new Error(rel + ': ' + read.errors.join(' | '));
      cues = read.cues.length ? read.cues : cues;
      seconds = seconds || read.seconds || undefined;
    }
    const origin = /registry\/(components|blocks|examples)\/([\w-]+), commit/.exec(html);
    const stand = /Stand-ins: ([^\n]*)\n/.exec(html)?.[1];
    const old = previous.entries.find((e) => e.name === name);
    entries.push({
      name, file: 'assets/video/examples/' + rel, class: params.class ?? old?.class ?? 'transition', about: params.about ?? '', seconds: seconds || old?.seconds || (Number(params.params?.find((p) => p.name === 'delay')?.default ?? 0) + Number(params.params?.find((p) => p.name === 'duration')?.default ?? 1) + 0.5),
      libraries: librariesOf(html), ...(fontsOf(html).length ? { fonts: fontsOf(html) } : {}), params: (params.params ?? []).map((p) => p.name), cues: cues.length || measuredCues[name] ? cues : old?.cues ?? [],
      ...(origin ? { source: 'hyperframes:' + origin[1] + '/' + origin[2] } : {}), ...(params.placeholders ? { placeholders: params.placeholders } : stand ? { placeholders: stand } : {}), ...(params.tags ? { tags: params.tags } : {}),
    });
  }
  // --only ports a few items: the other items keep the reasons the last whole run gave, in the order a whole run lists them.
  const KINDS = ['components', 'blocks', 'examples'];
  const order = (x) => [KINDS.indexOf(x.source.replace(/^hyperframes:/, '').split('/')[0]), x.name];
  const bySource = (a, b) => order(a)[0] - order(b)[0] || (order(a)[1] < order(b)[1] ? -1 : order(a)[1] > order(b)[1] ? 1 : 0);
  const rerun = only ? [...(previous.skipped ?? []).filter((x) => !only.includes(x.name)), ...skipped].sort(bySource) : skipped;
  const keptSkips = checkout && !flag('--catalogue-only') ? rerun : previous.skipped ?? [];
  if (source) { source.ported = entries.filter((e) => e.source).length; source.skipped = keptSkips.length; }
  const catalogue = { version: 1, ...(source ? { source } : {}), entries, skipped: keptSkips };
  await writeFile(path.join(examplesDir, 'catalogue.json'), JSON.stringify(catalogue, null, 1) + '\n');
  await writeFile(path.join(skill, 'references/video-effects.md'), effectsPage(catalogue, source) + '\n');
  if (browser) await browser.close();
  await rm(scratch, { recursive: true, force: true });
  const by = {};
  for (const s of keptSkips) by[s.reason.slice(0, 60)] = (by[s.reason.slice(0, 60)] ?? 0) + 1;
  console.log(JSON.stringify({ entries: entries.length, ported: entries.filter((e) => e.source).length, own: entries.filter((e) => !e.source).length, skipped: keptSkips.length, skippedBy: by }, null, 1));
};

await main();
