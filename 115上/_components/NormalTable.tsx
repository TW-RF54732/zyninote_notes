import { useEffect, useRef, useState } from "react";
import { Interactive } from "zyninote";
import { fmt, muted, panel, Slider, tint } from "./prob-ui.tsx";
import { normalPdf, zTableArea, Z_TABLE_MAX } from "./stats-math.ts";

const s4 = (x: number) => x.toFixed(4);

function MiniBell({ z }: { z: number }) {
  const W = 320;
  const H = 120;
  const sx = (v: number) => 10 + ((v + 3.5) / 7) * (W - 20);
  const sy = (y: number) => H - 22 - (y / 0.42) * (H - 34);
  const pts = (a: number, b: number) =>
    Array.from({ length: 121 }, (_, i) => {
      const v = a + ((b - a) * i) / 120;
      return `${sx(v)},${sy(normalPdf(v))}`;
    }).join(" ");
  const a = Math.min(0, z);
  const b = Math.max(0, z);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`標準常態曲線，0 到 ${z} 的面積`} style={{ width: "100%", maxWidth: "360px", height: "auto", display: "block" }}>
      {b > a && <polygon points={`${sx(a)},${sy(0)} ${pts(a, b)} ${sx(b)},${sy(0)}`} fill={tint(28)} />}
      <polyline points={pts(-3.5, 3.5)} fill="none" stroke="var(--text)" strokeWidth={2} />
      <line x1={10} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--line-strong)" />
      {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
        <text key={t} x={sx(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">
          {t}
        </text>
      ))}
      <line x1={sx(z)} y1={8} x2={sx(z)} y2={sy(0)} stroke="var(--text)" strokeDasharray="4 3" />
    </svg>
  );
}

/** The course's standard normal table (area from 0 to z), with the row and column you read highlighted. */
export default function NormalTable() {
  const [z, setZ] = useState(1.75);
  const a = Math.abs(z);
  const r = Math.floor(a * 10 + 1e-9) / 10;
  const c = Math.round(a * 100) % 10;
  const cell = { padding: "2px 6px", textAlign: "right" as const, fontFamily: "var(--mono)" };
  const rows = Array.from({ length: 31 }, (_, i) => i / 10);
  const area = zTableArea(z);
  const box = useRef<HTMLDivElement>(null);
  const hitRow = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    // Keep the row being read in view inside the scrolling table, without scrolling the page.
    if (box.current && hitRow.current) box.current.scrollTop = Math.max(0, hitRow.current.offsetTop - 120);
  }, [r]);

  return (
    <Interactive
      description={`標準常態分配表（課本版本）：表中的值是 P(0 ≤ Z ≤ z)，也就是平均數 0 到 z 的面積。查法：z 的整數與第一位小數看「列」，第二位小數看「欄」，交叉格就是面積。例：z = 1.75 → 列 1.7、欄 0.05 → 0.4599；z = 0.63 → 列 0.6、欄 0.03 → 0.2357；z = 2.00 → 0.4772；z = 1.50 → 0.4332；z = 0.52 → 0.1985。負的 z 因為左右對稱，查 |z| 即可，例如 P(−1.75 ≤ Z ≤ 0) = 0.4599。表的最大值 z = 3.09 → 0.4990，再往外的面積幾乎就是 0.5。`}
    >
      <div style={panel}>
        <Slider label="z" value={z} min={-Z_TABLE_MAX} max={Z_TABLE_MAX} step={0.01} onChange={setZ} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "center", marginTop: "8px" }}>
          <MiniBell z={z} />
          <div style={{ fontSize: "var(--fs-sm)", lineHeight: 1.7 }}>
            <div>
              {z < 0 ? `z = ${z.toFixed(2)} 為負，左右對稱，查 |z| = ${a.toFixed(2)}` : `z = ${z.toFixed(2)}`}
            </div>
            <div>
              列 <b>{r.toFixed(1)}</b>、欄 <b>{(c / 100).toFixed(2)}</b> → 面積 <b>{s4(area)}</b>
            </div>
            <div style={muted}>
              {z < 0 ? `P(${z.toFixed(2)} ≤ Z ≤ 0)` : `P(0 ≤ Z ≤ ${z.toFixed(2)})`} = {s4(area)}（{fmt(area * 100, 2)}%）
            </div>
          </div>
        </div>
        <div ref={box} style={{ position: "relative", overflowX: "auto", maxHeight: "360px", overflowY: "auto", marginTop: "8px" }}>
          <table style={{ borderCollapse: "collapse", fontSize: "var(--fs-sm)", width: "100%" }}>
            <thead>
              <tr>
                <th style={{ ...cell, position: "sticky", top: 0, background: "var(--surface-2)", borderBottom: "1px solid var(--line-strong)" }}>z</th>
                {Array.from({ length: 10 }, (_, j) => (
                  <th
                    key={j}
                    style={{
                      ...cell,
                      position: "sticky",
                      top: 0,
                      background: j === c ? "color-mix(in srgb, var(--text) 14%, var(--surface-2))" : "var(--surface-2)",
                      borderBottom: "1px solid var(--line-strong)",
                    }}
                  >
                    {(j / 100).toFixed(2)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((ri) => (
                <tr key={ri} ref={Math.abs(ri - r) < 1e-9 ? hitRow : undefined} style={{ background: Math.abs(ri - r) < 1e-9 ? tint(8) : undefined }}>
                  <th style={{ ...cell, background: Math.abs(ri - r) < 1e-9 ? tint(14) : undefined }}>{ri.toFixed(1)}</th>
                  {Array.from({ length: 10 }, (_, j) => {
                    const v = Math.round(ri * 100 + j) / 100;
                    const hit = Math.abs(ri - r) < 1e-9 && j === c;
                    return (
                      <td
                        key={j}
                        style={{
                          ...cell,
                          background: j === c && !hit ? tint(8) : undefined,
                          outline: hit ? "2px solid var(--text)" : undefined,
                          fontWeight: hit ? 700 : undefined,
                          color: hit ? "var(--text)" : "var(--muted)",
                        }}
                      >
                        {s4(zTableArea(v))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Interactive>
  );
}
