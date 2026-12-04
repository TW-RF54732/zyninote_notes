import { useState } from "react";
import { Interactive } from "zyninote";
import { Chip, fmt, formula, muted, panel, row, Slider, tint } from "./prob-ui.tsx";
import { normalPdf, roundZ, zTableArea, Z_TABLE_MAX } from "./stats-math.ts";

type Mode = "le" | "between" | "ge";
/**
 * One probability question about a sample mean x̄. lo / hi are the interval ends ("le" uses hi, "ge" uses lo).
 * N: finite population size; with N set and n/N ≥ 5%, the FPC is applied (sampling without replacement).
 */
type Preset = {
  label: string;
  mu: number;
  sigma: number;
  n: number;
  N?: number;
  mode: Mode;
  lo?: number;
  hi?: number;
  unit?: string;
  /** The population is not normal (e.g. right-skewed): its curve is not drawn, and x̄ is normal only by the CLT. */
  skewed?: boolean;
};

const s4 = (x: number) => x.toFixed(4);
const s2 = (x: number) => x.toFixed(2);
/** Hand-calculation convention: intermediate SE and FPC kept to 4 decimals. */
const r4 = (x: number) => Math.round(x * 10000) / 10000;

function solve(p: Preset, n: number) {
  const steps: string[] = [];
  const se0 = r4(p.sigma / Math.sqrt(n));
  steps.push(`標準誤 σx̄ = σ/√n = ${fmt(p.sigma)}/√${n} = ${s4(se0)}`);
  let se = se0;
  let fpc: number | undefined;
  if (p.N !== undefined) {
    const ratio = n / p.N;
    if (ratio >= 0.05) {
      fpc = r4(Math.sqrt((p.N - n) / (p.N - 1)));
      se = r4(se0 * fpc);
      steps.push(
        `n/N = ${n}/${p.N} = ${fmt(ratio * 100, 2)}% ≥ 5% 且取出不放回 → 乘上 FPC = √((N − n)/(N − 1)) = √(${p.N - n}/${p.N - 1}) = ${s4(fpc)}`,
        `修正後標準誤 = ${s4(se0)} × ${s4(fpc)} = ${s4(se)}`,
      );
    } else {
      steps.push(`n/N = ${n}/${p.N} = ${fmt(ratio * 100, 2)}% < 5% → 不用 FPC`);
    }
  }
  const look = (x: number) => {
    const raw = (x - p.mu) / se;
    const z = roundZ(raw);
    const area = zTableArea(z);
    const capped = Math.abs(z) > Z_TABLE_MAX;
    steps.push(
      `z = (x̄ − μ)/σx̄ = (${fmt(x)} − ${fmt(p.mu)})/${s4(se)} = ${fmt(raw)}` +
        (Math.abs(raw - z) > 1e-9 ? ` → 取兩位 ${s2(z)}` : "") +
        `；查表 A = ${s4(area)}` +
        (capped ? "（超過表格最大值 3.09，面積 ≈ 0.5）" : ""),
    );
    return { z, area, capped };
  };
  const b = bounds(p);
  let value: number;
  let name: string;
  let approx = false;
  const zs: number[] = [];
  if (p.mode === "between") {
    name = `P(${fmt(b.lo)} ≤ x̄ ≤ ${fmt(b.hi)})`;
    const a = look(b.lo);
    const c = look(b.hi);
    zs.push(a.z, c.z);
    if (a.z < 0 && c.z > 0) {
      value = a.area + c.area;
      steps.push(`兩個 z 在 0 的兩側 → 相加：${s4(a.area)} + ${s4(c.area)} = ${s4(value)}`);
    } else {
      value = Math.abs(c.area - a.area);
      steps.push(`兩個 z 在同一側 → 相減：${s4(Math.max(a.area, c.area))} − ${s4(Math.min(a.area, c.area))} = ${s4(value)}`);
    }
  } else {
    const x = p.mode === "le" ? b.hi : b.lo;
    name = p.mode === "le" ? `P(x̄ ≤ ${fmt(x)})` : `P(x̄ ≥ ${fmt(x)})`;
    const r = look(x);
    zs.push(r.z);
    const wholeHalf = p.mode === "le" ? r.z >= 0 : r.z <= 0;
    value = wholeHalf ? 0.5 + r.area : 0.5 - r.area;
    approx = r.capped;
    steps.push(
      r.capped
        ? wholeHalf
          ? `包含另一半：0.5 + A ≥ ${s4(value)} ≈ 1`
          : `尾巴：0.5 − A ≤ ${s4(value)} ≈ 0（幾乎不可能發生）`
        : `${wholeHalf ? "包含另一半：0.5 + A" : "尾巴：0.5 − A"} = ${s4(value)}`,
    );
  }
  // Beyond the table (|z| > 3.09) the printed area only bounds the answer.
  const answer = approx ? (value < 0.5 ? "≈ 0（< 0.001）" : "≈ 1（> 0.999）") : `= ${s4(value)}（${fmt(value * 100, 2)}%）`;
  return { se0, se, fpc, value, name, zs, steps, answer };
}

function bounds(p: Preset) {
  const se = p.sigma / Math.sqrt(p.n);
  return { lo: p.lo ?? p.mu - 3 * se, hi: p.hi ?? p.mu + 3 * se };
}

