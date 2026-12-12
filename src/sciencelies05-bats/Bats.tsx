import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Composition, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT, FPS, HEIGHT, WIDTH, easeInOut, tween } from "../hielo/theme";
import { CutFlash } from "../series/CutFlash";
import { FilmLook } from "../series/FilmLook";
import { ImpactEmoji } from "../series/ImpactEmoji";
import { IMPACT, SERIES_COLORS } from "../series/layout";
import { hookAppear } from "../series/loop";
import { bounceIn, shakeAt } from "../series/motion";
import { SeriesBadge } from "../series/SeriesBadge";
import { SeriesMusic, SeriesSfx } from "../series/Sfx";
import { FontGate } from "../series/three";
import { WordCaptions, WordColor, keywordFrames } from "../series/WordCaptions";
import { A, CATCH, FOLLOW, IMPACTS, LOOP_LOCK, S, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { World } from "./World";

const NARRATION = "bats.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "sciencelies05-bats" };
};

export const BatsComposition = () => (
  <Composition
    id="ScienceLies05Bats"
    component={BatsVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const wordColor: WordColor = (w) =>
  /^(lie|blind|insulting)$/.test(w)
    ? SERIES_COLORS.red
    : /^(sound|echoes|3d|map)$/.test(w)
      ? "#5CF2FF"
      : /^(scream|moth|darkness)$/.test(w)
        ? SERIES_COLORS.orange
        : null;
const KEYS = new Set([
  "bats", "science", "five", "last", "insane", "working", "eyes", "better", "dark",
  "superpower", "hunt", "high-pitched", "can't", "hear", "bounce", "catch", "total",
  "follow", "six", "remember",
]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);
const WHOOSHES = [S.eyes, S.split, S.superpower, S.scream, S.echo, S.outro, S.flyHome, FOLLOW.in, CATCH - 10];
const STAMP = A.bat + 5;

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };
const outlined = (px: number, color = "#FFFFFF"): React.CSSProperties => ({
  color,
  WebkitTextStroke: `${px}px #000`,
  paintOrder: "stroke fill",
});

/** 😤 beside the 3D hook: on screen at frame 0, and grows back for the loop. */
const HookEmoji: React.FC = () => {
  const f = useCurrentFrame();
  const appear = hookAppear(f, TOTAL, 22);
  let scale: number;
  if (appear !== undefined) scale = appear / 1.093;
  else if (f < A.blind) scale = f < 5 ? 1 : Math.min(1, (A.blind - f) / 5);
  else return null;
  const t = appear !== undefined ? f - TOTAL : f;
  return (
    <div
      style={{
        position: "absolute",
        left: 800,
        top: IMPACT.centerY - 270,
        fontSize: 130,
        lineHeight: 1,
        transform: `scale(${scale}) rotate(${12 + 6 * Math.sin(t * 0.15)}deg)`,
        filter: "drop-shadow(0 8px 0 rgba(0,0,0,0.3))",
      }}
    >
      😤
    </div>
  );
};

/** "Blind as a bat" quote that gets stamped LIE. */
const BlindQuote: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.blind || f >= S.eyes) return null;
  const p = bounceIn(f, A.blind);
  const out = Math.min(1, (S.eyes - f) / 5);
  const s = f >= STAMP ? f - STAMP : -1;
  const stampScale = s < 0 ? 0 : s < 5 ? 2.4 - 1.4 * (s / 5) ** 2 : 1 + 0.06 * Math.sin(s * 0.9) * Math.exp(-s / 5);
  const ring = s >= 0 && s < 14 ? s / 14 : -1;
  return (
    <div
      style={{
        position: "absolute",
        left: 110,
        top: 380,
        width: 780,
        transform: `scale(${(0.3 + 0.7 * p) * out}) rotate(-3deg)`,
      }}
    >
      <div
        style={{
          padding: "34px 30px",
          background: "#FFFDF4",
          border: "8px solid #000",
          borderRadius: 30,
          boxShadow: "0 14px 0 rgba(0,0,0,0.35)",
          textAlign: "center",
          ...bold,
          fontSize: 84,
          color: "#1A1020",
          lineHeight: 1.05,
          whiteSpace: "nowrap",
        }}
      >
        “Blind as a bat”
      </div>
      {s >= 0 && (
        <div
          style={{
            position: "absolute",
            left: 340,
            right: -70,
            top: 150,
            display: "flex",
            justifyContent: "center",
          }}
        >
          {ring >= 0 && (
            <div
              style={{
                position: "absolute",
                width: 420 + 260 * ring,
                height: 170 + 120 * ring,
                top: -ring * 60,
                border: `${12 * (1 - ring)}px solid ${SERIES_COLORS.red}`,
                borderRadius: 30,
                opacity: 0.8 * (1 - ring),
              }}
            />
          )}
          <div
            style={{
              padding: "6px 46px 0",
              border: `14px solid ${SERIES_COLORS.red}`,
              borderRadius: 26,
              ...bold,
              fontSize: 150,
              lineHeight: 1,
              letterSpacing: 8,
              color: SERIES_COLORS.red,
              transform: `scale(${stampScale}) rotate(-12deg)`,
              background: "rgba(255,255,255,0.15)",
              backgroundImage:
                "repeating-linear-gradient(-35deg, rgba(255,255,255,0.18) 0 3px, transparent 3px 12px)",
              textShadow: "0 4px 0 rgba(110,0,10,0.35)",
            }}
          >
            LIE
          </div>
        </div>
      )}
    </div>
  );
};

