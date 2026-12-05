import React from "react";
import { random, useCurrentFrame } from "remotion";
import { lerp, pop, tween } from "../hielo/theme";
import { Emoji, PopText } from "../metal/text";
import {
  Atom,
  Ceiling,
  FryingPan,
  G,
  Gecko,
  GeckoProps,
  GlueBottle,
  Heart,
  Magnifier,
  RedX,
  Sparkle,
  Sunny,
} from "./art";
import { BEATS } from "./timings";

const Full: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    {children}
  </svg>
);

/** 0 -> 1 -> 0 over `len` frames starting at `at` (blinks, winks). */
const blinkAt = (f: number, at: number, len = 7) => {
  const t = (f - at) / len;
  return t < 0 || t > 1 ? 0 : 1 - Math.abs(t * 2 - 1);
};
const blinks = (f: number, ats: number[]) =>
  Math.max(...ats.map((a) => blinkAt(f, a)));

/** Big hanging gecko used for the wide shots (scene 1, 5 and 7 match for the loop). */
const HANG = { x: 540, y: 360, scale: 0.98 };

/* 1. ZERO GLUE?! 0–5.7 s */
export const GlueScene: React.FC = () => {
  const f = useCurrentFrame();
  const { zero, cross, how, hanging } = BEATS.glue;
  const shrug = f >= how && f < hanging + 24;
  const surprised = f >= hanging && f < hanging + 22;
  const bottleIn = pop(f, zero, 9);
  const bottleOut = tween(f, how + 4, 10);
  const bottle = bottleIn * (1 - bottleOut);
  const look = f >= zero && f < how ? { x: -1, y: 0.6 } : { x: 0, y: 0.2 };
  const props: GeckoProps = {
    ...HANG,
    t: f,
    sway: Math.sin(f * 0.09) * 3,
    blink: blinks(f, [7, 38, 150]),
    look,
    eyes: surprised ? "wide" : "open",
    mouth: surprised ? "open" : f >= hanging + 22 ? "grin" : "smile",
    arms: shrug ? "shrug" : "wave",
  };
  return (
    <>
      <Full>
        <Sunny t={f} cx={540} cy={1050} />
        <Ceiling y={HANG.y} />
        <Gecko {...props} />
        {bottle > 0.01 ? (
          <GlueBottle x={150} y={1190} s={0.85 * bottle} />
        ) : null}
        {f >= cross && bottle > 0.01 ? (
          <RedX
            x={150}
            y={1170}
            s={0.75 * pop(f, cross, 8) * (1 - bottleOut)}
          />
        ) : null}
      </Full>
      <PopText from={0} top={150} size={108} color="#FFE600">
        ZERO GLUE?!
      </PopText>
    </>
  );
};

/* 2. Zoom onto his little toes. 5.7–7.9 s */
export const ToesScene: React.FC = () => {
  const f = useCurrentFrame();
  const { toes } = BEATS.toes;
  const z = lerp(1, 2.7, tween(f, 0, 22));
  // the viewer's-right foot, in screen coordinates
  const foot = { x: HANG.x + 300 * HANG.scale, y: HANG.y + 30 * HANG.scale };
  const target = {
    x: lerp(foot.x, 560, tween(f, 0, 22)),
    y: lerp(foot.y, 980, tween(f, 0, 22)),
  };
  const glass = pop(f, 12, 10);
  return (
    <>
      <Full>
        <Sunny t={f + 170} cx={540} cy={1050} />
        <g
          transform={`translate(${target.x} ${target.y}) scale(${z}) translate(${-foot.x} ${-foot.y})`}
        >
          <Ceiling y={HANG.y} />
          <Gecko
            {...HANG}
            t={f + 170}
            sway={Math.sin((f + 170) * 0.09) * 1}
            look={{ x: 0.8, y: -1 }}
            blink={blinkAt(f, 40)}
            arms="wave"
          />
        </g>
        {glass > 0.01 ? (
          <Magnifier
            x={560 + Math.sin(f * 0.15) * 12}
            y={985}
            s={2.15 * glass}
          />
        ) : null}
        {f >= toes
          ? [0, 1, 2].map((i) => (
              <Sparkle
                key={i}
                x={330 + i * 230}
                y={1290 + (i % 2) * 40}
                s={0.6 * pop(f, toes + i * 3, 8)}
                fill="#FFFFFF"
              />
            ))
          : null}
      </Full>
      <PopText from={8} top={150} size={92}>
        his little toes <Emoji>🔍</Emoji>
      </PopText>
    </>
  );
};

