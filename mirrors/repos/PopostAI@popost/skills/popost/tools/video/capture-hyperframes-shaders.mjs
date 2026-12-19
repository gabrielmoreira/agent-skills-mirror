// Maintainer tool (not part of the CLI, not shipped in the npm package): turns the WebGPU shaders of the HyperFrames
// registry (https://github.com/heygen-com/hyperframes, Apache-2.0, Copyright 2026 HeyGen, Inc.) into WebGL2 programs
// that the port (tools/video/port-hyperframes.mjs) draws from the scene's time.
//
//   node skills/popost/tools/video/capture-hyperframes-shaders.mjs --hyperframes <checkout> --naga <naga-wasm dir>
//
// The registry's shader blocks draw with the "shaders" library (shaders 4.0.0, MIT, Copyright 2026 Shader Effects Inc.;
// built on TypeGPU, MIT, Copyright 2025 Software Mansion), which writes WGSL at run time and renders it with WebGPU.
// The scene renderer has no WebGPU, so for every shader this tool:
//   1. runs the library in a Node sandbox against a recording stand-in of WebGPU (no browser, no GPU) and keeps the
//      WGSL modules, the uniform buffers the library fills, and what it writes for each frame;
//   2. turns a compute pass that fills a texture once (the volumetric "field" of the glass shapes) into a fragment
//      pass that draws the same texels into a float texture;
//   3. translates the WGSL into GLSL ES 3.00 with naga (the wgpu shader translator, MIT OR Apache-2.0; give the
//      directory of the naga-wasm npm package, which is not a dependency of the Skill);
//   4. writes each uniform that changes with time as a function of the scene's time, fitted to the library's own
//      values at many times (a line, or a sine for the drifting points of a mesh gradient), and refuses a shader
//      whose values fit neither; and notes where the library writes the canvas size, which the runner replaces
//      with the size it draws at;
// and writes tools/video/hyperframes-shaders.json, which the port reads.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };
const checkout = arg('--hyperframes'), nagaDir = arg('--naga');
const outFile = arg('--out') ?? path.join(here, 'hyperframes-shaders.json');
if (!checkout || !nagaDir) { console.error('usage: capture-hyperframes-shaders.mjs --hyperframes <checkout> --naga <naga-wasm package dir> [--out file]'); process.exit(2); }
const { parseWgsl, validate, writeGlsl } = await import(path.join(path.resolve(nagaDir), 'dist/node.js'));
const blocks = path.join(checkout, 'registry/blocks');

/** The times the library is asked to draw, in seconds: enough to tell a line from a sine. */
const TIMES = Array.from({ length: 81 }, (_v, i) => i / 20);

