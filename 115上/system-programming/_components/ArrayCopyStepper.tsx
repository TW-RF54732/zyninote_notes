import { Fragment, useState, type CSSProperties } from "react";
import { Interactive } from "zyninote";
import { Chip, formula, muted, panel, row, tint } from "../../_components/prob-ui.tsx";

/** Step-through of the CPU0 int-array copy loop (SHL → LDR → STR): byte-level memory of source/destination arrays, registers, and how wrong shift amounts or byte instructions break the copy. */

const SRC = 0x100;
const DST = 0x200;
const N = 4;
const VALUES = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];

type Op =
  | { kind: "shl"; k: number }
  | { kind: "ld"; byte: boolean; idx: "R5" | "R1" }
  | { kind: "st"; byte: boolean; idx: "R5" | "R1" };

type Variant = { key: string; ops: Op[]; code: string[]; summary: string };

const VARIANTS: Variant[] = [
  {
    key: "A",
    ops: [{ kind: "shl", k: 2 }, { kind: "ld", byte: false, idx: "R5" }, { kind: "st", byte: false, idx: "R5" }],
    code: ["SHL R5, R1, 2", "LDR R6, [R5+R3]", "STR R6, [R5+R2]"],
    summary: "位移 = i × 4，每次搬完整 4 bytes，b 與 a 完全相同。",
  },
  {
    key: "B",
    ops: [{ kind: "shl", k: 2 }, { kind: "ld", byte: true, idx: "R5" }, { kind: "st", byte: true, idx: "R5" }],
    code: ["SHL R5, R1, 2", "LBR R6, [R5+R3]", "SBR R6, [R5+R2]"],
    summary: "位移對了，但 LBR／SBR 每次只搬 1 byte，每個 int 只複製到最高位那個 byte，其餘 3 bytes 沒動。",
  },
  {
    key: "C",
    ops: [{ kind: "ld", byte: false, idx: "R1" }, { kind: "st", byte: false, idx: "R1" }],
    code: ["LDR R6, [R1+R3]", "STR R6, [R1+R2]"],
    summary: "沒乘 4，位移只有 i bytes：每次讀寫的 4 bytes 跨在兩個元素中間、互相覆蓋，4 次只蓋到前 7 bytes，只有 b[0] 正確。",
  },
  {
    key: "D",
    ops: [{ kind: "shl", k: 1 }, { kind: "ld", byte: false, idx: "R5" }, { kind: "st", byte: false, idx: "R5" }],
    code: ["SHL R5, R1, 1", "LDR R6, [R5+R3]", "STR R6, [R5+R2]"],
    summary: "乘 2 位移只有 i × 2 bytes：讀寫落在元素中間，4 次只蓋到前 10 bytes，b[2] 後半與 b[3] 沒被複製（b[1] 看起來對只是重疊剛好拼回來）。",
  },
];

const srcBytes: number[] = VALUES.flatMap((v) => [24, 16, 8, 0].map((s) => (v >>> s) & 0xff));
const hex = (n: number, w = 2) => n.toString(16).toUpperCase().padStart(w, "0");
const addr = (n: number) => "0x" + hex(n, 3);

type State = {
  R1: number;
  R5: number;
  R6: number;
  dst: (number | null)[];
  read: number[];
  write: number[];
  changed: string[];
  pc: number;
  note: string;
  verdict?: { ok: boolean; text: string };
};

