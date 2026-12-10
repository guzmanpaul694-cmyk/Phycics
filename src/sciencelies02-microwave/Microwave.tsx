import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Composition, staticFile, useCurrentFrame } from "remotion";
import { FONT, FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import { PopText } from "../metal/text";
import { CutFlash } from "../series/CutFlash";
import { FilmLook } from "../series/FilmLook";
import { ImpactEmoji } from "../series/ImpactEmoji";
import { IMPACT, SERIES_COLORS } from "../series/layout";
import { bounceIn, shakeAt } from "../series/motion";
import { SeriesBadge } from "../series/SeriesBadge";
import { SeriesMusic, SeriesSfx } from "../series/Sfx";
import { FontGate } from "../series/three";
import { WordCaptions, WordColor, keywordFrames } from "../series/WordCaptions";
import { A, IMPACTS, LOOP_LOCK, S, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { World } from "./World";

const NARRATION = "microwave.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "sciencelies02-microwave" };
};

export const MicrowaveComposition = () => (
  <Composition
    id="ScienceLies02Microwave"
    component={MicrowaveVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const wordColor: WordColor = (w) =>
  /^(lie|cold)$/.test(w)
    ? SERIES_COLORS.red
    : /^(water|microwaves?)$/.test(w)
      ? "#5CE1FF"
      : /^heat$/.test(w)
        ? SERIES_COLORS.orange
        : null;
const KEYS = new Set([
  "cook", "inside", "science", "number", "two", "trick", "only", "centimeters", "surface",
  "shake", "crazy", "shaking", "middle", "slowly", "creeps", "inward", "center", "ice",
  "stir", "rest", "minute", "remember",
]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);
const WHOOSHES = [S.cutaway, S.molecules, S.creep, S.thermal, S.loop];

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };

/** "🎁 trick at the end" tag on "Stay for the trick". */
const TrickTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.stay || f >= S.cutaway + 2) return null;
  const p = bounceIn(f, A.stay);
  return (
    <div
      style={{
        position: "absolute",
        left: 230,
        top: 935,
        padding: "16px 30px",
        background: SERIES_COLORS.yellow,
        border: "7px solid #000",
        borderRadius: 60,
        fontSize: 62,
        color: "#000",
        ...bold,
        transform: `scale(${0.2 + 0.8 * p}) rotate(${-4 + 3 * Math.sin(f * 0.2)}deg)`,
        boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
        whiteSpace: "nowrap",
      }}
    >
      🎁 trick at the end
    </div>
  );
};

/** Ruler that slides in under the soup and measures the thin ring. */
const Ruler: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.two2 - 6 || f >= S.molecules) return null;
  const p = bounceIn(f, A.two2 - 6);
  const x = 60 - (1 - p) * 500;
  const brk = tween(f, A.centimeters - 4, 10);
  return (
    <div style={{ position: "absolute", left: x, top: 1335, width: 560 }}>
      <svg width={560} height={230}>
        <rect x={6} y={90} width={540} height={92} rx={14} fill="#FFD84A" stroke="#000" strokeWidth={7} />
        {Array.from({ length: 28 }, (_, i) => (
          <line key={i} x1={26 + i * 19} y1={96} x2={26 + i * 19} y2={i % 5 === 0 ? 140 : 120} stroke="#000" strokeWidth={4} />
        ))}
        {/* bracket over the first 2 cm */}
        <g opacity={brk}>
          <path d={`M 26 80 L 26 60 L ${26 + 19 * 10 * brk} 60 L ${26 + 19 * 10 * brk} 80`} fill="none" stroke="#FF2E3A" strokeWidth={9} />
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          left: 250,
          top: -10,
          fontSize: 84,
          color: SERIES_COLORS.yellow,
          WebkitTextStroke: "16px #000",
          paintOrder: "stroke fill",
          ...bold,
          transform: `scale(${0.3 + 0.7 * brk}) rotate(-4deg)`,
          opacity: brk > 0 ? 1 : 0,
        }}
      >
        ~2 cm
      </div>
    </div>
  );
};

/** Snail crawling slowly toward the centre. */
const Snail: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.warms - 6 || f >= S.thermal) return null;
  const p = bounceIn(f, A.warms - 6);
  const x = 760 - (f - A.warms) * 2.6;
  const bob = Math.sin(f * 0.35) * 6;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 1390 + bob,
        fontSize: 150,
        transform: `scale(${p}) scaleX(1)`,
        filter: "drop-shadow(0 10px 0 rgba(0,0,0,0.25))",
      }}
    >
      🐌
    </div>
  );
};

