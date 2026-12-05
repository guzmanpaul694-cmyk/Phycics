import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { Accent, Headline } from "../hielo/parts";
import { COLORS, easeInOut, FONT, lerp, pop, tween } from "../hielo/theme";
import {
  Aquarium,
  clubTip,
  Crab,
  Flash,
  MantisShrimp,
  SeaFloor,
  SHRIMP,
  SnailShell,
  StripedEye,
} from "./art";
import { BEATS, SLOWMO, slowmoImpacts } from "./timings";

/** Club motion for a quick punch landing at `impact`. */
export const punchCurve = (f: number, impact: number) => {
  if (f < impact - 10) return 0;
  if (f < impact - 2) return -0.12 * tween(f, impact - 10, 8);
  if (f < impact) return lerp(-0.12, 1, (f - (impact - 2)) / 2);
  if (f < impact + 8) return 1;
  return 1 - tween(f, impact + 8, 12);
};

export const WhiteFlash: React.FC<{ at: number[]; strength?: number }> = ({ at, strength = 0.7 }) => {
  const f = useCurrentFrame();
  const o = Math.max(0, ...at.map((a) => (f >= a ? 1 - tween(f, a, 8) : 0)));
  return o > 0 ? <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: o * strength }} /> : null;
};

export const Pill: React.FC<{
  x: number;
  y: number;
  appear: number;
  color: string;
  children: React.ReactNode;
  size?: number;
  rotate?: number;
}> = ({ x, y, appear, color, children, size = 44, rotate = 0 }) => {
  const f = useCurrentFrame();
  if (f < appear) return null;
  const p = pop(f, appear, 11);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${p}) rotate(${rotate}deg)`,
        opacity: Math.min(p, 1),
        backgroundColor: color,
        color: COLORS.bg,
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: size,
        padding: "10px 26px",
        borderRadius: 40,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 1. Hook: the aquarium glass cracks                                  */
/* ------------------------------------------------------------------ */
export const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const { firstCrack, shrimp, aquarium, one, punch } = BEATS.hook;
  const strike = f < 80 ? punchCurve(f, firstCrack) : punchCurve(f, punch);
  const zoom = 1 + 0.1 * tween(f, aquarium, 30, easeInOut) + 0.06 * tween(f, punch, 4) - 0.06 * tween(f, punch + 4, 14);
  const ring = f >= shrimp && f < aquarium + 10 ? pop(f, shrimp, 13) * (1 - tween(f, aquarium, 10)) : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "700px 860px" }}>
        <Aquarium strike={strike} crack1={tween(f, firstCrack, 4)} crack2={tween(f, punch, 6)} />
        {ring > 0 ? (
          <svg width={1080} height={1920} style={{ position: "absolute" }}>
            <ellipse
              cx={500}
              cy={880}
              rx={330}
              ry={150}
              fill="none"
              stroke={COLORS.gold}
              strokeWidth={8}
              strokeDasharray="24 16"
              opacity={Math.min(ring, 1)}
              transform={`rotate(${f * 0.8} 500 880)`}
            />
          </svg>
        ) : null}
      </AbsoluteFill>
      <WhiteFlash at={[firstCrack, punch]} />
      <Headline from={one} to={punch} size={128} top={250}>
        ONE
      </Headline>
      <Headline from={punch} size={128} top={250}>
        ONE <Accent color={COLORS.orange}>PUNCH</Accent>
      </Headline>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 2. Meet the mantis shrimp                                           */
/* ------------------------------------------------------------------ */
export const IntroScene: React.FC = () => {
  const f = useCurrentFrame();
  const { name, hunts, crabs, snails, smashing, clubs, clubsWord } = BEATS.intro;
  const x = lerp(-450, 540, tween(f, 0, 30));
  const flex = Math.max(punchCurve(f, smashing + 6), 0) * 0.85;
  const zoom = tween(f, clubs, 24, easeInOut);
  const preyShake = f >= smashing + 6 && f < smashing + 22 ? Math.sin(f * 2.5) * 6 : 0;
  const circle = f >= clubsWord ? pop(f, clubsWord, 12) : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${1 + zoom * 1.25})`, transformOrigin: "700px 960px" }}>
        <SeaFloor />
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <g transform={`translate(${x} ${840 + Math.sin(f / 12) * 6}) scale(1.15)`}>
            <MantisShrimp strike={flex} />
          </g>
          {f >= crabs ? (
            <g transform={`translate(${190 + preyShake} 1110) scale(${0.42 * Math.min(pop(f, crabs, 12), 1.2)})`}>
              <Crab cracks={[0, 0]} recoil={0} />
            </g>
          ) : null}
          {f >= snails ? (
            <g transform={`translate(${890 - preyShake} 1100) scale(${0.75 * Math.min(pop(f, snails, 12), 1.2)})`}>
              <SnailShell r={52} />
            </g>
          ) : null}
          {circle > 0
            ? [0, 1].map((i) => (
                <circle
                  key={i}
                  cx={710 - i * 22}
                  cy={985 + i * 12}
                  r={58}
                  fill="none"
                  stroke={COLORS.gold}
                  strokeWidth={5}
                  strokeDasharray="14 10"
                  opacity={Math.min(circle, 1) * (i ? 0.6 : 1)}
                  transform={`rotate(${f * 2} ${710 - i * 22} ${985 + i * 12})`}
                />
              ))
            : null}
        </svg>
      </AbsoluteFill>
      <Headline from={4} to={name} size={80}>
        Meet the…
      </Headline>
      <Headline from={name} to={hunts} size={104}>
        <Accent color={SHRIMP.green}>MANTIS</Accent> <Accent color={COLORS.orange}>SHRIMP</Accent>
      </Headline>
      <Headline from={hunts} to={clubs} size={76}>
        It hunts <Accent color={COLORS.orange}>crabs</Accent> &amp; <Accent>snails</Accent>
      </Headline>
      <Headline from={clubs} size={80}>
        With two little <Accent color={SHRIMP.red}>clubs</Accent>
      </Headline>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 3. Speed: slow-motion strike vs a slow blink                        */
