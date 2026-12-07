import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FPS, HEIGHT, WIDTH, lerp, pop, tween } from "../hielo/theme";
import { ACCENT, BoldCaptions, ColorFor, Emoji, PopText } from "../metal/text";
import { A, IMPACTS, POP_TEXT } from "./timings";
import { TOKENS } from "./transcript";
import { World } from "./World";

const NARRATION = "popcorn.mp3";
type Props = Record<string, unknown>;

/** Duration = narration length exactly (30.82 s -> 925 frames). No intro/outro. */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "popcorn",
  };
};

export const PopcornComposition = () => (
  <Composition
    id="Popcorn"
    component={PopcornVideo}
    durationInFrames={925}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const YELLOW = "#FFE600";
const RED = "#FF4A1C";

/** Caption accents: cyan for water/steam, orange-red for pressure/heat/pop. */
const popcornColor: ColorFor = (w) =>
  /^(water|steam)/.test(w)
    ? ACCENT.cold
    : /^(pressure|heat|pop|hot)/.test(w)
      ? ACCENT.hot
      : null;
const KEY = new Set([
  "popcorn",
  "kernel",
  "tiny",
  "bomb",
  "inside",
  "drop",
  "tough",
  "shell",
  "escape",
  "builds",
  "nine",
  "bursts",
  "starch",
  "puffs",
  "fluffy",
  "foam",
  "split",
  "never",
  "crack",
  "snuck",
]);

const useShake = () => {
  const frame = useCurrentFrame();
  let x = 0;
  let y = 0;
  for (const [at, strength] of IMPACTS) {
    const t = frame - at;
    if (t < 0 || t > 22) continue;
    const d = Math.exp(-t / 5);
    x += Math.sin(t * 2.7) * strength * d;
    y += Math.cos(t * 3.1) * strength * 0.6 * d;
  }
  return { x, y };
};

/** Movie-night popcorn-box stripes, always sliding. */
const Background: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background: `repeating-linear-gradient(110deg, #FF3B30 0 120px, #FFC93C 120px 240px)`,
        backgroundPosition: `${f * 2}px 0`,
      }}
    />
  );
};

