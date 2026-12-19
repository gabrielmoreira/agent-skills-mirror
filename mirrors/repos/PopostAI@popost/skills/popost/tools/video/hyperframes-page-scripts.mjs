// Maintainer tool (not part of the CLI, not shipped in the npm package): the scripts that tools/video/hyperframes-rules.mjs
// puts into a ported page of the HyperFrames registry (https://github.com/heygen-com/hyperframes, Apache-2.0, Copyright
// 2026 HeyGen, Inc.) to stand in for what the page had from its runtime, its files or the browser: HTML drawn into a
// canvas, pictures held for the first frame, deferred calls, a WebGPU shader drawn from its WebGL2 translation, the
// liquid-glass renderer on WebGL2, typefaces looked up on the machine. The liquid-glass shaders are HyperFrames' own
// (lib/liquid-glass.iife.js of its liquid-glass blocks), translated by hand.

/**
 * Where the browser cannot draw HTML into a canvas (the experimental HTML-in-Canvas API), the page gets it from a
 * picture of each element inside a canvas[layoutsubtree], taken when the page has loaded: the element and its
 * descendants with their computed styles, as an SVG image. The engine waits for every picture of a scene before the
 * first frame; a draw asked for before the picture is ready is done again when it is. The picture holds the element
 * as it was laid out at load: what the page changes inside it later is not drawn.
 */
export const HTML_IN_CANVAS = `<script>
  /* popost: HTML drawn into a canvas from a picture of the element taken when the page has loaded. */
  (function () {
    var C2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (!C2 || typeof C2.drawElementImage === 'function') return;
    if (!('layoutSubtree' in HTMLCanvasElement.prototype)) Object.defineProperty(HTMLCanvasElement.prototype, 'layoutSubtree', { configurable: true, get: function () { return this.hasAttribute('layoutsubtree'); }, set: function (v) { if (v) this.setAttribute('layoutsubtree', ''); else this.removeAttribute('layoutsubtree'); } });
    var shots = new Map();
    var inline = function (from, to) {
      var cs = getComputedStyle(from), out = '';
      for (var i = 0; i < cs.length; i++) out += cs[i] + ':' + cs.getPropertyValue(cs[i]) + ';';
      to.setAttribute('style', out);
      for (var k = 0; k < from.children.length; k++) inline(from.children[k], to.children[k]);
    };
    var picture = function (el) {
      var c = el.closest('canvas'), w = (c && c.width) || 1920, h = (c && c.height) || 1080;
      var clone = el.cloneNode(true);
      inline(el, clone);
      clone.style.position = 'absolute'; clone.style.left = '0px'; clone.style.top = '0px'; clone.style.visibility = 'visible';
      var xml = new XMLSerializer().serializeToString(clone);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:' + w + 'px;height:' + h + 'px;overflow:hidden">' + xml + '</div></foreignObject></svg>';
      var img = new Image(w, h);
      img.alt = '';
      img.style.cssText = 'position:absolute;left:-99999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      document.body.appendChild(img);
      return img;
    };
    var shotOf = function (el) { if (!shots.has(el)) shots.set(el, picture(el)); return shots.get(el); };
    var take = function () { document.querySelectorAll('canvas[layoutsubtree] > *').forEach(shotOf); };
    window.addEventListener('DOMContentLoaded', take);
    var when = function (img, draw) { if (img.complete && img.naturalWidth) draw(); else img.decode().then(draw, function () {}); };
    C2.drawElementImage = function (el, x, y, w, h) {
      var ctx = this, img = shotOf(el);
      when(img, function () { ctx.drawImage(img, x || 0, y || 0, w || img.naturalWidth, h || img.naturalHeight); });
    };
    var GL = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
    if (GL) GL.texElementImage2D = function (target, level, ifmt, fmt, type, el) {
      var gl = this, img = shotOf(el), tex = gl.getParameter(target === gl.TEXTURE_CUBE_MAP ? gl.TEXTURE_BINDING_CUBE_MAP : gl.TEXTURE_BINDING_2D);
      when(img, function () { var was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(target, level, ifmt, fmt, type, img); gl.bindTexture(gl.TEXTURE_2D, was); });
    };
    HTMLCanvasElement.prototype.requestPaint = function () {
      var c = this, imgs = Array.prototype.map.call(c.children, shotOf);
      Promise.all(imgs.map(function (i) { return i.decode().catch(function () {}); })).then(function () { var e = new Event('paint'); if (typeof c.onpaint === 'function') c.onpaint(e); c.dispatchEvent(e); });
    };
  })();
</script>`;