/** Runs the library for one shader against a recording stand-in of WebGPU; what it created, filled and drew. */
const capture = async (lib, name) => {
  const log = { modules: [], pipelines: [], writes: [], passes: [], groups: [], textures: [], buffers: [] };
  let nid = 0;
  const tag = (o) => { o.__id = ++nid; return o; };
  const any = () => new Proxy(tag({}), { get: (t, p) => (p in t ? t[p] : p === 'then' || typeof p === 'symbol' ? undefined : () => any()) });
  const features = new Set(['float32-filterable', 'rg11b10ufloat-renderable', 'shader-f16']);
  const limits = new Proxy({}, { get: (_t, p) => (p === 'maxComputeWorkgroupsPerDimension' ? 65535 : 1 << 28) });
  const texture = (d) => {
    const tx = tag({ width: d.size?.width ?? d.size?.[0], height: d.size?.height ?? d.size?.[1], depthOrArrayLayers: 1, format: d.format, usage: d.usage, label: d.label, destroy() {} });
    tx.createView = () => { const v = tag({}); log.textures.push({ view: v.__id, texture: tx.__id }); return v; };
    log.textures.push({ id: tx.__id, w: tx.width, h: tx.height, format: d.format, label: d.label });
    return tx;
  };
  const queue = {
    writeBuffer(b, off, data, doff = 0, size) {
      const el = data.BYTES_PER_ELEMENT || 1, bytes = new Uint8Array(data.buffer ?? data, data.byteOffset ?? 0, data.byteLength);
      log.writes.push({ buffer: b.__id, offset: off, bytes: bytes.slice(doff * el, size !== undefined ? (doff + size) * el : undefined) });
    },
    writeTexture() { log.foreign = 'writes a texture'; }, copyExternalImageToTexture() { log.foreign = 'reads a picture'; },
    submit() { log.passes.push('submit'); }, onSubmittedWorkDone: () => Promise.resolve(),
  };
  const recorder = (pass) => (n) => (...a) => pass.ops.push([n, ...a.map((x) => (x && typeof x === 'object' ? x.__id : x))]);
  const device = new Proxy({
    features, limits, queue, lost: new Promise(() => {}), label: '',
    createShaderModule: (d) => { const m = tag({ getCompilationInfo: async () => ({ messages: [] }) }); log.modules.push({ id: m.__id, code: d.code }); return m; },
    createBuffer: (d) => { const b = tag({ size: d.size, usage: d.usage, label: d.label, mapState: 'unmapped', getMappedRange: () => new ArrayBuffer(d.size), unmap() {}, destroy() {}, mapAsync: async () => {} }); log.buffers.push({ id: b.__id, size: d.size, label: d.label }); return b; },
    createTexture: texture, createSampler: () => tag({ sampler: true }),
    createBindGroupLayout: () => tag({}), createPipelineLayout: () => tag({}),
    createBindGroup: (d) => { const g = tag({}); log.groups.push({ id: g.__id, entries: d.entries.map((e) => ({ binding: e.binding, buffer: e.resource?.buffer?.__id, view: e.resource?.buffer ? undefined : e.resource?.__id, sampler: !!e.resource?.sampler })) }); return g; },
    createRenderPipeline: (d) => { const p = tag({ getBindGroupLayout: () => tag({}) }); log.pipelines.push({ id: p.__id, vs: d.vertex.module.__id, vse: d.vertex.entryPoint, fs: d.fragment?.module.__id, fse: d.fragment?.entryPoint, blend: d.fragment?.targets?.[0]?.blend }); return p; },
    createRenderPipelineAsync: async (d) => device.createRenderPipeline(d),
    createComputePipeline: (d) => { const p = tag({ getBindGroupLayout: () => tag({}) }); log.pipelines.push({ id: p.__id, cs: d.compute.module.__id, cse: d.compute.entryPoint }); return p; },
    createComputePipelineAsync: async (d) => device.createComputePipeline(d),
    createCommandEncoder: () => ({
      beginRenderPass: (d) => { const pass = { ops: [], color: d.colorAttachments.map((c) => c && { view: c.view?.__id, load: c.loadOp, clear: c.clearValue }) }; log.passes.push(pass); const rec = recorder(pass); return { setPipeline: rec('pipe'), setBindGroup: rec('bg'), draw: rec('draw'), setVertexBuffer: rec('vb'), setViewport: rec('vp'), setScissorRect: rec('sc'), setBlendConstant: rec('blend'), end() {} }; },
      beginComputePass: () => { const pass = { compute: true, ops: [] }; log.passes.push(pass); const rec = recorder(pass); return { setPipeline: rec('pipe'), setBindGroup: rec('bg'), dispatchWorkgroups: rec('dispatch'), end() {} }; },
      copyTextureToTexture: () => log.passes.push('copy'), copyBufferToBuffer: () => log.passes.push('copy'), clearBuffer() {}, finish: () => ({}),
    }),
    pushErrorScope() {}, popErrorScope: async () => null, destroy() {}, addEventListener() {}, removeEventListener() {},
  }, { get: (t, p) => (p in t ? t[p] : p === 'then' || typeof p === 'symbol' ? undefined : () => any()) });
  const adapter = { features, limits, info: { vendor: 'stand-in', architecture: 'stand-in' }, isFallbackAdapter: false, requestDevice: async () => device, requestAdapterInfo: async () => ({}) };
  const context = { configure() {}, unconfigure() {}, getCurrentTexture: () => texture({ size: [1920, 1080], format: 'bgra8unorm', label: 'canvas' }) };
  const canvas = { dataset: { shader: name }, width: 1920, height: 1080, clientWidth: 1920, clientHeight: 1080, style: {}, getContext: (k) => (k === 'webgpu' ? context : null), getBoundingClientRect: () => ({ width: 1920, height: 1080, left: 0, top: 0 }), addEventListener() {}, removeEventListener() {}, isConnected: true };
  const listeners = {};
  // Only host objects come from here: the sandbox has its own Object, Array and the rest (the library tests instanceof).
  const win = {
    navigator: { gpu: { requestAdapter: async () => adapter, getPreferredCanvasFormat: () => 'bgra8unorm', wgslLanguageFeatures: new Set() }, userAgent: 'node' },
    document: { querySelector: () => canvas, createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {}, visibilityState: 'visible', hidden: false },
    addEventListener: (t, f) => { listeners[t] = f; }, removeEventListener() {}, dispatchEvent() {},
    devicePixelRatio: 1, innerWidth: 1920, innerHeight: 1080, console: { log() {}, info() {}, debug() {}, warn() {}, error: (...a) => { log.error ??= a.map(String).join(' '); } },
    AbortController, EventTarget, TextEncoder, TextDecoder, URL, queueMicrotask, structuredClone, setTimeout, clearTimeout,
    Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d?.detail; } },
    performance: { now: () => 0 }, requestAnimationFrame: (f) => setTimeout(() => f(0), 1), cancelAnimationFrame() {},
    ResizeObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} disconnect() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }),
    GPUBufferUsage: { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 },
    GPUTextureUsage: { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16 },
    GPUShaderStage: { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }, GPUMapMode: { READ: 1, WRITE: 2 }, GPUColorWrite: { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 },
    localStorage: { getItem: () => null }, location: { href: 'file:///scene.html', search: '' },
    HTMLCanvasElement: class {}, HTMLElement: class {}, HTMLImageElement: class {}, ImageBitmap: class {}, HTMLVideoElement: class {},
  };
  win.window = win; win.globalThis = win; win.self = win;
  vm.runInContext(lib, vm.createContext(win), { filename: 'shaders.iife.js' });
  await win.__hf.buildReady.shaders.then(() => {}, (e) => { log.error = String(e?.message ?? e); });
  const initial = { writes: log.writes.length, passes: log.passes.length };
  const frames = [];
  for (const t of TIMES) {
    const w0 = log.writes.length, p0 = log.passes.length;
    let waited;
    listeners['hf-seek']?.({ detail: { time: t, waitUntil: (p) => { waited = p; } } });
    await waited;
    frames.push({ t, writes: log.writes.slice(w0), passes: log.passes.slice(p0) });
  }
  return { ...log, initialWrites: log.writes.slice(0, initial.writes), initialPasses: log.passes.slice(0, initial.passes), frames };
};

