import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Composition, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT, FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import { AnchorLabel } from "../series/AnchorLabel";
import { CutFlash } from "../series/CutFlash";
import { FilmLook } from "../series/FilmLook";
import { bounceIn, shakeAt } from "../series/motion";
import { SeriesSfx } from "../series/Sfx";
import { FontGate } from "../series/three";
import { BrassScale, ClueCounter, Heartbeat, MeterTiming, TOF, TofBadge, heartbeatFrames } from "../series/trueorfalse";
import { WordCaptions, WordColor, keywordFrames } from "../series/WordCaptions";
import { A, ASK, CLUES, COUNT, FOLLOW, HEART, LOOP_LOCK, REVEAL, S, SEE, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { MINI_AT } from "./Room3D";
import { useEarthTextures } from "./Earth3D";
import { FALSE_TO, FOLLOW_Y, PLACES, SHOT_CUTS, World, earthPoint, nearestTower, poseAt, project, routeProgress, routeTip, sceneAt } from "./World";

const NARRATION = "trueorfalse09.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "trueorfalse09-greatwall" };
};

export const GreatWallComposition = () => (
  <Composition
    id="TrueOrFalse09GreatWall"
    component={GreatWallVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

/* ------------------------------------------------------------------ */
/* Text rules: small captions in the lower third, inside the safe area  */
/* ------------------------------------------------------------------ */
const SAFE_L = 150;
const SAFE_W = 1080 - 150 - 150;
const CAP_TOP = 1265;
const wordColor: WordColor = (w) => (/^true$/.test(w) ? TOF.green : /^false!?$/.test(w) ? TOF.red : null);
const KEYS = new Set(["true", "false", "only", "space", "21,000", "huge", "six", "hair", "same", "camouflage", "answer", "never", "city", "airports", "highways", "greenhouses", "follow", "wrong"]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);

/** The scale: leans TRUE after clue 1, toward FALSE after clue 2, back to the middle after clue 3, slams FALSE on the reveal. */
const SCALE = { from: 40, to: REVEAL + 44 };
const METER: MeterTiming = {
  tips: [
    { at: A.km, deg: -7 },
    { at: A.wide + 4, deg: 6 },
    { at: A.ground, deg: 0.5 },
  ],
  reveal: { at: REVEAL, answer: "false" },
  settle: { from: TOTAL - 20, to: TOTAL - 4 },
};
const tensionShake = (f: number) => (f >= S.tension && f < REVEAL ? 0.25 + 0.75 * tween(f, S.tension, REVEAL - S.tension) : 0);

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };
const IMPACTS: [number, number][] = [[REVEAL, 26], [A.so, 6]];
const BEATS = heartbeatFrames(HEART.from, HEART.to);

/* ------------------------------------------------------------------ */
/* Backdrops behind the 3D canvas (never black)                         */
/* ------------------------------------------------------------------ */
const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  const { kind } = sceneAt(f);
  if (kind === "wall") {
    return <AbsoluteFill style={{ background: "linear-gradient(180deg, #6FB3FF 0%, #A9D3FF 40%, #E6F1FF 70%, #F6EBDA 100%)" }} />;
  }
  if (kind === "room") return <AbsoluteFill style={{ background: "#F3E6D3" }} />;
  const drift = 6 * Math.sin((Math.PI * 2 * 2 * f) / TOTAL);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 60% 40% at ${30 + drift}% 18%, rgba(140,110,255,0.55) 0%, rgba(140,110,255,0) 70%),
          radial-gradient(ellipse 70% 45% at ${75 - drift}% 85%, rgba(40,170,255,0.45) 0%, rgba(40,170,255,0) 70%),
          linear-gradient(180deg, #1A2470 0%, #23318F 45%, #1B4BA8 100%)`,
      }}
    />
  );
};

/* Cloud wipe from the Earth dive to the wall. */
const CloudWipe: React.FC = () => {
  const f = useCurrentFrame();
  const a = S.dive - 16;
  const b = S.dive + 14;
  if (f < a || f >= b) return null;
  const k = (f - a) / (b - a);
  const cover = Math.sin(Math.PI * k);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 14 }, (_, i) => {
        const x = ((i * 397) % 1080) - 200;
        const y = ((i * 613) % 1920) - 200;
        const r = 420 + ((i * 131) % 300);
        const dy = (1 - k) * 900 - 450;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y + dy * (0.6 + (i % 3) * 0.3),
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,255,255,0.95) 40%, rgba(255,255,255,0) 70%)",
              opacity: cover,
              transform: `scale(${0.6 + 0.8 * cover})`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* One small anchored label per explanation scene                       */
