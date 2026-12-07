import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { easeInOut, lerp, pop, tween } from "../hielo/theme";
import { Sparkle } from "../gecko/art";
import { Emoji, PopText } from "../metal/text";
import {
  Arrow,
  BackPerson,
  BigMirror,
  Brain,
  Floor,
  FrontPerson,
  M,
  TOP,
  TopMirror,
  TopPerson,
  Wall,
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

/** Where the two raised hands end up in the front view (screen coords). */
const MY_HAND = { x: 720, y: 1400 };
const REFL_HAND = { x: 800, y: 820 };

/** Front view: big mirror, the reflection inside, the real person from behind. */
const FrontView: React.FC<{
  t: number;
  blink: number;
  raise?: number;
  mouth?: "smile" | "o";
  tilt?: number;
  glow?: number;
  line?: number;
}> = ({
  t,
  blink,
  raise = 0,
  mouth = "smile",
  tilt = 0,
  glow = 0,
  line = 0,
}) => (
  <Full>
    <Wall />
    <BigMirror t={t}>
      <FrontPerson
        x={560}
        y={900}
        s={1}
        blink={blink}
        raise={raise}
        t={t}
        mouth={mouth}
        tilt={tilt}
      />
    </BigMirror>
    <BackPerson x={300} y={1600} s={1} blink={blink} raise={raise} t={t} />
    {glow > 0
      ? [MY_HAND, REFL_HAND].map((h, i) => (
          <circle
            key={i}
            cx={h.x}
            cy={h.y - 40}
            r={(i ? 95 : 130) * (1 + 0.08 * Math.sin(t * 0.4))}
            fill="none"
            stroke={M.yellow}
            strokeWidth={14}
            opacity={glow}
          />
        ))
      : null}
    {line > 0 ? (
      <g>
        <line
          x1={MY_HAND.x}
          y1={MY_HAND.y - 40}
          x2={lerp(MY_HAND.x, REFL_HAND.x, line)}
          y2={lerp(MY_HAND.y - 40, REFL_HAND.y - 40, line)}
          stroke={M.yellow}
          strokeWidth={40}
          strokeLinecap="round"
          opacity={0.35}
        />
        <line
          x1={MY_HAND.x}
          y1={MY_HAND.y - 40}
          x2={lerp(MY_HAND.x, REFL_HAND.x, line)}
          y2={lerp(MY_HAND.y - 40, REFL_HAND.y - 40, line)}
          stroke="#FFFFFF"
          strokeWidth={14}
          strokeDasharray="4 30"
          strokeDashoffset={-t * 4}
          strokeLinecap="round"
        />
      </g>
    ) : null}
  </Full>
);

/* 1. Mirrors don't flip left & right. 0–4.8 s */
export const MythScene: React.FC = () => {
  const f = useCurrentFrame();
  const { wait } = BEATS.myth;
  const shocked = f >= wait && f < wait + 40;
  return (
    <>
      <FrontView
        t={f}
        blink={Math.max(blinkAt(f, 5), blinkAt(f, 48), blinkAt(f, 120))}
        mouth={shocked ? "o" : "smile"}
        tilt={
          f >= wait
            ? Math.sin((f - wait) * 0.25) * 8 * Math.exp(-(f - wait) / 30)
            : 0
        }
      />
      <PopText from={0} to={wait} top={110} size={74}>
        MIRRORS DON&apos;T
        <br />
        <span style={{ fontSize: 62, color: M.yellow }}>
          FLIP LEFT &amp; RIGHT
        </span>
      </PopText>
      <PopText from={wait} top={150} size={110} color={M.yellow} rotate={-3}>
        Wait... what? <Emoji>🤯</Emoji>
      </PopText>
    </>
  );
};

/* 2. Raise your right hand: the reflection's hand is on the SAME side. 4.8–10.1 s */
export const RaiseScene: React.FC = () => {
  const f = useCurrentFrame();
  const { right, reflection, same, sameSide } = BEATS.raise;
  const raise = tween(f, right - 4, 12);
  return (
    <>
      <FrontView
        t={f}
        blink={Math.max(blinkAt(f, 30), blinkAt(f, 120))}
        raise={raise}
        mouth={f >= sameSide && f < sameSide + 20 ? "o" : "smile"}
        glow={tween(f, reflection, 8)}
        line={tween(f, same, 14)}
      />
      <PopText
        from={sameSide}
        top={150}
        size={140}
        color={M.yellow}
        rotate={-3}
      >
        SAME SIDE!
      </PopText>
    </>
  );
};

/** Top-down view shared by scenes 3–6. */
const TopView: React.FC<{
  t: number;
  glow?: number;
  raised?: boolean;
  zoom?: number;
  children?: React.ReactNode;
}> = ({ t, glow = 0, raised = false, zoom = 1.15, children }) => (
  <Full>
    <g transform={`translate(540 1110) scale(${zoom}) translate(-540 -1010)`}>
      <Floor />
      <TopPerson
        x={TOP.cx}
        y={TOP.refl}
        rot={180}
        tint
        raised={raised ? "left" : undefined}
        pulse={Math.sin(t * 0.3)}
      />
      <TopMirror t={t} glow={glow} />
      <TopPerson
        x={TOP.cx}
        y={TOP.person}
        rot={0}
        raised={raised ? "right" : undefined}
        pulse={Math.sin(t * 0.3)}
      />
      {children}
    </g>
  </Full>
);

/* 3. So what does a mirror actually flip? Camera swings to top-down. 10.1–12.6 s */
export const WhatScene: React.FC = () => {
  const f = useCurrentFrame();
  const { mirror, flip } = BEATS.what;
  const out = tween(f, 0, 12, easeInOut);
  const inn = tween(f, 6, 14);
  const q = pop(f, flip, 8);
  return (
    <>
      <AbsoluteFill style={{ backgroundColor: M.floor }} />
      <AbsoluteFill
        style={{
          transform: `perspective(1400px) rotateX(${lerp(-75, 0, inn)}deg) scale(${lerp(0.7, 1, inn)})`,
          opacity: inn > 0 ? 1 : 0,
        }}
      >
        <TopView
          t={f}
          glow={tween(f, mirror, 6) * (1 - tween(f, mirror + 20, 10))}
        />
      </AbsoluteFill>
      {out < 1 ? (
        <AbsoluteFill
          style={{
            transform: `perspective(1400px) rotateX(${out * 80}deg) scale(${1 - out * 0.2})`,
            transformOrigin: "50% 100%",
            opacity: 1 - out,
          }}
        >
          <FrontView t={f + 300} blink={0} />
        </AbsoluteFill>
      ) : null}
      {q > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: 720,
            top: 1120,
            fontFamily: "Montserrat",
            fontWeight: 900,
            fontSize: 360,
            color: M.yellow,
            WebkitTextStroke: "26px #000",
            paintOrder: "stroke fill",
            transform: `scale(${q}) rotate(${12 + Math.sin(f * 0.3) * 6}deg)`,
          }}
        >
          ?
        </div>
      ) : null}
      <PopText from={4} top={150} size={110}>
        So what <span style={{ color: M.yellow }}>flips?</span>
      </PopText>
    </>
  );
};

