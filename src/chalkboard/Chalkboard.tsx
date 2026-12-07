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
import { A, FINAL_TEXT, IMPACTS } from "./timings";
import { TOKENS } from "./transcript";
import { World } from "./World";

const NARRATION = "chalkboard.mp3";
type Props = Record<string, unknown>;

/** Duration = narration length exactly (28.76 s -> 863 frames). No intro/outro. */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "chalkboard",
  };
};

export const ChalkboardComposition = () => (
  <Composition
    id="Chalkboard"
    component={ChalkboardVideo}
    durationInFrames={863}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const YELLOW = "#FFE600";
const RED = "#FF3B3B";

/** Caption accents: red for painful/danger/panic, cyan for ear/hertz. */
const chalkColor: ColorFor = (w) =>
  /^(painful|danger|panic)/.test(w)
    ? RED
    : /^(ear|hertz|hz)$/.test(w) || /^hertz/.test(w)
      ? ACCENT.cold
      : null;
const KEY = new Set([
  "nails",
  "chalkboard",
  "ugh",
  "cringe",
  "sound",
  "super",
  "high",
  "tones",
  "amplifier",
  "loud",
  "brain",
  "alarm",
  "amygdala",
  "shiver",
  "spine",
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

/** Bright classroom wall (warm yellow), tinted per location. */
const Wall: React.FC<{ f: number }> = ({ f }) => {
  const ear = f >= A.ear && f < A.brain;
  const brain = f >= A.brain && f < A.shiver;
  const top = ear ? "#FFE0C2" : brain ? "#FFE3F1" : "#FFE27A";
  const bottom = ear ? "#FFC59E" : brain ? "#FFC8E2" : "#FFC94D";
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${top} 0%, ${bottom} 100%)`,
      }}
    >
      {!ear && !brain ? (
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          {Array.from({ length: 10 }, (_, i) => (
            <rect
              key={i}
              x={i * 120}
              y={0}
              width={60}
              height={1920}
              fill="#FFFFFF"
              opacity={0.12}
            />
          ))}
          <rect y={1480} width={1080} height={440} fill="#F0A93A" />
          <rect y={1470} width={1080} height={22} fill="#C9832A" />
        </svg>
      ) : (
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          {Array.from({ length: 12 }, (_, i) => (
            <circle
              key={i}
              cx={((i * 197 + f * 1.5) % 1180) - 50}
              cy={200 + ((i * 331) % 1500)}
              r={30 + (i % 3) * 20}
              fill="#FFFFFF"
              opacity={0.25}
            />
          ))}
        </svg>
      )}
    </AbsoluteFill>
  );
};

/** Jagged red sound waves bursting out of the scratch. */
const Screech: React.FC<{ f: number }> = ({ f }) => {
  if (f >= A.why) return null;
  const strength = f < 24 ? 1 : 0.55;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {Array.from({ length: 8 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const k = (f * 0.05 + i * 0.25) % 1;
        const cx = 540 + side * (230 + k * 330);
        const cy = 900 + (Math.floor(i / 2) - 1.5) * 230 + k * 40;
        const h = 170 * (1 - k * 0.4);
        const pts = Array.from(
          { length: 7 },
          (_, j) =>
            `${cx + side * (j % 2 ? 26 : -26)} ${cy - h / 2 + (h * j) / 6}`,
        ).join(" L ");
        return (
          <g key={i} opacity={strength * (1 - k)}>
            <path
              d={`M ${pts}`}
              stroke="#111"
              strokeWidth={26}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d={`M ${pts}`}
              stroke={RED}
              strokeWidth={13}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
};

/** Little shiver lines on both sides of the person. */
const ShiverLines: React.FC<{ f: number }> = ({ f }) => {
  const on = (f >= A.why + 8 && f < A.ear) || (f >= A.shiver && f < A.panic);
  if (!on) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {[-1, 1].map((s) =>
        [0, 1, 2].map((i) => {
          const x = 540 + s * (300 + i * 45) + Math.sin(f * 1.7 + i) * 6;
          const y = 1050 + i * 40;
          return (
            <g key={`${s}${i}`}>
              <path
                d={`M ${x} ${y - 60} Q ${x + s * 30} ${y} ${x} ${y + 60}`}
                stroke="#111"
                strokeWidth={18}
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={`M ${x} ${y - 60} Q ${x + s * 30} ${y} ${x} ${y + 60}`}
                stroke="#5CE1FF"
                strokeWidth={8}
                fill="none"
                strokeLinecap="round"
              />
            </g>
          );
        }),
      )}
    </svg>
  );
};

/** Frequency meter: bars low -> high; 2,000–5,000 Hz spike red. */
const FreqMeter: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.packed || f >= A.ear) return null;
  const s = pop(f, A.packed, 11);
  const hot = tween(f, A.between, 10);
  const n = 16;
  const W = 960;
  const H = 360;
  const x0 = 60;
  const y0 = 1130;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g
        transform={`translate(540 ${y0 + H / 2}) scale(${s}) translate(-540 ${-(y0 + H / 2)})`}
      >
        <rect
          x={x0}
          y={y0}
          width={W}
          height={H}
          rx={34}
          fill="#FFFFFF"
          stroke="#111"
          strokeWidth={12}
        />
        <rect
          x={x0 + 20 + 9 * 58}
          y={y0 + 20}
          width={58 * 4 - 6}
          height={H - 90}
          rx={14}
          fill={RED}
          opacity={0.15 + 0.15 * hot}
        />
        {Array.from({ length: n }, (_, i) => {
          const inBand = i >= 9 && i <= 12;
          const base = 0.18 + 0.1 * Math.abs(Math.sin(f * 0.21 + i * 1.3));
          const spike = inBand
            ? hot * (0.6 + 0.2 * Math.abs(Math.sin(f * 0.5 + i)))
            : 0;
          const h = (H - 110) * Math.min(1, base + spike);
          return (
            <rect
              key={i}
              x={x0 + 26 + i * 58}
              y={y0 + H - 70 - h}
              width={44}
              height={h}
              rx={10}
              fill={inBand && hot > 0.1 ? RED : "#3D8BFF"}
              stroke="#111"
              strokeWidth={5}
            />
          );
        })}
        <text
          x={x0 + 26}
          y={y0 + H - 22}
          fontFamily="Montserrat"
          fontWeight={900}
          fontSize={36}
          fill="#111"
        >
          LOW
        </text>
        <text
          x={x0 + W - 120}
          y={y0 + H - 22}
          fontFamily="Montserrat"
          fontWeight={900}
          fontSize={36}
          fill="#111"
        >
          HIGH
        </text>
        <text
          x={x0 + 26 + 9 * 58}
          y={y0 + H - 22}
          fontFamily="Montserrat"
          fontWeight={900}
          fontSize={36}
          fill={RED}
        >
          2k–5k Hz
        </text>
      </g>
    </svg>
  );
};

/** Volume knob turning up while the ear canal amplifies. */
const VolumeKnob: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.canal || f >= A.brain) return null;
  const s = pop(f, A.canal, 10);
  const turn = lerp(
    -130,
    130,
    tween(f, A.amplifier - 10, A.loud - A.amplifier + 20),
  );
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform={`translate(210 1340) scale(${s})`}>
        {Array.from({ length: 11 }, (_, i) => {
          const a = ((-130 + i * 26) * Math.PI) / 180;
          const lit = -130 + i * 26 <= turn;
          return (
            <line
              key={i}
              x1={Math.sin(a) * 140}
              y1={-Math.cos(a) * 140}
              x2={Math.sin(a) * 175}
              y2={-Math.cos(a) * 175}
              stroke={lit ? (i > 7 ? RED : "#FFB000") : "#B9B0A8"}
              strokeWidth={16}
              strokeLinecap="round"
            />
          );
        })}
        <circle r={120} fill="#3A3F5C" stroke="#111" strokeWidth={10} />
        <circle r={90} fill="#5A607E" />
        <g transform={`rotate(${turn})`}>
          <rect
            x={-10}
            y={-110}
            width={20}
            height={60}
            rx={10}
            fill="#FFE600"
            stroke="#111"
            strokeWidth={5}
          />
        </g>
        <text
          y={225}
          textAnchor="middle"
          fontFamily="Montserrat"
          fontWeight={900}
          fontSize={48}
          fill="#FFFFFF"
          stroke="#111"
          strokeWidth={8}
          paintOrder="stroke fill"
        >
          VOLUME
        </text>
      </g>
    </svg>
  );
};

/** Labels on the ear cutaway. */
const EarLabels: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.ear + 12 || f >= A.brain) return null;
  const tag = (
    text: string,
    x: number,
    y: number,
    at: number,
    fill: string,
  ) => {
    const s = pop(f, at, 10);
    return (
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          transform: `scale(${s})`,
          background: fill,
          border: "8px solid #111",
          borderRadius: 40,
          padding: "8px 26px",
          fontFamily: "Montserrat",
          fontWeight: 900,
          fontSize: 46,
          color: "#FFFFFF",
          WebkitTextStroke: "7px #111",
          paintOrder: "stroke fill",
        }}
      >
        {text}
      </div>
    );
  };
  return (
    <>
      {tag("OUTER EAR", 70, 780, A.ear + 12, "#FF9F43")}
      {tag("EAR CANAL", 640, 1040, A.canal, "#FF5C7A")}
      {tag("EARDRUM", 640, 1330, A.canal + 8, "#3D8BFF")}
    </>
  );
};

/** Red pulsing alarm around the edges + a siren icon (stays light, never dark). */
const Alarm: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.alarm || f >= A.shiver) return null;
  const p = 0.5 + 0.5 * Math.sin(f * 0.7);
  return (
    <>
      <AbsoluteFill
        style={{
          boxShadow: `inset 0 0 ${140 + 60 * p}px rgba(255,40,40,${0.35 + 0.25 * p})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 760,
          top: 1250,
          fontSize: 200,
          transform: `scale(${pop(f, A.alarm, 9) * (1 + 0.08 * p)}) rotate(${Math.sin(f * 0.5) * 8}deg)`,
        }}
      >
        🚨
      </div>
    </>
  );
};