/** A buffer's bytes after the library's first writes and its frame at time 0. */
const bufferImage = (cap, id) => {
  const size = cap.buffers.find((b) => b.id === id).size, img = new Uint8Array(size);
  for (const w of [...cap.initialWrites, ...cap.frames[0].writes]) if (w.buffer === id) img.set(w.bytes.subarray(0, size - w.offset), w.offset);
  return img;
};

/** A sine through samples [t, v]: v = base + amp sin(freq t + phase), or undefined. */
const fitSine = (samples) => {
  const solve = (f) => {
    // Least squares of v = c + a sin(f t) + b cos(f t).
    const rows = samples.map(([t, v]) => [1, Math.sin(f * t), Math.cos(f * t), v]);
    const m = [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
    for (let i = 0; i < 3; i++) {
      const p = m[i][i];
      if (Math.abs(p) < 1e-12) return undefined;
      for (let k = 0; k < 3; k++) if (k !== i) { const q = m[k][i] / p; for (let j = 0; j < 4; j++) m[k][j] -= q * m[i][j]; }
    }
    const [c, a, b] = [0, 1, 2].map((i) => m[i][3] / m[i][i]);
    const err = Math.max(...samples.map(([t, v]) => Math.abs(c + a * Math.sin(f * t) + b * Math.cos(f * t) - v)));
    return { c, a, b, f, err };
  };
  let best;
  for (let f = 0.02; f < 30; f *= 1.01) { const r = solve(f); if (r && (!best || r.err < best.err)) best = r; }
  if (!best) return undefined;
  let lo = best.f / 1.01, hi = best.f * 1.01;
  for (let i = 0; i < 80; i++) {
    const a = lo + (hi - lo) * 0.382, b = lo + (hi - lo) * 0.618, ra = solve(a), rb = solve(b);
    if ((ra?.err ?? Infinity) < (rb?.err ?? Infinity)) hi = b; else lo = a;
  }
  const r = solve((lo + hi) / 2);
  return r && r.err < 2e-5 ? { base: r.c, amp: Math.hypot(r.a, r.b), freq: r.f, phase: Math.atan2(r.b, r.a) } : undefined;
};

/** Every float of a buffer that changes with time, as a line or a sine of the scene's time; or the first that fits neither. */
const animation = (cap, id) => {
  const per = new Map();
  for (const fr of cap.frames) for (const w of fr.writes) if (w.buffer === id) {
    const fl = new Float32Array(w.bytes.buffer.slice(w.bytes.byteOffset, w.bytes.byteOffset + (w.bytes.byteLength & ~3)));
    fl.forEach((v, i) => { const k = w.offset + i * 4; if (!per.has(k)) per.set(k, []); per.get(k).push([fr.t, v]); });
  }
  const lines = [], sines = [], viewport = [];
  // The canvas size the library writes every frame (1920 then 1080): the runner writes the size it draws at instead.
  for (const [offset, samples] of per) if (samples.every((x) => x[1] === 1920) && per.get(offset + 4)?.every((x) => x[1] === 1080)) viewport.push(offset);
  for (const [offset, samples] of per) {
    if (new Set(samples.map((s) => s[1])).size < 2) continue;
    const [t0, v0] = samples[0], [t1, v1] = samples[samples.length - 1], slope = (v1 - v0) / (t1 - t0), base = v0 - slope * t0;
    const tol = 1e-6 * Math.max(1, ...samples.map((s) => Math.abs(s[1])));
    if (samples.every(([t, v]) => Math.abs(base + slope * t - v) <= tol)) { lines.push([offset, +base.toPrecision(9), +slope.toPrecision(9)]); continue; }
    const s = fitSine(samples);
    if (!s) return { unfit: offset };
    sines.push([offset, +s.base.toPrecision(9), +s.amp.toPrecision(9), +s.freq.toPrecision(9), +s.phase.toPrecision(9)]);
  }
  return { lines, sines, viewport };
};

/** A fragment stage in GLSL; its one output needs no location (and "location =" reads as navigation to the scene lint). */
const glsl = (code, entry) => {
  const m = parseWgsl(code);
  const out = writeGlsl(m, validate(m), { version: '300 es', stage: 'fragment', entryPoint: entry, reflect: true, flags: { adjustCoordinateSpace: false } });
  if ((out.code.match(/\blayout\(location = \d+\) out\b/g) ?? []).length !== 1) throw new Error('its fragment stage has more than one output');
  return { ...out, code: out.code.replace(/\blayout\(location = 0\) out\b/, 'out') };
};
/** The text from `at` to the brace that closes the first block after it. */
const blockFrom = (code, at) => {
  let depth = 0;
  for (let i = code.indexOf('{', at); i < code.length; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}' && --depth === 0) return code.slice(at, i + 1);
  }
  throw new Error('a block does not close');
};
/** The vertex stage alone (with the struct it returns): the full module would bring every struct of the fragment stage. */
const vertex = (code, entry) => {
  const fn = blockFrom(code, new RegExp('@vertex\\s+fn\\s+' + entry + '\\b').exec(code).index);
  const returned = /->\s*(\w+)/.exec(fn)?.[1];
  const struct = returned && new RegExp('struct\\s+' + returned + '\\s*\\{').exec(code);
  const m = parseWgsl((struct ? blockFrom(code, struct.index) + '\n\n' : '') + fn + '\n');
  return writeGlsl(m, validate(m), { version: '300 es', stage: 'vertex', entryPoint: entry, reflect: true, flags: { adjustCoordinateSpace: false } }).code;
};

