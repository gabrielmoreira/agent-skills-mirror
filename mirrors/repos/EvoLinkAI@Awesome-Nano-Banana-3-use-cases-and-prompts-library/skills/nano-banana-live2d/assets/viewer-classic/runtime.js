/* nano-banana-live2d runtime: zero-dependency WebGL 1 Live2D-style rig.
 * Reads window.__MODEL__ (rig with inlined WebP parts) and window.__I18N__.
 * Not affiliated with Live2D Inc.; no Cubism SDK is used. */
(function () {
  'use strict';
  const M = window.__MODEL__;
  const I18N = window.__I18N__;
  const L = M.landmarks;
  const W = M.width, H = M.height;
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const has = (role) => M.parts.some((p) => p.role === role);
  const T = Object.assign({ headTurn: 1, hairSwing: 1, breath: 1 }, M.tuning || {});

  // ---------------------------------------------------------------- params
  const KEYS = ['ax', 'ay', 'az', 'bx', 'eyeL', 'eyeR', 'ebx', 'eby', 'browY', 'browA', 'mOpen', 'mForm', 'cheek'];
  const ZERO = { ax: 0, ay: 0, az: 0, bx: 0, eyeL: 1, eyeR: 1, ebx: 0, eby: 0, browY: 0, browA: 0, mOpen: 0, mForm: 0.15, cheek: 0 };
  const P = Object.assign({}, ZERO);      // current (smoothed)
  const TG = Object.assign({}, ZERO);     // target
  const RATE = { ax: 7, ay: 7, az: 6, bx: 4, eyeL: 22, eyeR: 22, ebx: 16, eby: 16, browY: 10, browA: 10, mOpen: 24, mForm: 8, cheek: 4 };
  const EXPR = {
    normal: {},
    smile: { eyeL: 0, eyeR: 0, mForm: 1, cheek: 0.55, browY: 0.25 },
    wink: { eyeL: 1, eyeR: 0, mForm: 0.7, browY: 0.15, az: 6 },
    surprised: { eyeL: 1.18, eyeR: 1.18, browY: 1, mOpen: 0.55, mForm: -0.1 },
    sleepy: { eyeL: 0.32, eyeR: 0.32, browY: -0.35, mForm: 0, az: -8, ay: -0.2 },
    angry: { browA: 1, browY: -0.55, mForm: -0.8, eyeL: 0.85, eyeR: 0.85 },
    shy: { cheek: 1, eby: -0.6, ebx: 0.55, ay: -0.35, mForm: 0.35, az: 5 },
  };
  const state = {
    mode: 'follow', expr: 'normal', lang: 'en', bg: 'studio', wire: false, explode: 0, explodeTarget: 0,
    zoom: 1, panX: 0, panY: 0, pointer: null, reactUntil: 0, reactExpr: null, auto: { blink: true, breath: true, idle: true },
    t: 0, fps: 0, manual: {},
  };

  // ---------------------------------------------------------------- physics
  const spring = (k, c) => ({ x: 0, v: 0, k, c });
  const hairS = spring(42, 5.5), hairY = spring(60, 7), accS = spring(70, 6), hop = spring(120, 9);
  function stepSpring(s, target, dt, force = 0) {
    const a = -s.k * (s.x - target) - s.c * s.v + force;
    s.v += a * dt; s.x += s.v * dt;
  }
  let prevAx = 0, prevAy = 0, prevBx = 0;
  let blink = { next: 2, t: -1 };
  let talk = { next: 0, target: 0 };
  let look = { next: 0, x: 0, y: 0 };

  // ---------------------------------------------------------------- geometry helpers
  const hc = L.headCenter, rx = L.face.rx, ry = L.face.ry, pv = L.headPivot;
  const eyeOf = (x) => (x < hc.x ? 'L' : 'R');
  const box = { eyeL: L.eyeL, eyeR: L.eyeR };
  const center = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const neckTop = L.neckY - L.head.h * 0.06;
  const neck = { dx: 0, dy: 0 };
  let breathV = 0;

  function bodyXform(x, y, o) {
    const t = clamp((H - y) / Math.max(1, H - neckTop), 0, 1);
    let X = x + P.bx * W * 0.014 * t * t;
    let Y = y - breathV * H * 0.0045 * t * T.breath;
    X = W / 2 + (X - W / 2) * (1 + breathV * 0.0035 * t * T.breath);
    o[0] = X; o[1] = Y + hop.x;
  }
  function headXform(x, y, depth, o, hang = false) {
    const u = (x - hc.x) / rx, v = (y - hc.y) / ry;
    const bulge = 1 / (1 + 0.45 * (u * u + v * v));
    const k = T.headTurn;
    let X = x + P.ax * rx * (0.1 + 0.2 * depth) * bulge * k;
    let Y = y - P.ay * ry * (0.07 + 0.13 * depth) * bulge * k;
    // hanging hair keeps pointing down: roll fades out with distance below the head pivot
    const g = hang ? 1 - 0.85 * clamp((y - (pv.y - ry * 0.6)) / (H * 0.22), 0, 1) : 1;
    const a = (P.az * Math.PI * g) / 180;
    const dx = X - pv.x, dy = Y - pv.y, c = Math.cos(a), s = Math.sin(a);
    o[0] = pv.x + dx * c - dy * s + neck.dx;
    o[1] = pv.y + dx * s + dy * c + neck.dy;
  }
  function hairSwing(x, y, root, len, gain, o) {
    const w = Math.pow(clamp((y - root) / Math.max(1, len), 0, 1), 1.4);
    const wind = Math.sin(state.t * 1.7 + y * 0.012) * 0.03 * w;
    o[0] = x + (hairS.x + wind) * w * len * 0.2 * gain * T.hairSwing;
    o[1] = y - Math.abs(hairS.x) * w * len * 0.02 + hairY.x * w * len * 0.04;
  }

  // ---------------------------------------------------------------- GL setup
  const canvas = $('#stage');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { $('#fallback').hidden = false; return; }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  const VS = `
    attribute vec2 aPos; attribute vec2 aUV; attribute vec2 aMUV; attribute vec2 aRest; attribute float aA;
    uniform vec4 uView; varying vec2 vUV; varying vec2 vMUV; varying vec2 vRest; varying float vA;
    void main(){ vUV=aUV; vMUV=aMUV; vRest=aRest; vA=aA; gl_Position=vec4(aPos.x*uView.x+uView.z, aPos.y*uView.y+uView.w, 0.0, 1.0); }`;
  const FS = `
    precision mediump float;
    uniform sampler2D uTex; uniform sampler2D uMask; uniform float uUseMask; uniform float uAlpha;
    uniform float uBlush; uniform vec4 uCheek; uniform float uCheekR; uniform vec3 uTint; uniform float uTintAmt;
    varying vec2 vUV; varying vec2 vMUV; varying vec2 vRest; varying float vA;
    void main(){
      vec4 c = texture2D(uTex, vUV);
      if (uUseMask > 0.5) {
        vec4 m = texture2D(uMask, vMUV);
        float inside = clamp((m.a - 0.08) / 0.28, 0.0, 1.0);
        vec3 mr = m.rgb / max(m.a, 0.001);
        float l = dot(mr, vec3(0.299, 0.587, 0.114));
        float behind = clamp((l - 0.34) / 0.24, 0.0, 1.0);
        if (vMUV.x < 0.0 || vMUV.y < 0.0 || vMUV.x > 1.0 || vMUV.y > 1.0) inside = 0.0;
        c *= inside * behind;
      }
      if (uBlush > 0.0) {
        float d1 = distance(vRest, uCheek.xy) / uCheekR; float d2 = distance(vRest, uCheek.zw) / uCheekR;
        float b = (exp(-d1 * d1 * 2.2) + exp(-d2 * d2 * 2.2)) * uBlush * 0.42;
        c.rgb = mix(c.rgb, vec3(1.0, 0.42, 0.5) * c.a, clamp(b, 0.0, 1.0));
      }
      c.rgb = mix(c.rgb, uTint * c.a, uTintAmt);
      gl_FragColor = c * uAlpha * vA;
    }`;
  const LVS = `attribute vec2 aPos; uniform vec4 uView; void main(){ gl_Position=vec4(aPos.x*uView.x+uView.z, aPos.y*uView.y+uView.w, 0.0, 1.0); }`;
  const LFS = `precision mediump float; uniform vec4 uColor; void main(){ gl_FragColor = vec4(uColor.rgb * uColor.a, uColor.a); }`;
  const prog = program(VS, FS), lprog = program(LVS, LFS);
  const loc = {
    aPos: gl.getAttribLocation(prog, 'aPos'), aUV: gl.getAttribLocation(prog, 'aUV'), aMUV: gl.getAttribLocation(prog, 'aMUV'),
    aRest: gl.getAttribLocation(prog, 'aRest'), aA: gl.getAttribLocation(prog, 'aA'),
  };
  const uni = {};
  ['uView', 'uTex', 'uMask', 'uUseMask', 'uAlpha', 'uBlush', 'uCheek', 'uCheekR', 'uTint', 'uTintAmt'].forEach((n) => { uni[n] = gl.getUniformLocation(prog, n); });
  const lAPos = gl.getAttribLocation(lprog, 'aPos');
  const lView = gl.getUniformLocation(lprog, 'uView'), lColor = gl.getUniformLocation(lprog, 'uColor');

  // ---------------------------------------------------------------- meshes
  const GRID = {
    body: [20, 26], back_hair: [18, 22], front_hair: [20, 22], head_base: [16, 16], eye_white: [18, 6], iris: [18, 8],
    eyes_closed: [14, 4], brows: [14, 4], mouth_closed: [10, 4], mouth_open: [10, 8],
    hair_tail: [14, 22], accessory_head: [10, 10], accessory_body: [12, 16],
  };
  const DEPTH = { back_hair: -0.5, head_base: 0, eye_white: 0.55, iris: 0.62, eyes_closed: 0.55, brows: 0.58, mouth_closed: 0.5, mouth_open: 0.5, front_hair: 0.35, hair_tail: -0.25, accessory_head: 0.25 };
  const ROLE_COLOR = {
    back_hair: [0.55, 0.45, 1], body: [0.3, 0.7, 1], head_base: [1, 0.7, 0.5], eye_white: [0.4, 1, 0.9], iris: [0.2, 0.9, 0.6],
    eyes_closed: [0.6, 1, 0.4], brows: [1, 0.85, 0.3], mouth_closed: [1, 0.4, 0.5], mouth_open: [1, 0.3, 0.3], front_hair: [0.8, 0.5, 1],
    hair_tail: [0.7, 0.6, 1], accessory_head: [1, 0.6, 0.9], accessory_body: [0.5, 0.8, 0.8],
  };
  const parts = M.parts.slice().sort((a, b) => a.z - b.z);
  const eyeWhitePart = parts.find((p) => p.role === 'eye_white');

  function buildMesh(p) {
    const [cols, rows] = GRID[p.role] || [12, 12];
    const { x, y, w, h } = p.crop;
    const n = (cols + 1) * (rows + 1);
    const rest = new Float32Array(n * 2), uv = new Float32Array(n * 2);
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const k = (j * (cols + 1) + i) * 2;
      uv[k] = i / cols; uv[k + 1] = j / rows;
      rest[k] = x + (w * i) / cols; rest[k + 1] = y + (h * j) / rows;
    }
    const tri = [], lines = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      tri.push(a, c, b, b, c, d);
      lines.push(a, b, a, c);
      if (i === cols - 1) lines.push(b, d);
      if (j === rows - 1) lines.push(c, d);
    }
    const mk = (data, usage) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
    p.n = n; p.rest = rest; p.pos = new Float32Array(n * 2); p.alpha = new Float32Array(n).fill(1); p.muv = new Float32Array(n * 2);
    p.bPos = mk(p.pos, gl.DYNAMIC_DRAW); p.bUV = mk(uv, gl.STATIC_DRAW); p.bRest = mk(rest, gl.STATIC_DRAW);
    p.bA = mk(p.alpha, gl.DYNAMIC_DRAW); p.bMUV = mk(p.muv, gl.DYNAMIC_DRAW);
    p.bTri = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.bTri); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tri), gl.STATIC_DRAW);
    p.nTri = tri.length;
    p.bLine = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.bLine); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(lines), gl.STATIC_DRAW);
    p.nLine = lines.length;
    // per-part anchors
    p.top = y; p.len = h;
  }
  function loadTex(p) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        p.tex = t; res();
      };
      img.onerror = () => rej(new Error('texture ' + p.id));
      img.src = p.src;
    });
  }

  // ---------------------------------------------------------------- deformation per role
  const o = [0, 0];
  const hasClosed = has('eyes_closed'), hasOpen = has('mouth_open');
  const frontTop = L.frontHair ? L.frontHair.y : L.head.y;
  const FR = { root: frontTop + L.head.h * 0.32, len: L.frontHair ? L.frontHair.y + L.frontHair.h - (frontTop + L.head.h * 0.32) : L.head.h };
  const BR = { root: hc.y - ry * 0.2, len: L.backHair ? L.backHair.y + L.backHair.h - (hc.y - ry * 0.2) : L.head.h };
  const mouthC = L.mouth ? center(L.mouth) : null;
  const mouthOC = L.mouthOpen ? center(L.mouthOpen) : mouthC;

  function eyeOpenAt(side) { return side === 'L' ? P.eyeL : P.eyeR; }
  function blinkXform(x, y, side, out) {
    const e = box['eye' + side];
    if (!e) { out[0] = x; out[1] = y; return; }
    const op = eyeOpenAt(side) * blinkF;
    const lid = e.y + e.h * 0.62;
    const f = 0.06 + 0.94 * clamp(op, 0, 1);
    let X = x, Y = lid + (y - lid) * f;
    if (op > 1) { const c = center(e), s = 1 + (op - 1) * 0.5; X = c.x + (X - c.x) * s; Y = c.y + (Y - c.y) * s; }
    out[0] = X; out[1] = Y;
  }
  function eyeAlpha(side, closedLayer) {
    const op = eyeOpenAt(side) * blinkF;
    if (!hasClosed) return closedLayer ? 0 : 1;
    return closedLayer ? 1 - smooth(0.08, 0.2, op) : smooth(0.06, 0.18, op);
  }

  function deform(p) {
    const n = p.n, R = p.rest, out = p.pos, A = p.alpha, MU = p.muv;
    const role = p.role, depth = DEPTH[role] ?? 0;
    for (let k = 0; k < n; k++) {
      let x = R[2 * k], y = R[2 * k + 1];
      A[k] = 1;
      switch (role) {
        case 'body': bodyXform(x, y, o); out[2 * k] = o[0]; out[2 * k + 1] = o[1]; continue;
        case 'accessory_body': {
          hairSwing(x, y, p.top, p.len, 1.2, o); bodyXform(o[0], o[1], o);
          out[2 * k] = o[0]; out[2 * k + 1] = o[1]; continue;
        }
        case 'back_hair': hairSwing(x, y, BR.root, BR.len, 0.8, o); x = o[0]; y = o[1]; break;
        case 'front_hair': hairSwing(x, y, FR.root, FR.len, 1, o); x = o[0]; y = o[1]; break;
        case 'hair_tail': hairSwing(x, y, p.top, p.len, 1.6, o); x = o[0]; y = o[1]; break;
        case 'accessory_head': {
          const cx = p.crop.x + p.crop.w / 2, cy = p.crop.y + p.crop.h;
          const a = accS.x * 0.12, dx = x - cx, dy = y - cy;
          x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a);
          break;
        }
        case 'eye_white': case 'iris': {
          const side = eyeOf(x);
          if (role === 'iris') {
            const e = box['eye' + side];
            const gx = e ? P.ebx * e.w * 0.2 : 0, gy = e ? -P.eby * e.h * 0.22 : 0;
            if (eyeWhitePart) {
              const c = eyeWhitePart.crop;
              MU[2 * k] = (x - c.x) / c.w; MU[2 * k + 1] = (y - c.y) / c.h;
            }
            x += gx; y += gy;
          }
          blinkXform(x, y, side, o); x = o[0]; y = o[1];
          A[k] = eyeAlpha(side, false);
          break;
        }
        case 'eyes_closed': A[k] = eyeAlpha(eyeOf(x), true); break;
        case 'brows': {
          const side = eyeOf(x), b = L['brow' + side];
          if (b) {
            const c = center(b), ang = P.browA * 0.2 * (side === 'L' ? 1 : -1);
            const dx = x - c.x, dy = y - c.y;
            x = c.x + dx * Math.cos(ang) - dy * Math.sin(ang);
            y = c.y + dx * Math.sin(ang) + dy * Math.cos(ang) - P.browY * (box.eyeL ? box.eyeL.h : 20) * 0.38;
          }
          break;
        }
        case 'mouth_closed': {
          if (mouthC) {
            const u = (x - mouthC.x) / (L.mouth.w / 2);
            y -= P.mForm * L.mouth.w * 0.07 * (u * u - 0.35);

          }
          A[k] = hasOpen ? 1 - smooth(0.06, 0.25, P.mOpen) : 1;
          break;
        }
        case 'mouth_open': {
          if (mouthOC) {
            const mo = L.mouthOpen, top = mo.y + mo.h * 0.25, op = clamp(P.mOpen, 0, 1);
            y = top + (y - top) * (0.25 + 0.75 * op);
            x = mouthOC.x + (x - mouthOC.x) * (0.82 + 0.18 * op + 0.08 * P.mForm);
            const u = (x - mouthOC.x) / (mo.w / 2);
            y -= P.mForm * mo.w * 0.05 * (u * u - 0.35);
          }
          A[k] = smooth(0.04, 0.2, P.mOpen);
          break;
        }
        default: break;
      }
      if (state.explode > 0.02) A[k] += (1 - A[k]) * state.explode;
      headXform(x, y, depth, o, role === 'back_hair' || role === 'front_hair' || role === 'hair_tail');
      out[2 * k] = o[0]; out[2 * k + 1] = o[1];
    }
  }

  // ---------------------------------------------------------------- view + draw
  let dpr = 1, vw = 1, vh = 1, base = 1, ox = 0, oy = 0;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function computeView() {
    const ex = 1 - 0.56 * state.explode;
    if (vw / vh < 0.8) {
      // portrait phones: bust-up framing, face in the upper third
      base = (vw / W) * 1.7 * state.zoom * ex;
      ox = vw / 2 - hc.x * base + state.panX;
      oy = vh * (0.36 + 0.14 * state.explode) - hc.y * base + state.panY;
      return;
    }
    const fit = Math.min(vw / W, (vh * 0.98) / H);
    base = fit * state.zoom * ex;
    ox = vw / 2 - (W / 2) * base + state.panX;
    oy = vh - H * base * 0.99 + state.panY - (vh - H * base) * 0.5 * state.explode;
  }
  function viewFor(dx, dy) {
    // canvas px -> clip
    const sx = (2 * base) / vw, sy = (-2 * base) / vh;
    return [sx, sy, ((ox + dx * base) * 2) / vw - 1, 1 - ((oy + dy * base) * 2) / vh];
  }
  const toScreen = (x, y) => [ox + x * base, oy + y * base];

  const cheek = box.eyeL && box.eyeR
    ? [center(box.eyeL).x, box.eyeL.y + box.eyeL.h * 1.75, center(box.eyeR).x, box.eyeR.y + box.eyeR.h * 1.75]
    : [hc.x - rx * 0.5, hc.y + ry * 0.2, hc.x + rx * 0.5, hc.y + ry * 0.2];
  const cheekR = box.eyeL ? box.eyeL.w * 0.6 : rx * 0.3;

  function bindAttr(locn, buf, size) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(locn); gl.vertexAttribPointer(locn, size, gl.FLOAT, false, 0, 0); }
  function explodeOffset(i, n) {
    // diagonal "stack of transparent sheets": bottom layer lower-left, top layer upper-right
    const k = i - (n - 1) / 2;
    return [k * W * 0.17 * state.explode, -k * H * 0.075 * state.explode];
  }
  function drawPart(p, i, n, alphaMul) {
    const [dx, dy] = explodeOffset(i, n);
    gl.useProgram(prog);
    gl.uniform4fv(uni.uView, viewFor(dx, dy));
    gl.bindBuffer(gl.ARRAY_BUFFER, p.bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, p.bA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.alpha);
    bindAttr(loc.aPos, p.bPos, 2); bindAttr(loc.aUV, p.bUV, 2); bindAttr(loc.aRest, p.bRest, 2); bindAttr(loc.aA, p.bA, 1);
    const useMask = p.role === 'iris' && eyeWhitePart && state.explode < 0.05;
    if (p.role === 'iris') { gl.bindBuffer(gl.ARRAY_BUFFER, p.bMUV); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.muv); }
    bindAttr(loc.aMUV, p.role === 'iris' ? p.bMUV : p.bUV, 2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.uniform1i(uni.uTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, useMask ? eyeWhitePart.tex : p.tex); gl.uniform1i(uni.uMask, 1);
    gl.uniform1f(uni.uUseMask, useMask ? 1 : 0);
    gl.uniform1f(uni.uAlpha, alphaMul);
    gl.uniform1f(uni.uBlush, p.role === 'head_base' ? P.cheek : 0);
    gl.uniform4fv(uni.uCheek, cheek); gl.uniform1f(uni.uCheekR, cheekR);
    gl.uniform3fv(uni.uTint, ROLE_COLOR[p.role] || [1, 1, 1]); gl.uniform1f(uni.uTintAmt, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.bTri);
    gl.drawElements(gl.TRIANGLES, p.nTri, gl.UNSIGNED_SHORT, 0);
    if (state.wire) {
      gl.useProgram(lprog);
      gl.uniform4fv(lView, viewFor(dx, dy));
      const c = ROLE_COLOR[p.role] || [1, 1, 1];
      gl.uniform4f(lColor, c[0], c[1], c[2], 0.55);
      bindAttr(lAPos, p.bPos, 2);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.bLine);
      gl.drawElements(gl.LINES, p.nLine, gl.UNSIGNED_SHORT, 0);
    }
  }

  // ---------------------------------------------------------------- update loop
  let blinkF = 1;
  function update(dt) {
    state.t += dt;
    const t = state.t;
    // targets from expression + mode
    const ex = Object.assign({}, ZERO, EXPR[state.expr] || {});
    if (state.reactExpr && t < state.reactUntil) Object.assign(ex, EXPR[state.reactExpr]);
    else state.reactExpr = null;
    Object.assign(TG, ex);
    const m = state.mode;
    if (m === 'follow' && state.pointer) {
      const [hx, hy] = toScreen(hc.x, hc.y);
      const nx = clamp((state.pointer[0] - hx) / (vw * 0.42), -1, 1), ny = clamp((hy - state.pointer[1]) / (vh * 0.42), -1, 1);
      TG.ax = nx; TG.ay = ny + (ex.ay || 0); TG.ebx = clamp(nx * 1.3, -1, 1); TG.eby = clamp(ny * 1.3, -1, 1);
      TG.az = (ex.az || 0) - nx * 3; TG.bx = nx * 0.4;
    } else if (m === 'idle' || m === 'talk' || (m === 'follow' && !state.pointer)) {
      const amp = m === 'follow' ? 0.35 : 1;
      TG.ax = amp * (0.35 * Math.sin(t * 0.37) + 0.12 * Math.sin(t * 0.91 + 1));
      TG.ay = amp * 0.18 * Math.sin(t * 0.29 + 2) + (ex.ay || 0) + (m === 'talk' ? 0.08 * Math.sin(t * 5.3) : 0);
      TG.az = amp * 4 * Math.sin(t * 0.23) + (ex.az || 0);
      TG.bx = TG.ax * 0.45;
      if (t > look.next) { look.next = t + 1.2 + Math.random() * 2.2; look.x = (Math.random() * 2 - 1) * 0.7; look.y = (Math.random() * 2 - 1) * 0.45; }
      if (!('ebx' in (EXPR[state.expr] || {}))) { TG.ebx = look.x * amp + TG.ax * 0.5; TG.eby = look.y * amp + TG.ay * 0.5; }
    }
    if (m === 'talk') {
      if (t > talk.next) {
        const pause = Math.random() < 0.12;
        talk.next = t + (pause ? 0.28 + Math.random() * 0.3 : 0.08 + Math.random() * 0.09);
        talk.target = pause ? 0 : 0.2 + Math.random() * 0.75;
      }
      TG.mOpen = Math.max(TG.mOpen, talk.target);
    }
    if (m === 'manual') Object.assign(TG, state.manual);
    // blink
    if (state.auto.blink && m !== 'manual') {
      if (blink.t < 0 && t > blink.next) blink.t = 0;
      if (blink.t >= 0) {
        blink.t += dt;
        const d = 0.16;
        blinkF = blink.t < d / 2 ? 1 - blink.t / (d / 2) : blink.t < d ? (blink.t - d / 2) / (d / 2) : 1;
        if (blink.t >= d) { blink.t = -1; blink.next = t + (Math.random() < 0.15 ? 0.25 : 2.2 + Math.random() * 3.2); }
      }
    } else blinkF = 1;
    // smoothing
    for (const k of KEYS) P[k] += (TG[k] - P[k]) * (1 - Math.exp(-dt * RATE[k]));
    // breathing
    breathV = state.auto.breath ? 0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 3.6) : 0;
    // physics
    const vax = (P.ax - prevAx) / Math.max(dt, 1e-3), vay = (P.ay - prevAy) / Math.max(dt, 1e-3), vbx = (P.bx - prevBx) / Math.max(dt, 1e-3);
    prevAx = P.ax; prevAy = P.ay; prevBx = P.bx;
    const sub = 4, h = Math.min(dt, 0.05) / sub;
    for (let s = 0; s < sub; s++) {
      stepSpring(hairS, -P.ax * 0.18 - P.bx * 0.15 - (P.az / 30), h, -vax * 2.2 - vbx * 1.5);
      stepSpring(hairY, 0, h, -vay * 1.2 - hop.v * 0.04);
      stepSpring(accS, -P.ax * 0.2, h, -vax * 3);
      stepSpring(hop, 0, h);
    }
    neck.dx = P.bx * W * 0.014; neck.dy = -breathV * H * 0.0045 * T.breath + hop.x;
    state.explode += (state.explodeTarget - state.explode) * (1 - Math.exp(-dt * 5));
  }

  function render() {
    computeView();
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const n = parts.length;
    parts.forEach((p, i) => { deform(p); drawPart(p, i, n, 1); });
    // anime convention: brows read through the bangs
    const brows = parts.find((p) => p.role === 'brows');
    if (brows && has('front_hair') && state.explode < 0.05) drawPart(brows, parts.indexOf(brows), n, 0.5);
    updateLabels();
  }

  // ---------------------------------------------------------------- UI
  const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  function applyLang(lang) {
    state.lang = I18N[lang] ? lang : 'en';
    document.documentElement.lang = { zh: 'zh-CN', en: 'en', ja: 'ja' }[state.lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
    $('#char-name').textContent = (M.meta.name && (M.meta.name[state.lang] || M.meta.name.en)) || '';
    $('#char-intro').textContent = (M.meta.intro && (M.meta.intro[state.lang] || M.meta.intro.en)) || '';
    document.querySelectorAll('#langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
    try { localStorage.setItem('l2d-lang', state.lang); } catch (e) { /* private mode */ }
    labelsBuilt = false;
  }
  function setMode(mode, openPanel = true) {
    state.mode = mode;
    document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    $('#panel').classList.toggle('open', mode === 'manual' && openPanel);
  }
  function setExpr(name) {
    state.expr = EXPR[name] ? name : 'normal';
    document.querySelectorAll('#exprs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.expr === state.expr)));
  }
  function setBg(bg) {
    state.bg = bg; document.body.dataset.bg = bg;
    document.querySelectorAll('[data-bg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bg === bg)));
  }
  function toggle(name, on) {
    if (name === 'wire') { state.wire = on ?? !state.wire; $('#btn-wire').setAttribute('aria-pressed', String(state.wire)); }
    if (name === 'layers') { state.explodeTarget = (on ?? state.explodeTarget < 0.5) ? 1 : 0; $('#btn-layers').setAttribute('aria-pressed', String(state.explodeTarget > 0.5)); }
  }

  // layer labels in exploded view
  const labelBox = $('#labels');
  let labelsBuilt = false;
  function updateLabels() {
    if (state.explode < 0.3) { labelBox.hidden = true; return; }
    labelBox.hidden = false;
    if (!labelsBuilt) {
      labelBox.innerHTML = '';
      parts.forEach((p) => { const d = document.createElement('div'); d.className = 'lbl'; d.textContent = t('role_' + p.role) || p.id; labelBox.appendChild(d); p.lbl = d; });
      labelsBuilt = true;
    }
    const n = parts.length;
    parts.forEach((p, i) => {
      const [dx, dy] = explodeOffset(i, n);
      const below = i % 2 === 0;
      const [sx, sy] = toScreen(p.crop.x + p.crop.w / 2 + dx, (below ? p.crop.y + p.crop.h : p.crop.y) + dy);
      const y = below ? sy + 6 : sy - 30;
      p.lbl.style.transform = `translate(${sx}px, ${clamp(y, 4, vh - 30)}px) translateX(-50%)`;
      p.lbl.style.opacity = String(clamp((state.explode - 0.3) / 0.5, 0, 1));
    });
  }

  // sliders
  const SLIDERS = [['ax', -1, 1], ['ay', -1, 1], ['az', -15, 15], ['eyeL', 0, 1.2], ['eyeR', 0, 1.2], ['ebx', -1, 1], ['eby', -1, 1], ['mOpen', 0, 1], ['mForm', -1, 1], ['browY', -1, 1], ['browA', -1, 1], ['cheek', 0, 1]];
  function buildSliders() {
    const host = $('#sliders');
    SLIDERS.forEach(([k, lo, hi]) => {
      const row = document.createElement('label'); row.className = 'srow';
      const name = document.createElement('span'); name.dataset.i18n = 'p_' + k;
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = 0.01; inp.value = ZERO[k]; inp.dataset.k = k;
      inp.addEventListener('input', () => { state.manual[k] = Number(inp.value); if (state.mode !== 'manual') setMode('manual'); });
      inp.addEventListener('dblclick', () => { inp.value = ZERO[k]; state.manual[k] = ZERO[k]; });
      row.append(name, inp); host.appendChild(row);
    });
  }
  function syncSliders() {
    if (state.mode === 'manual') return;
    document.querySelectorAll('#sliders input').forEach((inp) => { inp.value = P[inp.dataset.k].toFixed(2); });
  }

  function onPointer(e) { state.pointer = [e.clientX, e.clientY]; }
  function wire() {
    window.addEventListener('pointermove', onPointer);
    document.addEventListener('pointerleave', () => { state.pointer = null; });
    window.addEventListener('blur', () => { state.pointer = null; });
    canvas.addEventListener('pointerdown', (e) => {
      onPointer(e);
      hop.v -= H * 0.5;
      const pick = ['wink', 'smile', 'surprised', 'shy'][Math.floor(Math.random() * 4)];
      state.reactExpr = pick; state.reactUntil = state.t + 1.3;
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); state.zoom = clamp(state.zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 3); }, { passive: false });
    canvas.addEventListener('dblclick', () => { state.zoom = 1; state.panX = 0; state.panY = 0; });
    document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    document.querySelectorAll('#exprs button').forEach((b) => b.addEventListener('click', () => { setExpr(b.dataset.expr); if (state.mode === 'manual') setMode('follow'); }));
    document.querySelectorAll('#langs button').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.lang)));
    document.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => setBg(b.dataset.bg)));
    $('#btn-wire').addEventListener('click', () => toggle('wire'));
    $('#btn-layers').addEventListener('click', () => toggle('layers'));
    $('#btn-reset').addEventListener('click', () => { state.zoom = 1; state.panX = 0; state.panY = 0; state.manual = {}; setExpr('normal'); setMode('follow'); toggle('wire', false); toggle('layers', false); });
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'w') toggle('wire'); if (e.key === 'e') toggle('layers');
    });
  }

  // ---------------------------------------------------------------- boot
  function pickLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && I18N[q]) return q;
    try { const s = localStorage.getItem('l2d-lang'); if (s && I18N[s]) return s; } catch (e) { /* ignore */ }
    const n = (navigator.language || 'en').toLowerCase();
    return n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en';
  }

  let last = performance.now(), frames = 0, fpsT = 0, sliderT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!api.frozen) update(dt);
    render();
    frames++; fpsT += dt; sliderT += dt;
    if (fpsT >= 0.5) { state.fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; const f = $('#fps'); if (f) f.textContent = state.fps + ' fps'; }
    if (sliderT > 0.1) { syncSliders(); sliderT = 0; }
    requestAnimationFrame(frame);
  }

  // public hooks for QA / recording scripts
  const api = {
    ready: false, frozen: false, state, params: P,
    setParams(obj, opts = {}) {
      setMode('manual', Boolean(opts.panel));
      if (opts.reset) state.manual = {};
      Object.assign(state.manual, obj);
      if (opts.instant) Object.assign(P, ZERO, state.manual);
    },
    headBox() {
      computeView();
      const top = Math.min(L.hairTop, L.head.y), x0 = L.head.x - L.head.w * 0.35, x1 = L.head.x + L.head.w * 1.35;
      const bottom = L.head.y + L.head.h * 1.25;
      const [sx, sy] = toScreen(x0, top - L.head.h * 0.08), [ex, ey] = toScreen(x1, bottom);
      return { x: sx, y: sy, w: ex - sx, h: ey - sy };
    },
    setExpression: setExpr, setMode, setLang: applyLang, setBackground: setBg, toggle,
    setAuto(a) { Object.assign(state.auto, a); },
    pointerAt(x, y) { state.pointer = [x, y]; },
    settle(seconds = 1) { for (let i = 0; i < seconds * 60; i++) update(1 / 60); render(); },
    fps: () => state.fps,
  };
  window.live2d = api;

  // Lite rigs have no open-mouth layer: hide talking instead of faking it with a stretched lip line
  if (!hasOpen) {
    const tb = document.querySelector('#modes [data-mode="talk"]'); if (tb) tb.hidden = true;
    SLIDERS.splice(SLIDERS.findIndex((x) => x[0] === 'mOpen'), 1);
  }
  resize(); buildSliders(); wire();
  applyLang(pickLang()); setBg(new URLSearchParams(location.search).get('bg') || 'studio'); setMode('follow'); setExpr('normal');
  parts.forEach(buildMesh);
  Promise.all(parts.map(loadTex)).then(() => {
    document.body.classList.add('ready');
    api.ready = true;
    requestAnimationFrame((n) => { last = n; requestAnimationFrame(frame); });
  }).catch((e) => { console.error(e); $('#fallback').hidden = false; });
})();