/* 4. Front and back! The noses point at each other. 12.6–18.5 s */
export const FrontScene: React.FC = () => {
  const f = useCurrentFrame();
  const { nose, reflNose } = BEATS.front;
  const a1 = tween(f, nose, 10);
  const a2 = tween(f, reflNose, 10);
  const flash = f >= reflNose + 10 ? Math.sin((f - reflNose) * 0.5) : 0;
  const zoom = 1.15 + 0.1 * tween(f, 0, 170);
  return (
    <>
      <TopView t={f + 80} zoom={zoom}>
        {a1 > 0 ? (
          <g opacity={flash > 0.3 || flash === 0 ? 1 : 0.35}>
            <Arrow
              x1={540}
              y1={TOP.person - 100}
              x2={540}
              y2={lerp(TOP.person - 100, TOP.mirrorY + 40, a1)}
              color={M.yellow}
            />
          </g>
        ) : null}
        {a2 > 0 ? (
          <g opacity={flash < -0.3 || flash === 0 ? 1 : 0.35}>
            <Arrow
              x1={540}
              y1={TOP.refl + 100}
              x2={540}
              y2={lerp(TOP.refl + 100, TOP.mirrorY - 40, a2)}
              color={M.cyan}
            />
          </g>
        ) : null}
      </TopView>
      <PopText from={0} top={150} size={90} color={M.yellow} rotate={-2}>
        FRONT ↔ BACK!
      </PopText>
    </>
  );
};

/** Ghost path around the right end of the mirror: [x, y, facing]. */
const ghostAt = (p: number) => {
  const R = 965;
  const segs = [
    { from: [TOP.cx, TOP.person], to: [R, TOP.person], len: R - TOP.cx },
    { from: [R, TOP.person], to: [R, TOP.refl], len: TOP.person - TOP.refl },
    { from: [R, TOP.refl], to: [TOP.cx, TOP.refl], len: R - TOP.cx },
  ];
  const total = segs.reduce((a, s) => a + s.len, 0);
  let d = p * total;
  let i = 0;
  while (i < segs.length - 1 && d > segs[i].len) {
    d -= segs[i].len;
    i++;
  }
  const s = segs[i];
  const k = Math.min(1, d / s.len);
  const x = lerp(s.from[0], s.to[0], k);
  const y = lerp(s.from[1], s.to[1], k);
  // facing: walking right = 90, up = 0, left = -90 (smoothly blended)
  const rot =
    p < 0.08
      ? lerp(0, 90, p / 0.08)
      : p < 0.3
        ? 90
        : p < 0.4
          ? lerp(90, 0, (p - 0.3) / 0.1)
          : p < 0.66
            ? 0
            : p < 0.76
              ? lerp(0, -90, (p - 0.66) / 0.1)
              : -90;
  return { x, y, rot };
};

