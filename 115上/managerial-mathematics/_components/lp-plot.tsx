import type { ReactNode } from "react";
import type { HalfPlane, Pt } from "./lp-geom.ts";
import { nice } from "./lp-geom.ts";

/** Shared look for this subject's widgets. */
export const mmPanel = {
  border: "1px solid var(--line)",
  borderRadius: "var(--radius)",
  background: "var(--surface-2)",
  padding: "16px",
  margin: "16px 0",
  color: "var(--text-body)",
  fontSize: "var(--fs-body)",
} as const;

export const mmMuted = { color: "var(--muted)", fontSize: "var(--fs-sm)" } as const;

export const mmMono = { fontFamily: "var(--mono)", fontSize: "var(--fs-sm)" } as const;

export const tint = (percent: number) => `color-mix(in srgb, var(--text) ${percent}%, transparent)`;

export function MmButton({ onClick, disabled, active, children }: { onClick: () => void; disabled?: boolean; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      style={{
        font: "inherit",
        fontSize: "var(--fs-sm)",
        cursor: disabled ? "default" : "pointer",
        padding: "4px 12px",
        borderRadius: "var(--radius-pill)",
        border: `1px solid ${active ? "var(--text)" : "var(--line-strong)"}`,
        background: active ? "var(--text)" : "transparent",
        color: active ? "var(--background)" : disabled ? "var(--faint)" : "var(--text-body)",
      }}
    >
      {children}
    </button>
  );
}

export function MmSlider({ label, value, min, max, step, onChange, show }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show?: string }) {
  return (
    <label style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "var(--fs-sm)" }}>
      <span style={{ minWidth: "88px", fontFamily: "var(--mono)" }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ flex: 1, minWidth: 0, accentColor: "var(--text)" }} />
      <span style={{ minWidth: "64px", textAlign: "right", fontFamily: "var(--mono)" }}>{show ?? nice(value)}</span>
    </label>
  );
}

export type PlotLine = { h: HalfPlane; label?: string; color?: string; dashed?: boolean; width?: number };
export type PlotPoint = { p: Pt; label?: string; strong?: boolean; color?: string };

type PlotProps = {
  xMax: number;
  yMax: number;
  region?: Pt[];
  lines?: PlotLine[];
  points?: PlotPoint[];
  xLabel?: string;
  yLabel?: string;
  /** Tick spacing on both axes. */
  tick?: number;
  /** Optional lattice points (integer programming). */
  lattice?: boolean;
  ariaLabel: string;
  /** Extra SVG drawn in data coordinates via the provided mapper. */
  extra?: (sx: (x: number) => number, sy: (y: number) => number) => ReactNode;
  /** Allow negative coordinates: the box becomes [-xMax, xMax] × [-yMax, yMax]. */
  symmetric?: boolean;
};