/* ------------------------------------------------------------------ */
const slowmoStrike = (f: number) => {
  const c = Math.floor((f - SLOWMO.first) / SLOWMO.cycle);
  if (f < SLOWMO.first || c > 2) return { strike: 0, progress: c > 2 ? 1 : 0 };
  const t = f - SLOWMO.first - c * SLOWMO.cycle;
  if (t < SLOWMO.windup) return { strike: -0.15 * (t / SLOWMO.windup), progress: 0 };
  const hitAt = SLOWMO.windup + SLOWMO.strike;
  if (t < hitAt) {
    const p = (t - SLOWMO.windup) / SLOWMO.strike;
    return { strike: lerp(-0.15, 1, p * p), progress: p };
  }
  if (t < hitAt + 7) return { strike: 1, progress: 1 };
  return { strike: 1 - (t - hitAt - 7) / (SLOWMO.cycle - hitAt - 7), progress: 1 };
};

export const HumanEye: React.FC<{ lid: number }> = ({ lid }) => {
  const f = useCurrentFrame();
  const almond = "M -150 0 Q 0 -110 150 0 Q 0 110 -150 0 Z";
  return (
    <g>
      <defs>
        <clipPath id="human-eye">
          <path d={almond} />
        </clipPath>
      </defs>
      <path d={almond} fill={COLORS.white} />
      <g clipPath="url(#human-eye)">
        <circle cx={Math.sin(f / 30) * 10} r={54} fill={SHRIMP.blue} />
        <circle cx={Math.sin(f / 30) * 10} r={24} fill={COLORS.bg} />
        <circle cx={Math.sin(f / 30) * 10 - 16} cy={-16} r={9} fill="#FFFFFF" />
        <rect x={-160} y={-120} width={320} height={120 * lid * 2} fill="#F0C9A0" />
        <path d={`M -160 ${-120 + 240 * lid} L 160 ${-120 + 240 * lid}`} stroke="#B07A4E" strokeWidth={6} />
      </g>
      <path d={almond} fill="none" stroke="#B07A4E" strokeWidth={7} />
    </g>
  );
};

