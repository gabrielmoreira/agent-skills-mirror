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
  const KEYS = ['ax', 'ay', 'az', 'bx', 'bz', 'eyeL', 'eyeR', 'ebx', 'eby', 'browY', 'browA', 'mOpen', 'mForm', 'cheek'];
  const ZERO = { ax: 0, ay: 0, az: 0, bx: 0, bz: 0, eyeL: 1, eyeR: 1, ebx: 0, eby: 0, browY: 0, browA: 0, mOpen: 0, mForm: 0.15, cheek: 0 };
  // user settings (not eased): breathing amplitude, physics strength, hair sway, wind
  const S0 = { breath: 1, physics: 1, hair: 1, wind: 0 };
  const S = Object.assign({}, S0);
  const P = Object.assign({}, ZERO);      // current (smoothed)
  const TG = Object.assign({}, ZERO);     // target
  const RATE = { ax: 7, ay: 7, az: 6, bx: 4, bz: 4, eyeL: 22, eyeR: 22, ebx: 16, eby: 16, browY: 10, browA: 10, mOpen: 24, mForm: 8, cheek: 4 };
  const EXPR = {
    normal: {},
    smile: { eyeL: 0, eyeR: 0, mForm: 1, cheek: 0.55, browY: 0.25 },
    tsun: { browA: 0.55, browY: -0.25, mForm: -0.55, ebx: 0.8, eby: -0.15, cheek: 0.5, az: -5, ax: 0.32, eyeL: 0.82, eyeR: 0.82 },
    wink: { eyeL: 1, eyeR: 0, mForm: 0.7, browY: 0.15, az: 6 },
    surprised: { eyeL: 1.18, eyeR: 1.18, browY: 1, mOpen: 0.55, mForm: -0.1 },
    sleepy: { eyeL: 0.32, eyeR: 0.32, browY: -0.35, mForm: 0, az: -8, ay: -0.2 },
    angry: { browA: 1, browY: -0.55, mForm: -0.8, eyeL: 0.85, eyeR: 0.85 },
    shy: { cheek: 1, eby: -0.6, ebx: 0.55, ay: -0.35, mForm: 0.35, az: 5 },
  };
  const state = {
    mode: 'follow', talking: false, expr: 'normal', lang: 'en', bg: 'dark', wire: false, explode: 0, explodeTarget: 0,
    zoom: 1, panX: 0, panY: 0, pointer: null, reactUntil: 0, reactExpr: null, auto: { blink: true, breath: true, idle: true, physics: true },
    t: 0, fps: 0, manual: {}, pin: {}, motion: null, gust: 0,
  };

  // ---------------------------------------------------------------- physics
  const spring = (k, c) => ({ x: 0, v: 0, k, c });
  const hairS = spring(42, 5.5), hairY = spring(60, 7), hop = spring(120, 9);
  // every swinging part gets its own spring (slightly different stiffness), so strands never move in lockstep
  const SPRING_K = { back_hair: [30, 4.2], front_hair: [46, 5.5], side_lock: [32, 4], hair_tail: [24, 3.4], accessory_head: [64, 5.2], accessory_body: [38, 4.6], arm: [20, 4.4] };
  function stepSpring(s, target, dt, force = 0) {
    const a = -s.k * (s.x - target) - s.c * s.v + force;
    s.v += a * dt; s.x += s.v * dt;
  }
  let prevAx = 0, prevAy = 0, prevBx = 0, prevBz = 0;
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
    const br = T.breath * S.breath;
    let X = x + P.bx * W * 0.014 * t * t + P.bz * W * 0.01 * t;
    let Y = y - breathV * H * 0.0045 * t * br;
    const dx = X - W / 2;
    // twist: one side of the torso widens while the other narrows
    X = W / 2 + dx * (1 + breathV * 0.0035 * t * br + P.bz * 0.035 * t * Math.sign(dx) * Math.min(1, Math.abs(dx) / (W * 0.12)));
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
  function hairSwing(x, y, root, len, gain, sp, phase, o) {
    const w = Math.pow(clamp((y - root) / Math.max(1, len), 0, 1), 1.4);
    const wa = windAmt();
    // a travelling wave down the strand: idle shimmer, stronger flutter in wind
    const wave = Math.sin(state.t * (1.7 + wa * 3.2) + y * (0.012 + wa * 0.01) + phase) * (0.03 + wa * 0.07) * w;
    const sx = sp ? sp.x : hairS.x;
    o[0] = x + (sx + wave) * w * len * 0.2 * gain * T.hairSwing * S.hair;
    o[1] = y - Math.abs(sx) * w * len * 0.02 * S.hair + hairY.x * w * len * 0.04;
  }
  const windAmt = () => (state.auto.physics ? clamp(S.wind + state.gust, 0, 2) : 0);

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
    body: [28, 36], back_hair: [26, 32], front_hair: [28, 28], head_base: [24, 24], eye_white: [24, 8], iris: [20, 10],
    eyes_closed: [16, 6], brows: [16, 4], mouth_closed: [12, 4], mouth_open: [12, 10],
    hair_tail: [10, 30], side_lock: [12, 34], accessory_head: [12, 12], accessory_body: [14, 20], arm: [12, 28],
  };
  const DEPTH = { back_hair: -0.5, head_base: 0, eye_white: 0.55, iris: 0.62, eyes_closed: 0.55, brows: 0.58, mouth_closed: 0.5, mouth_open: 0.5, front_hair: 0.35, hair_tail: -0.25, side_lock: 0.3, accessory_head: 0.25 };
  const ROLE_COLOR = {
    back_hair: [0.55, 0.45, 1], body: [0.3, 0.7, 1], head_base: [1, 0.7, 0.5], eye_white: [0.4, 1, 0.9], iris: [0.2, 0.9, 0.6],
    eyes_closed: [0.6, 1, 0.4], brows: [1, 0.85, 0.3], mouth_closed: [1, 0.4, 0.5], mouth_open: [1, 0.3, 0.3], front_hair: [0.8, 0.5, 1],
    hair_tail: [0.7, 0.6, 1], side_lock: [0.95, 0.55, 1], accessory_head: [1, 0.6, 0.9], accessory_body: [0.5, 0.8, 0.8], arm: [0.35, 0.85, 0.95],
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
    // per-part anchors, visibility and an own spring for swinging parts
    p.top = y; p.len = h; p.visible = true;
    p.phase = (p.z * 1.37 + p.id.length * 0.71) % (Math.PI * 2);
    const sk = SPRING_K[p.role];
    if (sk) { const v = 0.88 + 0.24 * ((p.z * 0.618) % 1); p.spr = spring(sk[0] * v, sk[1]); }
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
    const role = p.role, depth = p.depth ?? DEPTH[role] ?? 0;
    for (let k = 0; k < n; k++) {
      let x = R[2 * k], y = R[2 * k + 1];
      A[k] = 1;
      switch (role) {
        case 'body': bodyXform(x, y, o); out[2 * k] = o[0]; out[2 * k + 1] = o[1]; continue;
        case 'accessory_body': {
          hairSwing(x, y, p.top, p.len, p.swing ?? 1.2, p.spr, p.phase, o); bodyXform(o[0], o[1], o);
          out[2 * k] = o[0]; out[2 * k + 1] = o[1]; continue;
        }
        case 'arm': {
          // rigid pendulum from the shoulder (top centre), lagging behind the body, then the body transform
          const cx = p.crop.x + p.crop.w / 2, cy = p.crop.y;
          const a = (p.spr ? p.spr.x : 0) * 0.07 * (p.swing ?? 1), dx = x - cx, dy = y - cy;
          bodyXform(cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a), o);
          out[2 * k] = o[0]; out[2 * k + 1] = o[1]; continue;
        }
        case 'back_hair': hairSwing(x, y, BR.root, BR.len, p.swing ?? 0.8, p.spr, p.phase, o); x = o[0]; y = o[1]; break;
        case 'front_hair': hairSwing(x, y, FR.root, FR.len, p.swing ?? 1, p.spr, p.phase, o); x = o[0]; y = o[1]; break;
        case 'hair_tail': hairSwing(x, y, p.top, p.len, p.swing ?? 1.6, p.spr, p.phase, o); x = o[0]; y = o[1]; break;
        case 'side_lock': hairSwing(x, y, p.top + p.len * 0.04, p.len, p.swing ?? 1.35, p.spr, p.phase, o); x = o[0]; y = o[1]; break;
        case 'accessory_head': {
          const cx = p.crop.x + p.crop.w / 2, cy = p.crop.y + p.crop.h;
          const a = (p.spr ? p.spr.x : 0) * 0.12 * (p.swing ?? 1), dx = x - cx, dy = y - cy;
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
      headXform(x, y, depth, o, role === 'back_hair' || role === 'front_hair' || role === 'hair_tail' || role === 'side_lock');
      out[2 * k] = o[0]; out[2 * k + 1] = o[1];
    }
  }

  // ---------------------------------------------------------------- view + draw
  let dpr = 1, vw = 1, vh = 1, base = 1, ox = 0, oy = 0, insetL = 0, insetR = 0, insetT = 0;
  const NARROW = 960;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
    gl.viewport(0, 0, canvas.width, canvas.height);
    // desktop: the character sits in the space between the two side panels, below the toolbar
    if (vw > NARROW) {
      insetL = $('#left').getBoundingClientRect().right + 8;
      insetR = vw - $('#right').getBoundingClientRect().left + 8;
      insetT = 56;
    } else { insetL = insetR = insetT = 0; }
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
    const aw = Math.max(200, vw - insetL - insetR), ah = vh - insetT;
    const fit = Math.min(aw / W, ah / H);
    base = fit * state.zoom * ex;
    ox = insetL + aw / 2 - (W / 2) * base + state.panX;
    oy = vh - H * base + state.panY - (ah - H * base) * 0.5 * state.explode;
  }
  function viewFor(dx, dy) {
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
    const k = i - (n - 1) / 2, f = Math.min(1, 11 / n);
    return [k * W * 0.17 * f * state.explode, -k * H * 0.075 * f * state.explode];
  }
  function drawPart(p, i, n, alphaMul) {
    const [dx, dy] = explodeOffset(i, n);
    gl.useProgram(prog);
    gl.uniform4fv(uni.uView, viewFor(dx, dy));
    gl.bindBuffer(gl.ARRAY_BUFFER, p.bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, p.bA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.alpha);
    bindAttr(loc.aPos, p.bPos, 2); bindAttr(loc.aUV, p.bUV, 2); bindAttr(loc.aRest, p.bRest, 2); bindAttr(loc.aA, p.bA, 1);
    const useMask = p.role === 'iris' && eyeWhitePart && eyeWhitePart.visible && state.explode < 0.05;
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

  // ---------------------------------------------------------------- motions
  const MOTIONS = {
    nod: { dur: 1.5, apply(u) { const e = Math.max(0, Math.sin(u * Math.PI * 4)) * (1 - u * 0.45); TG.ay -= 0.6 * e; TG.eby -= 0.25 * e; TG.mForm += 0.3 * e; } },
    tilt: { dur: 2.4, apply(u) { const e = Math.pow(Math.sin(Math.PI * u), 0.7); TG.az += 13 * e; TG.ax += 0.12 * e; TG.ebx += 0.3 * e; TG.mForm += 0.35 * e; TG.browY += 0.25 * e; } },
    breeze: { dur: 5.5, apply(u) { const e = Math.pow(Math.sin(Math.PI * u), 0.8); state.gust = 1.25 * e; TG.az += 2.5 * e; TG.eyeL -= 0.12 * e; TG.eyeR -= 0.12 * e; TG.mForm += 0.4 * e; } },
    hop: { dur: 1.1, apply(u) { const e = Math.sin(Math.PI * u); TG.mForm += 0.8 * e; TG.cheek += 0.3 * e; } },
  };

  // ---------------------------------------------------------------- update loop
  let blinkF = 1;
  function update(dt) {
    state.t += dt;
    const t = state.t;
    const def = EXPR[state.expr] || {};
    const ex = Object.assign({}, ZERO, def);
    if (state.reactExpr && t < state.reactUntil) Object.assign(ex, EXPR[state.reactExpr]);
    else state.reactExpr = null;
    Object.assign(TG, ex);
    const m = state.mode;
    if (m === 'follow' && state.pointer) {
      const [hx, hy] = toScreen(hc.x, hc.y);
      const nx = clamp((state.pointer[0] - hx) / (vw * 0.42), -1, 1), ny = clamp((hy - state.pointer[1]) / (vh * 0.42), -1, 1);
      TG.ax = clamp(nx * 0.9 + (def.ax || 0), -1, 1); TG.ay = ny + (ex.ay || 0);
      TG.ebx = 'ebx' in def ? def.ebx : clamp(nx * 1.3, -1, 1); TG.eby = 'eby' in def ? def.eby : clamp(ny * 1.3, -1, 1);
      TG.az = (ex.az || 0) - nx * 3; TG.bx = nx * 0.4; TG.bz = nx * 0.22;
    } else if (m === 'idle' || (m === 'follow' && !state.pointer)) {
      const amp = m === 'follow' ? 0.35 : 1;
      TG.ax = amp * (0.35 * Math.sin(t * 0.37) + 0.12 * Math.sin(t * 0.91 + 1)) + (def.ax || 0);
      TG.ay = amp * 0.18 * Math.sin(t * 0.29 + 2) + (ex.ay || 0);
      TG.az = amp * 4 * Math.sin(t * 0.23) + (ex.az || 0);
      TG.bx = TG.ax * 0.45; TG.bz = amp * 0.3 * Math.sin(t * 0.19 + 1);
      if (t > look.next) { look.next = t + 1.2 + Math.random() * 2.2; look.x = (Math.random() * 2 - 1) * 0.7; look.y = (Math.random() * 2 - 1) * 0.45; }
      if (!('ebx' in def)) { TG.ebx = look.x * amp + TG.ax * 0.5; TG.eby = look.y * amp + TG.ay * 0.5; }
    }
    if (state.talking && m !== 'manual') {
      if (t > talk.next) {
        const pause = Math.random() < 0.12;
        talk.next = t + (pause ? 0.28 + Math.random() * 0.3 : 0.08 + Math.random() * 0.09);
        talk.target = pause ? 0 : 0.2 + Math.random() * 0.75;
        talk.form = Math.random() * 0.8 - 0.2;
      }
      TG.mOpen = Math.max(TG.mOpen, talk.target);
      TG.mForm += (talk.form || 0) * 0.5;
      TG.ay += 0.07 * Math.sin(t * 5.3); TG.browY += 0.15 * Math.max(0, Math.sin(t * 2.1));
    }
    state.gust = 0;
    if (state.motion) {
      const mo = MOTIONS[state.motion.name], u = (t - state.motion.t0) / mo.dur;
      if (u >= 1) { state.motion = null; markMotions(); } else mo.apply(u);
    }
    if (m === 'manual') Object.assign(TG, state.manual);
    Object.assign(TG, state.pin);
    // blink (not while an eye slider is pinned)
    if (state.auto.blink && m !== 'manual' && !('eyeL' in state.pin) && !('eyeR' in state.pin)) {
      if (blink.t < 0 && t > blink.next) blink.t = 0;
      if (blink.t >= 0) {
        blink.t += dt;
        const d = 0.16;
        blinkF = blink.t < d / 2 ? 1 - blink.t / (d / 2) : blink.t < d ? (blink.t - d / 2) / (d / 2) : 1;
        if (blink.t >= d) { blink.t = -1; blink.next = t + (Math.random() < 0.15 ? 0.25 : 2.2 + Math.random() * 3.2); }
      }
    } else blinkF = 1;
    for (const k of KEYS) P[k] += (TG[k] - P[k]) * (1 - Math.exp(-dt * RATE[k]));
    breathV = state.auto.breath ? 0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 3.6) : 0;
    // physics: one spring per swinging part, driven by head/body velocity, hop and wind
    const inv = 1 / Math.max(dt, 1e-3);
    const vax = (P.ax - prevAx) * inv, vay = (P.ay - prevAy) * inv, vbx = (P.bx - prevBx) * inv, vbz = (P.bz - prevBz) * inv;
    prevAx = P.ax; prevAy = P.ay; prevBx = P.bx; prevBz = P.bz;
    const on = state.auto.physics, ph = on ? S.physics : 0, wa = windAmt();
    const sub = 4, h = Math.min(dt, 0.05) / sub;
    const hairT = -(P.ax * 0.18 + P.bx * 0.15 + P.az / 30 + P.bz * 0.12);
    for (let s = 0; s < sub; s++) {
      const hopF = hop.v / H;
      stepSpring(hairS, hairT, h, (-vax * 2.2 - vbx * 1.5) * ph);
      stepSpring(hairY, 0, h, (-vay * 1.2 - hopF * 64) * ph);
      stepSpring(hop, 0, h);
      for (const p of parts) {
        const sp = p.spr; if (!sp) continue;
        if (!on) { sp.x *= 0.85; sp.v = 0; continue; }
        const gust = wa * sp.k * 0.22 * (0.65 + 0.35 * Math.sin(t * 1.9 + p.phase) + 0.2 * Math.sin(t * 4.3 + p.phase * 1.7));
        if (p.role === 'arm') {
          const side = p.crop.x + p.crop.w / 2 < W / 2 ? 1 : -1;
          stepSpring(sp, -(P.bx * 0.35 + P.bz * 0.25 * side), h, (-vbx * 1.6 - vbz * 1.1 * side - hopF * 6 * side) * ph + gust * 0.15);
        } else if (p.role === 'accessory_head') {
          stepSpring(sp, -P.ax * 0.2 - P.az / 45, h, (-vax * 3 - hopF * 18) * ph + gust * 0.6);
        } else {
          stepSpring(sp, hairT, h, (-vax * 2.2 - vbx * 1.5 - vbz * 1.2) * ph + gust);
        }
      }
    }
    if (!on) { hairS.x *= 0.85; hairY.x *= 0.85; }
    neck.dx = P.bx * W * 0.014 + P.bz * W * 0.01; neck.dy = -breathV * H * 0.0045 * T.breath * S.breath + hop.x;
    state.explode += (state.explodeTarget - state.explode) * (1 - Math.exp(-dt * 5));
  }

  function render() {
    computeView();
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const n = parts.length;
    parts.forEach((p, i) => { if (!p.visible) return; deform(p); drawPart(p, i, n, 1); });
    // anime convention: brows read through the bangs
    const brows = parts.find((p) => p.role === 'brows');
    const fh = parts.find((p) => p.role === 'front_hair');
    if (brows && brows.visible && fh && fh.visible && state.explode < 0.05) drawPart(brows, parts.indexOf(brows), n, 0.5);
    updateLabels();
  }

  // ---------------------------------------------------------------- UI
  const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  const partName = (p) => (p.label && (p.label[state.lang] || p.label.en)) || t('role_' + p.role);
  const BGS = ['dark', 'studio', 'green', 'clear'];
  function applyLang(lang) {
    state.lang = I18N[lang] ? lang : 'en';
    document.documentElement.lang = { zh: 'zh-CN', en: 'en', ja: 'ja' }[state.lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $('#char-name').textContent = (M.meta.name && (M.meta.name[state.lang] || M.meta.name.en)) || '';
    $('#char-intro').textContent = (M.meta.intro && (M.meta.intro[state.lang] || M.meta.intro.en)) || '';
    document.querySelectorAll('#langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
    document.querySelectorAll('.layer span').forEach((s) => { s.textContent = partName(parts.find((p) => p.id === s.dataset.id)); });
    $('#btn-bg').textContent = `${t('tb_bg')}: ${t('bg_' + state.bg)}`;
    try { localStorage.setItem('l2d-lang', state.lang); } catch (e) { /* private mode */ }
    labelsBuilt = false;
  }
  function markToolbar() {
    const on = { follow: state.mode === 'follow', blink: state.auto.blink, breath: state.auto.breath, physics: state.auto.physics, wire: state.wire, layers: state.explodeTarget > 0.5 };
    document.querySelectorAll('#toolbar [data-act]').forEach((b) => { if (b.dataset.act in on) b.setAttribute('aria-pressed', String(on[b.dataset.act])); });
  }
  function markMotions() {
    document.querySelectorAll('#motions button').forEach((b) => {
      const n = b.dataset.motion;
      b.classList.toggle('playing', n === 'talk' ? state.talking : Boolean(state.motion && state.motion.name === n));
      b.setAttribute('aria-pressed', String(n === 'talk' && state.talking));
    });
  }
  function setMode(mode) {
    // kept for scripts: follow / idle / talk / manual
    if (mode === 'talk') { state.mode = 'idle'; state.talking = true; }
    else { state.mode = mode; if (mode !== 'manual') state.talking = false; }
    markToolbar(); markMotions();
  }
  function setExpr(name) {
    state.expr = EXPR[name] ? name : 'normal';
    document.querySelectorAll('#exprs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.expr === state.expr)));
  }
  function setBg(bg) {
    state.bg = BGS.includes(bg) ? bg : 'dark'; document.body.dataset.bg = state.bg;
    $('#btn-bg').textContent = `${t('tb_bg')}: ${t('bg_' + state.bg)}`;
  }
  function toggle(name, on) {
    if (name === 'wire') state.wire = on ?? !state.wire;
    if (name === 'layers') state.explodeTarget = (on ?? state.explodeTarget < 0.5) ? 1 : 0;
    if (name in state.auto) state.auto[name] = on ?? !state.auto[name];
    markToolbar();
  }
  function playMotion(name) {
    if (name === 'talk') { state.talking = !state.talking; if (state.mode === 'manual') state.mode = 'follow'; }
    else if (MOTIONS[name]) {
      state.motion = { name, t0: state.t };
      if (name === 'hop') hop.v -= H * 0.55;
    }
    markMotions();
  }
  function setPart(id, on) {
    const p = parts.find((q) => q.id === id); if (!p) return;
    p.visible = on ?? !p.visible;
    const row = document.querySelector(`.layer[data-id="${id}"]`);
    if (row) { row.classList.toggle('off', !p.visible); row.querySelector('input').checked = p.visible; }
  }
  function resetAll() {
    state.pin = {}; state.manual = {}; Object.assign(S, S0); state.motion = null; state.talking = false;
    setExpr('normal'); setMode('follow');
    parts.forEach((p) => setPart(p.id, true));
    document.querySelectorAll('.srow').forEach((r) => r.classList.remove('pinned'));
  }

  // layer labels in exploded view
  const labelBox = $('#labels');
  let labelsBuilt = false;
  function updateLabels() {
    if (state.explode < 0.3) { labelBox.hidden = true; return; }
    labelBox.hidden = false;
    if (!labelsBuilt) {
      labelBox.innerHTML = '';
      parts.forEach((p) => { const d = document.createElement('div'); d.className = 'lbl'; d.textContent = partName(p); labelBox.appendChild(d); p.lbl = d; });
      labelsBuilt = true;
    }
    const n = parts.length, placed = [];
    parts.forEach((p, i) => {
      const [dx, dy] = explodeOffset(i, n);
      const below = i % 2 === 0;
      const [sx, sy] = toScreen(p.crop.x + p.crop.w / 2 + dx, (below ? p.crop.y + p.crop.h : p.crop.y) + dy);
      let y = clamp(below ? sy + 6 : sy - 30, 4, vh - 30);
      // greedy de-overlap: many small face parts sit close together
      const w = p.lbl.offsetWidth || 90, hgt = 26;
      for (let guard = 0; guard < 20; guard++) {
        const hit = placed.find((b) => Math.abs(b.x - sx) < (b.w + w) / 2 + 4 && Math.abs(b.y - y) < hgt);
        if (!hit) break;
        y = below ? hit.y + hgt : hit.y - hgt;
      }
      placed.push({ x: sx, y, w });
      p.lbl.style.transform = `translate(${sx}px, ${clamp(y, 4, vh - 30)}px) translateX(-50%)`;
      p.lbl.style.opacity = p.visible ? String(clamp((state.explode - 0.3) / 0.5, 0, 1)) : '0';
    });
  }

  // parameter panel: grouped sliders that show live values; dragging one pins that parameter
  const GROUPS = [
    ['g_angle', [['ax', -1, 1], ['ay', -1, 1], ['az', -15, 15]]],
    ['g_face', [['eyeL', 0, 1.2], ['eyeR', 0, 1.2], ['ebx', -1, 1], ['eby', -1, 1], ['browY', -1, 1], ['browA', -1, 1], ['mOpen', 0, 1], ['mForm', -1, 1], ['cheek', 0, 1]]],
    ['g_body', [['bx', -1, 1], ['bz', -1, 1], ['s:breath', 0, 2], ['s:physics', 0, 2], ['s:hair', 0, 2], ['s:wind', 0, 1.5]]],
  ];
  const rows = [];
  function buildPanel() {
    const host = $('#params');
    for (const [title, list] of GROUPS) {
      const g = document.createElement('section'); g.className = 'pgroup';
      const h = document.createElement('h3'); h.dataset.i18n = title; g.appendChild(h);
      for (const [key, lo, hi] of list) {
        if (key === 'mOpen' && !hasOpen) continue;
        const setting = key.startsWith('s:'), k = setting ? key.slice(2) : key;
        const row = document.createElement('label'); row.className = 'srow';
        const name = document.createElement('span'); name.dataset.i18n = setting ? 's_' + k : 'p_' + k;
        const inp = document.createElement('input'); inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = 0.01;
        const out = document.createElement('output');
        const r = { k, setting, lo, hi, inp, out, row, active: false };
        inp.addEventListener('pointerdown', () => { r.active = true; });
        window.addEventListener('pointerup', () => { r.active = false; });
        inp.addEventListener('input', () => {
          const val = Number(inp.value);
          if (setting) S[k] = val;
          else { state.pin[k] = val; row.classList.add('pinned'); if (state.mode === 'manual') state.manual[k] = val; }
          paint(r, val);
        });
        row.addEventListener('dblclick', () => { if (setting) S[k] = S0[k]; else { delete state.pin[k]; row.classList.remove('pinned'); } });
        row.append(name, inp, out); g.appendChild(row); rows.push(r);
      }
      host.appendChild(g);
    }
    const g = document.createElement('section'); g.className = 'pgroup';
    const h = document.createElement('h3'); h.dataset.i18n = 'g_parts'; g.appendChild(h);
    parts.slice().reverse().forEach((p) => {
      const row = document.createElement('label'); row.className = 'layer'; row.dataset.id = p.id;
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = true;
      cb.addEventListener('change', () => setPart(p.id, cb.checked));
      const name = document.createElement('span'); name.dataset.id = p.id;
      const size = document.createElement('small'); size.textContent = `${Math.round(p.crop.w)}×${Math.round(p.crop.h)}`;
      row.append(cb, name, size); g.appendChild(row);
    });
    host.appendChild(g);
  }
  function paint(r, val) {
    r.out.textContent = r.k === 'az' ? val.toFixed(1) : val.toFixed(2);
    r.inp.style.setProperty('--f', `${((val - r.lo) / (r.hi - r.lo)) * 100}%`);
  }
  function syncPanel() {
    for (const r of rows) {
      if (r.active) continue;
      const val = r.setting ? S[r.k] : r.k === 'eyeL' || r.k === 'eyeR' ? P[r.k] * blinkF : P[r.k];
      r.inp.value = val; paint(r, val);
    }
  }

  function onPointer(e) { state.pointer = [e.clientX, e.clientY]; }
  let pan = null;
  function wire() {
    window.addEventListener('pointermove', (e) => {
      if (pan) { state.panX = pan.px + e.clientX - pan.x; state.panY = pan.py + e.clientY - pan.y; return; }
      onPointer(e);
    });
    document.addEventListener('pointerleave', () => { state.pointer = null; });
    window.addEventListener('blur', () => { state.pointer = null; });
    window.addEventListener('pointerup', () => { pan = null; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 2) { pan = { x: e.clientX, y: e.clientY, px: state.panX, py: state.panY }; return; }
      onPointer(e);
      hop.v -= H * 0.5;
      const pick = ['wink', 'smile', 'surprised', 'shy'][Math.floor(Math.random() * 4)];
      state.reactExpr = pick; state.reactUntil = state.t + 1.3;
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); state.zoom = clamp(state.zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 3); }, { passive: false });
    canvas.addEventListener('dblclick', () => { state.zoom = 1; state.panX = 0; state.panY = 0; });
    document.querySelectorAll('#exprs button').forEach((b) => b.addEventListener('click', () => { setExpr(b.dataset.expr); if (state.mode === 'manual') setMode('follow'); }));
    document.querySelectorAll('#motions button').forEach((b) => b.addEventListener('click', () => playMotion(b.dataset.motion)));
    document.querySelectorAll('#langs button').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.lang)));
    document.querySelectorAll('#toolbar [data-act]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.act;
      if (a === 'follow') setMode(state.mode === 'follow' ? 'idle' : 'follow');
      else if (a === 'bg') setBg(BGS[(BGS.indexOf(state.bg) + 1) % BGS.length]);
      else if (a === 'view') { state.zoom = 1; state.panX = 0; state.panY = 0; }
      else toggle(a);
    }));
    $('#btn-preset').addEventListener('click', resetAll);
    $('#mtoggle').addEventListener('click', () => $('#right').classList.toggle('open'));
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'w') toggle('wire'); if (e.key === 'e') toggle('layers');
      if (e.key === ' ') { e.preventDefault(); playMotion('hop'); }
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
    if (fpsT >= 0.5) { state.fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; $('#fps').textContent = state.fps + ' FPS'; }
    if (sliderT > 0.08) { syncPanel(); sliderT = 0; }
    requestAnimationFrame(frame);
  }

  // public hooks for QA / recording scripts
  const api = {
    ready: false, frozen: false, state, params: P, settings: S,
    setParams(obj, opts = {}) {
      setMode('manual');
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
    playMotion, setPart, reset: resetAll,
    setSetting(k, val) { if (k in S) S[k] = val; },
    pin(obj) { Object.assign(state.pin, obj); },
    setAuto(a) { Object.assign(state.auto, a); markToolbar(); },
    pointerAt(x, y) { state.pointer = [x, y]; },
    settle(seconds = 1) { for (let i = 0; i < seconds * 60; i++) update(1 / 60); render(); syncPanel(); },
    fps: () => state.fps,
  };
  window.live2d = api;

  // Lite rigs have no open-mouth layer: hide talking instead of faking it with a stretched lip line
  if (!hasOpen) { const tb = document.querySelector('#motions [data-motion="talk"]'); if (tb) tb.hidden = true; }
  parts.forEach(buildMesh);
  buildPanel(); resize(); wire();
  setBg(new URLSearchParams(location.search).get('bg') || 'dark');
  applyLang(pickLang()); setMode('follow'); setExpr('normal');
  Promise.all(parts.map(loadTex)).then(() => {
    document.body.classList.add('ready');
    api.ready = true;
    requestAnimationFrame((n) => { last = n; requestAnimationFrame(frame); });
  }).catch((e) => { console.error(e); $('#fallback').hidden = false; });
})();
