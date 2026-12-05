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
  AtomsScene,
  GeniusScene,
  GlueScene,
  HairsScene,
  PeelScene,
  TapeScene,
  ToesScene,
} from "./scenes";
import { ACCENT, BoldCaptions, ColorFor } from "../metal/text";
import { FINAL_TEXT, IMPACTS, SCENES } from "./timings";
import { TOKENS } from "./transcript";

const NARRATION = "gecko.mp3";

type Props = Record<string, unknown>;

/** Duration = narration length exactly (31.16 s -> 935 frames). No intro/outro. */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "gecko",
  };
};

export const GeckoComposition = () => (
  <Composition
    id="Gecko"
    component={GeckoVideo}
    durationInFrames={935}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const ORDER = [
  { name: "1. Zero glue?!", from: SCENES.glue, Scene: GlueScene },
  { name: "2. Little toes", from: SCENES.toes, Scene: ToesScene },
  { name: "3. Millions of hairs", from: SCENES.hairs, Scene: HairsScene },
  { name: "4. Atoms hugging", from: SCENES.atoms, Scene: AtomsScene },
  { name: "5. Peel like a sticker", from: SCENES.peel, Scene: PeelScene },
  { name: "6. Gecko tape", from: SCENES.tape, Scene: TapeScene },
  { name: "7. Little genius", from: SCENES.genius, Scene: GeniusScene },
];

/** Caption accents: lime for gecko words, pink for cute words, cyan for science. */
const LIME = "#9BFF3A";
const PINK = "#FF7AC8";
const geckoColor: ColorFor = (w) =>
  /^(gecko|toe|hair|tips)/.test(w)
    ? LIME
    : /^(hug|genius)/.test(w)
      ? PINK
      : /^(atom|billion|scientist)/.test(w)
        ? ACCENT.cold
        : null;
const KEY = new Set([
  "zero",
  "glue",
  "ceiling",
  "hanging",
  "zoom",
  "millions",
  "hundreds",
  "splits",
  "close",
  "tiny",
  "peels",
  "sticker",
  "tape",
  "strong",
  "super",
  "nature",
  "first",
  "go",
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

export const GeckoVideo: React.FC<Props> = () => {
  const shake = useShake();
  const end = SCENES.genius + 1000;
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
          colorFor={geckoColor}
          keyWords={KEY}
        />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