const TAG_SHRINK = A.insane + 14;
const TAG_FLY = CATCH - 12;

/** "🤯 last fact ↓": pops up, waits in a corner, then flies in and bursts on the catch. */
const LastFactTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.last) return null;
  // Big spot (top-left of the pill) and the small corner spot under the badge.
  const big = { x: 250, y: 990, s: 1 };
  const corner = { x: 66, y: 262, s: 0.52 };
  const center = { x: 300, y: 1060, s: 1.25 };
  const sparkles = (k: number) => (
    <div style={{ position: "absolute", left: 520, top: 1100 }}>
      {Array.from({ length: 14 }, (_, i) => {
        const ang = (i / 14) * Math.PI * 2 + 0.3;
        const d = 60 + 380 * (1 - (1 - k) ** 2);
        const size = i % 2 ? 70 : 54;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: Math.cos(ang) * d - size / 2,
              top: Math.sin(ang) * d - size / 2,
              fontSize: size,
              lineHeight: 1,
              opacity: 1 - k,
              transform: `scale(${1.3 - 0.8 * k}) rotate(${i * 40 + k * 180}deg)`,
            }}
          >
            {i % 3 === 0 ? "✨" : i % 3 === 1 ? "⭐" : "💥"}
          </div>
        );
      })}
    </div>
  );
  if (f >= CATCH) {
    const k = (f - CATCH) / 24;
    if (k >= 1) return null;
    const pop = Math.max(0, 1 - (f - CATCH) / 6);
    return (
      <>
        {pop > 0 && (
          <div
            style={{
              position: "absolute",
              left: center.x,
              top: center.y,
              transformOrigin: "50% 50%",
              transform: `scale(${center.s * (1 + 0.8 * (1 - pop))})`,
              opacity: pop,
            }}
          >
            <Pill />
          </div>
        )}
        {sparkles(k)}
      </>
    );
  }
  let x: number;
  let y: number;
  let s: number;
  if (f < TAG_SHRINK) {
    const p = bounceIn(f, A.last);
    ({ x, y } = big);
    s = 0.2 + 0.8 * p;
  } else if (f < TAG_FLY) {
    const k = tween(f, TAG_SHRINK, 12, easeInOut);
    x = big.x + (corner.x - big.x) * k;
    y = big.y + (corner.y - big.y) * k;
    s = big.s + (corner.s - big.s) * k;
  } else {
    const k = tween(f, TAG_FLY, 10, easeInOut);
    x = corner.x + (center.x - corner.x) * k;
    y = corner.y + (center.y - corner.y) * k;
    s = corner.s + (center.s - corner.s) * k;
  }
  const wob = Math.sin(f * 0.2) * 3;
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${s}) rotate(${-4 + wob}deg)` }}>
      <Pill arrowBob={Math.sin(f * 0.3) * 6} />
    </div>
  );
};

const Pill: React.FC<{ arrowBob?: number }> = ({ arrowBob = 0 }) => (
  <div
    style={{
      padding: "16px 32px",
      background: SERIES_COLORS.yellow,
      border: "7px solid #000",
      borderRadius: 60,
      fontSize: 62,
      color: "#000",
      ...bold,
      boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
      whiteSpace: "nowrap",
      display: "inline-block",
    }}
  >
    🤯 last fact <span style={{ display: "inline-block", transform: `translateY(${arrowBob}px)` }}>↓</span>
  </div>
);

/** One view of the night forest (540 wide), drawn twice for the split screen. */
const ForestView: React.FC<{ f: number }> = ({ f }) => {
  const trees = [
    [40, 1080, 260], [150, 1180, 340], [300, 1040, 240], [420, 1150, 320], [520, 1090, 260],
    [90, 1380, 420], [470, 1400, 440],
  ];
  const mothX = 270 + 60 * Math.sin(f * 0.12);
  const mothY = 900 + 40 * Math.sin(f * 0.2);
  const flap = Math.abs(Math.sin(f * 0.9));
  return (
    <svg width={540} height={1920} viewBox="0 0 540 1920">
      <defs>
        <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#13104A" />
          <stop offset="0.55" stopColor="#3B2C8C" />
          <stop offset="1" stopColor="#1C4A5A" />
        </linearGradient>
        <radialGradient id="nmoon">
          <stop offset="0" stopColor="#FFF6D2" />
          <stop offset="0.5" stopColor="#FFF6D2" stopOpacity="0.4" />
          <stop offset="1" stopColor="#FFF6D2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={540} height={1920} fill="url(#nsky)" />
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={(i * 137) % 540} cy={80 + ((i * 251) % 800)} r={2 + (i % 3)} fill="#FFFFFF" opacity={0.8} />
      ))}
      <circle cx={380} cy={420} r={190} fill="url(#nmoon)" />
      <circle cx={380} cy={420} r={90} fill="#FFF6D2" />
      <rect y={1300} width={540} height={620} fill="#163C48" />
      {trees.map(([x, y, h], i) => (
        <g key={i}>
          <rect x={x - 10} y={y} width={20} height={h * 0.35} fill="#4A2E3A" />
          <polygon points={`${x},${y - h} ${x - h * 0.33},${y + 10} ${x + h * 0.33},${y + 10}`} fill="#1E7C74" stroke="#0B3A40" strokeWidth={4} />
          <polygon points={`${x},${y - h * 1.25} ${x - h * 0.24},${y - h * 0.45} ${x + h * 0.24},${y - h * 0.45}`} fill="#28948A" stroke="#0B3A40" strokeWidth={4} />
        </g>
      ))}
      {/* the moth */}
      <g transform={`translate(${mothX} ${mothY})`}>
        <ellipse cx={-26} cy={0} rx={30} ry={30 * flap + 4} fill="#FFE9B0" stroke="#000" strokeWidth={4} />
        <ellipse cx={26} cy={0} rx={30} ry={30 * flap + 4} fill="#FFE9B0" stroke="#000" strokeWidth={4} />
        <ellipse cx={0} cy={0} rx={9} ry={24} fill="#B88A4E" stroke="#000" strokeWidth={4} />
      </g>
      {/* fireflies */}
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx={(i * 71 + f * 1.5) % 540} cy={1200 + ((i * 97) % 300)} r={7} fill="#F9FF8A" opacity={0.5 + 0.5 * Math.sin(f * 0.3 + i)} />
      ))}
    </svg>
  );
};

/** Split screen on "see better than you in the dark": dim blurry human view vs clear bat view. */
const SplitScreen: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.split || f >= S.superpower) return null;
  const k = tween(f, S.split, 9);
  const label = (text: string, p: number): React.ReactNode => (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1010,
        textAlign: "center",
        transform: `scale(${0.3 + 0.7 * p})`,
      }}
    >
      <span
        style={{
          display: "inline-block",
          padding: "10px 26px",
          borderRadius: 40,
          background: "#000",
          border: "5px solid #FFF",
          ...bold,
          fontSize: 56,
          color: "#FFF",
        }}
      >
        {text}
      </span>
    </div>
  );
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, top: 0, width: 540, height: 1920, overflow: "hidden", transform: `translateX(${-(1 - k) * 540}px)` }}>
        <div style={{ filter: "blur(10px) brightness(0.3) saturate(0.35)", transform: "scale(1.05)" }}>
          <ForestView f={f} />
        </div>
        {label("YOU 😵", bounceIn(f, S.split + 6))}
      </div>
      <div style={{ position: "absolute", left: 540, top: 0, width: 540, height: 1920, overflow: "hidden", transform: `translateX(${(1 - k) * 540}px)` }}>
        <div style={{ filter: "brightness(1.3) saturate(1.35) contrast(1.08)" }}>
          <ForestView f={f} />
        </div>
        <div style={{ position: "absolute", top: 0, right: 140, left: 0 }}>{label("BAT 🦇", bounceIn(f, S.split + 10))}</div>
      </div>
      <div style={{ position: "absolute", left: 534, top: 0, width: 12, height: 1920 * k, background: "#FFFFFF", boxShadow: "0 0 18px rgba(0,0,0,0.6)" }} />
      <div
        style={{
          position: "absolute",
          left: 540 - 62,
          top: 1180,
          width: 124,
          height: 124,
          borderRadius: 62,
          background: SERIES_COLORS.red,
          border: "7px solid #FFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...bold,
          fontSize: 54,
          color: "#FFF",
          transform: `scale(${bounceIn(f, S.split + 8)})`,
        }}
      >
        VS
      </div>
    </AbsoluteFill>
  );
};

/** Frequency meter: your hearing stops at 20 kHz, the bat call goes way past it. */
const HzMeter: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.high - 2 || f >= S.echo) return null;
  const p = bounceIn(f, A.high - 2);
  const out = Math.min(1, (S.echo - f) / 5);
  const fill = tween(f, A.high + 4, 18);
  const W = 720;
  const limit = (20 / 120) * W;
  return (
    <div style={{ position: "absolute", left: 90, top: 1000, width: W, transform: `scale(${(0.3 + 0.7 * p) * out})`, transformOrigin: "0 50%" }}>
      <div style={{ position: "relative", height: 70, background: "#1A1033", border: "7px solid #000", borderRadius: 40, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 92}%`, background: "linear-gradient(90deg, #5CF2FF, #FF7FD8)" }} />
      </div>
      <div style={{ position: "absolute", left: limit - 5, top: -24, width: 10, height: 118, background: SERIES_COLORS.red, border: "3px solid #000" }} />
      <div style={{ position: "absolute", left: limit - 110, top: 100, width: 220, textAlign: "center", ...bold, fontSize: 40, ...outlined(8), whiteSpace: "nowrap" }}>
        👂 20 kHz
      </div>
      <div
        style={{
          position: "absolute",
          left: W * 0.92 * fill - 150,
          top: 100,
          width: 230,
          textAlign: "center",
          ...bold,
          fontSize: 40,
          ...outlined(8, "#5CF2FF"),
          whiteSpace: "nowrap",
          opacity: fill > 0.3 ? 1 : 0,
        }}
      >
        🦇 110 kHz
      </div>
    </div>
  );
};