/**
 * A picture a script makes and loads (new Image(), a texture) is put into a hidden holder of the page, so that the
 * engine, which waits for every picture of a scene before the first frame, waits for it too.
 */
export const HOLD_PICTURES = `<script>
  /* popost: pictures a script loads are held in the page, so the first frame waits for them. */
  (function () {
    var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), holder;
    Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, enumerable: true, get: d.get, set: function (v) {
      d.set.call(this, v);
      if (this.isConnected || !document.body) return;
      holder = holder || document.body.appendChild(Object.assign(document.createElement('div'), { hidden: true, id: 'popost-held' }));
      holder.appendChild(this);
    } });
  })();
</script>`;

/**
 * A page that defers its setup (a timeout of 0 to wait for layout, a poll for a late timeline) gets it run in order
 * when the page has loaded: the engine waits for that, so the setup is done before any frame is drawn. A repeating
 * timer runs once. Nothing runs later, on the real clock.
 */
export const LATER = `<script>
  /* popost: deferred calls (setTimeout) run in order when the page has loaded, before the first frame. */
  (function () {
    var queue = [], n = 0, done = false;
    var flush = function () { for (var k = 0; queue.length && k < 100000; k++) { var c = queue.shift(); if (!c.cancelled) c.f.apply(null, c.args); } };
    window.__popostLater = function (f, ms) { var c = { f: typeof f === 'function' ? f : function () {}, args: Array.prototype.slice.call(arguments, 2), id: ++n }; queue.push(c); if (done) flush(); return c.id; };
    window.__popostCancel = function (id) { queue.forEach(function (c) { if (c.id === id) c.cancelled = true; }); };
    window.addEventListener('load', function () { done = true; flush(); });
  })();
</script>`;

/**
 * Draws a shader of the "shaders" library from its WebGL2 translation (tools/video/capture-hyperframes-shaders.mjs):
 * a texture the library filled once with a compute pass is drawn once by its fragment translation into a float
 * texture, then every frame sets the uniforms that change with time from the scene's time and draws one triangle
 * over the canvas.
 */
export const SHADER_RUNNER = `<script>
  /* popost: the WebGPU shader of the original, translated to WebGL2 and drawn from the scene's time. */
  (function () {
    var data = JSON.parse(document.getElementById('popost-shader').textContent);
    var canvas = document.querySelector('canvas[data-shader]');
    var gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('This scene needs WebGL2.');
    var program = function (frag) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, data.vert], [gl.FRAGMENT_SHADER, frag]].forEach(function (stage) {
        var sh = gl.createShader(stage[0]);
        gl.shaderSource(sh, stage[1]);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader: ' + gl.getProgramInfoLog(p));
      return p;
    };
    var binding = 0;
    var blocks = function (p, list) {
      return list.map(function (u) {
        var raw = atob(u.bytes), index = gl.getUniformBlockIndex(p, u.block);
        var size = Math.max(raw.length, gl.getActiveUniformBlockParameter(p, index, gl.UNIFORM_BLOCK_DATA_SIZE));
        var bytes = new Uint8Array((size + 15) & ~15);
        for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        var b = { at: binding++, buffer: gl.createBuffer(), bytes: bytes, floats: new Float32Array(bytes.buffer), u: u };
        gl.uniformBlockBinding(p, index, b.at);
        gl.bindBuffer(gl.UNIFORM_BUFFER, b.buffer);
        gl.bufferData(gl.UNIFORM_BUFFER, bytes, gl.DYNAMIC_DRAW);
        return b;
      });
    };
    var bind = function (list) { list.forEach(function (b) { gl.bindBufferBase(gl.UNIFORM_BUFFER, b.at, b.buffer); }); };
    var textures = data.textures.map(function (t) {
      if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This scene needs float textures (EXT_color_buffer_float).');
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, t.size[0], t.size[1]);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); });
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
      var fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      var p = program(t.frag), own = blocks(p, t.uniforms);
      gl.viewport(0, 0, t.size[0], t.size[1]);
      gl.useProgram(p);
      bind(own);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { sampler: t.sampler, texture: tex };
    });
    var main = program(data.frag), uniforms = blocks(main, data.uniforms);
    // Drawn at the size it is shown: the composition's size scaled as the scene's canvas fits it (as the shim does).
    var fit = /width: (\\d+)px; height: (\\d+)px;/.exec(document.getElementById('popost-fit').textContent);
    var params = document.getElementById('popost-params'), cover = params && (JSON.parse(params.textContent).values || {}).fit === 'cover';
    var k = Math.min(1, (cover ? Math.max : Math.min)(Number(fit[1]) / canvas.width, Number(fit[2]) / canvas.height));
    canvas.width = Math.max(1, Math.round(canvas.width * k));
    canvas.height = Math.max(1, Math.round(canvas.height * k));
    uniforms.forEach(function (b) { (b.u.viewport || []).forEach(function (o) { b.floats[o / 4] = canvas.width; b.floats[o / 4 + 1] = canvas.height; }); });
    var draw = function (seconds) {
      uniforms.forEach(function (b) {
        (b.u.lines || []).forEach(function (l) { b.floats[l[0] / 4] = l[1] + l[2] * seconds; });
        (b.u.sines || []).forEach(function (w) { b.floats[w[0] / 4] = w[1] + w[2] * Math.sin(w[3] * seconds + w[4]); });
        gl.bindBuffer(gl.UNIFORM_BUFFER, b.buffer);
        gl.bufferSubData(gl.UNIFORM_BUFFER, 0, b.bytes);
      });
      gl.useProgram(main);
      bind(uniforms);
      textures.forEach(function (t, i) {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t.texture);
        gl.uniform1i(gl.getUniformLocation(main, t.sampler), i);
      });
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    window.addEventListener('hf-seek', function (e) { draw(e.detail.time); });
    draw(0);
  })();
</script>`;

