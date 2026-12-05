import React from "react";
import { AbsoluteFill, interpolateColors, random, useCurrentFrame } from "remotion";
import { Accent, Headline } from "../hielo/parts";
import { COLORS, easeInOut, FONT, lerp, pop, tween } from "../hielo/theme";
import { clubTip, Flash, MantisShrimp, SHRIMP, StripedEye } from "../gamba/art";
import { HumanEye, Pill, punchCurve, WhiteFlash } from "../gamba/scenes";
import { BEATS, TWELVE } from "./timings";

const RGB = ["#E0453A", "#3DBE6E", "#3A8DFF"];
const UV = "#A78BFA";

const Label: React.FC<{ x: number; y: number; children: React.ReactNode; color?: string; opacity?: number }> = ({
  x,
  y,
  children,
  color = COLORS.white,
  opacity = 1,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - 250,
      top: y,
      width: 500,
      textAlign: "center",
      fontFamily: FONT,
      fontWeight: 900,
      fontSize: 44,
      letterSpacing: 2,
      color,
      opacity,
    }}
  >
    {children}
  </div>
);

/** You (3 cells) vs the shrimp (12 cells). Shared by the hook and the outro. */
const EyesFaceOff: React.FC<{ cones: number[]; shrimpIn: number; twelve: number }> = ({ cones, shrimpIn, twelve }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform="translate(290 740) scale(0.85)">
          <HumanEye lid={0} />
        </g>
        {RGB.map((c, i) => {
          const p = f >= cones[i] ? Math.min(pop(f, cones[i], 11), 1.2) : 0;
          return <circle key={c} cx={210 + i * 80} cy={930} r={30 * p} fill={c} stroke={COLORS.white} strokeWidth={4} />;
        })}
        <g transform={`translate(${lerp(1300, 790, shrimpIn)} 740) rotate(${Math.sin(f / 9) * 10})`}>
          <StripedEye rx={150} ry={110} id="faceoff" />
        </g>
        {TWELVE.map((c, i) => {
          const p = f >= twelve + i * 1.5 ? Math.min(pop(f, twelve + i * 1.5, 11), 1.2) : 0;
          const col = i % 6;
          const row = Math.floor(i / 6);
          return <circle key={c} cx={660 + col * 52} cy={910 + row * 52} r={20 * p} fill={c} stroke={COLORS.white} strokeWidth={3} />;
        })}
      </svg>
      <Label x={290} y={990} opacity={cones[0] <= f ? 1 : 0}>
        YOU
      </Label>
      <Label x={790} y={1030} color={COLORS.gold} opacity={twelve <= f ? 1 : 0}>
        SHRIMP
      </Label>
    </AbsoluteFill>
  );
};

/* 1. You have three color cells. This shrimp has twelve. */
export const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const { cones, shrimp, twelve } = BEATS.hook;
  return (
    <AbsoluteFill>
      <EyesFaceOff cones={cones} shrimpIn={tween(f, shrimp, 14)} twelve={twelve} />
      <Headline from={cones[0]} to={twelve} size={80}>
        You: <Accent>3</Accent> color cells
      </Headline>
      <Headline from={twelve} size={124} top={240}>
        Shrimp: <Accent color={COLORS.orange}>12</Accent>
      </Headline>
    </AbsoluteFill>
  );
};

/* 2. Same shrimp that punches as hot as the sun. */
export const RecapScene: React.FC = () => {
  const f = useCurrentFrame();
  const { punches, hot, sun } = BEATS.recap;
  const strike = punchCurve(f, punches);
  const tip = clubTip(1);
  const sunIn = f >= sun ? pop(f, sun, 11) : 0;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform={`translate(${lerp(-300, 400, tween(f, 0, 16))} 820) scale(1.1)`}>
          <MantisShrimp strike={strike} />
        </g>
        <Flash x={400 + tip.x * 1.1} y={820 + tip.y * 1.1} t={f - punches} size={110} />
        <g transform={`translate(860 600) scale(${sunIn}) rotate(${f * 1.5})`}>
          {new Array(12).fill(0).map((_, i) => (
            <rect key={i} x={-9} y={-130} width={18} height={40} rx={9} fill={COLORS.orange} transform={`rotate(${i * 30})`} />
          ))}
          <circle r={85} fill={COLORS.gold} stroke={COLORS.orange} strokeWidth={10} />
        </g>
      </svg>
      <WhiteFlash at={[punches]} strength={0.5} />
      <Headline from={2} to={punches} size={80}>
        Same shrimp…
      </Headline>
      <Headline from={punches} to={hot} size={80}>
        …that <Accent color={SHRIMP.red}>punches</Accent>
      </Headline>
      <Headline from={hot} size={80}>
        as hot as the <Accent>sun</Accent> ☀️
      </Headline>
    </AbsoluteFill>
  );
};

