/* ═══════════════════════════════════════════════════════════════
   The maths behind the hero.

   Every line in the fan is one sample of Brownian motion, written as its
   Karhunen–Loève expansion: W(t) = Σ Zₖ · √2·sin((k+½)πt) / ((k+½)π).
   Adding a data point conditions all of them at once. By Matheron's rule a
   posterior sample is
       F(t) = W(t) + Σ cᵢ(t) · (yᵢ − W(tᵢ))
   and the cᵢ(t) are the same for every path, so they are computed here once
   and the GPU only has to apply them.
═══════════════════════════════════════════════════════════════ */

export const TERMS = 12;
export const MAX_OBS = 5;

/** time 0…1 · value in units of the prior's spread at the horizon · strength 0…1 (used to ease a point in) */
export interface Obs { t: number; y: number; s: number }

const FREQ = Array.from({ length: TERMS }, (_, k) => (k + 0.5) * Math.PI);
export const basis = (k: number, t: number) => (Math.SQRT2 * Math.sin(FREQ[k] * t)) / FREQ[k];

export class Posterior {
  readonly n: number;
  readonly t: Float32Array;
  readonly basis: Float32Array; // n × TERMS
  readonly mean: Float32Array;
  readonly sd: Float32Array;
  readonly coef: Float32Array; // n × MAX_OBS
  readonly obsBasis = new Float32Array(MAX_OBS * TERMS);
  private readonly prior: Float32Array;

  constructor(n: number) {
    this.n = n;
    this.t = new Float32Array(n);
    this.basis = new Float32Array(n * TERMS);
    this.mean = new Float32Array(n);
    this.sd = new Float32Array(n);
    this.coef = new Float32Array(n * MAX_OBS);
    this.prior = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1);
      this.t[j] = t;
      for (let k = 0; k < TERMS; k++) {
        const b = basis(k, t);
        this.basis[j * TERMS + k] = b;
        this.prior[j] += b * b;
      }
    }
    this.update([]);
  }

  update(obs: Obs[]) {
    const { n, coef, basis: G, obsBasis: B } = this;
    const m = Math.min(obs.length, MAX_OBS);
    const V = Float64Array.from(this.prior);
    const X = new Float64Array(n * m); // cov(grid, obs)
    const N = new Float64Array(m * m); // cov(obs, obs)
    const D = new Float64Array(m * m); // correction already applied at each obs
    coef.fill(0);
    B.fill(0);

    for (let i = 0; i < m; i++) for (let k = 0; k < TERMS; k++) B[i * TERMS + k] = basis(k, obs[i].t);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) for (let k = 0; k < TERMS; k++) X[j * m + i] += G[j * TERMS + k] * B[i * TERMS + k];
      for (let l = 0; l < m; l++) for (let k = 0; k < TERMS; k++) N[l * m + i] += B[l * TERMS + k] * B[i * TERMS + k];
    }

    // Condition on one point at a time; strength s < 1 applies it partially
    for (let o = 0; o < m; o++) {
      const s = obs[o].s;
      if (s <= 0) continue;
      const d = N[o * m + o] + 1e-4;
      const q = (2 * s - s * s) / d;
      const row = Array.from({ length: m }, (_, i) => (i === o ? 1 : 0) - D[o * m + i]);
      const col = Array.from({ length: m }, (_, l) => N[l * m + o]);
      for (let j = 0; j < n; j++) {
        const x = X[j * m + o];
        for (let i = 0; i < m; i++) {
          coef[j * MAX_OBS + i] += ((s * x) / d) * row[i];
          X[j * m + i] -= q * x * col[i];
        }
        V[j] -= q * x * x;
      }
      for (let l = 0; l < m; l++) for (let i = 0; i < m; i++) {
        D[l * m + i] += ((s * col[l]) / d) * row[i];
        N[l * m + i] -= q * col[l] * col[i];
      }
    }

    for (let j = 0; j < n; j++) {
      let mean = 0;
      for (let i = 0; i < m; i++) mean += coef[j * MAX_OBS + i] * obs[i].y;
      this.mean[j] = mean;
      this.sd[j] = Math.sqrt(Math.max(V[j], 0));
    }
  }

  /** Width of the range at the horizon, relative to having no data points (1 = no narrowing) */
  get horizonWidth() {
    return this.sd[this.n - 1] / Math.sqrt(this.prior[this.n - 1]);
  }
}

/** Park–Miller generator, so every visit draws the same field */
export function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

/** Amplitude and phase per path and term. R ~ Rayleigh, φ ~ U(0,2π) ⇒ R·cos φ ~ N(0,1) at any rotation. */
export function sampleCoefficients(paths: number, seed = 20260401) {
  const r = rng(seed);
  const out = new Float32Array(paths * TERMS * 2);
  for (let i = 0; i < out.length; i += 2) {
    out[i] = Math.sqrt(-2 * Math.log(1 - r() * 0.9999));
    out[i + 1] = r() * Math.PI * 2;
  }
  return out;
}

/** How fast each term's phase turns, rad/s. Alternating signs keep the fan from rotating as one body. */
export const SPIN = Array.from({ length: TERMS }, (_, k) => (k % 2 ? -1 : 1) * (0.16 + 0.045 * k));
