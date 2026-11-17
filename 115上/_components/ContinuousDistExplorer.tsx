import { useState } from "react";
import { Interactive } from "zyninote";
import { Chip, fmt, formula, muted, panel, row, Slider, tint } from "./prob-ui.tsx";

type Kind = "uniform" | "exponential";
type Mode = "le" | "between" | "ge";
type Params = { a?: number; b?: number; lambda?: number };
/** lo / hi are the interval ends; "le" only uses hi, "ge" only uses lo. */
type Preset = { label: string; params: Params; mode: Mode; lo?: number; hi?: number; unit?: string };
type Props = { kind: Kind; presets: Preset[] };

const NAME: Record<Kind, string> = { uniform: "均勻分配", exponential: "指數分配" };

function domain(kind: Kind, q: Params, p: { lo: number; hi: number }): [number, number] {
  if (kind === "uniform") {
    const w = q.b! - q.a!;
    return [Math.min(q.a! - 0.3 * w, p.lo), Math.max(q.b! + 0.3 * w, p.hi)];
  }
  return [0, Math.max(5 / q.lambda!, p.hi * 1.15, p.lo * 1.15)];
}

function result(kind: Kind, q: Params, mode: Mode, lo: number, hi: number) {
  const steps: string[] = [];
  let value: number;
  const pName = mode === "le" ? `P(X ≤ ${fmt(hi)})` : mode === "ge" ? `P(X ≥ ${fmt(lo)})` : `P(${fmt(lo)} ≤ X ≤ ${fmt(hi)})`;
  if (kind === "uniform") {
    const { a, b } = q as Required<Params>;
    const h = 1 / (b - a);
    const L = mode === "le" ? a : Math.max(lo, a);
    const R = mode === "ge" ? b : Math.min(hi, b);
    steps.push(`高度 f(x) = 1/(b − a) = 1/(${fmt(b)} − ${fmt(a)}) = ${fmt(h)}`);
    if (mode !== "le" && lo < a) steps.push(`下限 ${fmt(lo)} < a = ${fmt(a)}：a 左邊沒有面積，從 ${fmt(a)} 開始算`);
    if (mode !== "le" && lo > b) steps.push(`下限 ${fmt(lo)} > b = ${fmt(b)}：整段都在範圍外`);
    if (mode !== "ge" && hi > b) steps.push(`上限 ${fmt(hi)} > b = ${fmt(b)}：b 右邊沒有面積，算到 ${fmt(b)} 為止`);
    if (mode !== "ge" && hi < a) steps.push(`上限 ${fmt(hi)} < a = ${fmt(a)}：整段都在範圍外`);
    const w = Math.max(0, R - L);
    value = w * h;
    steps.push(`${pName} = 寬 × 高 = (${fmt(Math.max(R, L))} − ${fmt(L)}) × ${fmt(h)} = ${fmt(w)} × ${fmt(h)} = ${fmt(value)}`);
    steps.push(`μ = (a + b)/2 = ${fmt((a + b) / 2)}，σ = √((b − a)²/12) = √${fmt((b - a) ** 2 / 12)} = ${fmt((b - a) / Math.sqrt(12))}`);
  } else {
    const l = q.lambda!;
    const eLo = Math.exp(-l * lo);
    const eHi = Math.exp(-l * hi);
    if (mode === "le") {
      value = 1 - eHi;
      steps.push(`${pName} = 1 − e^(−λa) = 1 − e^(−${fmt(l)} × ${fmt(hi)}) = 1 − e^(−${fmt(l * hi)}) = 1 − ${fmt(eHi)} = ${fmt(value)}`);
    } else if (mode === "ge") {
      value = eLo;
      steps.push(`${pName} = 1 − P(X ≤ ${fmt(lo)}) = e^(−λa) = e^(−${fmt(l)} × ${fmt(lo)}) = e^(−${fmt(l * lo)}) = ${fmt(value)}`);
    } else {
      value = Math.max(0, eLo - eHi);
      steps.push(`${pName} = P(X ≤ ${fmt(hi)}) − P(X ≤ ${fmt(lo)}) = e^(−${fmt(l * lo)}) − e^(−${fmt(l * hi)}) = ${fmt(eLo)} − ${fmt(eHi)} = ${fmt(value)}`);
    }
    steps.push(`μ = 1/λ = ${fmt(1 / l)}，σ = 1/λ = ${fmt(1 / l)}，V(X) = 1/λ² = ${fmt(1 / l ** 2)}；f(0) = λ = ${fmt(l)}`);
  }
  return { value, steps, pName };
}