/** Big red PANIC button, pressed on "hitting". */
const PanicButton: React.FC<{ f: number }> = ({ f }) => {
  const show = A.shiver + 30;
  if (f < show) return null;
  const s = pop(f, show, 10);
  const pressed = f >= A.hitting && f < A.hitting + 8 ? 1 : 0;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform={`translate(540 1380) scale(${s})`}>
        <ellipse
          cx={0}
          cy={40}
          rx={260}
          ry={80}
          fill="#5A607E"
          stroke="#111"
          strokeWidth={10}
        />
        <ellipse
          cx={0}
          cy={pressed ? 10 : -20}
          rx={210}
          ry={70}
          fill="#B30000"
          stroke="#111"
          strokeWidth={10}
        />
        <rect
          x={-210}
          y={pressed ? -30 : -80}
          width={420}
          height={pressed ? 40 : 70}
          fill="#FF2D2D"
        />
        <ellipse
          cx={0}
          cy={pressed ? -30 : -80}
          rx={210}
          ry={70}
          fill="#FF4747"
          stroke="#111"
          strokeWidth={10}
        />
        <text
          y={pressed ? -12 : -62}
          textAnchor="middle"
          fontFamily="Montserrat"
          fontWeight={900}
          fontSize={84}
          fill="#FFFFFF"
          stroke="#111"
          strokeWidth={10}
          paintOrder="stroke fill"
        >
          PANIC
        </text>
      </g>
      {f >= A.hitting && f < A.hitting + 10 ? (
        <rect
          width={1080}
          height={1920}
          fill="#FF4040"
          opacity={0.35 * (1 - (f - A.hitting) / 10)}
        />
      ) : null}
    </svg>
  );
};

