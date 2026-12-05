import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Accent, floatingCubeY, Headline, Vessel } from "../parts";
import { COLORS, FONT, pop, tween } from "../theme";

const DROP_AT = 4;
const IMPACT = DROP_AT + 14;

/** 1. Hook: an ice cube drops into water and refuses to sink. */
export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const cubeY = floatingCubeY(frame, DROP_AT);
  const waveAmp = frame < IMPACT ? 3 : 3 + 16 * Math.exp(-(frame - IMPACT) / 12);
  const zoom = 1 + tween(frame, 50, 40) * 0.12;
  const ring = pop(frame, 58, 14);

  return (
    <AbsoluteFill>
      <Headline from={24} size={88}>
        This should <Accent color={COLORS.orange}>NOT</Accent> happen
      </Headline>
      <AbsoluteFill
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: "540px 700px",
        }}
      >
        <Vessel
          id="hook"
          width={480}
          liquid={COLORS.water}
          solid="ice"
          solidY={cubeY}
          waveAmp={waveAmp}
          splashFrame={IMPACT}
          style={{ position: "absolute", left: 300, top: 150 }}
        />
        {/* "Floating?!" callout ring around the cube */}
        <svg
          width={1080}
          height={1920}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          <circle
            cx={540}
            cy={820}
            r={135}
            fill="none"
            stroke={COLORS.gold}
            strokeWidth={8}
            strokeDasharray="22 16"
            opacity={Math.min(ring, 1)}
            transform={`rotate(${frame * 1.5} 540 820)`}
            style={{ transformBox: "view-box" }}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            left: 690,
            top: 600,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 110,
            color: COLORS.gold,
            transform: `scale(${Math.min(ring, 1.2)}) rotate(12deg)`,
            opacity: Math.min(ring, 1),
          }}
        >
          ?!
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