function Curve({ kind, q, mode, lo, hi, x0, x1 }: { kind: Kind; q: Params; mode: Mode; lo: number; hi: number; x0: number; x1: number }) {
  const W = 560;
  const H = 200;
  const pad = { l: 44, r: 12, t: 12, b: 28 };
  const f = (x: number) =>
    kind === "uniform" ? (x >= q.a! && x <= q.b! ? 1 / (q.b! - q.a!) : 0) : x >= 0 ? q.lambda! * Math.exp(-q.lambda! * x) : 0;
  const yMax = kind === "uniform" ? 1.4 / (q.b! - q.a!) : q.lambda! * 1.1;
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (y: number) => H - pad.b - (y / yMax) * (H - pad.t - pad.b);
  const L = mode === "le" ? x0 : Math.max(lo, x0);
  const R = mode === "ge" ? x1 : Math.min(hi, x1);

  const pts = (from: number, to: number) => {
    if (kind === "uniform") {
      const a = q.a!;
      const b = q.b!;
      const xs = [from, ...[a, b].filter((v) => v > from && v < to), to];
      const out: string[] = [];
      xs.forEach((x, i) => {
        if (i > 0) out.push(`${sx(x)},${sy(f((xs[i - 1] + x) / 2))}`);
        if (i < xs.length - 1) out.push(`${sx(x)},${sy(f((x + xs[i + 1]) / 2))}`);
      });
      return out;
    }
    const n = 160;
    return Array.from({ length: n + 1 }, (_, i) => {
      const x = from + ((to - from) * i) / n;
      return `${sx(x)},${sy(f(x))}`;
    });
  };

  const line = pts(x0, x1).join(" ");
  const area = R > L ? `${sx(L)},${sy(0)} ${pts(L, R).join(" ")} ${sx(R)},${sy(0)}` : "";
  const ticks = Array.from({ length: 6 }, (_, i) => x0 + ((x1 - x0) * i) / 5);
  const yTicks = [0, kind === "uniform" ? 1 / (q.b! - q.a!) : q.lambda!];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${NAME[kind]}的機率密度曲線與陰影面積`} style={{ width: "100%", height: "auto", marginTop: "12px", display: "block" }}>
      {area && <polygon points={area} fill={tint(28)} stroke="none" />}
      <polyline points={line} fill="none" stroke="var(--text)" strokeWidth={2} />
      <line x1={pad.l} y1={sy(0)} x2={W - pad.r} y2={sy(0)} stroke="var(--line-strong)" />
      <line x1={pad.l} y1={pad.t} x2={pad.l} y2={sy(0)} stroke="var(--line-strong)" />
      {ticks.map((t) => (
        <text key={t} x={sx(t)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">
          {fmt(t, 2)}
        </text>
      ))}
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={pad.l - 4} y1={sy(t)} x2={pad.l} y2={sy(t)} stroke="var(--line-strong)" />
          <text x={pad.l - 6} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
            {fmt(t, 3)}
          </text>
        </g>
      ))}
      {[mode !== "le" ? lo : null, mode !== "ge" ? hi : null].map((v, i) =>
        v === null ? null : (
          <line key={i} x1={sx(v)} y1={pad.t} x2={sx(v)} y2={sy(0)} stroke="var(--text)" strokeDasharray="4 3" opacity={0.7} />
        ),
      )}
    </svg>
  );
}

/** Uniform and exponential distributions: probability = shaded area under f(x), with the worked formula. */
export default function ContinuousDistExplorer({ kind, presets }: Props) {
  const [preset, setPreset] = useState(0);
  const [q, setQ] = useState<Params>(presets[0].params);
  const [mode, setMode] = useState<Mode>(presets[0].mode);
  const [lo, setLo] = useState(presets[0].lo ?? 0);
  const [hi, setHi] = useState(presets[0].hi ?? 0);
  const choose = (i: number) => {
    const p = presets[i];
    setPreset(i);
    setQ(p.params);
    setMode(p.mode);
    const d = domain(kind, p.params, { lo: p.lo ?? 0, hi: p.hi ?? 0 });
    setLo(p.lo ?? d[0] + (d[1] - d[0]) * 0.3);
    setHi(p.hi ?? d[0] + (d[1] - d[0]) * 0.6);
  };
  const [x0, x1] = domain(kind, q, { lo, hi });
  const step = (x1 - x0) / 400;
  const { value, steps } = result(kind, q, mode, lo, hi);

  const describe = (p: Preset) => {
    const r = result(kind, p.params, p.mode, p.lo ?? 0, p.hi ?? 0);
    const par = kind === "uniform" ? `U(${p.params.a}, ${p.params.b})` : `λ = ${fmt(p.params.lambda!)}`;
    return `${p.label}（${par}）：${r.pName} = ${fmt(r.value)}`;
  };

  return (
    <Interactive
      description={`${NAME[kind]}互動示範：連續分配的機率就是機率密度曲線 f(x) 底下的面積，P(X = x) = 0，所以 ≤ 與 < 答案相同。${
        kind === "uniform"
          ? "均勻分配的面積是長方形：高 f(x) = 1/(b − a)，寬 = 區間長度（超出 [a, b] 的部分要截掉），機率 = 寬 × 高；μ = (a + b)/2，σ = √((b − a)²/12)。"
          : "指數分配 f(x) = λe^(−λx)：P(X ≤ a) = 1 − e^(−λa)，P(X ≥ a) = e^(−λa)，P(a₁ ≤ X ≤ a₂) = e^(−λa₁) − e^(−λa₂)；μ = σ = 1/λ，V(X) = 1/λ²。"
      }${presets.map(describe).join("；")}。`}
    >
      <div style={panel}>
        <div style={row}>
          {presets.map((p, i) => (
            <Chip key={p.label} active={i === preset} onClick={() => choose(i)}>
              {p.label}
            </Chip>
          ))}
        </div>
        <div style={{ display: "grid", gap: "4px", marginTop: "12px" }}>
          {kind === "uniform" ? (
            <>
              <Slider label="a" value={q.a!} min={0} max={q.b! - 0.5} step={0.5} onChange={(v) => setQ({ ...q, a: v })} />
              <Slider label="b" value={q.b!} min={q.a! + 0.5} max={60} step={0.5} onChange={(v) => setQ({ ...q, b: v })} />
            </>
          ) : (
            <Slider label="λ" value={q.lambda!} min={0.05} max={4} step={0.01} onChange={(v) => setQ({ lambda: v })} />
          )}
          {mode !== "le" && <Slider label="下限" value={lo} min={x0} max={x1} step={step} onChange={(v) => setLo(Math.min(v, mode === "between" ? hi : v))} />}
          {mode !== "ge" && <Slider label="上限" value={hi} min={x0} max={x1} step={step} onChange={(v) => setHi(Math.max(v, mode === "between" ? lo : v))} />}
        </div>
        <div style={{ ...row, marginTop: "8px" }}>
          {(["le", "between", "ge"] as Mode[]).map((m) => (
            <Chip
              key={m}
              active={m === mode}
              onClick={() => {
                if (m === "between" && lo > hi) setLo(hi);
                setMode(m);
              }}
            >
              {m === "le" ? "小於等於 ≤" : m === "between" ? "介於" : "大於等於 ≥"}
            </Chip>
          ))}
        </div>
        <Curve kind={kind} q={q} mode={mode} lo={lo} hi={hi} x0={x0} x1={x1} />
        <div style={formula}>{steps.join("\n")}</div>
        <p style={{ ...muted, margin: "8px 0 0" }}>
          陰影面積 = 題目要的機率 {fmt(value)}（{fmt(value * 100, 2)}%）{presets[preset].unit ? `；x 的單位：${presets[preset].unit}` : ""}。
        </p>
      </div>
    </Interactive>
  );
}