/**
 * A compute module that stores one texel per invocation, as a fragment module that returns that texel: the storage
 * texture becomes a private variable, the store an assignment, and the compute entry a function the fragment entry
 * calls with the fragment's pixel.
 */
const computeAsFragment = (code, entry) => {
  const store = /@group\(\d+\)\s*@binding\(\d+\)\s*var\s+(\w+)\s*:\s*texture_storage_2d<[^>]+>;/.exec(code);
  if (!store) return undefined;
  const target = store[1];
  let s = code.replace(store[0], 'var<private> popostTexel: vec4f;');
  let stores = 0;
  s = s.replace(new RegExp('textureStore\\(\\s*' + target + '\\s*,', 'g'), () => { stores++; return 'popostStore('; });
  const head = new RegExp('@compute\\s*@workgroup_size\\([^)]*\\)\\s*fn\\s+' + entry + '\\s*\\(\\s*@builtin\\(global_invocation_id\\)\\s*(\\w+)\\s*:\\s*vec3u\\s*\\)');
  if (!stores || !head.test(s)) return undefined;
  s = s.replace(head, (_m, id) => 'fn popostCompute(' + id + ': vec3u)');
  return s + '\nfn popostStore(at: vec2u, texel: vec4f) {\n  popostTexel = texel;\n}\n\n@fragment fn popostTexelMain(@builtin(position) popostPixel: vec4f) -> @location(0) vec4f {\n  popostCompute(vec3u(u32(popostPixel.x), u32(popostPixel.y), 0u));\n  return popostTexel;\n}\n';
};

