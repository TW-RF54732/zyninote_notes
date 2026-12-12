import { useState } from "react";
import { Interactive } from "zyninote";
import { MmSlider, mmMono, mmMuted, mmPanel, tint } from "./lp-plot.tsx";

const P = [
  [0.8, 0.1, 0.15],
  [0.15, 0.75, 0.2],
  [0.05, 0.15, 0.65],
];
const X0 = [500000, 300000, 200000];
const NAMES = ["品牌 A", "品牌 B", "品牌 C"];

const step = (x: number[]) => P.map((row) => row.reduce((s, p, j) => s + p * x[j], 0));

function iterate(k: number): number[] {
  let x = X0;
  for (let i = 0; i < k; i++) x = step(x);
  return x;
}

const fmt = (v: number) => Math.round(v).toLocaleString("en-US");

/** Brand switching as a Markov chain: x_{k+1} = P x_k, iterated week by week. */
export default function MarkovIterate() {
  const [k, setK] = useState(1);
  const x = iterate(k);
  const prev = iterate(Math.max(0, k - 1));
  const steady = iterate(400);
  const total = X0.reduce((a, b) => a + b, 0);
  const desc =
    "品牌轉換的馬可夫鏈：P 的第 j 欄是「目前用品牌 j 的顧客，下一期分別轉到 A、B、C 的比例」，每欄和為 1。P = [0.80 0.10 0.15; 0.15 0.75 0.20; 0.05 0.15 0.65]，x₀ = (500000, 300000, 200000)。" +
    `x₁ = Px₀ = (460000, 340000, 200000)，x₂ = Px₁ = (${iterate(2).map(fmt).join(", ")})，x_k = P^k x₀。` +
    `反覆相乘後趨近穩定狀態約 (${steady.map(fmt).join(", ")})，即市占率約 ${steady.map((v) => ((v / total) * 100).toFixed(1) + "%").join("、")}，總人數 1,000,000 保持不變。`;

  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <MmSlider label="期數 k" value={k} min={0} max={30} step={1} onChange={setK} show={String(k)} />
        <div style={{ display: "grid", gap: "6px", margin: "12px 0" }}>
          {x.map((v, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ ...mmMono, minWidth: "56px" }}>{NAMES[i]}</span>
              <div style={{ flex: 1, position: "relative", height: "18px", background: tint(6), borderRadius: "4px" }}>
                <div style={{ width: `${(v / 600000) * 100}%`, height: "100%", background: tint(40), borderRadius: "4px" }} />
                <div style={{ position: "absolute", left: `${(steady[i] / 600000) * 100}%`, top: "-2px", bottom: "-2px", width: "2px", background: "var(--text)" }} title="穩定狀態" />
              </div>
              <span style={{ ...mmMono, minWidth: "88px", textAlign: "right" }}>{fmt(v)}</span>
            </div>
          ))}
        </div>
        {k > 0 && (
          <div style={mmMono}>
            x_{k} = P·x_{k - 1}：{NAMES.map((n, i) => `${n.slice(-1)} = ${P[i].map((p, j) => `${p}×${fmt(prev[j])}`).join(" + ")}`).join("；")}
          </div>
        )}
        <div style={{ ...mmMuted, marginTop: "6px" }}>直線刻度是穩定狀態（k → ∞）：約 {steady.map(fmt).join(" / ")}。每一期總人數都是 1,000,000，因為 P 的每一欄加總為 1。</div>
      </div>
    </Interactive>
  );
}