/* 3. Ultraviolet, polarized light, eyes that move on their own. */
export const EyesScene: React.FC = () => {
  const f = useCurrentFrame();
  const { look, uv, seesUv, polarized, seesPol, each, moves } = BEATS.eyes;
  const zoom = 1 + 0.12 * tween(f, 0, 30, easeInOut);
  const wild = tween(f, each, 12);
  const leftRot = -14 + Math.sin(f / 14) * 12 + wild * Math.sin(f / 6) * 40;
  const rightRot = 12 + Math.sin(f / 10 + 1.5) * 14 + wild * Math.sin(f / 4.5 + 2) * 45;
  const uvOn = tween(f, uv, 10) * (1 - tween(f, each, 10));
  const polOn = tween(f, polarized, 10) * (1 - tween(f, each, 10));

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "540px 820px" }}>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          {/* UV rays into the left eye */}
          <g opacity={uvOn}>
            {[0, 1, 2].map((i) => {
              let d = "";
              for (let t = 0; t <= 1; t += 0.02) {
                const x = lerp(-40, 330, t);
                const y = lerp(470 + i * 50, 760, t) + Math.sin(t * 30 - f / 2 + i) * 14;
                d += `${t === 0 ? "M" : "L"} ${x} ${y} `;
              }
              return <path key={i} d={d} stroke={UV} strokeWidth={7} fill="none" strokeLinecap="round" />;
            })}
          </g>
          {/* Polarized light into the right eye */}
          <g opacity={polOn}>
            <rect x={900} y={430} width={110} height={110} rx={14} fill="none" stroke={COLORS.white} strokeWidth={6} />
            {[0, 1, 2, 3, 4].map((i) => (
              <line key={i} x1={918 + i * 19} y1={440} x2={918 + i * 19} y2={530} stroke={COLORS.white} strokeWidth={4} />
            ))}
            {new Array(7).fill(0).map((_, i) => {
              const t = ((f / 18 + i / 7) % 1 + 1) % 1;
              const x = lerp(930, 760, t);
              const y = lerp(560, 720, t);
              return <line key={i} x1={x - 24} y1={y + 24} x2={x + 24} y2={y - 24} stroke="#5CC8FF" strokeWidth={8} strokeLinecap="round" />;
            })}
          </g>
          <path d="M 470 1250 Q 430 1000 360 800" stroke={SHRIMP.green} strokeWidth={70} strokeLinecap="round" fill="none" />
          <path d="M 610 1250 Q 650 1000 730 790" stroke={SHRIMP.greenDark} strokeWidth={70} strokeLinecap="round" fill="none" />
          <g transform={`translate(${360 + wild * Math.sin(f / 7) * 20} 760) rotate(${leftRot})`}>
            <StripedEye rx={200} ry={150} id="ojos1" />
          </g>
          <g transform={`translate(${735 + wild * Math.sin(f / 5 + 1) * 24} 745) rotate(${rightRot})`}>
            <StripedEye rx={190} ry={142} id="ojos2" />
          </g>
        </svg>
      </AbsoluteFill>
      <Pill x={260} y={540} appear={seesUv} color={UV} rotate={-6}>
        UV ✓
      </Pill>
      <Pill x={800} y={1010} appear={seesPol} color="#5CC8FF" rotate={5}>
        POLARIZED ✓
      </Pill>
      <Pill x={540} y={1080} appear={moves} color={COLORS.gold}>
        👀 Each eye on its own
      </Pill>
      <Headline from={look} to={uv} size={84}>
        Look at its <Accent>eyes</Accent>
      </Headline>
      <Headline from={uv} to={polarized} size={84}>
        <Accent color={UV}>Ultraviolet</Accent>?
      </Headline>
      <Headline from={polarized} to={each} size={80}>
        <Accent color="#5CC8FF">Polarized</Accent> light?
      </Headline>
      <Headline from={each} size={80}>
        Each eye moves <Accent>alone</Accent>
      </Headline>
    </AbsoluteFill>
  );
};

