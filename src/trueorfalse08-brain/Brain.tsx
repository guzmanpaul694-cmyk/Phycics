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
import { bounceIn, shakeAt } from "../series/motion";
import { SeriesSfx } from "../series/Sfx";
import { FontGate } from "../series/three";
import { ClueCounter, Heartbeat, MeterTiming, RevealBurst, TOF, TensionMeter, TofBadge, TofSfx } from "../series/trueorfalse";
import { WordCaptions, WordColor, keywordFrames } from "../series/WordCaptions";
import { A, CLUES, DAMAGE, ENERGY, FOLLOW, HEART, HOME, IMPACTS, LOOP_LOCK, REVEAL, S, SCAN, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { PERSON, World, brainMotion, poseAt, project, pxPerUnit } from "./World";

const NARRATION = "brain.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "trueorfalse08-brain" };
};

export const BrainComposition = () => (
  <Composition
    id="TrueOrFalse08Brain"
    component={BrainVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const CYAN = "#3FE6FF";
const wordColor: WordColor = (w) =>
  /^true$/.test(w) ? TOF.green : /^false$/.test(w) ? TOF.red : /^(brain|scans)$/.test(w) ? CYAN : null;
const KEYS = new Set([
  "10%", "10", "three", "clues", "decide", "answer", "clue", "2%", "2", "20%", "20", "energy", "damage", "something", "stops",
  "every", "lighting", "day", "almost", "all", "sleep", "right", "follow", "remember",
]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);

/** The meter's script: small mixed tips (never the answer), the slam on "FALSE!", back to the middle for the loop. */
const BURST_UNTIL = A.all - 8;
const METER: MeterTiming = {
  tips: [
    { at: A.energy + 4, deg: 5 },
    { at: A.working + 4, deg: -5 },
    { at: A.day + 2, deg: -1.5 },
  ],
  reveal: { at: REVEAL, answer: "false" },
  settle: { from: HOME.from, to: HOME.to },
  pulse: { from: A.decide, to: S.clue1 },
  away: { from: REVEAL, to: BURST_UNTIL + 12 },
};

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };
const outlined = (px: number, color = "#FFFFFF"): React.CSSProperties => ({ color, WebkitTextStroke: `${px}px #000`, paintOrder: "stroke fill" });

/* ------------------------------------------------------------------ */
/* Background: light lavender-to-blue studio, soft glow behind the brain */
/* ------------------------------------------------------------------ */
const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  const glowY = 46 + 2 * Math.sin((Math.PI * 2 * 3 * f) / TOTAL);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 70% 38% at 50% ${glowY}%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%), linear-gradient(180deg, #EFE7FF 0%, #DCD6FF 38%, #C3D6FF 72%, #AFCBFF 100%)`,
      }}
    />
  );
};

/* ------------------------------------------------------------------ */
/* Clue 1: a person with the brain glowing in the head + energy bar    */
/* ------------------------------------------------------------------ */
const headAt = (f: number) => {
  const pose = poseAt(f);
  const [x, y] = project([0, brainMotion(f).bob - 0.15, 0], pose);
  return { x, y, u: pxPerUnit(pose) };
};

const Person: React.FC = () => {
  const f = useCurrentFrame();
  if (f < PERSON.from || f >= PERSON.to) return null;
  const { x, y, u } = headAt(f);
  const k = Math.min(1, (f - PERSON.from) / 6) * Math.min(1, (PERSON.to - f) / 4);
  const rx = 1.4 * u;
  const ry = 1.55 * u;
  const neckY = y + ry * 0.92;
  const sh = 2.3 * u; // half shoulder width
  const nw = 0.5 * u; // half neck width
  const body = `M ${x - nw} ${neckY - 20} L ${x - nw} ${neckY + 0.35 * u}
    C ${x - nw - 0.5 * u} ${neckY + 0.55 * u}, ${x - sh + 0.2 * u} ${neckY + 0.5 * u}, ${x - sh} ${neckY + 1.2 * u}
    C ${x - sh - 0.15 * u} ${neckY + 1.6 * u}, ${x - sh - 0.2 * u} ${neckY + 2.4 * u}, ${x - sh - 0.25 * u} 2100
    L ${x + sh + 0.25 * u} 2100
    C ${x + sh + 0.2 * u} ${neckY + 2.4 * u}, ${x + sh + 0.15 * u} ${neckY + 1.6 * u}, ${x + sh} ${neckY + 1.2 * u}
    C ${x + sh - 0.2 * u} ${neckY + 0.5 * u}, ${x + nw + 0.5 * u} ${neckY + 0.55 * u}, ${x + nw} ${neckY + 0.35 * u}
    L ${x + nw} ${neckY - 20} Z`;
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <svg width={1080} height={1920}>
        <defs>
          <linearGradient id="personFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#A9C2FF" stopOpacity={0.95} />
            <stop offset="1" stopColor="#6F8FF2" stopOpacity={0.95} />
          </linearGradient>
          <radialGradient id="headGlow">
            <stop offset="0.35" stopColor="#FFF1D2" stopOpacity={1} />
            <stop offset="0.75" stopColor="#C9D8FF" stopOpacity={1} />
            <stop offset="1" stopColor="#8FAAF8" stopOpacity={1} />
          </radialGradient>
        </defs>
        <path d={body} fill="url(#personFill)" stroke="#FFFFFF" strokeWidth={8} />
        <ellipse cx={x} cy={y + 0.1 * u} rx={rx} ry={ry} fill="url(#headGlow)" stroke="#FFFFFF" strokeWidth={8} />
        <ellipse cx={x} cy={y + 0.1 * u} rx={rx} ry={ry} fill="none" stroke="#7E8FE8" strokeWidth={3} opacity={0.6} />
      </svg>
    </AbsoluteFill>
  );
};