/** Thermal-camera HUD: corner brackets, REC dot, temperature scale and readout. */
const ThermalHud: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.thermal || f >= S.loop) return null;
  const mix = tween(f, A.stir + 6, 56);
  const temp = Math.round(4 + (62 - 4) * mix);
  const corner = (l: number, t: number, sx: number, sy: number) => (
    <path
      d={`M ${l} ${t + sy * 90} L ${l} ${t} L ${l + sx * 90} ${t}`}
      fill="none"
      stroke="#FFFFFF"
      strokeWidth={10}
      strokeLinecap="round"
    />
  );
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {corner(70, 300, 1, 1)}
        {corner(930, 300, -1, 1)}
        {corner(70, 1500, 1, -1)}
        {corner(930, 1500, -1, -1)}
        <circle cx={500} cy={1170} r={34} fill="none" stroke="#FFFFFF" strokeWidth={6} />
        <line x1={440} y1={1170} x2={560} y2={1170} stroke="#FFFFFF" strokeWidth={5} />
        <line x1={500} y1={1110} x2={500} y2={1230} stroke="#FFFFFF" strokeWidth={5} />
      </svg>
      <div style={{ position: "absolute", left: 100, top: 1420, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 30, height: 30, borderRadius: 15, background: "#FF2E3A", opacity: Math.sin(f * 0.3) > 0 ? 1 : 0.3 }} />
        <div style={{ ...bold, fontSize: 46, color: "#FFFFFF", WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>THERMAL</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 560,
          top: 1105,
          ...bold,
          fontSize: 78,
          color: mix < 0.5 ? "#5CE1FF" : SERIES_COLORS.orange,
          WebkitTextStroke: "14px #000",
          paintOrder: "stroke fill",
        }}
      >
        {temp}°C
      </div>
    </AbsoluteFill>
  );
};

/** Kitchen timer counting to 1:00 on "rest for a minute". */
const Timer: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.rest - 4 || f >= S.loop) return null;
  const p = bounceIn(f, A.rest - 4);
  const secs = Math.round(60 * tween(f, A.rest, A.minute + 10 - A.rest, (x) => x));
  const ring = secs / 60;
  return (
    <div
      style={{
        position: "absolute",
        left: 640,
        top: 1150,
        width: 250,
        height: 250,
        transform: `scale(${p}) rotate(${Math.sin(f * 0.5) * (secs >= 60 ? 8 : 2)}deg)`,
      }}
    >
      <svg width={250} height={250}>
        <circle cx={125} cy={125} r={112} fill="#FFFFFF" stroke="#000" strokeWidth={9} />
        <circle
          cx={125}
          cy={125}
          r={92}
          fill="none"
          stroke="#FF8A1F"
          strokeWidth={22}
          strokeDasharray={`${ring * 578} 578`}
          transform="rotate(-90 125 125)"
          strokeLinecap="round"
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...bold, fontSize: 70 }}>
        {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
      </div>
    </div>
  );
};

const background = (f: number) => {
  if (f >= S.thermal && f < S.loop) return "linear-gradient(180deg, #8F7BFF 0%, #FF8FD0 100%)";
  return "linear-gradient(180deg, #BDF3D8 0%, #FFEBA6 100%)";
};

const MicrowaveVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  let { x, y } = shakeAt(f, IMPACTS);
  if (f >= A.stays && f < A.trick2) {
    // shiver on "ice cold"
    x += 5 * Math.sin(f * 2.9);
    y += 3 * Math.cos(f * 3.7);
  }
  return (
    <AbsoluteFill style={{ background: background(f) }}>
      <FilmLook grade={false} grain={0.05}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={0.8} camera={{ fov: 34, position: [1, 2.6, 10.6], near: 0.1, far: 300 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          <TrickTag />
          <Ruler />
          <Snail />
          <ThermalHud />
          <Timer />
          <PopText from={A.shaking} to={S.creep} top={IMPACT.centerY - 110} size={104} color={SERIES_COLORS.orange}>
            SHAKING = HEAT 🔥
          </PopText>
          <PopText from={A.slowly} to={S.thermal} top={IMPACT.centerY - 110} size={110} color={SERIES_COLORS.yellow}>
            SLOWLY... 🐌
          </PopText>
          <ImpactEmoji emoji="📏" from={A.only} to={S.molecules - 2} />
          <ImpactEmoji emoji="🥶" from={A.ice} to={A.trick2} />
          <ImpactEmoji emoji="🥄" from={A.stir} to={S.loop - 1} />
          <CutFlash at={[S.cutaway, S.molecules, S.creep, S.thermal, S.loop]} />
        </AbsoluteFill>
      </FilmLook>
      <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} />
      <SeriesBadge episode={2} />
      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={WHOOSHES} pops={POPS} />
      <SeriesMusic src="music/microwave-bgm.wav" />
    </AbsoluteFill>
  );
};