/** Rainbow burst: "millions of colours". `fall` drops and greys them out. */
const DOTS = new Array(140).fill(0).map((_, i) => ({
  angle: random(`da${i}`) * Math.PI * 2,
  speed: 6 + random(`ds${i}`) * 12,
  r: 6 + random(`dr${i}`) * 12,
  hue: (i / 140) * 330,
}));

const Burst: React.FC<{ t: number; fall?: number }> = ({ t, fall = 0 }) => (
  <g>
    {DOTS.map((d, i) => {
      const dist = Math.min(t, 40) * d.speed * (1 - Math.exp(-t / 14)) * 1.4;
      const x = 540 + Math.cos(d.angle) * dist;
      const y = 800 + Math.sin(d.angle) * dist * 0.9 + fall * fall * (300 + d.speed * 30);
      const color = interpolateColors(fall, [0, 0.6], [`hsl(${d.hue}, 85%, 60%)`, "#5B6B85"]);
      return <circle key={i} cx={x} cy={y} r={d.r} fill={color} opacity={1 - fall * 0.6} />;
    })}
  </g>
);

const Ring: React.FC<{ spin: number; fall?: number }> = ({ spin, fall = 0 }) => {
  const f = useCurrentFrame();
  return (
    <g>
      {TWELVE.map((c, i) => {
        const p = Math.min(pop(f, i * 2, 11), 1.15);
        const a = (i / 12) * Math.PI * 2 + spin;
        const x = 540 + Math.cos(a) * 230;
        const y = 800 + Math.sin(a) * 230 + fall * fall * (400 + i * 40);
        const color = interpolateColors(fall, [0, 0.6], [c, "#5B6B85"]);
        return <circle key={c} cx={x} cy={y} r={44 * p} fill={color} stroke={COLORS.white} strokeWidth={5} />;
      })}
    </g>
  );
};

/* 4. Twelve color cells. Millions of colors. Right? */
export const BuildScene: React.FC = () => {
  const f = useCurrentFrame();
  const { millions, right } = BEATS.build;
  const t = Math.min(f, right); // everything freezes on "Right?"
  const q = f >= right ? pop(f, right, 10) : 0;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {f >= millions ? <Burst t={t - millions} /> : null}
        <Ring spin={t / 25} />
        <text x={540} y={840} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={120} fill={COLORS.white} opacity={1 - tween(f, millions, 8)}>
          12
        </text>
        <text x={540} y={850} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={200} fill={COLORS.gold} transform={`translate(540 800) scale(${q}) translate(-540 -800)`}>
          ?
        </text>
      </svg>
      <Headline from={2} to={millions} size={84}>
        <Accent>12</Accent> color cells
      </Headline>
      <Headline from={millions} to={right} size={80}>
        <Accent color={COLORS.orange}>Millions</Accent> of colors…
      </Headline>
      <Headline from={right} size={100}>
        Right?
      </Headline>
    </AbsoluteFill>
  );
};

