import { useState } from "react";
import { Interactive } from "zyninote";
import { Chip, fmt, formula, muted, panel, row, Slider, tint } from "./prob-ui.tsx";
import { normalPdf, roundZ, zFromTableArea, zTableArea, Z_TABLE_MAX } from "./stats-math.ts";

type Mode = "le" | "between" | "ge";
/** Forward: X ~ N(μ, σ²) and an interval → probability. lo / hi are the interval ends; "le" only uses hi, "ge" only uses lo. */
type Forward = { label: string; mu: number; sigma: number; mode: Mode; lo?: number; hi?: number; unit?: string };
/** Reverse: a tail probability p → the cut-off x (given μ) or the mean μ (given x). */
type Reverse = { label: string; sigma: number; p: number; side: "left" | "right"; solve: "x" | "mu"; mu?: number; x?: number; unit?: string };
type Props = { kind: "forward"; presets: Forward[] } | { kind: "reverse"; presets: Reverse[] };

const s4 = (x: number) => x.toFixed(4);
const s2 = (x: number) => x.toFixed(2);
const signed = (x: number) => (x < 0 ? `(${fmt(x)})` : fmt(x));

/** One z: standardize, round to 2 decimals, read the 0-to-z table. */
function look(x: number, mu: number, sigma: number) {
  const raw = (x - mu) / sigma;
  const z = roundZ(raw);
  const capped = Math.abs(z) > Z_TABLE_MAX;
  const area = zTableArea(z);
  const line =
    `z = (x − μ)/σ = (${fmt(x)} − ${fmt(mu)})/${fmt(sigma)} = ${fmt(raw)}` +
    (Math.abs(raw - z) > 1e-9 ? ` → 取兩位 ${s2(z)}` : "") +
    `\n查表 |z| = ${s2(Math.min(Math.abs(z), Z_TABLE_MAX))}：0 到 z 的面積 A = ${s4(area)}` +
    (capped ? `（超過表格最大值 3.09，視為 ${s4(area)} ≈ 0.5）` : "");
  return { raw, z, area, line };
}

function forward(p: Forward, mu: number, sigma: number, mode: Mode, lo: number, hi: number) {
  const steps: string[] = [];
  let value: number;
  let name: string;
  const zs: number[] = [];
  if (mode === "between") {
    name = `P(${fmt(lo)} ≤ X ≤ ${fmt(hi)})`;
    const a = look(lo, mu, sigma);
    const b = look(hi, mu, sigma);
    zs.push(a.z, b.z);
    steps.push(`下限：${a.line}`, `上限：${b.line}`);
    if (a.z < 0 && b.z > 0) {
      value = a.area + b.area;
      steps.push(`兩個 z 在 0 的兩側 → 面積相加：${name} = ${s4(a.area)} + ${s4(b.area)} = ${s4(value)}`);
    } else {
      value = Math.abs(b.area - a.area);
      steps.push(
        `兩個 z 在 0 的同一側 → 大面積減小面積：${name} = ${s4(Math.max(a.area, b.area))} − ${s4(Math.min(a.area, b.area))} = ${s4(value)}`,
      );
    }
  } else {
    const x = mode === "le" ? hi : lo;
    name = mode === "le" ? `P(X ≤ ${fmt(x)})` : `P(X ≥ ${fmt(x)})`;
    const r = look(x, mu, sigma);
    zs.push(r.z);
    steps.push(r.line);
    // "le" with z ≥ 0, or "ge" with z ≤ 0, covers the whole half plus A.
    const wholeHalf = mode === "le" ? r.z >= 0 : r.z <= 0;
    value = wholeHalf ? 0.5 + r.area : 0.5 - r.area;
    const side = wholeHalf ? "包含整個另一半（0.5）再加上 A" : "只剩尾巴：半邊 0.5 減掉 A";
    steps.push(`${side}：${name} = 0.5 ${wholeHalf ? "+" : "−"} ${s4(r.area)} = ${s4(value)}`);
  }
  return { value, steps, name, zs };
}

