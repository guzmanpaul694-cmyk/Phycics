import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { lerp, pop, tween } from "../hielo/theme";
import { Heart, Sparkle } from "../gecko/art";
import { Emoji, PopText } from "../metal/text";
import { Arrow } from "../mirror/art";
import {
  Badge,
  Bathroom,
  Curtain,
  Face,
  HeatWave,
  K,
  Rod,
  ShowerPerson,
  Supercomputer,
  Tornado,
  Water,
} from "./art";
import { BEATS } from "./timings";

const Full: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    {children}
  </svg>
);

const blinkAt = (f: number, at: number, len = 7) => {
  const t = (f - at) / len;
  return t < 0 || t > 1 ? 0 : 1 - Math.abs(t * 2 - 1);
};

const PERSON = { x: 290, y: 860, s: 1 };

/** The shower shot: wall, water, person, curtain (billow b), extra layers on top. */
const Shower: React.FC<{
  t: number;
  b: number;
  face?: Face;
  arms?: "rest" | "up";
  blink?: number;
  zoom?: number;
  behind?: React.ReactNode;
  children?: React.ReactNode;
}> = ({
  t,
  b,
  face = "smile",
  arms = "rest",
  blink = 0,
  zoom = 1,
  behind,
  children,
}) => (
  <Full>
    <g transform={`translate(540 1000) scale(${zoom}) translate(-540 -1000)`}>
      <Bathroom />
      <ShowerPerson {...PERSON} face={face} arms={arms} blink={blink} t={t} />
      <Water t={t} />
      <Curtain b={b} t={t} />
      <Rod />
      {behind}
      {children}
    </g>
  </Full>
);

/* 1. Your shower curtain is attacking you! 0–3.5 s */
export const AttackScene: React.FC = () => {
  const f = useCurrentFrame();
  const { attacking, reason } = BEATS.attack;
  const lunge = pop(f, attacking, 7);
  const b =
    0.85 +
    0.25 * lunge * Math.exp(-Math.max(0, f - attacking) / 40) +
    0.12 * Math.sin(f * 0.25);
  return (
    <>
      <Shower t={f} b={b} face="o" arms="up" />
      <PopText from={0} to={reason} top={110} size={62}>
        YOUR CURTAIN IS
        <br />
        <span style={{ fontSize: 74, color: K.yellow }}>ATTACKING YOU!</span>
      </PopText>
      <PopText from={reason} top={150} size={130} color={K.yellow} rotate={-3}>
        WHY?! <Emoji>🤔</Emoji>
      </PopText>
    </>
  );
};

/* 2. Hot water heats the air, and it starts spinning like a tiny tornado. 3.5–8.3 s */
export const HeatScene: React.FC = () => {
  const f = useCurrentFrame();
  const { heats, spinning, tornado } = BEATS.heat;
  const settle = tween(f, 0, 14);
  const twist = pop(f, spinning, 12);
  return (
    <>
      <Shower
        t={f + 120}
        b={lerp(0.85, 0.12, settle)}
        blink={blinkAt(f, 30)}
        face={f >= tornado ? "o" : "smile"}
        behind={
          <>
            {[250, 430, 560].map((x, i) => {
              const g = tween(f, heats + i * 5, 18);
              return g > 0 ? (
                <HeatWave key={x} x={x} y={1420} h={520 * g} t={f + i * 7} />
              ) : null;
            })}
            {twist > 0.01 ? (
              <Tornado x={560} y={930} s={0.8 * twist} t={f} opacity={0.9} />
            ) : null}
          </>
        }
      />
      <PopText from={heats} to={tornado} top={150} size={110} color={K.hot}>
        HOT AIR <Emoji>🔥</Emoji>
      </PopText>
      <PopText from={tornado} top={150} size={104} color={K.yellow} rotate={-3}>
        TINY TORNADO <Emoji>🌪️</Emoji>
      </PopText>
    </>
  );
};

/* 3. Low pressure inside, the air outside pushes the curtain in. 8.3–15 s */
export const PushScene: React.FC = () => {
  const f = useCurrentFrame();
  const { low, outside, pushes, legs } = BEATS.push;
  const push = tween(f, pushes, 14);
  const slap = pop(f, legs, 7);
  const b =
    0.12 + 0.88 * push + 0.15 * slap * Math.exp(-Math.max(0, f - legs) / 30);
  const arrows = tween(f, outside, 10);
  const hit = f >= legs;
  return (
    <>
      <Shower
        t={f + 260}
        b={b}
        face={hit ? "o" : "smile"}
        arms={hit ? "up" : "rest"}
        blink={blinkAt(f, 20)}
        zoom={1 + 0.05 * tween(f, 0, 60)}
        behind={<Tornado x={560} y={930} s={0.8} t={f + 140} opacity={0.9} />}
      >
        {f >= low ? (
          <Badge x={560} y={930} s={pop(f, low, 9)} text="LOW" fill="#3D8BFF" />
        ) : null}
        {arrows > 0
          ? [1000, 1180, 1360].map((y, i) => {
              const nudge = Math.sin(f * 0.4 + i) * 10;
              const tip = lerp(1120, 860 - 220 * push, arrows) + nudge;
              return (
                <Arrow
                  key={y}
                  x1={1130}
                  y1={y}
                  x2={tip}
                  y2={y}
                  color={K.cyan}
                  w={30}
                />
              );
            })
          : null}
        {arrows > 0 ? (
          <Badge
            x={900}
            y={1440}
            s={pop(f, outside, 9) * 0.8}
            text="HIGH"
            fill="#FF4D6D"
          />
        ) : null}
      </Shower>
      <PopText from={low} to={pushes} top={150} size={100} color="#5CE1FF">
        LOW PRESSURE
      </PopText>
      <PopText from={pushes} top={150} size={130} color={K.yellow} rotate={-3}>
        PUSHED IN!
      </PopText>
    </>
  );
};

