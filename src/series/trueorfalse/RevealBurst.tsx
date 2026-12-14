import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { easeInOut, tween } from "../../hielo/theme";
import { AnswerButton } from "./AnswerButton";
import { Answer, TOF } from "./layout";
import { MeterTiming, meterTilt, panCenter } from "./TensionMeter";

/**
 * The reveal: a white flash, a sunburst, and the answer's button flying from
 * its pan to the centre of the screen, big; it flies back at `until`.
 * Give the TensionMeter `away: { from: at, to: until + 12 }`.
 */
export const RevealBurst: React.FC<{ m: MeterTiming; until: number; center?: { x: number; y: number } }> = ({
  m,
  until,
  center = TOF.center,
}) => {
  const f = useCurrentFrame();
  const { durationInFrames: total, fps } = useVideoConfig();
  const at = m.reveal.at;
  const answer: Answer = m.reveal.answer;
  if (f < at || f >= until + 12) return null;
  const k = f - at;
  const color = answer === "false" ? TOF.red : TOF.green;
  const flash = Math.exp(-k / 5);
  // out to the centre, then back to the pan
  const go = spring({ frame: k, fps, config: { damping: 9, stiffness: 200, mass: 0.7 } });
  const back = tween(f, until, 12, easeInOut);
  const pan = panCenter(answer, meterTilt(f, total, m, fps));
  const p = go * (1 - back);
  const x = pan.x + (center.x - pan.x) * p;
  const y = pan.y + (center.y - pan.y) * p;
  const size = 0.86 + (2.2 - 0.86) * p + 0.08 * Math.sin(k * 0.35) * Math.exp(-k / 20) * (1 - back);
  const rays = Math.min(1, k / 6) * (1 - back);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* sunburst */}
      <div
        style={{
          position: "absolute",
          left: center.x - 700,
          top: center.y - 700,
          width: 1400,
          height: 1400,
          borderRadius: "50%",
          background: `repeating-conic-gradient(from ${k * 1.5}deg, ${color}55 0deg 9deg, #FFFFFF00 9deg 20deg)`,
          maskImage: "radial-gradient(circle, #000 18%, transparent 68%)",
          WebkitMaskImage: "radial-gradient(circle, #000 18%, transparent 68%)",
          opacity: rays,
          transform: `scale(${0.4 + 0.6 * Math.min(1, k / 8)})`,
        }}
      />
      {/* burst of marks */}
      {k < 26 &&
        Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2 + 0.2;
          const d = 120 + 520 * (1 - (1 - k / 26) ** 2);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: center.x + Math.cos(a) * d - 30,
                top: center.y + Math.sin(a) * d - 30,
                fontSize: i % 2 ? 60 : 46,
                lineHeight: 1,
                opacity: 1 - k / 26,
                transform: `rotate(${i * 30 + k * 8}deg)`,
              }}
            >
              {i % 2 ? (answer === "false" ? "❌" : "✅") : "✨"}
            </div>
          );
        })}
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${-4 * p}deg)` }}>
        <AnswerButton kind={answer} win={p} size={size} />
      </div>
      {/* white flash (bright, never dark) */}
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: 0.92 * flash }} />
    </AbsoluteFill>
  );
};