export const SpeedScene: React.FC = () => {
  const f = useCurrentFrame();
  const { three, blink } = BEATS.speed;
  const { strike, progress } = slowmoStrike(f);
  const tip = clubTip(Math.max(strike, 0));
  const shell = { x: 492, y: 374 };
  const hits = slowmoImpacts.filter((i) => f >= i).length;
  const crack = Math.min(1, hits * 0.34);
  const lid = 0.45 * tween(f, 10, 200, easeInOut);
  const badge = f >= blink ? pop(f, blink, 11) : 0;
  const rec = Math.floor(f / 10) % 2 === 0;

  return (
    <AbsoluteFill>
      <SeaFloor />
      <Headline from={4} to={three} size={76}>
        How fast is the <Accent color={SHRIMP.red}>punch</Accent>?
      </Headline>
      <Headline from={three} to={blink} size={96}>
        <Accent>3 milliseconds</Accent>
      </Headline>
      <Headline from={blink} size={76}>
        Way faster than a <Accent>blink</Accent>
      </Headline>

      {/* Left panel: slow-motion strike */}
      <div style={{ position: "absolute", left: 30, top: 470, width: 580, height: 650, borderRadius: 40, overflow: "hidden", backgroundColor: "rgba(11,23,42,0.55)", border: `5px solid ${COLORS.gold}` }}>
        <svg viewBox="0 0 580 650" width={580} height={650}>
          <g transform="translate(90 360) scale(1.05)">
            <MantisShrimp strike={strike} />
          </g>
          <g transform={`translate(${shell.x} ${shell.y})`}>
            <SnailShell r={48} crack={crack} />
          </g>
          {slowmoImpacts.map((i) => (
            <Flash key={i} x={90 + tip.x * 1.05} y={360 + tip.y * 1.05} t={f - i} size={70} />
          ))}
        </svg>
        <div style={{ position: "absolute", left: 24, top: 22, display: "flex", alignItems: "center", gap: 12, fontFamily: FONT, fontWeight: 900, fontSize: 34, color: COLORS.white }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.danger, opacity: rec ? 1 : 0.3 }} />
          SLOW-MO
        </div>
        <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, color: COLORS.white }}>
          <div style={{ fontSize: 30, opacity: 0.8 }}>STRIKE</div>
          <div style={{ fontSize: 64, color: COLORS.gold }}>{(0.003 * progress).toFixed(3)} s</div>
        </div>
      </div>

      {/* Right panel: a very slow blink */}
      <div style={{ position: "absolute", left: 640, top: 470, width: 410, height: 650, borderRadius: 40, overflow: "hidden", backgroundColor: "rgba(11,23,42,0.55)", border: `5px solid ${COLORS.blueSoft}` }}>
        <svg viewBox="0 0 410 650" width={410} height={650}>
          <g transform="translate(205 330) scale(1.15)">
            <HumanEye lid={lid} />
          </g>
        </svg>
        <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, color: COLORS.white }}>
          <div style={{ fontSize: 30, opacity: 0.8 }}>BLINK</div>
          <div style={{ fontSize: 56, color: COLORS.blueSoft }}>~0.150 s</div>
        </div>
      </div>

      {badge > 0 ? (
        <div style={{ position: "absolute", left: 625, top: 470, transform: `translate(-50%, -50%) scale(${badge}) rotate(-8deg)`, backgroundColor: COLORS.orange, color: COLORS.bg, fontFamily: FONT, fontWeight: 900, fontSize: 52, padding: "10px 26px", borderRadius: 40 }}>
          50× faster
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 4. Cavitation bubbles, as hot as the sun                            */
/* ------------------------------------------------------------------ */
const P = { x: 700, y: 834 };
const BUBBLES = new Array(14).fill(0).map((_, i) => {
  const a = random(`ba${i}`) * Math.PI * 2;
  const d = 40 + random(`bd${i}`) * 120;
  return { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d * 0.8, r: 10 + random(`br${i}`) * 18 };
});

export const BubblesScene: React.FC = () => {
  const f = useCurrentFrame();
  const { punch, rips, bubbles, collapse, almost, hot, sun, flash } = BEATS.bubbles;
  const strike = punchCurve(f, punch);
  const tear = tween(f, rips, 20);
  const tearOut = tween(f, bubbles + 10, 20);
  const out = tween(f, almost - 6, 14, easeInOut);
  const sunIn = f >= hot ? pop(f, hot, 12) : 0;
  const bubbleIn = f >= almost ? pop(f, almost, 12) : 0;
  const equals = f >= sun ? pop(f, sun, 10) : 0;
  const flashes = [flash, flash + 10, flash + 20];

  return (
    <AbsoluteFill>
      <SeaFloor />
      <Headline from={4} to={rips} size={76}>
        Too fast for <Accent>water</Accent>
      </Headline>
      <Headline from={rips} to={bubbles} size={76}>
        It rips the water <Accent color={COLORS.orange}>apart</Accent>
      </Headline>
      <Headline from={bubbles} to={collapse} size={80}>
        Tiny <Accent>bubbles</Accent>…
      </Headline>
      <Headline from={collapse} to={hot} size={80}>
        …that <Accent color={COLORS.orange}>collapse</Accent>
      </Headline>
      <Headline from={hot} to={flash} size={84}>
        Hot as the <Accent>sun</Accent> ☀️
      </Headline>
      <Headline from={flash} size={76}>
        And they <Accent>flash</Accent> with light ⚡
      </Headline>

      {/* Strike close-up */}
      {out < 1 ? (
        <svg width={1080} height={1920} style={{ position: "absolute", opacity: 1 - out, transform: `translateX(${-out * 300}px)` }}>
          <g transform="translate(330 820) scale(1.1)">
            <MantisShrimp strike={strike} />
          </g>
          {tear > 0 && tearOut < 1 ? (
            <g opacity={1 - tearOut}>
              <ellipse cx={P.x + 20} cy={P.y} rx={80 * tear} ry={50 * tear} fill={COLORS.bgDeep} opacity={0.7} />
              {new Array(9).fill(0).map((_, i) => {
                const a = -Math.PI / 2 + (i / 8) * Math.PI;
                const len = (90 + random(`t${i}`) * 90) * tear;
                return (
                  <path
                    key={i}
                    d={`M ${P.x + 20} ${P.y} l ${Math.cos(a) * len * 0.5} ${Math.sin(a) * len * 0.5 + 10} l ${Math.cos(a) * len * 0.5} ${Math.sin(a) * len * 0.5 - 10}`}
                    stroke="#FFFFFF"
                    strokeWidth={5}
                    fill="none"
                    strokeDasharray="16 10"
                    strokeDashoffset={-f * 3}
                  />
                );
              })}
            </g>
          ) : null}
          {BUBBLES.map((b, i) => {
            const born = bubbles + i * 2;
            const dies = collapse + i * 1.5;
            if (f < born || f > dies + 14) return null;
            const grow = Math.min(pop(f, born, 12), 1.15);
            const shrink = 1 - tween(f, dies, 5, (t) => t * t);
            const r = b.r * grow * shrink * (1 + Math.sin(f / 3 + i) * 0.06);
            return (
              <g key={i}>
                {r > 0.5 ? (
                  <g>
                    <circle cx={b.x} cy={b.y} r={r} fill="rgba(255,255,255,0.15)" stroke="#FFFFFF" strokeWidth={4} />
                    <circle cx={b.x - r * 0.35} cy={b.y - r * 0.35} r={r * 0.22} fill="#FFFFFF" opacity={0.8} />
                  </g>
                ) : null}
                <Flash x={b.x} y={b.y} t={f - dies - 5} size={46} />
              </g>
            );
          })}
          <Flash x={P.x} y={P.y} t={f - punch} size={80} />
        </svg>
      ) : null}

      {/* Bubble vs sun */}
      {f >= almost - 6 ? (
        <svg width={1080} height={1920} style={{ position: "absolute", opacity: out }}>
          <defs>
            <radialGradient id="hot-bubble">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor={COLORS.gold} />
              <stop offset="100%" stopColor={COLORS.orange} stopOpacity={0} />
            </radialGradient>
          </defs>
          <g transform={`translate(280 780) scale(${bubbleIn * (1 + Math.sin(f / 4) * 0.05)})`}>
            <circle r={130} fill="url(#hot-bubble)" />
            <circle r={70} fill="none" stroke="#FFFFFF" strokeWidth={6} />
            {flashes.map((a) => (
              <Flash key={a} x={0} y={0} t={f - a} size={190} />
            ))}
          </g>
          <g transform={`translate(800 780) scale(${sunIn * (f >= sun ? 1 + 0.08 * Math.sin((f - sun) / 3) : 1)})`}>
            <g transform={`rotate(${f * 1.2})`}>
              {new Array(12).fill(0).map((_, i) => (
                <rect key={i} x={-12} y={-210} width={24} height={60} rx={12} fill={COLORS.orange} transform={`rotate(${i * 30})`} />
              ))}
            </g>
            <circle r={140} fill={COLORS.gold} stroke={COLORS.orange} strokeWidth={12} />
            <circle cx={-40} cy={-40} r={34} fill="#FFF3CC" opacity={0.6} />
          </g>
          <g transform={`translate(540 780) scale(${equals})`}>
            <text textAnchor="middle" y={36} fontFamily={FONT} fontWeight={900} fontSize={110} fill={COLORS.white}>
              ≈
            </text>
          </g>
          <g fontFamily={FONT} fontWeight={900} textAnchor="middle">
            <text x={280} y={1000} fontSize={40} fill={COLORS.white} opacity={tween(f, almost + 8, 8)}>
              Bubble
            </text>
            <text x={280} y={1052} fontSize={46} fill={COLORS.gold} opacity={tween(f, almost + 8, 8)}>
              ~4,700 °C
            </text>
            <text x={800} y={1032} fontSize={40} fill={COLORS.white} opacity={tween(f, hot + 10, 8)}>
              Sun&apos;s surface
            </text>
            <text x={800} y={1084} fontSize={46} fill={COLORS.orange} opacity={tween(f, hot + 10, 8)}>
              ~5,500 °C
            </text>
          </g>
        </svg>
      ) : null}
      <WhiteFlash at={[punch, ...flashes]} strength={0.45} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 5. Every prey gets hit twice                                        */
/* ------------------------------------------------------------------ */
export const DoubleScene: React.FC = () => {
  const f = useCurrentFrame();
  const { hitTwice, club, bubble } = BEATS.double;
  const strike = punchCurve(f, club);
  const crabX = lerp(1350, 735, tween(f, 0, 26));
  const recoil = (at: number) => (f >= at ? Math.exp(-(f - at) / 7) * Math.sin(((f - at) / 14) * Math.PI + Math.PI / 2) : 0);
  const tip = { x: 260 + 333, y: 860 + 13 };
  const bubbleR = f >= club + 2 && f < bubble ? 34 * Math.min(pop(f, club + 2, 14), 1.1) * (1 - tween(f, bubble - 5, 5, (t) => t * t)) : 0;

  return (
    <AbsoluteFill>
      <SeaFloor />
      <Headline from={4} to={hitTwice} size={80}>
        Every prey…
      </Headline>
      <Headline from={hitTwice} size={136} top={230}>
        HIT <Accent color={COLORS.orange}>TWICE</Accent>
      </Headline>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform="translate(260 860)">
          <MantisShrimp strike={strike} />
        </g>
        <g transform={`translate(${crabX} ${860 + Math.sin(f / 6) * 4})`}>
          <Crab cracks={[tween(f, club, 5), tween(f, bubble, 5)]} recoil={recoil(club) + recoil(bubble)} />
        </g>
        {bubbleR > 0 ? (
          <g>
            <circle cx={tip.x + 6} cy={tip.y} r={bubbleR} fill="rgba(255,255,255,0.18)" stroke="#FFFFFF" strokeWidth={5} />
            <circle cx={tip.x - bubbleR * 0.3} cy={tip.y - bubbleR * 0.35} r={bubbleR * 0.22} fill="#FFFFFF" />
          </g>
        ) : null}
        <Flash x={tip.x + 10} y={tip.y} t={f - club} size={90} />
        <Flash x={tip.x + 10} y={tip.y} t={f - bubble} size={120} />
      </svg>
      <Pill x={440} y={640} appear={club} color={SHRIMP.red} rotate={-6}>
        1 · CLUB
      </Pill>
      <Pill x={760} y={600} appear={bubble} color={COLORS.gold} rotate={6}>
        2 · BUBBLE
      </Pill>
      <WhiteFlash at={[club, bubble]} strength={0.5} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 6. Close-up of the striped eyes                                     */
/* ------------------------------------------------------------------ */
export const OutroScene: React.FC = () => {
  const f = useCurrentFrame();
  const { guess, colors, eyes, comment } = BEATS.outro;
  const zoom = 1 + 0.14 * tween(f, 0, 110, easeInOut);
  const shimmer = f >= colors ? (f - colors) / 5 : 0;
  const arrow = f >= comment ? pop(f, comment, 12) : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "540px 780px" }}>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <path d="M 470 1250 Q 430 1000 360 800" stroke={SHRIMP.green} strokeWidth={70} strokeLinecap="round" fill="none" />
          <path d="M 610 1250 Q 650 1000 730 790" stroke={SHRIMP.greenDark} strokeWidth={70} strokeLinecap="round" fill="none" />
          <g transform={`translate(360 760) rotate(${-14 + Math.sin(f / 14) * 14})`}>
            <StripedEye rx={200} ry={150} id="big1" shimmer={shimmer} />
          </g>
          <g transform={`translate(735 745) rotate(${12 + Math.sin(f / 10 + 1.5) * 16})`}>
            <StripedEye rx={190} ry={142} id="big2" shimmer={shimmer + 2} />
          </g>
        </svg>
      </AbsoluteFill>
      <Headline from={guess} size={72}>
        How many <Accent>colors</Accent> can it see? 👇
      </Headline>
      <Pill x={300} y={1080} appear={eyes} color={COLORS.white} size={40}>
        You: 3 colors
      </Pill>
      <Pill x={770} y={1080} appear={eyes + 8} color={COLORS.gold} size={40}>
        Shrimp: ???
      </Pill>
      {arrow > 0 ? (
        <div style={{ position: "absolute", left: 540, top: 1130, transform: `translate(-50%, ${Math.abs(Math.sin(f / 4)) * 16}px) scale(${arrow})`, fontSize: 56 }}>
          👇
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
