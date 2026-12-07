import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FPS, HEIGHT, WIDTH, pop, tween } from "../hielo/theme";
import { ACCENT, BoldCaptions, ColorFor, Emoji, PopText } from "../metal/text";
import { A, FINAL_TEXT, IMPACTS } from "./timings";
import { TOKENS } from "./transcript";
import { World } from "./World";

const NARRATION = "cateyes.mp3";
type Props = Record<string, unknown>;

/** Duration = narration length exactly (25.97 s -> 779 frames). No intro/outro. */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "cateyes",
  };
};

export const CatEyesComposition = () => (
  <Composition
    id="CatEyes"
    component={CatEyesVideo}
    durationInFrames={779}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const YELLOW = "#FFE600";
const LIME = "#C6F432";

/** Caption accents: lime-gold for eyes/glow, cyan for mirror/light. */
const catColor: ColorFor = (w) =>
  /^(eye|glow)/.test(w)
    ? LIME
    : /^(mirror|light|flash)/.test(w)
      ? ACCENT.cold
      : null;
const KEY = new Set([
  "cats",
  "dark",
  "behind",
  "shiny",
  "layer",
  "tiny",
  "hits",
  "bounces",
  "second",
  "chance",
  "less",
  "spooky",
  "photos",
  "magic",
  "night",
  "vision",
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

/** Vivid night: blue-purple gradient, a glowing moon and twinkling stars. Never black. */
const NightSky: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #4A35E0 0%, #7442F2 55%, #B565FF 100%)",
      }}
    >
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <circle cx={880} cy={430} r={210} fill="#FFF6C8" opacity={0.18} />
        <circle cx={880} cy={430} r={130} fill="#FFF3B0" />
        <circle cx={930} cy={400} r={110} fill="#6A3CF0" opacity={0.0} />
        {Array.from({ length: 40 }, (_, i) => {
          const x = random(`x${i}`) * 1080;
          const y = random(`y${i}`) * 1920;
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(f * 0.08 + i * 1.7));
          const s = 6 + random(`s${i}`) * 10;
          return (
            <path
              key={i}
              transform={`translate(${x} ${y}) scale(${(s / 10) * tw})`}
              d="M 0 -10 Q 2 -2 10 0 Q 2 2 0 10 Q -2 2 -10 0 Q -2 -2 0 -10 Z"
              fill="#FFFFFF"
              opacity={0.9}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** A cosy room, drawn flat. */
const Room: React.FC = () => (
  <g>
    <rect width={1000} height={680} fill="#FFD9A8" />
    <rect y={520} width={1000} height={160} fill="#C98B5A" />
    <rect
      x={80}
      y={70}
      width={300}
      height={260}
      rx={14}
      fill="#7FD3FF"
      stroke="#5A3A22"
      strokeWidth={14}
    />
    <circle cx={300} cy={150} r={45} fill="#FFF6C8" />
    <line
      x1={230}
      y1={70}
      x2={230}
      y2={330}
      stroke="#5A3A22"
      strokeWidth={10}
    />
    <rect
      x={560}
      y={330}
      width={360}
      height={200}
      rx={30}
      fill="#FF7A8A"
      stroke="#5A3A22"
      strokeWidth={10}
    />
    <rect
      x={590}
      y={300}
      width={140}
      height={70}
      rx={30}
      fill="#FFFFFF"
      stroke="#5A3A22"
      strokeWidth={8}
    />
    <ellipse cx={500} cy={600} rx={260} ry={50} fill="#5CD6A8" />
    <circle
      cx={380}
      cy={585}
      r={46}
      fill="#FF5CA8"
      stroke="#5A3A22"
      strokeWidth={8}
    />
    <path
      d="M 350 570 Q 380 600 410 575 M 345 595 Q 380 620 415 595"
      stroke="#FFFFFF"
      strokeWidth={6}
      fill="none"
    />
    <ellipse
      cx={650}
      cy={600}
      rx={40}
      ry={24}
      fill="#B0B8C8"
      stroke="#5A3A22"
      strokeWidth={7}
    />
    <circle
      cx={628}
      cy={585}
      r={12}
      fill="#FFB0C8"
      stroke="#5A3A22"
      strokeWidth={5}
    />
    <path
      d="M 690 605 Q 740 620 760 590"
      stroke="#5A3A22"
      strokeWidth={6}
      fill="none"
    />
    <rect
      x={430}
      y={120}
      width={90}
      height={120}
      rx={8}
      fill="#FFE600"
      stroke="#5A3A22"
      strokeWidth={8}
    />
    <circle cx={475} cy={180} r={22} fill="#FF7A1A" />
  </g>
);

/** Split screen: what a human sees vs what a cat sees in the same dim room. */
const NightSplit: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.night || f >= A.spooky) return null;
  const t = f - A.night;
  const inTop = tween(t, 0, 10);
  const inBot = tween(t, 5, 10);
  const boost = tween(f, A.less, 12);
  const label = (text: string, x: number, y: number, fill: string) => (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-150}
        y={-46}
        width={300}
        height={92}
        rx={46}
        fill={fill}
        stroke="#111"
        strokeWidth={9}
      />
      <text
        y={20}
        textAnchor="middle"
        fontFamily="Montserrat"
        fontWeight={900}
        fontSize={54}
        fill="#FFFFFF"
        stroke="#111"
        strokeWidth={8}
        paintOrder="stroke fill"
      >
        {text}
      </text>
    </g>
  );
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <rect width={1080} height={1920} fill="#5B3BEA" />
      <g transform={`translate(${40 - (1 - inTop) * 1100} 390)`}>
        <clipPath id="ce-top">
          <rect width={1000} height={680} rx={36} />
        </clipPath>
        <g clipPath="url(#ce-top)">
          <Room />
          <rect width={1000} height={680} fill="#16194F" opacity={0.86} />
        </g>
        <rect
          width={1000}
          height={680}
          rx={36}
          fill="none"
          stroke="#111"
          strokeWidth={12}
        />
        {label("HUMAN", 500, 0, "#6B6F9A")}
      </g>
      <g transform={`translate(${40 + (1 - inBot) * 1100} 1130)`}>
        <clipPath id="ce-bot">
          <rect width={1000} height={680} rx={36} />
        </clipPath>
        <g clipPath="url(#ce-bot)">
          <Room />
          <rect
            width={1000}
            height={680}
            fill="#B6FF6A"
            opacity={0.18 + 0.1 * boost}
          />
          <rect
            width={1000}
            height={680}
            fill="#16194F"
            opacity={0.3 * (1 - boost)}
          />
        </g>
        <rect
          width={1000}
          height={680}
          rx={36}
          fill="none"
          stroke={LIME}
          strokeWidth={14}
        />
        {label("CAT", 500, 680, "#2ECC71")}
        {boost > 0
          ? [0, 1, 2, 3].map((i) => (
              <path
                key={i}
                transform={`translate(${150 + i * 230} ${120 + (i % 2) * 380}) scale(${2.4 * pop(f, A.less + i * 3, 9) * (0.7 + 0.3 * Math.sin(f * 0.4 + i))})`}
                d="M 0 -10 Q 2 -2 10 0 Q 2 2 0 10 Q -2 2 -10 0 Q -2 -2 0 -10 Z"
                fill="#FFFFFF"
              />
            ))
          : null}
      </g>
    </svg>
  );
};

