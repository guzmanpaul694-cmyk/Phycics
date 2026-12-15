import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT } from "../hielo/theme";

/**
 * A small explanation label (2-3 words) anchored to an object by a thin line:
 * a dot on the object, a line, a pill. Pops in at `at`, fades out after `hold`
 * frames (default 1.5 s). `anchor` is the object's screen position this frame.
 */
export const AnchorLabel: React.FC<{
  at: number;
  anchor: { x: number; y: number };
  text: React.ReactNode;
  dx?: number;
  dy?: number;
  hold?: number;
  color?: string;
  /** Keep the pill below this y (e.g. under an overlay at the top). */
  minY?: number;
}> = ({ at, anchor, text, dx = 120, dy = -110, hold = 45, color = "#FFE600", minY = 300 }) => {
  const f = useCurrentFrame();
  const k = f - at;
  if (k < 0 || k >= hold + 8) return null;
  const pop = k < 8 ? 1 - (1 - k / 8) ** 3 + 0.15 * Math.sin((k / 8) * Math.PI) : 1;
  const fade = k > hold ? 1 - (k - hold) / 8 : 1;
  const line = Math.min(1, k / 6);
  const lx = Math.min(930, Math.max(150, anchor.x + dx * line));
  const ly = Math.min(1500, Math.max(minY, anchor.y + dy * line));
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade, pointerEvents: "none" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={anchor.x} y1={anchor.y} x2={lx} y2={ly} stroke="#FFFFFF" strokeWidth={3} />
        <circle cx={anchor.x} cy={anchor.y} r={8 + 3 * Math.sin(f * 0.3)} fill={color} stroke="#1B1446" strokeWidth={3} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: lx,
          top: ly,
          transform: `translate(${dx >= 0 ? "0%" : "-100%"}, -50%) scale(${pop})`,
          transformOrigin: dx >= 0 ? "0% 50%" : "100% 50%",
          padding: "8px 18px 7px",
          borderRadius: 30,
          background: "rgba(20,16,50,0.82)",
          border: `3px solid ${color}`,
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 40,
          lineHeight: 1,
          color: "#FFFFFF",
          whiteSpace: "nowrap",
          boxShadow: "0 6px 16px rgba(0,0,0,0.3)",
        }}
      >
        {text}
      </div>
    </div>
  );
};
