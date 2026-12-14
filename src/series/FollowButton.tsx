import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT, easeInOut, tween } from "../hielo/theme";

export type FollowTiming = { in: number; pulse: number; tap: number; out: number; gone: number };

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };
const outlined = (px: number, color = "#FFFFFF"): React.CSSProperties => ({
  color,
  WebkitTextStroke: `${px}px #000`,
  paintOrder: "stroke fill",
});

/** TikTok-style "Follow +" pill at ~70 %: slides in, pulses twice, gets tapped, slides out. */
/** `label` replaces the default "Science Lies #n coming 👀" line. */
export const FollowButton: React.FC<{ at: FollowTiming; next: number; label?: string; top?: number }> = ({ at: FOLLOW, next, label, top = 1000 }) => {
  const f = useCurrentFrame();
  if (f < FOLLOW.in || f >= FOLLOW.gone) return null;
  const slideIn = tween(f, FOLLOW.in, 9);
  const slideOut = tween(f, FOLLOW.out, 10, easeInOut);
  const x = -520 + 590 * slideIn - 600 * slideOut;
  let pulse = 1;
  const pk = f - FOLLOW.pulse;
  if (pk >= 0 && pk < 24) pulse = 1 + 0.13 * Math.abs(Math.sin((pk / 12) * Math.PI));
  const tk = f - FOLLOW.tap;
  const press = tk >= -4 && tk < 4 ? 1 - 0.1 * Math.sin(((tk + 4) / 8) * Math.PI) : 1;
  const tapped = tk >= 0;
  const finger = tk >= -10 && tk < 12;
  const fk = Math.min(1, (tk + 10) / 10);
  return (
    <div style={{ position: "absolute", left: x, top }}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "20px 44px",
          borderRadius: 70,
          background: tapped ? "#FFFFFF" : "#FE2C55",
          border: "6px solid #000",
          boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
          ...bold,
          fontSize: 66,
          color: tapped ? "#161823" : "#FFFFFF",
          transform: `scale(${pulse * press})`,
          transformOrigin: "30% 50%",
          whiteSpace: "nowrap",
        }}
      >
        {tapped ? "✅ Following" : "Follow +"}
      </div>
      {finger && (
        <div
          style={{
            position: "absolute",
            left: 200 + 120 * (1 - fk),
            top: 40 + 90 * (1 - fk),
            fontSize: 110,
            lineHeight: 1,
            opacity: tk > 6 ? 1 - (tk - 6) / 6 : 1,
            transform: `scale(${tk >= -2 && tk < 3 ? 0.88 : 1}) rotate(-15deg)`,
          }}
        >
          👆
        </div>
      )}
      {tk >= 0 && tk < 10 && (
        <div
          style={{
            position: "absolute",
            left: 200 - 40 * (tk / 10) * 3,
            top: 60 - 40 * (tk / 10) * 3,
            width: 80 + 240 * (tk / 10),
            height: 80 + 240 * (tk / 10),
            borderRadius: "50%",
            border: `${8 * (1 - tk / 10)}px solid #FFFFFF`,
            opacity: 1 - tk / 10,
          }}
        />
      )}
      <div style={{ marginTop: 26, marginLeft: 8, ...bold, fontSize: 48, ...outlined(9), whiteSpace: "nowrap" }}>
        {label ?? `Science Lies #${next} coming`} <span style={{ WebkitTextStroke: 0 }}>👀</span>
      </div>
    </div>
  );
};

