import { useState } from "react";
import { Interactive } from "zyninote";
import { MmButton, mmMono, mmMuted, mmPanel, tint } from "./lp-plot.tsx";

/** Exact fraction p/q with q > 0. */
type F = [number, number];
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const fr = (p: number, q = 1): F => {
  if (q < 0) {
    p = -p;
    q = -q;
  }
  const g = gcd(p, q) || 1;
  return [p / g, q / g];
};
const add = (a: F, b: F) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const mul = (a: F, b: F) => fr(a[0] * b[0], a[1] * b[1]);
const div = (a: F, b: F) => fr(a[0] * b[1], a[1] * b[0]);
const neg = (a: F): F => [-a[0], a[1]];
const isZero = (a: F) => a[0] === 0;
const txt = (a: F) => (a[1] === 1 ? `${a[0]}` : `${a[0]}/${a[1]}`);

type Snap = { m: F[][]; op: string; phase: string; pivot?: [number, number] };

/** Gaussian elimination (forward pass → REF) then Gauss–Jordan (backward pass → RREF), recording every row operation. */
function reduce(start: number[][]): Snap[] {
  let m: F[][] = start.map((r) => r.map((v) => fr(v)));
  const rows = m.length;
  const cols = m[0].length - 1;
  const snaps: Snap[] = [{ m, op: "增廣矩陣 [A | b]", phase: "開始" }];
  const push = (op: string, phase: string, pivot?: [number, number]) => snaps.push({ m: m.map((r) => [...r]), op, phase, pivot });
  const pivots: [number, number][] = [];
  let r = 0;
  for (let c = 0; c < cols && r < rows; c++) {
    let p = -1;
    for (let i = r; i < rows; i++) if (!isZero(m[i][c])) {
      p = i;
      break;
    }
    if (p < 0) continue;
    if (p !== r) {
      m = m.map((row) => [...row]);
      [m[p], m[r]] = [m[r], m[p]];
      push(`R${r + 1} ↔ R${p + 1}（把非零元素換到 pivot 位置）`, "前進：化成 REF", [r, c]);
    }
    for (let i = r + 1; i < rows; i++) {
      if (isZero(m[i][c])) continue;
      const k = div(m[i][c], m[r][c]);
      m = m.map((row) => [...row]);
      m[i] = m[i].map((v, j) => add(v, neg(mul(k, m[r][j]))));
      push(`R${i + 1} → R${i + 1} ${k[0] > 0 ? "−" : "+"} ${txt([Math.abs(k[0]), k[1]]) === "1" ? "" : txt([Math.abs(k[0]), k[1]])}R${r + 1}（消去 pivot 下方）`, "前進：化成 REF", [r, c]);
    }
    pivots.push([r, c]);
    r++;
  }
  snaps.push({ m: m.map((row) => [...row]), op: "已是列梯形 REF：pivot 下方全為 0", phase: "REF 完成" });
  for (let t = pivots.length - 1; t >= 0; t--) {
    const [pr, pc] = pivots[t];
    if (!(m[pr][pc][0] === 1 && m[pr][pc][1] === 1)) {
      const k = div(fr(1), m[pr][pc]);
      m = m.map((row) => [...row]);
      m[pr] = m[pr].map((v) => mul(v, k));
      push(`R${pr + 1} → (${txt(k)})R${pr + 1}（pivot 化為 1）`, "後退：化成 RREF", [pr, pc]);
    }
    for (let i = pr - 1; i >= 0; i--) {
      if (isZero(m[i][pc])) continue;
      const k = m[i][pc];
      m = m.map((row) => [...row]);
      m[i] = m[i].map((v, j) => add(v, neg(mul(k, m[pr][j]))));
      push(`R${i + 1} → R${i + 1} ${k[0] > 0 ? "−" : "+"} ${txt([Math.abs(k[0]), k[1]]) === "1" ? "" : txt([Math.abs(k[0]), k[1]])}R${pr + 1}（消去 pivot 上方）`, "後退：化成 RREF", [pr, pc]);
    }
  }
  snaps.push({ m: m.map((row) => [...row]), op: "RREF 完成", phase: "讀出解" });
  return snaps;
}

function verdict(m: F[][], names: string[]): string {
  const cols = m[0].length - 1;
  const bad = m.some((row) => row.slice(0, cols).every(isZero) && !isZero(row[cols]));
  const pivotCols: number[] = [];
  for (const row of m) {
    const j = row.slice(0, cols).findIndex((v) => !isZero(v));
    if (j >= 0) pivotCols.push(j);
  }
  const rank = pivotCols.length;
  if (bad) return `出現 [0 … 0 | d]（d ≠ 0）的列 → 0 = d 不可能成立：無解（inconsistent）。rank(A) = ${rank} < rank([A|b]) = ${rank + 1}。`;
  const free = names.filter((_, j) => !pivotCols.includes(j));
  if (free.length === 0) return `rank(A) = ${rank} = 變數個數，沒有自由變數 → 唯一解：${names.map((n, j) => `${n} = ${txt(m[pivotCols.indexOf(j)][cols])}`).join("，")}。`;
  const exprs = pivotCols.map((pc, i) => {
    let s = txt(m[i][cols]);
    for (const f of free) {
      const j = names.indexOf(f);
      const v = m[i][j];
      if (isZero(v)) continue;
      const c = neg(v);
      s += ` ${c[0] < 0 ? "−" : "+"} ${txt([Math.abs(c[0]), c[1]]) === "1" ? "" : txt([Math.abs(c[0]), c[1]])}${f}`;
    }
    return `${names[pc]} = ${s}`;
  });
  return `rank(A) = ${rank}，有 ${free.length} 個自由變數（${free.join("、")}）→ 無限多解：${exprs.join("，")}，${free.join("、")} 任意。`;
}