/**
 * The WebGPU renderer of HyperFrames' liquid-glass library (blit, nine-tap blur, glass panel), written again on WebGL2
 * with the same interface and the same shaders (translated by hand to GLSL ES 3.00). Every pass into a texture flips
 * its clip space so that the textures hold their rows as WebGPU's do; the glass pass draws into the canvas unflipped
 * and in the canvas's top rows, where WebGPU's viewport put it.
 */
export const LIQUID_GLASS_GL = `<script>
  /* popost: the liquid-glass WebGPU renderer, written again on WebGL2 (same passes, same shaders). */
  (function () {
    var HEAD = '#version 300 es\\nprecision highp float;\\n';
    var QUAD_VS = HEAD + 'in vec2 pos;\\nuniform float uFlip;\\nout vec2 vUv;\\nvoid main() { vUv = pos * 0.5 + 0.5; gl_Position = vec4(pos.x, pos.y * uFlip, 0.0, 1.0); }\\n';
    var BLIT_FS = HEAD + 'uniform vec4 uBlit;\\nuniform sampler2D tex;\\nin vec2 vUv;\\nout vec4 outColor;\\nvoid main() { outColor = texture(tex, vUv * uBlit.xy + uBlit.zw); }\\n';
    var BLUR_FS = HEAD + 'uniform vec2 dir;\\nuniform sampler2D tex;\\nin vec2 vUv;\\nout vec4 outColor;\\nvoid main() {\\n'
      + '  vec4 s = texture(tex, vUv) * 0.227027;\\n'
      + '  s += texture(tex, vUv + dir) * 0.194594; s += texture(tex, vUv - dir) * 0.194594;\\n'
      + '  s += texture(tex, vUv + dir * 2.0) * 0.121622; s += texture(tex, vUv - dir * 2.0) * 0.121622;\\n'
      + '  s += texture(tex, vUv + dir * 3.0) * 0.054054; s += texture(tex, vUv - dir * 3.0) * 0.054054;\\n'
      + '  s += texture(tex, vUv + dir * 4.0) * 0.016216; s += texture(tex, vUv - dir * 4.0) * 0.016216;\\n'
      + '  outColor = s;\\n}\\n';
    var GLASS_COMMON = HEAD + 'uniform float U[28];\\n#define CENTER vec2(U[0], U[1])\\n#define SIZE vec2(U[2], U[3])\\n#define RES vec2(U[4], U[5])\\n';
    var GLASS_VS = GLASS_COMMON + 'in vec2 pos;\\nout vec2 localPx;\\nout vec2 screenUV;\\nvoid main() {\\n'
      + '  vec2 total = SIZE + vec2(U[7] * 2.0);\\n  localPx = pos * total;\\n  vec2 px = CENTER + pos * total;\\n'
      + '  screenUV = vec2(px.x / RES.x, 1.0 - px.y / RES.y);\\n  vec2 ndc = (px / RES) * 2.0 - 1.0;\\n  ndc.y = -ndc.y;\\n'
      + '  gl_Position = vec4(ndc, 0.0, 1.0);\\n}\\n';
    var GLASS_FS = GLASS_COMMON + 'uniform sampler2D bgTex;\\nuniform sampler2D blurTex;\\nin vec2 localPx;\\nin vec2 screenUV;\\nout vec4 outColor;\\n'
      + 'float rrSDF(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + vec2(r); return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - r; }\\n'
      + 'float bevelHeight(float d, float zR) { if (d <= 0.0) return 0.0; if (d >= zR) return zR; return sqrt(d * (2.0 * zR - d)); }\\n'
      + 'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\\n'
      + 'void main() {\\n'
      + '  vec2 half_ = SIZE * 0.5; float r = min(U[6], min(half_.x, half_.y)); float sdf = rrSDF(localPx, half_, r);\\n'
      + '  float mask = 1.0 - smoothstep(-1.5, 0.5, sdf); float maxD = min(half_.x, half_.y); float inside = -sdf;\\n'
      + '  float edge = smoothstep(maxD * 0.35, 0.0, inside); float zR = U[17]; float e = 2.0;\\n'
      + '  float dR = -rrSDF(localPx + vec2(e, 0.0), half_, r); float dL = -rrSDF(localPx - vec2(e, 0.0), half_, r);\\n'
      + '  float dU = -rrSDF(localPx + vec2(0.0, e), half_, r); float dD = -rrSDF(localPx - vec2(0.0, e), half_, r);\\n'
      + '  float hC = bevelHeight(inside, zR); float hR = bevelHeight(dR, zR); float hL = bevelHeight(dL, zR);\\n'
      + '  float hU = bevelHeight(dU, zR); float hD = bevelHeight(dD, zR);\\n'
      + '  vec2 hGrad = vec2(hR - hL, hU - hD) / (2.0 * e); vec3 N = normalize(vec3(-hGrad, 1.0));\\n'
      + '  float depth = smoothstep(0.0, zR, inside); vec2 pxToUV = vec2(1.0, -1.0) / RES; float refrPow = 1.0 - 1.0 / 1.5;\\n'
      + '  float thickNorm = (hC * 2.0) / max(zR * 2.0, 1.0); vec2 exitRefr = hGrad * refrPow; vec2 entryRefr = hGrad * refrPow;\\n'
      + '  vec2 refrPxBiconvex = (exitRefr + entryRefr + entryRefr * thickNorm * 0.5) * U[8] * 30.0;\\n'
      + '  refrPxBiconvex += (-localPx / max(half_, vec2(1.0))) * U[8] * 4.0 * depth;\\n'
      + '  vec2 refrPxDome = -localPx * U[8] * depth * 0.35; vec2 refr = (U[22] >= 0.5 ? refrPxDome : refrPxBiconvex) * pxToUV;\\n'
      + '  vec2 ns = localPx * 0.08; vec2 micro = (vec2(hash(ns), hash(ns + vec2(37.0))) - 0.5) * U[13] * 4.0 * (vec2(1.0) / RES);\\n'
      + '  float caS = U[9] * 18.0 * (edge * 0.7 + 0.3) * 2.0; vec2 caD = N.xy * caS * pxToUV; vec2 base = screenUV + refr + micro;\\n'
      + '  vec3 sharp = vec3(texture(bgTex, base + caD).r, texture(bgTex, base).g, texture(bgTex, base - caD).b);\\n'
      + '  vec3 blur = vec3(texture(blurTex, base + caD).r, texture(blurTex, base).g, texture(blurTex, base - caD).b);\\n'
      + '  vec3 col = mix(sharp, blur, 1.0 - edge * 0.15); col *= 1.0 + U[18];\\n'
      + '  float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(lum), col, 1.0 + U[15]);\\n'
      + '  col = mix(col, col * vec3(0.92, 0.95, 1.05), U[16]); col *= 1.0 + 0.06 * depth;\\n'
      + '  float fres = pow(1.0 - abs(N.z), 4.0) * U[12]; vec3 V = vec3(0.0, 0.0, 1.0);\\n'
      + '  vec3 L1 = normalize(vec3(0.4, 0.7, 1.0)); float sp1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 90.0);\\n'
      + '  vec3 L2 = normalize(vec3(-0.3, -0.5, 1.0)); float sp2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 50.0) * 0.3;\\n'
      + '  vec3 L3 = normalize(vec3(0.1, 0.3, 1.0)); float spB = pow(max(dot(N, L3), 0.0), 6.0) * 0.1;\\n'
      + '  vec3 L4 = normalize(vec3(0.0, 0.9, 0.4)); float sp4 = pow(max(dot(N, normalize(L4 + V)), 0.0), 120.0) * 0.6;\\n'
      + '  float totalSpec = (sp1 + sp2 + spB + sp4) * U[11];\\n'
      + '  float innerStroke = smoothstep(-2.5, -1.5, sdf) * (1.0 - smoothstep(-1.0, 0.0, sdf));\\n'
      + '  float innerStrokeFinal = innerStroke * (0.4 + 0.6 * (0.5 + 0.5 * (-localPx.y / half_.y)));\\n'
      + '  float rim = edge * U[10] * 0.22; float innerGlow = smoothstep(5.0, 0.0, -sdf) * U[10] * 0.15;\\n'
      + '  float envRefl = (N.y * 0.5 + 0.5) * fres * 0.08;\\n'
      + '  vec3 fin = col + vec3(totalSpec) + vec3(rim + innerGlow) + vec3(innerStrokeFinal * U[10] * 0.55) + vec3(envRefl);\\n'
      + '  fin = mix(fin, vec3(1.0), fres * 0.2);\\n'
      + '  float sdfShadow = rrSDF(localPx - vec2(0.0, U[21]), half_, r); float shadowD = max(sdfShadow - 1.0, 0.0);\\n'
      + '  float spread = max(U[20], 1.0); float outerShadow = exp(-shadowD * shadowD * (1.0 / (spread * spread))) * 0.65;\\n'
      + '  float contactShadow = exp(-shadowD * 0.08 / max(spread * 0.04, 0.01)) * 0.35; float shadow = (outerShadow + contactShadow) * U[19];\\n'
      + '  bool isOutside = sdf > 0.0;\\n'
      + '  outColor = vec4(isOutside ? vec3(0.0) : fin, isOutside ? shadow : mask * U[14]);\\n'
      + '}\\n';
    var BLUR_ROUNDS = 6;
    window.PopostGlassRenderer = function () {
      this.canvas = document.createElement('canvas');
      this.canvas.style.display = 'none';
      document.body.appendChild(this.canvas);
      this.width = 0; this.height = 0; this.targets = new Map(); this.active = null; this._initialized = false;
    };
    var P = window.PopostGlassRenderer.prototype;
    Object.defineProperty(P, 'initialized', { get: function () { return this._initialized; } });
    P.init = function () {
      if (this._ready) return this._ready;
      var gl = this.canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, alpha: true });
      if (!gl) return (this._ready = Promise.resolve(false));
      this.gl = gl;
      var program = function (vs, fs) {
        var p = gl.createProgram();
        [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (st) {
          var sh = gl.createShader(st[0]); gl.shaderSource(sh, st[1]); gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('liquid glass: ' + gl.getShaderInfoLog(sh));
          gl.attachShader(p, sh);
        });
        gl.bindAttribLocation(p, 0, 'pos');
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('liquid glass: ' + gl.getProgramInfoLog(p));
        return p;
      };
      this.blit = program(QUAD_VS, BLIT_FS); this.blur = program(QUAD_VS, BLUR_FS); this.glass = program(GLASS_VS, GLASS_FS);
      var buffer = function (data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
      this.quad = buffer([-1, -1, 1, -1, -1, 1, 1, 1]); this.panel = buffer([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
      this.bg = this._texture(1, 1);
      this._initialized = true;
      return (this._ready = Promise.resolve(true));
    };
    P._texture = function (w, h) {
      var gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); });
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
      return t;
    };
    P._target = function (w, h) {
      var gl = this.gl, t = this._texture(w, h), fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { texture: t, fb: fb, w: w, h: h };
    };
    P.resize = function (w, h) { if (this.width !== w || this.height !== h) { this.width = w; this.height = h; this.active = null; } };
    P._setActiveSize = function (w, h) {
      if (w <= 0 || h <= 0) return false;
      this.width = w; this.height = h;
      if (this.canvas.width < w || this.canvas.height < h) { this.canvas.width = Math.max(this.canvas.width, w); this.canvas.height = Math.max(this.canvas.height, h); }
      var key = w + 'x' + h, set = this.targets.get(key);
      if (!set) { set = { bg: this._target(w, h), blurA: this._target(w, h), blurB: this._target(w, h) }; this.targets.set(key, set); }
      this.active = set;
      return true;
    };
    P._pass = function (prog, src, dst, w, h, set) {
      var gl = this.gl;
      gl.useProgram(prog);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(gl.getUniformLocation(prog, 'uFlip'), -1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(gl.getUniformLocation(prog, 'tex'), 0);
      set(gl);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    P.uploadAndBlur = function (image, x, y, w, h, amount) {
      if (!this._initialized || !this._setActiveSize(w, h)) return;
      var gl = this.gl, o = this.active, d = document.createElement('canvas');
      d.width = w; d.height = h;
      d.getContext('2d').drawImage(image, -x, -y);
      gl.bindTexture(gl.TEXTURE_2D, this.bg);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      var self = this, blit = function (g) { g.uniform4f(g.getUniformLocation(self.blit, 'uBlit'), 1, 1, 0, 0); };
      this._pass(this.blit, this.bg, o.bg, w, h, blit);
      this._pass(this.blit, o.bg.texture, o.blurA, o.blurA.w, o.blurA.h, blit);
      if (amount > 0) {
        var g = amount * 2.5;
        for (var i = 0; i < BLUR_ROUNDS; i++) {
          this._pass(this.blur, o.blurA.texture, o.blurB, o.blurA.w, o.blurA.h, function (gg) { gg.uniform2f(gg.getUniformLocation(self.blur, 'dir'), g / o.blurA.w, 0); });
          this._pass(this.blur, o.blurB.texture, o.blurA, o.blurA.w, o.blurA.h, function (gg) { gg.uniform2f(gg.getUniformLocation(self.blur, 'dir'), 0, g / o.blurA.h); });
        }
      }
    };
    P.renderGlassPanel = function (c, w, h, k) {
      if (!this._initialized || !this.active) return;
      var gl = this.gl, s = this.width, l = this.height, o = this.active;
      var u = [s * 0.5, l * 0.5, w * k, h * k, s, l, c.cornerRadius * k, 20 * k, c.refraction, c.chromAberration, c.edgeHighlight, c.specular, c.fresnel, c.distortion, c.opacity, c.saturation, c.tintStrength, c.zRadius * k, c.brightness, c.shadowOpacity, c.shadowSpread * k, c.shadowOffsetY * k, c.bevelMode, 0, 0, 0, 0, 0];
      gl.useProgram(this.glass);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, this.canvas.height - l, s, l);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1fv(gl.getUniformLocation(this.glass, 'U'), new Float32Array(u));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.bg.texture); gl.uniform1i(gl.getUniformLocation(this.glass, 'bgTex'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.blurA.texture); gl.uniform1i(gl.getUniformLocation(this.glass, 'blurTex'), 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.panel); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);
    };
    P.clear = function () {
      if (!this._initialized) return;
      var gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    };
    P.destroy = function () { this.canvas.remove(); };
  })();
</script>`;

/**
 * A typeface a script loads with new FontFace(...) from the network is looked up among the machine's fonts (the rule
 * gives it a local() source); its load() resolves even when the machine lacks it, as the text then falls back.
 */
export const FONT_FACE_LOAD = `<script>
  /* popost: a typeface the page loads by script is looked up among the machine's fonts; when the machine lacks it, its
     load still resolves and the text falls back to the machine's fonts. */
  (function () {
    var load = FontFace.prototype.load;
    FontFace.prototype.load = function () { var face = this; return load.call(face).catch(function () { return face; }); };
  })();
</script>`;
