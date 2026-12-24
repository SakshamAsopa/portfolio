/* matplotlib's viridis (the published five-class version).
   Across the site colour means one thing: the more a colour stands out from
   the page, the more likely (yellow on dark, purple on light). */
const STOPS = [
  [68, 1, 84],
  [59, 82, 139],
  [33, 145, 140],
  [94, 201, 98],
  [253, 231, 37],
] as const;

export function viridis(t: number, alpha = 1) {
  const x = Math.min(1, Math.max(0, t)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(x));
  const f = x - i;
  const [r, g, b] = STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * f));
  return `rgba(${r},${g},${b},${alpha})`;
}

const vec = (c: readonly number[]) => `vec3(${c.map((v) => (v / 255).toFixed(4)).join(',')})`;

export const GLSL_VIRIDIS = `
vec3 viridis(float t){
  t = clamp(t, 0., 1.) * 4.;
  vec3 a=${vec(STOPS[0])}, b=${vec(STOPS[1])}, c=${vec(STOPS[2])}, d=${vec(STOPS[3])}, e=${vec(STOPS[4])};
  return t < 1. ? mix(a,b,t) : t < 2. ? mix(b,c,t-1.) : t < 3. ? mix(c,d,t-2.) : mix(d,e,t-3.);
}`;