/** Little 2D pressure lines bursting out around the kernel. */
const PressureLines: React.FC<{ strength: number; f: number }> = ({
  strength,
  f,
}) => {
  if (strength <= 0.01) return null;
  const n = 14;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.2;
        const pulse = (f * 0.09 + i * 0.37) % 1;
        const r0 = 470 + pulse * 70;
        const len = (50 + 40 * strength) * (1 - pulse * 0.5);
        const x1 = 540 + Math.cos(a) * r0 * 0.78;
        const y1 = 1130 + Math.sin(a) * r0;
        const x2 = 540 + Math.cos(a) * (r0 + len) * 0.78;
        const y2 = 1130 + Math.sin(a) * (r0 + len);
        return (
          <g key={i} opacity={strength * (1 - pulse * 0.6)}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#111"
              strokeWidth={22}
              strokeLinecap="round"
            />
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#FFFFFF"
              strokeWidth={11}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
};

const Padlock: React.FC<{ at: number; f: number }> = ({ at, f }) => {
  if (f < at) return null;
  const s = pop(f, at, 9);
  const shut = tween(f, at + 8, 4);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform={`translate(860 1060) scale(${s}) rotate(8)`}>
        <path
          d={`M -55 ${-10 - 40 * (1 - shut)} L -55 -70 A 55 55 0 0 1 55 -70 L 55 ${-10 - 40 * (1 - shut) + 10 * shut}`}
          stroke="#111"
          strokeWidth={34}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M -55 ${-10 - 40 * (1 - shut)} L -55 -70 A 55 55 0 0 1 55 -70 L 55 ${-10 - 40 * (1 - shut) + 10 * shut}`}
          stroke="#C9D3DE"
          strokeWidth={18}
          fill="none"
          strokeLinecap="round"
        />
        <rect
          x={-95}
          y={-20}
          width={190}
          height={150}
          rx={26}
          fill="#FFC21A"
          stroke="#111"
          strokeWidth={10}
        />
        <circle cx={0} cy={45} r={18} fill="#111" />
        <rect x={-7} y={50} width={14} height={40} rx={6} fill="#111" />
        {shut > 0.9 && f < at + 22 ? (
          <text
            x={110}
            y={-80}
            fontFamily="Montserrat"
            fontWeight={900}
            fontSize={54}
            fill="#FFFFFF"
            stroke="#111"
            strokeWidth={8}
            paintOrder="stroke fill"
          >
            CLICK!
          </text>
        ) : null}
      </g>
    </svg>
  );
};

/** 2D pressure gauge: needle climbs into the red zone. */
const Gauge: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.pressure || f >= A.pop) return null;
  const s = pop(f, A.pressure, 10);
  const p = tween(
    f,
    A.builds,
    A.nine - A.builds + 10,
    (t) => t * t * (3 - 2 * t),
  );
  const jitter = p > 0.8 ? Math.sin(f * 2.3) * 4 : 0;
  const ang = lerp(-80, 78, p) + jitter;
  const arc = (a0: number, a1: number, color: string) => {
    const r = 150;
    const p0 = [
      Math.sin((a0 * Math.PI) / 180) * r,
      -Math.cos((a0 * Math.PI) / 180) * r,
    ];
    const p1 = [
      Math.sin((a1 * Math.PI) / 180) * r,
      -Math.cos((a1 * Math.PI) / 180) * r,
    ];
    return (
      <path
        d={`M ${p0[0]} ${p0[1]} A ${r} ${r} 0 0 1 ${p1[0]} ${p1[1]}`}
        stroke={color}
        strokeWidth={42}
        fill="none"
      />
    );
  };
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform={`translate(250 1420) scale(${1.25 * s})`}>
        <path
          d="M -200 20 A 200 200 0 0 1 200 20 Z"
          fill="#FFFFFF"
          stroke="#111"
          strokeWidth={12}
        />
        {arc(-85, -30, "#2ECC71")}
        {arc(-30, 30, "#FFD21F")}
        {arc(30, 85, "#FF3B30")}
        <text
          x={-150}
          y={10}
          fontFamily="Montserrat"
          fontWeight={900}
          fontSize={40}
          fill="#111"
        >
          x1
        </text>
        <text
          x={100}
          y={10}
          fontFamily="Montserrat"
          fontWeight={900}
          fontSize={40}
          fill="#C40000"
        >
          x9
        </text>
        <g transform={`rotate(${ang})`}>
          <path d="M -12 0 L 0 -165 L 12 0 Z" fill="#111" />
        </g>
        <circle r={24} fill="#111" />
        <circle r={10} fill="#FF3B30" />
      </g>
    </svg>
  );
};

const Flash: React.FC<{ f: number }> = ({ f }) => {
  const t = f - A.pop;
  if (t < 0 || t > 14) return null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: 1 - t / 14 }} />
  );
};

/** Texts for every scene (absolute frames). */
const Texts: React.FC = () => (
  <>
    <PopText from={0} to={A.cut} top={120} size={96}>
      TINY PRESSURE
      <br />
      <span style={{ fontSize: 128, color: RED }}>
        BOMB <Emoji>💣</Emoji>
      </span>
    </PopText>
    <PopText
      from={A.water}
      to={A.tough}
      top={150}
      size={130}
      color={ACCENT.cold}
      rotate={-3}
    >
      WATER <Emoji>💧</Emoji>
    </PopText>
    <PopText
      from={A.tough}
      to={A.heat}
      top={150}
      size={108}
      color={YELLOW}
      rotate={-2}
    >
      TOUGH SHELL <Emoji>🔒</Emoji>
    </PopText>
    <PopText
      from={A.steam}
      to={A.escape}
      top={150}
      size={120}
      color={ACCENT.cold}
    >
      STEAM...
    </PopText>
    <PopText from={A.escape} to={A.pressure} top={150} size={92}>
      <span style={{ color: ACCENT.cold }}>STEAM...</span> TRAPPED!
    </PopText>
    <PopText
      from={A.nine}
      to={A.pop}
      top={150}
      size={112}
      color={RED}
      rotate={-2}
    >
      PRESSURE x9 <Emoji>⚠️</Emoji>
    </PopText>
    <PopText
      from={A.pop}
      to={A.starch}
      top={300}
      size={300}
      color={YELLOW}
      rotate={-6}
    >
      POP!
    </PopText>
    <PopText from={A.starch} to={A.dud} top={150} size={104}>
      STARCH FOAM <Emoji>☁️</Emoji>
    </PopText>
    <PopText from={A.crack} top={150} size={84}>
      A tiny crack = <span style={{ color: YELLOW }}>no pop</span>{" "}
      <Emoji>😢</Emoji>
    </PopText>
    <PopText from={A.snuck} top={1400} size={84} color={YELLOW}>
      Follow for more
    </PopText>
  </>
);

export const PopcornVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const shake = useShake();
  const pressure = tween(f, A.builds, A.nine - A.builds + 10);
  const lines =
    f < A.cut ? 1 : f >= A.pressure && f < A.pop ? 0.4 + 0.6 * pressure : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFC93C", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${shake.x}px, ${shake.y}px) scale(1.03)`,
        }}
      >
        <Background />
        <PressureLines strength={lines} f={f} />
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          camera={{ fov: 34, position: [0, 0, 6] }}
        >
          <World f={f} />
        </ThreeCanvas>
        <Padlock at={A.tough} f={f < A.heat ? f : -1} />
        <Gauge f={f} />
        <Flash f={f} />
        <Texts />
      </AbsoluteFill>
      <Sequence name="Captions">
        <BoldCaptions
          tokens={TOKENS}
          hide={[POP_TEXT]}
          colorFor={popcornColor}
          keyWords={KEY}
        />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
