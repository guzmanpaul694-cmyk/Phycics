import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FONT, FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import { CutFlash } from "../series/CutFlash";
import { ImpactEmoji } from "../series/ImpactEmoji";
import { SERIES_COLORS } from "../series/layout";
import { bounceIn, shakeAt } from "../series/motion";
import { SeriesBadge } from "../series/SeriesBadge";
import { SeriesSfx } from "../series/Sfx";
import { FontGate } from "../series/three";
import { WordColor, WordCaptions, keywordFrames } from "../series/WordCaptions";
import { A, IMPACTS, LOOP_LOCK, S, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { World } from "./World";

const NARRATION = "sky.mp3";
type Props = Record<string, unknown>;

/** Duration = narration length exactly (26.75 s -> 803 frames). */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "sciencelies01-sky" };
};

export const SkyComposition = () => (
  <Composition
    id="ScienceLies01Sky"
    component={SkyVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const skyColor: WordColor = (w) =>
  /^(blue|sky)$/.test(w)
    ? SERIES_COLORS.sky
    : /^lie$/.test(w)
      ? SERIES_COLORS.red
      : /^(red|reds)$/.test(w)
        ? "#FF4A1C"
        : /^(sunset|oranges)$/.test(w)
          ? SERIES_COLORS.orange
          : null;
const KEYS = new Set([
  "ocean", "science", "number", "one", "real", "reason", "wilder", "sunlight", "every",
  "color", "mixed", "air", "tiny", "molecules", "bounce", "all", "way", "more", "look",
  "up", "flying", "straight", "crosses", "much", "scattered", "away", "remember",
]);
const POPS = keywordFrames(TOKENS, skyColor, KEYS);
const WHOOSHES = [S.sun, S.air, S.person, S.sunset, S.loop];

const outline = (px: number): React.CSSProperties => ({
  WebkitTextStroke: `${px}px #000`,
  paintOrder: "stroke fill",
  fontFamily: FONT,
  fontWeight: 900,
});

/** Scene 1: "the ocean is a mirror" arrow that gets crossed out. */
const MirrorArrow: React.FC = () => {
  const f = useCurrentFrame();
  const inLoop = f >= TOTAL - 24;
  if (!inLoop && f >= A.real) return null;
  const t = inLoop ? f - TOTAL : f;
  const p = Math.min(1, Math.max(0, 0.6 + t / 40));
  const out = inLoop ? 1 : Math.min(1, (A.real - f) / 6);
  const x = f >= A.ocean && !inLoop ? bounceIn(f, A.ocean) : 0;
  // Path from the sea up into the sky.
  const d = "M 250 1700 C 150 1500, 190 1200, 300 1000";
  const L = 760;
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <svg width={1080} height={1920}>
        <path d={d} fill="none" stroke="#000" strokeWidth={34} strokeLinecap="round" strokeDasharray={`${L * p} ${L}`} />
        <path
          d={d}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={20}
          strokeLinecap="round"
          strokeDasharray={`${L * p} ${L}`}
        />
        {p > 0.55 && (
          <g transform={`translate(300 1000) rotate(-35) scale(${Math.min(1, (p - 0.55) * 8)})`}>
            <polygon points="0,-58 -46,22 46,22" fill="#000" transform="scale(1.25)" />
            <polygon points="0,-58 -46,22 46,22" fill="#FFFFFF" />
          </g>
        )}
      </svg>
      <div style={{ position: "absolute", left: 90, top: 1740, fontSize: 110 }}>🌊</div>
      {x > 0 && (
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 1180,
            fontSize: 300,
            lineHeight: 1,
            transform: `scale(${2.2 - 1.2 * x}) rotate(${-12 + 12 * x}deg)`,
            opacity: Math.min(1, x * 3),
            filter: "drop-shadow(0 10px 0 rgba(0,0,0,0.35))",
          }}
        >
          ❌
        </div>
      )}
    </AbsoluteFill>
  );
};

