import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT } from "../../hielo/theme";
import { TOF } from "./layout";

/** "CLUE n/N" that stamps in at each clue (top-right), with progress dots. */
export const ClueCounter: React.FC<{ clues: ReadonlyArray<number>; hideAt: number; left?: number; top?: number; size?: number }> = ({
  clues,
  hideAt,
  left,
  top = TOF.clue.top,
  size = 1,
}) => {
  const f = useCurrentFrame();
  const n = clues.filter((c) => f >= c).length;
  if (n === 0 || f >= hideAt + 6) return null;
  const s = f - clues[n - 1];
  const stamp = s < 6 ? 2.3 - 1.3 * (s / 6) ** 2 : 1 + 0.05 * Math.sin(s * 0.9) * Math.exp(-s / 5);
  const out = f >= hideAt ? 1 - (f - hideAt) / 6 : 1;
  const ring = s < 14 ? s / 14 : -1;
  return (
    <div
      style={{
        position: "absolute",
        ...(left !== undefined ? { left } : { right: TOF.clue.right }),
        top,
        transform: `scale(${stamp * out * size}) rotate(${5 + 1.5 * Math.sin(f * 0.12)}deg)`,
        transformOrigin: left !== undefined ? "0% 50%" : "70% 50%",
      }}
    >
      {ring >= 0 && (
        <div style={{ position: "absolute", inset: -8 - 40 * ring, borderRadius: 26, border: `${10 * (1 - ring)}px solid #FFE600`, opacity: 0.85 * (1 - ring) }} />
      )}
      <div
        style={{
          padding: "12px 22px 10px",
          background: "#FFE600",
          border: "7px solid #000",
          borderRadius: 20,
          boxShadow: "0 10px 0 rgba(30,10,80,0.4)",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 50,
          lineHeight: 1,
          color: TOF.navy,
          whiteSpace: "nowrap",
          textAlign: "center",
        }}
      >
        🔎 CLUE {n}/{clues.length}
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 8 }}>
          {clues.map((_, i) => (
            <div key={i} style={{ width: 22, height: 22, borderRadius: 11, border: "4px solid #000", background: i < n ? TOF.navy : "#FFFFFF" }} />
          ))}
        </div>
      </div>
    </div>
  );
};
