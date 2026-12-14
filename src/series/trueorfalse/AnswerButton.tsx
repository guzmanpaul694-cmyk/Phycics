import React from "react";
import { FONT } from "../../hielo/theme";
import { Answer, TOF } from "./layout";

/**
 * A chunky TRUE ✅ / FALSE ❌ button. `pulse` (0..1) adds a "tap me" glow ring,
 * `win` (0..1) the winner's glow after the reveal.
 */
export const AnswerButton: React.FC<{ kind: Answer; pulse?: number; win?: number; size?: number }> = ({
  kind,
  pulse = 0,
  win = 0,
  size = 1,
}) => {
  const isTrue = kind === "true";
  const bg = isTrue ? TOF.green : TOF.red;
  const dark = isTrue ? TOF.greenDark : TOF.redDark;
  return (
    <div style={{ position: "relative", display: "inline-block", transform: `scale(${size})` }}>
      {pulse > 0 && (
        <div
          style={{
            position: "absolute",
            inset: -10 - 26 * pulse,
            borderRadius: 80,
            border: `${8 * (1 - pulse) + 2}px solid ${bg}`,
            opacity: 0.9 * (1 - pulse),
          }}
        />
      )}
      {win > 0 && (
        <div
          style={{
            position: "absolute",
            inset: -30,
            borderRadius: 90,
            background: `radial-gradient(ellipse at 50% 50%, ${bg}CC 0%, ${bg}00 70%)`,
            opacity: win,
          }}
        />
      )}
      <div
        style={{
          position: "relative",
          padding: "14px 30px 12px",
          borderRadius: 60,
          background: `linear-gradient(180deg, ${bg} 0%, ${bg} 55%, ${dark} 100%)`,
          border: "7px solid #000",
          boxShadow: `0 10px 0 ${dark}, 0 16px 18px rgba(0,0,0,0.3), inset 0 6px 0 rgba(255,255,255,0.35)`,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 58,
          lineHeight: 1,
          color: "#FFFFFF",
          whiteSpace: "nowrap",
          textShadow: "0 4px 0 rgba(0,0,0,0.3)",
        }}
      >
        {isTrue ? "TRUE ✅" : "FALSE ❌"}
      </div>
    </div>
  );
};