function simulate(v: Variant, steps: number): State {
  const s: State = { R1: 0, R5: 0, R6: 0, dst: Array(N * 4).fill(null), read: [], write: [], changed: [], pc: -1, note: "", verdict: undefined };
  let done = 0;
  for (let i = 0; i < N; i++) {
    s.R1 = i;
    for (let p = 0; p < v.ops.length; p++) {
      if (done === steps) return s;
      const op = v.ops[p];
      s.read = [];
      s.write = [];
      s.verdict = undefined;
      s.pc = p;
      if (op.kind === "shl") {
        s.R5 = s.R1 << op.k;
        s.changed = ["R5"];
        s.note = `R5 = R1 << ${op.k} = ${i} × ${1 << op.k} = ${s.R5}（第 ${i} 個元素的 byte 位移）`;
      } else {
        const off = op.idx === "R5" ? s.R5 : s.R1;
        const width = op.byte ? 1 : 4;
        if (op.kind === "ld") {
          const a = SRC + off;
          s.read = Array.from({ length: width }, (_, k) => a + k);
          s.R6 = s.read.reduce((acc, x) => acc * 256 + srcBytes[x - SRC], 0);
          s.changed = ["R6"];
          s.note = `位址 = ${op.idx} + R3 = ${off} + ${addr(SRC)} = ${addr(a)}；讀 ${width} byte${width > 1 ? "s" : ""} → R6 = 0x${hex(s.R6, 8)}`;
        } else {
          const a = DST + off;
          s.write = Array.from({ length: width }, (_, k) => a + k);
          const bytes = op.byte ? [s.R6 & 0xff] : [24, 16, 8, 0].map((sh) => (s.R6 >>> sh) & 0xff);
          s.write.forEach((x, k) => (s.dst[x - DST] = bytes[k]));
          s.changed = [];
          s.note = `位址 = ${op.idx} + R2 = ${off} + ${addr(DST)} = ${addr(a)}；把 R6 的 ${width} byte${width > 1 ? "s" : ""} 寫進去`;
          const ok = a === DST + 4 * i && width === 4 && s.R6 === VALUES[i];
          s.verdict = ok
            ? { ok, text: `b[${i}] 應在 ${addr(DST + 4 * i)}～${addr(DST + 4 * i + 3)}、值 0x${hex(VALUES[i], 8)}：正確` }
            : { ok, text: `b[${i}] 應在 ${addr(DST + 4 * i)}～${addr(DST + 4 * i + 3)}、值 0x${hex(VALUES[i], 8)}，實際寫到 ${addr(a)} 起 ${width} byte${width > 1 ? "s" : ""}：錯` };
        }
      }
      done++;
    }
  }
  return s;
}

const dstHex = (d: (number | null)[]) =>
  Array.from({ length: N }, (_, e) => d.slice(e * 4, e * 4 + 4).map((b) => (b === null ? "--" : hex(b))).join("")).join(" ");

const description =
  `int 陣列複製逐步示範：來源 a 在 R3 = ${addr(SRC)}，目的 b 在 R2 = ${addr(DST)}，a = {${VALUES.map((x) => "0x" + hex(x, 8)).join(", ")}}，每個 int 佔 4 bytes，a[i] 位址 = ${addr(SRC)} + 4i。` +
  VARIANTS.map((v) => `選項 ${v.key}（${v.code.join("；")}）：${v.summary}執行 i = 0～3 後 b 的 bytes 為 ${dstHex(simulate(v, 999).dst)}（-- 表示沒寫到）。`).join("") +
  `正確答案是 A。`;

const cell = (active: "read" | "write" | null, empty: boolean): CSSProperties => ({
  width: "26px",
  padding: "6px 0",
  textAlign: "center",
  fontFamily: "var(--mono)",
  fontSize: "12px",
  border: `1px solid ${active ? "var(--text)" : "var(--line-strong)"}`,
  marginLeft: "-1px",
  background: active ? tint(active === "read" ? 18 : 28) : "transparent",
  color: empty ? "var(--faint)" : "var(--text)",
  fontWeight: active ? 700 : 400,
});