/** Bright flashes on the cuts into the ear and the brain. */
const CutFlash: React.FC<{ f: number }> = ({ f }) => {
  const o = [A.ear, A.brain, A.shiver].reduce((m, at) => {
    const t = f - at;
    return t >= 0 && t < 9 ? Math.max(m, 1 - t / 9) : m;
  }, 0);
  return o > 0 ? (
    <AbsoluteFill style={{ backgroundColor: "#FFFDF0", opacity: o }} />
  ) : null;
};

const Texts: React.FC = () => (
  <>
    <PopText from={0} to={A.cringe} top={110} size={84}>
      NAILS ON A
      <br />
      <span style={{ fontSize: 100, color: YELLOW }}>
        CHALKBOARD <Emoji>😖</Emoji>
      </span>
    </PopText>
    <PopText
      from={A.cringe}
      to={A.why}
      top={150}
      size={140}
      color={YELLOW}
      rotate={-3}
    >
      Cringe? <Emoji>😬</Emoji>
    </PopText>
    <PopText
      from={A.why + 6}
      to={A.packed}
      top={150}
      size={104}
      color={RED}
      rotate={-2}
    >
      WHY SO PAINFUL?
    </PopText>
    <PopText from={A.between} to={A.ear} top={150} size={110} color={YELLOW}>
      2,000–5,000 Hz <Emoji>📈</Emoji>
    </PopText>
    <PopText from={A.amplifier} to={A.brain} top={150} size={96}>
      <span style={{ color: ACCENT.cold }}>EAR</span> = AMPLIFIER{" "}
      <Emoji>🔊</Emoji>
    </PopText>
    <PopText from={A.amygdala} to={A.shiver} top={150} size={96}>
      AMYGDALA = <span style={{ color: RED }}>ALARM</span> <Emoji>🚨</Emoji>
    </PopText>
    <PopText from={A.brainPanic} top={140} size={90}>
      Brain: <span style={{ color: RED }}>PANIC BUTTON</span> <Emoji>🔴</Emoji>
    </PopText>
    <PopText from={A.panic} top={560} size={88} color={YELLOW}>
      Follow for more
    </PopText>
  </>
);

export const ChalkboardVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const shake = useShake();
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFE27A", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${shake.x}px, ${shake.y}px) scale(1.03)`,
        }}
      >
        <Wall f={f} />
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          camera={{ fov: 34, position: [0, 0, 6] }}
        >
          <World f={f} />
        </ThreeCanvas>
        <Screech f={f} />
        <ShiverLines f={f} />
        <FreqMeter f={f} />
        <VolumeKnob f={f} />
        <EarLabels f={f} />
        <Alarm f={f} />
        <PanicButton f={f} />
        <CutFlash f={f} />
        <Texts />
      </AbsoluteFill>
      <Sequence name="Captions">
        <BoldCaptions
          tokens={TOKENS}
          hide={[FINAL_TEXT]}
          colorFor={chalkColor}
          keyWords={KEY}
        />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
      {/* synthesized screech: first 0.6 s only, quietly under the narration */}
      <Sequence name="Screech" durationInFrames={18}>
        <Audio src={staticFile("screech.wav")} volume={0.25} />
      </Sequence>
    </AbsoluteFill>
  );
};
