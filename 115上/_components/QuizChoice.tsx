import { useState } from "react";
import { Interactive } from "zyninote";
import { muted, panel, tint } from "./prob-ui.tsx";

type Props = {
  /** Option texts without the letter, in the order shown. */
  options: string[];
  /** Letters of the correct options, e.g. "B" (single choice) or "ACD" (multiple choice). */
  answer: string;
  /** Force single/multiple choice. Default: multiple when `answer` has more than one letter. */
  multi?: boolean;
};

const LETTERS = "ABCDEFGH";

/**
 * Exam-style question with a visible 單選/複選 badge.
 * Single choice: click an option to check it. Multiple choice: toggle options, then press 核對答案.
 * Nothing is saved; reloading clears the choice.
 */
export default function QuizChoice({ options, answer, multi }: Props) {
  const isMulti = multi ?? answer.length > 1;
  const correctSet = new Set(answer.split("").map((l) => LETTERS.indexOf(l)));
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);

  const reset = () => {
    setPicked(new Set());
    setChecked(false);
  };
  const toggle = (i: number) => {
    if (checked) return;
    if (!isMulti) {
      setPicked(new Set([i]));
      setChecked(true);
      return;
    }
    const next = new Set(picked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setPicked(next);
  };
  const allRight = picked.size === correctSet.size && [...picked].every((i) => correctSet.has(i));

  return (
    <Interactive
      description={`${isMulti ? "複選題" : "單選題"}選項：${options.map((o, i) => `${LETTERS[i]}. ${o}`).join("；")}。正確答案：${answer.split("").map((l) => `${l}. ${options[LETTERS.indexOf(l)]}`).join("；")}。`}
    >
      <div style={{ ...panel, display: "grid", gap: "8px" }}>
        <div style={{ ...muted, fontFamily: "var(--mono)" }}>{isMulti ? "【複選】可選多個，按「核對答案」" : "【單選】只選一個"}</div>
        {options.map((o, i) => {
          const isPicked = picked.has(i);
          const isCorrect = correctSet.has(i);
          const showRight = checked && isCorrect;
          const showWrong = checked && isPicked && !isCorrect;
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              aria-pressed={isPicked}
              style={{
                font: "inherit",
                textAlign: "left",
                cursor: checked ? "default" : "pointer",
                display: "flex",
                gap: "8px",
                padding: "8px 12px",
                borderRadius: "var(--radius-sm)",
                border: `1px solid ${showRight || (!checked && isPicked) ? "var(--text)" : "var(--line-strong)"}`,
                background: showRight ? tint(16) : !checked && isPicked ? tint(8) : "transparent",
                color: showWrong ? "var(--muted)" : "var(--text-body)",
                textDecoration: showWrong ? "line-through" : undefined,
              }}
            >
              <span style={{ fontFamily: "var(--mono)" }}>{isMulti ? (isPicked ? "☑" : "☐") : ""} {LETTERS[i]}.</span>
              <span style={{ flex: 1 }}>{o}</span>
              {showRight && <span aria-label="正確答案">✓</span>}
              {showWrong && <span aria-label="錯誤">✗</span>}
            </button>
          );
        })}
        {isMulti && !checked && (
          <div>
            <button
              type="button"
              disabled={picked.size === 0}
              onClick={() => setChecked(true)}
              style={{ font: "inherit", cursor: picked.size === 0 ? "not-allowed" : "pointer", padding: "4px 16px", borderRadius: "var(--radius-pill)", border: "1px solid var(--line-strong)", background: "transparent", color: "var(--text-body)" }}
            >
              核對答案
            </button>
          </div>
        )}
        {checked && (
          <div style={muted}>
            {allRight ? "答對了。" : `正確答案是 ${answer.split("").join("、")}。`}
            <button
              type="button"
              onClick={reset}
              style={{ font: "inherit", marginLeft: "8px", cursor: "pointer", background: "none", border: "none", color: "inherit", textDecoration: "underline", padding: 0 }}
            >
              重選
            </button>
          </div>
        )}
      </div>
    </Interactive>
  );
}