function Memory({ name, base, bytes, hot, kind }: { name: string; base: number; bytes: (number | null)[]; hot: number[]; kind: "read" | "write" }) {
  return (
    <div style={{ margin: "10px 0" }}>
      <div style={{ ...muted, marginBottom: "4px" }}>
        {name}（基底 {addr(base)}）
      </div>
      <div style={{ display: "flex", gap: "8px", minWidth: "460px" }}>
        {Array.from({ length: N }, (_, e) => (
          <div key={e}>
            <div style={{ ...muted, fontSize: "11px", textAlign: "center", fontFamily: "var(--mono)" }}>
              {name[0]}[{e}]
            </div>
            <div style={{ display: "flex", paddingLeft: "1px" }}>
              {[0, 1, 2, 3].map((k) => {
                const a = base + e * 4 + k;
                const b = bytes[e * 4 + k];
                return (
                  <div key={k} style={cell(hot.includes(a) ? kind : null, b === null)}>
                    {b === null ? "--" : hex(b)}
                  </div>
                );
              })}
            </div>
            <div style={{ ...muted, fontSize: "11px", fontFamily: "var(--mono)" }}>{addr(base + e * 4)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ArrayCopyStepper() {
  const [vi, setVi] = useState(0);
  const [step, setStep] = useState(0);
  const v = VARIANTS[vi];
  const total = v.ops.length * N;
  const s = simulate(v, step);
  const iter = step === 0 ? 0 : Math.min(N - 1, Math.floor((step - 1) / v.ops.length));
  const regs: [string, string][] = [
    ["R1 (i)", String(step === 0 ? 0 : iter)],
    ["R2", addr(DST)],
    ["R3", addr(SRC)],
    ["R5", String(s.R5)],
    ["R6", "0x" + hex(s.R6, 8)],
  ];

  return (
    <Interactive description={description}>
      <div style={panel}>
        <div style={row}>
          <span style={muted}>選項</span>
          {VARIANTS.map((x, k) => (
            <Chip key={x.key} active={k === vi} onClick={() => { setVi(k); setStep(0); }}>
              {x.key}
            </Chip>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", marginTop: "12px" }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: "var(--fs-sm)" }}>
            <div style={muted}>FOR:（i = {iter}）</div>
            {v.code.map((c, k) => (
              <div
                key={k}
                style={{
                  padding: "2px 8px",
                  borderLeft: `3px solid ${step > 0 && k === s.pc ? "var(--text)" : "transparent"}`,
                  background: step > 0 && k === s.pc ? tint(12) : "transparent",
                  color: "var(--text)",
                }}
              >
                {c}
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "auto auto", gap: "2px 12px", fontFamily: "var(--mono)", fontSize: "var(--fs-sm)" }}>
            {regs.map(([k, val]) => (
              <Fragment key={k}>
                <span style={{ color: "var(--muted)" }}>{k}</span>
                <span style={{ color: "var(--text)", fontWeight: s.changed.includes(k) && step > 0 ? 700 : 400 }}>
                  {val}
                </span>
              </Fragment>
            ))}
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <Memory name="a（來源）" base={SRC} bytes={srcBytes} hot={s.read} kind="read" />
          <Memory name="b（目的）" base={DST} bytes={s.dst} hot={s.write} kind="write" />
        </div>

        <div style={formula}>
          {step === 0 ? "按「下一步」開始：i = 0" : s.note}
          {s.verdict ? `\n${s.verdict.ok ? "✓" : "✗"} ${s.verdict.text}` : ""}
          {step === total ? `\n結果：${v.summary}` : ""}
        </div>

        <div style={{ ...row, marginTop: "10px" }}>
          <Chip onClick={() => setStep(Math.max(0, step - 1))}>上一步</Chip>
          <Chip onClick={() => setStep(Math.min(total, step + 1))}>下一步</Chip>
          <Chip onClick={() => setStep(total)}>跑完</Chip>
          <Chip onClick={() => setStep(0)}>重來</Chip>
          <span style={muted}>
            {step} / {total}　淺底 = 讀取，深底 = 寫入
          </span>
        </div>
      </div>
    </Interactive>
  );
}