/* 5. We imagine walking around and turning into our reflection. 18.5–23.7 s */
export const ImagineScene: React.FC = () => {
  const f = useCurrentFrame();
  const { imagine, walking, turning } = BEATS.imagine;
  const appear = tween(f, imagine - 4, 8);
  const p = tween(f, walking, turning - walking, easeInOut);
  const g = ghostAt(p);
  const spin = tween(f, turning, 14, easeInOut);
  const rot = g.rot - 90 * spin;
  const wrong = pop(f, turning + 14, 9);
  const tagR = pop(f, 6, 9);
  return (
    <>
      <TopView t={f + 260} raised>
        {appear > 0 ? (
          <TopPerson
            x={g.x}
            y={g.y}
            rot={rot}
            raised="right"
            ghost
            opacity={0.85 * appear}
          />
        ) : null}
        {/* "R" tag on the real right hand */}
        <g
          transform={`translate(${TOP.cx + 150} ${TOP.person + 110}) scale(${tagR})`}
        >
          <circle r={44} fill="#FFFFFF" stroke="#111" strokeWidth={8} />
          <text
            y={18}
            textAnchor="middle"
            fontFamily="Montserrat"
            fontWeight={900}
            fontSize={52}
            fill="#111"
          >
            R
          </text>
        </g>
        {wrong > 0.01 ? (
          <g>
            <g
              transform={`translate(${TOP.cx - 270} ${TOP.refl - 70}) scale(${wrong})`}
            >
              <circle r={70} fill="#FF3B3B" stroke="#111" strokeWidth={8} />
              <path
                d="M -28 -28 L 28 28 M 28 -28 L -28 28"
                stroke="#FFFFFF"
                strokeWidth={16}
                strokeLinecap="round"
              />
            </g>
            <g
              transform={`translate(${TOP.cx + 270} ${TOP.refl - 70}) scale(${wrong})`}
            >
              <circle r={70} fill="#2ECC71" stroke="#111" strokeWidth={8} />
              <path
                d="M -30 2 L -8 26 L 32 -24"
                stroke="#FFFFFF"
                strokeWidth={16}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        ) : null}
      </TopView>
      <PopText from={imagine} top={150} size={78}>
        We imagine <span style={{ color: M.yellow }}>turning around</span>{" "}
        <Emoji>🔄</Emoji>
      </PopText>
    </>
  );
};

/* 6. The mirror never did that. Your brain did. 23.7 s – end */
export const BrainScene: React.FC = () => {
  const f = useCurrentFrame();
  const { brain, did } = BEATS.brain;
  const ghost = 1 - tween(f, 0, 16);
  const b = pop(f, brain, 9);
  return (
    <>
      <TopView
        t={f + 420}
        raised
        glow={tween(f, 20, 8) * (1 - tween(f, brain, 8))}
      >
        {ghost > 0.01 ? (
          <TopPerson
            x={TOP.cx}
            y={TOP.refl}
            rot={-180}
            raised="right"
            ghost
            opacity={0.85 * ghost}
          />
        ) : null}
      </TopView>
      {b > 0.01 ? (
        <>
          <AbsoluteFill
            style={{
              backgroundColor: "#FFFFFF",
              opacity: 0.55 * Math.min(1, b),
            }}
          />
          <Full>
            <Brain
              x={540}
              y={1060}
              s={b * 1.0}
              wink={f >= did ? Math.min(1, tween(f, did, 4) * 1.2) : 0}
            />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              const d = 420 + Math.sin(f * 0.2 + i) * 20;
              const tw = 0.6 + 0.4 * Math.sin(f * 0.5 + i * 2);
              return (
                <Sparkle
                  key={i}
                  x={540 + Math.cos(a) * d}
                  y={1060 + Math.sin(a) * d * 0.75}
                  s={
                    0.8 *
                    pop(f, brain + 4 + i * 2, 9) *
                    tw *
                    (0.8 + random(`bs${i}`) * 0.4)
                  }
                  fill={i % 2 ? "#FFFFFF" : M.yellow}
                />
              );
            })}
          </Full>
        </>
      ) : null}
      <PopText from={brain} top={150} size={80}>
        Your <span style={{ color: M.pink }}>BRAIN</span> did it{" "}
        <Emoji>🧠✨</Emoji>
      </PopText>
      <PopText from={brain + 12} top={1400} size={84} color={M.yellow}>
        Follow for more
      </PopText>
    </>
  );
};
