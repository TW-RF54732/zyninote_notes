import { useState } from "react";
import { Interactive } from "zyninote";
import { nice, ptText, region, solve2D, type HalfPlane } from "./lp-geom.ts";
import { MmButton, mmMono, mmMuted, mmPanel, Plot, tint } from "./lp-plot.tsx";

type Node = { id: string; name: string; parent?: string; branch: HalfPlane[]; branchText: string; note: string };

const BASE: HalfPlane[] = [
  { a: 2, b: 1, c: 7, op: "<=" },
  { a: 1, b: 2, c: 7, op: "<=" },
];

const NODES: Node[] = [
  { id: "root", name: "根節點", branch: [], branchText: "LP 鬆弛", note: "解不是整數，x = 7/3 介於 2 與 3 之間，對 x 分枝。上界 Z ≤ 14/3 ≈ 4.67，整數解最多只能是 4。" },
  { id: "n1", name: "節點 1", parent: "root", branch: [{ a: 1, b: 0, c: 2, op: "<=" }], branchText: "x ≤ 2", note: "y = 2.5 不是整數，上界 4.5 仍大於目前最好的整數解，繼續對 y 分枝。" },
  { id: "n2", name: "節點 2", parent: "root", branch: [{ a: 1, b: 0, c: 3, op: ">=" }], branchText: "x ≥ 3", note: "(3, 1) 已是整數解，Z = 4，成為目前最好的整數解（incumbent），這個節點不必再分。" },
  { id: "n1a", name: "節點 1A", parent: "n1", branch: [{ a: 1, b: 0, c: 2, op: "<=" }, { a: 0, b: 1, c: 2, op: "<=" }], branchText: "x ≤ 2, y ≤ 2", note: "(2, 2) 是整數解，Z = 4，與目前最好的解一樣好。" },
  { id: "n1b", name: "節點 1B", parent: "n1", branch: [{ a: 1, b: 0, c: 2, op: "<=" }, { a: 0, b: 1, c: 3, op: ">=" }], branchText: "x ≤ 2, y ≥ 3", note: "(1, 3) 是整數解，Z = 4。所有節點都已處理完，最佳整數解 Z* = 4，有三個最佳解 (3, 1)、(2, 2)、(1, 3)。" },
];

/** Branch and bound on max x + y, 2x + y ≤ 7, x + 2y ≤ 7, x, y integer: one node per step. */
export default function BranchBound() {
  const [k, setK] = useState(0);
  const node = NODES[k];
  const hps = [...BASE, ...node.branch];
  const sol = solve2D(hps, 1, 1, "max", 4, 4);
  const results = NODES.map((n) => solve2D([...BASE, ...n.branch], 1, 1, "max", 4, 4));

  const desc =
    "分枝界限法：max Z = x + y，s.t. 2x + y ≤ 7、x + 2y ≤ 7、x, y ≥ 0 且為整數。" +
    "根節點 LP 鬆弛解 (7/3, 7/3)，Z = 14/3 ≈ 4.67（上界）。對 x 分枝：節點 1（x ≤ 2）得 (2, 2.5)，Z = 4.5；節點 2（x ≥ 3）得整數解 (3, 1)，Z = 4，成為目前最佳整數解。" +
    "節點 1 的上界 4.5 > 4，再對 y 分枝：節點 1A（y ≤ 2）得 (2, 2)，Z = 4；節點 1B（y ≥ 3）得 (1, 3)，Z = 4。最佳整數解 Z* = 4，(3, 1)、(2, 2)、(1, 3) 都是最佳解。";

  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "8px" }}>
          <MmButton onClick={() => setK(Math.max(0, k - 1))} disabled={k === 0}>
            ← 上一步
          </MmButton>
          <MmButton onClick={() => setK(Math.min(NODES.length - 1, k + 1))} disabled={k === NODES.length - 1}>
            下一步 →
          </MmButton>
          <span style={mmMuted}>
            {k + 1} / {NODES.length}
          </span>
        </div>
        <div style={{ display: "grid", gap: "6px", marginBottom: "8px" }}>
          {[["root"], ["n1", "n2"], ["n1a", "n1b"]].map((level, li) => (
            <div key={li} style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
              {level.map((id) => {
                const idx = NODES.findIndex((n) => n.id === id);
                const n = NODES[idx];
                const r = results[idx];
                const shown = idx <= k;
                return (
                  <div
                    key={id}
                    style={{
                      ...mmMono,
                      minWidth: "130px",
                      padding: "6px 8px",
                      borderRadius: "var(--radius-sm)",
                      border: `1px solid ${idx === k ? "var(--text)" : "var(--line-strong)"}`,
                      background: idx === k ? tint(12) : "transparent",
                      opacity: shown ? 1 : 0.35,
                    }}
                  >
                    <div>
                      {n.name}：{n.branchText}
                    </div>
                    <div>{shown && r.best ? `${ptText(r.best)} Z=${nice(r.z ?? 0)}` : "？"}</div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <Plot
          xMax={4}
          yMax={4}
          tick={1}
          lattice
          xLabel="x"
          yLabel="y"
          region={region(hps, 4, 4)}
          ariaLabel={desc}
          lines={[...BASE, ...node.branch].map((h) => ({ h: { ...h, op: "=" as const } }))}
          points={sol.best ? [{ p: sol.best, label: `${ptText(sol.best)}`, strong: true }] : []}
        />
        <div style={mmMono}>
          {node.name}（{node.branchText}）：LP 解 {sol.best ? ptText(sol.best) : "無"}，Z = {sol.z !== null ? nice(sol.z) : "—"}
        </div>
        <div style={{ ...mmMuted, marginTop: "4px" }}>{node.note}</div>
      </div>
    </Interactive>
  );
}
