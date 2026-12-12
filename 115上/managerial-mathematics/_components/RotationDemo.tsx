import { useState } from "react";
import { Interactive } from "zyninote";
import { MmButton, MmSlider, mmMono, mmMuted, mmPanel, Plot, tint } from "./lp-plot.tsx";

const r2 = (v: number) => (Math.abs(v) < 5e-5 ? "0" : v.toFixed(3).replace(/\.?0+$/, ""));

/** Rotation matrix R_θ applied to a vector and to the unit square. */
export default function RotationDemo() {
  const [deg, setDeg] = useState(90);
  const [p, setP] = useState<[number, number]>([1, 0]);
  const t = (deg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const rot = (v: [number, number]): [number, number] => [c * v[0] - s * v[1], s * v[0] + c * v[1]];
  const q = rot(p);
  const sq: [number, number][] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const desc =
    "旋轉矩陣：把平面向量繞原點逆時針旋轉 θ，R_θ = [cos θ  −sin θ; sin θ  cos θ]，新座標 x′ = x cos θ − y sin θ、y′ = x sin θ + y cos θ，長度不變、方向角由 φ 變成 φ + θ。" +
    "例：θ = 90° 時 R₉₀ = [0 −1; 1 0]，R₉₀(1, 0) = (0, 1)；R₉₀(2, 1) = (−1, 2)。θ = 180° 時每個向量變成反方向。";
  return (
    <Interactive description={desc}>
      <div style={mmPanel}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
          {([
            [1, 0],
            [2, 1],
            [1, 2],
          ] as [number, number][]).map((v) => (
            <MmButton key={v.join()} active={v[0] === p[0] && v[1] === p[1]} onClick={() => setP(v)}>
              p = ({v.join(", ")})
            </MmButton>
          ))}
        </div>
        <div style={mmMono}>
          R_{deg}° = [{r2(c)}  {r2(-s)}; {r2(s)}  {r2(c)}]，R·p = ({r2(q[0])}, {r2(q[1])})
        </div>
        <Plot
          xMax={3}
          yMax={3}
          symmetric
          tick={1}
          xLabel="x"
          yLabel="y"
          ariaLabel={desc}
          extra={(sx, sy) => (
            <g>
              <polygon points={sq.map((v) => `${sx(v[0])},${sy(v[1])}`).join(" ")} fill="none" stroke="var(--faint)" strokeDasharray="3 3" />
              <polygon points={sq.map((v) => rot(v)).map((v) => `${sx(v[0])},${sy(v[1])}`).join(" ")} fill={tint(12)} stroke="var(--muted)" />
              <line x1={sx(0)} y1={sy(0)} x2={sx(p[0])} y2={sy(p[1])} stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 3" />
              <line x1={sx(0)} y1={sy(0)} x2={sx(q[0])} y2={sy(q[1])} stroke="var(--icon-blue)" strokeWidth={2.5} />
            </g>
          )}
          points={[
            { p, label: "p" },
            { p: q, label: "R_θ p", strong: true },
          ]}
        />
        <MmSlider label="θ（度）" value={deg} min={0} max={360} step={5} onChange={setDeg} show={`${deg}°`} />
        <div style={{ ...mmMuted, marginTop: "6px" }}>虛線方塊是單位正方形，灰色區塊是旋轉後的樣子：形狀與面積不變，只是轉了 θ。</div>
      </div>
    </Interactive>
  );
}