type Preset = { name: string; m: number[][]; vars: string[] };

const PRESETS: Preset[] = [
  { name: "唯一解", m: [[1, 1, -1, 2], [2, 3, 1, 8], [1, -1, 2, 3]], vars: ["x", "y", "z"] },
  { name: "需要交換列", m: [[0, 0, 2, 4, 5], [1, 1, 1, 3, 1], [1, 6, 0, 5, 1]], vars: ["x₁", "x₂", "x₃", "x₄"] },
  { name: "無解", m: [[1, 1, -1, 2], [2, 3, 1, 8], [3, 4, 0, 11]], vars: ["x", "y", "z"] },
  { name: "無限多解", m: [[1, 1, 1, 3], [2, 3, 1, 7], [3, 4, 2, 10]], vars: ["x", "y", "z"] },
];

/** Step through Gaussian / Gauss–Jordan elimination on an augmented matrix, one row operation per step. */
export default function RowReduce({ preset = 0 }: { preset?: number }) {
  const [p, setP] = useState(preset);
  const [k, setK] = useState(0);
  const pr = PRESETS[p];
  const snaps = reduce(pr.m);
  const s = snaps[Math.min(k, snaps.length - 1)];
  const cols = s.m[0].length - 1;
  const last = snaps[snaps.length - 1].m;

  const desc = PRESETS.map((q) => {
    const ss = reduce(q.m);
    return `${q.name}：增廣矩陣 ${mat(q.m.map((r) => r.map((v) => fr(v))))}，列運算依序為 ${ss
      .slice(1)
      .filter((x) => x.op.includes("→") || x.op.includes("↔"))
      .map((x) => x.op.replace(/（.*）/, ""))
      .join("；")}，RREF 為 ${mat(ss[ss.length - 1].m)}。${verdict(ss[ss.length - 1].m, q.vars)}`;
  }).join(" ");

  return (
    <Interactive description={`高斯消去法與高斯－喬登消去法逐步示範。${desc}`}>
      <div style={mmPanel}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
          {PRESETS.map((q, i) => (
            <MmButton
              key={q.name}
              active={i === p}
              onClick={() => {
                setP(i);
                setK(0);
              }}
            >
              {q.name}
            </MmButton>
          ))}
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "8px" }}>
          <MmButton onClick={() => setK(Math.max(0, k - 1))} disabled={k === 0}>
            ← 上一步
          </MmButton>
          <MmButton onClick={() => setK(Math.min(snaps.length - 1, k + 1))} disabled={k >= snaps.length - 1}>
            下一步 →
          </MmButton>
          <span style={mmMuted}>
            {Math.min(k, snaps.length - 1) + 1} / {snaps.length}　{s.phase}
          </span>
        </div>
        <div style={{ ...mmMono, marginBottom: "8px" }}>{s.op}</div>
        <table style={{ borderCollapse: "collapse", fontFamily: "var(--mono)", fontSize: "var(--fs-body)", margin: "0 auto" }}>
          <thead>
            <tr>
              <th />
              {pr.vars.map((v) => (
                <th key={v} style={{ ...mmMuted, padding: "2px 10px" }}>
                  {v}
                </th>
              ))}
              <th style={{ ...mmMuted, padding: "2px 10px", borderLeft: "1px solid var(--line-strong)" }}>b</th>
            </tr>
          </thead>
          <tbody>
            {s.m.map((row, i) => (
              <tr key={i}>
                <td style={{ ...mmMuted, paddingRight: "8px" }}>R{i + 1}</td>
                {row.map((v, j) => (
                  <td
                    key={j}
                    style={{
                      padding: "4px 10px",
                      textAlign: "right",
                      borderLeft: j === cols ? "1px solid var(--line-strong)" : undefined,
                      background: s.pivot && s.pivot[0] === i && s.pivot[1] === j ? tint(18) : undefined,
                      color: isZero(v) ? "var(--faint)" : "var(--text)",
                    }}
                  >
                    {txt(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {k >= snaps.length - 1 && <div style={{ ...mmMono, marginTop: "10px" }}>{verdict(last, pr.vars)}</div>}
      </div>
    </Interactive>
  );
}

function mat(m: F[][]): string {
  return "[" + m.map((r) => r.map(txt).join(" ")).join("; ") + "]";
}
