import { GLSL_VIRIDIS } from './viridis';
import { viewProjection } from './fan';
import { rng } from './posterior';
import { openGl } from './pace';

/* 10,000 points, three arrangements. The same points become a price forecast,
   a crowd of customers and a field of crops, so moving between projects is one
   continuous motion. All positions are computed in the vertex shader. */

export const SCENES = ['prices', 'customers', 'harvests'] as const;
const COUNT = 10000;

type V3 = [number, number, number];

export interface PointsState {
  time: number;
  /** how much of each arrangement is showing; any positive numbers */
  weights: V3;
  /** pointer in canvas space, −1…1, and how strongly it acts */
  pointer: { x: number; y: number; on: number };
  dark: boolean;
}

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 r;   // four uniform randoms
layout(location=1) in vec3 g;   // two standard normals, index 0..1
uniform mat4 u_vp; uniform vec3 u_w, u_ink; uniform vec3 u_touch; // ground x, ground z, strength
uniform float u_time, u_dark, u_size, u_dist;
out vec4 v_col;
${GLSL_VIRIDIS}
float series(float x){
  return .17*sin(4.1*x+.6) + .085*sin(10.7*x) + .05*sin(23.*x+1.7) + .025*sin(51.*x) + .014*sin(97.*x);
}
void main(){
  float i = g.z, id = i*${COUNT}. + .5;
  vec3 w = pow(max(u_w, vec3(1e-4)), vec3(1. + 2.6*r.w));   // points change places at slightly different moments
  w /= w.x + w.y + w.z;

  // Prices: 30% of the points trace the past, the rest are draws from the forecast
  float clock = u_time*.03, last = series(clock + 1.15);
  bool past = i < .3;
  float u = i/.3, t = pow(max(0., (i-.3)/.7), .75), sd = .34*sqrt(t);
  vec3 p0 = past
    ? vec3(mix(-1.3, -.12, u), series(clock + u*1.15) + (r.z-.5)*.014, (r.y-.5)*.03)
    : vec3(mix(-.12, 1.3, t), last + .1*t + sd*g.x, sd*g.y*.8);
  p0.y -= last*.6;
  float v0 = past ? 1. : exp(-.5*g.x*g.x);

  // Customers: one dot each, in a sunflower spiral. Risk is a smooth field plus individual noise
  float a = floor(id)*2.399963;
  vec2 q = sqrt(i)*1.12*vec2(cos(a), sin(a));
  float risk = smoothstep(.66, .95, .56*(.5 + .5*sin(q.x*3.1+1.2)*cos(q.y*2.6-.4)) + .5*r.y);
  float care = u_touch.z*exp(-dot(q-u_touch.xy, q-u_touch.xy)*7.);     // reach out and they settle back
  risk *= 1. - .92*care;
  vec3 p1 = vec3(q.x, risk*(.2 + .62*r.z) + .014*sin(u_time*.9 + r.x*6.28) - .16, q.y);
  float v1 = .16 + .84*risk;

  // Harvests: a 100 x 100 field, height = yield
  vec2 f = vec2(mod(floor(id), 100.), floor(id/100.))/99.*2. - 1.;
  float grow = .48 + .2*sin(f.x*2.6 + u_time*.3) + .18*sin(f.y*3.1 - u_time*.23 + 1.) + .07*sin((f.x+f.y)*7. + u_time*.45);
  vec2 cloud = f*1.12 - u_touch.xy;
  grow += .62*u_touch.z*exp(-dot(cloud, cloud)*9.);
  vec3 p2 = vec3(f.x*1.12, grow*.46 - .3, f.y*1.12);
  float v2 = clamp(grow*.95, .04, 1.);

  vec3 p = p0*w.x + p1*w.y + p2*w.z;
  float v = v0*w.x + v1*w.y + v2*w.z;
  float loose = 1. - max(w.x, max(w.y, w.z));                 // mid-change the points swirl
  p += loose*.55*vec3(sin(r.x*31. + u_time), cos(r.y*27. - u_time*.8), sin(r.z*29. + u_time*.6));

  gl_Position = u_vp*vec4(p, 1.);
  float near = u_dist/max(.3, gl_Position.w);                 // 1 at the centre of the scene, more towards the viewer
  gl_PointSize = u_size*near*(past ? mix(1., .85, w.x) : 1.)*(1. + .7*risk*w.y);
  float light = clamp(.74 + 2.1*(near - 1.), .3, 1.3);
  float inked = past ? w.x*w.x : 0.;
  if (u_dark > .5) v_col = vec4(mix(viridis(.08 + .92*v), u_ink, inked)*light, 1.);
  else v_col = vec4(mix(viridis(.8*(1.-v)), u_ink, inked), min(1., .3 + .75*light));
}`;

const FS = `#version 300 es
precision mediump float;
in vec4 v_col; uniform float u_glow; out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5)*2.;
  float a = (1. - smoothstep(.55, 1., d))*v_col.a;
  if (a < .01) discard;
  o = u_glow > .5 ? vec4(v_col.rgb*a*.8, a*.35) : vec4(v_col.rgb*a, a);
}`;

/** Camera per arrangement: yaw, pitch, distance, target height */
const VIEWS = [
  { yaw: -0.32, pitch: 0.12, dist: 2.75, y: 0.02 },
  { yaw: 0.5, pitch: 0.5, dist: 2.75, y: 0 },
  { yaw: 0.62, pitch: 0.42, dist: 3.05, y: -0.13 },
];
const FOV = 0.82;

export function createPoints(canvas: HTMLCanvasElement) {
  const gl = openGl(canvas, false);
  if (!gl) return null;
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn('Point scene unavailable.', gl.getProgramInfoLog(p));
    return null;
  }
  const loc = Object.fromEntries(['u_vp', 'u_w', 'u_ink', 'u_touch', 'u_time', 'u_dark', 'u_size', 'u_dist', 'u_glow'].map((n) => [n, gl.getUniformLocation(p, n)]));

  const r = rng(92);
  const data = new Float32Array(COUNT * 7);
  for (let i = 0; i < COUNT; i++) {
    const m = Math.sqrt(-2 * Math.log(1 - r() * 0.9999)), a = r() * Math.PI * 2;
    data.set([r(), r(), r(), r(), m * Math.cos(a), m * Math.sin(a), i / COUNT], i * 7);
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);

  let w = 1, h = 1, dpr = 1;
  return {
    resize(cw: number, ch: number, ratio: number) {
      w = cw; h = ch; dpr = ratio;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    },
    draw(s: PointsState) {
      const sum = s.weights[0] + s.weights[1] + s.weights[2] || 1;
      const k = s.weights.map((v) => v / sum);
      const blend = (f: (v: (typeof VIEWS)[number]) => number) => VIEWS.reduce((acc, v, i) => acc + f(v) * k[i], 0);
      const aspect = w / h;
      const yaw = blend((v) => v.yaw) + k[1] * s.time * 0.07 + (k[0] + k[2]) * Math.sin(s.time * 0.16) * 0.1 + s.pointer.x * s.pointer.on * 0.1;
      const pitch = blend((v) => v.pitch) - s.pointer.y * s.pointer.on * 0.06;
      // step back on narrow canvases so nothing is cut off at the sides
      const dist = blend((v) => v.dist) * Math.max(1, 1.12 / aspect);
      const f: V3 = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
      const eye: V3 = [-f[0] * dist, -f[1] * dist + blend((v) => v.y), -f[2] * dist];

      // Where the pointer's ray meets the ground
      const th = Math.tan(FOV / 2);
      const right: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
      const up: V3 = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
      const ray = f.map((v, i) => v + right[i] * s.pointer.x * th * aspect + up[i] * s.pointer.y * th);
      const reach = ray[1] < -0.02 ? -(eye[1] + 0.05) / ray[1] : 0;
      let touch: V3 = [eye[0] + ray[0] * reach, eye[2] + ray[2] * reach, reach > 0 ? s.pointer.on : 0];
      // Nobody pointing: over the field, a rain cloud drifts by itself
      if (s.pointer.on < 0.05) touch = [Math.sin(s.time * 0.31) * 0.75, Math.cos(s.time * 0.23) * 0.7, 0.7 * k[2]];

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, s.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(p);
      gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(loc.u_vp, false, viewProjection(eye, f, [0, 1, 0], FOV, aspect));
      gl.uniform3f(loc.u_w, k[0], k[1], k[2]);
      gl.uniform3f(loc.u_touch, touch[0], touch[1], touch[2]);
      gl.uniform1f(loc.u_time, s.time);
      gl.uniform1f(loc.u_dark, s.dark ? 1 : 0);
      gl.uniform1f(loc.u_glow, s.dark ? 1 : 0);
      gl.uniform1f(loc.u_size, Math.max(2, Math.min(w, h) * 0.005) * dpr);
      gl.uniform1f(loc.u_dist, dist);
      if (s.dark) gl.uniform3f(loc.u_ink, 0.95, 0.94, 0.98); else gl.uniform3f(loc.u_ink, 0.11, 0.06, 0.17);
      gl.drawArrays(gl.POINTS, 0, COUNT);
    },
    release() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
