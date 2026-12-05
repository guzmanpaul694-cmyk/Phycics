import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  Freeze,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Captions } from "../hielo/Captions";
import { Background, SceneShell } from "../hielo/parts";
import { FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import { Narrator } from "./Narrator";
import {
  BubblesScene,
  DoubleScene,
  HookScene,
  IntroScene,
  OutroScene,
  SpeedScene,
} from "./scenes";
import { IMPACTS, LOOP_FADE, SCENES, SUN_FRAME } from "./timings";
import { TOKENS } from "./transcript";

const NARRATION = "gamba.mp3";

type Props = Record<string, unknown>;

/** Duration follows the narration exactly (43.65 s -> 1310 frames). */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "gamba",
  };
};

export const GambaComposition = () => (
  <Composition
    id="Gamba"
    component={GambaVideo}
    durationInFrames={1310}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const ORDER = [
  { name: "1. Hook – one punch", from: SCENES.hook, Scene: HookScene },
  { name: "2. Mantis shrimp", from: SCENES.intro, Scene: IntroScene },
  { name: "3. Speed", from: SCENES.speed, Scene: SpeedScene },
  { name: "4. Bubbles", from: SCENES.bubbles, Scene: BubblesScene },
  { name: "5. Hit twice", from: SCENES.double, Scene: DoubleScene },
  { name: "6. Eyes", from: SCENES.outro, Scene: OutroScene },
];

/** Screen shake from all impacts that are still ringing out. */
const useShake = () => {
  const frame = useCurrentFrame();
  let x = 0;
  let y = 0;
  for (const [at, strength] of IMPACTS) {
    const t = frame - at;
    if (t < 0 || t > 24) continue;
    const decay = Math.exp(-t / 5);
    x += Math.sin(t * 2.7) * strength * decay;
    y += Math.cos(t * 3.1) * strength * 0.6 * decay;
  }
  return { x, y };
};

/** The first frame, faded in at the very end so the video loops seamlessly. */
const LoopBack: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: tween(frame, 0, LOOP_FADE - 1) }}>
      <Freeze frame={0}>
        <Background />
        <HookScene />
      </Freeze>
    </AbsoluteFill>
  );
};

export const GambaVideo: React.FC<Props> = () => {
  const { durationInFrames } = useVideoConfig();
  const shake = useShake();
  const loopStart = durationInFrames - LOOP_FADE;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px)` }}>
        <Background />
        {ORDER.map(({ name, from, Scene }, i) => {
          const duration = (ORDER[i + 1]?.from ?? durationInFrames) - from;
          return (
            <Sequence key={name} name={name} from={from} durationInFrames={duration}>
              <SceneShell duration={duration} enter={i > 0}>
                <Scene />
              </SceneShell>
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Sequence name="Loop back to first frame" from={loopStart}>
        <LoopBack />
      </Sequence>
      <Sequence name="Captions">
        <Captions tokens={TOKENS} hideAfterFrame={loopStart} />
      </Sequence>
      <Narrator tokens={TOKENS} surpriseAt={SUN_FRAME} quietAfter={loopStart} />
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