function reverse(p: Reverse, prob: number, sigma: number) {
  const inner = 0.5 - prob;
  const hit = zFromTableArea(inner);
  const z = p.side === "left" ? -hit.z : hit.z;
  const tail = p.side === "left" ? `P(X ≤ x) = ${fmt(prob)}（左尾）` : `P(X ≥ x) = ${fmt(prob)}（右尾）`;
  const steps = [
    `畫圖：${tail}`,
    `內部面積（0 到 z）= 0.5 − ${fmt(prob)} = ${s4(inner)}`,
    (hit.tie
      ? `反查表：${s4(hit.area)}（z = ${s2(hit.z)}）和 ${s4(hit.tie.area)}（z = ${s2(hit.tie.z)}）離 ${s4(inner)} 一樣近，` +
        `可取兩者之一或取中間 ${fmt((hit.z + hit.tie.z) / 2, 3)}；這裡用 |z| = ${s2(hit.z)}`
      : `反查表：最接近 ${s4(inner)} 的表值是 ${s4(hit.area)}，對應 |z| = ${s2(hit.z)}`) +
      (p.side === "left" ? `；在平均數左側，取 z = ${s2(z)}` : `；在平均數右側，z = ${s2(z)}`),
  ];
  let mu: number;
  let x: number;
  if (p.solve === "x") {
    mu = p.mu!;
    x = mu + z * sigma;
    steps.push(`代入 X = μ + zσ = ${fmt(mu)} + ${signed(z)} × ${fmt(sigma)} = ${fmt(x)}`);
  } else {
    x = p.x!;
    mu = x - z * sigma;
    steps.push(`由 z = (x − μ)/σ：${s2(z)} = (${fmt(x)} − μ)/${fmt(sigma)} → μ = x − zσ = ${fmt(x)} − ${signed(z)} × ${fmt(sigma)} = ${fmt(mu)}`);
  }
  return { mu, x, z, hit, steps };
}