/* ------------------------------------------------------------------ */
const fmt = (n: number) => n.toLocaleString("en-US");
const Labels: React.FC = () => {
  const f = useCurrentFrame();
  const pose = poseAt(f);
  const P = (v: Parameters<typeof project>[0]) => project(v, pose);
  const count = Math.round((21000 * (1 - (1 - routeProgress(f)) ** 2)) / 100) * 100;
  return (
    <>
      <AnchorLabel at={COUNT.from} hold={COUNT.to - COUNT.from + 40} anchor={P(routeTip(f))} text={`${fmt(count)} km`} dx={110} dy={150} minY={680} />
      <AnchorLabel at={A.six} anchor={P(MINI_AT)} text="6 m wide" dx={110} dy={-170} minY={680} />
      <AnchorLabel at={A.same} anchor={P(nearestTower(pose))} text="same color" dx={120} dy={160} minY={680} />
      <AnchorLabel at={A.yang} hold={50} anchor={P([-0.55, 0.78, 0.25])} text="Yang Liwei, 2003" dx={60} dy={-200} />
      <AnchorLabel at={SEE.city} anchor={P(earthPoint(f, 40.42, -3.7))} text="City lights" dx={-60} dy={-190} color="#FFD27A" />
      <AnchorLabel at={SEE.airports} hold={24} anchor={P(earthPoint(f, 40.5, -3.45))} text="Airport grids" dx={80} dy={-180} color="#BFF3FF" />
      <AnchorLabel at={SEE.highways} hold={36} anchor={P(earthPoint(f, 39.95, -2.05))} text="Highways" dx={-70} dy={170} color="#FFE2A0" />
      <AnchorLabel at={SEE.greenhouses} hold={70} anchor={P(earthPoint(f, PLACES.ALMERIA.lat - 0.05, -2.6))} text="Almería greenhouses" dx={-40} dy={-200} color="#FFFFFF" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Tension: pulsing edges + a ticking glow around a "?"                 */
/* ------------------------------------------------------------------ */
const beatPulse = (f: number) => {
  let p = 0;
  for (const b of BEATS) {
    const k = f - b;
    if (k >= 0 && k < 10) p = Math.max(p, Math.exp(-k / 3));
  }
  return p;
};
const Tension: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.tension || f >= REVEAL) return null;
  const p = beatPulse(f);
  const grow = tween(f, S.tension, REVEAL - S.tension);
  const inP = bounceIn(f, S.tension + 4);
  const ticks = 12;
  const lit = Math.floor((f - S.tension) / 4) % ticks;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 ${120 + 120 * p}px ${30 + 50 * p}px rgba(255,40,70,${0.25 + 0.4 * p * (0.5 + grow)})` }} />
      <div style={{ position: "absolute", left: 540 - 130, top: 830 - 130, width: 260, height: 260, transform: `scale(${inP * (1 + 0.06 * p)})` }}>
        <svg width={260} height={260} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: ticks }, (_, i) => {
            const a = (i / ticks) * Math.PI * 2 - Math.PI / 2;
            const on = i === lit || i === (lit + ticks - 1) % ticks;
            return (
              <line
                key={i}
                x1={130 + Math.cos(a) * 100}
                y1={130 + Math.sin(a) * 100}
                x2={130 + Math.cos(a) * 122}
                y2={130 + Math.sin(a) * 122}
                stroke={on ? "#FFE600" : "rgba(255,255,255,0.55)"}
                strokeWidth={on ? 12 : 7}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 40,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,236,120,0.95) 0%, rgba(255,180,40,0.6) 55%, rgba(255,140,0,0) 72%)",
            boxShadow: `0 0 ${40 + 50 * p}px rgba(255,210,60,0.9)`,
          }}
        />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...bold, fontSize: 150, color: "#FFFFFF", WebkitTextStroke: "8px #1B1446", paintOrder: "stroke fill", transform: `rotate(${6 * Math.sin(f * 0.5)}deg)` }}>
          ?
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* Reveal: flash + sparks around FALSE! */
const RevealSparks: React.FC = () => {
  const f = useCurrentFrame();
  const k = f - REVEAL;
  if (k < 0 || k >= FALSE_TO - REVEAL) return null;
  const flash = Math.exp(-k / 4);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 500 - 700,
          top: 860 - 700,
          width: 1400,
          height: 1400,
          background: `repeating-conic-gradient(from ${k * 1.5}deg, rgba(255,46,58,0.35) 0deg 9deg, rgba(255,255,255,0) 9deg 20deg)`,
          maskImage: "radial-gradient(circle, #000 15%, transparent 62%)",
          WebkitMaskImage: "radial-gradient(circle, #000 15%, transparent 62%)",
          opacity: Math.min(1, k / 5),
        }}
      />
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2 + (i % 3) * 0.2;
        const life = 24 + (i % 5) * 4;
        if (k > life) return null;
        const d = 160 + (420 + (i % 4) * 90) * (1 - (1 - k / life) ** 2);
        const x = 500 + Math.cos(a) * d;
        const y = 860 + Math.sin(a) * d * 0.9 + 0.4 * k * k;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - 10,
              top: y - 10,
              width: 20,
              height: 20,
              borderRadius: 10,
              background: i % 2 ? "#FFE600" : "#FFFFFF",
              boxShadow: `0 0 18px ${i % 2 ? "#FFB000" : "#FF6A6A"}`,
              opacity: 1 - k / life,
              transform: `scale(${1.2 - 0.8 * (k / life)})`,
            }}
          />
        );
      })}
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: 0.9 * flash }} />
    </AbsoluteFill>
  );
};

/* POV: a magnifier sweeps the window and finds nothing. */
const Magnifier: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.pov + 4;
  const to = S.cansee;
  if (f < from || f >= to) return null;
  const k = (f - from) / (to - from);
  const inP = bounceIn(f, from);
  const out = Math.min(1, (to - f) / 5);
  const x = 540 + 230 * Math.sin(k * Math.PI * 2.2);
  const y = 940 + 160 * Math.sin(k * Math.PI * 1.3 + 0.6);
  const nope = k > 0.72 ? Math.min(1, (k - 0.72) / 0.08) : 0;
  return (
    <div style={{ position: "absolute", left: x - 120, top: y - 120, width: 360, height: 360, transform: `scale(${inP * out}) rotate(${8 * Math.sin(f * 0.2)}deg)`, transformOrigin: "120px 120px" }}>
      <div style={{ position: "absolute", left: 200, top: 200, width: 46, height: 160, borderRadius: 23, background: "linear-gradient(90deg, #5A3A1E, #8E6236)", transform: "rotate(-45deg)", transformOrigin: "23px 0" }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 240,
          height: 240,
          borderRadius: "50%",
          border: "16px solid #E8ECF2",
          boxShadow: "0 0 0 5px #1B1446, inset 0 0 0 4px #1B1446, 0 12px 24px rgba(0,0,0,0.35)",
          background: "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55) 0%, rgba(200,230,255,0.18) 35%, rgba(200,230,255,0.06) 70%)",
          backdropFilter: "saturate(1.4) brightness(1.08)",
        }}
      />
      {nope > 0 && (
        <div style={{ position: "absolute", left: 120 - 50, top: 120 - 60, width: 100, height: 100, ...bold, fontSize: 110, lineHeight: "100px", textAlign: "center", color: TOF.red, WebkitTextStroke: "6px #FFFFFF", paintOrder: "stroke fill", transform: `scale(${nope})` }}>
          ✕
        </div>
      )}
    </div>
  );
};

/* Follow: tap + "Follow Daily Physics". */
const FollowExtras: React.FC = () => {
  const f = useCurrentFrame();
  if (f < FOLLOW.in || f >= FOLLOW.gone) return null;
  const out = Math.min(1, (FOLLOW.gone - f) / 8);
  const sub = bounceIn(f, FOLLOW.in + 6);
  const k = f - (FOLLOW.tap - 10);
  const hand = k >= 0 && k < 30;
  const press = hand ? Math.max(0, 1 - Math.abs(k - 10) / 4) : 0;
  const ring = f >= FOLLOW.tap && f < FOLLOW.tap + 16 ? (f - FOLLOW.tap) / 16 : -1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: SAFE_L, width: SAFE_W, top: FOLLOW_Y + 110, textAlign: "center", ...bold, fontSize: 50, color: "#FFFFFF", WebkitTextStroke: "7px #1B1446", paintOrder: "stroke fill", transform: `scale(${sub * out})` }}>
        Follow Daily Physics
      </div>
      {ring >= 0 && <div style={{ position: "absolute", left: 640 - 40 - 110 * ring, top: FOLLOW_Y + 10 - 110 * ring, width: 80 + 220 * ring, height: 80 + 220 * ring, borderRadius: "50%", border: `${10 * (1 - ring)}px solid #FFFFFF`, opacity: 1 - ring }} />}
      {hand && (
        <div style={{ position: "absolute", left: 610 + 40 * (1 - Math.min(1, k / 10)), top: FOLLOW_Y + 30 + 60 * (1 - Math.min(1, k / 10)) + 14 * press, fontSize: 120, transform: `rotate(-15deg) scale(${1 - 0.1 * press})`, opacity: Math.min(1, k / 4) * Math.min(1, (30 - k) / 6), filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.35))" }}>
          👆
        </div>
      )}
      {f >= FOLLOW.tap && (
        <div style={{ position: "absolute", left: 730, top: FOLLOW_Y - 120, fontSize: 80, transform: `scale(${bounceIn(f, FOLLOW.tap) * out})` }}>✅</div>
      )}
    </AbsoluteFill>
  );
};

