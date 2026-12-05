import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import { Captions } from "./hielo/Captions";
import { Background, SceneShell } from "./hielo/parts";
import { HookScene } from "./hielo/scenes/HookScene";
import { MattersScene } from "./hielo/scenes/MattersScene";
import { OutroScene } from "./hielo/scenes/OutroScene";
import { WeirdScene } from "./hielo/scenes/WeirdScene";
import { WhyScene } from "./hielo/scenes/WhyScene";
import { FPS, HEIGHT, WIDTH } from "./hielo/theme";
import { SCENES } from "./hielo/timings";
import { TOKENS } from "./hielo/transcript";

const NARRATION = "hielo.mp3";

type Props = Record<string, unknown>;

/** The video lasts exactly as long as the narration (36.13 s -> 1084 frames). */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "hielo",
  };
};

export const MyComposition = () => {
  return (
    <Composition
      id="Hielo"
      component={HieloVideo}
      durationInFrames={1084}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{}}
      calculateMetadata={calculateMetadata}
    />
  );
};

const ORDER = [
  { name: "1. Hook", from: SCENES.hook, Scene: HookScene },
  { name: "2. The weird part", from: SCENES.weird, Scene: WeirdScene },
  { name: "3. Why", from: SCENES.why, Scene: WhyScene },
  { name: "4. Why it matters", from: SCENES.matters, Scene: MattersScene },
  { name: "5. Outro", from: SCENES.outro, Scene: OutroScene },
];

export const HieloVideo: React.FC<Props> = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Background />
      {ORDER.map(({ name, from, Scene }, i) => {
        const duration = (ORDER[i + 1]?.from ?? durationInFrames) - from;
        return (
          <Sequence key={name} name={name} from={from} durationInFrames={duration}>
            <SceneShell duration={duration}>
              <Scene />
            </SceneShell>
          </Sequence>
        );
      })}
      <Sequence name="Captions">
        <Captions tokens={TOKENS} />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
