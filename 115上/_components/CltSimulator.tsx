import { useMemo, useState } from "react";
import { Interactive } from "zyninote";
import { Bars } from "./chart-ui.tsx";
import { Chip, fmt, formula, muted, panel, row, Slider, tint } from "./prob-ui.tsx";
import { normalPdf, rng } from "./stats-math.ts";

/** A population as value → count (or weight). */
type Pop = { key: string; label: string; values: number[]; weights: number[]; note: string };

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const POPS: Pop[] = [
  {
    key: "aspen",
    label: "Aspen 持有基金數（右偏）",
    values: range(0, 6),
    weights: [17, 37, 57, 33, 32, 21, 3],
    note: "200 位客戶持有的共同基金數，2 檔最多、右偏",
  },
  { key: "uniform", label: "均勻（擲骰子）", values: range(1, 6), weights: [1, 1, 1, 1, 1, 1], note: "1 到 6 機率相同" },
  {
    key: "skew",
    label: "高度右偏",
    values: range(0, 15),
    weights: range(0, 15).map((k) => 0.68 ** k),
    note: "像等待時間：小的值最多，尾巴拖向右邊",
  },
  {
    key: "bimodal",
    label: "雙峰",
    values: range(0, 10),
    weights: [5, 9, 6, 2, 0.6, 0.3, 0.6, 2, 6, 9, 5],
    note: "兩群人混在一起，中間反而最少",
  },
];

const REPS = 500;

function stats(p: Pop) {
  const W = p.weights.reduce((s, w) => s + w, 0);
  const mu = p.values.reduce((s, v, i) => s + v * p.weights[i], 0) / W;
  const sigma = Math.sqrt(p.values.reduce((s, v, i) => s + p.weights[i] * (v - mu) ** 2, 0) / W);
  return { W, mu, sigma };
}

/** 500 sample means of size n, drawn with replacement (an effectively infinite population). */
function simulate(p: Pop, n: number, seed: number) {
  const { W } = stats(p);
  const cum: number[] = [];
  p.weights.reduce((s, w, i) => ((cum[i] = (s + w) / W), s + w), 0);
  const rand = rng(seed * 104729 + n * 31 + p.key.length);
  const draw = () => {
    const u = rand();
    const i = cum.findIndex((c) => u < c);
    return p.values[i === -1 ? p.values.length - 1 : i];
  };
  return Array.from({ length: REPS }, () => {
    let s = 0;
    for (let j = 0; j < n; j++) s += draw();
    return s / n;
  });
}