/* Closing line while the camera flies back to frame 0. */
const Ask: React.FC = () => {
  const f = useCurrentFrame();
  const to = TOTAL - 8;
  if (f < ASK.from || f >= to) return null;
  const p = bounceIn(f, ASK.from);
  const out = Math.min(1, (to - f) / 6);
  return (
    <div style={{ position: "absolute", left: SAFE_L, width: SAFE_W, top: 760, display: "flex", justifyContent: "center", transform: `scale(${p * out}) rotate(${-2 + Math.sin(f * 0.15)}deg)` }}>
      <div style={{ padding: "14px 26px 12px", background: "rgba(255,255,255,0.95)", border: "5px solid #1B1446", borderRadius: 26, ...bold, fontSize: 44, color: TOF.navy, whiteSpace: "nowrap", boxShadow: "0 8px 0 rgba(20,10,70,0.3)" }}>
        What else were you taught wrong?
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
const GreatWallVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  // load the Earth textures before the 3D canvas mounts (a late update inside R3F renders blank)
  const earthTex = useEarthTextures();
  const { x, y } = shakeAt(f, IMPACTS);
  const trem = f >= S.tension && f < REVEAL ? 2 + 3 * beatPulse(f) : 0;
  const musicVol = (fr: number) => {
    if (fr >= HEART.to && fr < REVEAL) return 0.01;
    if (fr >= HEART.from && fr < HEART.to) return 0.05;
    return 0.07;
  };
  const whooshes = [S.dive, ...SHOT_CUTS.filter((c) => c !== S.dive && c !== REVEAL), S.out];
  return (
    <AbsoluteFill style={{ background: "#23318F" }}>
      <FilmLook grade={false} grain={0.04}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <Backdrop />
          {earthTex && (
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={0.8} gl={{ alpha: true }} camera={{ fov: 36, position: [0, 1.2, 4], near: 0.02, far: 400 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          )}
          <CloudWipe />
          <Labels />
          <Magnifier />
          <Tension />
          <CutFlash at={SHOT_CUTS.filter((c) => c !== S.dive && c !== REVEAL)} />
          <RevealSparks />
          <FollowExtras />
          <Ask />
          <BrassScale m={METER} left={260} top={200} width={560} height={430} labelSize={0.5} from={SCALE.from} to={SCALE.to} shake={tensionShake} />
        </AbsoluteFill>
      </FilmLook>
      <AbsoluteFill style={{ transform: trem ? `translate(${trem * Math.sin(f * 2.1)}px, ${trem * Math.cos(f * 2.7)}px)` : undefined }}>
        <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK - 40, 99999]]} size={0.52} top={CAP_TOP} left={SAFE_L} width={SAFE_W} stroke={7} />
      </AbsoluteFill>
      <ClueCounter clues={CLUES} hideAt={REVEAL} left={478} top={152} size={0.55} />
      <TofBadge episode={9} left={150} top={150} size={0.62} />

      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={whooshes} pops={[...POPS, FOLLOW.tap]} whooshVolume={0.16} popVolume={0.12} />
      {[...CLUES, SEE.city, SEE.airports, SEE.highways, SEE.greenhouses].map((at) => (
        <Sequence key={`d${at}`} name="Ding" from={at} durationInFrames={30}>
          <Audio src={staticFile("sfx/ding.wav")} volume={0.2} />
        </Sequence>
      ))}
      <Heartbeat from={HEART.from} to={HEART.to} volume={0.32} />
      <Sequence name="Reveal hit" from={REVEAL} durationInFrames={45}>
        <Audio src={staticFile("sfx/reveal-hit.wav")} volume={0.42} />
      </Sequence>
      <Sequence name="Loop sparkle" from={S.out + 4} durationInFrames={40}>
        <Audio src={staticFile("sfx/sparkle.wav")} volume={0.14} />
      </Sequence>
      <Sequence name="Greenhouse sparkle" from={SEE.greenhouses + 2} durationInFrames={40}>
        <Audio src={staticFile("sfx/sparkle.wav")} volume={0.1} />
      </Sequence>
      <Audio src={staticFile("music/greatwall-bgm.wav")} volume={musicVol} />
    </AbsoluteFill>
  );
};