/** The camera flash + the "photo" frame showing the glowing eyes. */
const PhotoFx: React.FC<{ f: number }> = ({ f }) => {
  const t = f - A.flash;
  const flash = t >= 0 && t < 10 ? 1 - t / 10 : 0;
  const frame = f >= A.back && f < A.magic ? pop(f, A.back, 10) : 0;
  return (
    <>
      {flash > 0 ? (
        <AbsoluteFill
          style={{ backgroundColor: "#FFFFFF", opacity: 0.85 * flash }}
        />
      ) : null}
      {frame > 0.01 ? (
        <AbsoluteFill
          style={{
            border: "40px solid #FFFFFF",
            borderBottomWidth: 140,
            boxShadow: "inset 0 0 0 10px #111",
            transform: `scale(${1.15 - 0.15 * frame})`,
            opacity: frame,
          }}
        />
      ) : null}
    </>
  );
};

/** Flash of light when the camera dives into the eye. */
const DiveFlash: React.FC<{ f: number }> = ({ f }) => {
  const t = f - (A.behind + 12);
  if (t < -4 || t > 10) return null;
  const o = t < 0 ? (t + 4) / 4 : 1 - t / 10;
  return <AbsoluteFill style={{ backgroundColor: "#E6FF9A", opacity: o }} />;
};

