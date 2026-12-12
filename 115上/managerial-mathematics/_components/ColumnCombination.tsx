import { useState } from "react";
import { Interactive } from "zyninote";
import { nice } from "./lp-geom.ts";
import { MmButton, MmSlider, mmMono, mmMuted, mmPanel, Plot, tint } from "./lp-plot.tsx";

type V = [number, number];
type Preset = { name: string; a1: V; a2: V; x: V; note: string };

const PRESETS: Preset[] = [
  { name: "A = [1 3; 2 4]", a1: [1, 2], a2: [3, 4], x: [2, 1], note: "Ax = x₁a₁ + x₂a₂：x = (2, 1) 時 Ax = 2(1, 2) + 1(3, 4) = (5, 8)。" },
  { name: "不平行 (1,−1)、(2,1)", a1: [1, -1], a2: [2, 1], x: [1, 1], note: "兩個不平行的向量：調整 x₁、x₂ 可以到達平面上任何一點，Span = ℝ²。" },
  { name: "共線 (1,−1)、(−2,2)", a1: [1, -1], a2: [-2, 2], x: [1, 1], note: "(−2, 2) = −2(1, −1)：不論係數怎麼調，結果都在同一條過原點的直線上，Span 只是一條直線。" },
];

/** Ax as a linear combination of the columns: x1·a1 then x2·a2 head to tail, and the span they reach. */
export default function ColumnCombination({ preset = 0 }: { preset?: number }) {
  const [p, setP] = useState(preset);
  const pr = PRESETS[p];
  const [x1, setX1] = useState(pr.x[0]);
  const [x2, setX2] = useState(pr.x[1]);
  const choose = (i: number) => {
    setP(i);
    setX1(PRESETS[i].x[0]);
    setX2(PRESETS[i].x[1]);
  };
  const u: V = [x1 * pr.a1[0], x1 * pr.a1[1]];
  const b: V = [u[0] + x2 * pr.a2[0], u[1] + x2 * pr.a2[1]];
  const det = pr.a1[0] * pr.a2[1] - pr.a1[1] * pr.a2[0];
  const R = 10;

  const desc =
    "矩陣乘向量的欄觀點：A = [a₁ a₂]，Ax = x₁a₁ + x₂a₂，也就是把 A 的欄向量依 x 的分量加權後相加。" +
    PRESETS.map((q) => q.note).join("") +
    "判斷兩個 ℝ² 向量是否張成 ℝ²：行列式 a₁₁a₂₂ − a₁₂a₂₁ ≠ 0（兩向量不平行）就可以。";

  const arrow = (from: V, to: V, color: string, w: number, dashed?: boolean) => (sx: (x: number) => number, sy: (y: number) => number) => (
    <line x1={sx(from[0])} y1={sy(from[1])} x2={sx(to[0])} y2={sy(to[1])} stroke={color} strokeWidth={w} strokeDasharray={dashed ? "4 3" : undefined} markerEnd="none" />
  );

  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
          {PRESETS.map((q, i) => (
            <MmButton key={q.name} active={i === p} onClick={() => choose(i)}>
              {q.name}
            </MmButton>
          ))}
        </div>
        <div style={mmMono}>
          {nice(x1)}·({pr.a1.join(", ")}) + {nice(x2)}·({pr.a2.join(", ")}) = ({nice(b[0])}, {nice(b[1])})
        </div>
        <Plot
          xMax={R}
          yMax={R}
          symmetric
          tick={2}
          xLabel="x"
          yLabel="y"
          ariaLabel={desc}
          lines={det === 0 ? [{ h: { a: pr.a1[1], b: -pr.a1[0], c: 0, op: "=" }, color: tint(45), width: 6, label: "Span" }] : []}
          extra={(sx, sy) => (
            <g>
              {arrow([0, 0], pr.a1, "var(--muted)", 1.5, true)(sx, sy)}
              {arrow([0, 0], pr.a2, "var(--muted)", 1.5, true)(sx, sy)}
              {arrow([0, 0], u, "var(--icon-blue)", 2.5)(sx, sy)}
              {arrow(u, b, "var(--icon-orange)", 2.5)(sx, sy)}
              {arrow([0, 0], b, "var(--text)", 2)(sx, sy)}
              <text x={sx(pr.a1[0]) + 4} y={sy(pr.a1[1]) - 4} fontSize={10} fill="var(--muted)">
                a₁
              </text>
              <text x={sx(pr.a2[0]) + 4} y={sy(pr.a2[1]) - 4} fontSize={10} fill="var(--muted)">
                a₂
              </text>
            </g>
          )}
          points={[{ p: b, label: `Ax = (${nice(b[0])}, ${nice(b[1])})`, strong: true }]}
        />
        <MmSlider label="x₁（a₁ 的倍數）" value={x1} min={-3} max={3} step={0.25} onChange={setX1} />
        <MmSlider label="x₂（a₂ 的倍數）" value={x2} min={-3} max={3} step={0.25} onChange={setX2} />
        <div style={{ ...mmMuted, marginTop: "6px" }}>
          藍色 = x₁a₁，橘色 = 接在後面的 x₂a₂，從原點到實心點 = 兩者相加的 Ax；虛線是 a₁、a₂ 本身。{pr.note}
        </div>
      </div>
    </Interactive>
  );
}
