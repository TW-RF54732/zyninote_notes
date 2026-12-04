import { useState } from "react";
import { Interactive } from "zyninote";
import { Chip, fmt, formula, muted, panel, row, Slider, tint } from "./prob-ui.tsx";
import { mean, pick, rng } from "./stats-math.ts";

type Props = {
  /** The whole population, in its original order. */
  data: number[];
  /** Name of one element, e.g. "大樓"; elements are numbered 1, 2, … in data order. */
  item: string;
  unit?: string;
  /** Sample sizes described in the text; the first one is shown initially. */
  sizes: number[];
  /** Round μ to this many decimals before computing errors, as the handout does (e.g. 0 → 158,972). */
  muDigits?: number;
};

const num = (x: number, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString("en-US", { maximumFractionDigits: d });
const signed = (x: number, d = 2) => (x > 0 ? "+" : "") + num(x, d);

function extremes(data: number[], n: number, mu: number) {
  const order = data.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const low = order.slice(0, n);
  const high = order.slice(-n).reverse();
  const lowMean = mean(low.map((e) => e.v));
  const highMean = mean(high.map((e) => e.v));
  return { low, high, lowMean, highMean, lowErr: lowMean - mu, highErr: highMean - mu };
}

/** Extreme sampling error: the n smallest and n largest values bound every possible sampling error x̄ − μ. */
export default function SamplingErrorRange({ data, item, unit = "", sizes, muDigits }: Props) {
  const N = data.length;
  const rawMu = mean(data);
  const mu = muDigits === undefined ? rawMu : Math.round(rawMu * 10 ** muDigits) / 10 ** muDigits;
  const [n, setN] = useState(sizes[0]);
  const [seed, setSeed] = useState(0);
  const e = extremes(data, n, mu);
  const sample = seed === 0 ? null : pick(N, n, rng(seed * 7919 + n));
  const sampleMean = sample ? mean(sample.map((i) => data[i])) : 0;
  const lowSet = new Set(e.low.map((x) => x.i));
  const highSet = new Set(e.high.map((x) => x.i));
  const sampleSet = new Set(sample ?? []);

  // Error axis shared by every n, so shrinking is visible.
  const widest = extremes(data, 1, mu);
  const a0 = widest.lowErr;
  const a1 = widest.highErr;
  const W = 560;
  const sx = (x: number) => 16 + ((x - a0) / (a1 - a0)) * (W - 32);
  const max = Math.max(...data);

  const describe = (k: number) => {
    const r = extremes(data, k, mu);
    return (
      `n = ${k}：最小的 ${k} 個（${item} ${r.low.map((x) => x.i + 1).join("、")}）平均 ${num(r.lowMean)}，最大負向誤差 ${signed(r.lowErr)}；` +
      `最大的 ${k} 個（${item} ${r.high.map((x) => x.i + 1).join("、")}）平均 ${num(r.highMean)}，最大正向誤差 ${signed(r.highErr)}；` +
      `任何 n = ${k} 的樣本，抽樣誤差都落在 ${signed(r.lowErr)} 到 ${signed(r.highErr)} 之間`
    );
  };

  return (
    <Interactive
      description={`極端抽樣誤差範圍：母體共 ${N} 個${item}，數值依序為 ${data.map((v) => num(v)).join("、")}，母體平均 μ = ${num(mu)}${unit}。抽樣誤差 = x̄ − μ。把資料排序後，抽到「最小的 n 個」得到最大負向誤差，抽到「最大的 n 個」得到最大正向誤差，所有可能樣本的誤差都在這兩者之間；n 越大，範圍越窄。${sizes.map(describe).join("。")}。`}
    >
      <div style={panel}>
        <Slider label="樣本數 n" value={n} min={1} max={N - 1} step={1} onChange={(v) => (setN(v), setSeed(0))} />
        <div style={{ ...row, marginTop: "8px" }}>
          {sizes.map((k) => (
            <Chip key={k} active={k === n} onClick={() => (setN(k), setSeed(0))}>
              n = {k}
            </Chip>
          ))}
          <Chip onClick={() => setSeed(seed + 1)}>隨機抽一組 n = {n}</Chip>
        </div>

        <div style={{ display: "grid", gap: "3px", marginTop: "12px", fontSize: "var(--fs-sm)" }}>
          {data.map((v, i) => {
            const tag = lowSet.has(i) ? "最小" : highSet.has(i) ? "最大" : "";
            return (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "64px 1fr 96px", gap: "8px", alignItems: "center" }}>
                <span style={{ fontFamily: "var(--mono)", color: "var(--muted)" }}>
                  {item} {i + 1}
                </span>
                <div style={{ position: "relative", height: "14px" }}>
                  <div
                    style={{
                      width: `${(v / max) * 100}%`,
                      height: "100%",
                      borderRadius: "var(--radius-sm)",
                      background: tag ? tint(tag === "最小" ? 35 : 70) : tint(12),
                      outline: sampleSet.has(i) ? "2px solid var(--text)" : undefined,
                    }}
                  />
                  <div style={{ position: "absolute", top: 0, bottom: 0, left: `${(rawMu / max) * 100}%`, borderLeft: "1px dashed var(--text)" }} />
                </div>
                <span style={{ fontFamily: "var(--mono)", textAlign: "right" }}>
                  {num(v)} {tag && <span style={{ color: "var(--muted)" }}>{tag}</span>}
                </span>
              </div>
            );
          })}
        </div>
        <p style={{ ...muted, margin: "6px 0 0" }}>
          虛線是 μ。淺色是最小的 {n} 個，深色是最大的 {n} 個{sample ? "，外框是這次隨機抽到的樣本" : ""}。
        </p>

        <svg viewBox={`0 0 ${W} 70`} role="img" aria-label="抽樣誤差的可能範圍" style={{ width: "100%", height: "auto", display: "block", marginTop: "8px" }}>
          <line x1={16} x2={W - 16} y1={34} y2={34} stroke="var(--line-strong)" />
          <line x1={sx(0)} x2={sx(0)} y1={18} y2={50} stroke="var(--text)" strokeDasharray="3 3" />
          <text x={sx(0)} y={64} textAnchor="middle" fontSize="11" fill="var(--muted)">
            0（x̄ = μ）
          </text>
          <rect x={sx(e.lowErr)} y={28} width={Math.max(1, sx(e.highErr) - sx(e.lowErr))} height={12} fill={tint(45)} rx={3} />
          <text x={sx(e.lowErr)} y={20} textAnchor="middle" fontSize="11" fill="var(--text)">
            {signed(e.lowErr, 0)}
          </text>
          <text x={sx(e.highErr)} y={20} textAnchor="middle" fontSize="11" fill="var(--text)">
            {signed(e.highErr, 0)}
          </text>
          {sample && <circle cx={sx(sampleMean - mu)} cy={34} r={6} fill="var(--background)" stroke="var(--text)" strokeWidth={2} />}
        </svg>

        <div style={formula}>
          {`μ = ${num(mu)}${unit}${muDigits !== undefined && Math.abs(mu - rawMu) > 1e-9 ? `（${num(rawMu, 4)} 取 ${muDigits} 位）` : ""}\n` +
            `最小的 ${n} 個：x̄ = ${num(e.lowMean)} → 誤差 ${num(e.lowMean)} − ${num(mu)} = ${signed(e.lowErr)}\n` +
            `最大的 ${n} 個：x̄ = ${num(e.highMean)} → 誤差 ${num(e.highMean)} − ${num(mu)} = ${signed(e.highErr)}\n` +
            `範圍寬度 = ${num(e.highErr - e.lowErr)}` +
            (sample
              ? `\n這次抽到 ${item} ${sample.map((i) => i + 1).join("、")}：x̄ = ${num(sampleMean)}，誤差 ${signed(sampleMean - mu)}`
              : "")}
        </div>
      </div>
    </Interactive>
  );
}
