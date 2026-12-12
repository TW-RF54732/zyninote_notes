import { useState } from "react";
import { Interactive } from "zyninote";
import { nice, ptText, region, solve2D, type HalfPlane } from "./lp-geom.ts";
import { MmButton, MmSlider, mmMono, mmMuted, mmPanel, Plot } from "./lp-plot.tsx";

type Mode = "c1" | "c2" | "q1" | "q2";

const BASE = { c1: 40, c2: 50, q1: 100, q2: 80 };
const RANGE: Record<Mode, [number, number, number]> = {
  c1: [0, 140, 1],
  c2: [0, 140, 1],
  q1: [0, 220, 1],
  q2: [0, 220, 1],
};
const NAME: Record<Mode, string> = {
  c1: "美式利潤 c₁",
  c2: "拿鐵利潤 c₂",
  q1: "咖啡豆 q₁",
  q2: "工時 q₂",
};
const RULE: Record<Mode, string> = {
  c1: "c₂ = 50 不變時，25 ≤ c₁ ≤ 100 最佳解維持 (20, 40)。",
  c2: "c₁ = 40 不變時，20 ≤ c₂ ≤ 80 最佳解維持 (20, 40)。",
  q1: "40 ≤ q₁ ≤ 160 時兩條限制式仍交於可行角點，Z = 20q₁ + 800，影子價格 20 元／份。",
  q2: "50 ≤ q₂ ≤ 200 時兩條限制式仍交於可行角點，Z = 10q₂ + 2000，影子價格 10 元／小時。",
};

/**
 * Coffee-shop sensitivity analysis: move one coefficient (c1, c2) or one right-hand side (q1, q2)
 * and watch the optimal corner, Z and the shadow price.
 */
export default function SensitivityExplorer() {
  const [mode, setMode] = useState<Mode>("c1");
  const [vals, setVals] = useState(BASE);
  const v = vals[mode];
  const set = (x: number) => setVals({ ...BASE, [mode]: x });
  const pick = (m: Mode) => {
    setMode(m);
    setVals(BASE);
  };
  const cons = (q1: number, q2: number): HalfPlane[] => [
    { a: 1, b: 2, c: q1, op: "<=", label: "咖啡豆" },
    { a: 2, b: 1, c: q2, op: "<=", label: "工時" },
  ];
  const X = 120;
  const Y = 120;
  const hps = cons(vals.q1, vals.q2);
  const sol = solve2D(hps, vals.c1, vals.c2, "max", X, Y);
  const poly = region(hps, X, Y);
  const zAt = (q1: number, q2: number) => solve2D(cons(q1, q2), vals.c1, vals.c2, "max", 400, 400).z ?? 0;
  const shadow = mode === "q1" ? zAt(vals.q1 + 1, vals.q2) - zAt(vals.q1, vals.q2) : mode === "q2" ? zAt(vals.q1, vals.q2 + 1) - zAt(vals.q1, vals.q2) : null;
  const best = sol.best;
  const same = best !== null && Math.abs(best[0] - 20) < 1e-6 && Math.abs(best[1] - 40) < 1e-6;
  const binding = hps.filter((h) => best && Math.abs(h.a * best[0] + h.b * best[1] - h.c) < 1e-6).map((h) => h.label);

  const desc =
    "咖啡店模型 max Z = 40x₁ + 50x₂，s.t. x₁ + 2x₂ ≤ 100（咖啡豆）、2x₁ + x₂ ≤ 80（工時），最佳解 (20, 40)，Z = 2800。" +
    "目標係數範圍：等利潤線斜率 −c₁/c₂ 必須介於兩條限制線斜率 −2 與 −1/2 之間，即 1/2 ≤ c₁/c₂ ≤ 2；固定 c₂ = 50 得 25 ≤ c₁ ≤ 100，固定 c₁ = 40 得 20 ≤ c₂ ≤ 80。" +
    "右側值範圍：咖啡豆 q₁ 在 40～160 之間時最佳角點沿著工時線 2x₁ + x₂ = 80 移動，Z = 20q₁ + 800，影子價格 20；工時 q₂ 在 50～200 之間時角點沿著咖啡豆線移動，Z = 10q₂ + 2000，影子價格 10。超出範圍後最佳角點改變，影子價格也跟著改變。";

  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
          {(Object.keys(NAME) as Mode[]).map((m) => (
            <MmButton key={m} active={m === mode} onClick={() => pick(m)}>
              {NAME[m]}
            </MmButton>
          ))}
        </div>
        <div style={mmMono}>
          max Z = {vals.c1}x₁ + {vals.c2}x₂；x₁ + 2x₂ ≤ {vals.q1}，2x₁ + x₂ ≤ {vals.q2}
        </div>
        <Plot
          xMax={X}
          yMax={Y}
          region={poly}
          xLabel="x₁ 美式"
          yLabel="x₂ 拿鐵"
          ariaLabel={desc}
          lines={[
            { h: { ...hps[0], op: "=" }, label: "咖啡豆" },
            { h: { ...hps[1], op: "=" }, label: "工時" },
            ...(best ? [{ h: { a: vals.c1, b: vals.c2, c: vals.c1 * best[0] + vals.c2 * best[1], op: "=" as const }, color: "var(--icon-blue)", dashed: true, width: 2 }] : []),
          ]}
          points={best ? [{ p: best, label: ptText(best), strong: true }] : []}
        />
        <MmSlider label={NAME[mode]} value={v} min={RANGE[mode][0]} max={RANGE[mode][1]} step={RANGE[mode][2]} onChange={set} />
        <div style={{ ...mmMono, marginTop: "8px", display: "grid", gap: "4px" }}>
          <div>
            最佳角點 {best ? ptText(best) : "—"}，Z* = {sol.z !== null ? nice(sol.z) : "—"}
            {same ? "（與原本相同）" : "（最佳角點已改變）"}
          </div>
          {mode === "c1" || mode === "c2" ? <div>等利潤線斜率 −c₁/c₂ = {vals.c2 === 0 ? "−∞" : nice(-vals.c1 / vals.c2)}（原本兩條限制線斜率 −1/2 與 −2）</div> : null}
          {shadow !== null && <div>影子價格 ≈ {nice(shadow)}（多 1 單位資源，Z 增加的量）</div>}
          <div>緊限制式（剩餘 = 0）：{binding.length ? binding.join("、") : "無"}</div>
        </div>
        <div style={{ ...mmMuted, marginTop: "6px" }}>{RULE[mode]}</div>
      </div>
    </Interactive>
  );
}
