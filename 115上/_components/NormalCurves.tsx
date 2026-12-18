import { Interactive } from "zyninote";
import { fmt, tint } from "./prob-ui.tsx";
import { normalPdf } from "./stats-math.ts";

type Curve = { mu: number; sd: number; label: string };
type Props = {
  /** Curves drawn on one axis, thinnest last; the last one is drawn darkest. */
  curves: Curve[];
  /** Dashed vertical guides, e.g. μ or an observed x̄. */
  marks?: { x: number; label: string }[];
  /** Shade the area under one curve between lo and hi (either end may be open). */
  shade?: { curve: number; lo?: number; hi?: number };
  xLabel?: string;
  /** Visible x range; defaults to ±3.4 of the widest curve's sd. */
  range?: [number, number];
  /** The idea the figure shows, appended to the description for readers who cannot see it. */
  note: string;
};

/** Static overlay of normal curves on one x axis: same centre, different spreads (sampling distributions vs the population). */
export default function NormalCurves({ curves, marks = [], shade, xLabel = "", range, note }: Props) {
  const W = 560;
  const H = 190;
  const pad = { l: 16, r: 16, t: 14, b: 34 };
  const wide = curves.reduce((a, c) => (c.sd > a.sd ? c : a), curves[0]);
  const x0 = range ? range[0] : Math.min(...curves.map((c) => c.mu - 3.4 * wide.sd));
  const x1 = range ? range[1] : Math.max(...curves.map((c) => c.mu + 3.4 * wide.sd));
  const peak = Math.max(...curves.map((c) => normalPdf(0) / c.sd));
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (d: number) => H - pad.b - (d / peak) * (H - pad.t - pad.b - 14);
  const dens = (c: Curve, x: number) => normalPdf((x - c.mu) / c.sd) / c.sd;
  const xs = (a: number, b: number) => Array.from({ length: 241 }, (_, i) => a + ((b - a) * i) / 240);
  const path = (c: Curve, a = x0, b = x1) => xs(a, b).map((x, i) => `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(dens(c, x)).toFixed(1)}`).join(" ");
  const k = curves.length;
  const shadePath = (() => {
    if (!shade) return "";
    const c = curves[shade.curve];
    const a = Math.max(x0, shade.lo ?? x0);
    const b = Math.min(x1, shade.hi ?? x1);
    if (a >= b) return "";
    return `${path(c, a, b)} L${sx(b).toFixed(1)} ${sy(0)} L${sx(a).toFixed(1)} ${sy(0)} Z`;
  })();
  const ticks = [-3, -2, -1, 0, 1, 2, 3].map((z) => wide.mu + z * wide.sd).filter((t) => t >= x0 && t <= x1);

  return (
    <Interactive
      description={`常態曲線圖：${curves.map((c) => `${c.label}（中心 ${fmt(c.mu)}，標準差 ${fmt(c.sd)}）`).join("、")}。${
        marks.length ? `標記：${marks.map((m) => `${m.label} 在 ${fmt(m.x)}`).join("、")}。` : ""
      }${note}`}
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={note} style={{ width: "100%", height: "auto", display: "block", color: "var(--text)", margin: "8px 0" }}>
        <line x1={pad.l} x2={W - pad.r} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.4} />
        {ticks.map((t) => (
          <text key={t} x={sx(t)} y={sy(0) + 13} textAnchor="middle" fontSize="10" fill="currentColor" opacity={0.6}>
            {fmt(t, 2)}
          </text>
        ))}
        {xLabel && (
          <text x={W - pad.r} y={H - 4} textAnchor="end" fontSize="10" fill="currentColor" opacity={0.6}>
            {xLabel}
          </text>
        )}
        {shadePath && <path d={shadePath} fill={tint(25)} />}
        {curves.map((c, i) => {
          const strength = k === 1 ? 1 : 0.35 + (0.65 * i) / (k - 1);
          const right = i % 2 === 1;
          const lx = c.mu + (right ? 1 : -1) * c.sd * 0.9;
          return (
            <g key={c.label}>
              <path d={path(c)} fill="none" stroke="currentColor" strokeOpacity={strength} strokeWidth={1 + strength} />
              <text
                x={sx(lx) + (right ? 6 : -6)}
                y={sy(dens(c, lx))}
                textAnchor={right ? "start" : "end"}
                fontSize="11"
                fill="currentColor"
                opacity={Math.max(0.6, strength)}
              >
                {c.label}
              </text>
            </g>
          );
        })}
        {marks.map((m) => (
          <g key={m.label}>
            <line x1={sx(m.x)} x2={sx(m.x)} y1={pad.t} y2={sy(0)} stroke="currentColor" strokeDasharray="3 3" strokeOpacity={0.8} />
            <text
              x={sx(m.x) + (sx(m.x) > W * 0.7 ? -4 : 4)}
              y={pad.t + 8}
              textAnchor={sx(m.x) > W * 0.7 ? "end" : "start"}
              fontSize="11"
              fill="currentColor"
            >
              {m.label}
            </text>
          </g>
        ))}
      </svg>
    </Interactive>
  );
}
