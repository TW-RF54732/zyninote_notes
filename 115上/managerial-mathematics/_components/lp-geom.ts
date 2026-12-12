/** 2-variable LP geometry: half-plane clipping, corner points, best vertex. */

export type Op = "<=" | ">=" | "=";

/** a·x + b·y (op) c */
export type HalfPlane = { a: number; b: number; c: number; op: Op; label?: string };

export type Pt = [number, number];

const EPS = 1e-9;

function inside(p: Pt, h: HalfPlane): boolean {
  const v = h.a * p[0] + h.b * p[1] - h.c;
  if (h.op === "<=") return v <= 1e-7;
  if (h.op === ">=") return v >= -1e-7;
  return Math.abs(v) <= 1e-7;
}

function cut(p: Pt, q: Pt, h: HalfPlane): Pt {
  const fp = h.a * p[0] + h.b * p[1] - h.c;
  const fq = h.a * q[0] + h.b * q[1] - h.c;
  const t = fp / (fp - fq);
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
}

/** Sutherland–Hodgman clip of a convex polygon by one half-plane ("=" is treated as two half-planes). */
export function clip(poly: Pt[], h: HalfPlane): Pt[] {
  if (h.op === "=") return clip(clip(poly, { ...h, op: "<=" }), { ...h, op: ">=" });
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const pin = inside(p, h);
    const qin = inside(q, h);
    if (pin) out.push(p);
    if (pin !== qin) out.push(cut(p, q, h));
  }
  return dedupe(out);
}

function dedupe(poly: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of poly) {
    const last = out[out.length - 1];
    if (!last || Math.abs(last[0] - p[0]) > 1e-7 || Math.abs(last[1] - p[1]) > 1e-7) out.push(p);
  }
  if (out.length > 1) {
    const a = out[0];
    const b = out[out.length - 1];
    if (Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7) out.pop();
  }
  return out;
}

/** Feasible region inside the box [0, xMax] × [0, yMax] (x, y ≥ 0 are implied). */
export function region(hps: HalfPlane[], xMax: number, yMax: number): Pt[] {
  let poly: Pt[] = [
    [0, 0],
    [xMax, 0],
    [xMax, yMax],
    [0, yMax],
  ];
  for (const h of hps) {
    poly = clip(poly, h);
    if (poly.length === 0) break;
  }
  return poly;
}

/** True when the point lies on the artificial right/top edge of the viewing box. */
export function onBoxEdge(p: Pt, xMax: number, yMax: number): boolean {
  return Math.abs(p[0] - xMax) < 1e-6 || Math.abs(p[1] - yMax) < 1e-6;
}

export type Solution = {
  /** Real corner points of the region (box-edge points excluded). */
  corners: Pt[];
  best: Pt | null;
  z: number | null;
  /** The region reaches the box edge, i.e. it is unbounded. */
  unboundedRegion: boolean;
  /** The objective keeps improving past every real corner (no finite optimum). */
  unboundedObjective: boolean;
};

export function solve2D(hps: HalfPlane[], c1: number, c2: number, sense: "max" | "min", xMax: number, yMax: number): Solution {
  const poly = region(hps, xMax, yMax);
  const corners = poly.filter((p) => !onBoxEdge(p, xMax, yMax));
  const unboundedRegion = poly.some((p) => onBoxEdge(p, xMax, yMax));
  const f = (p: Pt) => c1 * p[0] + c2 * p[1];
  const better = (a: number, b: number) => (sense === "max" ? a > b + EPS : a < b - EPS);
  let best: Pt | null = null;
  for (const p of corners) if (!best || better(f(p), f(best))) best = p;
  let unboundedObjective = false;
  if (unboundedRegion) {
    for (const p of poly) if (onBoxEdge(p, xMax, yMax) && (!best || better(f(p), f(best)))) unboundedObjective = true;
  }
  return { corners: sortCorners(corners), best, z: best ? f(best) : null, unboundedRegion, unboundedObjective };
}

function sortCorners(ps: Pt[]): Pt[] {
  return [...ps].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}

/** Pretty number: integers as is, simple fractions as p/q, else 2 decimals. */
export function nice(x: number): string {
  if (Math.abs(x - Math.round(x)) < 1e-7) return String(Math.round(x));
  for (const q of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) {
    const p = x * q;
    if (Math.abs(p - Math.round(p)) < 1e-7) return `${Math.round(p)}/${q}`;
  }
  return x.toFixed(2);
}

export function ptText(p: Pt): string {
  return `(${nice(p[0])}, ${nice(p[1])})`;
}

/** Text form of a constraint, e.g. "x1 + 2x2 ≤ 100". */
export function hpText(h: HalfPlane, v1 = "x₁", v2 = "x₂"): string {
  const term = (k: number, v: string, first: boolean) => {
    if (k === 0) return "";
    const sign = k < 0 ? (first ? "−" : " − ") : first ? "" : " + ";
    const m = Math.abs(k) === 1 ? "" : nice(Math.abs(k));
    return `${sign}${m}${v}`;
  };
  const left = term(h.a, v1, true) + term(h.b, v2, h.a === 0);
  const op = h.op === "<=" ? "≤" : h.op === ">=" ? "≥" : "=";
  return `${left} ${op} ${nice(h.c)}`;
}