/** TikTok-style "Follow +" pill at ~70 %: slides in, pulses twice, gets tapped, slides out. */
const FollowButton: React.FC = () => {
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
    <div style={{ position: "absolute", left: x, top: 1000 }}>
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
        Science Lies #6 coming <span style={{ WebkitTextStroke: 0 }}>👀</span>
      </div>
    </div>
  );
};

/** A tiny "#6 ⏳" icon floats by in the outro. */
const SixIcon: React.FC = () => {
  const f = useCurrentFrame();
  const from = A.miss - 6;
  const to = A.andR + 8;
  if (f < from || f >= to) return null;
  const k = (f - from) / (to - from);
  const inP = bounceIn(f, from);
  const out = Math.min(1, (to - f) / 6);
  return (
    <div
      style={{
        position: "absolute",
        left: 110 + 520 * k,
        top: 1010 + 30 * Math.sin(f * 0.25),
        padding: "12px 26px",
        borderRadius: 40,
        background: "#FFFFFF",
        border: "6px solid #000",
        boxShadow: "0 8px 0 rgba(0,0,0,0.3)",
        ...bold,
        fontSize: 58,
        color: "#000",
        transform: `scale(${(0.3 + 0.7 * inP) * out}) rotate(${8 * Math.sin(f * 0.18)}deg)`,
        whiteSpace: "nowrap",
      }}
    >
      #6 ⏳
    </div>
  );
};