/* 4. Scientists simulated this on a supercomputer. 15–18.2 s */
export const ScienceScene: React.FC = () => {
  const f = useCurrentFrame();
  const { simulated } = BEATS.science;
  const sim = tween(f, 4, 20);
  const z = 1 + 0.18 * tween(f, simulated, 14);
  return (
    <>
      <AbsoluteFill style={{ backgroundColor: "#E6DCFF" }} />
      <Full>
        {Array.from({ length: 10 }, (_, i) => (
          <line
            key={i}
            x1={i * 120}
            x2={i * 120}
            y1={0}
            y2={1920}
            stroke="#FFFFFF"
            strokeWidth={6}
          />
        ))}
        <g transform={`translate(540 1060) scale(${z}) translate(-540 -1060)`}>
          <Supercomputer t={f} sim={sim} />
        </g>
        {f >= simulated
          ? [0, 1, 2, 3].map((i) => (
              <Sparkle
                key={i}
                x={300 + i * 160}
                y={800 + (i % 2) * 520}
                s={0.7 * pop(f, simulated + i * 3, 9)}
                fill={i % 2 ? "#FFFFFF" : K.yellow}
              />
            ))
          : null}
      </Full>
      <PopText from={0} top={150} size={92}>
        SUPER<span style={{ color: K.cyan }}>COMPUTER</span> <Emoji>💻</Emoji>
      </PopText>
    </>
  );
};

/* 5. Physics wants to hug you. 18.2–21 s */
export const HugScene: React.FC = () => {
  const f = useCurrentFrame();
  const { hug } = BEATS.hug;
  const wrap = tween(f, 0, 16);
  return (
    <>
      <Shower
        t={f + 400}
        b={lerp(1, 1.55, wrap) + 0.05 * Math.sin(f * 0.3)}
        face="laugh"
        arms="up"
      >
        {f >= hug
          ? Array.from({ length: 7 }, (_, i) => {
              const age = f - hug - i * 3;
              if (age < 0) return null;
              const life = (age % 45) / 45;
              return (
                <Heart
                  key={i}
                  x={260 + i * 80 + Math.sin(age * 0.2 + i) * 25}
                  y={1150 - life * 420}
                  s={1.1 * pop(f, hug + i * 3, 9) * (1 - life * 0.5)}
                />
              );
            })
          : null}
      </Shower>
      <PopText from={hug} top={150} size={96}>
        Physics wants a <span style={{ color: K.pink }}>HUG</span>{" "}
        <Emoji>🤗</Emoji>
      </PopText>
    </>
  );
};

/* 6. Has this happened to you? Comment YES or NO. 21 s – end */
export const CommentScene: React.FC = () => {
  const f = useCurrentFrame();
  const { comment, yes, no, read } = BEATS.comment;
  const dim = tween(f, 0, 10);
  const bubble = pop(f, comment, 9);
  const button = (at: number, x: number, label: string, fill: string) => {
    const p = pop(f, at, 8);
    if (p < 0.01) return null;
    const pulse = 1 + 0.05 * Math.sin((f - at) * 0.35);
    return (
      <div
        style={{
          position: "absolute",
          left: x,
          top: 980,
          width: 380,
          height: 200,
          borderRadius: 100,
          background: fill,
          border: "12px solid #111",
          boxShadow: "0 14px 0 rgba(0,0,0,0.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Montserrat",
          fontWeight: 900,
          fontSize: 120,
          color: "#FFFFFF",
          WebkitTextStroke: "14px #111",
          paintOrder: "stroke fill",
          transform: `scale(${p * pulse}) rotate(${label === "YES" ? -4 : 4}deg)`,
        }}
      >
        {label}
      </div>
    );
  };
  return (
    <>
      <Shower
        t={f + 500}
        b={1.5 + 0.05 * Math.sin(f * 0.3)}
        face="laugh"
        arms="up"
      />
      <AbsoluteFill
        style={{ backgroundColor: "#FFFFFF", opacity: 0.6 * dim }}
      />
      {bubble > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: 390,
            top: 500,
            fontSize: 300,
            transform: `scale(${bubble}) rotate(${Math.sin(f * 0.2) * 6}deg)`,
          }}
        >
          💬
        </div>
      ) : null}
      {button(yes, 90, "YES", "#2ECC71")}
      {button(no, 610, "NO", "#FF4D4D")}
      {f >= read ? (
        <div
          style={{
            position: "absolute",
            left: 470,
            top: 1210 + Math.abs(Math.sin(f * 0.3)) * 30,
            fontSize: 150,
            transform: `scale(${pop(f, read, 9)})`,
          }}
        >
          👇
        </div>
      ) : null}
      <PopText from={0} top={150} size={96}>
        Happened to <span style={{ color: K.yellow }}>YOU?</span>{" "}
        <Emoji>🤔</Emoji>
      </PopText>
      <PopText from={read} top={1400} size={80} color={K.yellow}>
        I read every one <Emoji>💬</Emoji>
      </PopText>
    </>
  );
};