function Histogram({ means, vmin, vmax, n, mu, se }: { means: number[]; vmin: number; vmax: number; n: number; mu: number; se: number }) {
  const W = 560;
  const H = 200;
  const pad = { l: 12, r: 12, t: 14, b: 30 };
  // Integer populations give means on the lattice vmin + k/n; each bin holds g whole lattice steps, centred on them,
  // so no bin is empty just because no attainable mean falls in it.
  const g = Math.max(1, Math.ceil(((vmax - vmin) * n + 1) / 48));
  const width = g / n;
  const bins = Math.floor(((vmax - vmin) * n) / g + 0.5) + 1;
  const lo = vmin - width / 2;
  const hi = Math.max(vmax + 0.5, lo + bins * width);
  const counts = Array(bins).fill(0);
  for (const m of means) counts[Math.min(bins - 1, Math.max(0, Math.floor((m - lo) / width + 1e-9)))]++;
  const curve = (x: number) => (REPS * width * normalPdf((x - mu) / se)) / se;
  const yMax = Math.max(...counts, curve(mu)) * 1.08;
  const sx = (x: number) => pad.l + ((x - lo) / (hi - lo)) * (W - pad.l - pad.r);
  const sy = (y: number) => H - pad.b - (Math.min(y, yMax) / yMax) * (H - pad.t - pad.b);
  const avg = means.reduce((s, m) => s + m, 0) / means.length;
  const ticks = Array.from({ length: Math.floor(hi - lo) + 1 }, (_, i) => Math.ceil(lo) + i).filter((t) => t <= hi);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${REPS} 個樣本平均數的直方圖`} style={{ width: "100%", height: "auto", display: "block", marginTop: "8px" }}>
      {counts.map((c, i) => (
        <rect key={i} x={sx(lo + i * width)} y={sy(c)} width={sx(lo + width) - sx(lo)} height={sy(0) - sy(c)} fill={tint(45)} stroke="var(--background)" strokeWidth={0.6} />
      ))}
      <polyline
        points={Array.from({ length: 241 }, (_, i) => {
          const x = lo + ((hi - lo) * i) / 240;
          return `${sx(x)},${sy(curve(x))}`;
        }).join(" ")}
        fill="none"
        stroke="var(--text)"
        strokeWidth={1.8}
      />
      <line x1={pad.l} x2={W - pad.r} y1={sy(0)} y2={sy(0)} stroke="var(--line-strong)" />
      <line x1={sx(mu)} x2={sx(mu)} y1={pad.t} y2={sy(0)} stroke="var(--text)" strokeDasharray="4 3" />
      <text x={sx(mu) + 4} y={pad.t + 8} fontSize="11" fill="var(--text)">
        μ = {fmt(mu, 3)}
      </text>
      <line x1={sx(avg)} x2={sx(avg)} y1={pad.t + 14} y2={sy(0)} stroke="var(--muted)" strokeDasharray="1 3" strokeWidth={2} />
      {ticks.map((t) => (
        <text key={t} x={sx(t)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)">
          {t}
        </text>
      ))}
    </svg>
  );
}

/** Sampling distribution of x̄ by simulation: any population, 500 samples of size n → centre μ, spread σ/√n, shape → normal (CLT). */
export default function CltSimulator({ initial = "aspen", n: n0 = 10 }: { initial?: string; n?: number }) {
  const [key, setKey] = useState(initial);
  const [n, setN] = useState(n0);
  const [seed, setSeed] = useState(1);
  const p = POPS.find((q) => q.key === key) ?? POPS[0];
  const { mu, sigma } = stats(p);
  const se = sigma / Math.sqrt(n);
  const means = useMemo(() => simulate(p, n, seed), [p, n, seed]);
  const avg = means.reduce((s, m) => s + m, 0) / REPS;
  const sd = Math.sqrt(means.reduce((s, m) => s + (m - avg) ** 2, 0) / REPS);

  const describe = (q: Pop) => {
    const s = stats(q);
    return `${q.label}（${q.note}）：μ = ${fmt(s.mu, 3)}、σ = ${fmt(s.sigma, 3)}，σ/√n 在 n = 2、5、10、30 時分別是 ${[2, 5, 10, 30].map((k) => fmt(s.sigma / Math.sqrt(k), 3)).join("、")}`;
  };

  return (
    <Interactive
      description={`樣本平均數的抽樣分配模擬：從母體抽出 n 個（抽出放回，相當於無限母體）算 x̄，重複 ${REPS} 次，把 ${REPS} 個 x̄ 畫成直方圖。三個特性：(1) 不偏，直方圖的中心 ≈ μ（定理 1：μx̄ = μ）；(2) 變異變小，直方圖的標準差 ≈ σ/√n（定理 2，n 變 4 倍標準誤減半）；(3) 形狀趨近常態，不論母體是右偏、均勻或雙峰，n 越大直方圖越像鐘形（中央極限定理，n ≥ 30 為保守門檻；對稱的母體 n = 2、3 就已接近常態，高度偏態的母體需要較大的 n）。直方圖上的實線是 N(μ, (σ/√n)²) 的理論曲線。${POPS.map(describe).join("。")}。`}
    >
      <div style={panel}>
        <div style={row}>
          {POPS.map((q) => (
            <Chip key={q.key} active={q.key === p.key} onClick={() => setKey(q.key)}>
              {q.label}
            </Chip>
          ))}
        </div>
        <p style={{ ...muted, margin: "8px 0 0" }}>母體：{p.note}。μ = {fmt(mu, 3)}，σ = {fmt(sigma, 3)}。</p>
        <Bars
          values={p.weights}
          labels={p.values.map(String)}
          touching
          ariaLabel="母體分配"
          marks={[{ at: mu - p.values[0] + 0.5, label: "μ" }]}
        />
        <div style={{ display: "grid", gap: "4px", marginTop: "8px" }}>
          <Slider label="樣本數 n" value={n} min={1} max={50} step={1} onChange={setN} />
        </div>
        <div style={{ ...row, marginTop: "6px" }}>
          {[2, 5, 10, 30].map((k) => (
            <Chip key={k} active={k === n} onClick={() => setN(k)}>
              n = {k}
            </Chip>
          ))}
          <Chip onClick={() => setSeed(seed + 1)}>重新抽 {REPS} 次</Chip>
        </div>
        <Histogram means={means} vmin={Math.min(...p.values)} vmax={Math.max(...p.values)} n={n} mu={mu} se={se} />
        <p style={{ ...muted, margin: "2px 0 0" }}>
          橫軸和母體相同。長條：{REPS} 個 x̄；實線：理論的 N(μ, (σ/√n)²)；粗點線：{REPS} 個 x̄ 的總平均。
        </p>
        <div style={formula}>
          {`                模擬（${REPS} 個 x̄）     理論\n` +
            `中心 μx̄        ${fmt(avg, 3).padEnd(20)} μ = ${fmt(mu, 3)}\n` +
            `標準誤 σx̄      ${fmt(sd, 3).padEnd(20)} σ/√n = ${fmt(sigma, 3)}/√${n} = ${fmt(se, 3)}`}
        </div>
      </div>
    </Interactive>
  );
}
