import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { easeInOut, tween } from "../../hielo/theme";
import { AnswerButton } from "./AnswerButton";
import { Answer, TOF } from "./layout";

/** A small tip of the scale after a clue: the absolute angle it leans to (+ = FALSE side down). */
export type Tip = { at: number; deg: number };

export type MeterTiming = {
  /** Small tips after each clue. Keep them small and mixed: the meter must never give the answer away. */
  tips: ReadonlyArray<Tip>;
  /** The reveal: the scale slams fully to the answer. */
  reveal: { at: number; answer: Answer };
  /** Back to the nervous middle wobble (for the loop). Must end before the last frame. */
  settle: { from: number; to: number };
  /** The two buttons pulse, waiting for a tap. */
  pulse?: { from: number; to: number };
  /** The answer's button is away (the reveal burst flies it to the centre). */
  away?: { from: number; to: number };
};

const SLAM = 24;
const TAU = Math.PI * 2;

/**
 * Tilt in degrees (+ = right / FALSE side down). Nervous wobble on integer
 * cycles of the video length, so the last frame flows into frame 0.
 */
export const meterTilt = (f: number, total: number, m: MeterTiming, fps = 30) => {
  const passed = m.tips.filter((t) => f >= t.at).length;
  const before = f < m.reveal.at;
  const settleK = tween(f, m.settle.from, m.settle.to - m.settle.from, easeInOut);
  // wobble amplitude: grows with every clue, calms after the reveal, back to normal for the loop
  let amp = before ? 2.2 + 0.8 * passed : 0.7 + (2.2 - 0.7) * settleK;
  // more jitter in the very last beat before the reveal
  if (before && f > m.reveal.at - 30) amp += 0.8;
  const wob =
    amp * (0.62 * Math.sin((TAU * 23 * f) / total) + 0.38 * Math.sin((TAU * 53 * f) / total + 1.3)) +
    0.35 * amp * Math.sin((TAU * 131 * f) / total);
  // tips: spring from the previous lean to the next
  let lean = 0;
  let prev = 0;
  for (const t of m.tips) {
    if (f < t.at || f >= m.reveal.at) break;
    const s = spring({ frame: f - t.at, fps, config: { damping: 7, stiffness: 150, mass: 0.7 } });
    lean = prev + (t.deg - prev) * s;
    prev = t.deg;
  }
  if (f >= m.reveal.at) {
    const target = m.reveal.answer === "false" ? SLAM : -SLAM;
    const s = spring({ frame: f - m.reveal.at, fps, config: { damping: 6, stiffness: 340, mass: 0.6 } });
    lean = prev + (target - prev) * s;
    lean *= 1 - settleK;
  }
  return lean + wob;
};

/** Where a pan's button hangs (screen px, its centre) for a tilt. */
export const panCenter = (side: Answer, tiltDeg: number, at = TOF.meter) => {
  const t = (tiltDeg * Math.PI) / 180;
  const sx = side === "false" ? 1 : -1;
  return { x: at.x + sx * (at.width / 2) * Math.cos(t), y: at.y + sx * (at.width / 2) * Math.sin(t) + 104 };
};

/**
 * The tension meter: a balance scale with TRUE ✅ on the left and FALSE ❌ on
 * the right, a gauge needle above the pivot. Wobbles nervously all the time,
 * tips a little after each clue, slams fully at the reveal.
 */
