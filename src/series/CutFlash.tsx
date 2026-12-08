import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

/** A bright (never dark) flash on scene cuts. */
export const CutFlash: React.FC<{ at: ReadonlyArray<number>; color?: string }> = ({ at, color = "#FFFFFF" }) => {
  const f = useCurrentFrame();
  const t = Math.min(...at.map((a) => (f >= a ? f - a : 99)));
  if (t > 6) return null;
  return <AbsoluteFill style={{ background: color, opacity: 0.7 * (1 - t / 6), pointerEvents: "none" }} />;
};
