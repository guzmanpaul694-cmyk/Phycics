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
  AttackScene,
  CommentScene,
  HeatScene,
  HugScene,
  PushScene,
  ScienceScene,
} from "./scenes";
import { ACCENT, BoldCaptions, ColorFor } from "../metal/text";
import { FINAL_TEXT, IMPACTS, SCENES } from "./timings";
import { TOKENS } from "./transcript";

const NARRATION = "curtain.mp3";

type Props = Record<string, unknown>;

/** Duration = narration length exactly (25.23 s -> 757 frames). No intro/outro. */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "curtain",
  };
};

export const CurtainComposition = () => (
  <Composition
    id="Curtain"
    component={CurtainVideo}
    durationInFrames={757}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const ORDER = [
  { name: "1. Curtain attack!", from: SCENES.attack, Scene: AttackScene },
  { name: "2. Hot air tornado", from: SCENES.heat, Scene: HeatScene },
  { name: "3. Pushed in", from: SCENES.push, Scene: PushScene },
  { name: "4. Supercomputer", from: SCENES.science, Scene: ScienceScene },
  { name: "5. Physics hug", from: SCENES.hug, Scene: HugScene },
  { name: "6. Comment YES or NO", from: SCENES.comment, Scene: CommentScene },
];

/** Caption accents: orange for hot words, cyan for air/pressure, pink for hug. */
const curtainColor: ColorFor = (w) =>
  /^(hot|heats|tornado)/.test(w)
    ? ACCENT.hot
    : /^(air|pressure|low|outside)/.test(w)
      ? ACCENT.cold
      : /^hug/.test(w)
        ? "#FF7AC8"
        : null;
const KEY = new Set([
  "attacking",
  "reason",
  "curtain",
  "spinning",
  "middle",
  "pushes",
  "legs",
  "scientists",
  "simulated",
  "supercomputer",
  "physics",
  "literally",
  "happened",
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

export const CurtainVideo: React.FC<Props> = () => {
  const shake = useShake();
  const end = SCENES.comment + 1000;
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
          colorFor={curtainColor}
          keyWords={KEY}
        />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
