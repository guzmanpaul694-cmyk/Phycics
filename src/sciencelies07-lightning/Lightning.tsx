import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Composition, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT, FPS, HEIGHT, WIDTH, easeInOut, tween } from "../hielo/theme";
import { CutFlash } from "../series/CutFlash";
import { FilmLook } from "../series/FilmLook";
import { FollowButton } from "../series/FollowButton";
import { ImpactEmoji } from "../series/ImpactEmoji";
import { SERIES_COLORS } from "../series/layout";
import { bounceIn, shakeAt } from "../series/motion";
import { SeriesBadge } from "../series/SeriesBadge";
import { SeriesMusic, SeriesSfx } from "../series/Sfx";
import { FontGate } from "../series/three";
import { WordCaptions, WordColor, keywordFrames } from "../series/WordCaptions";
import { SPIRE_TIP } from "./Empire3D";
import { A, AGAIN, CONNECT, COUNT_FROM, COUNT_TO, FOLLOW, IMPACTS, LOOP_LOCK, PAYOFF, S, STRIKES, TICKS, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { World, flashAt, poseAt, project } from "./World";

const NARRATION = "lightning.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "sciencelies07-lightning" };
};

export const LightningComposition = () => (
  <Composition
    id="ScienceLies07Lightning"
    component={LightningVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const wordColor: WordColor = (w) =>
  /^(lie|never|twice)$/.test(w)
    ? SERIES_COLORS.red
    : /^(tallest|pointiest|target|perfect|again)$/.test(w)
      ? "#7FF0FF"
      : /^(20|year)$/.test(w)
        ? SERIES_COLORS.orange
        : null;
const KEYS = new Set([
  "lightning", "strikes", "science", "seven", "number", "easiest", "ground", "spot", "hit", "once",
  "empire", "state", "building", "times", "follow", "eight", "remember",
]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);
const WHOOSHES = [S.path, S.again, S.count, S.outro, S.home, FOLLOW.in, PAYOFF - 10];
const STAMP = A.twice + 10;

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };
const outlined = (px: number, color = "#FFFFFF"): React.CSSProperties => ({
  color,
  WebkitTextStroke: `${px}px #000`,
  paintOrder: "stroke fill",
});

/** The old saying, stamped LIE. On screen at frame 0 and back for the loop. */
const Saying: React.FC = () => {
  const f = useCurrentFrame();
  const LOOP_IN = TOTAL - 20;
  let scale: number;
  let t = f;
  if (f >= LOOP_IN) {
    const k = Math.min(1, (f - LOOP_IN) / 19);
    scale = 1 - (1 - k) ** 3;
    t = f - TOTAL;
  } else if (f < S.path) scale = 1;
  else if (f < S.path + 6) scale = 1 - (f - S.path) / 6;
  else return null;
  const s = f >= STAMP && f < LOOP_IN ? f - STAMP : -1;
  const stampScale = s < 0 ? 0 : s < 5 ? 2.4 - 1.4 * (s / 5) ** 2 : 1 + 0.06 * Math.sin(s * 0.9) * Math.exp(-s / 5);
  const ring = s >= 0 && s < 14 ? s / 14 : -1;
  return (
    <div style={{ position: "absolute", left: 60, top: 1180, width: 860, transform: `scale(${scale}) rotate(${-3 + 1.2 * Math.sin(t * 0.1)}deg)` }}>
      <div
        style={{
          padding: "26px 30px",
          background: "#FFFDF4",
          border: "8px solid #000",
          borderRadius: 30,
          boxShadow: "0 14px 0 rgba(40,0,80,0.45)",
          textAlign: "center",
          ...bold,
          fontSize: 54,
          lineHeight: 1.12,
          whiteSpace: "nowrap",
          color: "#1A1040",
        }}
      >
        “Lightning never strikes
        <br />
        the same place twice”
      </div>
      {s >= 0 && (
        <div style={{ position: "absolute", left: 360, right: -40, top: 70, display: "flex", justifyContent: "center" }}>
          {ring >= 0 && (
            <div
              style={{
                position: "absolute",
                width: 400 + 260 * ring,
                height: 160 + 120 * ring,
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
              fontSize: 140,
              lineHeight: 1,
              letterSpacing: 8,
              color: SERIES_COLORS.red,
              transform: `scale(${stampScale}) rotate(-12deg)`,
              background: "rgba(255,255,255,0.75)",
              backgroundImage: "repeating-linear-gradient(-35deg, rgba(255,255,255,0.3) 0 3px, transparent 3px 12px)",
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

const TAG_SHRINK = A.number + 40;
const TAG_FLY = PAYOFF - 12;
const COUNTER = { x: 330, y: 1250 };

/** "🔢 wait for it ↓": pops up, waits under the badge, then bursts when the counter lands on 20. */
const WaitTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.wait) return null;
  const big = { x: 250, y: 1000, s: 1 };
  const corner = { x: 66, y: 262, s: 0.52 };
  const center = { x: COUNTER.x - 20, y: COUNTER.y + 260, s: 1.1 };
  if (f >= PAYOFF) {
    const k = (f - PAYOFF) / 24;
    if (k >= 1) return null;
    const pop = Math.max(0, 1 - (f - PAYOFF) / 6);
    return (
      <>
        {pop > 0 && (
          <div style={{ position: "absolute", left: center.x, top: center.y, transform: `scale(${center.s * (1 + 0.8 * (1 - pop))})`, opacity: pop }}>
            <Pill />
          </div>
        )}
        <div style={{ position: "absolute", left: COUNTER.x + 250, top: COUNTER.y + 130 }}>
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
                {i % 3 === 0 ? "⚡" : i % 3 === 1 ? "✨" : "💥"}
              </div>
            );
          })}
        </div>
      </>
    );
  }
  let x: number;
  let y: number;
  let s: number;
  if (f < TAG_SHRINK) {
    const p = bounceIn(f, A.wait);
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
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${s}) rotate(${-4 + Math.sin(f * 0.2) * 3}deg)` }}>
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
    🔢 wait for it <span style={{ display: "inline-block", transform: `translateY(${arrowBob}px)` }}>↓</span>
  </div>
);

/** 2D arrow pointing at the spire ("the tallest, pointiest thing"). Follows the 3D spire on screen. */
const SpireArrow: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.tallest || f >= CONNECT) return null;
  const [sx, sy] = project([SPIRE_TIP[0], SPIRE_TIP[1] - 0.8, SPIRE_TIP[2]], poseAt(f));
  const p = bounceIn(f, A.tallest);
  const bob = 14 * Math.sin(f * 0.45);
  return (
    <div style={{ position: "absolute", left: sx + 50 + bob, top: sy + 60 + bob, transformOrigin: "0 0", transform: `scale(${p}) rotate(-35deg)` }}>
      <div style={{ ...bold, fontSize: 190, lineHeight: 1, ...outlined(12, SERIES_COLORS.yellow), transform: "rotate(-90deg)", transformOrigin: "50% 50%" }}>➜</div>
      <div style={{ position: "absolute", left: -150, top: 200, ...bold, fontSize: 58, whiteSpace: "nowrap", ...outlined(9), transform: "rotate(35deg)" }}>
        tallest point!
      </div>
    </div>
  );
};

/** "HIT #1 / #2 / #3" stickers next to the spire in scene 3. */
const HitStickers: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.again || f >= S.count) return null;
  const hits = [A.hit + 1, ...AGAIN.slice(1)];
  const n = hits.filter((h) => f >= h).length;
  if (n === 0) return null;
  const last = hits[n - 1];
  const p = bounceIn(f, last);
  return (
    <div
      style={{
        position: "absolute",
        left: 620,
        top: 1020,
        padding: "14px 34px",
        borderRadius: 50,
        background: n === 3 ? SERIES_COLORS.red : "#FFFFFF",
        border: "7px solid #000",
        boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
        ...bold,
        fontSize: 76,
        color: n === 3 ? "#FFF" : "#1A1040",
        transform: `scale(${0.3 + 0.7 * p}) rotate(${8 + 4 * Math.sin(f * 0.2)}deg)`,
        whiteSpace: "nowrap",
      }}
    >
      ⚡ HIT #{n}
    </div>
  );
};

/** Counter spinning up to "~20 / year", a strike on every tick. */
const Counter: React.FC = () => {
  const f = useCurrentFrame();
  if (f < COUNT_FROM - 6 || f >= S.outro) return null;
  const n = TICKS.filter((t) => f >= t).length;
  const lastTick = TICKS[Math.max(0, n - 1)];
  const tk = n > 0 ? f - lastTick : 99;
  const done = f >= COUNT_TO;
  const inP = bounceIn(f, COUNT_FROM - 6);
  const out = Math.min(1, (S.outro - f) / 5);
  const kick = tk < 4 ? 1 + 0.12 * (1 - tk / 4) : 1;
  const land = done ? 1 + 0.15 * Math.exp(-(f - COUNT_TO) / 6) * Math.abs(Math.sin((f - COUNT_TO) * 0.6)) : 1;
  // the next digit rolls in from below between ticks
  const roll = !done && tk < 3 ? (1 - tk / 3) * 40 : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: COUNTER.x,
        top: COUNTER.y,
        width: 620,
        transform: `scale(${(0.3 + 0.7 * inP) * out * land}) rotate(-3deg)`,
        transformOrigin: "50% 50%",
      }}
    >
      <div
        style={{
          background: "linear-gradient(180deg, #2B1A6A 0%, #4A2AB0 100%)",
          border: "8px solid #000",
          borderRadius: 34,
          boxShadow: "0 14px 0 rgba(20,0,60,0.5), inset 0 0 0 5px rgba(255,255,255,0.25)",
          padding: "18px 26px 12px",
          textAlign: "center",
        }}
      >
        <div style={{ ...bold, fontSize: 40, color: "#BFD8FF", letterSpacing: 3, whiteSpace: "nowrap" }}>⚡ HITS ON THE SPIRE</div>
        <div style={{ height: 170, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ ...bold, fontSize: 168, lineHeight: 1, color: done ? SERIES_COLORS.yellow : "#FFFFFF", transform: `translateY(${roll}px) scale(${kick})`, textShadow: "0 6px 0 rgba(0,0,0,0.4)" }}>
            ~{n}
          </div>
          <div style={{ ...bold, fontSize: 64, color: "#FFFFFF", marginLeft: 14, marginTop: 50, whiteSpace: "nowrap" }}>/ year</div>
        </div>
      </div>
    </div>
  );
};

/** Bright (never dark) white flash on each strike, plus a lilac tint. */
const StrikeFlash: React.FC = () => {
  const f = useCurrentFrame();
  const fl = flashAt(f);
  if (fl < 0.01) return null;
  return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 30%, #FFFFFF 0%, #EAD8FF 70%)", opacity: 0.42 * fl, pointerEvents: "none" }} />;
};

const LightningVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const { x, y } = shakeAt(f, IMPACTS);
  return (
    <AbsoluteFill style={{ background: "#5A30D0" }}>
      <FilmLook grade={false} grain={0.04}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={0.8} camera={{ fov: 36, position: [4, 3, 18], near: 0.1, far: 400 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          <StrikeFlash />
          <Saying />
          <SpireArrow />
          <HitStickers />
          <Counter />
          <ImpactEmoji emoji="⚡" from={A.tallest} to={S.again} />
          <ImpactEmoji emoji="🎯" from={A.target} to={S.count} />
          <ImpactEmoji emoji="🤯" from={A.twenty} to={S.outro} left={820} />
          <CutFlash at={[S.path, S.again, S.count, S.outro]} />
        </AbsoluteFill>
      </FilmLook>
      <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} size={0.7} />
      <FollowButton at={FOLLOW} next={8} />
      <WaitTag />
      <SeriesBadge episode={7} stampAt={A.science} />
      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={WHOOSHES} pops={[...POPS, STAMP, FOLLOW.tap, PAYOFF]} />
      <Sequence name="Stamp" from={STAMP} durationInFrames={6}>
        <Audio src={staticFile("sfx/pop.wav")} volume={0.35} />
      </Sequence>
      {/* low thunder on every strike (frame 0 is the hook strike) */}
      {[0, ...STRIKES].map((at, i) => (
        <Sequence key={`th${at}`} name="Thunder" from={at} durationInFrames={75}>
          <Audio src={staticFile(`sfx/thunder${(i % 3) + 1}.wav`)} volume={0.22} />
        </Sequence>
      ))}
      {TICKS.filter((_, i) => i % 5 === 4).map((at) => (
        <Sequence key={`tt${at}`} name="Thunder (counter)" from={at} durationInFrames={45}>
          <Audio src={staticFile("sfx/thunder3.wav")} volume={0.12} />
        </Sequence>
      ))}
      {TICKS.map((at) => (
        <Sequence key={`tk${at}`} name="Tick" from={at} durationInFrames={4}>
          <Audio src={staticFile("sfx/click.wav")} volume={0.12} />
        </Sequence>
      ))}
      <Sequence name="Sparkle" from={PAYOFF} durationInFrames={30}>
        <Audio src={staticFile("sfx/sparkle.wav")} volume={0.22} />
      </Sequence>
      <SeriesMusic src="music/lightning-bgm.wav" volume={0.08} />
      <Audio src={staticFile("sfx/rain-loop.wav")} volume={0.1} />
    </AbsoluteFill>
  );
};