/** Rows of the 0-to-z table around the z values used, with the read cells marked. */
function TableSlice({ zs }: { zs: number[] }) {
  const used = zs.map((z) => Math.min(Math.abs(z), Z_TABLE_MAX));
  const rows = [...new Set(used.map((z) => Math.floor(z * 10 + 1e-9) / 10))].sort((a, b) => a - b);
  const cell = { padding: "2px 6px", textAlign: "right" as const, fontFamily: "var(--mono)" };
  return (
    <div style={{ overflowX: "auto", marginTop: "8px" }}>
      <table style={{ borderCollapse: "collapse", fontSize: "var(--fs-sm)", width: "100%" }}>
        <thead>
          <tr>
            <th style={{ ...cell, borderBottom: "1px solid var(--line-strong)" }}>z</th>
            {Array.from({ length: 10 }, (_, c) => (
              <th
                key={c}
                style={{
                  ...cell,
                  borderBottom: "1px solid var(--line-strong)",
                  background: used.some((z) => Math.round(z * 100) % 10 === c) ? tint(10) : undefined,
                }}
              >
                {(c / 100).toFixed(2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <th style={{ ...cell, background: tint(10) }}>{r.toFixed(1)}</th>
              {Array.from({ length: 10 }, (_, c) => {
                const z = Math.round(r * 100 + c) / 100;
                const hit = used.some((u) => Math.abs(u - z) < 1e-9);
                return (
                  <td
                    key={c}
                    style={{
                      ...cell,
                      fontWeight: hit ? 700 : undefined,
                      outline: hit ? "2px solid var(--text)" : undefined,
                      color: hit ? "var(--text)" : "var(--muted)",
                    }}
                  >
                    {z > Z_TABLE_MAX ? "" : s4(zTableArea(z))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Shade = { from: number; to: number };
function Bell({ mu, sigma, x0, x1, yMax, shade, marks, ghost }: {
  mu: number;
  sigma: number;
  x0: number;
  x1: number;
  yMax: number;
  shade: Shade;
  marks: { x: number; label: string }[];
  ghost?: { mu: number; sigma: number };
}) {
  const W = 560;
  const H = 220;
  const pad = { l: 12, r: 12, t: 12, b: 44 };
  const f = (x: number, m = mu, s = sigma) => normalPdf((x - m) / s) / s;
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (y: number) => H - pad.b - (Math.min(y, yMax) / yMax) * (H - pad.t - pad.b);
  const pts = (a: number, b: number, m = mu, s = sigma) =>
    Array.from({ length: 201 }, (_, i) => {
      const x = a + ((b - a) * i) / 200;
      return `${sx(x)},${sy(f(x, m, s))}`;
    }).join(" ");
  const L = Math.max(shade.from, x0);
  const R = Math.min(shade.to, x1);
  const ticks = [-3, -2, -1, 0, 1, 2, 3].map((k) => mu + k * sigma).filter((t) => t >= x0 && t <= x1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="常態分配曲線與陰影面積" style={{ width: "100%", height: "auto", marginTop: "12px", display: "block" }}>
      {R > L && <polygon points={`${sx(L)},${sy(0)} ${pts(L, R)} ${sx(R)},${sy(0)}`} fill={tint(28)} />}
      {ghost && <polyline points={pts(x0, x1, ghost.mu, ghost.sigma)} fill="none" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={1.5} />}
      <polyline points={pts(x0, x1)} fill="none" stroke="var(--text)" strokeWidth={2} />
      <line x1={pad.l} y1={sy(0)} x2={W - pad.r} y2={sy(0)} stroke="var(--line-strong)" />
      <line x1={sx(mu)} y1={sy(f(mu))} x2={sx(mu)} y2={sy(0)} stroke="var(--line-strong)" />
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={sx(t)} y1={sy(0)} x2={sx(t)} y2={sy(0) + 4} stroke="var(--line-strong)" />
          <text x={sx(t)} y={H - 26} textAnchor="middle" fontSize="11" fill="var(--muted)">
            {fmt(t, 2)}
          </text>
          <text x={sx(t)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)">
            z={Math.round((t - mu) / sigma)}
          </text>
        </g>
      ))}
      {marks
        .filter((m) => m.x >= x0 && m.x <= x1)
        .map((m, i) => (
          <g key={i}>
            <line x1={sx(m.x)} y1={pad.t} x2={sx(m.x)} y2={sy(0)} stroke="var(--text)" strokeDasharray="4 3" />
            <text x={sx(m.x) + (i % 2 ? -4 : 4)} y={pad.t + 12} textAnchor={i % 2 ? "end" : "start"} fontSize="12" fill="var(--text)">
              {m.label}
            </text>
          </g>
        ))}
    </svg>
  );
}

/** Fill the bound a preset leaves out, on the correct side of the one it gives. */
function bounds(p: Forward) {
  if (p.lo !== undefined && p.hi !== undefined) return { lo: p.lo, hi: Math.max(p.lo, p.hi) };
  if (p.hi !== undefined) return { lo: Math.min(p.mu - p.sigma, p.hi - p.sigma), hi: p.hi };
  if (p.lo !== undefined) return { lo: p.lo, hi: Math.max(p.mu + p.sigma, p.lo + p.sigma) };
  return { lo: p.mu - p.sigma, hi: p.mu + p.sigma };
}

function ForwardExplorer({ presets }: { presets: Forward[] }) {
  const [k, setK] = useState(0);
  const p = presets[k];
  const [mu, setMu] = useState(p.mu);
  const [sigma, setSigma] = useState(p.sigma);
  const [mode, setMode] = useState<Mode>(p.mode);
  const [lo, setLo] = useState(bounds(p).lo);
  const [hi, setHi] = useState(bounds(p).hi);
  const choose = (i: number) => {
    const q = presets[i];
    setK(i);
    setMu(q.mu);
    setSigma(q.sigma);
    setMode(q.mode);
    setLo(bounds(q).lo);
    setHi(bounds(q).hi);
  };
  // Axes fixed per preset, so moving μ shifts the bell and growing σ flattens it.
  const x0 = p.mu - 4 * p.sigma;
  const x1 = p.mu + 4 * p.sigma;
  const yMax = (normalPdf(0) / (0.5 * p.sigma)) * 1.05;
  const step = p.sigma / 100;
  const r = forward(p, mu, sigma, mode, lo, hi);
  const shade = mode === "le" ? { from: -Infinity, to: hi } : mode === "ge" ? { from: lo, to: Infinity } : { from: lo, to: hi };
  const marks =
    mode === "between"
      ? [
          { x: lo, label: `x=${fmt(lo, 2)}, z=${s2(r.zs[0])}` },
          { x: hi, label: `x=${fmt(hi, 2)}, z=${s2(r.zs[1])}` },
        ]
      : [{ x: mode === "le" ? hi : lo, label: `x=${fmt(mode === "le" ? hi : lo, 2)}, z=${s2(r.zs[0])}` }];
  const describe = (q: Forward) => {
    const b = bounds(q);
    const s = forward(q, q.mu, q.sigma, q.mode, b.lo, b.hi);
    return `${q.label}：X~N(${q.mu}, ${q.sigma}²)，${s.steps.join("；").replace(/\n/g, "；")}`;
  };
  const moved = mu !== p.mu || sigma !== p.sigma;

  return (
    <Interactive
      description={`常態分配求機率的互動示範（課本用的是「0 到 z 的面積」表）：先標準化 z = (x − μ)/σ 並取到小數第二位，查表得到 0 到 |z| 的面積 A，再依位置組合：P(X ≤ x) 在 z ≥ 0 時 = 0.5 + A、z < 0 時 = 0.5 − A；P(X ≥ x) 相反；介於兩值之間時，兩個 z 在 0 的兩側就相加，同側就相減。拖動 σ 時曲線變矮變寬（標準差越大越分散），拖動 μ 時整條曲線平移。${presets.map(describe).join("。")}。`}
    >
      <div style={panel}>
        <div style={row}>
          {presets.map((q, i) => (
            <Chip key={q.label} active={i === k} onClick={() => choose(i)}>
              {q.label}
            </Chip>
          ))}
        </div>
        <div style={{ display: "grid", gap: "4px", marginTop: "12px" }}>
          <Slider label="μ" value={mu} min={p.mu - 2 * p.sigma} max={p.mu + 2 * p.sigma} step={step} onChange={setMu} />
          <Slider label="σ" value={sigma} min={p.sigma / 2} max={p.sigma * 2.5} step={step} onChange={setSigma} />
          {mode !== "le" && <Slider label="下限 x" value={lo} min={x0} max={x1} step={step} onChange={(x) => setLo(mode === "between" ? Math.min(x, hi) : x)} />}
          {mode !== "ge" && <Slider label="上限 x" value={hi} min={x0} max={x1} step={step} onChange={(x) => setHi(mode === "between" ? Math.max(x, lo) : x)} />}
        </div>
        <div style={{ ...row, marginTop: "8px" }}>
          {(["le", "between", "ge"] as Mode[]).map((m) => (
            <Chip
              key={m}
              active={m === mode}
              onClick={() => {
                if (m === "between" && lo >= hi) setHi(lo + p.sigma);
                setMode(m);
              }}
            >
              {m === "le" ? "小於等於 ≤" : m === "between" ? "介於" : "大於等於 ≥"}
            </Chip>
          ))}
          {moved && (
            <Chip onClick={() => (setMu(p.mu), setSigma(p.sigma))}>回到題目的 μ、σ</Chip>
          )}
        </div>
        <Bell mu={mu} sigma={sigma} x0={x0} x1={x1} yMax={yMax} shade={shade} marks={marks} ghost={moved ? { mu: p.mu, sigma: p.sigma } : undefined} />
        <div style={formula}>{r.steps.join("\n")}</div>
        <TableSlice zs={r.zs} />
        <p style={{ ...muted, margin: "8px 0 0" }}>
          陰影面積 = {r.name} = {s4(r.value)}（{fmt(r.value * 100, 2)}%）{p.unit ? `；x 的單位：${p.unit}` : ""}
          {moved ? "；虛線是題目原本的曲線" : ""}。
        </p>
      </div>
    </Interactive>
  );
}

function ReverseExplorer({ presets }: { presets: Reverse[] }) {
  const [k, setK] = useState(0);
  const p = presets[k];
  const [prob, setProb] = useState(p.p);
  const choose = (i: number) => {
    setK(i);
    setProb(presets[i].p);
  };
  const r = reverse(p, prob, p.sigma);
  const base = reverse(p, p.p, p.sigma);
  const x0 = base.mu - 4 * p.sigma;
  const x1 = base.mu + 4 * p.sigma;
  const yMax = (normalPdf(0) / p.sigma) * 1.1;
  const shade = p.side === "left" ? { from: -Infinity, to: r.x } : { from: r.x, to: Infinity };
  const label = p.solve === "x" ? `x = ${fmt(r.x)}` : `x = ${fmt(r.x)}，μ = ${fmt(r.mu)}`;
  const describe = (q: Reverse) => {
    const s = reverse(q, q.p, q.sigma);
    return `${q.label}：σ = ${q.sigma}，${s.steps.join("；")}`;
  };

  return (
    <Interactive
      description={`常態分配反向查表（已知機率，求數值）：尾巴機率 p → 內部面積 0.5 − p → 在表中找最接近的面積得到 |z|（在平均數左側取負號）→ 代入 X = μ + zσ 求臨界值，或 μ = X − zσ 求平均數。${presets.map(describe).join("。")}。`}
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
          <Slider label={p.side === "left" ? "左尾 p" : "右尾 p"} value={prob} min={0.005} max={0.5} step={0.005} onChange={setProb} />
        </div>
        <Bell mu={r.mu} sigma={p.sigma} x0={x0} x1={x1} yMax={yMax} shade={shade} marks={[{ x: r.x, label: `x=${fmt(r.x, 2)}, z=${s2(r.z)}` }]} />
        <div style={formula}>{r.steps.join("\n")}</div>
        <TableSlice zs={r.hit.tie ? [r.hit.z, r.hit.tie.z] : [r.hit.z]} />
        <p style={{ ...muted, margin: "8px 0 0" }}>
          陰影 = 尾巴機率 {fmt(prob)}；{label}
          {p.unit ? `（${p.unit}）` : ""}。
        </p>
      </div>
    </Interactive>
  );
}

/** Normal distribution: forward (x → z → table → probability) or reverse (probability → table → z → x or μ), using the course's 0-to-z table. */
export default function NormalExplorer(props: Props) {
  return props.kind === "forward" ? <ForwardExplorer presets={props.presets} /> : <ReverseExplorer presets={props.presets} />;
}