const BAR = { x: 110, y: 1060, w: 780, h: 74 };
const EnergyBar: React.FC = () => {
  const f = useCurrentFrame();
  if (f < ENERGY.from || f >= S.clue2) return null;
  const inP = bounceIn(f, ENERGY.from);
  const out = Math.min(1, (S.clue2 - f) / 5);
  const flow = tween(f, ENERGY.flow, ENERGY.full - ENERGY.flow, easeInOut);
  const chunkW = BAR.w * 0.2;
  const head = headAt(f);
  const cx = BAR.x + BAR.w - chunkW / 2;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: BAR.x, top: BAR.y - 66, ...bold, fontSize: 46, ...outlined(8), whiteSpace: "nowrap", transform: `scale(${inP * out})`, transformOrigin: "0 100%" }}>
        ⚡ YOUR ENERGY
      </div>
      <div
        style={{
          position: "absolute",
          left: BAR.x,
          top: BAR.y,
          width: BAR.w,
          height: BAR.h,
          borderRadius: 40,
          border: "7px solid #000",
          background: "#FFFFFF",
          overflow: "hidden",
          transform: `scale(${inP * out})`,
          boxShadow: "0 10px 0 rgba(30,10,80,0.3)",
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: BAR.w - chunkW, background: "repeating-linear-gradient(90deg, #7ED9A0 0 60px, #6CCB90 60px 62px)" }} />
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            width: chunkW * (1 - 0.85 * flow),
            background: "linear-gradient(180deg, #FFD36B, #FF8A1F)",
            boxShadow: `0 0 ${20 + 20 * Math.sin(f * 0.5)}px #FFB04A`,
          }}
        />
        <div style={{ position: "absolute", right: 14, top: 8, ...bold, fontSize: 46, ...outlined(7), whiteSpace: "nowrap" }}>20%</div>
      </div>
      {/* the 20 % chunk flows up into the head */}
      {f >= ENERGY.flow &&
        Array.from({ length: 16 }, (_, i) => {
          const k = (((f - ENERGY.flow) * 0.045 + i / 16) % 1 + 1) % 1;
          if (f - ENERGY.flow < i * 1.5) return null;
          const sx = cx + 40 * Math.sin(i * 2.1);
          const sy = BAR.y;
          const ex = head.x;
          const ey = head.y + 0.3 * head.u;
          const mx = (sx + ex) / 2 + 200;
          const my = Math.min(sy, ey) - 80;
          const px = (1 - k) ** 2 * sx + 2 * (1 - k) * k * mx + k * k * ex;
          const py = (1 - k) ** 2 * sy + 2 * (1 - k) * k * my + k * k * ey;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: px - 18,
                top: py - 18,
                width: 36,
                height: 36,
                borderRadius: 18,
                background: "radial-gradient(circle, #FFFFFF 0%, #FFC34A 45%, rgba(255,140,30,0) 72%)",
                opacity: out * Math.sin(Math.PI * k),
                transform: `scale(${1.4 - 0.6 * k})`,
              }}
            />
          );
        })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Clue 2: icons grey out as regions flash red                          */
