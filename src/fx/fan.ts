import { GLSL_VIRIDIS, viridis } from './viridis';
import { MAX_OBS, Posterior, SPIN, TERMS, rng, sampleCoefficients } from './posterior';
import { isCalm, openGl } from './pace';

/* Draws the fan of futures. WebGL2 first, a still 2D version when that is unavailable. */

/** Everything in CSS pixels, measured from the top-left of the canvas */
export interface FanLayout {
  w: number;
  h: number;
  nowX: number;
  nowY: number;
  /** horizontal length of the forecast */
  len: number;
  /** how far the average climbs by the horizon */
  rise: number;
  /** one standard deviation at the horizon */
  amp: number;
  /** how far below "now" the history starts (drawn as SVG by the hero, which needs the same numbers) */
  drop: number;
}

export interface FanState {
  time: number;
  /** 0 → 1: the fan opens */
  open: number;
  /** 0 → 1: the camera turns from the front of the chart to looking along the time axis */
  flight: number;
  dark: boolean;
  obs: { y: number }[];
}

export interface Fan {
  posterior: Posterior;
  /** the plain 2D version: no camera, and too slow to redraw on every frame */
  flat: boolean;
  resize(l: FanLayout, dpr: number): void;
  /** call after `posterior.update` */
  sync(): void;
  draw(s: FanState): void;
  destroy(): void;
}

const STEPS = 112;
const HIST = 160;

/** The past: −1 (left edge) → 0 (now). A seeded random walk, pinned at both ends. */
const HISTORY = (() => {
  const r = rng(518);
  const walk = [0];
  for (let i = 1; i < HIST; i++) walk.push(walk[i - 1] + (r() + r() + r() - 1.5) * 0.085);
  const end = walk[HIST - 1];
  return walk.map((v, i) => {
    const u = i / (HIST - 1);
    return -Math.pow(1 - u, 1.15) + (v - end * u) * 0.95;
  });
})();

/** Pixel offset below "now" at position u (0 = left edge, 1 = now) */
export function historyDrop(u: number, l: FanLayout) {
  const x = Math.min(1, Math.max(0, u)) * (HIST - 1);
  const i = Math.min(HIST - 2, Math.floor(x));
  return -(HISTORY[i] + (HISTORY[i + 1] - HISTORY[i]) * (x - i)) * l.drop;
}

