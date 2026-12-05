import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Accent, floatingCubeY, Headline, Vessel } from "../parts";
import { BEATS } from "../timings";
import { COLORS, easeInOut, FONT, pop, tween } from "../theme";

const { follow } = BEATS.outro;

/** 5. Back to the floating cube, then the channel name and call to action. */
export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const settle = tween(frame, follow - 4, 18, easeInOut);
  const logo = pop(frame, follow + 2, 12);
  const cta = pop(frame, follow + 12, 11);
  const pulse = 1 + Math.sin(frame / 5) * 0.035;
  const look = 1 + tween(frame, 20, 40, easeInOut) * 0.08;

  return (
    <AbsoluteFill>
      <Headline from={4} to={follow} size={76}>
        Never as <Accent>normal</Accent> as it looks
      </Headline>

      <AbsoluteFill
        style={{
          transform: `translateY(${-settle * 270}px) scale(${look * (1 - settle * 0.42)})`,
          transformOrigin: "540px 850px",
        }}
      >
        <Vessel
          id="outro"
          width={480}
          liquid={COLORS.water}
          solid="ice"
          solidY={floatingCubeY(frame, -200)}
          solidRotation={Math.sin(frame / 20) * 3}
          waveAmp={4}
          style={{ position: "absolute", left: 300, top: 150 }}
        />
      </AbsoluteFill>

      {frame >= follow ? (
        <div
          style={{
            position: "absolute",
            top: 860,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 118,
            letterSpacing: -3,
            color: COLORS.white,
            opacity: Math.min(logo, 1),
            transform: `scale(${logo})`,
          }}
        >
          Daily <Accent>Physics</Accent>
          <div
            style={{
              margin: "8px auto 0",
              height: 12,
              width: 420 * Math.min(logo, 1),
              borderRadius: 6,
              backgroundColor: COLORS.blue,
            }}
          />
        </div>
      ) : null}

      {frame >= follow + 12 ? (
        <div
          style={{
            position: "absolute",
            top: 1060,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            opacity: Math.min(cta, 1),
            transform: `scale(${cta * pulse})`,
          }}
        >
          <div
            style={{
              backgroundColor: COLORS.orange,
              color: COLORS.bg,
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 54,
              padding: "16px 44px",
              borderRadius: 60,
            }}
          >
            Follow for more
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
