import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT, pop } from "../hielo/theme";
import type { Token } from "../hielo/transcript";

/**
 * The monkey narrator: a small round portrait in the lower-left corner that
 * bounces while words are being spoken and jolts in surprise at `surpriseAt`
 * (one frame or several).
 */
export const Narrator: React.FC<{
  tokens: Token[];
  surpriseAt: number | number[];
  quietAfter: number;
}> = ({ tokens, surpriseAt, quietAfter }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;

  const speaking =
    frame < quietAfter &&
    tokens.some((t) => /\w/.test(t.text) && ms >= t.startMs - 40 && ms <= t.endMs + 40);
  const bounce = speaking ? Math.abs(Math.sin(frame * 0.6)) * 12 : 0;
  const tilt = speaking ? Math.sin(frame * 0.3) * 3 : 0;

  const moments = Array.isArray(surpriseAt) ? surpriseAt : [surpriseAt];
  const latest = Math.max(-Infinity, ...moments.filter((m) => m <= frame));
  const s = frame - latest;
  const surprised = s >= 0 && s < 30;
  const decay = surprised ? Math.exp(-s / 9) : 0;
  const shake = surprised ? Math.sin(s * 2.4) * 14 * decay : 0;
  const jump = surprised ? 1 + 0.22 * decay : 1;
  const bang = surprised ? pop(frame, latest, 10) : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 48,
        top: 1450,
        width: 200,
        height: 200,
        transform: `translateY(${-bounce - decay * 30}px) translateX(${shake}px) rotate(${tilt + shake}deg) scale(${jump})`,
        transformOrigin: "50% 100%",
      }}
    >
      <div
        style={{
          width: 200,
          height: 200,
          borderRadius: "50%",
          overflow: "hidden",
          border: `8px solid ${COLORS.gold}`,
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          backgroundColor: COLORS.orange,
        }}
      >
        <Img
          src={staticFile("mono.png")}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "55% 20%", transform: "scale(1.45)", transformOrigin: "55% 32%" }}
        />
      </div>
      {surprised ? (
        <div
          style={{
            position: "absolute",
            right: -38,
            top: -46,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 90,
            color: COLORS.gold,
            transform: `scale(${bang}) rotate(14deg)`,
            opacity: Math.min(bang, 1) * (1 - Math.max(0, s - 20) / 10),
            textShadow: "0 4px 0 rgba(5,12,25,0.6)",
          }}
        >
          !
        </div>
      ) : null}
    </div>
  );
};
