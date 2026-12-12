import { useState } from "react";
import { Interactive } from "zyninote";
import { hpText, nice, ptText, region, solve2D, type HalfPlane } from "./lp-geom.ts";
import { MmSlider, mmMono, mmMuted, mmPanel, Plot, tint } from "./lp-plot.tsx";

type Props = {
  /** Constraints besides x1, x2 ≥ 0. */
  constraints: HalfPlane[];
  c1: number;
  c2: number;
  sense: "max" | "min";
  /** Viewing box: [0, xMax] × [0, yMax]. */
  xMax: number;
  yMax: number;
  /** What x1 and x2 mean, e.g. "美式杯數". */
  xName?: string;
  yName?: string;
};

/**
 * Graphical method for a 2-variable LP: the feasible region, a draggable iso-profit (iso-cost) line,
 * and the corner-point table with the optimum.
 */
export default function LpGraph({ constraints, c1, c2, sense, xMax, yMax, xName = "x₁", yName = "x₂" }: Props) {
  const sol = solve2D(constraints, c1, c2, sense, xMax, yMax);
  const poly = region(constraints, xMax, yMax);
  const zMaxView = Math.max(c1 * xMax, 0) + Math.max(c2 * yMax, 0);
  const zStart = sol.z !== null ? Math.round(sol.z * 0.4) : Math.round(zMaxView / 3);
  const [z, setZ] = useState(zStart);
  const f = (p: [number, number]) => c1 * p[0] + c2 * p[1];
  const obj = `${sense === "max" ? "max" : "min"} Z = ${hpText({ a: c1, b: c2, c: 0, op: "=" }).replace(" = 0", "")}`;
  const touches = poly.some((p) => Math.abs(f(p) - z) < 1e-6) || (poly.length > 0 && Math.min(...poly.map(f)) <= z && Math.max(...poly.map(f)) >= z);

  const desc = [
    `圖解法：${obj}，限制式 ${constraints.map((h) => hpText(h)).join("、")}、x₁, x₂ ≥ 0。`,
    sol.unboundedRegion ? "可行解區域無界（向右上方延伸）。" : "可行解區域是有界的凸多邊形。",
    `角點與目標值：${sol.corners.map((p) => `${ptText(p)} → Z = ${nice(f(p))}`).join("；")}。`,
    sol.unboundedObjective
      ? `目標值可無限${sense === "max" ? "增大" : "減小"}，沒有${sense === "max" ? "最大" : "最小"}值。`
      : sol.best
        ? `最佳解在角點 ${ptText(sol.best)}，Z* = ${nice(sol.z ?? 0)}。等${sense === "max" ? "利潤" : "成本"}線 ${c1}x₁ + ${c2}x₂ = Z 平行移動，最後碰到可行域的點就是最佳解。`
        : "沒有可行解。",
  ].join("");

  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <div style={mmMono}>{obj}</div>
        <div style={{ ...mmMuted, marginBottom: "4px" }}>
          s.t. {constraints.map((h) => hpText(h)).join("，")}，x₁, x₂ ≥ 0
        </div>
        <Plot
          xMax={xMax}
          yMax={yMax}
          region={poly}
          xLabel={xName}
          yLabel={yName}
          ariaLabel={desc}
          lines={[
            ...constraints.map((h) => ({ h: { ...h, op: "=" as const }, label: hpText(h) })),
            { h: { a: c1, b: c2, c: z, op: "=" as const }, label: `Z = ${nice(z)}`, color: "var(--icon-blue)", dashed: true, width: 2 },
          ]}
          points={sol.corners.map((p) => ({ p, label: ptText(p), strong: !sol.unboundedObjective && sol.best === p }))}
        />
        <MmSlider label={`等${sense === "max" ? "利潤" : "成本"}線 Z`} value={z} min={0} max={Math.round(zMaxView)} step={Math.max(1, Math.round(zMaxView / 200))} onChange={setZ} />
        <div style={{ ...mmMuted, margin: "6px 0 10px" }}>
          {touches ? "這條線和可行域有交集：線上有可行解。" : "這條線已經離開可行域：沒有可行解能達到這個 Z。"}
        </div>
        <table style={{ borderCollapse: "collapse", fontSize: "var(--fs-sm)", width: "100%" }}>
          <thead>
            <tr>
              <th style={th}>角點</th>
              <th style={th}>Z = {c1}x₁ + {c2}x₂</th>
            </tr>
          </thead>
          <tbody>
            {sol.corners.map((p) => {
              const isBest = !sol.unboundedObjective && sol.best === p;
              return (
                <tr key={ptText(p)} style={{ background: isBest ? tint(12) : undefined }}>
                  <td style={td}>{ptText(p)}</td>
                  <td style={td}>
                    {nice(f(p))}
                    {isBest ? `  ← ${sense === "max" ? "最大" : "最小"}` : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {sol.unboundedObjective && <div style={{ ...mmMuted, marginTop: "8px" }}>可行域無界，Z 可以一直{sense === "max" ? "變大" : "變小"}：沒有最佳解。</div>}
      </div>
    </Interactive>
  );
}

const th = { textAlign: "left", borderBottom: "1px solid var(--line-strong)", padding: "4px 8px" } as const;
const td = { borderBottom: "1px solid var(--line)", padding: "4px 8px", fontFamily: "var(--mono)" } as const;