const b64 = (bytes) => Buffer.from(bytes).toString('base64');
/** The entry point a pipeline names, or the module's only one of that stage (WebGPU lets a pipeline leave it out). */
const entryOf = (code, stage, named) => {
  if (named) return named;
  const all = [...code.matchAll(new RegExp('@' + stage + '\\b[^{]*?\\bfn\\s+(\\w+)', 'g'))].map((m) => m[1]);
  if (all.length !== 1) throw new Error('its module has ' + all.length + ' ' + stage + ' entry points');
  return all[0];
};

/** The uniform blocks of a translated module, each with the bytes of the buffer bound there. */
const blocksOf = (reflection, groups, cap, animate) => Object.entries(reflection.uniforms).map(([block, at]) => {
  const g = groups[at.group]?.entries.find((e) => e.binding === at.binding);
  if (!g?.buffer) throw new Error('uniform ' + block + ' has no buffer');
  const out = { block, bytes: b64(bufferImage(cap, g.buffer)) };
  if (animate) {
    const a = animation(cap, g.buffer);
    if (a.unfit !== undefined) throw new Error('a uniform at byte ' + a.unfit + ' changes with time in a way that is neither a line nor a sine');
    if (a.lines.length) out.lines = a.lines;
    if (a.sines.length) out.sines = a.sines;
    if (a.viewport.length) out.viewport = a.viewport;
  }
  return out;
});

/** The groups a pass binds, by group index. */
const boundGroups = (cap, pass) => Object.fromEntries(pass.ops.filter((o) => o[0] === 'bg').map((o) => [o[1], cap.groups.find((g) => g.id === o[2])]));

