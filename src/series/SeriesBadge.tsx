import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "../hielo/theme";
import { BADGE, SERIES_COLORS } from "./layout";

/**
 * "SCIENCE LIES #n" stamp, top-left, visible on frame 0.
 * It slams down over the first frames and, for the loop, lifts off again in
 * the last `liftFrames` so the last frame flows into frame 0.
 * With `stampAt` the badge is absent on frame 0, slams down at that frame
 * instead, and fades away while it lifts off at the end (loop-safe).
 */
export const SeriesBadge: React.FC<{ episode: number; liftFrames?: number; stampAt?: number }> = ({
  episode,
  liftFrames = 8,
  stampAt,
}) => {
  const absFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (stampAt !== undefined && absFrame < stampAt) return null;
  const frame = absFrame - (stampAt ?? 0);
  const fadeOut = stampAt !== undefined;
  // Stamp: 1.35 on frame 0, slams to 1 by frame 6 with a small squash.
  const slam =
    frame < 6
      ? 1.35 - 0.35 * (frame / 6) ** 2
      : 1 - 0.05 * Math.sin(((frame - 6) / 6) * Math.PI) * Math.exp(-(frame - 6) / 6);
  const toEnd = durationInFrames - absFrame; // 1 on the last frame
  const lift = toEnd <= liftFrames ? ((liftFrames - toEnd + 1) / (liftFrames + 1)) ** 2 : 0;
  const scale = toEnd <= liftFrames ? 1 + 0.33 * lift : slam;
  const shadow = 6 + 14 * Math.max(scale - 1, 0) * 3;
  // Ink flash right after the slam: a red ring that spreads out.
  const ringT = frame < 14 ? frame / 14 : -1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: BADGE.top,
          left: BADGE.left,
          transform: `rotate(-6deg) scale(${scale})`,
          transformOrigin: "30% 50%",
          opacity: fadeOut && toEnd <= liftFrames ? (toEnd - 1) / liftFrames : 1,
        }}
      >
        {ringT >= 0 && (
          <div
            style={{
              position: "absolute",
              inset: -10 - 40 * ringT,
              border: `${10 * (1 - ringT)}px solid ${SERIES_COLORS.badgeRed}`,
              borderRadius: 26,
              opacity: 0.8 * (1 - ringT),
            }}
          />
        )}
        <div
          style={{
            padding: "14px 26px 12px",
            background: SERIES_COLORS.badgeRed,
            border: "7px solid #FFFFFF",
            outline: `5px solid ${SERIES_COLORS.badgeRed}`,
            borderRadius: 18,
            boxShadow: `0 ${shadow}px 0 rgba(90,0,10,0.55), 0 ${shadow + 6}px ${shadow * 1.4}px rgba(0,0,0,0.35)`,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 50,
            lineHeight: 1,
            letterSpacing: 1,
            color: "#FFFFFF",
            whiteSpace: "nowrap",
            textShadow: "0 4px 0 rgba(110,0,10,0.6)",
            // Rubber-stamp grain: faint diagonal scratches.
            backgroundImage:
              "repeating-linear-gradient(-35deg, rgba(255,255,255,0.10) 0 3px, transparent 3px 11px)",
          }}
        >
          SCIENCE LIES <span style={{ color: SERIES_COLORS.yellow }}>#{episode}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
