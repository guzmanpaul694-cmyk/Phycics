import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "../../hielo/theme";
import { BADGE, SERIES_COLORS } from "../layout";
import { TOF } from "./layout";

/**
 * "TRUE OR FALSE? #n" badge, top-left, bold, slightly tilted, visible on frame 0.
 * Slams down over the first frames and lifts off in the last `liftFrames`,
 * so the last frame flows into frame 0 (same motion as the SCIENCE LIES badge).
 * TRUE and FALSE get equal weight: the badge never hints at the answer.
 */
export const TofBadge: React.FC<{ episode: number; liftFrames?: number; left?: number; top?: number; size?: number }> = ({
  episode,
  liftFrames = 8,
  left = BADGE.left,
  top = BADGE.top,
  size = 1,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const slam =
    frame < 6 ? 1.35 - 0.35 * (frame / 6) ** 2 : 1 - 0.05 * Math.sin(((frame - 6) / 6) * Math.PI) * Math.exp(-(frame - 6) / 6);
  const toEnd = durationInFrames - frame;
  const lift = toEnd <= liftFrames ? ((liftFrames - toEnd + 1) / (liftFrames + 1)) ** 2 : 0;
  const scale = toEnd <= liftFrames ? 1 + 0.33 * lift : slam;
  const shadow = 6 + 14 * Math.max(scale - 1, 0) * 3;
  const word = (text: string, bg: string): React.CSSProperties => ({
    display: "inline-block",
    padding: "4px 12px 2px",
    margin: "0 4px",
    borderRadius: 10,
    background: bg,
    color: "#FFFFFF",
    textShadow: "0 3px 0 rgba(0,0,0,0.35)",
    ...(text ? {} : {}),
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top,
          left,
          transform: `rotate(-5deg) scale(${scale * size})`,
          transformOrigin: "0% 50%",
        }}
      >
        <div
          style={{
            padding: "12px 18px 10px",
            background: TOF.navy,
            border: "7px solid #FFFFFF",
            outline: `5px solid ${TOF.navy}`,
            borderRadius: 18,
            boxShadow: `0 ${shadow}px 0 rgba(20,10,60,0.5), 0 ${shadow + 6}px ${shadow * 1.4}px rgba(0,0,0,0.3)`,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 46,
            lineHeight: 1,
            color: "#FFFFFF",
            whiteSpace: "nowrap",
            backgroundImage: "repeating-linear-gradient(-35deg, rgba(255,255,255,0.07) 0 3px, transparent 3px 11px)",
          }}
        >
          <span style={word("TRUE", TOF.green)}>TRUE</span>
          <span style={{ margin: "0 6px" }}>OR</span>
          <span style={word("FALSE", TOF.red)}>FALSE?</span>
          <span style={{ color: SERIES_COLORS.yellow, marginLeft: 10 }}>#{episode}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