/** "🤯 real reason ↓" tag on "wilder". */
const RealReasonTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.wilder || f >= S.sun + 4) return null;
  const p = bounceIn(f, A.wilder);
  return (
    <div
      style={{
        position: "absolute",
        left: 250,
        top: 960,
        padding: "16px 30px",
        background: SERIES_COLORS.yellow,
        border: "7px solid #000",
        borderRadius: 60,
        fontSize: 64,
        color: "#000",
        ...outline(0),
        transform: `scale(${0.2 + 0.8 * p}) rotate(${-5 + 3 * Math.sin(f * 0.2)}deg)`,
        boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
        whiteSpace: "nowrap",
      }}
    >
      🤯 real reason ↓
    </div>
  );
};

/** Scene 2: the sun's white beam fans into a rainbow, then mixes back. */
const RAINBOW = ["#FF2E3A", "#FF8A1F", "#FFE600", "#3BDB4A", "#2FA8FF", "#3B4BFF", "#B04BFF"];
const SpectrumFan: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.every - 4 || f >= S.air) return null;
  const draw = tween(f, A.every - 4, 10);
  const spread = tween(f, A.color - 2, 10) * (1 - tween(f, A.mixed, 12));
  const O = { x: 330, y: 1470 };
  const S0 = { x: 470, y: 1290 };
  const ox = S0.x + (O.x - S0.x) * draw;
  const oy = S0.y + (O.y - S0.y) * draw;
  const len = 700;
  const base = Math.atan2(O.y - S0.y, O.x - S0.x); // beam direction
  const bands = RAINBOW.map((c, i) => {
    const a = base + (i - 3) * 0.1 * spread;
    const w = 0.05;
    const p1 = [O.x + Math.cos(a - w) * len, O.y + Math.sin(a - w) * len];
    const p2 = [O.x + Math.cos(a + w) * len, O.y + Math.sin(a + w) * len];
    return <polygon key={c} points={`${O.x},${O.y} ${p1} ${p2}`} fill={c} opacity={spread} />;
  });
  const white = 1 - spread;
  const end = [O.x + Math.cos(base) * len, O.y + Math.sin(base) * len];
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        <line x1={S0.x} y1={S0.y} x2={ox} y2={oy} stroke="#FFF8C8" strokeWidth={60} strokeLinecap="round" opacity={0.5} />
        <line x1={S0.x} y1={S0.y} x2={ox} y2={oy} stroke="#FFFFFF" strokeWidth={26} strokeLinecap="round" />
        {draw >= 1 && bands}
        {draw >= 1 && (
          <line x1={O.x} y1={O.y} x2={end[0]} y2={end[1]} stroke="#FFFFFF" strokeWidth={26 + 30 * spread} opacity={white} strokeLinecap="round" />
        )}
        {draw >= 1 && <circle cx={O.x} cy={O.y} r={26 + 6 * Math.sin(f * 0.6)} fill="#FFFFFF" />}
      </svg>
    </AbsoluteFill>
  );
};

/** Little sparkle burst on the sun's wink. */
const WinkSparkle: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - A.has;
  if (t < 0 || t > 16) return null;
  const s = Math.sin((t / 16) * Math.PI);
  return (
    <div style={{ position: "absolute", left: 640, top: 930, fontSize: 120, transform: `scale(${s * 1.3}) rotate(${t * 8}deg)` }}>
      ✨
    </div>
  );
};

const SkyVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const { x, y } = shakeAt(f, IMPACTS);
  return (
    <AbsoluteFill style={{ background: "#56B9FF" }}>
      <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
        <FontGate>
        <ThreeCanvas width={WIDTH} height={HEIGHT} flat camera={{ fov: 34, position: [0, 1.2, 10], near: 0.1, far: 1200 }}>
          <World f={f} />
        </ThreeCanvas>
        </FontGate>
        <MirrorArrow />
        <SpectrumFan />
        <WinkSparkle />
        <RealReasonTag />
        <ImpactEmoji emoji="🌈" from={A.every} to={S.air - 2} />
        <ImpactEmoji emoji="💙" from={A.bounce} to={A.way} />
        <ImpactEmoji emoji="👀" from={A.blue3} to={S.sunset - 2} />
        <ImpactEmoji emoji="🌅" from={A.sunset} to={A.crosses + 30} />
        <CutFlash at={[S.sun, S.air, S.person, S.sunset]} />
      </AbsoluteFill>
      <WordCaptions tokens={TOKENS} colorFor={skyColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} />
      <SeriesBadge episode={1} />
      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={WHOOSHES} pops={POPS} />
    </AbsoluteFill>
  );
};