const HAIRS = Array.from({ length: 34 }, (_, i) => ({
  x: 60 + i * 29 + random(`hx${i}`) * 14,
  lean: (random(`hl${i}`) - 0.5) * 70,
  h: 0.82 + random(`hh${i}`) * 0.18,
}));

/* 3. Millions of tiny hairs, each splitting into hundreds of tips. 7.9–13.5 s */
export const HairsScene: React.FC = () => {
  const f = useCurrentFrame();
  const { tiny, splits, hundreds } = BEATS.hairs;
  const CEIL = 760;
  const PAD = 1260;
  const zoom = 1 + 0.06 * tween(f, 0, 160);
  const bubble = pop(f, splits, 11);
  const branch = tween(f, splits + 6, 22);
  return (
    <>
      <Full>
        <rect width={1080} height={1920} fill={G.sun} />
        <g
          transform={`translate(540 1100) scale(${zoom}) translate(-540 -1100)`}
        >
          <Ceiling y={CEIL} />
          {HAIRS.map((h, i) => {
            const grow = tween(f, i * 0.7, 14);
            const wig = f >= tiny ? Math.sin(f * 0.25 + i) * 10 : 0;
            const top = lerp(PAD, CEIL + 24, grow * h.h);
            const d = `M ${h.x} ${PAD + 30} Q ${h.x + h.lean + wig} ${(PAD + top) / 2} ${h.x + wig * 0.5} ${top}`;
            return (
              <g key={i}>
                <path
                  d={d}
                  stroke={G.line}
                  strokeWidth={17}
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  stroke="#B6EE7C"
                  strokeWidth={8}
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {/* the giant toe pad */}
          <ellipse
            cx={540}
            cy={1700}
            rx={720}
            ry={460}
            fill={G.green}
            stroke={G.line}
            strokeWidth={14}
          />
          <ellipse
            cx={540}
            cy={1640}
            rx={560}
            ry={300}
            fill={G.belly}
            opacity={0.6}
          />
          {[
            [230, 1450],
            [820, 1480],
            [520, 1520],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r={34} fill={G.spot} />
          ))}
        </g>
        {bubble > 0.01 ? (
          <g transform={`translate(540 1030) scale(${bubble})`}>
            <circle r={330} fill="#FFFFFF" stroke="#111" strokeWidth={16} />
            <circle r={315} fill="none" stroke={G.green} strokeWidth={14} />
            {/* one hair, branching like a little broom */}
            <path
              d="M 0 300 L 0 60"
              stroke={G.line}
              strokeWidth={34}
              strokeLinecap="round"
            />
            <path
              d="M 0 300 L 0 60"
              stroke="#B6EE7C"
              strokeWidth={20}
              strokeLinecap="round"
            />
            {Array.from({ length: 15 }, (_, i) => {
              const a = ((i - 7) / 7) * 62;
              const r = (a * Math.PI) / 180;
              const len = 230 * branch;
              const ex = Math.sin(r) * len;
              const ey = 60 - Math.cos(r) * len;
              return (
                <g key={i}>
                  <line
                    x1={0}
                    y1={60}
                    x2={ex}
                    y2={ey}
                    stroke={G.line}
                    strokeWidth={13}
                    strokeLinecap="round"
                  />
                  <line
                    x1={0}
                    y1={60}
                    x2={ex}
                    y2={ey}
                    stroke="#B6EE7C"
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                  {branch > 0.9 ? (
                    <ellipse
                      cx={ex}
                      cy={ey}
                      rx={14}
                      ry={7}
                      fill={G.greenDark}
                      stroke={G.line}
                      strokeWidth={3}
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
        ) : null}
      </Full>
      <PopText from={0} to={hundreds} top={150} size={104}>
        <span style={{ color: "#FFE600" }}>MILLIONS</span> of hairs!
      </PopText>
      <PopText from={hundreds} top={150} size={116} color="#FFE600" rotate={-3}>
        x HUNDREDS
      </PopText>
    </>
  );
};

const PAIRS = [180, 420, 660, 900];

/* 4. Atoms get so close they hug... times billions. 13.5–19.9 s */
export const AtomsScene: React.FC = () => {
  const f = useCurrentFrame();
  const { close, hugging, times } = BEATS.atoms;
  const CEIL = 800;
  const R = 92;
  const approach = tween(f, 0, close + 25);
  const touch = tween(f, hugging - 6, 8);
  const lowY = lerp(lerp(1500, 1180, approach), CEIL + R * 2 - 6, touch);
  const hug = f >= hugging;
  const many = tween(f, times, 16);
  const swayAll = Math.sin(f * 0.2) * 4;
  return (
    <>
      <Full>
        <rect width={1080} height={1920} fill={G.sun} />
        <g opacity={1 - many * 0.85}>
          <Ceiling y={CEIL - R} />
          {PAIRS.map((x, i) => {
            const lean = hug ? Math.sin(f * 0.3 + i) * 6 : 0;
            const squish = hug
              ? 1 +
                0.06 *
                  Math.sin((f - hugging) * 0.6) *
                  Math.exp(-(f - hugging) / 12)
              : 1;
            return (
              <g key={x} transform={`rotate(${lean} ${x} ${CEIL + R})`}>
                {/* hair under the bottom atom */}
                <path
                  d={`M ${x} ${lowY + R} L ${x + swayAll} 1950`}
                  stroke={G.line}
                  strokeWidth={30}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${x} ${lowY + R} L ${x + swayAll} 1950`}
                  stroke="#B6EE7C"
                  strokeWidth={16}
                  strokeLinecap="round"
                />
                <g
                  transform={`translate(${x} ${CEIL}) scale(1 ${1 / squish}) translate(${-x} ${-CEIL})`}
                >
                  <Atom
                    x={x}
                    y={CEIL}
                    r={R}
                    color="#6FA8FF"
                    happy={hug ? 1 : 0}
                    spin={f * 3}
                  />
                </g>
                <Atom
                  x={x}
                  y={lowY}
                  r={R}
                  color="#FFB347"
                  happy={hug ? 1 : 0}
                  spin={-f * 3}
                />
                {hug ? (
                  <>
                    {/* little hugging arms */}
                    <path
                      d={`M ${x - R * 0.95} ${CEIL + 30} Q ${x - R * 1.25} ${CEIL + R} ${x - R * 0.7} ${lowY - 30}`}
                      stroke="#2A2A40"
                      strokeWidth={12}
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${x + R * 0.95} ${CEIL + 30} Q ${x + R * 1.25} ${CEIL + R} ${x + R * 0.7} ${lowY - 30}`}
                      stroke="#2A2A40"
                      strokeWidth={12}
                      fill="none"
                      strokeLinecap="round"
                    />
                    {[0, 1, 2].map((k) => {
                      const t0 = hugging + i * 4 + k * 14;
                      const age = f - t0;
                      if (age < 0) return null;
                      const life = (age % 42) / 42;
                      return (
                        <Heart
                          key={k}
                          x={x + Math.sin(age * 0.2 + k) * 30 + (k - 1) * 40}
                          y={CEIL + R - life * 260}
                          s={0.8 * pop(f, t0, 9) * (1 - life * 0.6)}
                        />
                      );
                    })}
                  </>
                ) : null}
              </g>
            );
          })}
        </g>
        {f >= times
          ? Array.from({ length: 7 * 11 }, (_, k) => {
              const col = k % 7;
              const row = Math.floor(k / 7);
              const delay = random(`b${k}`) * 16;
              const s = pop(f, times + delay, 10);
              if (s < 0.01) return null;
              const x = 80 + col * 153 + (row % 2) * 30;
              const y = 140 + row * 170;
              return (
                <g
                  key={k}
                  transform={`translate(${x} ${y}) scale(${s * 0.95}) rotate(${Math.sin(f * 0.2 + k) * 8})`}
                >
                  <Atom x={0} y={-34} r={34} color="#6FA8FF" happy={1} />
                  <Atom x={0} y={34} r={34} color="#FFB347" happy={1} />
                  <Heart x={38} y={-40} s={0.35} />
                </g>
              );
            })
          : null}
      </Full>
      <PopText from={hugging} to={times} top={150} size={96}>
        ATOMS <span style={{ color: "#FF7AC8" }}>HUGGING</span>{" "}
        <Emoji>⚛️💕</Emoji>
      </PopText>
      <PopText from={times} top={150} size={128} color="#5CE1FF" rotate={-3}>
        x BILLIONS!
      </PopText>
    </>
  );
};

/* 5. Peel the toes off, like a sticker. 19.9–24.2 s */
const PEEL_HANG = { x: 640, y: 300, scale: 0.8 };
export const PeelScene: React.FC = () => {
  const f = useCurrentFrame();
  const { letGo, peels, sticker } = BEATS.peel;
  const out = tween(f, 0, 16);
  const z = lerp(1.9, 1, out);
  const curl = [0, 1, 2, 3, 4].map((i) => tween(f, peels + i * 5, 8));
  const peelAmt = tween(f, peels + 4, 40);
  const happy = f >= peels;
  return (
    <>
      <Full>
        <Sunny t={f + 400} cx={620} cy={900} />
        <g
          transform={`translate(${880} ${320}) scale(${z}) translate(${-880} ${-320})`}
        >
          <Ceiling y={PEEL_HANG.y} />
          <Gecko
            {...PEEL_HANG}
            t={f}
            sway={Math.sin(f * 0.12) * (2 + 5 * curl[4])}
            curl={curl}
            look={
              f >= letGo && f < peels + 30 ? { x: 1, y: -1 } : { x: -0.6, y: 0 }
            }
            blink={blinks(f, [20, 105])}
            eyes={happy && f < peels + 40 ? "happy" : "open"}
            mouth={happy ? "grin" : "smile"}
            arms={f >= sticker ? "wave" : "rest"}
          />
        </g>
      </Full>
      {/* a sticker on the ceiling, peeling off from one corner */}
      <div
        style={{
          position: "absolute",
          left: 70,
          top: 40,
          width: 300,
          height: 240,
          borderRadius: 28,
          border: "8px dashed rgba(0,0,0,0.25)",
          opacity: out,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 70,
          top: 40,
          width: 300,
          height: 240,
          borderRadius: 28,
          background: "linear-gradient(135deg,#FF8FC8,#FF5FA2)",
          border: "8px solid #111",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 120,
          transformOrigin: "0% 0%",
          transform: `perspective(900px) rotateX(${peelAmt * 48}deg) rotateY(${-peelAmt * 30}deg) rotate(${peelAmt * 14}deg)`,
          boxShadow: `0 ${10 + peelAmt * 40}px ${10 + peelAmt * 30}px rgba(0,0,0,0.3)`,
          opacity: out,
        }}
      >
        <span>🦎</span>
      </div>
      <PopText from={peels} top={1150} size={160} color="#FFE600" rotate={-4}>
        PEEL!
      </PopText>
      <PopText from={sticker} top={1330} size={92}>
        Like a sticker
      </PopText>
    </>
  );
};

/* 6. Gecko tape holds a heavy frying pan. 24.2–27.5 s */
export const TapeScene: React.FC = () => {
  const f = useCurrentFrame();
  const { super: slap, geckoTape } = BEATS.tape;
  const tape = tween(f, 0, 16);
  const panIn = tween(f, slap - 7, 7, (t) => t * t);
  const after = Math.max(0, f - slap);
  const swing =
    f >= slap ? Math.sin(after * 0.35) * 14 * Math.exp(-after / 18) : 0;
  const proud = f >= slap + 4;
  const TAPE_Y = 1000;
  return (
    <>
      <Full>
        <Sunny t={f + 600} cx={540} cy={1100} />
        <rect
          x={0}
          y={330}
          width={1080}
          height={1590}
          fill="#FFF2CF"
          opacity={0.55}
        />
        <Ceiling y={330} />
        <Gecko
          x={190}
          y={330}
          scale={0.5}
          t={f}
          sway={Math.sin(f * 0.1) * 3}
          look={proud ? { x: 1, y: 0.3 } : { x: 1, y: 1 }}
          eyes={proud ? "happy" : "open"}
          mouth={proud ? "grin" : "smile"}
          arms={proud ? "shrug" : "wave"}
          blink={blinkAt(f, 20)}
        />
        {/* frying pan hangs from the tape */}
        {f >= slap - 7 ? (
          <FryingPan
            x={620}
            y={lerp(2400, TAPE_Y + 360, panIn)}
            s={0.9}
            rotate={swing}
          />
        ) : null}
        {/* the tape strip */}
        <g>
          <rect
            x={300}
            y={TAPE_Y - 70}
            width={(1080 - 300) * tape}
            height={140}
            fill="#C8F06A"
            stroke="#111"
            strokeWidth={10}
            opacity={0.97}
          />
          <clipPath id="tape-clip">
            <rect
              x={300}
              y={TAPE_Y - 70}
              width={(1080 - 300) * tape}
              height={140}
            />
          </clipPath>
          <text
            clipPath="url(#tape-clip)"
            x={330}
            y={TAPE_Y + 24}
            fontFamily="Montserrat"
            fontWeight={900}
            fontSize={70}
            fill="#1E5A26"
          >
            GECKO TAPE ★ GECKO
          </text>
        </g>
        {f >= slap
          ? [0, 1, 2, 3, 4].map((i) => {
              const a = (i / 5) * Math.PI * 2 + 0.4;
              const d = 140 + tween(f, slap, 10) * 120;
              return (
                <Sparkle
                  key={i}
                  x={620 + Math.cos(a) * d}
                  y={TAPE_Y + Math.sin(a) * d * 0.6}
                  s={0.7 * (1 - tween(f, slap + 8, 12))}
                  fill="#FFFFFF"
                />
              );
            })
          : null}
      </Full>
      <PopText from={geckoTape} top={150} size={112} color="#9BFF3A">
        GECKO TAPE <Emoji>💪</Emoji>
      </PopText>
    </>
  );
};

/* 7. Little guy's a genius: wink + thumbs up. 27.5 s – end */
export const GeniusScene: React.FC = () => {
  const f = useCurrentFrame();
  const { first, little, follow } = BEATS.genius;
  const thumb = f >= little;
  return (
    <>
      <Full>
        <Sunny t={f + 800} cx={540} cy={1050} />
        <Ceiling y={HANG.y} />
        <Gecko
          {...HANG}
          t={f}
          sway={Math.sin(f * 0.09) * 3}
          look={thumb ? { x: 0, y: 0.2 } : { x: 0.5, y: -0.6 }}
          blink={blinks(f, [10])}
          wink={
            thumb
              ? Math.min(1, tween(f, little, 5) * 1.2) *
                (1 - tween(f, little + 34, 6))
              : 0
          }
          mouth={thumb ? "grin" : "smile"}
          arms={thumb ? "thumb" : "wave"}
        />
        {Array.from({ length: 9 }, (_, i) => {
          const start = first + i * 4;
          if (f < start) return null;
          const x = 120 + random(`sx${i}`) * 840;
          const y = 470 + random(`sy${i}`) * 900;
          const tw = 0.6 + 0.4 * Math.sin(f * 0.4 + i * 2);
          return (
            <Sparkle
              key={i}
              x={x}
              y={y}
              s={0.75 * pop(f, start, 9) * tw}
              fill={i % 2 ? "#FFFFFF" : "#FFE600"}
            />
          );
        })}
      </Full>
      <PopText from={little} top={120} size={84}>
        Little guy's a <span style={{ color: "#FF7AC8" }}>genius</span>{" "}
        <Emoji>🦎✨</Emoji>
      </PopText>
      <PopText
        from={Math.min(follow, little + 15)}
        top={1380}
        size={84}
        color="#FFE600"
      >
        Follow for more
      </PopText>
    </>
  );
};
