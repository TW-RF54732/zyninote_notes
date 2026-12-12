import { useState } from "react";
import { Interactive } from "zyninote";
import { MmButton, mmMono, mmMuted, mmPanel, tint } from "./lp-plot.tsx";

type Rule = { name: string; words: string; formula: string; ok: (a: number, b: number) => boolean };

const RULES: Rule[] = [
  { name: "互斥", words: "A、B 最多選一個", formula: "x_A + x_B ≤ 1", ok: (a, b) => a + b <= 1 },
  { name: "多選一（恰一）", words: "A、B 一定選一個且只選一個", formula: "x_A + x_B = 1", ok: (a, b) => a + b === 1 },
  { name: "至少一個", words: "A、B 至少選一個", formula: "x_A + x_B ≥ 1", ok: (a, b) => a + b >= 1 },
  { name: "條件（若 B 則 A）", words: "選 B 就必須選 A；選 A 不一定要選 B", formula: "x_B ≤ x_A", ok: (a, b) => b <= a },
  { name: "共存（同進同退）", words: "A、B 要選就一起選，不選就都不選", formula: "x_A = x_B", ok: (a, b) => a === b },
  { name: "若 A 則不選 B", words: "選了 A 就不能選 B（等同互斥）", formula: "x_A + x_B ≤ 1", ok: (a, b) => a + b <= 1 },
];

/** Truth table of 0-1 logic constraints: which (x_A, x_B) combinations each constraint allows. */
export default function LogicConstraint() {
  const [k, setK] = useState(3);
  const r = RULES[k];
  const combos: [number, number][] = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ];
  const desc =
    "0-1 邏輯限制式真值表（x = 1 表示選，0 表示不選）：" +
    RULES.map((ru) => `${ru.name}「${ru.words}」寫成 ${ru.formula}，允許的 (x_A, x_B) 為 ${combos.filter(([a, b]) => ru.ok(a, b)).map(([a, b]) => `(${a},${b})`).join("、")}`).join("；") +
    "。k 選 n 的推廣：恰選 k 個 Σx = k、至多 k 個 Σx ≤ k、至少 k 個 Σx ≥ k。";

  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
          {RULES.map((ru, i) => (
            <MmButton key={ru.name} active={i === k} onClick={() => setK(i)}>
              {ru.name}
            </MmButton>
          ))}
        </div>
        <div style={{ marginBottom: "4px" }}>{r.words}</div>
        <div style={{ ...mmMono, marginBottom: "10px" }}>{r.formula}</div>
        <table style={{ borderCollapse: "collapse", fontSize: "var(--fs-sm)", width: "100%", maxWidth: "420px" }}>
          <thead>
            <tr>
              <th style={th}>x_A</th>
              <th style={th}>x_B</th>
              <th style={th}>代入</th>
              <th style={th}>可行？</th>
            </tr>
          </thead>
          <tbody>
            {combos.map(([a, b]) => {
              const ok = r.ok(a, b);
              return (
                <tr key={`${a}${b}`} style={{ background: ok ? tint(10) : undefined, color: ok ? "var(--text)" : "var(--faint)" }}>
                  <td style={td}>{a}</td>
                  <td style={td}>{b}</td>
                  <td style={td}>{r.formula.replace("x_A", String(a)).replace("x_B", String(b)).replace("x_A", String(a))}</td>
                  <td style={td}>{ok ? "✓ 允許" : "✗ 排除"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div style={{ ...mmMuted, marginTop: "8px" }}>檢查技巧：把四種 0/1 組合代入，只留下題意允許的組合，就是正確的限制式。</div>
      </div>
    </Interactive>
  );
}

const th = { textAlign: "left", borderBottom: "1px solid var(--line-strong)", padding: "4px 8px" } as const;
const td = { borderBottom: "1px solid var(--line)", padding: "4px 8px", fontFamily: "var(--mono)" } as const;