const build = (cap) => {
  if (cap.error) throw new Error(cap.error);
  if (cap.foreign) throw new Error('it ' + cap.foreign);
  const passes = cap.frames[1].passes.filter((p) => p !== 'submit');
  if (passes.length !== 1 || passes[0].compute) throw new Error('it draws ' + passes.length + ' passes a frame');
  const frame = passes[0];
  const pipe = cap.pipelines.find((p) => p.id === frame.ops.find((o) => o[0] === 'pipe')[1]);
  if (pipe.blend) throw new Error('it blends');
  const groups = boundGroups(cap, frame);
  const module = cap.modules.find((m) => m.id === pipe.fs).code.replace(/^enable f16;\s*/m, '');
  if (/\bf16\b|\bvec[234]h\b/.test(module)) throw new Error('it computes in half floats');
  const frag = glsl(module, entryOf(module, 'fragment', pipe.fse));
  const vmodule = cap.modules.find((m) => m.id === pipe.vs).code.replace(/^enable f16;\s*/m, '');
  const out = { vert: vertex(vmodule, entryOf(vmodule, 'vertex', pipe.vse)), frag: frag.code, uniforms: blocksOf(frag.reflection, groups, cap, true), textures: [] };
  // A texture the frame reads must be one a compute pass filled once, before the first frame.
  for (const [sampler, at] of Object.entries(frag.reflection.textures)) {
    const view = groups[at.texture.group]?.entries.find((e) => e.binding === at.texture.binding)?.view;
    const texture = cap.textures.find((t) => t.view === view)?.texture;
    const fill = cap.initialPasses.find((p) => p.compute && p.ops.some((o) => o[0] === 'bg' && cap.groups.find((g) => g.id === o[2])?.entries.some((e) => cap.textures.find((t) => t.view === e.view)?.texture === texture)));
    if (!fill) throw new Error('it reads a texture no pass of its own fills');
    if (cap.frames.some((f) => f.passes.some((p) => p.compute))) throw new Error('it refills its texture during the animation');
    const cpipe = cap.pipelines.find((p) => p.id === fill.ops.find((o) => o[0] === 'pipe')[1]);
    const cgroups = boundGroups(cap, fill);
    const cmodule = cap.modules.find((m) => m.id === cpipe.cs).code.replace(/^enable f16;\s*/m, '');
    const asFragment = computeAsFragment(cmodule, entryOf(cmodule, 'compute', cpipe.cse));
    if (!asFragment) throw new Error('its compute pass is not one texel per invocation');
    const fieldFrag = glsl(asFragment, 'popostTexelMain');
    const [wx, wy] = fill.ops.find((o) => o[0] === 'dispatch').slice(1), size = /@workgroup_size\((\d+),\s*(\d+)/.exec(cmodule).slice(1).map(Number);
    const tex = cap.textures.find((t) => t.id === texture);
    if (tex.format !== 'rgba32float') throw new Error('its texture is ' + tex.format);
    out.textures.push({ sampler, size: [Math.min(tex.w, wx * size[0]), Math.min(tex.h, wy * size[1])], frag: fieldFrag.code, uniforms: blocksOf(fieldFrag.reflection, cgroups, cap, false) });
  }
  return out;
};

const shaderBlocks = readdirSync(blocks).filter((b) => existsSync(path.join(blocks, b, b + '.html')) && /<script src="lib\/shaders\.iife\.js"><\/script>/.test(readFileSync(path.join(blocks, b, b + '.html'), 'utf8')));
const libs = new Map(shaderBlocks.map((b) => { const t = readFileSync(path.join(blocks, b, 'lib/shaders.iife.js'), 'utf8'); return [createHash('sha256').update(t).digest('hex'), t]; }));
if (libs.size !== 1) { console.error('the shader blocks carry ' + libs.size + ' different copies of the library'); process.exit(1); }
const [[libHash, lib]] = [...libs];
const names = [...new Set(shaderBlocks.flatMap((b) => [...readFileSync(path.join(blocks, b, b + '.html'), 'utf8').matchAll(/<canvas\b[^>]*\bdata-shader=["'](\w+)["']/g)].map((m) => m[1])))].sort();
const shaders = {}, refused = {};
let vert;
for (const name of names) {
  try {
    const built = build(await capture(lib, name));
    if (vert && built.vert !== vert) throw new Error('its vertex stage differs from the others');
    vert = built.vert;
    delete built.vert;
    shaders[name] = built;
    console.log(name, 'ok', built.frag.length + built.textures.reduce((n, t) => n + t.frag.length, 0), 'chars', built.uniforms.flatMap((u) => [...(u.lines ?? []), ...(u.sines ?? [])]).length, 'animated');
  } catch (e) {
    refused[name] = String(e.message ?? e);
    console.log(name, 'refused:', refused[name]);
  }
}
const commit = (() => { try { return readFileSync(path.join(checkout, '.git/HEAD'), 'utf8').trim(); } catch { return 'unknown'; } })();
writeFileSync(outFile, JSON.stringify({
  about: 'GLSL ES 3.00 translations (naga) of the WGSL that the shaders library (shaders 4.0.0, MIT, Copyright 2026 Shader Effects Inc.; TypeGPU, MIT, Copyright 2025 Software Mansion) writes for the shader blocks of the HyperFrames registry; written by tools/video/capture-hyperframes-shaders.mjs.',
  library: { sha256: libHash }, checkout: commit.startsWith('ref:') ? undefined : commit, vert, shaders, ...(Object.keys(refused).length ? { refused } : {}),
}, null, 1) + '\n');
console.log(Object.keys(shaders).length, 'shaders written to', path.relative(process.cwd(), outFile), Object.keys(refused).length ? '; refused: ' + Object.keys(refused).join(', ') : '');