export function historyPath(l: FanLayout) {
  const n = Math.min(HIST - 1, Math.max(24, Math.round(l.nowX / 4)));
  return Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${((i / n) * l.nowX).toFixed(1)},${(l.nowY + historyDrop(i / n, l)).toFixed(1)}`).join('');
}

/* ─── Small matrix kit ─────────────────────────────────────── */

type V3 = [number, number, number];
const norm = ([x, y, z]: V3): V3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** projection × view, column-major */
export function viewProjection(eye: V3, forward: V3, up: V3, fov: number, aspect: number) {
  const f = norm(forward);
  const s = norm(cross(f, up));
  const u = cross(s, f);
  const t = 1 / Math.tan(fov / 2);
  const near = 0.004, far = 30;
  const a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
  const sx = t / aspect;
  const es = -dot(s, eye), eu = -dot(u, eye), ef = dot(f, eye);
  return new Float32Array([
    s[0] * sx, u[0] * t, -f[0] * a, f[0],
    s[1] * sx, u[1] * t, -f[1] * a, f[1],
    s[2] * sx, u[2] * t, -f[2] * a, f[2],
    es * sx, eu * t, ef * a + b, -ef,
  ]);
}

const FOV = (40 * Math.PI) / 180;
const REST = 0.5 / Math.tan(FOV / 2); // distance at which 1 world unit = canvas height
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

function camera(l: FanLayout, flight: number) {
  const e = smooth(flight);
  const axis = norm([l.len / l.h, l.rise / l.h, 0]);
  const L = Math.hypot(l.len, l.rise) / l.h;
  const yaw = (e * Math.PI) / 2;
  const f = norm([Math.sin(yaw) * axis[0], Math.sin(yaw) * axis[1], -Math.cos(yaw)]);
  const along = mix(0, 0.16 * L, e * e);
  const back = mix(REST, 0.03, Math.pow(e, 0.62)); // close in early so the fan always fills the screen
  const eye: V3 = [axis[0] * along - f[0] * back, axis[1] * along - f[1] * back, -f[2] * back];
  const roll = Math.sin(Math.PI * flight) * 0.22;
  return {
    vp: viewProjection(eye, f, [Math.sin(roll), Math.cos(roll), 0], mix(FOV, 1.35, e * e * e), l.w / l.h), // widen the lens late, once inside
    shift: [((2 * l.nowX) / l.w - 1) * (1 - e), (1 - (2 * l.nowY) / l.h) * (1 - e)],
  };
}

/* ─── Shaders ──────────────────────────────────────────────── */

const THREADS_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 b0; layout(location=1) in vec4 b1; layout(location=2) in vec4 b2; // basis at this step
layout(location=3) in vec4 m;  // time, mean, sd, c4
layout(location=4) in vec4 c;  // c0..c3
layout(location=5) in vec4 p0; layout(location=6) in vec4 p1; layout(location=7) in vec4 p2; // (R, phase) pairs
layout(location=8) in vec4 p3; layout(location=9) in vec4 p4; layout(location=10) in vec4 p5;
uniform mat4 u_vp; uniform vec2 u_shift; uniform vec3 u_world; // len, rise, amp
uniform float u_time, u_open, u_flight, u_dark, u_gain;
uniform vec4 u_spin[3]; uniform vec4 u_b[${MAX_OBS * 3}]; uniform float u_y[${MAX_OBS}]; uniform int u_n;
out vec4 v_col;
${GLSL_VIRIDIS}
void main(){
  vec4 a0 = vec4(p0.yw, p1.yw) + u_time*u_spin[0], r0 = vec4(p0.xz, p1.xz);
  vec4 a1 = vec4(p2.yw, p3.yw) + u_time*u_spin[1], r1 = vec4(p2.xz, p3.xz);
  vec4 a2 = vec4(p4.yw, p5.yw) + u_time*u_spin[2], r2 = vec4(p4.xz, p5.xz);
  vec4 y0 = r0*cos(a0), y1 = r1*cos(a1), y2 = r2*cos(a2);
  vec4 z0 = r0*sin(a0), z1 = r1*sin(a1), z2 = r2*sin(a2);
  float fy = dot(y0,b0)+dot(y1,b1)+dot(y2,b2);
  float fz = dot(z0,b0)+dot(z1,b1)+dot(z2,b2);
  for (int i=0; i<u_n; i++){
    float ci = i < 4 ? c[i] : m.w;
    fy += ci*(u_y[i] - dot(y0,u_b[i*3]) - dot(y1,u_b[i*3+1]) - dot(y2,u_b[i*3+2]));
    fz -= ci*(dot(z0,u_b[i*3]) + dot(z1,u_b[i*3+1]) + dot(z2,u_b[i*3+2]));
  }
  float t = m.x, sd = max(m.z, .035);
  float dy = fy - m.y;
  float like = exp(-.5*(dy*dy + u_flight*fz*fz)/(sd*sd));
  float spread = u_open*(2.-u_open);
  float run = t*(1. + 3.*u_flight*u_flight);               // stretch time in flight so the paths stream past
  vec4 pos = u_vp * vec4(run*u_world.x, run*u_world.y + u_world.z*fy*spread, u_world.z*fz*spread, 1.);
  pos.xy += u_shift*pos.w;
  gl_Position = pos;

  // comets: a bright head with a short tail, on about one path in ten
  float who = fract(p0.y*7.31 + p1.x*3.7);
  float gap = fract(u_time*(.05 + .07*fract(who*13.)) + who*9.)*1.2 - t;
  float pulse = step(.9, who) * (gap > 0. ? exp(-gap*34.) : exp(gap*260.)) * smoothstep(0.,.08,t);
  float back = t - (1. - fract(u_time*(.12 + .1*fract(who*17.)) + who*5.));  // in flight, more of them rush towards the viewer
  pulse += u_flight * step(.55, who) * step(who, .9) * (back > 0. ? exp(-back*40.) : exp(back*300.));

  float head = smoothstep(0., .16, u_open*1.16 - t);
  float root = mix(mix(.28, 1., smoothstep(0., .22, t)), 1., u_flight);  // all paths share one pixel near "now"
  float depth = mix(1., clamp(2.5 - pos.w*1.1, .3, 2.3), u_flight);
  float a = u_gain * head * depth * root;
  if (u_dark > .5) {
    vec3 col = viridis(.06 + .94*like) * (.45 + .9*like) * a + vec3(1.,.95,.7)*pulse*a*4.;
    v_col = vec4(col, 0.);                                  // premultiplied with alpha 0 = pure light
  } else {
    a *= 2.1*(.35 + .75*like) + pulse*5.;
    vec3 col = viridis(.74*(1.-like));
    v_col = vec4(col*a, a);
  }
}`;

const THREADS_FS = `#version 300 es
precision mediump float; in vec4 v_col; out vec4 o; void main(){ o = v_col; }`;

const RIBBON_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 p;   // xyz, distance along the line in px
layout(location=1) in vec3 q;   // a neighbouring point, for the direction
layout(location=2) in vec2 s;   // side, +1 when q is ahead / -1 when behind
uniform mat4 u_vp; uniform vec2 u_shift, u_px;
out vec2 v;
void main(){
  vec4 a = u_vp*vec4(p.xyz,1.), b = u_vp*vec4(q,1.);
  a.xy += u_shift*a.w; b.xy += u_shift*b.w;
  vec2 d = (b.xy/b.w - a.xy/a.w)*s.y*u_px;
  d = length(d) > 1e-5 ? normalize(d) : vec2(1.,0.);
  a.xy += vec2(-d.y, d.x)*s.x*2./u_px*a.w;
  gl_Position = a; v = vec2(s.x*2., p.w);
}`;

const RIBBON_FS = `#version 300 es
precision highp float;
in vec2 v; uniform vec4 u_col; uniform float u_end; out vec4 o;
void main(){
  float a = 1. - smoothstep(.35, 1.45, abs(v.x));
  a *= smoothstep(.42, .55, abs(fract(v.y/13.)-.5)*2.);
  a *= u_col.a * (1. - smoothstep(u_end-24., u_end, v.y));
  o = vec4(u_col.rgb*a, a);
}`;

/* ─── WebGL2 ───────────────────────────────────────────────── */

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'shader link failed');
  }
  const cache = new Map<string, WebGLUniformLocation | null>();
  const u = (n: string) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)!; };
  return { p, u };
}

/** Triangle strip for a polyline: 9 floats per vertex, 2 vertices per point */
function ribbon(points: V3[], scale: number) {
  const out = new Float32Array(points.length * 18);
  let run = 0;
  points.forEach((a, i) => {
    const ahead = i < points.length - 1;
    const b = ahead ? points[i + 1] : points[i - 1];
    if (i) run += Math.hypot(a[0] - points[i - 1][0], a[1] - points[i - 1][1]) * scale;
    for (const [n, side] of [[0, -1], [1, 1]]) out.set([a[0], a[1], a[2], run, b[0], b[1], b[2], side, ahead ? 1 : -1], (i * 2 + n) * 9);
  });
  return { data: out, length: run };
}

function createGl(canvas: HTMLCanvasElement, paths: number): Fan | null {
  const gl = openGl(canvas, true);
  if (!gl) return null;
  if (isCalm()) paths = Math.round(paths * 0.6);

  const threads = program(gl, THREADS_VS, THREADS_FS);
  const lines = program(gl, RIBBON_VS, RIBBON_FS);
  const posterior = new Posterior(STEPS);

  // Threads
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const attr = (loc: number, size: number, stride: number, offset: number, div: number) => {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(loc, div);
  };
  const basisBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, basisBuf);
  gl.bufferData(gl.ARRAY_BUFFER, posterior.basis, gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) attr(i, 4, TERMS, i * 4, 0);
  const postData = new Float32Array(STEPS * 8);
  const postBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, postBuf);
  gl.bufferData(gl.ARRAY_BUFFER, postData, gl.DYNAMIC_DRAW);
  attr(3, 4, 8, 0, 0);
  attr(4, 4, 8, 4, 0);
  const pathBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, pathBuf);
  gl.bufferData(gl.ARRAY_BUFFER, sampleCoefficients(paths), gl.STATIC_DRAW);
  for (let i = 0; i < 6; i++) attr(5 + i, 4, TERMS * 2, i * 4, 1);

  // The average, as a dashed ribbon
  const avg = { v: gl.createVertexArray(), b: gl.createBuffer(), length: 0 };
  gl.bindVertexArray(avg.v);
  gl.bindBuffer(gl.ARRAY_BUFFER, avg.b);
  attr(0, 4, 9, 0, 0);
  attr(1, 3, 9, 4, 0);
  attr(2, 2, 9, 7, 0);

  let l: FanLayout | null = null;
  let ratio = 1;
  const spin = new Float32Array(SPIN);

  const sync = () => {
    if (!l) return;
    const { t, mean, sd, coef } = posterior;
    for (let j = 0; j < STEPS; j++) {
      postData.set([t[j], mean[j], sd[j], coef[j * MAX_OBS + 4]], j * 8);
      for (let i = 0; i < 4; i++) postData[j * 8 + 4 + i] = coef[j * MAX_OBS + i];
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, postBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, postData);
    const L = l;
    const r = ribbon(Array.from({ length: STEPS }, (_, j): V3 => [(t[j] * L.len) / L.h, (t[j] * L.rise + L.amp * mean[j]) / L.h, 0]), L.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, avg.b);
    gl.bufferData(gl.ARRAY_BUFFER, r.data, gl.DYNAMIC_DRAW);
    avg.length = r.length;
  };

  return {
    posterior,
    flat: false,
    sync,
    resize(next, dpr) {
      l = next;
      ratio = dpr;
      canvas.width = Math.round(l.w * dpr);
      canvas.height = Math.round(l.h * dpr);
      sync();
    },
    draw(s) {
      if (!l) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      const cam = camera(l, s.flight);

      if (s.open > 0) {
        gl.blendFunc(gl.ONE, s.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(threads.p);
        gl.bindVertexArray(vao);
        const { u } = threads;
        gl.uniformMatrix4fv(u('u_vp'), false, cam.vp);
        gl.uniform2f(u('u_shift'), cam.shift[0], cam.shift[1]);
        gl.uniform3f(u('u_world'), l.len / l.h, l.rise / l.h, l.amp / l.h);
        gl.uniform1f(u('u_time'), s.time);
        gl.uniform1f(u('u_open'), s.open);
        gl.uniform1f(u('u_flight'), smooth(s.flight));
        gl.uniform1f(u('u_dark'), s.dark ? 1 : 0);
        // same overall brightness whatever the path count, canvas height or pixel ratio;
        // in flight the paths spread over the whole screen, so each one has to carry more
        const packed = mix(Math.min(1.25, (l.amp * 4) / 620), 1.35, smooth(s.flight));
        gl.uniform1f(u('u_gain'), (s.dark ? 0.2 : 0.17) * Math.sqrt(420 / paths) * packed * (0.75 + 0.25 * ratio));
        gl.uniform4fv(u('u_spin'), spin);
        gl.uniform1i(u('u_n'), Math.min(s.obs.length, MAX_OBS));
        if (s.obs.length) {
          gl.uniform4fv(u('u_b'), posterior.obsBasis);
          gl.uniform1fv(u('u_y'), Float32Array.from({ length: MAX_OBS }, (_, i) => s.obs[i]?.y ?? 0));
        }
        gl.drawArraysInstanced(gl.LINE_STRIP, 0, STEPS, paths);
      }

      if (s.open > 0 && s.flight < 0.5) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(lines.p);
        gl.bindVertexArray(avg.v);
        const { u } = lines;
        const ink = s.dark ? [0.95, 0.94, 0.98] : [0.11, 0.06, 0.17];
        gl.uniformMatrix4fv(u('u_vp'), false, cam.vp);
        gl.uniform2f(u('u_shift'), cam.shift[0], cam.shift[1]);
        gl.uniform2f(u('u_px'), l.w / 2, l.h / 2);
        gl.uniform4f(u('u_col'), ink[0], ink[1], ink[2], 0.9 * (1 - s.flight * 2));
        gl.uniform1f(u('u_end'), avg.length * s.open + 24);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, STEPS * 2);
      }
      gl.bindVertexArray(null);
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/* ─── 2D fallback ──────────────────────────────────────────── */

function create2d(canvas: HTMLCanvasElement): Fan | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const posterior = new Posterior(56);
  const paths = 110;
  const z = sampleCoefficients(paths);
  let l: FanLayout | null = null;
  return {
    posterior,
    flat: true,
    sync() { /* nothing cached */ },
    resize(next, dpr) {
      l = next;
      canvas.width = Math.round(l.w * dpr);
      canvas.height = Math.round(l.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    draw(s) {
      if (!l) return;
      const { n, t, mean, sd, coef, basis: G, obsBasis: B } = posterior;
      const L = l;
      ctx.clearRect(0, 0, L.w, L.h);
      ctx.lineWidth = 1;
      for (let p = 0; p < paths; p++) {
        const c = Array.from({ length: TERMS }, (_, k) => { const i = (p * TERMS + k) * 2; return z[i] * Math.cos(z[i + 1] + s.time * SPIN[k]); });
        const miss = s.obs.map((o, i) => o.y - c.reduce((a, v, k) => a + v * B[i * TERMS + k], 0));
        let px = L.nowX, py = L.nowY;
        for (let j = 1; j < n * s.open; j++) {
          let f = 0;
          for (let k = 0; k < TERMS; k++) f += c[k] * G[j * TERMS + k];
          miss.forEach((r, i) => { f += coef[j * MAX_OBS + i] * r; });
          const d = (f - mean[j]) / Math.max(sd[j], 0.035);
          const like = Math.exp(-0.5 * d * d);
          const x = L.nowX + t[j] * L.len, y = L.nowY - t[j] * L.rise - L.amp * f;
          ctx.strokeStyle = s.dark ? viridis(0.1 + 0.9 * like, 0.45) : viridis(0.74 * (1 - like), 0.4);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
          px = x; py = y;
        }
      }
    },
    destroy() { /* nothing to release */ },
  };
}

export function createFan(canvas: HTMLCanvasElement, paths: number): Fan | null {
  try {
    const gl = createGl(canvas, paths);
    if (gl) return gl;
  } catch (e) {
    console.warn('WebGL fan unavailable.', e);
  }
  return create2d(canvas); // null only if a WebGL context was created and then failed to compile
}
