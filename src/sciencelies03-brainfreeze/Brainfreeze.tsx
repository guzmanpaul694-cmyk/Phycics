import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Composition, Sequence, staticFile, useCurrentFrame } from "remotion";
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

const NARRATION = "brainfreeze.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "sciencelies03-brainfreeze" };
};

export const BrainfreezeComposition = () => (
  <Composition
    id="ScienceLies03Brainfreeze"
    component={BrainfreezeVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const ICY = "#5CE1FF";
const wordColor: WordColor = (w) =>
  /^(lie|blood|burst|rush|rushing|pain)$/.test(w)
    ? SERIES_COLORS.red
    : /^(freeze|freezing|ice|cream)$/.test(w)
      ? ICY
      : /^(trick|tongue|warm)$/.test(w)
        ? SERIES_COLORS.orange
        : null;
const KEYS = new Set([
  "brain", "science", "number", "three", "roof", "mouth", "vessels", "suddenly", "squeeze", "tight",
  "wide", "open", "head", "sudden", "nerves", "itself", "cant", "feel", "press", "gone", "remember",
]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);
const WHOOSHES = [S.cutaway, S.rush, S.nerves, S.trick, S.loop];

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };

/** "🎁 trick at the end" tag on "And there's a trick". */
const TrickTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.trick || f >= S.cutaway + 2) return null;
  const p = bounceIn(f, A.trick);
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

/** Bright, pastel tints over the edges: icy while it freezes, red alarm, warm glow. */
const Mood: React.FC = () => {
  const f = useCurrentFrame();
  const icy = f >= S.cutaway && f < S.trick ? tween(f, A.roof - 6, 30) * (f < S.rush ? 1 : 1 - tween(f, S.rush, 10)) : 0;
  const alarm = f >= S.nerves && f < S.trick ? tween(f, A.pain - 2, 6) * (0.5 + 0.5 * Math.sin(f * 0.45)) * (f < A.brain4 ? 1 : 0.4) : 0;
  const warm = f >= S.trick && f < S.loop ? tween(f, A.warm - 4, 24) : 0;
  return (
    <>
      {icy > 0 && (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,255,255,0) 45%, rgba(190,240,255,0.7) 100%)", opacity: icy * 0.7 }} />
      )}
      {alarm > 0 && (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,120,140,0) 40%, rgba(255,90,110,0.55) 100%)", opacity: alarm }} />
      )}
      {warm > 0 && (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(255,200,120,0) 40%, rgba(255,180,90,0.6) 100%)", opacity: warm }} />
      )}
    </>
  );
};

const background = (f: number) => {
  if (f >= S.nerves && f < S.trick) return "linear-gradient(180deg, #E3D4FF 0%, #BFEFFF 100%)";
  if (f >= S.cutaway && f < S.loop) return "linear-gradient(180deg, #CDEBFF 0%, #FFD3E6 100%)";
  return "linear-gradient(180deg, #FFC6DE 0%, #C9F6E4 100%)";
};

const Sfx: React.FC<{ at: number; src: string; volume: number; frames?: number }> = ({ at, src, volume, frames = 40 }) => (
  <Sequence from={at} durationInFrames={frames}>
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

const BrainfreezeVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  let { x, y } = shakeAt(f, IMPACTS);
  if (f >= A.nerves && f < A.brain4) {
    // jittery alarm shake while the nerves panic
    x += 3 * Math.sin(f * 2.9);
    y += 2 * Math.cos(f * 3.7);
  }
  return (
    <AbsoluteFill style={{ background: background(f) }}>
      <FilmLook grade={false} grain={0.05}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={0.8} camera={{ fov: 34, position: [0.75, 2.45, 11.2], near: 0.1, far: 300 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          <Mood />
          <TrickTag />
          <PopText from={A.nerves} to={A.your4} top={IMPACT.centerY - 100} size={86} color={SERIES_COLORS.red}>
            NERVES PANIC 🚨
          </PopText>
          <PopText from={A.brain4} to={S.trick - 1} top={IMPACT.centerY - 100} size={92} color="#9CF0D0">
            BRAIN: chill 😌
          </PopText>
          <ImpactEmoji emoji="💥" from={A.burst} to={S.nerves - 1} left={740} />
          <ImpactEmoji emoji="👅" from={A.tongue} to={S.loop - 1} />
          <CutFlash at={[S.cutaway, S.rush, S.nerves, S.trick, S.loop]} />
        </AbsoluteFill>
      </FilmLook>
      <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} />
      <SeriesBadge episode={3} />
      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={WHOOSHES} pops={POPS} />
      <Sfx at={A.squeeze - 2} src="sfx/squeak.wav" volume={0.3} />
      <Sfx at={A.burst - 3} src="sfx/whoosh.wav" volume={0.4} frames={14} />
      <Sfx at={A.rushing - 4} src="sfx/whoosh.wav" volume={0.32} frames={14} />
      <Sfx at={A.nerves - 2} src="sfx/alarm.wav" volume={0.16} frames={50} />
      <Sfx at={A.gone - 2} src="sfx/sparkle.wav" volume={0.22} />
      <SeriesMusic src="music/brainfreeze-bgm.wav" />
    </AbsoluteFill>
  );
};