/** Plot of a 2-variable region with constraint lines, in the first quadrant (or symmetric around 0). */
export function Plot({ xMax, yMax, region, lines = [], points = [], xLabel = "x₁", yLabel = "x₂", tick, lattice, ariaLabel, extra, symmetric }: PlotProps) {
  const W = 360;
  const H = 300;
  const m = { l: 36, r: 12, t: 12, b: 30 };
  const x0 = symmetric ? -xMax : 0;
  const y0 = symmetric ? -yMax : 0;
  const sx = (x: number) => m.l + ((x - x0) / (xMax - x0)) * (W - m.l - m.r);
  const sy = (y: number) => H - m.b - ((y - y0) / (yMax - y0)) * (H - m.t - m.b);
  const step = tick ?? niceStep(Math.max(xMax, yMax));
  const ticksX: number[] = [];
  for (let v = Math.ceil(x0 / step) * step; v <= xMax + 1e-9; v += step) ticksX.push(v);
  const ticksY: number[] = [];
  for (let v = Math.ceil(y0 / step) * step; v <= yMax + 1e-9; v += step) ticksY.push(v);

  const seg = (h: HalfPlane): [Pt, Pt] | null => {
    const pts: Pt[] = [];
    const add = (p: Pt) => {
      if (p[0] >= x0 - 1e-9 && p[0] <= xMax + 1e-9 && p[1] >= y0 - 1e-9 && p[1] <= yMax + 1e-9) pts.push(p);
    };
    if (h.b !== 0) {
      add([x0, (h.c - h.a * x0) / h.b]);
      add([xMax, (h.c - h.a * xMax) / h.b]);
    }
    if (h.a !== 0) {
      add([(h.c - h.b * y0) / h.a, y0]);
      add([(h.c - h.b * yMax) / h.a, yMax]);
    }
    if (pts.length < 2) return null;
    let best: [Pt, Pt] = [pts[0], pts[1]];
    let d = -1;
    for (const p of pts)
      for (const q of pts) {
        const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
        if (dd > d) {
          d = dd;
          best = [p, q];
        }
      }
    return best;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} style={{ width: "100%", maxWidth: "520px", display: "block", margin: "8px auto" }}>
      {ticksX.map((v) => (
        <g key={`tx${v}`}>
          <line x1={sx(v)} x2={sx(v)} y1={sy(y0)} y2={sy(yMax)} stroke="var(--line)" strokeWidth={0.5} />
          <text x={sx(v)} y={H - m.b + 14} textAnchor="middle" fontSize={10} fill="var(--muted)">
            {nice(v)}
          </text>
        </g>
      ))}
      {ticksY.map((v) => (
        <g key={`ty${v}`}>
          <line x1={sx(x0)} x2={sx(xMax)} y1={sy(v)} y2={sy(v)} stroke="var(--line)" strokeWidth={0.5} />
          <text x={m.l - 4} y={sy(v) + 3} textAnchor="end" fontSize={10} fill="var(--muted)">
            {nice(v)}
          </text>
        </g>
      ))}
      <line x1={sx(x0)} x2={sx(xMax)} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
      <line x1={sx(0)} x2={sx(0)} y1={sy(y0)} y2={sy(yMax)} stroke="var(--muted)" />
      <text x={W - m.r} y={sy(0) - 4} textAnchor="end" fontSize={11} fill="var(--text)">
        {xLabel}
      </text>
      <text x={sx(0) + 4} y={m.t + 10} fontSize={11} fill="var(--text)">
        {yLabel}
      </text>
      {region && region.length > 2 && <polygon points={region.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" ")} fill={tint(14)} stroke="var(--text)" strokeWidth={1.2} />}
      {lattice &&
        Array.from({ length: Math.floor(xMax) + 1 }, (_, i) =>
          Array.from({ length: Math.floor(yMax) + 1 }, (_, j) => <circle key={`l${i}-${j}`} cx={sx(i)} cy={sy(j)} r={1.6} fill="var(--faint)" />),
        )}
      {lines.map((l, i) => {
        const s = seg(l.h);
        if (!s) return null;
        const [p, q] = s;
        const lx = (p[0] + q[0]) / 2;
        const ly = (p[1] + q[1]) / 2;
        return (
          <g key={`ln${i}`}>
            <line x1={sx(p[0])} y1={sy(p[1])} x2={sx(q[0])} y2={sy(q[1])} stroke={l.color ?? "var(--muted)"} strokeWidth={l.width ?? 1.2} strokeDasharray={l.dashed ? "5 4" : undefined} />
            {l.label && (
              <text x={sx(lx) + 4} y={sy(ly) - 4} fontSize={10} fill={l.color ?? "var(--muted)"}>
                {l.label}
              </text>
            )}
          </g>
        );
      })}
      {extra?.(sx, sy)}
      {points.map((pt, i) => (
        <g key={`pt${i}`}>
          <circle cx={sx(pt.p[0])} cy={sy(pt.p[1])} r={pt.strong ? 5 : 3.2} fill={pt.color ?? (pt.strong ? "var(--text)" : "var(--surface-2)")} stroke="var(--text)" strokeWidth={1.2} />
          {pt.label && (
            <text x={sx(pt.p[0]) + 7} y={sy(pt.p[1]) - 6} fontSize={10.5} fill="var(--text)">
              {pt.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function niceStep(max: number): number {
  const raw = max / 6;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const k of [1, 2, 2.5, 5, 10]) if (raw <= k * p) return k * p;
  return 10 * p;
}