/** Scene 5 goes dark: a soft vignette on top of the dimmed 3D lights. */
const Darkness: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.they2 - 6 || f >= S.outro) return null;
  const k = tween(f, A.they2 - 6, 14) * (1 - tween(f, S.outro - 4, 4));
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at 55% 55%, rgba(0,0,0,0) 30%, rgba(0,0,10,0.75) 85%)",
        opacity: k,
        pointerEvents: "none",
      }}
    />
  );
};

const BatsVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const { x, y } = shakeAt(f, IMPACTS);
  return (
    <AbsoluteFill style={{ background: "#1B1450" }}>
      <FilmLook grade={false} grain={0.05}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={0.8} camera={{ fov: 34, position: [0, 1.55, 8.2], near: 0.1, far: 300 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          <Darkness />
          <SplitScreen />
          <HookEmoji />
          <BlindQuote />
          <HzMeter />
          <ImpactEmoji emoji="👀" from={A.working} to={S.split} />
          <ImpactEmoji emoji="⚡" from={A.superpower} to={A.hunt} />
          <ImpactEmoji emoji="🔊" from={A.hunt} to={S.scream} />
          <ImpactEmoji emoji="😱" from={A.scream} to={A.high} />
          <ImpactEmoji emoji="🙉" from={A.cant} to={S.echo} />
          <ImpactEmoji emoji="🗺️" from={A.map3d} to={A.they2} />
          <ImpactEmoji emoji="🌑" from={A.total} to={S.outro} />
          <CutFlash at={[S.split, S.superpower, S.outro]} />
        </AbsoluteFill>
      </FilmLook>
      <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} />
      <FollowButton />
      <SixIcon />
      <LastFactTag />
      <SeriesBadge episode={5} stampAt={A.science} />
      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={WHOOSHES} pops={[...POPS, STAMP, FOLLOW.tap, CATCH]} />
      <Sequence name="Stamp" from={STAMP} durationInFrames={6}>
        <Audio src={staticFile("sfx/pop.wav")} volume={0.35} />
      </Sequence>
      <SeriesMusic src="music/bats-bgm.wav" />
    </AbsoluteFill>
  );
};