function Curves({ p, se, shade, marks }: { p: Preset; se: number; shade: { from: number; to: number }; marks: { x: number; label: string }[] }) {
  const W = 560;
  const H = 210;
  const pad = { l: 12, r: 12, t: 14, b: 30 };
  // Axis: μ ± 3σ of the population, so the sampling curve visibly narrows as n grows.
  const x0 = p.mu - 3 * p.sigma;
  const x1 = p.mu + 3 * p.sigma;
  const yMax = (normalPdf(0) / se) * 1.08;
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (y: number) => H - pad.b - (Math.min(y, yMax) / yMax) * (H - pad.t - pad.b);
  const f = (x: number, s: number) => normalPdf((x - p.mu) / s) / s;
  const pts = (a: number, b: number, s: number) =>
    Array.from({ length: 241 }, (_, i) => {
      const x = a + ((b - a) * i) / 240;
      return `${sx(x)},${sy(f(x, s))}`;
    }).join(" ");
  const L = Math.max(shade.from, x0);
  const R = Math.min(shade.to, x1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="母體分配與樣本平均數的抽樣分配" style={{ width: "100%", height: "auto", marginTop: "12px", display: "block" }}>
      {R > L && <polygon points={`${sx(L)},${sy(0)} ${pts(L, R, se)} ${sx(R)},${sy(0)}`} fill={tint(28)} />}
      {!p.skewed && <polyline points={pts(x0, x1, p.sigma)} fill="none" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={1.5} />}
      <polyline points={pts(x0, x1, se)} fill="none" stroke="var(--text)" strokeWidth={2} />
      <line x1={pad.l} y1={sy(0)} x2={W - pad.r} y2={sy(0)} stroke="var(--line-strong)" />
      <line x1={sx(p.mu)} y1={pad.t} x2={sx(p.mu)} y2={sy(0)} stroke="var(--line-strong)" />
      <text x={sx(p.mu)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)">
        μ = {fmt(p.mu)}
      </text>
      {marks
        .filter((m) => m.x >= x0 && m.x <= x1)
        .map((m, i) => (
          <g key={i}>
            <line x1={sx(m.x)} y1={pad.t} x2={sx(m.x)} y2={sy(0)} stroke="var(--text)" strokeDasharray="4 3" />
            <text x={sx(m.x) + (i % 2 ? -4 : 4)} y={pad.t + 10} textAnchor={i % 2 ? "end" : "start"} fontSize="11" fill="var(--text)">
              {m.label}
            </text>
          </g>
        ))}
    </svg>
  );
}

/** Probability of a sample mean: SE = σ/√n (× FPC when n/N ≥ 5%), z = (x̄ − μ)/SE, the course's 0-to-z table. */
export default function SampleMeanExplorer({ presets }: { presets: Preset[] }) {
  const [k, setK] = useState(0);
  const p = presets[k];
  const [n, setN] = useState(p.n);
  const choose = (i: number) => {
    setK(i);
    setN(presets[i].n);
  };
  const r = solve(p, n);
  const b = bounds(p);
  const shade = p.mode === "le" ? { from: -Infinity, to: b.hi } : p.mode === "ge" ? { from: b.lo, to: Infinity } : { from: b.lo, to: b.hi };
  const xs = p.mode === "between" ? [b.lo, b.hi] : [p.mode === "le" ? b.hi : b.lo];
  const marks = xs.map((x, i) => ({ x, label: `x̄=${fmt(x)}, z=${s2(r.zs[i])}` }));
  const maxN = p.N !== undefined ? Math.min(p.N - 1, Math.max(4 * p.n, 60)) : Math.max(4 * p.n, 60);
  const describe = (q: Preset) => {
    const s = solve(q, q.n);
    return `${q.label}（μ = ${q.mu}、σ = ${q.sigma}、n = ${q.n}${q.N !== undefined ? `、N = ${q.N}` : ""}）：${s.steps.join("；")}；答案 ${s.name} ${s.answer}`;
  };

  return (
    <Interactive
      description={`樣本平均數求機率的互動示範：樣本平均數 x̄ 的抽樣分配中心是 μ、標準差是標準誤 σx̄ = σ/√n；若從有限母體取出不放回且 n/N ≥ 5%，標準誤再乘有限母體校正因子 FPC = √((N − n)/(N − 1))。再用 z = (x̄ − μ)/σx̄ 標準化，查「0 到 z」表，用 0.5 加減組出機率。虛線是母體分配（σ），實線是 x̄ 的抽樣分配（σx̄），n 越大實線越瘦高。${presets.map(describe).join("。")}。`}
    >
      <div style={panel}>
        <div style={row}>
          {presets.map((q, i) => (
            <Chip key={q.label} active={i === k} onClick={() => choose(i)}>
              {q.label}
            </Chip>
          ))}
        </div>
        <div style={{ marginTop: "12px" }}>
          <Slider label="樣本數 n" value={n} min={1} max={maxN} step={1} onChange={setN} />
        </div>
        {n !== p.n && (
          <div style={{ ...row, marginTop: "4px" }}>
            <Chip onClick={() => setN(p.n)}>回到題目的 n = {p.n}</Chip>
          </div>
        )}
        <Curves p={p} se={r.se} shade={shade} marks={marks} />
        <p style={{ ...muted, margin: "4px 0 0" }}>
          {p.skewed
            ? `母體不是常態（σ = ${fmt(p.sigma)}），不畫；實線是 x̄ 的抽樣分配（標準誤 ${s4(r.se)}），n 夠大時靠中央極限定理近似常態${n < 30 ? "（n < 30，近似不可靠）" : ""}。`
            : `虛線：母體分配（標準差 σ = ${fmt(p.sigma)}）；實線：x̄ 的抽樣分配（標準誤 ${s4(r.se)}）。`}
        </p>
        <div style={formula}>{r.steps.join("\n")}</div>
        <p style={{ ...muted, margin: "8px 0 0" }}>
          陰影面積 {r.name} {r.answer}{p.unit ? `；單位：${p.unit}` : ""}。
        </p>
      </div>
    </Interactive>
  );
}
