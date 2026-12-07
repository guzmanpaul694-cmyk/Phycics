import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import {
  BrainScene,
  FrontScene,
  ImagineScene,
  MythScene,
  RaiseScene,
  WhatScene,
} from "./scenes";
import { ACCENT, BoldCaptions, ColorFor } from "../metal/text";
import { FINAL_TEXT, IMPACTS, SCENES } from "./timings";
import { TOKENS } from "./transcript";

const NARRATION = "mirror.mp3";

type Props = Record<string, unknown>;

/** Duration = narration length exactly (27.09 s -> 813 frames). No intro/outro. */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "mirror",
  };
};

export const MirrorComposition = () => (
  <Composition
    id="Mirror"
    component={MirrorVideo}
    durationInFrames={813}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const ORDER = [
  { name: "1. Mirrors don't flip", from: SCENES.myth, Scene: MythScene },
  { name: "2. Same side!", from: SCENES.raise, Scene: RaiseScene },
  { name: "3. So what flips?", from: SCENES.what, Scene: WhatScene },
  { name: "4. Front and back", from: SCENES.front, Scene: FrontScene },
  { name: "5. We imagine turning", from: SCENES.imagine, Scene: ImagineScene },
  { name: "6. Your brain did it", from: SCENES.brain, Scene: BrainScene },
];

/** Caption accents: cyan for mirror words, pink for brain. */
const mirrorColor: ColorFor = (w) =>
  /^(mirror|reflection)/.test(w)
    ? ACCENT.cold
    : /^brain/.test(w)
      ? "#FF7AC8"
      : null;
const KEY = new Set([
  "flip",
  "left",
  "right",
  "whole",
  "life",
  "raise",
  "hand",
  "same",
  "side",
  "actually",
  "front",
  "back",
  "nose",
  "points",
  "imagine",
  "walking",
  "turning",
  "never",
]);

/** Every scene, including frame 0, starts with a quick punch-in zoom. */
const Punch: React.FC<{ children: React.ReactNode; amount: number }> = ({
  children,
  amount,
}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{ transform: `scale(${1 + amount - amount * tween(f, 0, 9)})` }}
    >
      {children}
    </AbsoluteFill>
  );
};

const useShake = () => {
  const frame = useCurrentFrame();
  let x = 0;
  let y = 0;
  for (const [at, strength] of IMPACTS) {
    const t = frame - at;
    if (t < 0 || t > 20) continue;
    const d = Math.exp(-t / 5);
    x += Math.sin(t * 2.7) * strength * d;
    y += Math.cos(t * 3.1) * strength * 0.6 * d;
  }
  return { x, y };
};

export const MirrorVideo: React.FC<Props> = () => {
  const shake = useShake();
  const end = SCENES.brain + 1000;
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFD84D", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${shake.x}px, ${shake.y}px) scale(1.03)`,
        }}
      >
        {ORDER.map(({ name, from, Scene }, i) => {
          const next = ORDER[i + 1]?.from ?? end;
          return (
            <Sequence
              key={name}
              name={name}
              from={from}
              durationInFrames={next - from}
            >
              <Punch amount={i === 0 ? 0.07 : 0.1}>
                <Scene />
              </Punch>
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Sequence name="Captions">
        <BoldCaptions
          tokens={TOKENS}
          hide={[FINAL_TEXT]}
          colorFor={mirrorColor}
          keyWords={KEY}
        />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
