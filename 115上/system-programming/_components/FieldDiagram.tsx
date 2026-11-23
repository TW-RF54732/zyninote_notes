import { Interactive } from "zyninote";
import { muted, panel } from "../../_components/prob-ui.tsx";

export type Field = {
  /** Text in the box, e.g. "OP", "Ra", or a blank marker like "①". */
  label: string;
  /** Width of the field in bits. */
  bits: number;
  /** Highest bit number of the field, shown above the box. */
  hi: number;
  /** Lowest bit number of the field. */
  lo: number;
};

type Props = {
  /** Diagram title, e.g. "某指令格式". */
  title: string;
  /** Fields from bit 31 down to bit 0. */
  fields: Field[];
};

/** 32-bit instruction format drawn to scale: each field's width follows its bit count. Blank markers (①②…) can stand in for labels. */
export default function FieldDiagram({ title, fields }: Props) {
  return (
    <Interactive
      description={`${title}：32 位元欄位圖，由高位元到低位元依序為 ${fields.map((f) => `${f.label}（位元 ${f.hi}–${f.lo}，共 ${f.bits} 位元）`).join("、")}。`}
    >
      <div style={{ ...panel, overflowX: "auto" }}>
        <div style={{ ...muted, marginBottom: "8px" }}>{title}</div>
        <div style={{ display: "flex", minWidth: "480px" }}>
          {fields.map((f, i) => (
            <div key={i} style={{ flex: f.bits, minWidth: 0 }}>
              <div style={{ ...muted, fontFamily: "var(--mono)", textAlign: "center", fontSize: "11px" }}>
                {f.hi === f.lo ? f.hi : `${f.hi}–${f.lo}`}
              </div>
              <div
                style={{
                  border: "1px solid var(--line-strong)",
                  marginLeft: i === 0 ? 0 : "-1px",
                  padding: "10px 2px",
                  textAlign: "center",
                  fontFamily: "var(--mono)",
                  color: "var(--text)",
                }}
              >
                {f.label}
              </div>
              <div style={{ ...muted, textAlign: "center", fontSize: "11px" }}>{f.bits} bit</div>
            </div>
          ))}
        </div>
      </div>
    </Interactive>
  );
}