/* 5. ...Wrong. */
export const WrongScene: React.FC = () => {
  const f = useCurrentFrame();
  const fall = tween(f, 0, 30, (x) => x);
  const slam = f >= 2 ? pop(f, 2, 9) : 0;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <Burst t={40} fall={fall} />
        <Ring spin={BEATS.build.right / 25} fall={fall} />
      </svg>
      <WhiteFlash at={[2]} strength={0.35} />
      <AbsoluteFill style={{ backgroundColor: COLORS.danger, opacity: 0.25 * (1 - tween(f, 4, 20)) }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 640,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${2.6 - 1.6 * Math.min(slam, 1)}) rotate(-8deg)`,
          opacity: Math.min(slam * 2, 1),
        }}
      >
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 190,
            color: COLORS.danger,
            border: `16px solid ${COLORS.danger}`,
            borderRadius: 30,
            padding: "0 40px",
            letterSpacing: 6,
          }}
        >
          WRONG
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* 6. Worse at telling colors apart; scans them like a barcode. Beep. */
const BARS = TWELVE.map((c, i) => ({ c, w: 18 + random(`bw${i}`) * 26 }));

export const ExplainScene: React.FC = () => {
  const f = useCurrentFrame();
  const { worse, telling, doesnt, scans, barcode, beep } = BEATS.explain;
  const phaseA = 1 - tween(f, doesnt - 6, 8);
  const phaseB = tween(f, doesnt - 2, 8) * (1 - tween(f, scans - 6, 8));
  const phaseC = tween(f, scans - 2, 8);
  const mix = tween(f, doesnt + 10, 24, easeInOut);
  const scan = tween(f, scans + 4, barcode - scans - 4, easeInOut);
  const bars = tween(f, barcode, 14);
  const beepP = f >= beep ? pop(f, beep, 9) : 0;

  return (
    <AbsoluteFill>
      {/* A: two nearly identical oranges */}
      {phaseA > 0 ? (
        <AbsoluteFill style={{ opacity: phaseA }}>
          <div style={{ position: "absolute", left: 170, top: 520, width: 340, height: 340, borderRadius: 40, backgroundColor: "#F2A541" }} />
          <div style={{ position: "absolute", left: 570, top: 520, width: 340, height: 340, borderRadius: 40, backgroundColor: "#F2B451" }} />
          <Label x={540} y={900} color={COLORS.white} opacity={tween(f, telling, 8)}>
            YOU: different ✓
          </Label>
          <Label x={540} y={970} color={COLORS.danger} opacity={tween(f, telling + 12, 8)}>
            SHRIMP: same?! ✗
          </Label>
        </AbsoluteFill>
      ) : null}

      {/* B: you mix three colours, the shrimp doesn't */}
      {phaseB > 0 ? (
        <AbsoluteFill style={{ opacity: phaseB }}>
          <svg width={1080} height={1920} style={{ position: "absolute" }}>
            <g style={{ isolation: "isolate" }}>
              {RGB.map((c, i) => {
                const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
                const d = lerp(120, 48, mix);
                return <circle key={c} cx={270 + Math.cos(a) * d} cy={720 + Math.sin(a) * d} r={95} fill={c} style={{ mixBlendMode: "screen" }} />;
              })}
            </g>
            {TWELVE.map((c, i) => (
              <rect key={c} x={640 + (i % 4) * 70} y={600 + Math.floor(i / 4) * 80 + Math.sin(f / 6 + i) * 4} width={56} height={60} rx={12} fill={c} />
            ))}
            <path d="M 630 590 L 920 860 M 920 590 L 630 860" stroke={COLORS.danger} strokeWidth={16} strokeLinecap="round" opacity={tween(f, doesnt + 16, 8)} />
          </svg>
          <Label x={270} y={900}>
            YOU: mix ✓
          </Label>
          <Label x={780} y={900} color={COLORS.danger}>
            SHRIMP: no mix
          </Label>
        </AbsoluteFill>
      ) : null}

      {/* C: scanning stripe and barcode */}
      {phaseC > 0 ? (
        <AbsoluteFill style={{ opacity: phaseC }}>
          <svg width={1080} height={1920} style={{ position: "absolute" }}>
            <g transform="translate(540 640) scale(1.3)">
              <ellipse rx={150} ry={80} fill={COLORS.orange} />
              <path d="M -130 0 L -220 -70 L -220 70 Z" fill={SHRIMP.red} />
              <path d="M -40 -78 Q 10 -130 60 -76 Z" fill={COLORS.gold} />
              <circle cx={90} cy={-18} r={14} fill={COLORS.bg} />
              <path d="M 20 -60 Q -10 0 20 60" stroke={COLORS.white} strokeWidth={10} fill="none" opacity={0.6} />
            </g>
            {/* The eye's 12-colour band sweeping down the fish */}
            {scan > 0 && bars < 1 ? (
              <g transform={`translate(0 ${lerp(500, 780, scan)})`} opacity={1 - bars}>
                {TWELVE.map((c, i) => (
                  <rect key={c} x={180 + i * 60} y={-8} width={60} height={16} fill={c} />
                ))}
                <rect x={170} y={-12} width={740} height={24} fill="none" stroke={COLORS.white} strokeWidth={4} />
              </g>
            ) : null}
            {bars > 0 ? (
              <g opacity={bars}>
                <rect x={180} y={820} width={720} height={250} rx={20} fill={COLORS.white} />
                {(() => {
                  let x = 220;
                  return BARS.map((b, i) => {
                    const el = <rect key={i} x={x} y={845} width={b.w * bars} height={200} fill={b.c} />;
                    x += b.w + 22;
                    return el;
                  });
                })()}
                {f >= beep ? (
                  <line x1={170} x2={910} y1={945 + Math.sin(f / 2) * 60} y2={945 + Math.sin(f / 2) * 60} stroke={COLORS.danger} strokeWidth={8} />
                ) : null}
              </g>
            ) : null}
          </svg>
          {beepP > 0 ? (
            <div style={{ position: "absolute", left: 790, top: 770, transform: `translate(-50%, -50%) scale(${beepP}) rotate(10deg)`, backgroundColor: COLORS.danger, color: COLORS.white, fontFamily: FONT, fontWeight: 900, fontSize: 64, padding: "10px 30px", borderRadius: 40 }}>
              BEEP!
            </div>
          ) : null}
        </AbsoluteFill>
      ) : null}

      <WhiteFlash at={[beep]} strength={0.3} />
      <Headline from={worse} to={telling} size={88}>
        <Accent color={COLORS.danger}>WORSE</Accent> than you
      </Headline>
      <Headline from={telling} to={doesnt} size={76}>
        …at telling colors <Accent>apart</Accent>
      </Headline>
      <Headline from={doesnt} to={scans} size={76}>
        It doesn&apos;t <Accent color={COLORS.orange}>mix</Accent> colors
      </Headline>
      <Headline from={scans} to={barcode} size={84}>
        It <Accent>scans</Accent> them
      </Headline>
      <Headline from={barcode} to={beep} size={84}>
        Like a <Accent>barcode</Accent>
      </Headline>
      <Headline from={beep} size={110}>
        <Accent color={COLORS.danger}>BEEP!</Accent>
      </Headline>
    </AbsoluteFill>
  );
};

/* 7. Its eyes or yours? Comment. Now. */
export const OutroScene: React.FC = () => {
  const f = useCurrentFrame();
  const { question, comment, now } = BEATS.outro;
  const shake = f >= now ? Math.sin((f - now) * 2) * 8 * Math.exp(-(f - now) / 8) : 0;
  return (
    <AbsoluteFill>
      <EyesFaceOff cones={[-100, -100, -100]} shrimpIn={1} twelve={-100} />
      <div style={{ position: "absolute", left: 540, top: 740, transform: `translate(-50%, -50%) scale(${Math.min(pop(f, 4, 11), 1.2)})`, fontFamily: FONT, fontWeight: 900, fontSize: 80, color: COLORS.gold }}>
        VS
      </div>
      <Headline from={question} size={80}>
        Its eyes or <Accent>yours</Accent>? 👇
      </Headline>
      {f >= comment ? (
        <div style={{ position: "absolute", left: 540, top: 1110, transform: `translate(calc(-50% + ${shake}px), -50%) scale(${Math.min(pop(f, comment, 10), 1.2) * (f >= now ? 1 + 0.06 * Math.sin(f / 2) : 1)})`, backgroundColor: COLORS.orange, color: COLORS.bg, fontFamily: FONT, fontWeight: 900, fontSize: 52, padding: "12px 36px", borderRadius: 50 }}>
          COMMENT NOW 👇
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