/* ------------------------------------------------------------------ */
const ICONS = ["👁️", "✋", "💬", "🎵"];
const DamageIcons: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.clue2 + 4 || f >= S.clue3) return null;
  const out = Math.min(1, (S.clue3 - f) / 5);
  return (
    <AbsoluteFill>
      {ICONS.map((icon, i) => {
        const cx = 165 + i * 223;
        const cy = 1000;
        const p = bounceIn(f, S.clue2 + 4 + i * 4);
        const hit = f - DAMAGE[i];
        const grey = hit >= 0 ? Math.min(1, hit / 6) : 0;
        const shake = hit >= 0 && hit < 10 ? 10 * Math.sin(hit * 2.6) * (1 - hit / 10) : 0;
        const ring = hit >= 0 && hit < 14 ? hit / 14 : -1;
        return (
          <div key={icon} style={{ position: "absolute", left: cx - 72, top: cy - 72, width: 144, height: 144, transform: `translateX(${shake}px) scale(${p * out})` }}>
            {ring >= 0 && <div style={{ position: "absolute", inset: -12 - 50 * ring, borderRadius: "50%", border: `${12 * (1 - ring)}px solid ${TOF.red}`, opacity: 1 - ring }} />}
            <div
              style={{
                width: 144,
                height: 144,
                borderRadius: "50%",
                background: hit >= 0 && hit < 6 ? "#FFD0D0" : "#FFFFFF",
                border: "7px solid #000",
                boxShadow: "0 10px 0 rgba(30,10,80,0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 80,
                filter: `grayscale(${grey})`,
                opacity: 1 - 0.45 * grey,
              }}
            >
              {icon}
            </div>
            {grey > 0 && (
              <div style={{ position: "absolute", right: -10, top: -10, width: 58, height: 58, borderRadius: 29, background: TOF.red, border: "5px solid #000", display: "flex", alignItems: "center", justifyContent: "center", ...bold, fontSize: 38, color: "#FFF", transform: `scale(${bounceIn(f, DAMAGE[i])})` }}>
                ✕
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Clue 3: a clock spins through a whole day                            */
/* ------------------------------------------------------------------ */
const DayClock: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.clue3 + 6 || f >= S.so) return null;
  const p = bounceIn(f, S.clue3 + 6);
  const out = Math.min(1, (S.so - f) / 5);
  const day = tween(f, SCAN.from, SCAN.to - SCAN.from + 20);
  const hour = day * 720; // two turns = 24 h
  const minute = day * 24 * 360;
  const night = Math.sin(day * Math.PI * 2 - Math.PI / 2) > 0;
  return (
    <div style={{ position: "absolute", left: 78, top: 935, transform: `scale(${p * out}) rotate(${-6 + 3 * Math.sin(f * 0.15)}deg)` }}>
      <div style={{ position: "relative", width: 190, height: 190, borderRadius: "50%", background: "radial-gradient(circle at 40% 35%, #FFFFFF, #E4E9FF)", border: "8px solid #000", boxShadow: "0 10px 0 rgba(30,10,80,0.3)" }}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} style={{ position: "absolute", left: 87, top: 8, width: 6, height: i % 3 ? 12 : 20, background: "#1B1446", borderRadius: 3, transformOrigin: "3px 79px", transform: `rotate(${i * 30}deg)` }} />
        ))}
        <div style={{ position: "absolute", left: 87, top: 40, width: 10, height: 55, background: "#1B1446", borderRadius: 5, transformOrigin: "5px 50px", transform: `rotate(${hour}deg)` }} />
        <div style={{ position: "absolute", left: 89, top: 20, width: 6, height: 75, background: TOF.red, borderRadius: 3, transformOrigin: "3px 70px", transform: `rotate(${minute}deg)` }} />
        <div style={{ position: "absolute", left: 80, top: 80, width: 22, height: 22, borderRadius: 11, background: "#1B1446" }} />
      </div>
      <div style={{ position: "absolute", left: 140, top: -40, fontSize: 70 }}>{night ? "🌙" : "☀️"}</div>
      <div style={{ position: "absolute", left: 30, top: 196, ...bold, fontSize: 44, ...outlined(8), whiteSpace: "nowrap" }}>24 h</div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Reveal + outro bits                                                  */
/* ------------------------------------------------------------------ */
const Moon: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.sleep || f >= HOME.from) return null;
  const p = bounceIn(f, A.sleep);
  const out = Math.min(1, (HOME.from - f) / 6);
  return (
    <div style={{ position: "absolute", left: 700, top: 250, transform: `scale(${p * out}) rotate(${-10 + 6 * Math.sin(f * 0.1)}deg)` }}>
      <div style={{ fontSize: 130, lineHeight: 1, filter: "drop-shadow(0 0 30px #FFF6B0)" }}>🌙</div>
      {[0, 1, 2].map((i) => {
        const k = (((f - A.sleep) / 30 + i / 3) % 1 + 1) % 1;
        return (
          <div key={i} style={{ position: "absolute", left: 110 + 40 * k + 10 * i, top: 10 - 110 * k, ...bold, fontSize: 40 + 14 * i, ...outlined(6, "#E9E2FF"), opacity: Math.sin(Math.PI * k) }}>
            z
          </div>
        );
      })}
    </div>
  );
};

const DidYou: React.FC = () => {
  const f = useCurrentFrame();
  const from = A.did + 2;
  const to = HOME.from + 4;
  if (f < from || f >= to) return null;
  const p = bounceIn(f, from);
  const out = Math.min(1, (to - f) / 6);
  return (
    <div style={{ position: "absolute", left: 60, width: 880, top: 360, display: "flex", justifyContent: "center", transform: `scale(${p * out}) rotate(${-3 + 1.5 * Math.sin(f * 0.12)}deg)` }}>
      <div style={{ padding: "22px 36px 18px", background: "#FFFFFF", border: "8px solid #000", borderRadius: 34, boxShadow: "0 12px 0 rgba(30,10,80,0.35)", ...bold, fontSize: 66, color: TOF.navy, whiteSpace: "nowrap" }}>
        Did you get it right? 🤔
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
const BrainVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const { x, y } = shakeAt(f, IMPACTS);
  // music: a little lower under the heartbeat, gone for the beat of silence, back after the reveal
  const musicVol = (fr: number) => {
    if (fr >= S.so + 4 && fr < REVEAL) return 0.012;
    if (fr >= S.so - 6 && fr < S.so + 4) return 0.075 - (0.063 * (fr - (S.so - 6))) / 10;
    if (fr >= HEART.from && fr < S.so - 6) return 0.06;
    return 0.075;
  };
  return (
    <AbsoluteFill style={{ background: "#DCD6FF" }}>
      <FilmLook grade={false} grain={0.035}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <Backdrop />
          <Person />
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={0.8} gl={{ alpha: true }} camera={{ fov: 30, position: [4, 1, 6], near: 0.1, far: 200 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          <EnergyBar />
          <DamageIcons />
          <DayClock />
          <Moon />
          <ImpactEmoji emoji="⚡" from={A.twenty} to={S.clue2} left={820} top={590} />
          <ImpactEmoji emoji="🧠" from={A.all - 2} to={S.outro} />
          <TensionMeter m={METER} />
          <CutFlash at={[S.clue1, S.clue2, S.clue3]} />
          <RevealBurst m={METER} until={BURST_UNTIL} />
        </AbsoluteFill>
      </FilmLook>
      <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} size={0.7} />
      <DidYou />
      <ClueCounter clues={CLUES} hideAt={REVEAL} />
      <FollowButton at={FOLLOW} next={9} label="True or False #9 coming" top={890} />
      <TofBadge episode={8} />

      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={[S.clue1, S.clue2, S.clue3, S.outro, PERSON.from, FOLLOW.in, HOME.from]} pops={[...POPS, FOLLOW.tap]} />
      <Heartbeat from={HEART.from} to={HEART.to} volume={0.32} />
      <TofSfx reveal={REVEAL} clues={CLUES} />
      {DAMAGE.map((at) => (
        <Sequence key={`bz${at}`} name="Damage buzz" from={at} durationInFrames={12}>
          <Audio src={staticFile("sfx/buzz.wav")} volume={0.16} />
        </Sequence>
      ))}
      <Sequence name="Scan sweep" from={SCAN.from - 4} durationInFrames={SCAN.to - SCAN.from + 16}>
        <Audio src={staticFile("sfx/scan.wav")} volume={0.12} />
      </Sequence>
      <Sequence name="Energy" from={ENERGY.flow} durationInFrames={30}>
        <Audio src={staticFile("sfx/sparkle.wav")} volume={0.12} />
      </Sequence>
      <Sequence name="All lit" from={A.all - 2} durationInFrames={30}>
        <Audio src={staticFile("sfx/sparkle.wav")} volume={0.2} />
      </Sequence>
      <Audio src={staticFile("music/brain-bgm.wav")} volume={musicVol} />
    </AbsoluteFill>
  );
};