const Texts: React.FC = () => (
  <>
    <PopText from={0} to={A.mirrors} top={120} size={92}>
      CATS&apos; EYES
      <br />
      <span style={{ color: LIME }}>
        DON&apos;T GLOW <Emoji>👀</Emoji>
      </span>
    </PopText>
    <PopText
      from={A.mirrors}
      to={A.behind + 12}
      top={150}
      size={104}
      color={ACCENT.cold}
      rotate={-3}
    >
      THEY&apos;RE MIRRORS <Emoji>🪞</Emoji>
    </PopText>
    <PopText
      from={A.shiny}
      to={A.light}
      top={150}
      size={100}
      color={ACCENT.cold}
    >
      BUILT-IN MIRROR <Emoji>✨</Emoji>
    </PopText>
    <PopText
      from={A.chance}
      to={A.night}
      top={150}
      size={124}
      color={YELLOW}
      rotate={-3}
    >
      2nd CHANCE <Emoji>🔁</Emoji>
    </PopText>
    <PopText
      from={A.night + 4}
      to={A.spooky}
      top={150}
      size={112}
      color={YELLOW}
    >
      NIGHT VISION <Emoji>🌙</Emoji>
    </PopText>
    <PopText from={A.flash} to={A.magic} top={150} size={104}>
      <Emoji>📸</Emoji> <span style={{ color: LIME }}>FLASH</span> BOUNCE
    </PopText>
    <PopText from={A.just} top={140} size={90}>
      Not magic. <span style={{ color: ACCENT.cold }}>Mirrors</span>{" "}
      <Emoji>🐱✨</Emoji>
    </PopText>
    <PopText from={A.follow} top={1420} size={84} color={YELLOW}>
      Follow for more
    </PopText>
  </>
);

const Sparkles: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.magic) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 90 + random(`kx${i}`) * 900;
        const y = 520 + random(`ky${i}`) * 900;
        const s =
          pop(f, A.magic + i * 3, 9) * (0.6 + 0.4 * Math.sin(f * 0.4 + i * 2));
        return (
          <path
            key={i}
            transform={`translate(${x} ${y}) scale(${4.2 * s})`}
            d="M 0 -10 Q 2 -2 10 0 Q 2 2 0 10 Q -2 2 -10 0 Q -2 -2 0 -10 Z"
            fill={i % 2 ? "#FFFFFF" : YELLOW}
            stroke="#B88A00"
            strokeWidth={0.6}
          />
        );
      })}
    </svg>
  );
};

export const CatEyesVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const shake = useShake();
  return (
    <AbsoluteFill style={{ backgroundColor: "#5B3BEA", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${shake.x}px, ${shake.y}px) scale(1.03)`,
        }}
      >
        <NightSky />
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          camera={{ fov: 34, position: [0, 0, 6] }}
        >
          <World f={f} />
        </ThreeCanvas>
        <DiveFlash f={f} />
        <NightSplit f={f} />
        <PhotoFx f={f} />
        <Sparkles f={f} />
        <Texts />
      </AbsoluteFill>
      <Sequence name="Captions">
        <BoldCaptions
          tokens={TOKENS}
          hide={[FINAL_TEXT]}
          colorFor={catColor}
          keyWords={KEY}
        />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
