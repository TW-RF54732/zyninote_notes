/** Math shared by the statistics widgets. Everything follows the course's conventions. */

export function sum(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0);
}

export function mean(xs: number[]): number {
  return sum(xs) / xs.length;
}

export function sorted(xs: number[]): number[] {
  return [...xs].sort((a, b) => a - b);
}

/**
 * Percentile by the course's position rule (3.6): i = p/100 · n on the sorted data.
 * Not an integer → round up and take that position; an integer → average positions i and i+1.
 */
export function percentile(xs: number[], p: number): { value: number; i: number; integer: boolean } {
  const s = sorted(xs);
  const i = (p / 100) * s.length;
  const integer = Math.abs(i - Math.round(i)) < 1e-9;
  if (integer) {
    const k = Math.round(i);
    const value = k >= s.length ? s[s.length - 1] : (s[k - 1] + s[k]) / 2;
    return { value, i, integer };
  }
  return { value: s[Math.ceil(i) - 1], i, integer };
}

export function variance(xs: number[], sample: boolean): number {
  const m = mean(xs);
  return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - (sample ? 1 : 0));
}

/** C(n, k), computed multiplicatively so it stays exact for the sizes used here. */
export function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let r = 1;
  for (let j = 1; j <= k; j++) r = (r * (n - k + j)) / j;
  return Math.round(r);
}

export function factorial(n: number): number {
  let r = 1;
  for (let j = 2; j <= n; j++) r *= j;
  return r;
}

export function binomPmf(n: number, p: number, x: number): number {
  return comb(n, x) * p ** x * (1 - p) ** (n - x);
}

export function poissonPmf(m: number, x: number): number {
  let logFact = 0;
  for (let j = 2; j <= x; j++) logFact += Math.log(j);
  return Math.exp(x * Math.log(m) - m - logFact);
}

export function hyperPmf(N: number, K: number, n: number, x: number): number {
  return (comb(K, x) * comb(N - K, n - x)) / comb(N, n);
}

/** Small deterministic PRNG, so a "reshuffle" button gives reproducible samples per seed. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** k distinct indices from 0..n-1 in random order. */
export function pick(n: number, k: number, rand: () => number): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < Math.min(k, n); i++) {
    const j = i + Math.floor(rand() * (n - i));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, k);
}

/** Standard normal density φ(z). */
export function normalPdf(z: number): number {
  return Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
}

/** Exact P(0 ≤ Z ≤ |z|) by the erf Taylor series (accurate to ~1e-12 for |z| ≤ 4). */
export function normalArea0z(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  let term = x;
  let s = x;
  for (let n = 1; n < 80; n++) {
    term *= (-x * x) / n;
    s += term / (2 * n + 1);
  }
  return Math.min(0.5, s / Math.sqrt(Math.PI));
}

/** Largest z in the course's table (rows 0.0–3.0, columns .00–.09). */
export const Z_TABLE_MAX = 3.09;

/** Round z to 2 decimals the way you would by hand (half away from zero), keeping the sign. */
export function roundZ(z: number): number {
  const r = Math.round(Math.abs(z) * 100 + 1e-9) / 100;
  return z < 0 ? -r : r;
}

/** Table entry for |z| (already rounded to 2 decimals): the 0-to-z area to 4 decimals, as printed. */
export function zTableArea(z: number): number {
  const a = Math.min(Math.abs(z), Z_TABLE_MAX);
  return Math.round(normalArea0z(a) * 10000) / 10000;
}

/**
 * Reverse lookup: the table z (≥ 0) whose printed area is closest to `area`.
 * When two neighbouring entries are equally close (0.4500 → 1.64 / 1.65), `tie` holds the other one.
 */
export function zFromTableArea(area: number): { z: number; area: number; tie?: { z: number; area: number } } {
  let best: { z: number; area: number; tie?: { z: number; area: number } } = { z: 0, area: 0 };
  for (let i = 0; i <= Math.round(Z_TABLE_MAX * 100); i++) {
    const z = i / 100;
    const a = zTableArea(z);
    const d = Math.abs(a - area);
    const bd = Math.abs(best.area - area);
    if (d < bd - 1e-9) best = { z, area: a };
    else if (Math.abs(d - bd) <= 1e-9 && z !== best.z && !best.tie) best = { ...best, tie: { z, area: a } };
  }
  return best;
}