export const TensionMeter: React.FC<{ m: MeterTiming }> = ({ m }) => {
  const f = useCurrentFrame();
  const { durationInFrames: total, fps } = useVideoConfig();
  const at = TOF.meter;
  const tilt = meterTilt(f, total, m, fps);
  const t = (tilt * Math.PI) / 180;
  const half = at.width / 2;
  const revealed = f >= m.reveal.at && f < m.settle.to;
  const settleK = tween(f, m.settle.from, m.settle.to - m.settle.from, easeInOut);
  const win = revealed ? 1 - settleK : 0;
  const jitter = (f < m.reveal.at ? 1.2 : 0.3) * Math.sin((TAU * 97 * f) / total);
  const pulseOf = (phase: number) => {
    if (!m.pulse || f < m.pulse.from || f >= m.pulse.to) return 0;
    const k = ((f - m.pulse.from + phase) % 20) / 20;
    return k;
  };
  const ends = { true: panCenter("true", tilt), false: panCenter("false", tilt) };
  const loser: Answer = m.reveal.answer === "false" ? "true" : "false";
  const pan = (side: Answer) => {
    const c = ends[side];
    const ex = at.x + (side === "false" ? 1 : -1) * half * Math.cos(t);
    const ey = at.y + (side === "false" ? 1 : -1) * half * Math.sin(t);
    const sway = 3 * Math.sin((TAU * 29 * f) / total + (side === "false" ? 1 : 0)) - tilt * 0.25;
    const away = m.away && f >= m.away.from && f < m.away.to && side === m.reveal.answer;
    const dim = side === loser ? win : 0;
    const pressed = pulseOf(side === "true" ? 0 : 10);
    return (
      <React.Fragment key={side}>
        <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
          <path d={`M ${ex} ${ey} L ${c.x - 70} ${c.y - 40} M ${ex} ${ey} L ${c.x + 70} ${c.y - 40}`} stroke="#2A2150" strokeWidth={5} strokeLinecap="round" />
        </svg>
        <div
          style={{
            position: "absolute",
            left: c.x,
            top: c.y,
            transform: `translate(-50%, -50%) rotate(${sway}deg) scale(${1 + 0.06 * Math.sin(pressed * Math.PI)})`,
            opacity: away ? 0 : 1 - 0.45 * dim,
            filter: dim > 0 ? `grayscale(${dim})` : undefined,
          }}
        >
          <AnswerButton kind={side} pulse={pressed} win={side === m.reveal.answer ? win : 0} size={0.86} />
        </div>
      </React.Fragment>
    );
  };
  // gauge needle: exaggerates the tilt
  const needle = Math.max(-80, Math.min(80, tilt * 2.6));
  return (
    <div style={{ position: "absolute", inset: 0, transform: `translateX(${jitter}px)`, pointerEvents: "none" }}>
      {/* gauge arc */}
      <svg style={{ position: "absolute", left: at.x - 150, top: at.y - 150 }} width={300} height={160}>
        <defs>
          <linearGradient id="tofGauge" x1="0" x2="1">
            <stop offset="0" stopColor={TOF.green} />
            <stop offset="0.5" stopColor="#FFFFFF" />
            <stop offset="1" stopColor={TOF.red} />
          </linearGradient>
        </defs>
        <path d="M 22 150 A 128 128 0 0 1 278 150" stroke="#000" strokeWidth={30} fill="none" strokeLinecap="round" />
        <path d="M 22 150 A 128 128 0 0 1 278 150" stroke="url(#tofGauge)" strokeWidth={18} fill="none" strokeLinecap="round" />
        {[-60, -30, 0, 30, 60].map((a) => (
          <line
            key={a}
            x1={150 + 100 * Math.sin((a * Math.PI) / 180)}
            y1={150 - 100 * Math.cos((a * Math.PI) / 180)}
            x2={150 + 86 * Math.sin((a * Math.PI) / 180)}
            y2={150 - 86 * Math.cos((a * Math.PI) / 180)}
            stroke="#1B1446"
            strokeWidth={a === 0 ? 6 : 4}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div
        style={{
          position: "absolute",
          left: at.x - 6,
          top: at.y - 118,
          width: 12,
          height: 118,
          borderRadius: 6,
          background: "#1B1446",
          transformOrigin: "50% 100%",
          transform: `rotate(${needle}deg)`,
          boxShadow: "0 0 0 3px #FFFFFF",
        }}
      />
      {/* post and base */}
      <div style={{ position: "absolute", left: at.x - 13, top: at.y, width: 26, height: 196, background: "linear-gradient(90deg, #FFE27A, #F2B01E 60%, #B97900)", border: "5px solid #000", borderRadius: 8 }} />
      <div style={{ position: "absolute", left: at.x - 110, top: at.y + 190, width: 220, height: 30, background: "linear-gradient(180deg, #FFE27A, #E0A010)", border: "6px solid #000", borderRadius: 16, boxShadow: "0 8px 0 rgba(30,10,80,0.35)" }} />
      {/* beam */}
      <div
        style={{
          position: "absolute",
          left: at.x - half - 16,
          top: at.y - 13,
          width: at.width + 32,
          height: 26,
          borderRadius: 13,
          background: "linear-gradient(180deg, #FFFFFF 0%, #E6E2FF 60%, #B9B1F0 100%)",
          border: "6px solid #000",
          transform: `rotate(${tilt}deg)`,
          boxShadow: "0 8px 0 rgba(30,10,80,0.3)",
        }}
      />
      {pan("true")}
      {pan("false")}
      {/* pivot cap */}
      <div
        style={{
          position: "absolute",
          left: at.x - 30,
          top: at.y - 30,
          width: 60,
          height: 60,
          borderRadius: "50%",
          background: "radial-gradient(circle at 35% 30%, #FFF3B0, #F2B01E 60%, #B97900)",
          border: "6px solid #000",
        }}
      />
    </div>
  );
};
