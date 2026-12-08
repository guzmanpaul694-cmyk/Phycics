import React from "react";
import { useCurrentFrame } from "remotion";
import { IMPACT } from "./layout";
import { bounceIn } from "./motion";

/** The emoji that rides with a 3D impact word (emoji can't be extruded). */
export const ImpactEmoji: React.FC<{
  emoji: string;
  from: number;
  to: number;
  left?: number;
  top?: number;
  size?: number;
}> = ({ emoji, from, to, left = 790, top = IMPACT.centerY - 250, size = 130 }) => {
  const f = useCurrentFrame();
  if (f < from + 3 || f >= to) return null;
  const p = bounceIn(f, from + 3);
  const out = Math.min(1, (to - f) / 5);
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        fontSize: size,
        lineHeight: 1,
        transform: `scale(${(0.2 + 0.8 * p) * out}) rotate(${12 + 8 * Math.sin(f * 0.15)}deg)`,
        filter: "drop-shadow(0 8px 0 rgba(0,0,0,0.3))",
      }}
    >
      {emoji}
    </div>
  );
};
