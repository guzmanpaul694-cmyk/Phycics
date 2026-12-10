import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Composition, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT, FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import { PopText } from "../metal/text";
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
import { A, ERUPT, IMPACTS, LOOP_LOCK, S, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { World } from "./World";

const NARRATION = "mentos.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "sciencelies04-mentos" };
};

export const MentosComposition = () => (
  <Composition
    id="ScienceLies04Mentos"
    component={MentosVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const MINT = "#2EF2B5";
const CARAMEL = "#FFA53A";
const wordColor: WordColor = (w) =>
  /^(chemical|reaction|lie|boom)$/.test(w)
    ? SERIES_COLORS.red
    : /^(gas|bubble|bubbles|escape|escapes)$/.test(w)
      ? MINT
      : /^(mentos|soda|smooth)$/.test(w)
        ? CARAMEL
        : null;
const KEYS = new Set([
  "science", "number", "four", "wait", "packed", "close", "thousands", "tiny", "pits", "factory",
  "millions", "once", "nothing", "new", "same", "remember",
]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);
const WHOOSHES = [S.gas, S.candy, S.surface, S.factory, S.boom, S.loop];

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };

/** 2D "⚗️ chemical?" icon with a big red X (visible on frame 0, back for the loop). */
const ChemicalIcon: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const appear = hookAppear(f, durationInFrames, 22);
  let s: number;
  if (appear !== undefined) s = appear / 1.093;
  else if (f < A.wait - 6) s = 1;
  else if (f < A.wait) s = 1 - tween(f, A.wait - 6, 6);
  else return null;
  // the X stamps: big on frame 0, settles
  const xs = appear !== undefined ? 1.05 * s : 1.05 - 0.15 * bounceIn(f, 0);
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        top: 1010,
        width: 250,
        height: 250,
        transform: `scale(${Math.max(0.001, s)}) rotate(${-6 + 3 * Math.sin(f * 0.12)}deg)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 125,
          background: "radial-gradient(circle at 35% 30%, #FFFFFF 0%, #E8FFF6 70%, #BFF5E2 100%)",
          border: "8px solid #000",
          boxShadow: "0 12px 0 rgba(0,0,0,0.3)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ fontSize: 104, lineHeight: 1 }}>⚗️</div>
        <div style={{ ...bold, fontSize: 40, color: "#000", marginTop: 4 }}>chemical?</div>
      </div>
      <svg width={300} height={300} style={{ position: "absolute", left: -25, top: -25, transform: `scale(${xs})` }}>
        {[
          [40, 40, 260, 260],
          [260, 40, 40, 260],
        ].map(([x1, y1, x2, y2], i) => (
          <g key={i}>
            <line x1={x1} y1={y1 + 6} x2={x2} y2={y2 + 6} stroke="rgba(90,0,10,0.5)" strokeWidth={30} strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#000" strokeWidth={30} strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={SERIES_COLORS.red} strokeWidth={19} strokeLinecap="round" />
          </g>
        ))}
      </svg>
    </div>
  );
};

/** "⏳ wait for it" tag. */
const WaitTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.wait || f >= S.gas + 2) return null;
  const p = bounceIn(f, A.wait);
  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        top: 1290,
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
      ⏳ wait for it
    </div>
  );
};

/** Bright tints: mint fizz while the factory runs, warm flash on BOOM. */
const Glow: React.FC = () => {
  const f = useCurrentFrame();
  const fizz = f >= S.factory && f < S.boom ? tween(f, S.factory, 80, (x) => x) : 0;
  const boom = f >= ERUPT && f < A.nothing + 20 ? 1 - tween(f, ERUPT + 4, 40) : 0;
  return (
    <>
      {fizz > 0 && (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,255,255,0) 45%, rgba(120,255,210,0.7) 100%)", opacity: fizz }} />
      )}
      {boom > 0 && <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.95) 0%, rgba(255,240,180,0.4) 50%, rgba(255,255,255,0) 80%)", opacity: boom }} />}
    </>
  );
};

const background = (f: number) => {
  if ((f >= S.gas && f < S.candy) || (f >= S.surface && f < S.boom)) return "linear-gradient(180deg, #FFD27A 0%, #E07A24 100%)";
  return "linear-gradient(180deg, #3FB8FF 0%, #FFE48A 100%)";
};

const Sfx: React.FC<{ at: number; src: string; volume: number; frames?: number }> = ({ at, src, volume, frames = 40 }) => (
  <Sequence from={at} durationInFrames={frames}>
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

const MentosVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  let { x, y } = shakeAt(f, IMPACTS);
  if (f >= S.factory && f < S.boom) {
    // growing shake as the bubbles multiply
    const k = tween(f, S.factory, S.boom - S.factory, (q) => q * q) * 9;
    x += k * Math.sin(f * 2.9);
    y += k * 0.7 * Math.cos(f * 3.7);
  }
  return (
    <AbsoluteFill style={{ background: background(f) }}>
      <FilmLook grade={false} grain={0.03}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={1} camera={{ fov: 34, position: [0.9, 5.7, 9.6], near: 0.1, far: 300 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          <Glow />
          <ChemicalIcon />
          <WaitTag />
          <PopText from={A.packed} to={S.candy - 1} top={IMPACT.centerY - 100} size={100} color={MINT}>
            TRAPPED GAS 🫧
          </PopText>
          <PopText from={A.the} to={S.loop - 1} top={IMPACT.centerY - 120} size={84} color={SERIES_COLORS.yellow}>
            Same stuff, just escaping 💨
          </PopText>
          <ImpactEmoji emoji="🔍" from={A.tiny} to={S.factory - 1} />
          <CutFlash at={[S.gas, S.candy, S.surface, S.factory, S.loop]} />
          <CutFlash at={[ERUPT]} />
        </AbsoluteFill>
      </FilmLook>
      <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} />
      <SeriesBadge episode={4} />
      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={WHOOSHES} pops={POPS} />
      <Sfx at={S.factory} src="sfx/fizz.wav" volume={0.35} frames={S.boom - S.factory + 4} />
      <Sfx at={ERUPT - 2} src="sfx/boom.wav" volume={0.5} frames={60} />
      <Sfx at={ERUPT + 2} src="sfx/whoosh.wav" volume={0.35} frames={14} />
      <SeriesMusic src="music/mentos-bgm.wav" />
    </AbsoluteFill>
  );
};
