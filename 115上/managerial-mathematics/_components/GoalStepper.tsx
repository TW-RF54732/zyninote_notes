import { useState } from "react";
import { Interactive } from "zyninote";
import { ptText, region, solve2D, type HalfPlane } from "./lp-geom.ts";
import { MmButton, mmMono, mmMuted, mmPanel, Plot } from "./lp-plot.tsx";

type Step = { title: string; goal: string; add?: HalfPlane; note: string };

const STEPS: Step[] = [
  { title: "起點", goal: "只有 x₁, x₂ ≥ 0", note: "目標規劃把原本的資源限制改寫成「目標」，先從整個第一象限開始。" },
  { title: "P₁：工時至少 40 小時", goal: "min d₁⁻ → x₁ + 2x₂ ≥ 40", add: { a: 1, b: 2, c: 40, op: ">=" }, note: "d₁⁻ 能做到 0，所以把 x₁ + 2x₂ ≥ 40 固定下來，之後的目標只能在這個區域裡找。" },
  { title: "P₂：利潤至少 1600 元", goal: "min d₂⁻ → 40x₁ + 50x₂ ≥ 1600", add: { a: 40, b: 50, c: 1600, op: ">=" }, note: "d₂⁻ 也能做到 0，區域再縮小。高優先的目標已經達成，不會為了低優先目標而犧牲。" },
  { title: "P₃：黏土不超過 120 磅", goal: "min d₃⁺ → 4x₁ + 3x₂ ≤ 120", add: { a: 4, b: 3, c: 120, op: "<=" }, note: "d₃⁺ 仍可為 0，剩下的三角形區域同時滿足 P₁～P₃。" },
  { title: "P₄：加班越少越好", goal: "min d₁⁺ = x₁ + 2x₂ − 40", note: "在剩下的區域裡讓 x₁ + 2x₂ 最小：最佳點 (15, 20)，工時 55 小時，加班 d₁⁺ = 15。利潤剛好 1600、黏土剛好 120。" },
];

/** Preemptive goal programming for Beaver Creek Pottery, one priority level per step. */
export default function GoalStepper() {
  const [k, setK] = useState(0);
  const hps = STEPS.slice(1, Math.min(k, 3) + 1)
    .map((s) => s.add)
    .filter((h): h is HalfPlane => !!h);
  const X = 45;
  const Y = 45;
  const poly = region(hps, X, Y);
  const final = k === 4 ? solve2D(hps, 1, 2, "min", X, Y) : null;
  const desc =
    "Beaver Creek 陶藝的優先等級目標規劃（x₁ 碗、x₂ 馬克杯）：目標式 x₁ + 2x₂ + d₁⁻ − d₁⁺ = 40（工時）、40x₁ + 50x₂ + d₂⁻ − d₂⁺ = 1600（利潤）、4x₁ + 3x₂ + d₃⁻ − d₃⁺ = 120（黏土）。" +
    "依序求解：P₁ min d₁⁻ = 0 → x₁ + 2x₂ ≥ 40；P₂ min d₂⁻ = 0 → 40x₁ + 50x₂ ≥ 1600；P₃ min d₃⁺ = 0 → 4x₁ + 3x₂ ≤ 120；P₄ min d₁⁺ 在剩下的區域讓 x₁ + 2x₂ 最小，得 x₁ = 15、x₂ = 20，加班 d₁⁺ = 15 小時，利潤 1600、黏土 120。每一層都在前一層的最佳值不變的條件下求解。";

  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "8px" }}>
          <MmButton onClick={() => setK(Math.max(0, k - 1))} disabled={k === 0}>
            ← 上一層
          </MmButton>
          <MmButton onClick={() => setK(Math.min(STEPS.length - 1, k + 1))} disabled={k === STEPS.length - 1}>
            下一層 →
          </MmButton>
          <span style={mmMuted}>
            {k + 1} / {STEPS.length}
          </span>
        </div>
        <div style={{ fontWeight: 600 }}>{STEPS[k].title}</div>
        <div style={mmMono}>{STEPS[k].goal}</div>
        <Plot
          xMax={X}
          yMax={Y}
          tick={10}
          xLabel="x₁ 碗"
          yLabel="x₂ 杯"
          region={poly}
          ariaLabel={desc}
          lines={[
            ...hps.map((h) => ({ h: { ...h, op: "=" as const } })),
            ...(final?.best ? [{ h: { a: 1, b: 2, c: 55, op: "=" as const }, label: "工時 55", color: "var(--icon-blue)", dashed: true, width: 2 }] : []),
          ]}
          points={final?.best ? [{ p: final.best, label: ptText(final.best), strong: true }] : []}
        />
        <div style={{ ...mmMuted, marginTop: "4px" }}>{STEPS[k].note}</div>
      </div>
    </Interactive>
  );
}
